/* =====================================================================
   SHIFT ROUTINES BY SERVICE SETTING, AND THE FOLLOW-UP QUEUE
   The nine settings differ in what a worker does on shift, not only in the names of the forms.
   Each setting adds its own shift tasks, its own rows on the daily routine and a quick view on Today.
   The quick view never shows protected details (for example safe-contact instructions): counts only.
   ===================================================================== */
const docsHere=()=>MODE==='api'?(typeof DOCS!=='undefined'&&DOCS&&DOCS_SITE===curSite()?DOCS.docs||[]:null):(((LOCAL&&LOCAL.docs)||{})[curSite()]||[]);
const docDay=x=>{const d=new Date(x);return isNaN(d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/* Counts documents of one form. Returns null when the list isn't loaded (connected copy before Documents is opened). */
function docCount(tid,f){const d=docsHere();if(!d)return null;return d.filter(x=>x.template_id===tid&&(!f||f(x))).length}
const docToday=x=>docDay(x.created_at)===today();
const countPill=(n,word,cls)=>n==null?pill('Open Documents',''):pill(`${n} ${word}`,cls||(n?'ok':''));
const SETTING_SHIFT={
 transitional:{tasks:['Check which move-ins and move-outs are expected this week','Read each open housing stability plan before a check-in','Follow up on outstanding repairs before they are asked about twice','Record move-on readiness as it changes, not at the end of the stay'],
  rows:x=>[['Shift start','Outstanding repairs','Know what is broken, who reported it and what the person was told.',pill(`${x.wo} open`,x.wo?'warn':'ok'),'workorders'],
   ['This week','Housing stability plans','Read the plan before each check-in; record what the person says in their own words.',countPill(docCount('B01'),'on file'),'docs']],
  quick:x=>[['Outstanding repairs',x.wo,x.wo?'warn':'ok','workorders'],['Urgent repairs',x.woUrgent,x.woUrgent?'bad':'ok','workorders'],['Spaces free',x.free,'','site'],['New inquiries',x.newInt,x.newInt?'warn':'ok','intakes']]},
 supportive:{tasks:['Confirm the basis for entry before going into anyone\'s home','Coordinate repairs with the resident: agree a time, do not just arrive','Record tenancy concerns as facts and what support was offered','Check which sustainment plans have a review due'],
  rows:x=>[['Before any entry','Basis for entering a home','Resident agreement, lawful notice or a verified exception. If it is unverified, do not enter.',countPill(docCount('S02',docToday),'today'),'docs'],
   ['This week','Tenancy sustainment plans','Support is offered, not required. Record accepted, declined or later.',countPill(docCount('S01'),'on file'),'docs']],
  quick:x=>[['Outstanding repairs',x.wo,x.wo?'warn':'ok','workorders'],['Urgent repairs',x.woUrgent,x.woUrgent?'bad':'ok','workorders'],['Homes vacant',x.free,'','site']]},
 shelter:{tasks:['Count beds at the start of the shift: occupied, free, being cleaned, out of service','Record every request for a bed, including when there is no space','When there is no space, record what was offered instead','Turn over vacated beds: strip, clean, remake, mark ready','Overnight: safety rounds at the interval your site sets'],
  rows:x=>[['Shift start','Bed count','Free, being cleaned and out of service. Tell the next request the truth about space.',pill(`${x.free} free of ${x.total}`,x.free?'ok':'bad'),'site'],
   ['Whole shift','Bed requests and turn-aways','Every request gets a Bed placement record, including "no space". Record what was offered instead.',(()=>{const n=docCount('E01',docToday),ns=docCount('E01',d=>docToday(d)&&(d.payload||{}).placement==='no_space');return n==null?pill('Open Documents',''):pill(`${n} today${ns?` · ${ns} no space`:''}`,ns?'warn':n?'ok':'')})(),'docs'],
   ['Overnight','Safety rounds and bed turnover','Record each bed as occupied, vacant, cleaning or out of service.',countPill(docCount('E02',docToday),'today'),'docs']],
  quick:x=>[['Beds free',x.free,x.free?'ok':'bad','site'],['Beds occupied',x.occ,'','site'],['Out of service',x.oos,x.oos?'warn':'','site'],['Turned away today',docCount('E01',d=>docToday(d)&&(d.payload||{}).placement==='no_space'),'warn','docs']]},
 transition:{tasks:['Read the safe-contact instructions before answering the phone or the door','Never confirm or deny that someone lives here; take a message and a callback number','Check every arrival against the approved list before opening the door','Keep addresses, schedules and photos out of general notes and handoffs','Refer in the handoff to a record by its reference, not by its details'],
  rows:x=>[['Shift start','Read the safe-contact instructions','Who may be contacted, how, and what may be said. They are on the Documents page, not here.',countPill(docCount('T01'),'on file'),'docs'],
   ['Whole shift','Calls and visitors: neither confirm nor deny','Take a message and a callback number. Do not say who lives here.',x.Tick('confid'),'visitors'],
   ['Whole shift','Screen every arrival','Check the approved list before opening the door.',x.Tick('door'),'visitors']],
  quick:x=>[['Safe-contact records to read',docCount('T01'),'','docs'],['Safety plans on file',docCount('T02'),'','docs'],['Visitors on site',x.visIn,x.visIn?'warn':'','visitors'],['Rooms free',x.free,'','site']]},
 group:{tasks:['Read each person\'s support and routines record before helping','Follow the person\'s own routine and preferences; offer choices','Record outings: who went, who supported, when they are due back','Check in when an outing returns and note anything that changed'],
  rows:x=>[['Shift start','Support and daily routines','Read each plan. Support the routine the person chose, not the one that is easiest.',countPill(docCount('G01'),'on file'),'docs'],
   ['Whole shift','Outings and check-ins','Who is out, who is with them and when they are due back.',countPill(docCount('G02',docToday),'today'),'docs']],
  quick:x=>[['Out right now',x.out,x.out?'warn':'','inout'],['Outings recorded today',docCount('G02',docToday),'','docs'],['Rooms free',x.free,'','site']]},
 care:{tasks:['Read each daily living assistance plan before giving help','Give the help the plan describes, the way the person prefers','Report any observed change the same shift: what you saw and who you told','Do not diagnose or advise on medication; escalate to the person named in the plan','Record meals, fluids and mobility help where the plan asks for it'],
  rows:x=>[['Shift start','Daily living assistance plans','Read the plan for each person you will help today.',countPill(docCount('A01'),'on file'),'docs'],
   ['Whole shift','Observed changes','Record what you observed and who you told. Describe; do not diagnose.',countPill(docCount('A02',docToday),'today'),'docs']],
  quick:x=>[['Observed changes today',docCount('A02',docToday),'warn','docs'],['Assistance plans on file',docCount('A01'),'','docs'],['Rooms free',x.free,'','site']]},
 youth:{tasks:['Know where each youth is, and when they are due back','Check approved contacts before any call, visit or pick-up','Record a safeguarding concern and report it the same shift','Keep placement and court details as references only','School, appointments and curfew: confirm today\'s plan with each youth'],
  rows:x=>[['Shift start','Approved contacts','Check the placement record before any call, visit or pick-up.',countPill(docCount('Y01'),'on file'),'docs'],
   ['Whole shift','Whereabouts','Sign each youth out and in. Know who is due back and when.',pill(`${x.out} out`,x.out?'warn':'ok'),'inout'],
   ['Same shift','Safeguarding concerns','Record what you saw or were told, what you did at once, and the report reference.',countPill(docCount('Y02',docToday),'today'),'docs']],
  quick:x=>[['Out right now',x.out,x.out?'warn':'ok','inout'],['Safeguarding records today',docCount('Y02',docToday),'warn','docs'],['Rooms free',x.free,'','site']]},
 halfway:{tasks:['Know who is out on approved leave and when each is due back','Complete check-ins at the agreed times and record them','A late or missed return is recorded as a fact and reported as your site requires','Support today\'s appointments: confirm times and transport','Keep conditions and orders as references only'],
  rows:x=>[['Shift start','Approved leave','Who is out, where they said they would be, and when they are due back.',countPill(docCount('H02',docToday),'today'),'docs'],
   ['Whole shift','Check-ins at the agreed times','Record each one when it happens, including a missed one.',x.Tick('checkins'),'inout'],
   ['Today','Appointments and reintegration support','Confirm times and transport for today.',countPill(docCount('H01'),'on file'),'docs']],
  quick:x=>[['Out right now',x.out,x.out?'warn':'ok','inout'],['Leave records today',docCount('H02',docToday),'','docs'],['Rooms free',x.free,'','site']]},
 treatment:{tasks:['Read the plan reference for each client; the plan itself stays with the clinical team','Record attendance at today\'s programme','Report a concern to the clinical lead; do not give clinical advice','Before a discharge, confirm the continuity-of-care handoff is offered and recorded','Keep clinical details out of general notes and handoffs'],
  rows:x=>[['Shift start','Plan references','Know who holds each plan and how to reach them.',countPill(docCount('R01'),'on file'),'docs'],
   ['Whole shift','Programme attendance','Record who attended and who did not, without the reason unless it is yours to record.',x.Tick('attendance'),'engagement'],
   ['Before discharge','Continuity of care','A handoff still pending at discharge is a risk. Chase it.',(()=>{const n=docCount('R02',d=>(d.payload||{}).handoff_status==='pending');return n==null?pill('Open Documents',''):pill(`${n} pending`,n?'warn':'ok')})(),'docs']],
  quick:x=>[['Handoffs pending',docCount('R02',d=>(d.payload||{}).handoff_status==='pending'),'warn','docs'],['Plan references on file',docCount('R01'),'','docs'],['Rooms free',x.free,'','site']]}};
/* Numbers the setting rows and quick view share. */
function shiftFacts(Tick){const u=units(),t=today();const wo=siteRecs('workorders').filter(r=>r.stage!=='Completed');
  const out=siteRecs('inout').filter(r=>r.date>=addDays(t,-1)&&((r.events||[]).slice(-1)[0]||{}).t==='Out').length;
  return {total:u.length,occ:u.filter(x=>x.status==='Occupied').length,free:u.filter(x=>!x.status||x.status==='Vacant').length,oos:u.filter(x=>x.status==='Out of service').length,
    wo:wo.length,woUrgent:wo.filter(r=>/^1|^2/.test(r.severity||'')).length,newInt:siteRecs('intakes').filter(r=>r.status==='New Inquiry').length,
    visIn:siteRecs('visitors').filter(r=>!r.timeOut).length,out,Tick:Tick||(()=>'')}}
const settingRows=Tick=>{const s=SETTING_SHIFT[siteSetting()];return s?s.rows(shiftFacts(Tick)):[]};
function quickViewHTML(){const s=SETTING_SHIFT[siteSetting()];if(!s)return'';const items=s.quick(shiftFacts()).filter(([,n])=>n!=null);if(!items.length)return'';
  return `<div class="card" style="margin-bottom:14px"><b style="font-size:16px">${esc(SETTINGS[siteSetting()].l)}: right now</b>
   <div class="qv">${items.map(([l,n,c,pg])=>`<button type="button" class="qvi ${c||''}" data-go="${pg}"><span class="qvn">${n}</span><span class="qvl">${esc(l)}</span></button>`).join('')}</div></div>`}
/* Shift Tasks: the housing list for transitional sites, a general list elsewhere, plus the setting's own section. */
const GENERAL_TASKS={
 0:[['People',['Greet each participant you see and note anything that has changed since yesterday','Follow up on requests left by the last shift','Remind participants of today\'s appointments']],
    ['Building',['Walk the common areas: clear, clean and safe','Bathrooms and laundry tidy and stocked','Garbage and recycling out','Kitchen and fridge checked; expired food removed']],
    ['Office & records',['Read the last handoff and every open follow-up','Notes entered as things happen, not at the end','Office locked or closed when unattended','Clear handoff to the next shift']]],
 1:[['People',['Check in with each participant before the evening settles','Remind participants of tomorrow\'s appointments','Quiet hours explained and kept']],
    ['Building',['Common areas tidy for the morning','Exterior doors and gates checked','Lights that are out reported as a work order']],
    ['Office & records',['Follow-ups from the day shift resolved or reassigned','Notes entered promptly','Clear handoff to the overnight shift']]],
 2:[['People',['Rounds at the interval your site sets; record each one','Respond to anyone who is awake and wants to talk','Note anyone who has not returned']],
    ['Building',['Doors and gates secure','Common areas quiet and safe','Report anything that needs repair in the morning']],
    ['Office & records',['Notes entered promptly','Supplies and forms ready for the day shift','Detailed handoff to the morning shift']]]};
function settingTaskList(s,base){const set=siteSetting(),x=SETTING_SHIFT[set];const core=set==='transitional'?base:GENERAL_TASKS[s].map(([a,b])=>[a,b.slice()]);
  return x?[[SETTINGS[set].l,x.tasks.slice()]].concat(core):core}

/* ---------------- One follow-up queue ----------------
   Open items from shift notes, work orders, incidents and handoffs in one list. Each has an owner, a due time and a link
   to the original. The incoming shift can acknowledge a handoff or take ownership of a follow-up without copying it. */
function followQueue(){const out=[],now=new Date();
  siteRecs('handoff').filter(r=>r.status==='Pending').forEach(r=>out.push({m:'handoff',id:r.id,kind:'Handoff to read',text:[r.toFollowUp,r.participantUpdates,r.incidents].filter(Boolean).join(' ')||'Handoff from '+(r.outgoing||'the last shift'),owner:[r.incoming,r.incoming2].filter(Boolean).join(' & ')||'Incoming shift',due:r.createdAt||'',urgent:true,act:'ack'}));
  siteRecs('notes').filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved').forEach(r=>{const over=followDue(r);out.push({m:'notes',id:r.id,kind:over?'Follow-up overdue':'Follow-up',text:`${r.participantLabel||''}${r.participantLabel?': ':''}${r.followUpDetails||r.notes||''}`,owner:r.followUpWho||'',due:r.followUpBy||'',overdue:!!over,urgent:!!over||r.priority==='HIGH',act:'own'})});
  siteRecs('incidents').filter(r=>r.review&&r.review!=='Closed'&&r.review!=='Reviewed').forEach(r=>out.push({m:'incidents',id:r.id,kind:'Incident to review',text:`${r.reportType||'Incident'} at ${r.location||''} (${r.time||''})`,owner:r.supWho||'Supervisor',due:r.createdAt||'',urgent:true}));
  siteRecs('workorders').filter(r=>r.stage!=='Completed').forEach(r=>{const u=/^1|^2/.test(r.severity||'');out.push({m:'workorders',id:r.id,kind:u?'Urgent repair':'Repair',text:`${r.where||''}${r.where?': ':''}${r.description||''}`,owner:r.assignedTo||r.owner||'',due:r.dueDate||r.date||'',urgent:u})});
  out.forEach(q=>{q.mine=!!me()&&String(q.owner).toLowerCase().includes(String(me()).toLowerCase());if(q.due&&!q.overdue&&q.m==='notes')q.soon=(new Date(q.due)-now)<4*36e5});
  const rank=q=>q.overdue?0:q.m==='handoff'?1:q.urgent?2:q.soon?3:4;
  return out.sort((a,b)=>rank(a)-rank(b)||String(a.due).localeCompare(String(b.due)))}
const queueWhen=q=>{if(!q.due)return'No due time';const d=new Date(q.due);if(isNaN(d))return esc(q.due);return (q.m==='notes'?'Due ':'Since ')+d.toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})};
function queueItemHTML(q){return `<div class="qi ${q.overdue?'bad':q.urgent?'warn':''}" data-typed>
  <div class="qih"><span class="pill ${q.overdue?'bad':q.urgent?'warn':''}">${esc(q.kind)}</span><span class="qio">${q.owner?`Owner: <b>${esc(q.owner)}</b>`:'<b>No owner yet</b>'} · ${queueWhen(q)}</span></div>
  <div class="qit">${esc(String(q.text).slice(0,260))}</div>
  <div class="qia"><button class="btn sm" type="button" data-qopen="${q.m}" data-id="${esc(q.id)}">Open the original</button>${CAN_WRITE&&q.act==='ack'?`<button class="btn sm pri" type="button" data-qack="${esc(q.id)}">Acknowledge</button>`:''}${CAN_WRITE&&q.act==='own'&&!q.mine?`<button class="btn sm pri" type="button" data-qown="${esc(q.id)}">Take ownership</button>`:''}</div></div>`}
function bindQueue(v){
  v.querySelectorAll('[data-qopen]').forEach(b=>b.onclick=()=>{go(b.dataset.qopen);openForm(b.dataset.qopen,b.dataset.id)});
  v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  const need=()=>{if(me())return true;toast('Choose who is logging at the top of the page first.','err');return false};
  v.querySelectorAll('[data-qack]').forEach(b=>b.onclick=async()=>{if(!need())return;const r=siteRecs('handoff').find(x=>x.id===b.dataset.qack);if(!r)return;b.disabled=true;
    try{await putRec('handoff',Object.assign({},r,{status:'Acknowledged',ackBy:me(),ackAt:new Date().toISOString(),updatedAt:new Date().toISOString(),updatedBy:me()}));toast('Handoff acknowledged')}catch(e){writeErr(e)}render()});
  v.querySelectorAll('[data-qown]').forEach(b=>b.onclick=async()=>{if(!need())return;const r=siteRecs('notes').find(x=>x.id===b.dataset.qown);if(!r)return;b.disabled=true;
    try{await putRec('notes',Object.assign({},r,{followUpWho:me(),followUpTakenAt:new Date().toISOString(),followUpFrom:r.followUpWho||'',updatedAt:new Date().toISOString(),updatedBy:me()}));toast('You own this follow-up now')}catch(e){writeErr(e)}render()})}
/* Top of Today: what needs this worker now. */
function needsNowHTML(){const q=followQueue();const top=q.filter(x=>x.overdue||x.urgent||x.soon||x.mine).slice(0,5);
  return `<div class="card needs" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:17px">What needs you now</b><button class="btn sm" type="button" data-go="queue">All follow-ups (${q.length})</button></div>
   ${top.length?top.map(queueItemHTML).join(''):`<p class="meta" style="margin:8px 0 0">${q.length?'Nothing urgent. '+q.length+' routine item'+(q.length>1?'s are':' is')+' open in the follow-up queue.':'Nothing is waiting. No unread handoff, no open follow-ups, no open repairs.'}</p>`}</div>`}
let QUEUE_F='all';
function renderQueue(v){const all=followQueue();const F={all:['Everything',()=>true],mine:['Mine',q=>q.mine],urgent:['Urgent or overdue',q=>q.urgent||q.overdue],none:['No owner',q=>!q.owner],notes:['Follow-ups',q=>q.m==='notes'],handoff:['Handoffs',q=>q.m==='handoff'],incidents:['Incidents',q=>q.m==='incidents'],workorders:['Repairs',q=>q.m==='workorders']};
  const list=all.filter(F[QUEUE_F][1]);
  v.innerHTML=`<h1>Follow-up Queue<span class="sopref">${esc(site().name)}</span></h1><p class="sub">Every open item from shift notes, handoffs, incidents and work orders, in one list. The original record is not copied: acknowledging or taking ownership changes it in place.</p>
  <div class="toolbar">${Object.entries(F).map(([k,[l,f]])=>`<button type="button" class="chip ${k===QUEUE_F?'on':''}" data-qf="${k}">${l} · ${all.filter(f).length}</button>`).join('')}</div>
  <div class="card">${list.length?list.map(queueItemHTML).join(''):'<p class="meta">Nothing here.</p>'}</div>`;
  v.querySelectorAll('[data-qf]').forEach(b=>b.onclick=()=>{QUEUE_F=b.dataset.qf;render()});bindQueue(v)}

/* ---------------- Phone menu: Today, Log, Tasks, People, More ----------------
   Five places a worker needs with one thumb. + Log lists the common entries for this site and shows
   who is logging, at which site and on which shift, so a mistake is caught before saving. */
const QUICK_LOG=[['notes','Shift note'],['inout','Sign in / out'],['patrols','Check or walkthrough'],['incidents','Incident report'],['workorders','Work order'],['visitors','Visitor sign-in'],['requests','Request'],['intakes','Intake or inquiry'],['handoff','Shift handoff']];
function openLogSheet(){const old=document.querySelector('.psheet');if(old)old.remove();
  const items=QUICK_LOG.filter(([m])=>M[m]&&pageOk(m));const d=document.createElement('div');d.className='dlg psheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Log something');
  d.innerHTML=`<div class="box"><h3>Log something</h3><p data-typed style="margin:0">${me()?`Logging as <b>${esc(me())}</b>`:'<b>Nobody is chosen under “Logging as” yet.</b> Choose your name at the top first.'} · <b>${esc(site().name)}</b> · ${esc(shiftFor())}</p>
   <div class="pgrid">${items.map(([m,l])=>`<button class="btn" type="button" data-plog="${m}">＋ ${esc(l)}</button>`).join('')}${pageOk('docs')?'<button class="btn" type="button" data-pgo="docs">＋ Document from a form</button>':''}</div>
   <div class="acts"><button class="btn" type="button" data-pclose>Close</button></div></div>`;
  const close=()=>d.remove();d.onclick=e=>{if(e.target===d||e.target.closest('[data-pclose]'))return close();const b=e.target.closest('[data-plog]');if(b){close();if(b.dataset.plog==='inout')go('inout');else openForm(b.dataset.plog);return}const g=e.target.closest('[data-pgo]');if(g){close();go(g.dataset.pgo)}};
  d.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};document.body.appendChild(d);(d.querySelector('[data-plog]')||d.querySelector('[data-pclose]')).focus()}
function phoneBar(){let b=document.getElementById('pbar');
  if(!b){b=document.createElement('nav');b.id='pbar';b.className='pbar';b.setAttribute('aria-label','Main');
    b.innerHTML=[['dash','⌂','Today'],['tasks','☑','Tasks'],['log','＋','Log'],['site','☺','People'],['more','☰','More']].map(([k,i,l])=>`<button type="button" data-pb="${k}" class="${k==='log'?'plog':''}"><span class="pi" aria-hidden="true">${i}</span><span>${l}</span></button>`).join('');
    b.onclick=e=>{const x=e.target.closest('[data-pb]');if(!x)return;const k=x.dataset.pb;if(k==='log')return openLogSheet();if(k==='more'){$('#side').classList.toggle('open');return}$('#side').classList.remove('open');go(k==='tasks'&&!pageOk('tasks')?'queue':k)};
    document.body.appendChild(b)}
  b.querySelectorAll('[data-pb]').forEach(x=>{const on=x.dataset.pb===cur||(x.dataset.pb==='tasks'&&cur==='queue'&&!pageOk('tasks'));x.classList.toggle('on',on);if(on)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')})}

/* ---------------- Site search ----------------
   Searches this site only, and only what the person could open directly: pages their role and this site show,
   fields they are allowed to see, and documents the Documents page already lists for them. Documents are matched
   on reference, form, person and status, never on their content. */
let FIND_Q='',FIND_TYPE='',FIND_FROM='';
function findResults(){const q=FIND_Q.trim().toLowerCase();if(q.length<2&&!FIND_FROM)return null;const out=[];
  const hit=s=>!q||String(s||'').toLowerCase().includes(q);
  MODS.filter(m=>pageOk(m)&&(!FIND_TYPE||FIND_TYPE===m)).forEach(m=>{const fs=fieldsOf(m).filter(f=>!f.restricted||CAN_ADMIN);
    siteRecs(m).forEach(r=>{const day=recDate(r);if(FIND_FROM&&day<FIND_FROM)return;
      const vals=fs.map(f=>r[f.k]).concat([r.id,r.unitLabel,r.participantLabel,r.createdBy]).map(v=>Array.isArray(v)?v.join(' '):typeof v==='object'&&v?'':v);
      const i=vals.findIndex(hit);if(i<0)return;const txt=String(vals[i]||'');const at=Math.max(0,txt.toLowerCase().indexOf(q)-40);
      out.push({day,kind:M[m].nav||M[m].title,m,id:r.id,who:r.unitLabel||r.participantLabel||(r.unit?unitLabel(r.unit):''),text:(at?'…':'')+txt.slice(at,at+160)})})});
  if((!FIND_TYPE||FIND_TYPE==='people')&&pageOk('site')&&q)pplOf(curSite()).forEach(p=>{if(hit(p.name)||hit('unit '+p.unit)||String(p.unit)===q)out.push({day:p.moveIn||'',kind:'Person',m:'site',id:'',who:unitLabel(p.unit)||p.name,text:`${p.name} · ${p.status==='Active'?'current':'past'}`})});
  if((!FIND_TYPE||FIND_TYPE==='docs')&&pageOk('docs')){const d=docsHere()||[];const keep=DOC_Q;DOC_Q=FIND_Q;d.filter(x=>docMayUse(docTemplate(x.template_id,x.template_version))&&(q?docMatch(x):true)&&(!FIND_FROM||docDay(x.updated_at)>=FIND_FROM)).forEach(x=>{const t=docTemplate(x.template_id,x.template_version);out.push({day:docDay(x.updated_at),kind:'Document',m:'docs',id:x.record_id,doc:1,who:docPerson(x.case_ref),text:`${t.title} · ${DOC_STATE_LABEL[x.record_state]||x.record_state} · ref ${String(x.record_id).slice(-8)}`})});DOC_Q=keep}
  return out.sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,200)}
function renderFind(v){const res=findResults();const types=[['','Everything'],...MODS.filter(pageOk).map(m=>[m,M[m].nav||M[m].title]),...(pageOk('site')?[['people','People']]:[]),...(pageOk('docs')?[['docs','Documents']]:[])];
  v.innerHTML=`<h1>Search<span class="sopref">${esc(site().name)}</span></h1><p class="sub">Searches this site only: by reference, date, unit, person or words in an entry. You only see what you could open yourself.</p>
  <div class="toolbar"><input class="search" id="findQ" aria-label="Search this site" placeholder="Reference, unit, name or words…" value="${esc(FIND_Q)}" style="flex:2 1 240px">
   <select id="findT" aria-label="Type of record">${types.map(([k,l])=>`<option value="${k}" ${FIND_TYPE===k?'selected':''}>${esc(l)}</option>`).join('')}</select>
   <label class="meta" style="margin:0;display:flex;gap:6px;align-items:center">From <input type="date" id="findD" value="${esc(FIND_FROM)}"></label></div>
  <div class="card" data-typed>${res==null?'<p class="meta">Type at least two letters, or choose a date.</p>':res.length?`<p class="meta" style="margin:0 0 6px">${res.length}${res.length===200?'+':''} result${res.length===1?'':'s'}, newest first.</p>`+res.map((r,i)=>`<button type="button" class="alert info" data-find="${i}" style="align-items:flex-start"><span class="pill">${esc(r.kind)}</span><span><b>${esc(r.day?fmtDate(r.day):'')}${r.who?' · '+esc(r.who):''}</b><br>${esc(r.text)}</span></button>`).join(''):'<p class="meta">Nothing found at this site.</p>'}</div>`;
  const again=()=>{clearTimeout(window._fst);window._fst=setTimeout(()=>{render();const n=$('#findQ');if(n&&document.activeElement===document.body){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)};
  $('#findQ').oninput=e=>{FIND_Q=e.target.value;again()};$('#findT').onchange=e=>{FIND_TYPE=e.target.value;render()};$('#findD').onchange=e=>{FIND_FROM=e.target.value;render()};
  v.querySelectorAll('[data-find]').forEach(b=>b.onclick=()=>{const r=res[+b.dataset.find];if(r.doc){const d=(docsHere()||[]).find(x=>x.record_id===r.id);go('docs');if(d){DOC_OPEN={id:d.record_id,tpl:docTemplate(d.template_id,d.template_version),rec:d,payload:clone(d.payload||{}),caseRef:d.case_ref||''};render()}return}go(r.m);if(r.id)openForm(r.m,r.id)})}
