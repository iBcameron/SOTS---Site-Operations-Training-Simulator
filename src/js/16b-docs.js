/* =====================================================================
   DOCUMENTS: the template library
   The catalogue and its rules are built in below (src/templates/catalog.json, src/shared/doc-rules.js).
   Connected copy: documents are listed and saved through the server, which checks every step, and they
   are not kept in this browser. Practice copy: the same rules run here and documents stay in this browser.
   ===================================================================== */
var DOC_CATALOG={{TEMPLATE_CATALOG}};
{{DOC_RULES}}

let DOCS=null,DOCS_SITE='',DOCS_ERR='',DOCS_BUSY=false,DOC_OPEN=null; /* DOC_OPEN: {id,tpl,rec|null,payload,caseRef} */
const docClassroom=()=>MODE==='api'?CLASSROOM:true;
const docMayUse=t=>!!t&&docRoleMay(ROLE,t.access_class,docClassroom());
const docLocal=()=>{LOCAL.docs=LOCAL.docs||{};return LOCAL.docs[curSite()]||(LOCAL.docs[curSite()]=[])};
const docErr=e=>String((e&&e.message)||e||'That did not work.').replace(/^.*DENIED:\s*/,'');
async function docLoad(){const k=curSite();
  if(MODE!=='api'){const s=site();DOCS={siteType:docSiteType(s),templates:docTemplatesFor(s).filter(docMayUse).map(t=>t.id),docs:docLocal().filter(d=>docMayUse(docTemplate(d.template_id,d.template_version)))};DOCS_SITE=k;DOCS_ERR='';return}
  if(DOCS_BUSY)return;DOCS_BUSY=true;try{DOCS=await API.run('docList',k);DOCS_SITE=k;DOCS_ERR=''}catch(e){DOCS=null;DOCS_SITE=k;DOCS_ERR=docErr(e)}DOCS_BUSY=false;if(cur==='docs')render()}
async function docSend(inp){const k=curSite();
  if(MODE==='api')return API.run('docSave',k,inp.id,inp.tpl.id,inp.caseRef||'',JSON.stringify(inp.payload),inp.action,inp.reason||'');
  const list=docLocal(),old=list.find(d=>d.record_id===inp.id)||null,s=site();
  if(!old&&(!docSiteType(s)||!docTemplatesFor(s).includes(inp.tpl)))throw new Error('That form is not available at this site.');
  if(inp.caseRef&&!(PPL[k]||[]).some(p=>p.id===inp.caseRef))throw new Error('The person chosen is not on this site\'s roster.');
  const rec=docApply(old,inp.tpl,inp,{siteId:k,siteType:docSiteType(s),user:me()||'Practice user',role:ROLE,now:new Date().toISOString()});
  const i=list.indexOf(old);if(i<0)list.unshift(rec);else list[i]=rec;persistLocal();return rec}
async function docConfirm(rec,tpl,key){const k=curSite();
  if(MODE==='api')return API.run('docVerify',k,rec.record_id,key);
  const list=docLocal(),i=list.findIndex(d=>d.record_id===rec.record_id);const out=docAttest(list[i],tpl,key,{user:me()||'Practice user',role:ROLE,now:new Date().toISOString()});list[i]=out;persistLocal();return out}

/* dates: the form shows local time; the record stores it with its offset from UTC */
const docToIso=v=>{if(!v)return'';const d=new Date(v);if(isNaN(d))return v;const o=-d.getTimezoneOffset(),p=n=>String(Math.abs(n)).padStart(2,'0');return v.slice(0,16)+':00'+(o>=0?'+':'-')+p(Math.trunc(Math.abs(o)/60))+':'+p(Math.abs(o)%60)};
const docFromIso=v=>docWhen(v).replace(' ','T');
const docWhen=v=>{if(!v)return'';const d=new Date(v);if(isNaN(d))return String(v);const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
const docPerson=id=>{const p=id&&personById(id);const u=siteTerms().unit;return p?`${u.charAt(0).toUpperCase()+u.slice(1)} ${p.unit||'?'} · ${p.name}`:(id?'Reference '+String(id).slice(-6):'')};
const docShow=(f,v)=>docEmpty(v)?'':f.type==='datetime'?docWhen(v):f.type==='select'?((f.options.find(o=>o.value===v)||{}).label||v):f.type==='multi_select'?v.map(x=>(f.options.find(o=>o.value===x)||{}).label||x).join(', '):String(v);
let DOC_FILTER='all',DOC_Q='';
const DOC_FILTERS={all:['All',()=>true],draft:['Draft',d=>d.record_state==='draft'],review:['In review',d=>d.record_state==='in_review'],final:['Finalized',d=>['finalized','amended','reviewed','closed_no_issue'].includes(d.record_state)]};
/* Matches on what the list already shows (reference, form, person, status), never on the content of a document. */
const docMatch=d=>{const q=DOC_Q.trim().toLowerCase();if(!q)return true;const t=docTemplate(d.template_id,d.template_version)||{};return [d.record_id,t.id,t.title,docPerson(d.case_ref),DOC_STATE_LABEL[d.record_state],d.updated_by].some(x=>String(x||'').toLowerCase().includes(q))};
const docPill=s=>`<span class="pill ${s==='draft'||s==='in_review'?'p-warn':'p-ok'}">${esc(DOC_STATE_LABEL[s]||s)}</span>`;

function renderDocs(v){const k=curSite();
  if(DOCS_SITE!==k){DOCS=null;DOCS_ERR='';DOC_OPEN=null;DOCS_SITE=k}
  if(DOC_OPEN)return renderDocForm(v);
  if(DOCS===null&&!DOCS_ERR){docLoad();if(DOCS===null){v.innerHTML='<div data-typed><h1>Documents</h1><div class="card empty">Loading…</div></div>';return}}
  if(DOCS_ERR){v.innerHTML=`<div data-typed><h1>Documents</h1><div class="infob warn">${esc(DOCS_ERR)}</div><button class="btn" type="button" id="docRetry">Try again</button></div>`;$('#docRetry').onclick=()=>{DOCS_ERR='';render()};return}
  const type=DOCS.siteType,can=DOCS.templates.map(id=>docTemplate(id)).filter(Boolean),all=docTemplatesOfType(type);
  const card=t=>`<div class="card" style="display:flex;flex-direction:column;gap:6px"><b>${esc(t.title)}</b><span class="meta" style="margin:0">${esc(t.id)} · ${esc(t.purpose)}</span><span style="flex:1"></span><div><button class="btn sm pri" type="button" data-new="${t.id}" ${CAN_WRITE?'':'disabled'}>＋ New</button></div></div>`;
  const grid=l=>`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-bottom:16px">${l.map(card).join('')}</div>`;
  const docs=DOCS.docs.slice().sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)));
  v.innerHTML=`<div data-typed><h1>Documents<span class="sopref">${esc(type?docSiteTypeName(type):'No service setting')}</span></h1>
  <p class="sub">Blank forms for this kind of service. A document is saved as a draft, then finalized. A finalized document is never overwritten: changes are added as amendments.</p>
  ${!type?`<div class="infob warn">This site has no service setting yet, so no forms can be started. ${siteEditable()?'Choose one under <b>This site → Site Info</b>.':'Ask the person who manages this site to choose one.'}</div>`:
   `${can.filter(t=>t.kind==='shared').length?`<h2 style="font-size:17px">Forms every site uses</h2>${grid(can.filter(t=>t.kind==='shared'))}`:''}
    ${can.filter(t=>t.kind!=='shared').length?`<h2 style="font-size:17px">Forms for this setting</h2>${grid(can.filter(t=>t.kind!=='shared'))}`:''}
    ${can.length?'':'<div class="card empty">No forms are available to your role at this site.</div>'}`}
  ${type&&siteEditable()?`<details class="card" style="margin-bottom:16px"><summary style="cursor:pointer;font-weight:600">Forms turned on at this site</summary>
    <p class="meta" style="margin:8px 0">The two controlled review forms (C12, C13) are off unless turned on here. They are internal review records only: nothing in this app issues, prints or serves a notice.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:4px 14px">${all.map(t=>`<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-tpl="${t.id}" ${docEnabled(site(),t)?'checked':''}> <span>${esc(t.id)} · ${esc(t.title)}</span></label>`).join('')}</div></details>`:''}
  <h2 style="font-size:17px">Documents at this site</h2>
  <div class="toolbar">${Object.entries(DOC_FILTERS).map(([k,[l,f]])=>`<button type="button" class="chip ${DOC_FILTER===k?'on':''}" data-docf="${k}">${l} · ${docs.filter(f).length}</button>`).join('')}
   <input class="search" id="docSearch" aria-label="Search documents by reference, form or person" placeholder="Reference, form or person…" value="${esc(DOC_Q)}"></div>
  <div class="tblwrap"><table><thead><tr><th>Form</th><th>About</th><th>Status</th><th>Last changed</th><th>By</th><th></th></tr></thead><tbody>
  ${docs.filter(DOC_FILTERS[DOC_FILTER][1]).filter(docMatch).map(d=>{const t=docTemplate(d.template_id,d.template_version);return `<tr><td><b>${esc(t.title)}</b><br><span class="meta" style="margin:0">${esc(t.id)} v${esc(d.template_version)} · ${esc(String(d.record_id).slice(-8))}</span></td><td>${esc(docPerson(d.case_ref))}</td><td>${docPill(d.record_state)}${d.record_revision>1?` <span class="meta" style="margin:0">rev ${d.record_revision}</span>`:''}</td><td>${esc(docWhen(d.updated_at))}</td><td>${esc(d.updated_by||'')}</td><td style="text-align:right"><button class="btn sm" type="button" data-open="${esc(d.record_id)}">Open</button></td></tr>`}).join('')||`<tr><td colspan="6" class="empty">${docs.length?'No documents match.':'No documents yet.'}</td></tr>`}
  </tbody></table></div></div>`;
  v.querySelectorAll('[data-docf]').forEach(b=>b.onclick=()=>{DOC_FILTER=b.dataset.docf;render()});
  const ds=$('#docSearch');if(ds)ds.oninput=()=>{DOC_Q=ds.value;clearTimeout(window._dst);window._dst=setTimeout(()=>{render();const n=$('#docSearch');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)};
  v.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{const t=docTemplate(b.dataset.new);DOC_OPEN={id:uid(),tpl:t,rec:null,payload:{},caseRef:''};render()});
  v.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const d=DOCS.docs.find(x=>x.record_id===b.dataset.open);DOC_OPEN={id:d.record_id,tpl:docTemplate(d.template_id,d.template_version),rec:d,payload:clone(d.payload||{}),caseRef:d.case_ref||''};render()});
  v.querySelectorAll('[data-tpl]').forEach(b=>b.onchange=async()=>{const id=b.dataset.tpl,t=docTemplate(id);await cfgSave(()=>{const s=CFG.sites[k],d=s.docs||{},on=new Set(d.on||[]),off=new Set(d.off||[]);
    if(b.checked){off.delete(id);if(!t.enabled_by_default)on.add(id)}else{on.delete(id);if(t.enabled_by_default)off.add(id)}s.docs={on:[...on],off:[...off]}},b.checked?'Form turned on':'Form turned off');DOCS=null;render()})}

function renderDocForm(v){const o=DOC_OPEN,t=o.tpl,rec=o.rec,state=rec?rec.record_state:'new',ctl=docControlled(t);
  const amending=o.amending===true,edit=CAN_WRITE&&(state==='new'||state==='draft'||amending),reviewer=(RANK[ROLE]??0)>=RANK[DOC_REVIEW_ROLE];
  const people=(PPL[curSite()]||[]).filter(p=>p.status==='Active'||p.id===o.caseRef);
  const fld=f=>{const val=o.payload[f.id],id='df_'+f.id,req=f.required_to_finalize?' <span class="meta" style="margin:0">(needed to finalize)</span>':'';
    if(!edit)return `<div class="fld" style="grid-column:${f.type==='long_text'?'1/-1':'auto'}"><label>${esc(f.label)}</label><div style="white-space:pre-wrap;min-height:22px">${esc(docShow(f,val))||'<span class="meta" style="margin:0">Not recorded</span>'}</div></div>`;
    const hint=f.reference_only?'<span class="hint">A reference only: where the approved record is kept. Don\'t type the details themselves.</span>':'';
    if(f.type==='long_text')return `<div class="fld" style="grid-column:1/-1"><label for="${id}">${esc(f.label)}${req}</label><textarea id="${id}" data-f="${f.id}" rows="3">${esc(val||'')}</textarea>${hint}</div>`;
    if(f.type==='select')return `<div class="fld"><label for="${id}">${esc(f.label)}${req}</label><select id="${id}" data-f="${f.id}"><option value="">—</option>${f.options.map(x=>`<option value="${esc(x.value)}" ${x.value===val?'selected':''}>${esc(x.label)}</option>`).join('')}</select></div>`;
    if(f.type==='multi_select')return `<div class="fld" style="grid-column:1/-1"><label>${esc(f.label)}${req}</label><div style="display:flex;flex-wrap:wrap;gap:6px" data-multi="${f.id}">${f.options.map(x=>`<label class="chip" style="cursor:pointer"><input type="checkbox" value="${esc(x.value)}" ${(val||[]).includes(x.value)?'checked':''}> ${esc(x.label)}</label>`).join('')}</div></div>`;
    return `<div class="fld"><label for="${id}">${esc(f.label)}${req}</label><input id="${id}" data-f="${f.id}" type="${f.type==='datetime'?'datetime-local':'text'}" value="${esc(f.type==='datetime'?docFromIso(val):(val||''))}">${hint}</div>`};
  const keys=docVerifyKeys(t),ver=(rec&&rec.verified)||{};
  v.innerHTML=`<div data-typed><div class="toolbar" style="margin:0 0 8px"><button class="btn" type="button" id="docBack">← All documents</button><span style="flex:1"></span>${state==='new'?'<span class="pill">New</span>':docPill(state)}</div>
  <h1>${esc(t.title)}<span class="sopref">${esc(t.id)} · version ${esc(t.version)}</span></h1>
  <p class="sub">${esc(t.purpose)}</p>
  <div class="infob" style="margin-bottom:10px"><b>Guidance.</b> ${esc(t.staff_guidance)}${t.workflow_note?`<br><span class="meta" style="margin:0">${esc(t.workflow_note)}</span>`:''}</div>
  ${amending?'<div class="infob warn" style="margin-bottom:10px">You are amending a finalized document. The earlier version is kept in the history below.</div>':''}
  <div class="card"><div class="grid g2">
   ${t.case_link==='forbidden'?'':`<div class="fld" style="grid-column:1/-1"><label for="docCase">About ${t.case_link==='required'?'<span class="meta" style="margin:0">(needed to finalize)</span>':'<span class="meta" style="margin:0">(optional: leave blank where an anonymous record is allowed)</span>'}</label>${edit?`<select id="docCase"><option value="">— no one selected —</option>${people.map(p=>`<option value="${esc(p.id)}" ${p.id===o.caseRef?'selected':''}>${esc(docPerson(p.id))}</option>`).join('')}</select>`:`<div>${esc(docPerson(o.caseRef))||'<span class="meta" style="margin:0">No one selected</span>'}</div>`}</div>`}
   ${t.fields.map(fld).join('')}
   ${amending?'<div class="fld" style="grid-column:1/-1"><label for="docReason">Reason for the amendment <span class="meta" style="margin:0">(required)</span></label><input id="docReason" type="text"></div>':''}
  </div>
  <div class="qa" style="margin-top:12px">
   ${edit&&!amending?`<button class="btn" type="button" data-act="draft">Save draft</button><button class="btn pri" type="button" data-act="${ctl?'submit':'finalize'}">${ctl?'Send for review':'Finalize'}</button>`:''}
   ${amending?'<button class="btn pri" type="button" data-act="amend">Save amendment</button><button class="btn" type="button" id="docCancelAmend">Cancel</button>':''}
   ${!amending&&CAN_WRITE&&(state==='finalized'||state==='amended')?'<button class="btn" type="button" id="docAmend">Amend</button>':''}
   ${ctl&&state==='in_review'&&reviewer?'<button class="btn pri" type="button" data-act="review">Mark reviewed</button><button class="btn" type="button" data-act="close">Close, no issue</button>':''}
   ${rec&&docOutput(t)==='internal_allowed'?'<button class="btn" type="button" id="docPrint">⇩ Internal copy</button>':rec?'<span class="meta" style="margin:0">Copies and exports are turned off for this kind of record.</span>':''}
  </div></div>
  ${ctl&&rec&&keys.length?`<div class="card" style="margin-top:12px"><b>Reviewer confirmations</b><p class="meta" style="margin:4px 0 8px">Each is confirmed by a manager while the document is in review. Nothing typed into the form counts as a confirmation.</p>
    ${keys.map(k2=>`<div style="display:flex;gap:10px;align-items:center;margin:4px 0"><span style="flex:1">${esc(k2.replace(/_/g,' '))}</span>${ver[k2]?`<span class="pill p-ok">Confirmed</span><span class="meta" style="margin:0">${esc(ver[k2].by)} · ${esc(docWhen(ver[k2].at))}</span>`:state==='in_review'&&reviewer?`<button class="btn sm" type="button" data-verify="${esc(k2)}">Confirm</button>`:'<span class="pill p-warn">Not confirmed</span>'}</div>`).join('')}</div>`:''}
  ${rec?`<div class="card" style="margin-top:12px"><b>Record</b><p class="meta" style="margin:4px 0 0">Reference ${esc(rec.record_id)} · revision ${esc(rec.record_revision)} · site type when created: ${esc(docSiteTypeName(rec.site_type_id_at_creation)||rec.site_type_id_at_creation)}<br>Created ${esc(docWhen(rec.created_at))} by ${esc(rec.created_by)} · last changed ${esc(docWhen(rec.updated_at))} by ${esc(rec.updated_by)}${rec.reviewed_by?`<br>Reviewed ${esc(docWhen(rec.reviewed_at))} by ${esc(rec.reviewed_by)}`:''}</p>
    ${(rec.amendments||[]).map(a=>`<p class="meta" style="margin:6px 0 0">Amendment (revision ${esc(a.record_revision)}) · ${esc(docWhen(a.at))} · ${esc(a.by)}: ${esc(a.reason)}</p>`).join('')}
    ${(rec.revisions||[]).length?`<details style="margin-top:8px"><summary style="cursor:pointer">Earlier versions (${rec.revisions.length})</summary>${rec.revisions.map(r=>`<div style="border-top:1px solid var(--line);margin-top:8px;padding-top:6px"><b>Revision ${esc(r.record_revision)} · ${esc(DOC_STATE_LABEL[r.record_state]||r.record_state)}</b> <span class="meta" style="margin:0">${esc(docWhen(r.updated_at))} · ${esc(r.updated_by)}</span>${t.fields.filter(f=>!docEmpty((r.payload||{})[f.id])).map(f=>`<div style="margin-top:4px"><span class="meta" style="margin:0">${esc(f.label)}</span><div style="white-space:pre-wrap">${esc(docShow(f,r.payload[f.id]))}</div></div>`).join('')}</div>`).join('')}</details>`:''}</div>`:''}
  </div>`;
  const read=()=>{if(!edit)return;const p={};v.querySelectorAll('[data-f]').forEach(el=>{const f=docField(t,el.dataset.f);const x=f.type==='datetime'?docToIso(el.value):el.value;if(!docEmpty(x))p[f.id]=x});
    v.querySelectorAll('[data-multi]').forEach(el=>{const x=[...el.querySelectorAll('input:checked')].map(i=>i.value);if(x.length)p[el.dataset.multi]=x});o.payload=p;const c=$('#docCase');if(c)o.caseRef=c.value};
  const leave=()=>{DOC_OPEN=null;DOCS=null;render()};
  $('#docBack').onclick=leave;
  v.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{read();const action=b.dataset.act,reason=amending?$('#docReason').value:'';b.disabled=true;
    try{const rec2=await docSend({id:o.id,tpl:t,payload:o.payload,caseRef:o.caseRef,action,reason});toast(action==='draft'?'Draft saved':DOC_STATE_LABEL[rec2.record_state]);DOC_OPEN={id:o.id,tpl:t,rec:rec2,payload:clone(rec2.payload||{}),caseRef:rec2.case_ref||''};DOCS=null;render()}
    catch(e){b.disabled=false;await ask({title:'This document can\'t be saved yet',body:esc(docErr(e)),ok:'OK',cancel:''})}});
  const am=$('#docAmend');if(am)am.onclick=()=>{o.amending=true;render()};
  const ca=$('#docCancelAmend');if(ca)ca.onclick=()=>{DOC_OPEN={id:o.id,tpl:t,rec,payload:clone(rec.payload||{}),caseRef:rec.case_ref||''};render()};
  v.querySelectorAll('[data-verify]').forEach(b=>b.onclick=async()=>{try{const r2=await docConfirm(rec,t,b.dataset.verify);DOC_OPEN={id:o.id,tpl:t,rec:r2,payload:clone(r2.payload||{}),caseRef:r2.case_ref||''};render()}catch(e){toast(docErr(e),'err')}});
  const pr=$('#docPrint');if(pr)pr.onclick=()=>docCopy(rec,t)}

/* An internal copy for the access classes that allow one. Draft copies are marked as drafts. */
function docCopy(rec,t){if(docOutput(t)!=='internal_allowed')return toast('Copies are turned off for this kind of record.','err');
  const draft=rec.record_state==='draft'||rec.record_state==='in_review';
  const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(t.title)} ${esc(rec.record_id)}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;color:#111}h1{font-size:20px;margin:0}dt{font-weight:600;margin-top:10px}dd{margin:2px 0 0;white-space:pre-wrap}.m{color:#555;font-size:12px}.d{border:2px solid #b45309;color:#b45309;padding:6px 10px;font-weight:700;margin:10px 0}</style></head><body>
<div class="m">${esc(site().name)} · Internal copy</div><h1>${esc(t.title)}</h1><div class="m">${esc(t.id)} · version ${esc(rec.template_version)} · record ${esc(rec.record_id)} · ${esc(DOC_STATE_LABEL[rec.record_state]||rec.record_state)} · revision ${esc(rec.record_revision)}</div>
${draft?'<div class="d">DRAFT: not finalized</div>':''}
<dl>${t.case_link==='forbidden'?'':`<dt>About</dt><dd>${esc(docPerson(rec.case_ref))||'No one selected'}</dd>`}${t.fields.map(f=>`<dt>${esc(f.label)}</dt><dd>${esc(docShow(f,(rec.payload||{})[f.id]))||'Not recorded'}</dd>`).join('')}</dl>
<hr><div class="m">Created ${esc(docWhen(rec.created_at))} by ${esc(rec.created_by)} · last changed ${esc(docWhen(rec.updated_at))} by ${esc(rec.updated_by)}${(rec.amendments||[]).map(a=>`<br>Amended (revision ${esc(a.record_revision)}) ${esc(docWhen(a.at))} by ${esc(a.by)}: ${esc(a.reason)}`).join('')}</div></body></html>`;
  download(`SOTS-${t.id}-${String(rec.record_id).slice(-8)}-${draft?'DRAFT':'final'}.html`,html)}
