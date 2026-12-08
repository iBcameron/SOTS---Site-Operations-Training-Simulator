/* =====================================================================
   DOCUMENT TEMPLATE RULES (shared by the app and the server)
   The catalogue (src/templates/catalog.json) is built in as DOC_CATALOG. This file holds everything that
   decides what a document may be: which templates a site gets, who may use each access class, field and
   conditional checks, and the steps a document moves through. The server runs these rules on every save;
   the app runs the same rules so the simulator behaves the same way with no server.
   Plain ES5 on purpose: Google Apps Script and the browser both run it unchanged.
   ===================================================================== */
/* The app's service settings (src/js/06a-settings.js) → the catalogue's site types. A site with no
   setting saved has no type, and no document can be started there. */
var DOC_SITE_TYPE = { transitional: 'bridge_housing', supportive: 'supportive_housing', shelter: 'emergency_shelter', transition: 'transition_house',
  group: 'group_home', care: 'assisted_living', youth: 'youth_residence', halfway: 'halfway_house', treatment: 'treatment_residence' };
/* Lowest role that may list, open and save documents of each access class. A class missing here is denied to everyone.
   Workplace: restricted records start at Supervisor. Classroom (fictional data, used for assignments): every form
   a site has turned on is open to the students allowed into that site. Access is still site by site, and an
   instructor completes a controlled review. */
var DOC_ROLE = {
  workplace: { operations: 'Facilitator', 'case': 'Facilitator', restricted: 'Supervisor', high_restriction: 'Manager', clinical_restricted: 'Manager', controlled: 'Manager' },
  classroom: { operations: 'Facilitator', 'case': 'Facilitator', restricted: 'Facilitator', high_restriction: 'Facilitator', clinical_restricted: 'Facilitator', controlled: 'Facilitator' } };
var DOC_REVIEW_ROLE = 'Manager';   // marks a controlled review as reviewed or closed, and confirms attestations
var DOC_RANK = { Viewer: 0, Facilitator: 1, Supervisor: 2, Manager: 3, Administrator: 4, Developer: 5 };
var DOC_STATE_LABEL = { draft: 'Draft', finalized: 'Finalized', amended: 'Amended', in_review: 'In review', reviewed: 'Reviewed', closed_no_issue: 'Closed, no issue' };

function docTemplate(id, version) {
  var list = DOC_CATALOG.templates;
  for (var i = 0; i < list.length; i++) if (list[i].id === id && (version === undefined || version === null || Number(list[i].version) === Number(version))) return list[i];
  return null;
}
function docSiteType(site) { return (site && DOC_SITE_TYPE[site.setting]) || ''; }
function docSiteTypeName(id) { var l = DOC_CATALOG.site_types; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name; return ''; }
function docEnabled(site, tpl) {
  var d = (site && site.docs) || {};
  if ((d.off || []).indexOf(tpl.id) >= 0) return false;
  return tpl.enabled_by_default === true || (d.on || []).indexOf(tpl.id) >= 0;
}
/** Every template that belongs to the site's type, in catalogue order (enabled or not). */
function docTemplatesOfType(type) { return type ? DOC_CATALOG.templates.filter(function (t) { return t.site_type_ids.indexOf(type) >= 0; }) : []; }
/** The templates a site can start documents from, before role filtering. */
function docTemplatesFor(site) { return docTemplatesOfType(docSiteType(site)).filter(function (t) { return docEnabled(site, t); }); }
function docNeed(accessClass, classroom) { return DOC_ROLE[classroom ? 'classroom' : 'workplace'][accessClass] || ''; }
function docRoleMay(role, accessClass, classroom) { var need = docNeed(accessClass, classroom); return !!need && (DOC_RANK[role] || 0) >= DOC_RANK[need]; }
function docControlled(tpl) { return tpl.access_class === 'controlled'; }
function docOutput(tpl) { return (DOC_CATALOG.access_classes[tpl.access_class] || {}).output || 'disabled'; }
function docVerifyKeys(tpl) { var out = []; (tpl.validation || []).forEach(function (r) { (r.require_verified || []).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); }); return out; }

function docEmpty(v) { return v === undefined || v === null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === ''); }
var DOC_TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
function docField(tpl, id) { for (var i = 0; i < tpl.fields.length; i++) if (tpl.fields[i].id === id) return tpl.fields[i]; return null; }
/** Field-type checks, applied whenever a value is present (drafts included). */
function docTypeErrors(tpl, payload) {
  var errs = [];
  Object.keys(payload).forEach(function (k) { if (!docField(tpl, k)) errs.push('"' + k + '" is not a field on this form.'); });
  tpl.fields.forEach(function (f) {
    var v = payload[f.id];
    if (docEmpty(v)) return;
    var opts = (f.options || []).map(function (o) { return o.value; });
    if (f.type === 'text') { if (typeof v !== 'string' || v.length > 300) errs.push(f.label + ': use up to 300 characters.'); }
    else if (f.type === 'long_text') { if (typeof v !== 'string' || v.length > 6000) errs.push(f.label + ': use up to 6,000 characters.'); }
    else if (f.type === 'datetime') { if (typeof v !== 'string' || !DOC_TIME_RE.test(v) || isNaN(new Date(v).getTime())) errs.push(f.label + ': enter a date and time.'); }
    else if (f.type === 'select') { if (typeof v !== 'string' || opts.indexOf(v) < 0) errs.push(f.label + ': choose one of the listed options.'); }
    else if (f.type === 'multi_select') {
      if (!Array.isArray(v) || v.some(function (x) { return opts.indexOf(x) < 0; }) || v.some(function (x, i) { return v.indexOf(x) !== i; })) errs.push(f.label + ': choose from the listed options.');
    } else errs.push(f.label + ': this kind of field is not supported.');
  });
  return errs;
}
function docRuleMatches(rule, payload, state) {
  var ok = true;
  if (rule['if']) Object.keys(rule['if']).forEach(function (k) {
    var want = [].concat(rule['if'][k]), have = k === 'record_state' ? [state] : (docEmpty(payload[k]) ? [] : [].concat(payload[k]));
    var hit = rule.exact_match ? (have.length === want.length && want.every(function (w) { return have.indexOf(w) >= 0; }))
      : have.some(function (h) { return want.indexOf(h) >= 0; });
    if (!hit) ok = false;
  });
  if (rule.if_present && docEmpty(payload[rule.if_present])) ok = false;
  return ok;
}
/** Checks made when a document is finalized, submitted for review or reviewed. state = the state it is moving to. */
function docFinalErrors(tpl, payload, caseRef, state, verified, withRules) {
  var errs = [], label = function (id) { var f = docField(tpl, id); return f ? f.label : id; };
  tpl.fields.forEach(function (f) { if (f.required_to_finalize && docEmpty(payload[f.id])) errs.push(f.label + ' is required.'); });
  if (tpl.case_link === 'required' && docEmpty(caseRef)) errs.push('Choose who this document is about.');
  if (withRules !== false) (tpl.validation || []).forEach(function (rule) {
    if (!docRuleMatches(rule, payload, state)) return;
    (rule.require || []).forEach(function (id) { if (docEmpty(payload[id]) && errs.indexOf(label(id) + ' is required.') < 0) errs.push(label(id) + ' is required.'); });
    Object.keys(rule.reject_values || {}).forEach(function (id) {
      var bad = rule.reject_values[id], have = docEmpty(payload[id]) ? [] : [].concat(payload[id]);
      if (have.some(function (h) { return bad.indexOf(h) >= 0; })) errs.push(label(id) + ': the current answer does not allow this step.');
    });
    Object.keys(rule.exclusive_options || {}).forEach(function (id) {
      var only = rule.exclusive_options[id], have = docEmpty(payload[id]) ? [] : [].concat(payload[id]);
      if (have.length > 1 && have.some(function (h) { return only.indexOf(h) >= 0; })) errs.push(label(id) + ': that option cannot be combined with another.');
    });
    (rule.require_verified || []).forEach(function (k) { if (!(verified && verified[k] && verified[k].by)) errs.push('An authorized reviewer must confirm: ' + k.replace(/_/g, ' ') + '.'); });
  });
  return errs;
}
function docFail(list) { throw new Error('DENIED: ' + [].concat(list).join(' ')); }
/**
 * Works out the record that results from one action. It never saves anything.
 * old   the record as it is now, or null for a new one
 * inp   {id, action, payload, caseRef, reason}; action: draft | finalize | amend | submit | review | close
 * ctx   {siteId, siteType, user, role, now}; siteType is the site's type as the server knows it
 */
function docApply(old, tpl, inp, ctx) {
  var action = String(inp.action || ''), cur = old ? old.record_state : '', controlled = docControlled(tpl), next = '';
  var payload = inp.payload, caseRef = docEmpty(inp.caseRef) ? '' : String(inp.caseRef);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) docFail('The form could not be read.');
  if (!controlled) {
    if (action === 'draft' && (!old || cur === 'draft')) next = 'draft';
    else if (action === 'finalize' && (!old || cur === 'draft')) next = 'finalized';
    else if (action === 'amend' && (cur === 'finalized' || cur === 'amended')) next = 'amended';
  } else {
    if (action === 'draft' && (!old || cur === 'draft')) next = 'draft';
    else if (action === 'submit' && (!old || cur === 'draft')) next = 'in_review';
    else if ((action === 'review' || action === 'close') && cur === 'in_review') {
      if ((DOC_RANK[ctx.role] || 0) < DOC_RANK[DOC_REVIEW_ROLE]) docFail('Only a manager can complete this review.');
      next = action === 'review' ? 'reviewed' : 'closed_no_issue';
    }
  }
  if (!next) docFail('That step is not available for this document' + (cur ? ' (' + (DOC_STATE_LABEL[cur] || cur).toLowerCase() + ').' : '.'));
  if (next === 'amended' && docEmpty(inp.reason)) docFail('Give a reason for the amendment.');
  if (tpl.case_link === 'forbidden' && caseRef) docFail('This form is never linked to a person.');
  var errs = docTypeErrors(tpl, payload);
  if (next !== 'draft' && next !== 'closed_no_issue') errs = errs.concat(docFinalErrors(tpl, payload, caseRef, next, old ? old.verified : null, next !== 'in_review'));   // conditional rules and attestations are checked when the review is completed
  if (errs.length) docFail(errs);
  var clean = {};
  tpl.fields.forEach(function (f) { if (!docEmpty(payload[f.id])) clean[f.id] = typeof payload[f.id] === 'string' ? payload[f.id].trim() : payload[f.id]; });
  var rec = old ? JSON.parse(JSON.stringify(old)) : { record_id: inp.id, site: ctx.siteId, site_id: ctx.siteId, site_type_id_at_creation: ctx.siteType,
    template_id: tpl.id, template_version: tpl.version, record_revision: 0, created_at: ctx.now, created_by: ctx.user, revisions: [], verified: {} };
  if (old && cur !== 'draft') {   // a finalized or reviewed version is never overwritten: it moves into the history
    rec.revisions = (rec.revisions || []).concat([{ record_revision: old.record_revision, record_state: cur, payload: old.payload, case_ref: old.case_ref || '', updated_at: old.updated_at, updated_by: old.updated_by }]);
  }
  rec.payload = clean; rec.case_ref = caseRef; rec.record_state = next;
  if (next !== 'draft') rec.record_revision = (Number(rec.record_revision) || 0) + 1;
  if (next === 'amended') rec.amendments = (rec.amendments || []).concat([{ record_revision: rec.record_revision, reason: String(inp.reason).trim().slice(0, 500), by: ctx.user, at: ctx.now }]);
  if (next === 'reviewed' || next === 'closed_no_issue') { rec.reviewed_by = ctx.user; rec.reviewed_at = ctx.now; }
  rec.updated_at = ctx.now; rec.updated_by = ctx.user;
  return rec;
}
/** A reviewer confirms one attestation on a controlled review. Returns the changed record; never saves. */
function docAttest(old, tpl, key, ctx) {
  if ((DOC_RANK[ctx.role] || 0) < DOC_RANK[DOC_REVIEW_ROLE]) docFail('Only a manager can confirm this.');
  if (docVerifyKeys(tpl).indexOf(key) < 0) docFail('That is not something this form asks a reviewer to confirm.');
  if (old.record_state !== 'in_review') docFail('This can only be confirmed while the document is in review.');
  var rec = JSON.parse(JSON.stringify(old));
  rec.verified = rec.verified || {}; rec.verified[key] = { by: ctx.user, at: ctx.now };
  rec.updated_at = ctx.now; rec.updated_by = ctx.user;
  return rec;
}
