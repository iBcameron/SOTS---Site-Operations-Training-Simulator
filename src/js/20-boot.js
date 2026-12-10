/* =========================================================
   BOOT
   ========================================================= */
setInterval(()=>{$('#shiftPill').textContent=shiftFor();if(SHARED)subscribeSite();if(cur==='dash'&&!$('#scrim')&&!$('.dlg'))scheduleRender()},60000);
/* ---------- Standalone mode: Google Apps Script web app backed by a Google Sheet ----------
   Same document API the page uses on claude.ai (doc/collection, set/delete, onSnapshot),
   kept fresh by polling the server for rows changed since the last check. */
function makeGasDb(){
  const store=new Map(),listeners=new Set();let since=0,ready=false,timer=null,busy=false;
  const col=c=>{if(!store.has(c))store.set(c,new Map());return store.get(c)};
  const toErr=e=>{const m=String(e&&e.message||e||'');return /DENIED:/.test(m)?{code:'invalid_argument',message:m.replace(/^.*DENIED:\s*/,'')}:{code:'unavailable',message:m||'connection problem'}};
  const run=(fn,...a)=>new Promise((res,rej)=>google.script.run.withSuccessHandler(res).withFailureHandler(e=>rej(toErr(e)))[fn](...a));
  const md={fromCache:false,hasPendingWrites:false};
  function notify(touched){for(const l of listeners)if(!touched||touched.has(l.c))l.fire()}
  function apply(docs){const t=new Set();for(const x of docs){const m=col(x.c);if(x.del)m.delete(x.id);else m.set(x.id,x.d);t.add(x.c)}return t}
  async function poll(){if(busy)return;busy=true;
    try{const r=await run('changes',Math.max(0,since-5000));since=Math.max(since,+r.ts||0);const t=apply(r.docs||[]);
      if(GAS_OFFLINE){GAS_OFFLINE=false;scheduleRender()}
      if(!ready){ready=true;notify(null)}else if(t.size)notify(t)}
    catch(e){if(!GAS_OFFLINE){GAS_OFFLINE=true;scheduleRender()}}
    finally{busy=false;updateSync()}}
  function start(){poll();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)poll()},20000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});window.addEventListener('focus',poll)}
  function listen(c,fire){const l={c,fire};listeners.add(l);if(ready)setTimeout(fire,0);return ()=>listeners.delete(l)}
  function query(c,ord,lim){return{
    orderBy:(f,d)=>query(c,[f,d||'asc'],lim),limit:n=>query(c,ord,n),
    onSnapshot(next){return listen(c,()=>{let list=[...col(c).entries()].map(([id,d])=>({id,d}));
      if(ord){const [f,dir]=ord;list.sort((a,b)=>String(a.d[f]??'').localeCompare(String(b.d[f]??''))*(dir==='desc'?-1:1))}
      if(lim)list=list.slice(0,lim);
      const docs=list.map(x=>({id:x.id,exists:true,data:()=>x.d,metadata:md}));next({docs,size:docs.length,empty:!docs.length,metadata:md,docChanges:()=>[]})})}}}
  function docRef(c,id){return{id,path:c+'/'+id,
    async set(data){const prev=col(c).get(id);const body=clone(data);col(c).set(id,body);notify(new Set([c]));
      let flat={};try{flat=flatFor(c,body)}catch(e){}
      try{const r=await run('put',c,id,JSON.stringify(body),JSON.stringify(flat));since=Math.max(since,0)}
      catch(e){if(prev===undefined)col(c).delete(id);else col(c).set(id,prev);notify(new Set([c]));throw e}},
    async delete(){const prev=col(c).get(id);col(c).delete(id);notify(new Set([c]));
      try{await run('remove',c,id)}catch(e){if(prev!==undefined)col(c).set(id,prev);notify(new Set([c]));throw e}},
    onSnapshot(next){return listen(c,()=>{const d=col(c).get(id);next({id,exists:d!==undefined,data:()=>d,metadata:md})})}}}
  const db={doc(p){const s=p.split('/');return docRef(s.slice(0,-1).join('/'),s[s.length-1])},
    collection(c){const q=query(c,null,null);q.doc=id=>docRef(c,id||uid());q.path=c;return q}};
  return {db,start,run,poll}}

/* ---------- Installed app mode: works offline, syncs with the Apps Script server ----------
   Every change is saved on this device first (IndexedDB) and queued; the queue is sent in order
   whenever there is a connection and a valid Google sign-in. The server's changes are pulled
   every 20 seconds and when the app comes back to the foreground. */
const idb=(()=>{let dbp=null;
  const open=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('sots',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=(mode,fn)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('kv',mode);const req=fn(t.objectStore('kv'));t.oncomplete=()=>res(req&&req.result);t.onerror=()=>rej(t.error)}));
  return {get:k=>tx('readonly',s=>s.get(k)),set:(k,v)=>tx('readwrite',s=>s.put(v,k)),clear:()=>tx('readwrite',s=>s.clear())}})();

/* ---------- This device: a random ID sent with every request. Staff work only from devices approved for their site. ---------- */
const DEVICE_ID=(()=>{let d='';try{d=localStorage.getItem('sots-device')||''}catch(e){}
  if(!/^[A-Za-z0-9_-]{20,64}$/.test(d)){const b=new Uint8Array(18);crypto.getRandomValues(b);d=btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    try{localStorage.setItem('sots-device',d)}catch(e){} /* without storage (private browsing) the ID lasts until the app is closed */}
  return d})();
const DEVICE_LABEL=(()=>{const ua=navigator.userAgent||'';const os=/iPad/.test(ua)?'iPad':/iPhone/.test(ua)?'iPhone':/Android/.test(ua)?(/Mobile/.test(ua)?'Android phone':'Android tablet'):/Windows/.test(ua)?'Windows':/CrOS/.test(ua)?'Chromebook':/Mac OS/.test(ua)?'Mac':'Device';
  if(DESK)return os+' · HATS program';
  const br=/Edg\//.test(ua)?'Edge':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'';return os+(br?' · '+br:'')})();
const deviceCode=id=>{const s=String(id||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();return s.slice(0,4)+'-'+s.slice(4,8)};
let DEVICE_BLOCK=null,DEVS=null;
async function deviceBlocked(e){const first=!DEVICE_BLOCK;DEVICE_BLOCK={message:e.message,code:e.devCode||deviceCode(DEVICE_ID)};
  if(first){try{localStorage.removeItem('sots-session')}catch(x){}if(API)await API.clearAll()} /* nothing stays on a device that isn't allowed */
  showDeviceBlock()}
function showDeviceBlock(){const b=DEVICE_BLOCK;gate(true);$('#view').innerHTML=`<div class="card" style="max-width:560px;margin:40px auto;text-align:center">
  <img class="signlogo" src="${LOGO}" alt="Human-Services Applied Training Simulator. Applied Learning for Person-Centered Support." width="400" height="216">
  <h1 style="font-size:20px">This device needs to be approved</h1><p class="sub" style="margin:6px auto 12px">${esc(b.message)}</p>
  <p class="meta" style="margin:0">Device code</p><div style="font:700 30px/1.2 ui-monospace,Consolas,monospace;letter-spacing:3px;margin:4px 0 14px">${esc(b.code)}</div>
  <p class="sub" style="margin:0 auto 16px;text-align:left">A supervisor or manager of this site approves it in HATS under <b>This site → Devices</b>, after checking the code matches. Or they can sign in on this device with their own account and approve it there.</p>
  <div class="qa" style="justify-content:center"><button class="btn pri" type="button" id="devRetry">Check again</button><button class="btn" type="button" id="devSwitch">Use a different account</button></div></div>`;
  $('#devRetry').onclick=()=>location.reload();
  $('#devSwitch').onclick=async()=>{try{if(window.google&&google.accounts&&google.accounts.id)google.accounts.id.disableAutoSelect()}catch(e){}if(DESK&&TOKEN&&API)try{await API.run('endSession')}catch(e){}forgetToken();try{localStorage.removeItem('sots-session')}catch(e){}location.reload()}}
function makeApiDb(){
  const store=new Map(),listeners=new Set(),pendingKeys=new Set();let since=0,ready=false,busy=false,outbox=[],saveT=null,timer=null;
  const col=c=>{if(!store.has(c))store.set(c,new Map());return store.get(c)};
  const md={fromCache:false,hasPendingWrites:false};
  const toErr=m=>{m=String(m||'');if(/DEVICE:/.test(m)){const [why,code]=m.replace(/^.*DEVICE:\s*/,'').split('||');return {code:'device',message:why,devCode:code||''}}return /AUTH:/.test(m)?{code:'unauthenticated',message:m.replace(/^.*AUTH:\s*/,'')}:/DENIED:/.test(m)?{code:'invalid_argument',message:m.replace(/^.*DENIED:\s*/,'')}:{code:'server',message:m||'unknown problem'}};
  async function run(fn,...args){
    if(navigator.onLine===false)throw {code:'unavailable',message:'No internet connection'};
    const token=await getToken();if(!token){needSignIn();throw {code:'unauthenticated',message:'Sign in again'}}
    return call(token,fn,args)}
  /* The Windows program: a Google sign-in made in the browser is used once, to ask the server for the program's own session. */
  async function deskSession(idToken){if(navigator.onLine===false)throw {code:'unavailable',message:'No internet connection'};return call(idToken,'deskSession',[])}
  async function call(token,fn,args){
    let r;try{const res=await fetch(APP_CONFIG.apiUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn,args,token,device:DEVICE_ID,label:DEVICE_LABEL}),redirect:'follow'});r=await res.json()}
    catch(e){throw {code:'unavailable',message:'Can\'t reach the server'}}
    if(!r||!r.ok){const e=toErr(r&&r.error);if(e.code==='unauthenticated'){forgetToken();needSignIn()}if(e.code==='device')await deviceBlocked(e);throw e}
    return r.result}
  function notify(t){for(const l of listeners)if(!t||t.has(l.c))l.fire()}
  function persist(){clearTimeout(saveT);saveT=setTimeout(()=>{idb.set('store',[...store].map(([c,m])=>[c,[...m]])).catch(()=>{});idb.set('since',since).catch(()=>{});idb.set('outbox',outbox).catch(()=>{})},300)}
  function counts(){pendingKeys.clear();outbox.forEach(o=>pendingKeys.add(o.c+'|'+o.id));const before=PENDING;PENDING=outbox.length;if(before!==PENDING){updateSync();scheduleRender()}}
  function apply(docs){const t=new Set();for(const x of docs){if(pendingKeys.has(x.c+'|'+x.id))continue;const m=col(x.c);if(x.del)m.delete(x.id);else m.set(x.id,x.d);t.add(x.c)}return t}
  /* op.prev = the value before this device's unsynced changes, so a refused change can be undone here too. */
  function queue(op){const earlier=outbox.find(o=>o.c===op.c&&o.id===op.id);if(earlier)op.prev=earlier.prev;outbox=outbox.filter(o=>o!==earlier);outbox.push(op);counts();persist();setTimeout(poll,30)}
  function undo(o){const m=col(o.c);if(o.prev==null)m.delete(o.id);else m.set(o.id,o.prev);notify(new Set([o.c]))}
  async function flush(){
    while(outbox.length){const o=outbox[0];
      try{if(o.op==='put')await run('put',o.c,o.id,o.json,o.flat);else await run('remove',o.c,o.id)}
      catch(e){if(e.code==='invalid_argument'){toast('A change could not be saved: '+e.message,'err');outbox.shift();counts();undo(o);persist();continue}throw e}
      outbox.shift();counts();persist()}}
  async function poll(){if(busy||DEVICE_BLOCK)return;busy=true;const wasOff=GAS_OFFLINE;
    try{await flush();const r=await run('changes',Math.max(0,since-5000));since=Math.max(since,+r.ts||0);const t=apply(r.docs||[]);persist();
      GAS_OFFLINE=false;if(!ready){ready=true;notify(null)}else if(t.size)notify(t)}
    catch(e){if(e.code==='unavailable')GAS_OFFLINE=true}
    finally{busy=false;updateSync();if(wasOff!==GAS_OFFLINE)scheduleRender()}}
  async function load(){try{const [s,sn,ob]=await Promise.all([idb.get('store'),idb.get('since'),idb.get('outbox')]);
    if(s)for(const [c,arr] of s)store.set(c,new Map(arr));since=+sn||0;outbox=Array.isArray(ob)?ob:[];counts();if(s&&s.length){ready=true;notify(null)}}catch(e){}}
  function start(){poll();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)poll()},20000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});window.addEventListener('online',poll);window.addEventListener('focus',poll)}
  function listen(c,fire){const l={c,fire};listeners.add(l);if(ready)setTimeout(fire,0);return ()=>listeners.delete(l)}
  function query(c,ord,lim){return{orderBy:(f,d)=>query(c,[f,d||'asc'],lim),limit:n=>query(c,ord,n),
    onSnapshot(next){return listen(c,()=>{let list=[...col(c).entries()].map(([id,d])=>({id,d}));
      if(ord){const [f,dir]=ord;list.sort((a,b)=>String(a.d[f]??'').localeCompare(String(b.d[f]??''))*(dir==='desc'?-1:1))}
      if(lim)list=list.slice(0,lim);const docs=list.map(x=>({id:x.id,exists:true,data:()=>x.d,metadata:md}));next({docs,size:docs.length,empty:!docs.length,metadata:md,docChanges:()=>[]})})}}}
  function docRef(c,id){return{id,path:c+'/'+id,
    async set(data){const before=col(c).get(id);const body=clone(data);col(c).set(id,body);notify(new Set([c]));let flat={};try{flat=flatFor(c,body)}catch(e){}
      queue({op:'put',c,id,json:JSON.stringify(body),flat:JSON.stringify(flat),prev:before===undefined?null:clone(before)})},
    async delete(){const before=col(c).get(id);col(c).delete(id);notify(new Set([c]));queue({op:'remove',c,id,prev:before===undefined?null:clone(before)})},
    onSnapshot(next){return listen(c,()=>{const d=col(c).get(id);next({id,exists:d!==undefined,data:()=>d,metadata:md})})}}}
  const db={doc(p){const s=p.split('/');return docRef(s.slice(0,-1).join('/'),s[s.length-1])},collection(c){const q=query(c,null,null);q.doc=id=>docRef(c,id||uid());q.path=c;return q}};
  async function clearAll(){store.clear();outbox=[];since=0;counts();try{await idb.clear()}catch(e){}}
  return {db,start,run,poll,load,clearAll,deskSession,pending:()=>outbox.length}}

/* ---------- Google sign-in (Google Identity Services) ----------
   In a browser the token is the Google sign-in itself (an hour long, renewed quietly by Google). In the Windows program it
   is the session the server gave the program (deskSession in server/Code.gs), kept by the program in Windows' protected
   storage rather than in the page's own storage. */
let TOKEN=null,TOKEN_EXP=0,gisReady=null,credWaiters=[],AFTER_SIGNIN=null;
const jwtExp=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000}catch(e){return 0}};
const tokenKept={get(){try{return DESK?DESK.loadSession():localStorage.getItem('sots-token')}catch(e){return null}},
  set(v){try{DESK?DESK.saveSession(v):localStorage.setItem('sots-token',v)}catch(e){}},
  clear(){try{DESK?DESK.clearSession():localStorage.removeItem('sots-token')}catch(e){}}};
try{const s=JSON.parse(tokenKept.get()||'null');if(s&&s.exp>Date.now()+60000){TOKEN=s.t;TOKEN_EXP=s.exp}}catch(e){}
function forgetToken(){TOKEN=null;TOKEN_EXP=0;tokenKept.clear()}
function gisScript(){return new Promise((res,rej)=>{
    if(window.google&&google.accounts&&google.accounts.id)return res();
    const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();s.onerror=()=>rej(new Error('Google sign-in could not load. Check the connection.'));document.head.appendChild(s)})}
function loadGis(){return gisReady||(gisReady=gisScript().catch(e=>{gisReady=null;throw e})
  .then(()=>google.accounts.id.initialize({client_id:APP_CONFIG.clientId,callback:onCredential,auto_select:true,cancel_on_tap_outside:false,itp_support:true,use_fedcm_for_prompt:true,hd:APP_CONFIG.domain||undefined})))}
function onCredential(resp){if(!resp||!resp.credential)return;setToken(resp.credential,jwtExp(resp.credential))}
function setToken(t,exp){TOKEN=t;TOKEN_EXP=exp;
  tokenKept.set(JSON.stringify({t:TOKEN,exp:TOKEN_EXP}));
  credWaiters.splice(0).forEach(f=>f(TOKEN));
  if(SIGNIN_NEEDED){SIGNIN_NEEDED=false;updateSync();scheduleRender()}
  if(AFTER_SIGNIN){const f=AFTER_SIGNIN;AFTER_SIGNIN=null;f()}else if(API)API.poll()}
async function getToken(){
  if(TOKEN&&TOKEN_EXP>Date.now()+60000)return TOKEN;
  if(SIGNIN_NEEDED||DESK)return null; /* the Windows program cannot renew quietly: the person signs in again from the banner */
  try{await loadGis()}catch(e){return null}
  return new Promise(res=>{const first=!credWaiters.length;credWaiters.push(res);
    if(first)try{google.accounts.id.prompt()}catch(e){}
    setTimeout(()=>{const i=credWaiters.indexOf(res);if(i>=0){credWaiters.splice(i,1);res(null)}},8000)})}
function needSignIn(){if(!SIGNIN_NEEDED){SIGNIN_NEEDED=true;updateSync();scheduleRender()}}
/* The Windows program: its Sign in button opens the normal browser (Google refuses to sign in inside a program's window),
   the browser hands the Google sign-in back to the program, and the server swaps it for the program's own session. */
let DESK_BUSY=false;
function deskSignInButton(el){
  el.innerHTML=`<span style="display:inline-flex;flex-direction:column;gap:8px;align-items:center"><button class="btn pri" type="button">Sign in with Google</button><span class="meta" role="status" style="max-width:420px">${DESK_BUSY?'Your browser has opened. Sign in there, then come back to this window.':'Your browser opens for the sign-in, then you come back here.'}</span></span>`;
  const b=el.querySelector('button'),note=el.querySelector('[role=status]');
  b.onclick=async()=>{DESK_BUSY=true;b.textContent='Open the browser again';note.textContent='Your browser has opened. Sign in there, then come back to this window.';
    try{const r=await DESK.signIn();if(!r||!r.ok){if(r&&r.code==='replaced')return; /* the button was pressed again: the newer try is the one that counts */
        throw {code:'signin',message:r&&r.message}}
      note.textContent='Signed in. Connecting…';
      const s=await (API||makeApiDb()).deskSession(r.token);DESK_BUSY=false;setToken(s.token,+s.exp)}
    catch(e){DESK_BUSY=false;if(e&&e.code==='device')return;b.textContent='Sign in with Google';
      note.textContent=/Unknown request/.test(e&&e.message||'')?'The HATS server needs updating before this program can sign in. Tell your instructor or a manager.':e&&e.code==='unavailable'?'No connection. Connect to the internet, then sign in.':(e&&e.message)||'The sign-in did not finish. Try again.'}}}
function renderSignInButton(el){if(DESK)return deskSignInButton(el);loadGis().then(()=>{el.innerHTML='';google.accounts.id.renderButton(el,{theme:'outline',size:'large',text:'signin_with',shape:'pill'})}).catch(e=>{el.textContent=e.message})}
async function signOut(){const n=API?API.pending():0;
  if(!await ask({title:'Sign out of this device?',body:(n?`<b>${n} change${n>1?'s have':' has'} not synced yet and will be lost.</b> Connect to the internet and wait for them to sync first.\n\n`:'')+'This removes the records stored on this device. Everything already synced stays in Google Drive.',ok:'Sign out',danger:true}))return;
  try{if(window.google&&google.accounts&&google.accounts.id)google.accounts.id.disableAutoSelect()}catch(e){}
  if(DESK&&TOKEN&&API)try{await API.run('endSession')}catch(e){} /* ends the program's session on the server too */
  forgetToken();try{localStorage.removeItem(exAttKey());localStorage.removeItem('sots-session')}catch(e){}if(API)await API.clearAll();location.reload()}
function showSignIn(msg){gate(true);$('#view').innerHTML=`<div class="card" style="max-width:520px;margin:40px auto;text-align:center">
  <img class="signlogo" src="${LOGO}" alt="Human-Services Applied Training Simulator. Applied Learning for Person-Centered Support." width="400" height="216"><p style="margin:0 0 4px"><b>Practise human services shifts with fictional scenarios.</b></p><p class="meta" style="margin:0 auto 10px;max-width:420px">Build skills in listening, respecting people’s choices, making decisions with them, and documenting what matters.</p>
  <h1 style="font-size:20px">Sign in</h1><p class="sub" style="margin:6px auto 16px">Use your ${esc(APP_CONFIG.domain||'organization')} Google account. After the first sign-in, this device keeps working even without internet.</p>
  ${msg?`<div class="infob warn" style="text-align:left;margin-bottom:14px">${esc(msg)}</div>`:''}<div id="gisMain" style="display:flex;justify-content:center;min-height:44px"></div>
  ${PROGRAM_URL?`<p class="meta" style="margin:18px auto 0;max-width:420px">On a Windows computer you can also <a href="${esc(PROGRAM_URL)}">download the HATS program</a> and sign in there with the same account.</p>`:''}</div>`;
  renderSignInButton($('#gisMain'))}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALL_PROMPT=e;if(cur==='setup')scheduleRender()});

/* The browser half of the Windows program's sign-in. The program opens this copy with ?desktop=<port>#<code>. After the
   Google sign-in, this page passes it to the program, which is listening on this computer only (127.0.0.1) and checks
   the code. The sign-in travels in the part of the address after #, which is never sent over the network. */
function deskHandoff(){let port=0,code='';try{const q=new URLSearchParams(location.search).get('desktop');if(q===null)return false;port=+q;code=(location.hash||'').slice(1)}catch(e){return false}
  const ok=Number.isInteger(port)&&port>=1024&&port<=65535&&/^[A-Za-z0-9_-]{32,64}$/.test(code);
  try{history.replaceState(null,'',location.pathname)}catch(e){}
  gate(true);$('#view').innerHTML=`<div class="card" style="max-width:520px;margin:40px auto;text-align:center">
  <img class="signlogo" src="${LOGO}" alt="Human-Services Applied Training Simulator. Applied Learning for Person-Centered Support." width="400" height="216">
  <h1 style="font-size:20px">Sign in to the HATS program</h1>
  ${ok?`<p class="sub" style="margin:6px auto 16px">The HATS program on this computer sent you here to sign in. Use your ${esc(APP_CONFIG.domain||'school or organization')} Google account, and this page hands the sign-in back to the program.</p>
  <div class="infob" style="text-align:left;margin-bottom:14px">Only continue if you just chose <b>Sign in with Google</b> in the HATS program. If you did not, close this tab.</div>
  <div id="gisMain" style="display:flex;justify-content:center;min-height:44px"></div>`
  :`<div class="infob warn" style="text-align:left">This sign-in link is not complete. Go back to the HATS program and choose <b>Sign in with Google</b> again.</div>`}</div>`;
  if(!ok)return true;const el=$('#gisMain');
  gisScript().then(()=>{google.accounts.id.initialize({client_id:APP_CONFIG.clientId,nonce:code,auto_select:false,cancel_on_tap_outside:false,itp_support:true,hd:APP_CONFIG.domain||undefined,
      callback:r=>{if(!r||!r.credential)return;el.textContent='Signed in. Returning to the HATS program…';location.replace('http://127.0.0.1:'+port+'/#'+code+'.'+r.credential)}});
    el.innerHTML='';google.accounts.id.renderButton(el,{theme:'outline',size:'large',text:'signin_with',shape:'pill'})}).catch(e=>{el.textContent=e.message});
  return true}

async function bootApi(){
  MODE='api';
  if(!APP_CONFIG.apiUrl||!APP_CONFIG.clientId){$('#view').innerHTML=`<div class="card empty">This copy of HATS isn't connected yet. A manager needs to fill in <b>config.js</b> (see SETUP.md).</div>`;return}
  try{LAUNCH_SITE=new URLSearchParams(location.search).get('site')||''}catch(e){}
  API=makeApiDb();GAS=API;await API.load();
  let sess=null;try{sess=JSON.parse(localStorage.getItem('sots-session')||'null')}catch(e){}
  const applySess=u=>{SERVER_API_SEEN=+u.serverApi||0;MY_UID=u.email||null;applyRole(u.role);SHEET_URL=u.sheetUrl||'';SITE_SHEETS=u.siteSheets||{};SITE_FOLDERS=u.siteFolders||{};ARCHIVE_URL=u.recordsUrl||'';ALLOWED_RAW=Array.isArray(u.sites)&&u.sites.length?u.sites:null;
    CLASSROOM=!!u.classroom;if(CLASSROOM&&ROLE==='Manager')CAN_ORG=true; /* instructors open and close their own sites; the server checks each change */
    if(!PREF.site&&cur==='dash')cur='mysites'};
  let started=false;const startApp=()=>{if(started)return;started=true;API_STARTED=true;DBX=API.db;SHARED=true;CFG_READY=false;subscribeAll();API.start();render()};
  const refresh=async()=>{try{const u=await API.run('whoami');if(sess&&sess.email&&u.email!==sess.email){await API.clearAll()}sess=u;localStorage.setItem('sots-session',JSON.stringify(u));applySess(u);startApp();render()}
    catch(e){if(e.code==='device')return;if(e.code==='invalid_argument'){forgetToken();try{localStorage.removeItem('sots-session')}catch(x){}await API.clearAll();showSignIn(e.message)}
      else if(e.code==='unauthenticated'&&!started){AFTER_SIGNIN=refresh;showSignIn()}else if(e.code==='server'&&!started){AFTER_SIGNIN=refresh;showSignIn('The HATS server ran into a problem, so you cannot sign in right now. Tell a manager or administrator: '+e.message)}
      else if(!started){GAS_OFFLINE=true;showSignIn('No connection. Connect to the internet for the first sign-in on this device.')}}};
  if(sess){applySess(sess);startApp();refresh()}
  else{AFTER_SIGNIN=refresh;showSignIn();if(TOKEN)refresh()}
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    /* Pick up new versions while the app stays open: check when it comes back to the foreground and every 30 minutes.
       When a new version takes over, reload, unless a form is open, so nothing typed is lost. */
    const hadSW=!!navigator.serviceWorker.controller;let pendingReload=false;
    const reloadIfIdle=()=>{if(document.querySelector('#scrim')){if(!pendingReload)toast('A new version of the app is ready. It loads after you save or close this form.');pendingReload=true;return}location.reload()};
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW)reloadIfIdle()});
    setInterval(()=>{if(pendingReload)reloadIfIdle()},5000);
    navigator.serviceWorker.register('sw.js').then(reg=>{const check=()=>reg.update().catch(()=>{});
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});setInterval(check,30*60*1000)}).catch(()=>{})}}

(async function boot(){
  if(CLASS_COPY&&!DESK&&deskHandoff()){MODE='api';return} /* signing in for the Windows program: nothing else starts on this page */
  if(CLASS_COPY&&!SANDBOX){await bootApi();return} /* blank settings: simulator, everything stays in this browser */
  if(window.google&&google.script&&google.script.run){
    MODE='gas';const g=makeGasDb();
    try{const u=await g.run('whoami');MY_UID=u.email||null;applyRole(u.role);SHEET_URL=u.sheetUrl||'';ARCHIVE_URL=u.archiveUrl||'';WEBAPP_URL=u.webAppUrl||'';ALLOWED_RAW=Array.isArray(u.sites)&&u.sites.length?u.sites:null;
      LAUNCH_SITE=await new Promise(res=>{try{google.script.url.getLocation(loc=>res((loc&&loc.parameter&&loc.parameter.site)||''))}catch(e){res('')}})}
    catch(e){$('#view').innerHTML=`<div class="card empty"><b>You don't have access to HATS.</b><br>${esc(e.message||'')}<br>Ask a manager to add your email to the Access tab of the data sheet.</div>`;MODE='denied';return}
    GAS=g;DBX=g.db;SHARED=true;CFG_READY=false;subscribeAll();g.start();render();return}
  if(window.claude&&typeof window.claude.use==='function'){MODE='claude';
    try{[DBX,USER,DL]=await Promise.all([claude.use('db'),claude.use('user'),claude.use('downloads')])}catch(e){}}
  if(DBX){SHARED=true;CFG_READY=false;
    if(USER){try{MY_UID=await USER.id()}catch(e){}let ed=false;try{ed=await USER.canEdit()}catch(e){}applyRole(ed?'Administrator':'Facilitator');try{const w=await USER.can('data.write');if(w===false)applyRole('Viewer')}catch(e){}}
    else applyRole('Facilitator')
    subscribeAll()}
  else{MODE='local';try{LAUNCH_SITE=new URLSearchParams(location.search).get('site')||''}catch(e){}loadLocal();if(SANDBOX&&exSandboxBoot())return;applyLaunchSite()}
  render();if(MODE==='local')exStartTicker()})();
if(!(window.google&&window.google.script)&&!window.APP_CONFIG)render();
