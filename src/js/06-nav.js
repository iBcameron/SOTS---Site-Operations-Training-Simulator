/* =========================================================
   NAV & HEADER
   ========================================================= */
/* Sidebar: the shift's routine first, in the order it happens, then participant work, safety, programs, housing,
   facilities, scheduling, site admin and reference. Pages a role or site type can't use are hidden. */
const NAV=[['Today',[['dash','Today'],['queue','Follow-up Queue'],['find','Search'],['exercise','Exercises'],['mysites','My Sites']]],
 ['Shift',[['tasks','Shift Tasks'],['notes'],['patrols'],['inout'],['handoff']]],
 ['Documents',[['docs','Documents']]],
 ['Participants',[['wellness'],['requests'],['engagement'],['guestunit'],['foodbank'],['intakes'],['escalations'],['pathway','Escalation Pathway']]],
 ['Safety & Security',[['incidents'],['visitors'],['trespass'],['firstaid'],['safetyaudit']]],
 ['Program',[['session'],['eventprop'],['tplan'],['moveon']]],
 ['Residents',[['board','Community Dashboard'],['notices'],['inspections'],['plans'],['rent'],['pets'],['parking'],['entries']]],
 ['Facilities',[['workorders'],['requisitions'],['inventory','Inventory & Par Levels']]],
 ['Schedule',[['schedule','Schedule'],['schedreq'],['schedpref']]],
 ['This site',[['site','Participants & Units'],['staff','Staff Roster'],['info','Site Info & Contacts'],['people','Students & Access'],['devices','Devices']]],
 ['Reference',[['sop','SOP Quick Reference'],['archive','Archive'],['setup','Sites & Export']]]];
let cur=(location.hash||'').slice(1)||'dash';const chipState={},searchState={};
function badgeFor(id){
  if(id==='queue')return followQueue().filter(q=>q.urgent||q.overdue).length;
  if(id==='exercise')return MODE==='api'&&typeof exBadge==='function'?exBadge():0;
  if(id==='notes')return siteRecs('notes').filter(r=>r.followUp==='Yes'&&r.followUpStatus!=='Resolved').length;
  if(id==='incidents')return CAN_REVIEW?siteRecs('incidents').filter(r=>r.review==='Submitted').length:0;
  if(id==='schedule')return CAN_PUBLISH?(SCHED[curSite()]||[]).filter(w=>w.submitted).length:0;
  if(id==='workorders')return siteRecs('workorders').filter(r=>r.stage!=='Completed'&&/^1|^2/.test(r.severity)).length;
  if(id==='visitors')return siteRecs('visitors').filter(r=>!r.timeOut).length;
  if(id==='intakes')return siteRecs('intakes').filter(r=>r.status==='New Inquiry').length;
  if(id==='handoff')return siteRecs('handoff').filter(r=>r.status!=='Acknowledged').length;
  return 0}
const PAGE_MIN={people:'Manager',devices:'Supervisor',staff:'Supervisor',schedpref:'Supervisor',archive:'Supervisor',setup:'Manager',pathway:'Supervisor'};
const PAGE_KIND={board:['housing'],pathway:['shelter'],tasks:['shelter']};
(()=>{const keep=new Set(['date','time','unit','staff','staff2','result','exemptReason','notes']);
  for(const f of M.wellness.fields){if(keep.has(f.k))continue;const s=f.show,q=f.req;f.show=r=>r.result!=='Exempt'&&(!s||s(r));
    if(q)f.req=typeof q==='function'?(r=>r.result!=='Exempt'&&q(r)):(r=>r.result!=='Exempt')}})();
const kindOk=id=>{const w=(M[id]&&M[id].kinds)||PAGE_KIND[id];const pg=M[id]&&M[id].programs;return (!w||w.includes(siteKind()))&&(!pg||pg.includes(siteProgram()))&&!hiddenPages().includes(id)};
const pageOk=id=>!(id==='people'&&MODE!=='api')&&!(id==='exercise'&&MODE!=='local'&&MODE!=='api')&&!(id==='devices'&&CLASSROOM)&&!(id==='mysites'&&!SHARED)&&kindOk(id)&&(!PAGE_MIN[id]||(RANK[ROLE]??0)>=RANK[PAGE_MIN[id]]);
function renderNav(){let h=`<div class="logo"><img src="${LOGO}" alt="HATS, the Human-Services Applied Training Simulator, and ALPS, Applied Learning for Person-Centered Support" width="400" height="120"><small><b>HATS</b> Human-Services Applied Training Simulator</small><small style="margin-top:3px"><b>ALPS</b> Applied Learning for Person-Centered Support</small><span class="tag">Practise human services shifts with fictional scenarios.</span></div><div class="ngrp" style="margin-top:6px">Shift Desk</div>`;
  for(const [g,items0] of NAV){const items=items0.filter(([id])=>pageOk(id));if(!items.length)continue;if(g!=='Today')h+=`<div class="ngrp">${g==='Participants'&&isHousing()?'Community':g}</div>`;for(const [id,lab] of items){const b=badgeFor(id);
    h+=`<button class="nitem ${cur===id?'on':''}" type="button" data-go="${id}"><span>${esc((id==='site'&&isHousing()?'Residents & Homes':lab)||M[id].nav)}</span>${b?`<span class="cnt">${b}</span>`:''}</button>`}}
  const portal=CFG&&CFG.portalUrl;
  if(portal&&/^https:\/\//.test(portal))h+=`<div class="ngrp">The organization</div><a class="nitem" href="${esc(portal)}" target="_blank" rel="noopener" style="text-decoration:none"><span>Staff Portal ↗</span></a>`;
  h+=`<button class="nitem" type="button" id="aboutBtn" style="margin-top:14px"><span>About HATS on ALPS</span></button><div class="copyr" style="margin-top:6px" data-typed>© 2026 Cameron Human Services Technologies. All rights reserved. Fictional data only.</div>`;
  $('#side').innerHTML=h}
/* After choosing a page from the menu, focus moves to its heading so keyboard and screen-reader users land on the new page. */
function focusPage(){const h=$('#view h1')||$('#view');if(!h)return;h.tabIndex=-1;h.focus({preventScroll:true})}
$('#side').addEventListener('click',e=>{if(e.target.closest('#aboutBtn'))return aboutBox();const b=e.target.closest('[data-go]');if(b){go(b.dataset.go);focusPage()}});
/* About: the two names, what the simulator is for, and the name it had before. */
function aboutBox(){return ask({title:'About HATS on ALPS',ok:'Close',cancel:'',body:`<b>HATS on ALPS</b> is the short name. The full name, used for anything official, is <b>Human-Services Applied Training Simulator (HATS) on Applied Learning for Person-Centered Support (ALPS)</b>.</p><p>Practise human services shifts with fictional scenarios. Build skills in listening, respecting people’s choices, making decisions with them, and documenting what matters.</p><p>Shift Desk is the workspace inside HATS. Everything here is for practice with fictional people. It is not workplace policy, clinical guidance or legal instruction.</p><p>HATS on ALPS was previously called SOTS (Site Operations Training Simulator). Work, backups and attempts saved under that name still open here.</p><p class="meta">© 2026 Cameron Human Services Technologies. All rights reserved.`})}
$('#skipLink').onclick=e=>{e.preventDefault();focusPage()};
/* Keeps Tab inside an open dialog or form drawer. */
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const all=document.querySelectorAll('.dlg'),box=all.length?all[all.length-1]:$('.drawer');if(!box)return;
  const f=[...box.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.offsetParent!==null);if(!f.length)return;
  const first=f[0],last=f[f.length-1];if(!box.contains(document.activeElement)){e.preventDefault();first.focus()}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
$('#menuBtn').onclick=()=>$('#side').classList.toggle('open');
/* Escape closes the phone menu and puts focus back on the More button. */
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!$('#side').classList.contains('open')||document.querySelector('.dlg,#scrim'))return;$('#side').classList.remove('open');const m=document.querySelector('[data-pb=more]');if(m){m.setAttribute('aria-expanded','false');m.focus()}});
function go(id){closeForm();cur=id;try{location.hash=id}catch(e){}$('#side').classList.remove('open');render();window.scrollTo(0,0)}
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1)||'dash';if(h!==cur){closeForm();cur=h;render()}});
function renderHeader(){
  const vis=visibleSites();const list=vis.includes(curSite())?vis:[curSite(),...vis];
  $('#siteSel').innerHTML=list.filter(k=>S().sites[k]).map(k=>{const s=S().sites[k];return `<option value="${esc(k)}" ${k===curSite()?'selected':''}>${esc(s.name)}${s.status==='Archived'?' (closed)':''}</option>`}).join('');
  $('#siteSel').disabled=list.length<=1;$('#siteSel').title=ALLOWED_RAW&&list.length<=1?'This account is set to this site':'';
  const st=shiftNames();const [p1,p2]=pair2();
  const lab=n=>{const x=visitorOf(n);return x&&!staffNames().includes(n)?`${n} (${x.from||'visiting'})`:n};
  const opts=(sel,list)=>list.map(n=>`<option value="${esc(n)}" ${n===sel?'selected':''}>${esc(lab(n))}</option>`).join('')+(sel&&!list.includes(sel)?`<option selected>${esc(sel)}</option>`:'');
  const add=CAN_WRITE?'<option value="__visit">+ Someone from another site…</option>':'';
  $('#on1').innerHTML=`<option value="">${st.length?'— staff 1 —':'— add staff —'}</option>`+opts(p1,st)+add;
  $('#on2').innerHTML=`<option value="">— staff 2 —</option>`+opts(p2,st)+add;
  $('#on1').disabled=$('#on2').disabled=!CAN_WRITE;
  const who=pair().length?pair():st;$('#meSel').innerHTML=`<option value="">— who is logging? —</option>`+opts(me(),who);
  $('#shiftPill').textContent=shiftFor();const rp=$('#rolePill');if(rp){rp.hidden=!ROLE||SANDBOX;rp.textContent=roleName(ROLE)}
  /* Site context: the setting under the site name, who is on, and whether this is practice or a connected class, in words. */
  {const set=SETTINGS[siteSetting()];$('#ctxLine').textContent=set?set.l:'';
   const mp=$('#modePill');mp.textContent=typeof SANDBOX!=='undefined'&&SANDBOX?'Exercise · Fictional':!SHARED?'Practice · Fictional scenarios':CLASSROOM?'Connected class':'Connected';
   const cb=$('#crewBtn');cb.textContent=(pair().length?'On shift: '+pair().join(' & '):'Choose who is on shift')+(me()?' · logging as '+me():'')+' ▾'}
  updateSync()}
$('#crewBtn').onclick=()=>{const h=$('header.top'),o=h.classList.toggle('crewopen');$('#crewBtn').setAttribute('aria-expanded',o?'true':'false');if(o)$('#on1').focus()};
$('#siteSel').onchange=e=>{PREF.site=e.target.value;SHOW_CLOSED=false;savePref();subscribeSite();render()};
async function addVisitor(i){
  const others=Object.keys(S().sites).filter(k=>k!==curSite());
  const known=[...new Set(others.flatMap(k=>staffOf(k).filter(s=>s.status==='Active'&&s.name&&!isCleaner(s)).map(s=>s.name)))].filter(n=>!staffNames().includes(n)).sort();
  const froms=[...others.map(k=>S().sites[k].name),'Casual','Other'];
  const a=await ask({title:'Someone from another site',body:`For a casual or someone pulled in for this shift. They can be picked as on shift and sign entries until the shift ends, without being added to ${esc(site().name)}'s roster or schedule.`,ok:'Add to this shift',
    fields:[{l:'Their name',v:'',req:1,list:known},{l:'Usual site',o:froms,v:froms[0]}]});
  if(!a){renderHeader();return}
  const name=String(a[0]).trim().replace(/\s+/g,' ').slice(0,60);
  if(!name){renderHeader();return}
  if(!staffNames().includes(name)){const v=visitors().filter(x=>x.name!==name);v.push({name,from:a[1],by:me()||'',at:new Date().toISOString()});CHECKS=Object.assign({},CHECKS,{['visit_'+shiftIdx()]:v,date:today(),site:curSite()})}
  await setPair(i,name)}
async function setPair(i,v){if(v==='__visit')return addVisitor(i);const p=pair2();p[i]=v;if(p[0]&&p[0]===p[1]){toast('Pick two different people for the shift.','err');renderHeader();return}
  CHECKS=Object.assign({},CHECKS,{['staff_'+shiftIdx()]:p,date:today(),site:curSite()});
  if(v&&!me()){PREF.meBy=PREF.meBy||{};PREF.meBy[curSite()]=v;savePref()}
  try{await putChecks();toast(`On shift: ${pair().join(' & ')||'nobody'}`)}catch(e){writeErr(e)}}
$('#on1').onchange=e=>setPair(0,e.target.value);$('#on2').onchange=e=>setPair(1,e.target.value);
$('#meSel').onchange=e=>{PREF.meBy=PREF.meBy||{};PREF.meBy[curSite()]=e.target.value;savePref();toast(e.target.value?`Signed in as ${e.target.value}`:'Signed out')};
function renderBanner(){let h='';
  const moved=window.APP_CONFIG&&APP_CONFIG.movedTo;
  if(moved&&/^https:\/\//.test(moved)&&!location.href.startsWith(moved)){$('#banner').innerHTML=`<div class="banner"><b>HATS has a new address.</b> ${PENDING?`First let the ${PENDING} entr${PENDING===1?'y':'ies'} waiting on this device sync (stay online with this copy open). Then o`:'O'}pen <a href="${esc(moved)}">${esc(moved)}</a>, sign in, and install the app from there. After that, this copy can be removed.</div>`;return}
  if(SANDBOX)h=`<div class="banner"><b>You are in an exercise.</b> This practice site is kept on this device, and nothing you write here reaches your class sites. Use fictional people only.${cur==='exercise'?'':' <button class="btn sm" type="button" id="exBackBtn">Back to my exercise steps</button>'}</div>`;
  else if(!SHARED)h=`<div class="banner">Practice copy: everything stays in <b>this browser on this computer</b>. Use fictional people only. Back up or hand in under Reference → Sites &amp; Export.${localHasWork()?'':' <button class="btn sm" type="button" id="demoLoad">Load the demo scenario</button>'}</div>`;
  else if(MODE==='api'&&SIGNIN_NEEDED)h=`<div class="banner">Your Google sign-in has expired. Entries are being kept on this device${PENDING?` (${PENDING} waiting)`:''} and will sync after you sign in again. <span id="gisBanner" style="display:inline-block;vertical-align:middle"></span></div>`;
  else if(MODE==='api'&&GAS_OFFLINE)h=`<div class="banner">No connection right now. You can keep working: entries are saved on this device${PENDING?` (${PENDING} waiting)`:''} and sync automatically when the connection is back. Archive searches need a connection.</div>`;
  else if(MODE==='gas'&&GAS_OFFLINE)h=`<div class="banner">Can't reach the shared log right now. New entries won't save until the connection is back. Note anything urgent on paper and enter it later.</div>`;
  else if(MODE==='api'&&SERVER_API_SEEN!==null&&SERVER_API_SEEN<SERVER_API_NEEDED)h=`<div class="banner"><b>The HATS server needs updating.</b> ${CAN_ADMIN?'The app was updated, but the server code was not. Some features will not work until an administrator pastes the latest <b>server/Code.gs</b> into Apps Script and chooses Deploy → Manage deployments → Edit → New version (see docs/SETUP.md).':'Some features may not work until a manager updates it. Your entries are still saved.'}</div>`;
  else if(SHARED_REVOKED)h=`<div class="banner">Your access to this page changed. Reload the page to continue.</div>`;
  else if(!CAN_WRITE)h=`<div class="banner">You have <b>view-only</b> access, so you can read the logs but not add entries. ${SERVER()?'Ask a manager to change your role on the Access tab of the data sheet.':'Ask the page owner to share it with you as a <b>Contributor</b>.'}</div>`;
  else if(CFG_READY&&!CFG)h=`<div class="banner">HATS hasn't been set up yet. ${CAN_ORG?`<button class="btn sm" type="button" id="initCfg">Set up the first site</button>`:'Ask a manager to finish setup.'}</div>`;
  else if(CFG&&ALLOWED_RAW&&!allowedSites().length)h=`<div class="banner">This account is set to a site that doesn't exist (${esc(ALLOWED_RAW.join(', '))}). Ask a manager to check the Sites column on the Access tab.</div>`;
  else if(site().status==='Archived')h=`<div class="banner">${esc(site().name)} is <b>closed</b>${site().closed?` (since ${esc(fmtDate(site().closed))})`:''}. Its records are kept for reference. ${CAN_ORG?'Reopen it under Sites &amp; Export.':''}</div>`;
  $('#banner').innerHTML=h;{const eb=$('#exBackBtn');if(eb)eb.onclick=()=>go('exercise')}const dl=$('#demoLoad');if(dl)dl.onclick=loadDemo;const gb=$('#gisBanner');if(gb)renderSignInButton(gb);const b=$('#initCfg');if(b)b.onclick=async()=>{const a=await ask({title:'Set up the first site',ok:'Create site',fields:[{l:'Site name',req:1,v:''},{l:'Number of units',t:'number',v:0}]});if(!a)return;
    CFG=DEFAULT_CFG();CFG.sites={c1:mkSite(a[0].trim(),Math.max(0,Math.min(200,+a[1]||0)))};try{await putCfg();toast('Site created. Follow the setup checklist on the dashboard.');go('dash')}catch(e){CFG=null;writeErr(e)}}}

let API_STARTED=false;
function render(){if(DEVICE_BLOCK)return showDeviceBlock();if(MODE==='api'&&!API_STARTED)return; /* keep the sign-in screen until the app has started */
  if(cur==='roomchecks')cur='wellness';
  if(!pageOk(cur)){cur='dash';try{location.hash='dash'}catch(e){}}
  renderHeader();renderNav();renderBanner();phoneBar();const v=$('#view');
  {const ep=document.getElementById('exPill');if(ep)ep.hidden=cur==='exercise'&&!DEBRIEF}
  {const it=NAV.flatMap(g=>g[1]).find(x=>x[0]===cur);const lab=it&&(it[1]||(M[cur]&&M[cur].nav));document.title=(lab?lab+' · ':'')+'HATS on ALPS'}
  if(cur==='dash')return renderDash(v);if(cur==='inventory')return renderInventory(v);if(cur==='site')return renderParticipants(v);if(cur==='staff')return renderStaff(v);
  if(cur==='info')return renderInfo(v);if(cur==='schedule')return renderSchedule(v);if(cur==='archive')return renderArchive(v);
  if(cur==='sop')return renderSOP(v);if(cur==='board')return renderBoard(v);if(cur==='pathway')return renderPathway(v);if(cur==='tasks')return renderTasks(v);if(cur==='queue')return renderQueue(v);if(cur==='find')return renderFind(v);if(cur==='exercise')return renderExercise(v);if(cur==='setup')return renderSetup(v);if(cur==='devices')return renderDevices(v);if(cur==='docs')return renderDocs(v);if(cur==='people')return renderPeople(v);if(cur==='mysites')return renderMySites(v);if(M[cur])return renderList(v,cur);cur='dash';renderDash(v)}

