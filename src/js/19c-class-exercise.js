/* =====================================================================
   CLASS EXERCISES (the class copy at /live/).
   An instructor assigns an exercise to one of their sites (a class). Each learner works through it in a sandbox:
   the app reloads as a practice site held in this browser, with its own storage keys, so nothing written in an
   exercise is added to the class's site records. While the learner works, the device sends a small progress line,
   and for an instructor-paced class it learns which events have been released. Ending the shift hands the
   submission in to the server. The instructor follows the class live, opens each submission in the debrief view,
   marks it with the rubric, and chooses when the learner sees the mark.
   A learner sees only their own attempts. The instructor guide is offered only to instructors.
   ===================================================================== */
const EXC={data:null,err:'',loading:false,at:0,view:null,timer:null,pulseSig:'',pulseAt:0,pulseErr:false};
const EX_PACE={timed:'On a timer',untimed:'No time limit',led:'Released by the instructor'};
const exServerOld=()=>SERVER_API_SEEN!==null&&SERVER_API_SEEN<5;
const exWhen=x=>{const d=new Date(x);return isNaN(d)?'':d.toLocaleString([],{dateStyle:'medium',timeStyle:'short'})};
const exN=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const exTotal=m=>Object.values((m&&m.scores)||{}).reduce((a,n)=>a+(+n||0),0);
function exClassSites(){return Object.entries((EXC.data&&EXC.data.sites)||{})}
/* Sites where this account is the instructor: [[siteId, name]] */
function exClassInst(){return exClassSites().filter(([,s])=>s.inst).map(([k,s])=>[k,s.name])}
async function exClassLoad(force){if(MODE!=='api'||!API||EXC.loading||exServerOld())return;if(!force&&EXC.at&&Date.now()-EXC.at<15000)return;EXC.loading=true;
  try{EXC.data=await API.run('exList','');EXC.err=''}catch(e){EXC.err=e.code==='unavailable'?'No connection.':e.code==='unauthenticated'?'Sign in again to see class work.':(e.message||'The server could not be reached.')}
  EXC.loading=false;EXC.at=Date.now();if(cur==='exercise'&&!DEBRIEF&&!EX_VIEW&&!document.querySelector('.dlg')&&!document.querySelector('#scrim'))render()}

/* ---------------- The top of the Exercises page in the class copy ---------------- */
function exRunLine(r,a,k){const m=r.mark,n=(exRubric({id:r.ex}).rows||[]).length*3;
  return `<div class="qi" data-typed><div class="qih"><b>Attempt ${r.attempt||1}</b><span>${esc(r.id)} · started ${esc(exWhen(r.startedAt))}</span></div>
   <div class="qit">${r.sub?`Handed in ${esc(exWhen(r.sub.at))}.`:'Started, not handed in yet.'} ${m&&m.returned?`<b>Mark returned: ${exTotal(m)} of ${n}.</b>`:r.sub?'Not marked yet, or not returned yet.':''}</div>
   ${r.sub?`<div class="qia" style="margin-top:6px"><button class="btn sm" type="button" data-exmine="${esc(k)}|${esc(r.id)}">${m&&m.returned?'See my mark and feedback':'Read what I handed in'}</button></div>`:''}</div>`}
function exClassTop(){
  if(exServerOld())return `<div class="infob warn" style="margin:0 0 14px"><b>Class exercises are not switched on yet.</b> The SOTS server needs its latest update first. You can still practise below; a practice attempt stays on this device.</div>`;
  exClassLoad();
  if(!EXC.data)return `<div class="card" style="margin-bottom:14px" role="status">${EXC.err?`<b>Class work could not be loaded.</b> ${esc(EXC.err)} <button class="btn sm" type="button" id="exReload">Try again</button>`:'Loading class work…'}</div>`;
  const sites=exClassSites(),inst=sites.filter(([,s])=>s.inst),stu=sites.filter(([,s])=>!s.inst);let h='';
  if(inst.length)h+=inst.map(([k,s])=>`<div class="card" style="margin-bottom:14px" data-typed><b style="font-size:16px">Class: ${esc(s.name)}</b><p class="meta" style="margin:2px 0 8px">Exercises you have assigned to the students on this site. To assign another, choose <b>Assign to a class</b> on any exercise below.</p>
    ${s.assigns.length?s.assigns.slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))).map(a=>{const rs=s.runs.filter(r=>r.assign===a.id),hi=rs.filter(r=>r.sub),mk=hi.filter(r=>r.mark),rt=mk.filter(r=>r.mark.returned);
      return `<div class="qi"><div class="qih"><b>${esc(a.title||a.ex)}</b><span><span class="pill ${a.open?'p-ok':''}">${a.open?'Open':'Closed'}</span> ${esc(EX_PACE[a.pace]||a.pace)}${a.due?` · due ${esc(a.due)}`:''}</span></div>
       <div class="qit">${rs.length} started · ${hi.length} handed in · ${mk.length} marked · ${rt.length} returned</div><div class="qia" style="margin-top:6px"><button class="btn sm pri" type="button" data-exclass="${esc(k)}|${esc(a.id)}">Open the class view</button></div></div>`}).join(''):'<p class="meta" style="margin:0">Nothing assigned yet.</p>'}</div>`).join('');
  if(stu.length||!inst.length){const rows=stu.flatMap(([k,s])=>s.assigns.map(a=>[k,s,a]));
    h+=`<div class="card" style="margin-bottom:14px" data-typed><b style="font-size:16px">Assigned to you</b><p class="meta" style="margin:2px 0 8px">Work your instructor has set. It opens in a practice site on this device; nothing you write there is added to your class sites. Ending the shift hands it in.</p>
    ${rows.length?rows.map(([k,s,a])=>{const mine=s.runs.filter(r=>r.assign===a.id).sort((x,y)=>String(x.startedAt).localeCompare(String(y.startedAt))),def=EXERCISES[a.ex];
      return `<div class="qi"><div class="qih"><b>${esc(a.title||a.ex)}</b><span>${esc(s.name)} · ${esc(EX_PACE[a.pace]||a.pace)}${def?` · ${def.minutes} minutes`:''}${a.due?` · due ${esc(a.due)}`:''}${a.open?'':' · closed'}</span></div>
       ${a.note?`<div class="qit">${esc(a.note)}</div>`:''}${mine.map(r=>exRunLine(r,a,k)).join('')}
       <div class="qia" style="margin-top:6px">${!def?'<span class="meta" style="margin:0">This exercise is not in this version of the app. Reload the page.</span>':a.open?`<button class="btn pri" type="button" data-exgo="${esc(k)}|${esc(a.id)}">${mine.length?'Start another attempt':'Start'}</button>`:''}</div></div>`}).join(''):'<p class="meta" style="margin:0">Nothing is assigned to you right now.</p>'}</div>`}
  return h+(EXC.err?`<p class="meta" role="status" style="margin:0 0 10px">Showing what was loaded earlier. ${esc(EXC.err)}</p>`:'')}
function exClassWire(v){const rl=$('#exReload');if(rl)rl.onclick=()=>exClassLoad(true);
  const find=(key)=>{const [k,id]=key.split('|');const s=(EXC.data.sites||{})[k];return s?{k,s,a:s.assigns.find(a=>a.id===id),r:s.runs.find(r=>r.id===id)}:null};
  v.querySelectorAll('[data-exassign]').forEach(b=>b.onclick=()=>exClassAssign(b.dataset.exassign));
  v.querySelectorAll('[data-exclass]').forEach(b=>b.onclick=()=>{const [site,assign]=b.dataset.exclass.split('|');EXC.view={site,assign};render();window.scrollTo(0,0);exClassWatch()});
  v.querySelectorAll('[data-exgo]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.exgo);if(!x||!x.a)return;
    exStart(x.a.ex,{site:x.k,siteName:x.s.name,assign:x.a.id,pace:x.a.pace,title:x.a.title,n:x.s.runs.filter(r=>r.assign===x.a.id).length+1})});
  v.querySelectorAll('[data-exmine]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.exmine);if(x&&x.r)exClassOpen(x.k,x.r,true)})}

/* ---------------- Starting an exercise: into the sandbox ---------------- */
async function exClassStart(id,cls){const def=EXERCISES[id];if(!def)return;const asg=!!cls.assign;
  const a=await ask({title:'Start: '+(cls.title||def.title),body:`This opens the exercise in a practice site on this device. Nothing you write there is added to your class sites. ${asg?`When you end the shift, your work is handed in to your instructor for <b>${esc(cls.siteName)}</b>.`:'This is a practice attempt: it stays on this device and is not sent to your instructor.'}`,ok:'Start the shift',
    fields:[{l:'Your name, or both names if you are working as a pair',req:1}].concat(asg?[]:[{l:'How events arrive',o:['On a timer','No time limit (I press Next event)'],v:'On a timer'}])});if(!a)return;
  if(API&&API.pending&&API.pending()){try{await API.poll()}catch(e){}}
  const n=asg?cls.n||1:exAttempts().filter(x=>x.run.ex===id).length+1;
  exSet(EX_RUN_KEY,{id:exNewId(),ex:id,attempt:n,learner:String(a[0]).trim().slice(0,120),mode:asg?cls.pace:/timer/.test(a[1])?'timed':'untimed',startedAt:new Date().toISOString(),released:{},seen:{},decisions:[],talks:[],endedAt:'',build:true,
    cls:{email:MY_UID||'',site:cls.site||'',siteName:cls.siteName||'',assign:cls.assign||'',title:cls.title||''}});
  location.hash='exercise';location.reload()}
/* Runs at boot when an exercise is open in the class copy. Returns true when the page is about to reload. */
function exSandboxBoot(){let sess=null;try{sess=JSON.parse(localStorage.getItem('sots-session')||'null')}catch(e){}
  MY_UID=(sess&&sess.email)||null;const def=exDef();
  /* Not this account's exercise (a shared computer), or nothing to run: set it aside and go back to the class. */
  if(!def||!EX_RUN.cls||!sess||(EX_RUN.cls.email&&EX_RUN.cls.email!==MY_UID)){if(def&&EX_RUN.cls&&!EX_RUN.build&&!EX_RUN.endedAt)exArchive(true);exSandboxClear();location.reload();return true}
  if(EX_RUN.build){LOCAL=def.build();PREF={meBy:{},site:''};savePref();persistLocal();delete EX_RUN.build;EX_RUN.startedAt=new Date().toISOString();EX_RUN.released={};EX_RUN.released[def.events[0].id]=EX_RUN.startedAt;exSaveRun();location.hash='exercise';location.reload();return true}
  API=makeApiDb();setTimeout(exClassTick,1500);clearInterval(EXC.timer);EXC.timer=setInterval(exClassTick,20000);
  if(EX_RUN.endedAt&&EX_RUN.cls.assign&&(!EX_RUN.send||EX_RUN.send.state!=='sent'))setTimeout(exClassSend,2500);
  return false}
function exSandboxClear(){exSet(EX_RUN_KEY,null);try{localStorage.removeItem('sots-class-sandbox-v1');localStorage.removeItem('sots-class-sandbox-pref-v1')}catch(e){}}
async function exLeave(){const sent=EX_RUN.send&&EX_RUN.send.state==='sent',asg=!!EX_RUN.cls.assign;
  if(!EX_RUN.endedAt){if(!await ask({title:'Leave without finishing?',body:`This closes the exercise site and takes you back to your class sites. ${asg?'Nothing is handed in.':''} The attempt is kept on this device, marked as not finished.`,ok:'Leave the exercise',danger:true}))return;exArchive(true)}
  else if(asg&&!sent&&!await ask({title:'Your work has not reached your instructor',body:'It is still on this device only. Choose <b>Send again</b> first, or save the submission file and give it to your instructor. If you leave now you can still save the file from the Exercises page on this device.',ok:'Leave anyway',danger:true}))return;
  exSandboxClear();location.hash='exercise';location.reload()}

/* ---------------- Progress and pacing while the learner works ---------------- */
function exProg(){const def=exDef();let wrote=0;try{wrote=exWritten({run:EX_RUN,data:LOCAL}).length}catch(e){}
  return {learner:EX_RUN.learner,attempt:EX_RUN.attempt,mode:EX_RUN.mode,rel:def.events.filter(ev=>EX_RUN.released[ev.id]).length,dec:EX_RUN.decisions.length,talk:(EX_RUN.talks||[]).length,wrote,startedAt:EX_RUN.startedAt,endedAt:EX_RUN.endedAt||''}}
async function exClassTick(){const def=exDef();if(!SANDBOX||!def||!EX_RUN.cls||!EX_RUN.cls.assign||!API)return;
  if(EX_RUN.endedAt){if(EX_RUN.send&&EX_RUN.send.state==='failed'&&EX_RUN.send.code==='unavailable'&&navigator.onLine!==false)exClassSend();return}
  const p=exProg(),sig=JSON.stringify(p),led=EX_RUN.mode==='led';
  if(!led&&sig===EXC.pulseSig&&Date.now()-EXC.pulseAt<120000)return;
  try{const s=await API.run('exPulse',EX_RUN.cls.site,EX_RUN.cls.assign,EX_RUN.id,sig);EXC.pulseSig=sig;EXC.pulseAt=Date.now();const was=EXC.pulseErr;EXC.pulseErr=false;
    if(led&&EX_RUN&&!EX_RUN.endedAt){const before=Object.keys(EX_RUN.released).length;def.events.slice(0,Math.max(1,+s.released||0)).forEach(exRelease);if(Object.keys(EX_RUN.released).length!==before||was){exTicker();if(cur==='exercise'&&!document.querySelector('.dlg'))render()}}}
  catch(e){if(!EXC.pulseErr){EXC.pulseErr=true;if(led&&cur==='exercise'&&!document.querySelector('.dlg'))render()}}}

/* ---------------- Handing in ---------------- */
/* What is sent: the run, the exercise outline, and the records and documents written. Not the whole practice site. */
function exSlim(sub){return {type:'sots-submission',v:1,exercise:sub.exercise,run:Object.assign({},sub.run,{send:undefined}),data:{rec:sub.data.rec||{},docs:sub.data.docs||{}}}}
async function exClassSend(){const c=EX_RUN&&EX_RUN.cls;if(!c||!c.assign||!EX_RUN.endedAt||(EX_RUN.send&&EX_RUN.send.state==='sending'&&EXC.sending))return;
  const sub=exAttempts().filter(a=>a.run.id===EX_RUN.id).pop();if(!sub)return;EXC.sending=true;EX_RUN.send={state:'sending'};exSaveRun();if(cur==='exercise'&&!DEBRIEF)render();
  try{const body=JSON.stringify(exSlim(sub));if(body.length>900000)throw {code:'invalid_argument',message:'This submission is too large to hand in. Save the file and give it to your instructor.'};
    const r=await API.run('exSubmit',c.site,c.assign,EX_RUN.id,JSON.stringify(exProg()),body);EX_RUN.send={state:'sent',at:r.at};toast('Handed in to your instructor')}
  catch(e){EX_RUN.send={state:'failed',code:e.code||'',why:e.code==='unavailable'?'No connection.':e.code==='unauthenticated'?'Your sign-in has expired.':(e.message||'The server could not be reached.')}}
  EXC.sending=false;exSaveRun();if(cur==='exercise'&&!DEBRIEF)render()}
function renderSandboxDone(v){const def=exDef(),c=EX_RUN.cls,s=EX_RUN.send||{},mine=exAttempts().filter(a=>a.run.id===EX_RUN.id).pop();
  const st=!c.assign?`<p style="margin:6px 0 0">This was a practice attempt. It is kept on this device and is not sent to your instructor.</p>`
   :s.state==='sent'?`<p style="margin:6px 0 0" role="status"><b>Handed in to your instructor for ${esc(c.siteName)}</b> at ${esc(exWhen(s.at))}. Your mark and feedback will appear on the Exercises page when your instructor returns them.</p>`
   :s.state==='failed'?`<div class="infob warn" style="margin:8px 0 0" role="alert"><b>Not handed in yet.</b> ${esc(s.why||'')} Your work is safe on this device. ${s.code==='unauthenticated'?'Sign in, then choose Send again.':'Choose Send again when you are connected.'}<div id="exGis" style="margin-top:8px"></div></div>`
   :`<p style="margin:6px 0 0" role="status">Handing in…</p>`;
  v.innerHTML=`<h1>${esc(def.title)}<span class="sopref">Attempt ${EX_RUN.attempt} · ${esc(EX_RUN.learner)}</span></h1><p class="sub">The shift has ended. Attempt ID <b>${esc(EX_RUN.id)}</b>.</p>
   <div class="card" data-typed style="${s.state==='sent'||!c.assign?'background:var(--okSoft)':''}"><b style="font-size:16px">${c.assign?'Your hand-in':'Practice attempt finished'}</b>${st}
    <div class="qia" style="margin-top:12px">${c.assign&&s.state==='failed'?'<button class="btn pri" type="button" id="exSendAgain">Send again</button>':''}${mine?'<button class="btn" type="button" id="exMyDeb">Read back what I did</button><button class="btn" type="button" id="exMyFile">Save submission file</button>':''}<button class="btn ${s.state==='sent'||!c.assign?'pri':''}" type="button" id="exBack">Back to my class sites</button></div></div>
   <p class="meta" style="margin-top:10px">The exercise site stays open until you go back, so you can still read what you wrote.</p>`;
  const sa=$('#exSendAgain');if(sa)sa.onclick=exClassSend;const g=$('#exGis');if(g&&s.code==='unauthenticated'){AFTER_SIGNIN=exClassSend;renderSignInButton(g)}
  const md=$('#exMyDeb');if(md)md.onclick=()=>{DEBRIEF={sub:mine,idx:-1,own:true};render();window.scrollTo(0,0)};
  const mf=$('#exMyFile');if(mf)mf.onclick=()=>download(exFile(mine),JSON.stringify(mine,null,1));
  $('#exBack').onclick=exLeave}
/* A learner's view of the mark: read-only, and only what the instructor returned. */
function exMarkShown(fb,rub){const has=fb&&(Object.keys(fb.scores||{}).length||fb.overall);
  if(!has)return `<b style="font-size:16px">Mark and feedback</b><p style="margin:6px 0 0">Your instructor has not returned a mark for this attempt yet. It will appear on the Exercises page.</p>`;
  return `<b style="font-size:16px">Mark and feedback</b>${rub.full?`<p style="margin:6px 0 10px"><b>Score: ${exTotal(fb)} of ${rub.rows.length*3}</b></p>`:''}
   ${rub.rows.map(([k,l])=>`<div class="dbf"><span>${esc(l)}</span>${fb.scores[k]==null?'Not assessed':`${rub.full?fb.scores[k]+' · ':''}${esc(rub.levels[fb.scores[k]]||'')}`}${fb.comments&&fb.comments[k]?`<br>${esc(fb.comments[k])}`:''}</div>`).join('')}
   ${fb.overall?`<b style="display:block;margin:12px 0 4px">Feedback</b><p style="margin:0;white-space:pre-wrap">${esc(fb.overall)}</p>`:''}${fb.by?`<p class="meta" style="margin:10px 0 0">Marked by ${esc(fb.by)}${fb.at?` on ${esc(exWhen(fb.at))}`:''}.</p>`:''}`}

/* ---------------- The instructor: assign, follow the class, mark ---------------- */
async function exClassAssign(id){const def=EXERCISES[id],sites=exClassInst();if(!def||!sites.length)return;const here=sites.find(([k])=>k===curSite())||sites[0];
  const paces=['On a timer','No time limit (learners press Next event)','I release each event for the whole class'];
  const a=await ask({title:'Assign: '+def.title,body:`Every student on the site you choose sees this under <b>Assigned to you</b>. Each works in a practice site on their own device, so nothing is added to the class site's records. ${def.minutes} minutes.`,ok:'Assign',
    fields:[{l:'Class (site)',o:sites.map(s=>s[1]),v:here[1],req:1},{l:'How events arrive',o:paces,v:paces[0],req:1},{l:'Due (optional), for example 15 December, 4 p.m.'},{l:'Note to learners (optional)',t:'textarea'}]});if(!a)return;
  const site=(sites.find(s=>s[1]===a[0])||here)[0],rid=new Uint8Array(8);crypto.getRandomValues(rid);
  try{await API.run('exAssign',site,'as_'+[...rid].map(b=>(b%36).toString(36)).join('')+Date.now().toString(36).slice(-4),JSON.stringify({ex:id,title:def.title,pace:['timed','untimed','led'][Math.max(0,paces.indexOf(a[1]))],due:String(a[2]||'').slice(0,40),note:String(a[3]||'').slice(0,600),open:true,released:1}));
    toast('Assigned');await exClassLoad(true);window.scrollTo(0,0)}catch(e){toast('Could not assign: '+(e.message||''),'err')}}
function exClassWatch(){clearInterval(EXC.timer);EXC.timer=setInterval(()=>{if(MODE==='api'&&cur==='exercise'&&EXC.view&&!DEBRIEF&&!document.hidden)exClassLoad(true);else if(!EXC.view)clearInterval(EXC.timer)},15000)}
async function exClassSave(a,change,done){try{const r=await API.run('exAssign',a.site,a.id,JSON.stringify(Object.assign({},a,change)));Object.assign(a,r);if(done)toast(done);render()}catch(e){toast('That did not save: '+(e.message||''),'err')}}
async function exClassOpen(site,run,own){try{const r=await API.run('exOpen',site,run.id);const sub=JSON.parse(r.body);if(!sub||sub.type!=='sots-submission'||!sub.run||!sub.data)throw {message:'The submission could not be read.'};
    const m=r.run.mark;sub.feedback=m?{scores:Object.assign({},m.scores),comments:Object.assign({},m.comments),overall:m.overall||'',by:m.by||'',at:m.at||''}:{scores:{},comments:{},overall:'',by:''};
    DEBRIEF=own?{sub,idx:-1,own:true}:{sub,idx:-1,cls:{site,id:run.id,run:r.run}};render();window.scrollTo(0,0)}
  catch(e){toast('Could not open it: '+(e.message||''),'err')}}
async function exClassMark(returned){const c=DEBRIEF&&DEBRIEF.cls;if(!c)return;const fb=DEBRIEF.sub.feedback;
  try{const d=await API.run('exMark',c.site,c.id,JSON.stringify({scores:fb.scores,comments:fb.comments,overall:fb.overall,returned}));c.run=d;
    const s=EXC.data&&EXC.data.sites[c.site],i=s?s.runs.findIndex(r=>r.id===d.id):-1;if(i>=0)s.runs[i]=d;
    toast(returned?'Mark saved and returned to the learner':'Mark saved. The learner cannot see it yet.');if(returned){DEBRIEF=null;window.scrollTo(0,0)}render()}
  catch(e){toast('The mark did not save: '+(e.message||''),'err')}}
function exClassCsv(a,runs,rub){const q=x=>'"'+String(x==null?'':x).replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"';
  const rows=[['Learner','Email','Attempt','Attempt ID','Started','Handed in',...rub.rows.map(r=>r[1]),'Total','Out of','Returned','Feedback']];
  runs.forEach(r=>{const m=r.mark;rows.push([r.learner,r.by,r.attempt||1,r.id,r.startedAt,r.sub?r.sub.at:'',...rub.rows.map(([k])=>m&&m.scores[k]!=null?m.scores[k]:''),m?exTotal(m):'',rub.rows.length*3,m&&m.returned?'Yes':'No',m?m.overall:''])});
  download(`SOTS-marks-${a.ex}-${new Date().toISOString().slice(0,10)}.csv`,'﻿'+rows.map(r=>r.map(q).join(',')).join('\r\n'))}
function renderClassView(v){const s=EXC.data&&EXC.data.sites[EXC.view.site],a=s&&s.assigns.find(x=>x.id===EXC.view.assign);
  if(!a){EXC.view=null;return renderExercise(v)}
  const def=EXERCISES[a.ex],rub=exRubric({id:a.ex}),ev=def?def.events:[],rel=Math.max(1,a.released||0),next=ev[rel];
  const runs=s.runs.filter(r=>r.assign===a.id).sort((x,y)=>String(x.learner||'').localeCompare(String(y.learner||''))||String(x.startedAt).localeCompare(String(y.startedAt)));
  const hi=runs.filter(r=>r.sub).length;
  v.innerHTML=`<div data-typed><div class="qia noprint"><button class="btn" type="button" id="cvBack">← Exercises</button><button class="btn" type="button" id="cvRefresh">Refresh</button>${def&&CAN_ADMIN?'<button class="btn" type="button" id="cvGuide">Instructor guide</button>':''}</div>
   <h1 style="margin-top:10px">${esc(a.title||a.ex)}<span class="sopref">${esc(s.name)}</span></h1>
   <p class="sub"><span class="pill ${a.open?'p-ok':''}">${a.open?'Open':'Closed'}</span> ${esc(EX_PACE[a.pace]||a.pace)}${def?` · ${def.minutes} minutes`:''}${a.due?` · due ${esc(a.due)}`:''} · ${runs.length} started · ${hi} handed in. This page refreshes by itself every 15 seconds.</p>
   ${a.note?`<p style="margin:0 0 12px"><b>Your note to learners:</b> ${esc(a.note)}</p>`:''}
   ${a.pace==='led'&&def?`<div class="card" style="margin-bottom:14px"><b style="font-size:16px">Release events to the class</b><p class="meta" style="margin:2px 0 8px">${rel} of ${ev.length} released. Learners get each one within about 20 seconds.</p>
     ${ev.map((e,i)=>`<div class="qi"><div class="qih"><span class="pill ${i<rel?'p-ok':''}">${i<rel?'Released':'Waiting'}</span><b>${esc(e.title)}</b></div><div class="qit">${esc(e.text)}</div></div>`).join('')}
     <div class="qia" style="margin-top:8px">${next&&a.open?`<button class="btn pri" type="button" id="cvNext">Release: ${esc(next.title)}</button>`:'<span class="meta" style="margin:0">'+(a.open?'Every event has been released.':'The assignment is closed.')+'</span>'}</div></div>`:''}
   <div class="card"><b style="font-size:16px">Learners</b>
    ${runs.length?`<div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">Learner</th><th scope="col">Started</th><th scope="col">Progress</th><th scope="col">Last update</th><th scope="col">Handed in</th><th scope="col">Mark</th><th scope="col"><span class="sr">Open</span></th></tr></thead><tbody>
     ${runs.map(r=>{const m=r.mark;return `<tr><th scope="row">${esc(r.learner||'(no name)')}<br><span class="meta" style="margin:0">${esc(r.by)} · attempt ${r.attempt||1}</span></th><td>${esc(exWhen(r.startedAt))}</td><td>${r.rel||0} of ${ev.length||'?'} events · ${exN(r.dec||0,'decision')} · ${exN(r.talk||0,'conversation')} · ${r.wrote===1?'1 entry':(r.wrote||0)+' entries'}</td><td>${esc(exWhen(r.at))}</td><td>${r.sub?esc(exWhen(r.sub.at)):'Not yet'}</td><td>${m?`${exTotal(m)} of ${rub.rows.length*3}<br><span class="meta" style="margin:0">${m.returned?'returned':'not returned'}</span>`:r.sub?'Not marked':''}</td><td>${r.sub?`<button class="btn sm ${m?'':'pri'}" type="button" data-cvopen="${esc(r.id)}">${m?'Open':'Mark'}<span class="sr"> ${esc(r.learner||r.by)}</span></button>`:''}</td></tr>`}).join('')}</tbody></table></div>`
     :'<p class="meta" style="margin:6px 0 0">No one has started yet. Students find this under Assigned to you on their Exercises page.</p>'}
    <div class="qia noprint" style="margin-top:12px"><button class="btn" type="button" id="cvCsv" ${runs.length?'':'disabled'}>Download marks (CSV)</button><button class="btn" type="button" id="cvToggle">${a.open?'Close the assignment':'Reopen the assignment'}</button></div>
    <p class="meta" style="margin:8px 0 0">Closing stops new attempts. Anyone already working can still hand in.</p></div></div>`;
  $('#cvBack').onclick=()=>{EXC.view=null;clearInterval(EXC.timer);render();window.scrollTo(0,0)};$('#cvRefresh').onclick=()=>exClassLoad(true);
  const g=$('#cvGuide');if(g)g.onclick=()=>{EX_VIEW={kind:'guide',id:a.ex};render();window.scrollTo(0,0)};
  const nx=$('#cvNext');if(nx)nx.onclick=()=>exClassSave(a,{released:rel+1},'Released to the class');
  $('#cvToggle').onclick=async()=>{if(a.open&&!await ask({title:'Close this assignment?',body:'Students can no longer start it. Anyone already working can still hand in, and you can reopen it later.',ok:'Close it'}))return;exClassSave(a,{open:!a.open},a.open?'Closed':'Reopened')};
  $('#cvCsv').onclick=()=>exClassCsv(a,runs,rub);
  v.querySelectorAll('[data-cvopen]').forEach(b=>b.onclick=()=>{const r=runs.find(x=>x.id===b.dataset.cvopen);if(r)exClassOpen(a.site,r,false)})}
