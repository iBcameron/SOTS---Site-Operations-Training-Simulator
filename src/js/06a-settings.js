/* =====================================================================
   SERVICE SETTINGS
   A site's setting says what kind of service it is. It sets the wording for the people served
   and for the spaces they live in. Managers can change both, and can switch individual forms
   off for a site, so one app serves housing, shelters, care homes, youth care and more.
   Records always store the same field names; only the words on screen change.
   ===================================================================== */
const SETTINGS={
  transitional:{l:'Transitional or bridge housing',person:['participant','participants'],unit:['unit','units']},
  supportive:{l:'Supportive (permanent) housing',person:['resident','residents'],unit:['unit','units']},
  shelter:{l:'Emergency shelter',person:['guest','guests'],unit:['bed','beds']},
  transition:{l:'Transition house',person:['resident','residents'],unit:['room','rooms']},
  group:{l:'Group home / community living',person:['resident','residents'],unit:['room','rooms']},
  care:{l:'Care home / assisted living',person:['resident','residents'],unit:['room','rooms']},
  youth:{l:'Youth residence',person:['youth','youth'],unit:['room','rooms']},
  halfway:{l:'Halfway house',person:['resident','residents'],unit:['room','rooms']},
  treatment:{l:'Treatment or recovery residence',person:['client','clients'],unit:['room','rooms']}};
const siteSetting=()=>{const s=site()||{};return SETTINGS[s.setting]?s.setting:(s.kind==='housing'?'supportive':'transitional')};
const settingOf=k=>{const s=(S().sites||{})[k]||{};return SETTINGS[s.setting]?s.setting:(s.kind==='housing'?'supportive':'transitional')};
/* Sets a site's service setting. The page set follows it: supportive housing uses the community pages, every other setting the residential program pages. */
function setSiteSetting(s,v){if(!SETTINGS[v])return;s.setting=v;delete s.terms;const kind=v==='supportive'?'housing':'shelter';if((s.kind||'shelter')!==kind||!s.program){s.kind=kind;s.program=kind==='housing'?'fulltime':'transitional'}}
function siteTerms(){const s=site()||{},d=SETTINGS[siteSetting()],t=s.terms||{};const w=(v,f)=>String(v||'').trim().toLowerCase()||f;
  return {person:w(t.person,d.person[0]),people:w(t.people,d.person[1]),unit:w(t.unit,d.unit[0]),units:w(t.units,d.unit[1])}}
/* Pages that run a workplace rather than teach a shift. Hidden at every site until someone who can edit the site turns them on. */
const OPS_PAGES=['schedule','schedreq','schedpref','rent','parking','pets','requisitions','inventory','archive','foodbank','guestunit'];
const opsOn=()=>!!(site()||{}).ops;
/* Pages for the people who run a site: the occupancy census, the intake list, escalation records, the no-trespass list and the
   safety audit. In a class, students do not see them unless the instructor turns them on for the site. Supervisors and up always do. */
const MGMT_PAGES=['site','intakes','escalations','trespass','safetyaudit'];
const mgmtHidden=()=>CLASSROOM&&(RANK[ROLE]??0)<RANK.Supervisor&&!(site()||{}).mgmt;
const mgmtOnly=id=>mgmtHidden()&&MGMT_PAGES.includes(id)&&!((site()||{}).hidden||[]).includes(id); /* hidden only because the reader is a student */
const hiddenPages=()=>{let h=(site()||{}).hidden||[];if(!opsOn())h=h.concat(OPS_PAGES);return mgmtHidden()?h.concat(MGMT_PAGES):h};

/* ---- Wording: swap "participant" and "unit" in the app's own labels for the site's words.
   Only headings, labels, buttons, menu items and help text are touched, never what someone typed. ---- */
const TERM_SEL='h1,h2,h3,th,label,button,legend,option,summary,.meta,.sub,.hint,.nitem,.ngrp,.banner,.infob,.sopref,.empty,.pill,.qa,.toolbar,.card>b,.card>p,.ref li,.ref p,.ref td';
let TERM_KEY='';
function termRules(){const t=siteTerms();if(t.person==='participant'&&t.unit==='unit')return null;
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1),rules=[];
  if(t.unit!=='unit'){rules.push([/\bUnit Room Check/g,cap(t.unit)+' Check'],[/\bunit room check/g,t.unit+' check'],[/\bUnits\b/g,cap(t.units)],[/\bunits\b/g,t.units],[/\bUnit\b/g,cap(t.unit)],[/\bunit\b/g,t.unit])}
  if(t.person!=='participant'){rules.push([/\bParticipants\b/g,cap(t.people)],[/\bparticipants\b/g,t.people],[/\bParticipant\b/g,cap(t.person)],[/\bparticipant\b/g,t.person])}
  return rules}
function applyTerms(root){const rules=termRules();if(!rules||!root)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){const el=n.parentElement;if(!el||!/[Pp]articipant|[Uu]nit/.test(n.nodeValue)||!el.closest(TERM_SEL)||el.closest('textarea,[data-typed]'))continue;
    let s=n.nodeValue;for(const [a,b] of rules)s=s.replace(a,b);if(s!==n.nodeValue)n.nodeValue=s}}
if(typeof MutationObserver!=='undefined')new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes){if(n.nodeType===1)applyTerms(n);else if(n.nodeType===3&&n.parentElement)applyTerms(n.parentElement)}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---- The card on Site Info where a manager sets the site's setting, wording and forms ---- */
function settingCardHTML(){if(!siteEditable())return'';const s=site(),t=siteTerms(),hid=hiddenPages();
  const pages=NAV.flatMap(([g,items])=>g==='This site'||g==='Reference'||g==='Today'||g==='Documents'||g==='HATS'?[]:items.map(([id,l])=>[id,l||(M[id]&&M[id].nav)||id,g])).filter(([id])=>{const w=(M[id]&&M[id].kinds)||PAGE_KIND[id];return (!w||w.includes(siteKind()))&&(opsOn()||!OPS_PAGES.includes(id))});
  return `<h2 style="font-size:18px">Service setting, wording and forms</h2>
  <div class="card" style="margin-bottom:18px;max-width:980px" id="settingCard">
   <div class="grid g2">
    <div class="fld"><label for="st_setting">Service setting</label><select id="st_setting">${Object.entries(SETTINGS).map(([k,o])=>`<option value="${k}" ${k===siteSetting()?'selected':''}>${o.l}</option>`).join('')}</select><span class="hint">Sets the usual wording for this kind of service. Change the words below to match your lesson.</span></div>
    <div class="fld"><label for="st_person">The people served are called (one / many)</label><div style="display:flex;gap:8px"><input id="st_person" data-typed value="${esc(t.person)}" aria-label="One person"><input id="st_people" data-typed value="${esc(t.people)}" aria-label="Many people"></div></div>
    <div class="fld"><label for="st_unit">Their space is called (one / many)</label><div style="display:flex;gap:8px"><input id="st_unit" data-typed value="${esc(t.unit)}" aria-label="One space"><input id="st_units" data-typed value="${esc(t.units)}" aria-label="Many spaces"></div></div>
   </div>
   <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:14px 0 0"><input type="checkbox" id="st_ops" ${opsOn()?'checked':''} style="margin-top:3px"> <span data-typed><b>Show the operations pages at this site</b><br><span class="meta">Schedule builder, schedule requests and preferences, rent, parking, pets, requisitions, inventory and the archive. These run a workplace and are not needed for assignments, so they start hidden. Nothing in them is deleted.</span></span></label>
   ${CLASSROOM?`<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:14px 0 0"><input type="checkbox" id="st_mgmt" ${s.mgmt?'checked':''} style="margin-top:3px"> <span><b>Let students open the management pages at this site</b><br><span class="meta">The occupancy census (Participants &amp; Units), intakes, escalation records, the no-trespass list and the monthly safety audit. These are a supervisor's or manager's work, so students do not see them unless you tick this. You always see them. Nothing in them is deleted.</span></span></label>`:''}
   <b style="display:block;margin:14px 0 4px">Forms and pages shown at this site</b>
   <p class="meta" style="margin:0 0 8px">Untick anything this site doesn't use. Entries already made are kept and come back if the form is turned on again.</p>
   <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:4px 14px">${pages.map(([id,l])=>`<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-page="${id}" ${hid.includes(id)?'':'checked'}> <span data-typed>${esc(l)}</span></label>`).join('')}</div>
  </div>`}
function bindSettingCard(){const c=$('#settingCard');if(!c)return;const k=curSite();
  $('#st_setting').onchange=e=>cfgSave(()=>{setSiteSetting(CFG.sites[k],e.target.value)},'Service setting changed');
  const term=(id,f)=>{$(id).onchange=e=>cfgSave(()=>{const s=CFG.sites[k];s.terms=Object.assign({},s.terms,{[f]:e.target.value.trim().toLowerCase()})},'Wording saved')};
  term('#st_person','person');term('#st_people','people');term('#st_unit','unit');term('#st_units','units');
  $('#st_ops').onchange=e=>cfgSave(()=>{const s=CFG.sites[k];if(e.target.checked)s.ops=true;else delete s.ops},e.target.checked?'Operations pages shown':'Operations pages hidden');
  if($('#st_mgmt'))$('#st_mgmt').onchange=e=>cfgSave(()=>{const s=CFG.sites[k];if(e.target.checked)s.mgmt=true;else delete s.mgmt},e.target.checked?'Students can open the management pages':'Management pages hidden from students');
  c.querySelectorAll('[data-page]').forEach(b=>b.onchange=()=>cfgSave(()=>{const s=CFG.sites[k],h=new Set(s.hidden||[]);b.checked?h.delete(b.dataset.page):h.add(b.dataset.page);s.hidden=[...h]},b.checked?'Form turned on':'Form turned off'))}
