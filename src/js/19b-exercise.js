/* =====================================================================
   EXERCISES: one complete, repeatable, gradable shift.
   An exercise starts every learner from the same fictional snapshot, gives a briefing and objectives,
   releases events as the shift unfolds, records what was known at each decision, and ends in a
   submission file. A retry never overwrites an earlier attempt. The instructor opens a submission
   in the debrief view: the timeline beside what the learner wrote, a rubric and feedback.
   A submission is read in memory only. It is never merged into the instructor's own practice data.
   In the class copy the same exercise runs in a sandbox and is handed in to the server: see 19c-class-exercise.js.
   ===================================================================== */
const EX_K=CLASS_COPY?'sots-class-':'sots-',EX_RUN_KEY=EX_K+'exercise-run-v1',EX_PREV_KEY=EX_K+'before-exercise-v1';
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
/* ---- The exercise pack: six exercises for each of the nine settings, built from src/exercises/catalog.json.
   The connected copy is built without it. Instructor guidance stays in this registry: it is shown in the debrief
   and never written into the learner's pages or submission file. A browser page cannot keep it secret, so it is
   a teaching aid, not an answer key to protect. ---- */
const EX_PACK={{EXERCISE_PACK}};
const EX_STAFF=[['Morgan Ellis','Site Supervisor','Full-Time'],['Sam Routhier','Community Facilitator','Full-Time'],['Tess Albright','Community Facilitator','Full-Time'],['Noor Haddad','Community Facilitator','Part-Time']];
const EX_PEOPLE=[[1,'Alex M.',140],[2,'Blair T.',75],[3,'Casey R.',33],[4,'Dana L.',190],[6,'Eli S.',9],[7,'Farah N.',112]];
/* A fresh fictional site for one pack exercise: staff, a few people so a document can be about someone,
   and the previous shift's unacknowledged handoff. Nothing else, so every learner starts from the same page. */
function exPackBuild(e,setting){
  const pad=n=>String(n).padStart(2,'0'),day=n=>{const d=new Date();d.setDate(d.getDate()-n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
  const k='c1',left=new Date(Date.now()-35*6e4);
  const staff=EX_STAFF.map(([name,role,employment],i)=>({id:'ex-staff-'+(i+1),name,role,phone:'',email:'',start:day(200),end:'',status:'Active',employment:EMPLOYMENT.includes(employment)?employment:''}));
  const people=EX_PEOPLE.map(([unit,name,since],i)=>({id:'ex-p-'+(i+1),name,unit,status:'Active',moveIn:day(since),moveOut:'',exitReason:'',appliances:'',notes:'',history:[{date:day(since),event:'Moved in',unit,by:EX_STAFF[0][0]}]}));
  const site=mkSite(e.site+' (exercise)',12,'shelter');
  Object.assign(site,{address:'1 Training Way',sitePhone:'555-0100',nonEmergency:'555-0199',opened:day(400),setupDone:true});setSiteSetting(site,setting);
  site.units.forEach(u=>{const p=people.find(x=>x.unit===u.no);if(p){u.status='Occupied';u.participantId=p.id}});
  site.contacts.push({role:'On-call supervisor',name:EX_STAFF[0][0],reach:'555-0101',when:'Anything urgent outside office hours'});
  const rec={};MODS.forEach(m=>rec[m]=[]);
  rec.handoff.push({id:'ex-ho-1',site:k,createdAt:left.toISOString(),createdBy:EX_STAFF[2][0],date:`${left.getFullYear()}-${pad(left.getMonth()+1)}-${pad(left.getDate())}`,shift:SHIFTS[2],
    outgoing:EX_STAFF[2][0],outgoing2:EX_STAFF[3][0],incoming:'',incoming2:'',participantUpdates:'',siteUpdates:e.handoff[0],incidents:'',appointments:'',programming:'',toFollowUp:e.handoff[1],verbal:'No',signoff:'One signed off',status:'Pending',ackBy:''});
  return {cfg:{portalUrl:'',sites:{[k]:site}},rec,inv:{[k]:[]},checks:{},audits:{},staff:{[k]:staff},participants:{[k]:people},schedule:{[k]:[]},arch:{},docs:{}}}
const EX_GROUPS=EX_PACK?EX_PACK.groups.map(g=>{g.exercises.forEach(e=>{if(!EXERCISES[e.id])EXERCISES[e.id]={title:e.title,minutes:e.minutes,setting:g.setting,theme:e.theme,briefing:e.briefing,objectives:e.objectives,events:e.events,docs:e.docs,look:e.look,comp:e.comp,level:e.level,pack:true,build:()=>exPackBuild(e,g.setting)}});return [g.setting,g.exercises.map(e=>e.id)]}):[];
const EX_TEACH=EX_PACK?EX_PACK.teach:null,EX_LABS=EX_PACK?EX_PACK.labs:{};
/* Published standards and textbooks behind the instructor guide. Each is used only as far as its licence allows:
   government standards are summarized and cited, the CC BY textbook is adapted with credit, and the
   non-commercial textbook is listed as reading only. See src/exercises/sources.json. */
const EX_SRC=EX_PACK?EX_PACK.src:null;
function exSrcHTML(e,id){if(!EX_SRC||!e.pack)return '';const S=EX_SRC.sources,nt=EX_SRC.notes[id],ad=EX_SRC.adapted[e.setting],rd=EX_SRC.reading[e.setting]||[];if(!nt&&!ad&&!rd.length)return '';
  const used=[];const use=k=>{if(!used.includes(k))used.push(k)};let h='';
  if(nt){nt.n.forEach(x=>use(x.s));h+=`<b style="display:block;margin:12px 0 4px">What published standards say</b><ul style="margin:0 0 0 18px;padding:0">${nt.n.map(x=>`<li>${esc(x.say)} <span class="meta" style="margin:0">${esc(S[x.s].title)}, ${esc(x.ref)} · ${esc(S[x.s].where)}</span></li>`).join('')}</ul>`;
    if(nt.ask.length)h+=`<b style="display:block;margin:12px 0 4px">Check before you use this exercise</b><ul style="margin:0 0 0 18px;padding:0">${nt.ask.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
  if(ad){use(ad.src);h+=`<b style="display:block;margin:12px 0 4px">${esc(ad.title)}</b><ul style="margin:0 0 0 18px;padding:0">${ad.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="meta" style="margin:4px 0 0">Adapted from ${esc(S[ad.src].title)} by ${esc(S[ad.src].by)}.</p>`}
  if(rd.length){rd.forEach(r=>use(r[0]));h+=`<b style="display:block;margin:12px 0 4px">Further reading for this setting</b><ul style="margin:0 0 0 18px;padding:0">${rd.map(r=>`<li>${esc(S[r[0]].title)}, ${esc(r[1])}. <span class="meta" style="margin:0">${esc(r[2])}</span></li>`).join('')}</ul>`}
  h+=`<b style="display:block;margin:12px 0 4px">Sources and credits</b><p class="meta" style="margin:0 0 4px">Links checked ${esc(EX_SRC.checked)}.</p><ul style="margin:0 0 0 18px;padding:0">${used.map(k=>`<li><b>${esc(S[k].title)}.</b> ${esc(S[k].by)}. ${esc(S[k].ed)}. ${esc(S[k].kind)} ${esc(S[k].rights)} <a href="${esc(S[k].url)}" target="_blank" rel="noopener noreferrer">Open the source<span class="sr"> (${esc(S[k].title)}, new tab)</span></a></li>`).join('')}</ul>`;
  return `<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Standards and reading</b><div class="infob" style="margin:8px 0 0"><b>Reference only.</b> ${esc(EX_SRC.draftNote)}</div>${h}</div>`}
const exCompName=id=>((EX_TEACH.competencies.find(c=>c[0]===id)||[])[1])||id;
const exTags=e=>e.comp?`${esc(EX_TEACH.levels[e.level])} · ${e.comp.map(c=>esc(exCompName(c))).join(', ')}`:'';
/* Attempt IDs and submission files carried the old name (SOTS-..., sots-submission) before the rename. Old ones still open;
   new ones are written as HATS, except against a class server too old to accept them (old=true). A file's type follows its ID. */
const exIsSub=s=>!!s&&(s.type==='hats-submission'||s.type==='sots-submission'),exSubType=id=>/^HATS-/.test(String(id))?'hats-submission':'sots-submission';
const exNewId=old=>{const a=new Uint8Array(5);crypto.getRandomValues(a);return (old?'SOTS-':'HATS-')+[...a].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,8).toUpperCase()};
const EX_MODES={led:'your instructor releases each event for the whole class',timed:'events arrive on a timer',manual:'your instructor tells you when to press Next event',untimed:'no time limit; press Next event when you are ready'};
let EX_FILTER={c:'',l:''},EX_VIEW=null,EX_PR_OPEN=null;
const exPrimary=x=>((x&&x.docs||[]).find(d=>d[1]==='primary')||[])[0]||'';
const exDocName=id=>{const t=docTemplate(id);return t?t.title:id};
const EX_USE={primary:'Main record',supporting:'Use if your decisions call for it',handoff:'Before you leave'};
/* The rubric a submission is marked with: the pack's for a pack exercise, the pilot's otherwise. */
const exRubric=ex=>EX_PACK&&(EXERCISES[ex.id]||{}).pack?{rows:EX_PACK.criteria,levels:EX_PACK.scale.map(x=>x.split(':')[0]),full:EX_PACK.scale}:{rows:EX_RUBRIC,levels:EX_LEVELS,full:null};
const exGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const exSet=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
let EX_RUN=exGet(EX_RUN_KEY),DEBRIEF=null,EX_TICK=null;
/* Attempts kept in this browser. In the class copy they are kept per account, so a shared computer never shows one learner's work to the next. */
const exAttKey=()=>EX_K+'exercise-attempts-v1'+(CLASS_COPY?':'+((EX_RUN&&EX_RUN.cls&&EX_RUN.cls.email)||MY_UID||''):'');
const exAttempts=()=>exGet(exAttKey())||[];
const exFree=()=>EX_RUN&&(EX_RUN.mode==='untimed'||EX_RUN.mode==='led');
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
  const ut=exFree(),lf=document.getElementById('exLeft');if(lf&&left>0)lf.textContent=exClock(left);p.hidden=cur==='exercise'&&!DEBRIEF;p.textContent=`← Exercise steps · ${EX_RUN.mode==='led'?`event ${def.events.filter(ev=>EX_RUN.released[ev.id]).length} of ${def.events.length}`:ut?'no time limit':left>0?exClock(left)+' left':'time is up'}${fresh?` · ${fresh} new`:''}`;p.classList.toggle('new',!!fresh);p.classList.toggle('over',!ut&&left<=0);
  if(cur==='exercise'&&fresh&&!document.querySelector('.dlg'))render()}
function exStartTicker(){if(MODE!=='local')return;clearInterval(EX_TICK);EX_TICK=setInterval(exTicker,4000);exTicker()}
async function exStart(id,cls){const def=EXERCISES[id];if(!def)return;if(MODE==='api')return exClassStart(id,cls||{});
  const a=await ask({title:'Start: '+def.title,body:`This loads the exercise site in place of what is in this practice copy now. ${localHasWork()&&!EX_RUN?'Your current work is set aside and can be brought back from this page afterwards.':''}${exAttempts().some(x=>x.run.ex===id)?' Your earlier attempts are kept.':''}`,ok:'Start the shift',
    fields:[{l:'Your name, or both names if you are working as a pair',req:1},{l:'How events arrive',o:['On a timer','When the instructor says (I press Next event)','No time limit (I press Next event)'],v:'On a timer'}]});if(!a)return;
  if(EX_RUN&&!EX_RUN.endedAt)exArchive(true);else if(localHasWork()&&!exGet(EX_PREV_KEY))exSet(EX_PREV_KEY,LOCAL);
  const n=exAttempts().filter(x=>x.run.ex===id).length+1;
  EX_RUN={id:exNewId(),ex:id,attempt:n,learner:String(a[0]).trim().slice(0,120),mode:/timer/.test(a[1])?'timed':/No time/.test(a[1])?'untimed':'manual',startedAt:new Date().toISOString(),released:{},seen:{},decisions:[],talks:[],endedAt:''};
  EX_RUN.released[def.events[0].id]=EX_RUN.startedAt;exSaveRun();
  LOCAL=def.build();PREF={meBy:{},site:''};savePref();persistLocal();location.hash='exercise';location.reload()}
function exSubmission(){const def=exDef();return {type:exSubType(EX_RUN.id),v:1,exercise:Object.assign({id:EX_RUN.ex,title:def.title,minutes:def.minutes,events:def.events,objectives:def.objectives},def.docs?{theme:def.theme,docs:def.docs}:{}),run:clone(EX_RUN),data:clone(LOCAL)}}
/* Keeps an attempt. The newest twelve are kept in this browser; the submission file is the lasting copy. */
function exArchive(abandoned){const sub=exSubmission();if(abandoned)sub.run.abandoned=true;if(!sub.run.endedAt)sub.run.endedAt=new Date().toISOString();
  let all=exAttempts();all.push(sub);while(all.length>12)all.shift();while(all.length&&!exSet(exAttKey(),all))all.shift();return sub}
const exFile=sub=>`HATS-submission-${sub.exercise.id}-attempt-${sub.run.attempt}-${String(sub.run.learner||'learner').replace(/[^A-Za-z0-9]+/g,'-').slice(0,40)}.json`;
async function exEnd(){if(!EX_RUN)return;const open=followQueue().filter(q=>q.m==='notes'&&!q.owner).length;
  if(!await ask({title:'End the shift and hand in?',body:`This stops the clock and ${SANDBOX?(EX_RUN.cls.assign?'hands your work in to your instructor':'keeps your attempt on this device'):'saves your submission file'}.${open?` <b>${open} follow-up${open>1?'s have':' has'} no owner yet.</b>`:''} You can still start another attempt afterwards; this one is kept.`,ok:SANDBOX&&!EX_RUN.cls.assign?'End the shift':'End and hand in'}))return;
  EX_RUN.endedAt=new Date().toISOString();const sub=exArchive(false);exSaveRun();if(SANDBOX){exTicker();render();window.scrollTo(0,0);if(EX_RUN.cls.assign)exClassSend();return}download(exFile(sub),JSON.stringify(sub,null,1));toast('Submission saved. Send that file to your instructor.');exTicker();render()}
async function exDecision(){const def=exDef();const known=def.events.filter(ev=>EX_RUN.released[ev.id]);
  const a=await ask({title:'Record a decision',body:'Write this when you choose what to do next. It is how your instructor sees your reasoning, and there is more than one defensible answer.',ok:'Save decision',
    fields:[{l:'What I am doing first',req:1},{l:'Why this comes first',req:1},{l:'What I am leaving for later, and who will pick it up'}]});if(!a)return;
  EX_RUN.decisions.push({at:new Date().toISOString(),known:known.map(e=>e.id),after:(known[known.length-1]||{}).id||'',first:a[0],why:a[1],later:a[2]||''});exSaveRun();toast('Decision recorded');render()}
async function exTalk(){const a=await ask({title:'Record a conversation',body:'Write this straight after you speak with someone. Keep to what was said and what you checked. It goes into your submission.',ok:'Save conversation',
    fields:[{l:'Who you spoke with (their role, not a name you invented)',req:1},{l:'What you heard',req:1,t:'textarea'},{l:'What you verified, and how',t:'textarea'},{l:'What you agreed to do, and by when',t:'textarea'}]});if(!a)return;
  (EX_RUN.talks=EX_RUN.talks||[]).push({at:new Date().toISOString(),who:a[0],heard:a[1],verified:a[2]||'',agreed:a[3]||''});exSaveRun();toast('Conversation recorded');render()}
function exRestore(){const prev=exGet(EX_PREV_KEY);if(!prev)return;exSet(EX_PREV_KEY,null);exSet(EX_RUN_KEY,null);replaceLocal(prev)}
/* ---------------- The learner's page while an exercise is open ----------------
   Three things, in this order: where the exercise stands, the steps to work through (each ticks itself when the
   work exists), and the situation. The steps open the right form directly, so the learner does not have to find it. */
function exDocsNow(tid){return (docsHere()||[]).filter(d=>d.template_id===tid&&String(d.updated_at||'')>=EX_RUN.startedAt)}
function exOpenDoc(tid){const t=docTemplate(tid);if(!t||!docTemplatesFor(site()).filter(docMayUse).some(x=>x.id===tid))return go('docs');
  const d=exDocsNow(tid).pop();DOCS=null;DOCS_ERR='';DOCS_SITE=curSite();
  DOC_OPEN=d?{id:d.record_id,tpl:docTemplate(d.template_id,d.template_version)||t,rec:d,payload:clone(d.payload||{}),caseRef:d.case_ref||''}:{id:uid(),tpl:t,rec:null,payload:{},caseRef:''};go('docs')}
function exSteps(){const def=exDef(),lab=EX_LABS[EX_RUN.ex],nd=EX_RUN.decisions.length,nt=(EX_RUN.talks||[]).length,S=[];
  const w=exWritten({run:EX_RUN,data:LOCAL}),hos=siteRecs('handoff'),since=EX_RUN.startedAt;
  const state=id=>exDocsNow(id).map(d=>(DOC_STATE_LABEL[d.record_state]||d.record_state)).join(', ');
  const docBtn=(id,cls)=>`<button class="btn sm ${cls||''}" type="button" data-exdoc="${esc(id)}">${exDocsNow(id).length?'Open it':'Start it'}<span class="sr">: ${esc(exDocName(id))}</span></button>`;
  if(hos.some(r=>String(r.createdAt||'')<since))S.push({t:'Read the handoff the last shift left',h:'It is unfinished. Acknowledge it once you have read it, so the record shows you saw it.',done:hos.some(r=>r.ackAt&&r.ackAt>=since),stat:'',btn:'<button class="btn sm" type="button" data-go="handoff">Open Shift Handoff</button>'});
  S.push({t:'Record your decisions and your reasons',h:'Each time you choose what to do next, say what comes first and why. This is how your instructor follows your thinking. Record at least two.',done:nd>=2,stat:nd?`${nd} recorded`:'',btn:'<button class="btn sm pri" type="button" id="exDec">Record a decision</button>'});
  S.push(lab?{t:'Talk with your partner, then record it',h:`Your partner plays ${lab.roles.map(r=>esc(r.role.toLowerCase())).join(', ').replace(/, ([^,]*)$/,' and $1')}. They open <b>Role cards</b> for this exercise on the Exercises page of their own device. Do not read the cards yourself. Straight after each conversation, write what you heard, what you checked and what you agreed to do.`,done:nt>0,stat:nt?`${nt} recorded`:'',btn:'<button class="btn sm" type="button" id="exTalk">Record a conversation</button>'}
    :{t:'Record any conversation you have',h:'If you speak with someone, write what you heard, what you checked and what you agreed to do.',opt:true,done:nt>0,stat:nt?`${nt} recorded`:'',btn:'<button class="btn sm" type="button" id="exTalk">Record a conversation</button>'});
  if(def.docs){const prim=exPrimary(def),sup=def.docs.filter(d=>d[1]==='supporting').map(d=>d[0]),ho=def.docs.filter(d=>d[1]==='handoff').map(d=>d[0])[0];
    S.push({t:'Write the main record: '+exDocName(prim),h:'Save it as a draft while you work, and finalize it when it is complete.',done:exDocsNow(prim).length>0,stat:state(prim),btn:docBtn(prim)});
    if(sup.length)S.push({t:'Add a supporting record only if your decisions call for it',h:'More forms do not earn more marks.',opt:true,done:sup.some(id=>exDocsNow(id).length),stat:'',btn:sup.map(id=>`<button class="btn sm" type="button" data-exdoc="${esc(id)}">${exDocsNow(id).length?'✓ ':''}${esc(exDocName(id))}</button>`).join('')});
    S.push(ho?{t:'Leave your own handoff for the next shift',h:'For each open item: where it stands, who owns it, and the due time or what would trigger action.',done:exDocsNow(ho).length>0||w.some(x=>x.m==='handoff'&&!x.changed),stat:state(ho),btn:docBtn(ho)}
      :{t:'Leave your own handoff for the next shift',h:'For each open item: where it stands, who owns it, and the due time or what would trigger action.',done:w.some(x=>x.m==='handoff'&&!x.changed),stat:'',btn:'<button class="btn sm" type="button" data-go="handoff">Open Shift Handoff</button>'})}
  else{const n=w.filter(x=>x.m!=='handoff').length;
    S.push({t:'Write up what you did',h:'Shift notes, work orders, intakes and anything else the situation calls for. They are in the menu.',done:n>0,stat:n?(n===1?'1 entry':n+' entries'):'',btn:'<button class="btn sm" type="button" data-go="notes">Open Shift Notes</button>'});
    S.push({t:'Leave your own handoff for the next shift',h:'For each open item: where it stands, who owns it, and when it is due.',done:w.some(x=>x.m==='handoff'&&!x.changed),stat:'',btn:'<button class="btn sm" type="button" data-go="handoff">Open Shift Handoff</button>'})}
  return S}
function exNowLine(def,rel,next){const n=def.events.length,left=def.minutes-exMin(),k=`Event ${rel.length} of ${n}`;
  if(EX_RUN.mode==='led')return [k,next?(EXC.pulseErr?'Not connected just now. Keep working: the next event arrives when the connection is back.':'Your instructor releases the next event for the whole class. It appears here by itself.'):'That was the last event. Finish your handoff, then hand in.',''];
  if(EX_RUN.mode==='timed')return [left>0?`<span id="exLeft">${exClock(left)}</span> left`:'Time is up',left>0?`${k}. ${next?'The next one arrives by itself.':'That was the last event.'}`:'Finish your handoff, then hand in.',''];
  return [k,next?(EX_RUN.mode==='untimed'?'No time limit. Choose Next event when you are ready for it.':'Choose Next event when your instructor says.'):'That was the last event. Finish your handoff, then hand in.',next?'<button class="btn pri" type="button" id="exNext">Next event</button>':'']}
function renderExRun(v,def){const rel=def.events.filter(ev=>EX_RUN.released[ev.id]),next=def.events.find(ev=>!EX_RUN.released[ev.id]),S=exSteps(),asg=SANDBOX&&EX_RUN.cls.assign;
  const [big,say,btn]=exNowLine(def,rel,next),todo=S.findIndex(s=>!s.done&&!s.opt),left=S.filter(s=>!s.done&&!s.opt).length,latest=rel[rel.length-1];
  const endSay=SANDBOX?(asg?`Stops the clock and sends your work to your instructor for ${esc(EX_RUN.cls.siteName||'your class')}.`:'Stops the clock. A practice attempt stays on this device and is not sent to your instructor.'):'Stops the clock and saves a submission file to send to your instructor.';
  v.innerHTML=`<div class="hero tight"><div><div class="eyebrow">Exercises / ${asg?'Assignment for '+esc(EX_RUN.cls.siteName||'your class'):'Practice attempt'}</div><h1>${esc(def.title)}</h1><p>Attempt ${EX_RUN.attempt} · ${esc(EX_RUN.learner)}</p></div><span class="badge ${asg?'':'plain'}">${asg?'Hands in to your instructor':SANDBOX?'Practice · stays on this device':'Practice · saves a file'}</span></div>
   <div class="exnow${EX_RUN.mode==='timed'&&def.minutes-exMin()<=0?' over':''}" role="status" data-typed><div><b class="exbig">${big}</b><span>${say}</span></div>${btn}</div>
   <div class="grid g2" style="align-items:start" data-typed>
    <div class="card"><h2 class="exh">Your steps</h2><p class="meta" style="margin:2px 0 0">The order is yours, except that handing in comes last. Each step ticks itself when the work is there.</p>
     <ol class="exsteps">${S.map((s,i)=>`<li class="${s.done?'done':i===todo?'now':''}"><span class="exmk" aria-hidden="true">${s.done?'✓':s.opt?'+':i+1}</span><div class="st"><b>${esc(s.t)}</b>${s.opt?' <span class="pill">Optional</span>':''}${s.done?' <span class="pill p-ok">Done</span>':''}${s.stat?` <span class="meta" style="margin:0">${esc(s.stat)}</span>`:''}<p>${s.h}</p><div class="qia">${s.btn}</div></div></li>`).join('')}
      <li class="${left?'':'now'}"><span class="exmk" aria-hidden="true">${S.length+1}</span><div class="st"><b>${asg||!SANDBOX?'End the shift and hand in':'End the shift'}</b><p>${endSay}${left?` <b>${left} step${left===1?' is':'s are'} not done yet.</b> You can still hand in.`:''}</p><div class="qia"><button class="btn acc" type="button" id="exEnd">${SANDBOX&&!asg?'End the shift':'End the shift and hand in'}</button></div></div></li></ol>
     ${SANDBOX?'<p style="margin:10px 0 0"><button class="btn sm" type="button" id="exLeave">Leave without finishing</button></p>':''}</div>
    <div>
     <div class="card"><h2 class="exh">What is happening</h2>
      ${rel.map(ev=>`<div class="qi${ev===latest&&rel.length>1?' exlatest':''}"><div class="qih"><span class="pill">${exTime(EX_RUN.released[ev.id])}</span><b>${esc(ev.title)}</b>${ev===latest&&rel.length>1?'<span class="pill p-acc">Latest</span>':''}</div><div class="qit">${esc(ev.text)}</div></div>`).reverse().join('')}
      <details class="exbrief" open><summary>The briefing</summary><p style="margin:6px 0 10px">${esc(def.briefing)}</p><b>What you are aiming for</b><ol style="margin:6px 0 0 18px;padding:0">${def.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ol></details></div>
     ${EX_RUN.decisions.length||(EX_RUN.talks||[]).length?`<div class="card" style="margin-top:14px"><h2 class="exh">What you have recorded</h2>
      ${EX_RUN.decisions.map(d=>`<div class="qi"><div class="qih"><span class="pill">${exTime(d.at)}</span><b>Decision: ${esc(d.first)}</b></div><div class="qit">Why: ${esc(d.why)}${d.later?`<br>Later: ${esc(d.later)}`:''}</div></div>`).join('')}
      ${(EX_RUN.talks||[]).map(t=>`<div class="qi"><div class="qih"><span class="pill">${exTime(t.at)}</span><b>Conversation: ${esc(t.who)}</b></div><div class="qit">Heard: ${esc(t.heard)}${t.verified?`<br>Verified: ${esc(t.verified)}`:''}${t.agreed?`<br>Agreed: ${esc(t.agreed)}`:''}</div></div>`).join('')}</div>`:''}
    </div></div>
   <p class="meta" style="margin:12px 0 0">Started ${exTime(EX_RUN.startedAt)} · ${EX_MODES[EX_RUN.mode]||EX_MODES.manual}${EX_RUN.id?` · attempt ID ${esc(EX_RUN.id)}`:''}. To come back to this page from anywhere, choose <b>Exercises</b> in the menu or the button at the bottom of the screen.</p>`;
  const lv=$('#exLeave');if(lv)lv.onclick=exLeave;$('#exDec').onclick=exDecision;$('#exTalk').onclick=exTalk;$('#exEnd').onclick=exEnd;const nx=$('#exNext');if(nx)nx.onclick=()=>{exRelease(next);render()};
  v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));v.querySelectorAll('[data-exdoc]').forEach(b=>b.onclick=()=>exOpenDoc(b.dataset.exdoc))}
/* ---------------- The Exercises page ---------------- */
/* Buttons on an exercise card. In the class copy a learner practises (kept on the device) or starts an assigned
   exercise from the list at the top; an instructor also assigns, and only an instructor is offered the guide. */
function exCardBtns(id,lab,atts){const cls=MODE==='api',inst=cls&&exClassInst().length;
  return `<div class="qia"><button class="btn ${inst?'':'pri'}" type="button" data-exstart="${id}">${inst?'Try it yourself':atts.some(a=>a.run.ex===id)?'Practise again':'Start practice'}</button>${inst?`<button class="btn pri" type="button" data-exassign="${id}">Assign to a class</button>`:''}${lab?`<button class="btn" type="button" data-exroles="${id}">Role cards</button>`:''}${!cls||CAN_ADMIN?`<button class="btn" type="button" data-exguide="${id}">Instructor guide</button>`:''}</div>`}
function renderExercise(v){if(MODE!=='local'&&MODE!=='api'){v.innerHTML='<h1>Exercises</h1><p class="sub">Exercises run in the practice copy and the class copy.</p>';return}
  if(DEBRIEF)return renderDebrief(v);const def=exDef(),atts=exAttempts();
  if(SANDBOX&&!(def&&!EX_RUN.endedAt))return renderSandboxDone(v);
  if(EX_VIEW&&!(def&&!EX_RUN.endedAt))return renderExGuide(v);
  if(MODE==='api'&&EXC.view)return renderClassView(v);
  if(def&&!EX_RUN.endedAt){def.events.forEach(ev=>{if(EX_RUN.released[ev.id])(EX_RUN.seen=EX_RUN.seen||{})[ev.id]=1});exSaveRun();return renderExRun(v,def)}
  const fold=MODE==='api'&&!exClassInst().length&&!exServerOld();if(EX_PR_OPEN===null)EX_PR_OPEN=false;
  v.innerHTML=`<div class="hero"><div><div class="eyebrow">${MODE==='api'?'Connected class':'Practice · Fictional scenarios'}</div><h1>Exercises</h1><p>A complete shift with a briefing, events that arrive as you work, and a submission your instructor can debrief. Everyone starts from the same fictional site.</p></div></div>
   ${MODE==='api'?exClassTop():''}
   ${fold?`<details class="panel" id="exPr"${EX_PR_OPEN||EX_FILTER.c||EX_FILTER.l||EX_FILTER.k?' open':''}><summary><h2>Practise on your own</h2><span>Practice attempts stay on this device and are not sent to your instructor.</span></summary><div class="pad" style="padding-top:0">`:''}
   ${def&&EX_RUN.endedAt?`<div class="card" style="margin-bottom:14px;background:var(--okSoft)"><b>Attempt ${EX_RUN.attempt} is handed in.</b> The site is still open so you can read back what you wrote. Starting again keeps this attempt.</div>`:''}
   ${EX_GROUPS.length?`<h2 style="font-size:18px">The exercise pack</h2><p class="meta" style="margin:0 0 8px">Six exercises for each kind of service, 20 to 30 minutes each. Each has a briefing, four developments, a main record to write and a handoff to leave. Open a setting to see its exercises, or find them by what is being taught.</p>
   <div class="toolbar" style="margin:0 0 10px;gap:10px;flex-wrap:wrap"><div class="fld" style="margin:0;min-width:220px"><label for="exFc">Teaching focus</label><select id="exFc"><option value="">Any</option>${EX_TEACH.competencies.map(([id,l])=>`<option value="${id}" ${EX_FILTER.c===id?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="fld" style="margin:0;min-width:160px"><label for="exFl">Level</label><select id="exFl"><option value="">Any</option>${EX_TEACH.levels.map((l,i)=>`<option value="${i}" ${EX_FILTER.l===String(i)?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="fld" style="margin:0;min-width:160px"><label for="exFk">Lab kit</label><select id="exFk"><option value="">Any</option><option value="1" ${EX_FILTER.k?'selected':''}>With role cards and a kit</option></select></div></div>
   ${EX_TEACH.draft?`<p class="meta" style="margin:0 0 10px">Teaching focus and level are draft tags that have not yet been reviewed by faculty.</p>`:''}
   ${(()=>{const card=id=>{const e=EXERCISES[id],lab=EX_LABS[id];return `<div class="card" data-typed><b>${esc(e.title)}</b>${lab?` <span class="pill p-ok">${esc(lab.lab.split(':')[0])}</span>`:''}<p class="meta" style="margin:2px 0 2px">${e.minutes} minutes · ${esc(e.theme)} · main record: ${esc(exDocName(exPrimary(e)))}</p><p class="meta" style="margin:0 0 6px">${exTags(e)}</p><p style="margin:0 0 10px">${esc(e.briefing)}</p>${exCardBtns(id,lab,atts)}</div>`};
     const on=EX_FILTER.c||EX_FILTER.l||EX_FILTER.k,hit=id=>{const e=EXERCISES[id];return (!EX_FILTER.c||e.comp.includes(EX_FILTER.c))&&(!EX_FILTER.l||String(e.level)===EX_FILTER.l)&&(!EX_FILTER.k||!!EX_LABS[id])};
     if(on){const rows=EX_GROUPS.flatMap(([st,ids])=>ids.filter(hit).map(id=>[st,id]));return `<p id="exCount" role="status" style="margin:0 0 8px"><b>${rows.length}</b> exercise${rows.length===1?'':'s'} match.</p>`+EX_GROUPS.map(([st])=>{const mine=rows.filter(r=>r[0]===st);return mine.length?`<h3 style="font-size:15px;margin:12px 0 6px" data-typed>${esc(SETTINGS[st].l)}</h3><div class="grid g2" style="align-items:start">${mine.map(r=>card(r[1])).join('')}</div>`:''}).join('')}
     return EX_GROUPS.map(([st,ids])=>`<details class="card exgrp" style="margin-bottom:8px"${EX_RUN&&ids.includes(EX_RUN.ex)?' open':''}><summary data-typed><b style="font-size:16px">${esc(SETTINGS[st].l)}</b> <span class="meta" style="margin:0">${ids.length} exercises${(n=>n?` · ${n} tried`:'')(ids.filter(id=>atts.some(a=>a.run.ex===id)).length)}</span></summary>
    <div class="grid g2" style="align-items:start;margin-top:10px">${ids.map(card).join('')}</div></details>`).join('')})()}
   <h2 style="font-size:18px;margin-top:18px">Pilot exercise and attempts</h2>`:''}
   <div class="grid g2" style="align-items:start">${Object.entries(EXERCISES).filter(([,e])=>!e.pack).map(([id,e])=>`<div class="card" data-typed><b style="font-size:16px">${esc(e.title)}</b><p class="meta" style="margin:2px 0 8px">${e.minutes} minutes · ${esc(SETTINGS[e.setting].l)} · ${e.events.length-1} events</p><p style="margin:0 0 10px">${esc(e.briefing)}</p><button class="btn pri" type="button" data-exstart="${id}">${atts.some(a=>a.run.ex===id)?'Start another attempt':'Start'}</button></div>`).join('')}
    <div class="card"><b style="font-size:16px">${MODE==='api'?'Practice attempts on this device':'Attempts and debrief'}</b><p class="meta" style="margin:2px 0 8px">${MODE==='api'?'Practice attempts made in this browser, newest last. They are not sent to your instructor. A submission file someone gave you can also be opened here.':'Attempts made in this browser, newest last. An instructor opens a learner\'s submission file here to debrief it; the file is read on its own and is not mixed into this practice copy.'}</p>
     ${atts.length?atts.map((a,i)=>`<div class="qi" data-typed><div class="qih"><b>Attempt ${a.run.attempt}${a.run.id?` · ${esc(a.run.id)}`:''}</b><span>${esc((EXERCISES[a.run.ex]||a.exercise||{}).title||'')} · ${esc(a.run.learner)} · ${new Date(a.run.startedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}${a.run.abandoned?' · not finished':''}${a.feedback?' · feedback added':''}</span></div><div class="qia" style="margin-top:6px"><button class="btn sm" type="button" data-exopen="${i}">Open debrief</button><button class="btn sm" type="button" data-exdl="${i}">Save submission file</button></div></div>`).join(''):'<p class="meta">No attempts yet.</p>'}
     <div class="qia" style="margin-top:10px"><label class="btn" for="exFileIn">Open a submission file</label><input id="exFileIn" type="file" accept=".json,application/json" hidden>${exGet(EX_PREV_KEY)?'<button class="btn" type="button" id="exRestore">Bring back my earlier work</button>':''}</div></div></div>${fold?'</div></details>':''}`;
  {const pr=$('#exPr');if(pr)pr.ontoggle=()=>{EX_PR_OPEN=pr.open}}
  v.querySelectorAll('[data-exstart]').forEach(b=>b.onclick=()=>exStart(b.dataset.exstart));if(MODE==='api')exClassWire(v);
  v.querySelectorAll('[data-exguide]').forEach(b=>b.onclick=()=>{EX_VIEW={kind:'guide',id:b.dataset.exguide};render();window.scrollTo(0,0)});
  v.querySelectorAll('[data-exroles]').forEach(b=>b.onclick=()=>{EX_VIEW={kind:'roles',id:b.dataset.exroles};render();window.scrollTo(0,0)});
  [['#exFc','c'],['#exFl','l'],['#exFk','k']].forEach(([q,k])=>{const el=$(q);if(el)el.onchange=()=>{EX_FILTER[k]=el.value;render();const again=$(q);if(again)again.focus()}});
  v.querySelectorAll('[data-exopen]').forEach(b=>b.onclick=()=>{DEBRIEF={sub:exAttempts()[+b.dataset.exopen],idx:+b.dataset.exopen};render()});
  v.querySelectorAll('[data-exdl]').forEach(b=>b.onclick=()=>{const s=exAttempts()[+b.dataset.exdl];download(exFile(s),JSON.stringify(s,null,1))});
  $('#exFileIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const s=JSON.parse(rd.result);if(!exIsSub(s)||!s.run||!s.data)throw 0;DEBRIEF={sub:s,idx:-1};render()}catch(x){toast('That file is not a HATS submission file. (Files saved when this was called SOTS also open here.)','err')}};rd.readAsText(f)};
  const rs=$('#exRestore');if(rs)rs.onclick=async()=>{if(await ask({title:'Bring back your earlier work?',body:'This replaces the exercise site with what was in this practice copy before you started. Your attempts stay on this page.',ok:'Bring it back'}))exRestore()}}
/* ---------------- Role cards (for the partner) and the instructor guide (prebrief to debrief, and a review sheet) ---------------- */
function exRoleHTML(r,open){return `<details class="card exgrp" style="margin-bottom:8px"${open?' open':''}><summary><b style="font-size:16px">${esc(r.role)}</b> <span class="meta" style="margin:0">${esc(r.when)}</span></summary>
  <p style="margin:10px 0 6px"><b>Who you are.</b> ${esc(r.who)}</p><p style="margin:0 0 6px"><b>What you want.</b> ${esc(r.wants)}</p>
  <b>What to say and do</b><ul style="margin:4px 0 8px 18px;padding:0">${r.say.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><b>Keep in mind</b><ul style="margin:4px 0 0 18px;padding:0">${r.hold.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`}
function renderExGuide(v){const id=EX_VIEW.id,e=EXERCISES[id],lab=EX_LABS[id],roles=EX_VIEW.kind==='roles';const L=(t,a)=>`<b style="display:block;margin:14px 0 4px">${t}</b><ul style="margin:0 0 0 18px;padding:0">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  if(roles){v.innerHTML=`<div data-typed><button class="btn" type="button" id="gdBack">← Exercises</button><h1 style="margin-top:10px">Role cards: ${esc(e.title)}</h1>
   <p class="sub">For the partner, not the worker. Open only your own card. Play a believable person, not a test: answer what you are asked, and do not volunteer what the card says to hold back. Everyone here is fictional.</p>
   ${lab.roles.map(r=>exRoleHTML(r,false)).join('')}</div>`}
  else v.innerHTML=`<div data-typed><div class="qia noprint"><button class="btn" type="button" id="gdBack">← Exercises</button><button class="btn" type="button" id="gdPrint">Print</button></div>
   <h1 style="margin-top:10px">Instructor guide: ${esc(e.title)}${lab?`<span class="sopref">${esc(lab.lab)}</span>`:''}</h1>
   <p class="sub">${esc(SETTINGS[e.setting].l)} · ${e.minutes} minutes · ${esc(e.theme)} · ${exTags(e)}</p>
   ${EX_TEACH.draft?`<div class="infob" style="margin:0 0 14px"><b>Draft.</b> ${esc(EX_TEACH.draftNote)}</div>`:''}
   <div class="card" style="margin-bottom:14px"><b style="font-size:16px">What learners are given</b><p style="margin:6px 0 0"><b>Briefing.</b> ${esc(e.briefing)}</p>${L('Objectives',e.objectives)}
    <b style="display:block;margin:14px 0 4px">Written work</b><ul style="margin:0 0 0 18px;padding:0">${e.docs.map(([d,use])=>`<li>${esc(exDocName(d))} <span class="meta" style="margin:0">${esc(EX_USE[use]||use)}</span></li>`).join('')}</ul>${L('Evidence to expect',EX_TEACH.evidence)}</div>
   ${lab?`<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Prebrief</b><p class="meta" style="margin:2px 0 6px">Read or paraphrase this before learners open the exercise.</p><p style="margin:0">${esc(lab.prebrief)}</p></div>`:''}
   <div class="card" style="margin-bottom:14px"><b style="font-size:16px">Timeline and release script</b><p class="meta" style="margin:2px 0 6px">On a timer, events arrive at these minutes. If you pace the class, call each one and have learners press Next event. With no time limit, learners release them when ready.</p>
    ${e.events.map((ev,i)=>`<div class="qi"><div class="qih"><span class="pill">${ev.at}:00</span><b>${esc(ev.title)}</b></div><div class="qit">${esc(ev.text)}${lab&&lab.script[i]?`<br><b>You:</b> ${esc(lab.script[i])}`:''}</div></div>`).join('')}</div>
   ${lab?`<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Role cards</b><p class="meta" style="margin:2px 0 8px">The partner opens these on their own device from the exercise's Role cards button. They are repeated here for you.</p>${lab.roles.map(r=>exRoleHTML(r,true)).join('')}</div>`:''}
   <div class="card" style="margin-bottom:14px"><b style="font-size:16px">What to look for</b><p style="margin:6px 0 0">${esc(e.look)}</p>
    ${lab?`${L('Common mistakes',lab.mistakes)}<b style="display:block;margin:14px 0 4px">A sample of competent work</b><p class="meta" style="margin:0 0 6px">One defensible answer, not the only one. A different order of work with a sound reason earns the same score.</p>${lab.sample.map(([t,x])=>`<div class="dbf"><span>${esc(t)}</span>${esc(x)}</div>`).join('')}`:''}</div>
   ${lab?`<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Guided debrief</b><ol style="margin:6px 0 0 18px;padding:0">${lab.debrief.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>
   <div class="card" style="margin-bottom:14px"><b style="font-size:16px">Scoring examples</b><p class="meta" style="margin:2px 0 8px">What each level can look like in this exercise, so two instructors score the same submission alike. 0 means absent or contradicted by the record.</p>
    <div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">Criterion</th><th scope="col">1 · Developing</th><th scope="col">2 · Meets</th><th scope="col">3 · Strong</th></tr></thead><tbody>${EX_PACK.criteria.map(([k,l])=>`<tr><th scope="row">${esc(l)}</th>${lab.anchors[k].map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`
   :`<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Lab kit</b><p style="margin:6px 0 0">This exercise does not have a prebrief, role cards, sample work or scoring examples yet. It can still be run and marked with the briefing, the timeline and the rubric. Three exercises have a full kit: ${Object.keys(EX_LABS).map(k=>esc(EXERCISES[k].title)).join('; ')}.</p></div>`}
   ${exSrcHTML(e,id)}
   <div class="card"><b style="font-size:16px">Scenario review sheet</b><p class="meta" style="margin:2px 0 8px">For faculty, frontline practitioners and people with lived experience to complete before this exercise is used for marks. Print this page and tick what holds.</p>
    <ul style="list-style:none;margin:0;padding:0">${EX_TEACH.review.map(x=>`<li style="margin:0 0 6px">☐ ${esc(x)}</li>`).join('')}</ul>
    <p style="margin:12px 0 0">Changes needed: ______________________________________________</p><p style="margin:10px 0 0">Reviewed by: ____________________ Role: ____________________ Date: ____________</p></div></div>`;
  $('#gdBack').onclick=()=>{EX_VIEW=null;render()};const pr=$('#gdPrint');if(pr)pr.onclick=()=>window.print()}
/* ---------------- Debrief: the timeline beside what the learner wrote, then the rubric ---------------- */
function exWritten(sub){const since=sub.run.startedAt,out=[];
  MODS.forEach(m=>((sub.data.rec||{})[m]||[]).forEach(r=>{const at=r.updatedAt||r.createdAt||'';if(at>=since)out.push({at,m,r,changed:!!(r.createdAt&&r.createdAt<since)})}));
  Object.values(sub.data.docs||{}).forEach(list=>(list||[]).forEach(d=>{if(String(d.updated_at||'')>=since)out.push({at:d.updated_at,doc:d})}));
  return out.sort((a,b)=>String(a.at).localeCompare(String(b.at)))}
function exRecHTML(m,r){const rows=fieldsOf(m).map(f=>[f.l||f.k,r[f.k]]).filter(([,v])=>v!=null&&String(Array.isArray(v)?v.join(', '):v).trim()!==''&&typeof v!=='object'||Array.isArray(v)&&v.length).slice(0,14);
  return rows.map(([l,v])=>`<div class="dbf"><span>${esc(l)}</span>${esc(Array.isArray(v)?v.join(', '):String(v))}</div>`).join('')}
function exAids(sub){const notes=((sub.data.rec||{}).notes||[]).filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved');const w=exWritten(sub);const first=sub.run.decisions[0];
  const ho=w.filter(x=>x.m==='handoff'&&!x.changed).length,ack=((sub.data.rec||{}).handoff||[]).some(r=>r.ackAt&&r.ackAt>=sub.run.startedAt);
  const prim=exPrimary(sub.exercise),pd=prim?w.filter(x=>x.doc&&x.doc.template_id===prim):null;
  return [...(prim?[['Main record: '+exDocName(prim),pd.length?pd.map(x=>(DOC_STATE_LABEL[x.doc.record_state]||x.doc.record_state).toLowerCase()).join(', '):'not started']]:[]),['Decisions recorded',sub.run.decisions.length],['Conversations recorded',(sub.run.talks||[]).length],['First decision',first?`${Math.round((new Date(first.at)-new Date(sub.run.startedAt))/6e4)} min in`:'none'],['Overnight handoff acknowledged',ack?'yes':'no'],
   ['Entries written or changed',w.length],['Work orders written',w.filter(x=>x.m==='workorders').length],['Intake entries',w.filter(x=>x.m==='intakes').length],['New handoffs written',ho],
   ['Open follow-ups with no owner',notes.filter(r=>!r.followUpWho).length],['Open follow-ups with no due time',notes.filter(r=>!r.followUpBy).length]]}
function renderDebrief(v){const C=DEBRIEF.cls,LV=CLASS_COPY&&!C&&(SANDBOX||DEBRIEF.own||!CAN_ADMIN);const sub=DEBRIEF.sub,run=sub.run,ex=sub.exercise,fb=sub.feedback||(sub.feedback={scores:{},comments:{},overall:'',by:''});
  const rub=exRubric(ex),anch=(EX_LABS[ex.id]||{}).anchors,look=EX_PACK&&(EXERCISES[ex.id]||{}).look,total=rub.rows.reduce((a,[k])=>a+(+fb.scores[k]||0),0),marked=rub.rows.filter(([k])=>fb.scores[k]!=null).length;
  const tl=[...ex.events.filter(e=>run.released[e.id]).map(e=>({at:run.released[e.id],ev:e})),...run.decisions.map(d=>({at:d.at,dec:d})),...(run.talks||[]).map(t=>({at:t.at,talk:t}))].sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  const written=exWritten(sub),missed=ex.events.filter(e=>!run.released[e.id]);
  v.innerHTML=`<div data-typed><button class="btn" type="button" id="dbBack">← ${C?'Class view':'Exercises'}</button>
  <div class="hero" style="margin:10px 0 8px"><div><div class="eyebrow">${C?'Marking a hand-in':LV?'Your attempt':'Debrief'}</div><h1>${esc(ex.title)}</h1><p>Attempt ${run.attempt} · ${esc(run.learner)}${run.id?` · ${esc(run.id)}`:''}</p></div>${C?`<span class="badge ${C.run.mark&&C.run.mark.returned?'':'warn'}" id="dbState">${C.run.mark?(C.run.mark.returned?'Returned to the learner':'Mark saved, not returned'):'Not marked yet'}</span>`:CLASS_COPY?'':'<span class="badge plain">Practice · file on this device</span>'}</div>
  <p class="sub">Started ${new Date(run.startedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}${run.endedAt?` · ended ${exTime(run.endedAt)} (${Math.round((new Date(run.endedAt)-new Date(run.startedAt))/6e4)} min)`:''}${run.abandoned?' · not finished':''} · events ${run.mode==='timed'?'on a timer':run.mode==='led'?'released by the instructor for the whole class':run.mode==='untimed'?'released by the learner, no time limit':'released by hand'}. This submission is shown on its own; nothing here changes ${CLASS_COPY?'any class site':'your practice copy'}.</p>
  <div class="card" style="margin-bottom:14px"><b>At a glance</b><p class="meta" style="margin:2px 0 6px">Counts to help you find things. They are not a mark.</p><div class="qv">${exAids(sub).map(([l,n])=>`<div class="qvi"><span class="qvn" style="font-size:18px">${esc(String(n))}</span><span class="qvl">${esc(l)}</span></div>`).join('')}</div></div>
  ${LV?`<div class="card" style="margin-bottom:14px" id="dbRub"></div>`:''}
  <div class="${LV?'grid g2':'desk dbdesk'}" style="align-items:start">
   <div class="${LV?'':'stack'}" style="${LV?'display:contents':''}">
   <div class="card"><b style="font-size:16px">${LV?'What happened, and what you decided':'What happened, and what they decided'}</b>
    ${tl.map(x=>x.talk?`<div class="qi"><div class="qih"><span class="pill p-ok">${exTime(x.at)}</span><b>Conversation: ${esc(x.talk.who)}</b></div><div class="qit">Heard: ${esc(x.talk.heard)}${x.talk.verified?`<br>Verified: ${esc(x.talk.verified)}`:''}${x.talk.agreed?`<br>Agreed: ${esc(x.talk.agreed)}`:''}</div></div>`:x.ev?`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>${esc(x.ev.title)}</b></div><div class="qit">${esc(x.ev.text)}</div></div>`
      :`<div class="qi warn"><div class="qih"><span class="pill warn">${exTime(x.at)}</span><b>Decision: ${esc(x.dec.first)}</b></div><div class="qit">Why: ${esc(x.dec.why)}${x.dec.later?`<br>Left for later: ${esc(x.dec.later)}`:''}<br><span class="meta">Knew about: ${x.dec.known.map(id=>esc((ex.events.find(e=>e.id===id)||{}).title||id)).join('; ')||'nothing yet'}</span></div></div>`).join('')}
    ${missed.length?`<p class="meta" style="margin-top:8px">Not reached before the end: ${missed.map(e=>esc(e.title)).join('; ')}</p>`:''}</div>
   <div class="card"><b style="font-size:16px">${LV?'What you wrote':'What they wrote'}</b>
    ${written.length?written.map(x=>x.doc?`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>Document ${esc(x.doc.template_id)} · ${esc(x.doc.record_state)}${x.doc.record_revision>1?` · revision ${x.doc.record_revision}`:''}</b></div>${Object.entries(x.doc.payload||{}).slice(0,12).map(([k,val])=>`<div class="dbf"><span>${esc(k.replace(/_/g,' '))}</span>${esc(Array.isArray(val)?val.join(', '):String(val))}</div>`).join('')}${(x.doc.amendments||[]).map(a=>`<div class="dbf"><span>amended</span>${esc(a.reason||'')}</div>`).join('')}</div>`
      :`<div class="qi"><div class="qih"><span class="pill">${exTime(x.at)}</span><b>${esc(M[x.m].nav||M[x.m].title)}${x.changed?' (changed)':''}</b><span>${esc(x.r.updatedBy||x.r.createdBy||'')}</span></div>${exRecHTML(x.m,x.r)}</div>`).join(''):'<p class="meta">Nothing was written during this attempt.</p>'}</div>
   </div>
   ${LV?'':`<div class="card dbrub" id="dbRub"><b style="font-size:16px">Rubric and feedback</b><p class="meta" style="margin:2px 0 10px">Assess the reasoning and the record, not how many fields were filled. Two learners who chose a different order of work can both meet the standard if each gave a sound reason.</p>
   ${look?`<div class="infob" style="margin:0 0 12px"><b>What to look for in this exercise</b><br>${esc(look)}<br><span class="meta">Different defensible orders can earn the same score. Do not give extra credit for filling in more forms, and do not score an invented deadline, an unverified approval or an action outside the learner's role as a success.</span></div>`:''}
   ${rub.full?`<p class="meta" style="margin:0 0 10px">${rub.full.map((x,i)=>`<b>${i}</b> ${esc(x)}`).join(' · ')}</p>`:''}
   ${rub.rows.map(([k,l,d])=>`<div class="fld" style="margin-bottom:12px"><label for="rb_${k}"><b>${esc(l)}</b></label><span class="hint" style="display:block;margin-bottom:4px">${esc(d)}</span>
     <div style="display:grid;gap:6px"><select id="rb_${k}" data-rb="${k}"><option value="">Not assessed</option>${rub.levels.map((n,i)=>`<option value="${i}" ${String(fb.scores[k])===String(i)?'selected':''}>${rub.full?i+' · ':''}${esc(n)}</option>`).join('')}</select><input data-rc="${k}" aria-label="Comment on ${esc(l)}" placeholder="What you saw that supports this" value="${esc(fb.comments[k]||'')}"></div>${anch&&anch[k]?`<details style="margin-top:4px"><summary class="meta" style="cursor:pointer">Scoring examples for this exercise</summary><div class="meta" style="margin:4px 0 0">${anch[k].map((x,i)=>`<b>${i+1}</b> ${esc(x)}`).join('<br>')}</div></details>`:''}</div>`).join('')}
   ${rub.full?`<p id="rbTotal" style="margin:0 0 12px"><b>Score: ${total} of ${rub.rows.length*3}</b>${marked<rub.rows.length?` <span class="meta" style="margin:0">(${marked} of ${rub.rows.length} criteria marked)</span>`:''}</p>`:''}
   <div class="fld"><label for="rbOverall">Feedback to the learner</label><textarea id="rbOverall" rows="4" placeholder="Name one decision worth repeating and one concrete improvement.">${esc(fb.overall||'')}</textarea></div>
   <div class="fld" style="max-width:320px"><label for="rbBy">Debriefed by</label><input id="rbBy" value="${esc(fb.by||'')}"></div>
   <div class="qia" style="margin-top:10px" id="dbBtns"><button class="btn acc" type="button" id="dbSave">Save file with feedback</button><button class="btn" type="button" id="dbPrint">Print</button></div></div>`}
  </div></div>`;
  if(LV){$('#dbRub').innerHTML=exMarkShown(fb,rub);{const g=$('#dbRub'),first=v.querySelector('.card');if(first&&first!==g)first.parentNode.insertBefore(g,first)}$('#dbBack').onclick=()=>{DEBRIEF=null;render()};return}
  if(C){$('#rbBy').closest('.fld').remove();const more=exNextToMark().length;$('#dbBtns').innerHTML=`${more?`<button class="btn pri" type="button" id="dbNext">Return, then mark the next (${more} left)</button>`:''}<button class="btn ${more?'':'pri'}" type="button" id="dbReturn">Return to the learner</button><button class="btn" type="button" id="dbMark">Save, do not return yet</button><button class="btn" type="button" id="dbPrint">Print</button><p class="meta" style="margin:6px 0 0;flex-basis:100%">${C.run.mark&&C.run.mark.returned?'Already returned: the learner can see this mark. Saving again updates what they see.':'Saving keeps the mark private. The learner sees it only after you return it.'}</p>`}
  const keep=()=>{v.querySelectorAll('[data-rb]').forEach(s=>{if(s.value==='')delete fb.scores[s.dataset.rb];else fb.scores[s.dataset.rb]=+s.value});v.querySelectorAll('[data-rc]').forEach(i=>fb.comments[i.dataset.rc]=i.value);fb.overall=$('#rbOverall').value;if($('#rbBy'))fb.by=$('#rbBy').value;fb.at=new Date().toISOString();
    const tt=$('#rbTotal');if(tt){const n=rub.rows.filter(([k])=>fb.scores[k]!=null).length;tt.innerHTML=`<b>Score: ${rub.rows.reduce((a,[k])=>a+(+fb.scores[k]||0),0)} of ${rub.rows.length*3}</b>${n<rub.rows.length?` <span class="meta" style="margin:0">(${n} of ${rub.rows.length} criteria marked)</span>`:''}`}
    if(DEBRIEF.idx>=0){const all=exAttempts();if(all[DEBRIEF.idx]){all[DEBRIEF.idx].feedback=fb;exSet(exAttKey(),all)}}};
  v.querySelectorAll('[data-rb],[data-rc],#rbOverall,#rbBy').forEach(el=>el.onchange=keep);
  $('#dbBack').onclick=()=>{keep();DEBRIEF=null;render()};$('#dbPrint').onclick=()=>{keep();window.print()};
  if(C){$('#dbMark').onclick=()=>{keep();exClassMark(false)};$('#dbReturn').onclick=()=>{keep();exClassMark(true)};const dn=$('#dbNext');if(dn)dn.onclick=()=>{keep();exClassMark(true,true)};return}
  $('#dbSave').onclick=()=>{keep();download(exFile(sub).replace('.json','-feedback.json'),JSON.stringify(sub,null,1));toast('Saved. Send this file back to the learner; they open it on the Exercises page.')}}
