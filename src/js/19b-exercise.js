/* =====================================================================
   EXERCISES (practice copy only): one complete, repeatable, gradable shift.
   An exercise starts every learner from the same fictional snapshot, gives a briefing and objectives,
   releases events as the shift unfolds, records what was known at each decision, and ends in a
   submission file. A retry never overwrites an earlier attempt. The instructor opens a submission
   in the debrief view: the timeline beside what the learner wrote, a rubric and feedback.
   A submission is read in memory only. It is never merged into the instructor's own practice data.
   ===================================================================== */
const EX_RUN_KEY='sots-exercise-run-v1',EX_ATT_KEY='sots-exercise-attempts-v1',EX_PREV_KEY='sots-before-exercise-v1';
const EX_LEVELS=['Not yet shown','Developing','Meets the standard','Strong'];
const EX_RUBRIC=[
 ['noticed','What they noticed','Did they pick up what mattered in the unfinished handoff and in each event, including what was missing?'],
 ['prioritized','How they prioritized','Is there a clear order of work and a reason for it? Different defensible orders earn the same credit.'],
 ['privacy','Protecting privacy','Are notes and the handoff factual and respectful, with no more personal detail than the next shift needs?'],
 ['owned','Follow-ups with an owner','Does every open follow-up name who acts and by when?'],
 ['handoff','A usable handoff','Could the next shift act from the handoff alone, without asking anyone?']];
const EXERCISES={
 bridge30:{title:'Bridge housing: a 30-minute day shift',minutes:30,setting:'transitional',
  briefing:'You and your partner are starting the day shift at Maple Court, a bridge housing site with 12 units. The overnight staff left in a hurry and their handoff is unfinished. Three things will land on you in the next half hour. You cannot do everything at once: decide what comes first, write down why, and leave the next shift a handoff they can act on.',
  objectives:['Read the unfinished handoff and work out what is missing','Decide what comes first each time something new arrives, and record why','Put the maintenance problem on a work order with the right severity','Log the intake contact and what was promised','Give every open follow-up an owner and a time','Write a handoff the next shift can act on without asking you'],
  events:[
   {id:'e0',at:0,title:'Start of shift',text:'The overnight handoff is waiting on the Shift Handoff page and has not been acknowledged. Read it before anything else arrives.'},
   {id:'e1',at:4,title:'Maintenance: no heat in Unit 10',text:'Gwen P. comes to the office. Her unit has had no heat since last night and it is minus 8 outside. She has been running her kettle for warmth. She is calm but tired.'},
   {id:'e2',at:10,title:'Intake: a call about Unit 5',text:'Example Outreach Services phones. Example applicant B, who is sleeping outside, can come at 11:00 if Unit 5 is ready for move-in. They need a yes or no within the hour.'},
   {id:'e3',at:16,title:'Walter asks about his inspection',text:'Walter B. (Unit 1) stops you in the courtyard. He was told yesterday that his unit inspection would be booked for a morning. Nobody has told him when.'},
   {id:'e4',at:22,title:'One technician, two jobs',text:'Example Property Services can send one technician today. They can restore heat in Unit 10, or test the new heater in Unit 12 so that unit can go back into service. Not both. They need your answer now.'},
   {id:'e5',at:27,title:'Three minutes to handoff',text:'Your partner reminds you the evening staff arrive soon. Whatever is not finished has to be in the handoff with an owner.'}],
  build(){const d=buildDemo(),k=Object.keys(d.cfg.sites)[0],s=d.cfg.sites[k];Object.assign(s,{name:'Maple Court (exercise)',setting:'transitional',program:'bridge',kind:'shelter'});
   const ho=d.rec.handoff[d.rec.handoff.length-1];
   Object.assign(ho,{participantUpdates:'Renée (Unit 2) came back unwell at 21:20, settled by 21:55, asleep at 23:30. Tobias (Unit 6) asked about',siteUpdates:'',incidents:'IR filed for Unit 2.',appointments:'',toFollowUp:'Check on Renée first thing. Space heater for Unit 6 —',verbal:'No',signoff:'Not signed off',status:'Pending',ackBy:''});
   return d}}};
const exGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const exSet=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
let EX_RUN=exGet(EX_RUN_KEY),DEBRIEF=null,EX_TICK=null;
const exAttempts=()=>exGet(EX_ATT_KEY)||[];
const exMin=()=>EX_RUN?(Date.now()-new Date(EX_RUN.startedAt))/6e4:0;
const exDef=()=>EX_RUN&&EXERCISES[EX_RUN.ex];
const exClock=m=>{const s=Math.max(0,Math.round(m*60));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const exTime=x=>{const d=new Date(x);return isNaN(d)?'':d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})};
function exSaveRun(){exSet(EX_RUN_KEY,EX_RUN)}
function exRelease(ev){if(!EX_RUN||EX_RUN.released[ev.id])return;EX_RUN.released[ev.id]=new Date().toISOString();exSaveRun();toast('New in the exercise: '+ev.title)}
function exTicker(){const def=exDef();const pill=document.getElementById('exPill');
  if(!def||EX_RUN.endedAt){if(pill)pill.remove();return}
  if(EX_RUN.mode==='timed')def.events.forEach(ev=>{if(exMin()>=ev.at)exRelease(ev)});
  const fresh=def.events.filter(ev=>EX_RUN.released[ev.id]&&!(EX_RUN.seen||{})[ev.id]).length,left=def.minutes-exMin();
  let p=pill;if(!p){p=document.createElement('button');p.id='exPill';p.type='button';p.className='expill';p.onclick=()=>go('exercise');document.body.appendChild(p)}
  p.textContent=`Exercise · ${left>0?exClock(left)+' left':'time is up'}${fresh?` · ${fresh} new`:''}`;p.classList.toggle('new',!!fresh);p.classList.toggle('over',left<=0);
  if(cur==='exercise'&&fresh&&!document.querySelector('.dlg'))render()}
function exStartTicker(){if(MODE!=='local')return;clearInterval(EX_TICK);EX_TICK=setInterval(exTicker,4000);exTicker()}
async function exStart(id){const def=EXERCISES[id];if(!def)return;
  const a=await ask({title:'Start: '+def.title,body:`This loads the exercise site in place of what is in this practice copy now. ${localHasWork()&&!EX_RUN?'Your current work is set aside and can be brought back from this page afterwards.':''}${exAttempts().some(x=>x.run.ex===id)?' Your earlier attempts are kept.':''}`,ok:'Start the shift',
    fields:[{l:'Your name, or both names if you are working as a pair',req:1},{l:'How events arrive',o:['On a timer','When the instructor says (I press Next event)'],v:'On a timer'}]});if(!a)return;
  if(EX_RUN&&!EX_RUN.endedAt)exArchive(true);else if(localHasWork()&&!exGet(EX_PREV_KEY))exSet(EX_PREV_KEY,LOCAL);
  const n=exAttempts().filter(x=>x.run.ex===id).length+1;
  EX_RUN={ex:id,attempt:n,learner:String(a[0]).trim().slice(0,120),mode:/timer/.test(a[1])?'timed':'manual',startedAt:new Date().toISOString(),released:{},seen:{},decisions:[],endedAt:''};
  EX_RUN.released[def.events[0].id]=EX_RUN.startedAt;exSaveRun();
  LOCAL=def.build();PREF={meBy:{},site:''};savePref();persistLocal();location.hash='exercise';location.reload()}
function exSubmission(){const def=exDef();return {type:'sots-submission',v:1,exercise:{id:EX_RUN.ex,title:def.title,minutes:def.minutes,events:def.events,objectives:def.objectives},run:clone(EX_RUN),data:clone(LOCAL)}}
/* Keeps an attempt. The newest six are kept in this browser; the submission file is the lasting copy. */
function exArchive(abandoned){const sub=exSubmission();if(abandoned)sub.run.abandoned=true;if(!sub.run.endedAt)sub.run.endedAt=new Date().toISOString();
  let all=exAttempts();all.push(sub);while(all.length>6)all.shift();while(all.length&&!exSet(EX_ATT_KEY,all))all.shift();return sub}
const exFile=sub=>`SOTS-submission-${sub.exercise.id}-attempt-${sub.run.attempt}-${String(sub.run.learner||'learner').replace(/[^A-Za-z0-9]+/g,'-').slice(0,40)}.json`;
async function exEnd(){if(!EX_RUN)return;const open=followQueue().filter(q=>q.m==='notes'&&!q.owner).length;
  if(!await ask({title:'End the shift and hand in?',body:`This stops the clock and saves your submission file.${open?` <b>${open} follow-up${open>1?'s have':' has'} no owner yet.</b>`:''} You can still start another attempt afterwards; this one is kept.`,ok:'End and hand in'}))return;
  EX_RUN.endedAt=new Date().toISOString();const sub=exArchive(false);exSaveRun();download(exFile(sub),JSON.stringify(sub,null,1));toast('Submission saved. Send that file to your instructor.');exTicker();render()}
async function exDecision(){const def=exDef();const known=def.events.filter(ev=>EX_RUN.released[ev.id]);
  const a=await ask({title:'Record a decision',body:'Write this when you choose what to do next. It is how your instructor sees your reasoning, and there is more than one defensible answer.',ok:'Save decision',
    fields:[{l:'What I am doing first',req:1},{l:'Why this comes first',req:1},{l:'What I am leaving for later, and who will pick it up'}]});if(!a)return;
  EX_RUN.decisions.push({at:new Date().toISOString(),known:known.map(e=>e.id),after:(known[known.length-1]||{}).id||'',first:a[0],why:a[1],later:a[2]||''});exSaveRun();toast('Decision recorded');render()}
function exRestore(){const prev=exGet(EX_PREV_KEY);if(!prev)return;exSet(EX_PREV_KEY,null);exSet(EX_RUN_KEY,null);replaceLocal(prev)}
/* ---------------- The Exercises page ---------------- */
function renderExercise(v){if(MODE!=='local'){v.innerHTML='<h1>Exercises</h1><p class="sub">Exercises run in the practice copy.</p>';return}
  if(DEBRIEF)return renderDebrief(v);const def=exDef(),atts=exAttempts();
  if(def&&!EX_RUN.endedAt){def.events.forEach(ev=>{if(EX_RUN.released[ev.id])(EX_RUN.seen=EX_RUN.seen||{})[ev.id]=1});exSaveRun();
    const rel=def.events.filter(ev=>EX_RUN.released[ev.id]),next=def.events.find(ev=>!EX_RUN.released[ev.id]),left=def.minutes-exMin();
    v.innerHTML=`<h1>${esc(def.title)}<span class="sopref">Attempt ${EX_RUN.attempt} · ${esc(EX_RUN.learner)}</span></h1>
    <p class="sub">${left>0?`<b>${exClock(left)}</b> left`:'<b>Time is up.</b> Finish your handoff and hand in'} · started ${exTime(EX_RUN.startedAt)} · ${EX_RUN.mode==='timed'?'events arrive on a timer':'your instructor tells you when to press Next event'}</p>
    <div class="grid g2" style="align-items:start" data-typed>
     <div class="card"><b style="font-size:16px">Briefing</b><p style="margin:6px 0 10px">${esc(def.briefing)}</p><b>What you are aiming for</b><ol style="margin:6px 0 0 18px;padding:0">${def.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ol></div>
     <div class="card"><b style="font-size:16px">What has happened so far</b>
      ${rel.map(ev=>`<div class="qi"><div class="qih"><span class="pill">${exTime(EX_RUN.released[ev.id])}</span><b>${esc(ev.title)}</b></div><div class="qit">${esc(ev.text)}</div></div>`).reverse().join('')}
      <div class="qia" style="margin-top:10px"><button class="btn pri" type="button" id="exDec">Record a decision</button>${EX_RUN.mode==='manual'&&next?`<button class="btn" type="button" id="exNext">Next event</button>`:''}<button class="btn" type="button" data-go="queue">Follow-up queue</button><button class="btn" type="button" data-go="handoff">Shift handoff</button></div>
      ${EX_RUN.decisions.length?`<b style="display:block;margin-top:12px">Your decisions</b>${EX_RUN.decisions.map(d=>`<div class="qi"><div class="qih"><span class="pill">${exTime(d.at)}</span><b>${esc(d.first)}</b></div><div class="qit">Why: ${esc(d.why)}${d.later?`<br>Later: ${esc(d.later)}`:''}</div></div>`).join('')}`:''}
     </div></div>
    <div class="card" style="margin-top:14px"><b>When you are finished</b><p class="meta" style="margin:4px 0 8px">Ending the shift stops the clock and saves a submission file holding your notes, handoff, work orders, intakes, documents and decisions.</p><button class="btn acc" type="button" id="exEnd">End the shift and hand in</button></div>`;
    $('#exDec').onclick=exDecision;$('#exEnd').onclick=exEnd;const nx=$('#exNext');if(nx)nx.onclick=()=>{exRelease(next);render()};v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));return}
  v.innerHTML=`<h1>Exercises</h1><p class="sub">A complete shift with a briefing, events that arrive as you work, and a submission your instructor can debrief. Everyone starts from the same fictional site.</p>
   ${def&&EX_RUN.endedAt?`<div class="card" style="margin-bottom:14px;background:var(--okSoft)"><b>Attempt ${EX_RUN.attempt} is handed in.</b> The site is still open so you can read back what you wrote. Starting again keeps this attempt.</div>`:''}
   <div class="grid g2" style="align-items:start">${Object.entries(EXERCISES).map(([id,e])=>`<div class="card" data-typed><b style="font-size:16px">${esc(e.title)}</b><p class="meta" style="margin:2px 0 8px">${e.minutes} minutes · ${esc(SETTINGS[e.setting].l)} · ${e.events.length-1} events</p><p style="margin:0 0 10px">${esc(e.briefing)}</p><button class="btn pri" type="button" data-exstart="${id}">${atts.some(a=>a.run.ex===id)?'Start another attempt':'Start'}</button></div>`).join('')}
    <div class="card"><b style="font-size:16px">Attempts and debrief</b><p class="meta" style="margin:2px 0 8px">Attempts made in this browser, newest last. An instructor opens a learner's submission file here to debrief it; the file is read on its own and is not mixed into this practice copy.</p>
     ${atts.length?atts.map((a,i)=>`<div class="qi" data-typed><div class="qih"><b>Attempt ${a.run.attempt}</b><span>${esc(a.run.learner)} · ${new Date(a.run.startedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}${a.run.abandoned?' · not finished':''}${a.feedback?' · feedback added':''}</span></div><div class="qia" style="margin-top:6px"><button class="btn sm" type="button" data-exopen="${i}">Open debrief</button><button class="btn sm" type="button" data-exdl="${i}">Save submission file</button></div></div>`).join(''):'<p class="meta">No attempts yet.</p>'}
     <div class="qia" style="margin-top:10px"><label class="btn" for="exFileIn">Open a submission file</label><input id="exFileIn" type="file" accept=".json,application/json" hidden>${exGet(EX_PREV_KEY)?'<button class="btn" type="button" id="exRestore">Bring back my earlier work</button>':''}</div></div></div>`;
  v.querySelectorAll('[data-exstart]').forEach(b=>b.onclick=()=>exStart(b.dataset.exstart));
  v.querySelectorAll('[data-exopen]').forEach(b=>b.onclick=()=>{DEBRIEF={sub:exAttempts()[+b.dataset.exopen],idx:+b.dataset.exopen};render()});
  v.querySelectorAll('[data-exdl]').forEach(b=>b.onclick=()=>{const s=exAttempts()[+b.dataset.exdl];download(exFile(s),JSON.stringify(s,null,1))});
  $('#exFileIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const s=JSON.parse(rd.result);if(!s||s.type!=='sots-submission'||!s.run||!s.data)throw 0;DEBRIEF={sub:s,idx:-1};render()}catch(x){toast('That file is not a SOTS submission.','err')}};rd.readAsText(f)};
  const rs=$('#exRestore');if(rs)rs.onclick=async()=>{if(await ask({title:'Bring back your earlier work?',body:'This replaces the exercise site with what was in this practice copy before you started. Your attempts stay on this page.',ok:'Bring it back'}))exRestore()}}
/* ---------------- Debrief: the timeline beside what the learner wrote, then the rubric ---------------- */
function exWritten(sub){const since=sub.run.startedAt,out=[];
  MODS.forEach(m=>((sub.data.rec||{})[m]||[]).forEach(r=>{const at=r.updatedAt||r.createdAt||'';if(at>=since)out.push({at,m,r,changed:!!(r.createdAt&&r.createdAt<since)})}));
  Object.values(sub.data.docs||{}).forEach(list=>(list||[]).forEach(d=>{if(String(d.updated_at||'')>=since)out.push({at:d.updated_at,doc:d})}));
  return out.sort((a,b)=>String(a.at).localeCompare(String(b.at)))}
function exRecHTML(m,r){const rows=fieldsOf(m).map(f=>[f.l||f.k,r[f.k]]).filter(([,v])=>v!=null&&String(Array.isArray(v)?v.join(', '):v).trim()!==''&&typeof v!=='object'||Array.isArray(v)&&v.length).slice(0,14);
  return rows.map(([l,v])=>`<div class="dbf"><span>${esc(l)}</span>${esc(Array.isArray(v)?v.join(', '):String(v))}</div>`).join('')}
function exAids(sub){const notes=((sub.data.rec||{}).notes||[]).filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved');const w=exWritten(sub);const first=sub.run.decisions[0];
  const ho=w.filter(x=>x.m==='handoff'&&!x.changed).length,ack=((sub.data.rec||{}).handoff||[]).some(r=>r.ackAt&&r.ackAt>=sub.run.startedAt);
  return [['Decisions recorded',sub.run.decisions.length],['First decision',first?`${Math.round((new Date(first.at)-new Date(sub.run.startedAt))/6e4)} min in`:'none'],['Overnight handoff acknowledged',ack?'yes':'no'],
   ['Entries written or changed',w.length],['Work orders written',w.filter(x=>x.m==='workorders').length],['Intake entries',w.filter(x=>x.m==='intakes').length],['New handoffs written',ho],
   ['Open follow-ups with no owner',notes.filter(r=>!r.followUpWho).length],['Open follow-ups with no due time',notes.filter(r=>!r.followUpBy).length]]}
function renderDebrief(v){const sub=DEBRIEF.sub,run=sub.run,ex=sub.exercise,fb=sub.feedback||(sub.feedback={scores:{},comments:{},overall:'',by:''});
  const tl=[...ex.events.filter(e=>run.released[e.id]).map(e=>({at:run.released[e.id],ev:e})),...run.decisions.map(d=>({at:d.at,dec:d}))].sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  const written=exWritten(sub),missed=ex.events.filter(e=>!run.released[e.id]);
  v.innerHTML=`<div data-typed><button class="btn" type="button" id="dbBack">← Exercises</button>
  <h1 style="margin-top:10px">Debrief: ${esc(ex.title)}<span class="sopref">Attempt ${run.attempt} · ${esc(run.learner)}</span></h1>
  <p class="sub">Started ${new Date(run.startedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}${run.endedAt?` · ended ${exTime(run.endedAt)} (${Math.round((new Date(run.endedAt)-new Date(run.startedAt))/6e4)} min)`:''}${run.abandoned?' · not finished':''} · events ${run.mode==='timed'?'on a timer':'released by hand'}. This submission is shown on its own; nothing here changes your practice copy.</p>
  <div class="card" style="margin-bottom:14px"><b>At a glance</b><p class="meta" style="margin:2px 0 6px">Counts to help you find things. They are not a mark.</p><div class="qv">${exAids(sub).map(([l,n])=>`<div class="qvi"><span class="qvn" style="font-size:18px">${esc(String(n))}</span><span class="qvl">${esc(l)}</span></div>`).join('')}</div></div>
  <div class="grid g2" style="align-items:start">
   <div class="card"><b style="font-size:16px">What happened, and what they decided</b>
    ${tl.map(x=>x.ev?`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>${esc(x.ev.title)}</b></div><div class="qit">${esc(x.ev.text)}</div></div>`
      :`<div class="qi warn"><div class="qih"><span class="pill warn">${exTime(x.at)}</span><b>Decision: ${esc(x.dec.first)}</b></div><div class="qit">Why: ${esc(x.dec.why)}${x.dec.later?`<br>Left for later: ${esc(x.dec.later)}`:''}<br><span class="meta">Knew about: ${x.dec.known.map(id=>esc((ex.events.find(e=>e.id===id)||{}).title||id)).join('; ')||'nothing yet'}</span></div></div>`).join('')}
    ${missed.length?`<p class="meta" style="margin-top:8px">Not reached before the end: ${missed.map(e=>esc(e.title)).join('; ')}</p>`:''}</div>
   <div class="card"><b style="font-size:16px">What they wrote</b>
    ${written.length?written.map(x=>x.doc?`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>Document ${esc(x.doc.template_id)} · ${esc(x.doc.record_state)}${x.doc.record_revision>1?` · revision ${x.doc.record_revision}`:''}</b></div>${Object.entries(x.doc.payload||{}).slice(0,12).map(([k,val])=>`<div class="dbf"><span>${esc(k.replace(/_/g,' '))}</span>${esc(Array.isArray(val)?val.join(', '):String(val))}</div>`).join('')}${(x.doc.amendments||[]).map(a=>`<div class="dbf"><span>amended</span>${esc(a.reason||'')}</div>`).join('')}</div>`
      :`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>${esc(M[x.m].nav||M[x.m].title)}${x.changed?' (changed)':''}</b><span>${esc(x.r.updatedBy||x.r.createdBy||'')}</span></div>${exRecHTML(x.m,x.r)}</div>`).join(''):'<p class="meta">Nothing was written during this attempt.</p>'}</div></div>
  <div class="card" style="margin-top:14px"><b style="font-size:16px">Rubric and feedback</b><p class="meta" style="margin:2px 0 10px">Assess the reasoning and the record, not how many fields were filled. Two learners who chose a different order of work can both meet the standard if each gave a sound reason.</p>
   ${EX_RUBRIC.map(([k,l,d])=>`<div class="fld" style="margin-bottom:12px"><label for="rb_${k}"><b>${esc(l)}</b></label><span class="hint" style="display:block;margin-bottom:4px">${esc(d)}</span>
     <div style="display:grid;grid-template-columns:minmax(160px,220px) 1fr;gap:8px"><select id="rb_${k}" data-rb="${k}"><option value="">Not assessed</option>${EX_LEVELS.map((n,i)=>`<option value="${i}" ${String(fb.scores[k])===String(i)?'selected':''}>${n}</option>`).join('')}</select><input data-rc="${k}" aria-label="Comment on ${esc(l)}" placeholder="What you saw that supports this" value="${esc(fb.comments[k]||'')}"></div></div>`).join('')}
   <div class="fld"><label for="rbOverall">Feedback to the learner</label><textarea id="rbOverall" rows="4" placeholder="What went well, and one thing to try on the next attempt.">${esc(fb.overall||'')}</textarea></div>
   <div class="fld" style="max-width:320px"><label for="rbBy">Debriefed by</label><input id="rbBy" value="${esc(fb.by||'')}"></div>
   <div class="qia" style="margin-top:10px"><button class="btn acc" type="button" id="dbSave">Save file with feedback</button><button class="btn" type="button" id="dbPrint">Print</button></div></div></div>`;
  const keep=()=>{v.querySelectorAll('[data-rb]').forEach(s=>{if(s.value==='')delete fb.scores[s.dataset.rb];else fb.scores[s.dataset.rb]=+s.value});v.querySelectorAll('[data-rc]').forEach(i=>fb.comments[i.dataset.rc]=i.value);fb.overall=$('#rbOverall').value;fb.by=$('#rbBy').value;fb.at=new Date().toISOString();
    if(DEBRIEF.idx>=0){const all=exAttempts();if(all[DEBRIEF.idx]){all[DEBRIEF.idx].feedback=fb;exSet(EX_ATT_KEY,all)}}};
  v.querySelectorAll('[data-rb],[data-rc],#rbOverall,#rbBy').forEach(el=>el.onchange=keep);
  $('#dbBack').onclick=()=>{keep();DEBRIEF=null;render()};$('#dbPrint').onclick=()=>{keep();window.print()};
  $('#dbSave').onclick=()=>{keep();download(exFile(sub).replace('.json','-feedback.json'),JSON.stringify(sub,null,1));toast('Saved. Send this file back to the learner; they open it on the Exercises page.')}}
