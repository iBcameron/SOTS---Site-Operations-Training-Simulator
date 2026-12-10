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
  quick:x=>[['Beds free to assign',x.free,x.free?'ok':'warn','site'],['Beds occupied',x.occ,'','site'],['Out of service',x.oos,x.oos?'warn':'','site'],['Turned away today',docCount('E01',d=>docToday(d)&&(d.payload||{}).placement==='no_space'),'warn','docs']]},
 transition:{tasks:['Read the safe-contact instructions before answering the phone or the door','Never confirm or deny that someone lives here; take a message and a callback number','Check every arrival against the approved list before opening the door','Keep addresses, schedules and photos out of general notes and handoffs','Refer in the handoff to a record by its reference, not by its details'],
  rows:x=>[['Shift start','Read the safe-contact instructions','Who may be contacted, how, and what may be said. They are on the Documents page, not here.',countPill(docCount('T01'),'on file'),'docs'],
   ['Whole shift','Calls and visitors: neither confirm nor deny','Take a message and a callback number. Do not say who lives here.',x.Tick('confid'),'visitors'],
   ['Whole shift','Screen every arrival','Check the approved list before opening the door.',x.Tick('door'),'visitors']],
  quick:x=>[['Open follow-ups',x.fu,x.fu?'warn':'ok','queue'],['Handoffs to acknowledge',x.ho,x.ho?'warn':'ok','handoff'],['Outstanding repairs',x.wo,x.wo?'warn':'ok','workorders']]},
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
    visIn:siteRecs('visitors').filter(r=>!r.timeOut).length,out,fu:siteRecs('notes').filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved').length,ho:siteRecs('handoff').filter(r=>r.status==='Pending').length,Tick:Tick||(()=>'')}}
const settingRows=Tick=>{const s=SETTING_SHIFT[siteSetting()];return s?s.rows(shiftFacts(Tick)):[]};
function quickViewHTML(){const s=SETTING_SHIFT[siteSetting()];if(!s)return'';const items=s.quick(shiftFacts()).filter(([,n,,pg])=>n!=null&&(pageOk(pg)||mgmtOnly(pg)));if(!items.length)return''; /* a student still sees the counts for a management page, without the way in */
  return `<section class="panel"><div class="pad"><div class="eyebrow">Site glance</div><h2>${esc(SETTINGS[siteSetting()].l)}</h2>
   <div class="qv glance">${items.map(([l,n,c,pg])=>{const open=pageOk(pg),tag=open?'button':'div';return `<${tag} class="qvi ${c||''}"${open?` type="button" data-go="${pg}"`:''}><span class="qvn">${n}</span><span class="qvl">${esc(l)}</span></${tag}>`}).join('')}</div>
   <p class="meta" style="margin:8px 0 0">Counts only. Open a tile to see the records your role may read.</p></div></section>`}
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
function followQueue(){const out=[],now=new Date(),cut=s=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>140?s.slice(0,137)+'…':s};
  /* A handoff waits for a receipt. Acknowledging it does not close any follow-up it mentions. */
  siteRecs('handoff').filter(r=>r.status==='Pending').forEach(r=>out.push({m:'handoff',id:r.id,src:'Handoff',title:cut([r.toFollowUp,r.participantUpdates,r.incidents].filter(Boolean).join(' '))||'Handoff from '+(r.outgoing||'the last shift'),owner:[r.incoming,r.incoming2].filter(Boolean).join(' & '),due:'',since:r.createdAt||'',urgent:true,act:'ack',status:'To acknowledge',tone:'warn'}));
  siteRecs('notes').filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved').forEach(r=>{const over=!!followDue(r),high=r.priority==='HIGH';out.push({m:'notes',id:r.id,src:'Shift note',title:cut(`${r.participantLabel||''}${r.participantLabel?': ':''}${r.followUpDetails||r.notes||''}`),owner:r.followUpWho||'',due:r.followUpBy||'',overdue:over,urgent:over||high,act:'own',status:over?'Overdue':high?'High priority':'Open',tone:over||high?'urgent':'plain'})});
  siteRecs('incidents').filter(r=>r.review&&r.review!=='Closed'&&r.review!=='Reviewed').forEach(r=>out.push({m:'incidents',id:r.id,src:'Incident',title:cut(`${r.reportType||'Incident'}${r.location?' at '+r.location:''}${r.time?' ('+r.time+')':''}`),owner:r.supWho||'',due:'',since:r.createdAt||'',urgent:true,status:'To review',tone:'warn'}));
  /* A work order has an owner and may have a scheduled visit. A visit is not a deadline, so a repair is never shown as overdue. */
  siteRecs('workorders').filter(r=>r.stage!=='Completed').forEach(r=>{const u=/^1|^2/.test(r.severity||'');out.push({m:'workorders',id:r.id,src:'Work order',title:cut(`${r.where||''}${r.where?': ':''}${r.description||''}`),owner:r.assigned||'',due:'',visit:r.scheduled||'',since:r.createdAt||r.date||'',urgent:u,status:u?'Urgent repair':(r.stage||'Open'),tone:u?'urgent':'plain'})});
  out.forEach(q=>{q.mine=!!me()&&String(q.owner).toLowerCase().includes(String(me()).toLowerCase());if(q.due&&!q.overdue){q.soon=(new Date(q.due)-now)<4*36e5;if(q.soon&&q.tone==='plain'){q.status='Due soon';q.tone='warn'}}});
  const rank=q=>q.overdue?0:q.m==='handoff'?1:q.urgent?2:q.soon?3:4;
  return out.sort((a,b)=>rank(a)-rank(b)||String(a.due||a.since).localeCompare(String(b.due||b.since)))}
const queueWhen=q=>q.due?'Due '+esc(fmtWhen(q.due)):q.visit?'Visit '+esc(fmtDate(q.visit))+', no deadline set':q.m==='workorders'?'No visit or deadline set':q.since?'Received '+esc(fmtWhen(q.since)):'No due time';
function queueItemHTML(q){return `<article class="frow" data-typed>
  <div><span class="badge ${q.tone}">${esc(q.status)}</span><h3>${esc(q.title)}</h3><small>${esc(q.src)} · ${q.owner?esc(q.owner):'<b>Unassigned</b>'} · ${queueWhen(q)}</small></div>
  <div class="acts">${CAN_WRITE&&q.act==='ack'?`<button class="btn sm pri" type="button" data-qack="${esc(q.id)}">Acknowledge receipt<span class="sr">: ${esc(q.title)}</span></button>`:''}${CAN_WRITE&&q.act==='own'&&!q.mine?`<button class="btn sm" type="button" data-qown="${esc(q.id)}">Take ownership<span class="sr">: ${esc(q.title)}</span></button>`:''}<button class="btn sm" type="button" data-qopen="${q.m}" data-id="${esc(q.id)}">Open source<span class="sr">: ${esc(q.title)}</span></button></div></article>`}
/* The source opens over the page you are on, so closing it puts you back where you were with the same filter. */
function bindQueue(v){
  v.querySelectorAll('[data-qopen]').forEach(b=>b.onclick=()=>openForm(b.dataset.qopen,b.dataset.id));
  v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  v.querySelectorAll('[data-qf]').forEach(b=>b.onclick=()=>{const k=b.dataset.qf;QUEUE_F=k;render();const again=[...document.querySelectorAll('[data-qf]')].find(x=>x.dataset.qf===k);if(again)again.focus()});
  const need=()=>{if(me())return true;toast('Choose who is logging at the top of the page first.','err');return false};
  v.querySelectorAll('[data-qack]').forEach(b=>b.onclick=async()=>{if(!need())return;const r=siteRecs('handoff').find(x=>x.id===b.dataset.qack);if(!r)return;b.disabled=true;
    try{await putRec('handoff',Object.assign({},r,{status:'Acknowledged',ackBy:me(),ackAt:new Date().toISOString(),updatedAt:new Date().toISOString(),updatedBy:me()}));toast('Handoff acknowledged. Its follow-ups stay open until they are resolved.')}catch(e){writeErr(e)}render()});
  v.querySelectorAll('[data-qown]').forEach(b=>b.onclick=async()=>{if(!need())return;const r=siteRecs('notes').find(x=>x.id===b.dataset.qown);if(!r)return;b.disabled=true;
    try{await putRec('notes',Object.assign({},r,{followUpWho:me(),followUpTakenAt:new Date().toISOString(),followUpFrom:r.followUpWho||'',updatedAt:new Date().toISOString(),updatedBy:me()}));toast('You own this follow-up now')}catch(e){writeErr(e)}render()})}
/* Whether the list can be trusted as complete: loaded, still loading, or not refreshed (offline or signed out). */
function queueState(){if(!SHARED)return 'ok';if((MODE==='api'&&SIGNIN_NEEDED)||(SERVER()&&GAS_OFFLINE))return 'stale';return confirmed.size>=MODS.length+1?'ok':syncTimedOut?'stale':'loading'}
let QUEUE_F='all',QUEUE_SRC='';
const QUEUE_FS={all:['All open',()=>true],mine:['Mine',q=>q.mine],none:['Unassigned',q=>!q.owner]};
function queueFiltersHTML(all){return `<div class="filters" role="group" aria-label="Filter follow-ups">${Object.entries(QUEUE_FS).map(([k,[l,f]])=>`<button type="button" data-qf="${k}" aria-pressed="${QUEUE_F===k}">${l} · ${all.filter(f).length}</button>`).join('')}</div>`}
function queueListHTML(list,all){const st=queueState();
  if(!list.length)return `<p class="pnote" role="status">${st==='loading'?'Loading follow-ups…':st==='stale'?'<b>Could not refresh just now.</b> Nothing is saved on this device for this view, so this is not a confirmed empty list.':all.length?`Nothing in this view. ${all.length} open under All open.`:'Nothing due right now.'}</p>`;
  return (st==='stale'?'<p class="pnote" role="status"><b>Could not refresh just now.</b> Showing what is saved on this device.</p>':st==='loading'?'<p class="pnote" role="status">Still loading. More may appear.</p>':'')+list.map(queueItemHTML).join('')}
const queueSub=all=>`${all.length} open · ${all.filter(q=>!q.owner).length} unassigned${me()?` · ${all.filter(q=>q.mine).length} yours`:''}`;
/* Today: the first few, in the same order and with the same filters as the full queue. */
function needsNowHTML(){const all=followQueue(),list=all.filter(QUEUE_FS[QUEUE_F][1]),top=list.slice(0,6);
  return `<section class="panel"><div class="phd"><div><h2>Follow-ups</h2><p>${queueSub(all)}</p></div><button class="btn sm" type="button" data-go="queue">Open the full queue</button></div>
   ${queueFiltersHTML(all)}${queueListHTML(top,all)}${list.length>top.length?`<p class="pnote" style="border-top:1px solid var(--line2)">${list.length-top.length} more in the Follow-up Queue.</p>`:''}</section>`}
function renderQueue(v){const all=followQueue();const SRC={'':'Every source',notes:'Shift notes',handoff:'Handoffs',incidents:'Incidents',workorders:'Work orders'};
  const list=all.filter(QUEUE_FS[QUEUE_F][1]).filter(q=>!QUEUE_SRC||q.m===QUEUE_SRC);
  v.innerHTML=`<div class="hero"><div><div class="eyebrow">${esc(site().name)}</div><h1>Follow-up Queue</h1><p>Every open item from shift notes, handoffs, incidents and work orders, most pressing first. Nothing is copied: acknowledging or taking ownership changes the original record.</p></div></div>
  <section class="panel"><div class="phd"><div><h2>Open items</h2><p>${queueSub(all)}</p></div>
    <div class="fld" style="margin:0"><label class="sr" for="qSrc">Source</label><select id="qSrc">${Object.entries(SRC).map(([k,l])=>`<option value="${k}" ${QUEUE_SRC===k?'selected':''}>${l}${k?` · ${all.filter(q=>q.m===k).length}`:''}</option>`).join('')}</select></div></div>
   ${queueFiltersHTML(all)}${queueListHTML(list,all)}</section>`;
  $('#qSrc').onchange=e=>{QUEUE_SRC=e.target.value;render();const s=$('#qSrc');if(s)s.focus()};bindQueue(v)}

/* ---------------- Phone menu: Today, Log, Tasks, People, More ----------------
   Five places a worker needs with one thumb. + Log lists the common entries for this site and shows
   who is logging, at which site and on which shift, so a mistake is caught before saving. */
const QUICK_LOG=[['notes','Shift note'],['inout','Sign in / out'],['patrols','Check or walkthrough'],['incidents','Incident report'],['workorders','Work order'],['visitors','Visitor sign-in'],['requests','Request'],['intakes','Intake or inquiry'],['handoff','Shift handoff']];
function openLogSheet(){const old=document.querySelector('.psheet');if(old)old.remove();const opener=document.activeElement;
  const items=QUICK_LOG.filter(([m])=>M[m]&&pageOk(m));const d=document.createElement('div');d.className='dlg psheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Log something');
  d.innerHTML=`<div class="box"><h3>Log something</h3><p data-typed style="margin:0">${me()?`Logging as <b>${esc(me())}</b>`:'<b>Nobody is chosen under “Logging as” yet.</b> Choose your name at the top first.'} · <b>${esc(site().name)}</b> · ${esc(shiftFor())}</p>
   <div class="pgrid">${items.map(([m,l])=>`<button class="btn" type="button" data-plog="${m}">＋ ${esc(l)}</button>`).join('')}${pageOk('docs')?'<button class="btn" type="button" data-pgo="docs">＋ Document from a form</button>':''}</div>
   <div class="acts"><button class="btn" type="button" data-pclose>Close</button></div></div>`;
  const close=back=>{d.remove();if(back&&opener&&document.contains(opener))try{opener.focus()}catch(e){}};d.onclick=e=>{if(e.target===d||e.target.closest('[data-pclose]'))return close(true);const b=e.target.closest('[data-plog]');if(b){close();if(b.dataset.plog==='inout')go('inout');else openForm(b.dataset.plog);return}const g=e.target.closest('[data-pgo]');if(g){close();go(g.dataset.pgo)}};
  d.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close(true)}};document.body.appendChild(d);(d.querySelector('[data-plog]')||d.querySelector('[data-pclose]')).focus()}
function phoneBar(){let b=document.getElementById('pbar');
  if(!b){b=document.createElement('nav');b.id='pbar';b.className='pbar';b.setAttribute('aria-label','Main');
    b.onclick=e=>{const x=e.target.closest('[data-pb]');if(!x)return;const k=x.dataset.pb;if(k==='more'){const o=$('#side').classList.toggle('open');x.setAttribute('aria-expanded',o?'true':'false');if(o){const f=$('#side .nitem');if(f)f.focus()}return}$('#side').classList.remove('open');go(k);focusPage()};
    document.body.appendChild(b)}
  const n=pageOk('queue')?followQueue().filter(q=>q.urgent||q.overdue).length:0,inMore=!['dash','queue','exercise'].includes(cur);
  b.innerHTML=[['dash',ico('dash'),'Today'],['queue',ico('queue'),'Follow-ups'],['exercise',ico('exercise'),'Exercises'],['more',ico('menu'),'More']].filter(([k])=>k==='more'||pageOk(k)).map(([k,i,l])=>{const on=k===cur||(k==='more'&&inMore);
    return `<button type="button" data-pb="${k}" class="${on?'on':''}"${on&&k!=='more'?' aria-current="page"':''}${k==='more'?` aria-expanded="${$('#side').classList.contains('open')}" aria-controls="side"`:''}><span class="pi" aria-hidden="true">${i}</span><span>${l}</span>${k==='queue'&&n?`<span class="cnt">${n}<span class="sr"> urgent or overdue</span></span>`:''}</button>`}).join('')}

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
