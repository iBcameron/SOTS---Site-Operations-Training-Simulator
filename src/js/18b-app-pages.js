/* =====================================================================
   SETTINGS, HELP & SUPPORT, PRINT
   The app's own pages for what a program's menu bar would otherwise hold, so the Windows program needs no menu bar and
   the browser copies get the same things: how the app looks on this device, signing out, help, and printing.
   ===================================================================== */
const SIZES=[[.8,'Smallest (80%)'],[.9,'Small (90%)'],[1,'Standard (100%)'],[1.1,'Large (110%)'],[1.25,'Larger (125%)'],[1.5,'Largest (150%)']];
const deskZoom=()=>!!(DESK&&DESK.setZoom&&DESK.getZoom);
/* The Windows program fills the screen with no window frame unless the person chooses an ordinary window, so the app
   draws its own title strip, with Minimize and Close at the right, whenever the frame is missing. The strip sits above
   forms and dialogs, so the way out is always in reach. */
const deskWin=()=>!!(DESK&&DESK.getWindowed&&DESK.setWindowed&&DESK.minimize&&DESK.close);
function syncWinButtons(){const b=$('#titleBar'),on=deskWin()&&DESK.getWindowed()===false;if(b)b.hidden=!on;document.documentElement.classList.toggle('hasbar',on)}
if(deskWin()){syncWinButtons();window.addEventListener('resize',()=>setTimeout(syncWinButtons,150));
  $('#winMin').onclick=()=>DESK.minimize();
  $('#winClose').onclick=async()=>{if(document.querySelector('#scrim')&&!await ask({title:'Close HATS?',body:'The form you have open has not been saved. Closing now loses what you typed in it.',ok:'Close anyway',danger:true}))return;DESK.close()}}

function renderSettings(v){const z=deskZoom()?+DESK.getZoom()||1:1,th=LOOK.theme==='light'||LOOK.theme==='dark'?LOOK.theme:'';
  const opt=(val,l,d)=>`<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:6px 0"><input type="radio" name="setTheme" value="${val}" ${th===val?'checked':''} style="margin-top:4px"> <span><b>${l}</b><br><span class="meta">${d}</span></span></label>`;
  v.innerHTML=`<h1>Settings</h1><p class="sub">How HATS looks and works on this ${DESK?'computer':'device'}. These are yours alone: they change nothing for anyone else.</p>
  <div class="card" style="max-width:760px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">Appearance</h2>
   <fieldset style="border:0;padding:0;margin:0 0 14px"><legend style="font-size:13px;font-weight:600;color:var(--ink2);padding:0">Colours</legend>
    ${opt('','Match this '+(DESK?'computer':'device'),'Light or dark, following the setting in '+(DESK?'Windows':'your system')+'.')}
    ${opt('light','Light','Dark text on a light background.')}
    ${opt('dark','Dark','Light text on a dark background.')}</fieldset>
   ${deskWin()?`<fieldset style="border:0;padding:0;margin:0 0 14px"><legend style="font-size:13px;font-weight:600;color:var(--ink2);padding:0">Window</legend>
    ${[[false,'Full screen','HATS fills the screen with no window frame. Minimize and Close are at the top right.'],[true,'In a window','An ordinary window you can move and resize, with the usual Windows buttons.']].map(([val,l,d])=>`<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:6px 0"><input type="radio" name="setWin" value="${val?1:0}" ${DESK.getWindowed()===val?'checked':''} style="margin-top:4px"> <span><b>${l}</b><br><span class="meta">${d}</span></span></label>`).join('')}
    <span class="hint" style="font-size:12px;color:var(--ink3)">F11 switches between the two.</span></fieldset>`:''}
   <div class="fld" style="max-width:320px"><label for="setSize">Size of text and buttons</label>
    ${deskZoom()?`<select id="setSize">${SIZES.map(([n,l])=>`<option value="${n}" ${Math.abs(n-z)<.01?'selected':''}>${l}</option>`).join('')}${SIZES.some(([n])=>Math.abs(n-z)<.01)?'':`<option value="${z}" selected>${Math.round(z*100)}%</option>`}</select>
    <span class="hint">Or hold Ctrl and press + or −. Ctrl and 0 goes back to standard.</span>`
    :`<span class="hint" style="font-size:14px;color:var(--ink)">${DESK?'Hold Ctrl and press + or − to make everything larger or smaller.':'Use your browser\'s zoom: hold Ctrl (⌘ on a Mac) and press + or −. Ctrl and 0 goes back to standard.'}</span>`}</div>
  </div>
  ${MODE==='api'?`<div class="card" style="max-width:760px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">This ${DESK?'computer':'device'}</h2>
   <p class="meta" style="margin:0 0 10px">Signed in as <b data-typed>${esc(MY_UID||'')}</b>. ${PENDING?`<b>${PENDING} change${PENDING>1?'s are':' is'} waiting to sync.</b>`:'Everything is synced.'}</p>
   <div class="qa"><button class="btn" type="button" id="setSync">Sync now</button><button class="btn danger" type="button" id="setSignOut">Sign out of this ${DESK?'computer':'device'}</button></div>
   <p class="meta" style="margin:10px 0 0">Signing out removes the records stored on this ${DESK?'computer':'device'}. Everything already synced is kept.</p></div>`:''}
  <p class="meta noprint">Looking for help, the keyboard shortcuts or the version? See <button class="btn sm" type="button" data-go="support">Help &amp; Support</button></p>`;
  v.querySelectorAll('[name=setTheme]').forEach(r=>r.onchange=()=>{LOOK.theme=r.value;saveLook();applyLook();toast('Appearance saved')});
  v.querySelectorAll('[name=setWin]').forEach(r=>r.onchange=()=>{DESK.setWindowed(r.value==='1');setTimeout(syncWinButtons,150);toast(r.value==='1'?'HATS now opens in a window':'HATS now fills the screen')});
  const sz=$('#setSize');if(sz)sz.onchange=()=>{DESK.setZoom(+sz.value);toast('Size saved')};
  const sn=$('#setSync');if(sn)sn.onclick=()=>{if(API)API.poll();toast('Syncing…')};
  const so=$('#setSignOut');if(so)so.onclick=signOut;
  v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go(b.dataset.go);focusPage()})}

/* The program's status bar across the bottom. It answers what a glance at the bottom of a program should: who is
   signed in, whether anything is still waiting to sync, which version this is, and the time, because a full-screen
   program covers the Windows clock. Only the Windows program shows it; a browser has its own furniture. */
function syncStatusBar(){const b=$('#statusBar');if(!b)return;const on=!!DESK;b.hidden=!on;document.documentElement.classList.toggle('inprogram',on);if(!on)return;
  /* The role, the sync light and the kind-of-copy label live down here in the program. The same elements are moved, so the code that keeps them current does not change. */
  if(!b.querySelector('#sync')){const gap=$('#sbGap');for(const id of ['rolePill','sync','modePill']){const el=document.getElementById(id);if(el)b.insertBefore(el,gap)}}
  const me=typeof MY_UID==='string'?MY_UID:'',api=MODE==='api';
  $('#sbWho').textContent=api?(me?'Signed in as '+me:'Not signed in'):'Practice copy';
  $('#sbVer').textContent=DESK.version?'Version '+DESK.version:'';
  const d=new Date();$('#sbClock').textContent=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+' · '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}
setTimeout(()=>{try{syncStatusBar()}catch(e){}},0);setInterval(()=>{try{syncStatusBar()}catch(e){}},15000);

/* Help & Support: who to ask, the problems people actually meet, shortcuts, what HATS is, and the details a helper will ask for. */
function supportFacts(){const cls=CLASS_COPY,rows=[['Copy',cls?'Class copy (signs in and saves to the class)':'Practice copy (everything stays on this device)'],
   ['Opened in',DESK?'The Windows program, version '+(DESK.version||'unknown'):'A browser ('+DEVICE_LABEL+')'],
   ['App needs server version',String(SERVER_API_NEEDED)]];
  if(cls)rows.push(['Server version',SERVER_API_SEEN===null?'Not known yet':String(SERVER_API_SEEN)],['Signed in as',MY_UID||'Not signed in'],['Role',typeof roleName==='function'?roleName(ROLE):ROLE],['Waiting to sync',String(PENDING)]);
  return rows}
function renderSupport(v){const cls=CLASS_COPY,prog=window.APP_CONFIG&&typeof APP_CONFIG.programUrl==='string'&&APP_CONFIG.programUrl.startsWith('https://')?APP_CONFIG.programUrl:'';
  const q=(t,b)=>`<details style="border-top:1px solid var(--line);padding:10px 0"><summary style="cursor:pointer;font-weight:600">${t}</summary><div style="margin:8px 0 0;font-size:14px;line-height:1.5">${b}</div></details>`;
  const k=s=>s.split(' ').map(x=>`<kbd style="border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:1px 6px;font:600 12px/1.6 ui-monospace,Consolas,monospace;background:var(--panel2)">${x}</kbd>`).join(' + ');
  const keys=[['Ctrl P','Print this page'],['Ctrl R','Load the page again'],['Ctrl +','Make everything larger'],['Ctrl −','Make everything smaller'],['Ctrl 0','Back to standard size'],['F11','Full screen or a window (in the Windows program)'],['Alt F4','Close the Windows program'],
    ['Ctrl Z','Undo typing'],['Ctrl X','Cut'],['Ctrl C','Copy'],['Ctrl V','Paste'],['Ctrl A','Select everything in the box'],['Tab','Move to the next field or button'],['Esc','Close the menu on a phone']];
  v.innerHTML=`<h1>Help &amp; Support</h1><p class="sub">Where to get help, answers to the problems people meet most, the keyboard shortcuts, and the details to pass on if you need to ask someone.</p>
  <div class="card" style="max-width:860px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">Who to ask</h2>
   ${cls?`<p style="margin:0">Ask <b>your instructor</b> first. They add you to a site, set and mark your assignments, and can see whether your work arrived. If they need more help, give them the details at the bottom of this page.</p>`
   :`<p style="margin:0">This is the practice copy. Everything you enter stays in this browser on this device, so nobody else can see it or get it back for you. To keep a copy, save a backup under <b>Reference → Sites &amp; Export</b>.</p>`}</div>
  <div class="card" style="max-width:860px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">Common problems</h2>
   ${cls?q('It says I am not on the access list','Your instructor has not added the email address you signed in with, or you signed in with a different Google account. Check which account you used, then ask your instructor to add that address under <b>Students &amp; Access</b>.')
     +q('It says my sign-in has expired','Select <b>Sign in with Google</b> on the yellow bar. Nothing you entered is lost: it is kept here and sent once you are signed in again.')
     +q('I have no internet connection','Keep working. Entries are saved here and the bar at the top shows how many are waiting. They are sent by themselves when the connection is back. The first sign-in does need a connection.')
     +q('My hand-in did not send','Your work is still here. Open the exercise and select <b>Send again</b>. If it still fails, save the submission file from the same screen and give it to your instructor.')
     +q('I cannot see a site or a page my classmates have','You see only the sites your instructor added you to, and some pages are for instructors. Ask your instructor to check your access.')
     +q('It says the HATS server needs updating','The app was updated but the server was not. Tell your instructor. Your entries are still saved.')
   :q('My work disappeared','The practice copy keeps work in this browser only. Clearing the browser\'s data, using a private window, or opening it in another browser or on another device starts empty. Save a backup under <b>Reference → Sites &amp; Export</b> to carry your work with you.')
     +q('I want to start again','Load the demo scenario again from <b>Today</b>, or start an exercise from <b>Exercises</b>. Both replace what is in this browser, so save a backup first if you want to keep it.')}
   ${q('The text is too small or too large','Open <b>Settings</b> for the size and for light or dark colours.')}
   ${q('Printing leaves things out','Use <b>Print this page</b> in the menu. It prints the page you are on, without the menu and the bar at the top. Open the entry or the report you want first.')}
   ${DESK?q('The program will not open, or opens to a blank window','Check the internet connection, then close the program and open it again. If that does not fix it, install the latest version using the link under <b>This program</b> below. Installing again keeps your sign-in.'):''}
  </div>
  <div class="card" style="max-width:860px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">Keyboard shortcuts</h2>
   <table class="tbl" style="width:auto"><tbody>${keys.map(([a,b])=>`<tr><td style="padding:4px 18px 4px 0;white-space:nowrap">${k(a)}</td><td style="padding:4px 0">${b}</td></tr>`).join('')}</tbody></table>
   ${DESK?'':'<p class="meta" style="margin:8px 0 0">On a Mac, use ⌘ in place of Ctrl.</p>'}</div>
  ${DESK||prog?`<div class="card" style="max-width:860px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">${DESK?'This program':'The Windows program'}</h2>
   ${DESK?`<p style="margin:0 0 10px">You are using the Windows program, version ${esc(DESK.version||'unknown')}. New versions of the app arrive by themselves. The program itself only changes when you install it again.</p>${prog?`<a class="btn" href="${esc(prog)}" target="_blank" rel="noopener">Download the latest version of the program</a>`:''}`
   :`<p style="margin:0 0 10px">On a Windows computer, HATS can be installed as a program with its own window. It uses the same account and shows the same sites.</p><a class="btn" href="${esc(prog)}">Download the Windows program</a>`}</div>`:''}
  <div class="card" style="max-width:860px;margin-bottom:16px"><h2 style="font-size:18px;margin:0 0 6px">About</h2>
   <p style="margin:0 0 8px" data-typed><b>HATS</b> is the short name. The full name, used for anything official, is <b>Human-Services Applied Training Simulator (HATS) on Applied Learning for Person-Centered Support (ALPS)</b>.</p>
   <p style="margin:0 0 8px" data-typed>Practise human services shifts with fictional scenarios. Build skills in listening, respecting people’s choices, making decisions with them, and documenting what matters.</p>
   <p style="margin:0 0 8px" data-typed>Shift Desk is the workspace inside HATS. Everything here is for practice with fictional people. It is not workplace policy, clinical guidance or legal instruction.</p>
   <p style="margin:0 0 8px" data-typed>HATS was previously called SOTS (Site Operations Training Simulator). Work, backups and attempts saved under that name still open here.</p>
   <p class="meta" style="margin:0" data-typed>© 2026 Cameron Human Services Technologies. All rights reserved.</p></div>
  <div class="card" style="max-width:860px"><h2 style="font-size:18px;margin:0 0 6px">Details for whoever is helping you</h2>
   <table class="tbl" style="width:auto"><tbody>${supportFacts().map(([a,b])=>`<tr><td style="padding:3px 18px 3px 0;color:var(--ink2)">${esc(a)}</td><td style="padding:3px 0" data-typed>${esc(b)}</td></tr>`).join('')}</tbody></table>
   <div class="qa noprint" style="margin-top:10px"><button class="btn" type="button" id="supCopy">Copy these details</button></div></div>`;
  $('#supCopy').onclick=async()=>{const text='HATS details\n'+supportFacts().map(([a,b])=>a+': '+b).join('\n');
    try{await navigator.clipboard.writeText(text);toast('Copied')}catch(e){toast('Copying is not available here. Select the details and copy them by hand.','err')}}}

/* Print this page: the page alone, in light colours, whatever the screen is set to. */
function printPage(){$('#side').classList.remove('open');window.print()}
window.addEventListener('beforeprint',()=>document.documentElement.setAttribute('data-theme','light'));
window.addEventListener('afterprint',applyLook);
