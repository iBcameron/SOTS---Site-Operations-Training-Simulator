/* =========================================================
   SETUP, IMPORT & EXPORT
   ========================================================= */
function launchLink(k){const base=MODE==='api'?location.origin+location.pathname:WEBAPP_URL;return base?`${base}?site=${encodeURIComponent(k)}`:''}
async function copyText(t,msg){try{await navigator.clipboard.writeText(t);toast(msg||'Copied')}
  catch(e){await ask({title:'Copy this link',body:`<input readonly value="${esc(t)}" style="width:100%;padding:6px;border:1px solid var(--line);border-radius:6px" onfocus="this.select()">`,ok:'Done',cancel:''})}}
/* Rename a site or change its address from any list of sites. The server checks the change. */
async function editSiteDetails(k){const s=S().sites[k];if(!s||!CFG)return;
  const a=await ask({title:'Edit site details',ok:'Save',fields:[{l:'Site name',req:1,v:s.name},{l:'Address',v:s.address||''}]});if(!a)return;
  const name=String(a[0]||'').trim();if(!name)return toast('A site needs a name.','err');
  await cfgSave(()=>{Object.assign(CFG.sites[k],{name,address:String(a[1]||'').trim()})},'Site details saved');render()}
function renderSetup(v){const ad=CAN_ORG&&CAN_WRITE&&!!CFG;const dis=ad?'':'disabled';const keys=allowedSites();
  v.innerHTML=`<h1>Sites &amp; Export</h1><p class="sub">${MODE==='api'?'Entries save on this device first, then sync to the site\'s Google Sheet. Formal reports are also kept as Google Docs in each site\'s Drive folder.':MODE==='gas'?'Entries save to the site\'s Google Sheet, and every device sees them within about 20 seconds.':SHARED?'Entries save to this page\'s shared log, and everyone it\'s shared with sees them live.':'Entries are saved in this browser only.'} ${CAN_ORG?'Administrators open and close sites here.':'Only administrators can open or close sites, change units or change organization settings.'}</p>
  <div class="grid g2" style="align-items:start">
   <div class="card" style="grid-column:1/-1"><b style="font-size:16px">Sites</b><p class="meta" style="margin-top:2px">Each site keeps its own staff, participants, contacts, logs and inventory. Closing a site keeps every record, hides it from the site picker and stops new entries being expected.${SERVER()?' A site\'s <b>launch link</b> opens the app straight to that site: open it on that site\'s work laptop, desktop or phone, then install the app.':''}</p>
    <div class="tblwrap" style="margin-top:8px"><table><thead><tr><th>Site</th><th>Service setting</th><th>Status</th><th>Units</th><th>Participants</th><th>Staff</th>${SERVER()?'<th>Launch link</th>':''}<th></th></tr></thead><tbody>
    ${keys.map(k=>{const s=S().sites[k];const act=pplOf(k).filter(p=>p.status==='Active').length;return `<tr><td><b>${esc(s.name)}</b><div class="meta" style="margin:0">${esc(s.address||'')}</div></td>
     <td>${ad?`<select data-set="${esc(k)}" aria-label="Service setting for ${esc(s.name)}">${Object.entries(SETTINGS).map(([kk,o])=>`<option value="${kk}" ${settingOf(k)===kk?'selected':''}>${esc(o.l)}</option>`).join('')}</select>`:esc(SETTINGS[settingOf(k)].l)}</td>
     <td>${s.status==='Archived'?pill(`Closed ${fmtDate(s.closed)}`,''):pill('Open','ok')}</td>
     <td style="white-space:nowrap">${s.units.length} ${ad&&s.status!=='Archived'?`<button class="btn sm" type="button" data-addu="${esc(k)}" aria-label="Add a unit to ${esc(s.name)}">＋</button><button class="btn sm" type="button" data-rmu="${esc(k)}" aria-label="Remove the last unit from ${esc(s.name)}">−</button>`:''}</td>
     <td>${act}</td><td>${staffOf(k).filter(x=>x.status==='Active').length}</td>
     ${SERVER()?`<td><button class="btn sm" type="button" data-link="${esc(k)}">Copy link</button></td>`:''}
     <td style="white-space:nowrap">${ad&&s.status!=='Archived'?`<button class="btn sm" type="button" data-edit="${esc(k)}" aria-label="Edit details for ${esc(s.name)}">Edit</button> `:''}${ad?(s.status==='Archived'?`<button class="btn sm" type="button" data-reopen="${esc(k)}">Reopen</button>`:`<button class="btn sm danger" type="button" data-close="${esc(k)}">Close site</button>`):''}
      ${s.status==='Archived'&&k!==curSite()?`<button class="btn sm" type="button" data-view="${esc(k)}">View records</button>`:''}</td></tr>`}).join('')}</tbody></table></div>
    ${ad?`<button class="btn pri" type="button" id="addSite" style="margin-top:10px">＋ Open a new site</button>`:''}</div>
   ${SHARED?'':`<div class="card"><b style="font-size:16px">Practice scenario</b><p class="meta" style="margin-top:2px">The demo scenario is a fictional site, Harbour House, with residents, staff and three days of shift history. An instructor's own scenario is loaded with <b>Choose backup file</b> below.</p>
    <div class="qa" style="margin-top:10px"><button class="btn pri" type="button" id="demoLoad2">Load the demo scenario</button><button class="btn danger" type="button" id="startOver">Start over (erase everything)</button></div></div>`}
   <div class="card"><b style="font-size:16px">Export</b>
    <div class="qa" style="margin-top:10px"><button class="btn acc" type="button" id="xlsx">⇩ Export all to Excel (.xlsx)</button><button class="btn" type="button" id="json">⇩ Backup (.json)</button></div>
    ${(()=>{const ln=(u,l)=>u?`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${l} ↗</a>`:'';const ss=SITE_SHEETS[curSite()],sf=SITE_FOLDERS[curSite()];
      return SHEET_URL||ARCHIVE_URL||ss||sf?`<div class="qa" style="margin-top:8px">${ln(ss,`${esc(site().name)} data sheet`)}${ln(sf,`${esc(site().name)} folder in Drive`)}${ln(SHEET_URL,'Central sheet (access and settings)')}${ln(ARCHIVE_URL,'All records in Drive')}</div>`:''})()}
    <p class="meta">Excel has one tab per log (named like the Site Operations template), plus Participants, Staff Roster and Contacts. Keep exports in an access-restricted folder.</p>
    <table style="margin-top:8px">${MODS.map(m=>`<tr><td>${esc(M[m].nav)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${recs(m).length}</td></tr>`).join('')}</table>
    <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
    <b>Import a backup or site details</b><p class="meta" style="margin-top:2px">Adds the entries, staff and participants from a backup (.json) file. Records already here are kept. A <b>site details</b> or <b>old records</b> file goes into the site open now (${esc(site().name)}) and only adds what's missing.${!CAN_WRITE?' Needs Staff or Admin access.':''}</p>
    <label class="btn ${CAN_WRITE?'':'disabled'}" for="importFile">⇧ Choose backup file</label><input id="importFile" type="file" accept=".json,application/json" hidden ${CAN_WRITE?'':'disabled'}></div>
   <div class="card"><b style="font-size:16px">Organization</b>
    <div class="fld" style="margin-top:8px"><label for="portalUrl">Staff Portal link</label><input id="portalUrl" type="url" ${dis} value="${esc(CFG&&CFG.portalUrl||'')}" placeholder="https://sites.google.com/…"><span class="hint">Shown in the menu so staff can jump to the portal.</span></div>
    ${MODE==='api'?`<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><b>This device</b><p class="meta" style="margin-top:2px">Signed in as ${esc(MY_UID||'')}. ${PENDING?`<b>${PENDING} change${PENDING>1?'s are':' is'} waiting to sync.</b>`:'Everything is synced.'}</p><div class="qa">${INSTALL_PROMPT?'<button class="btn pri" type="button" id="installApp">Install this app</button>':''}<button class="btn" type="button" id="syncNow">Sync now</button><button class="btn danger" type="button" id="signOut">Sign out of this device</button></div>`:''}
    ${SERVER()?`<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><b>Install on a device</b>
    <p class="meta" style="margin-top:2px">Open the site's launch link on the device, then:<br>
     <b>Computer (Chrome or Edge):</b> menu ⋮ → Cast, save and share → <i>Install page as app</i> (Edge: Apps → <i>Install this site as an app</i>).<br>
     <b>Android:</b> Chrome menu ⋮ → <i>Add to Home screen</i>.<br>
     <b>iPad / iPhone:</b> Safari Share button → <i>Add to Home Screen</i>.<br>
     For a site device (a work laptop, desktop or phone), sign it in with the site's own account (Site account <b>Yes</b> on the Access tab), then approve it under <b>This site → Devices</b>.</p>`:''}</div>
  </div>`;
  {const d2=$('#demoLoad2');if(d2)d2.onclick=loadDemo;const so=$('#startOver');if(so)so.onclick=startOver}$('#xlsx').onclick=exportExcel;$('#json').onclick=exportJSON;$('#importFile').onchange=e=>importJSON(e.target.files[0]);
  const ia=$('#installApp');if(ia)ia.onclick=async()=>{try{INSTALL_PROMPT.prompt();await INSTALL_PROMPT.userChoice}catch(e){}INSTALL_PROMPT=null;render()};
  const sn=$('#syncNow');if(sn)sn.onclick=()=>{if(API)API.poll();toast('Syncing…')};
  const so=$('#signOut');if(so)so.onclick=signOut;
  const pu=$('#portalUrl');pu.onchange=()=>{const val=pu.value.trim();if(val&&!/^https:\/\//.test(val)){toast('Use a full https:// link.','err');return}cfgSave(()=>{CFG.portalUrl=val},'Portal link saved')};
  v.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>copyText(launchLink(b.dataset.link),`Launch link for ${S().sites[b.dataset.link].name} copied`));
  v.querySelectorAll('[data-addu]').forEach(b=>b.onclick=()=>cfgSave(()=>{const u=CFG.sites[b.dataset.addu].units;const next=u.reduce((m,x)=>Math.max(m,+x.no||0),0)+1;u.push(...mkUnits(1,next))},'Unit added'));
  v.querySelectorAll('[data-rmu]').forEach(b=>b.onclick=async()=>{const u=CFG.sites[b.dataset.rmu].units;if(!u.length)return;const last=u[u.length-1];
    if(last.participantId||last.status==='Occupied')return toast(`Unit ${last.no} is occupied. Move the participant out first.`,'err');
    if(!await ask({title:`Remove unit ${last.no}?`,body:'Past log entries for this unit keep their unit number.',ok:'Remove',danger:true}))return;cfgSave(()=>u.pop(),'Unit removed')});
  v.querySelectorAll('[data-close]').forEach(b=>b.onclick=async()=>{const k=b.dataset.close,s=S().sites[k];const act=pplOf(k).filter(p=>p.status==='Active').length;
    const a=await ask({title:`Close ${s.name}?`,body:`${act?`<b>${act} participant${act>1?'s are':' is'} still active.</b> Move them out first if they have left.\n\n`:''}The site and all its records are kept. It disappears from the site picker, and you can reopen it at any time.`,ok:'Close site',danger:true,fields:[{l:'Closing date',t:'date',v:today()}]});
    if(a)cfgSave(()=>{Object.assign(CFG.sites[k],{status:'Archived',closed:a[0]||today()})},`${s.name} closed`)});
  v.querySelectorAll('[data-set]').forEach(el=>el.onchange=()=>{const st=SETTINGS[el.value];if(!st)return;cfgSave(()=>{setSiteSetting(CFG.sites[el.dataset.set],el.value)},`Service setting: ${st.l}`)});
  v.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editSiteDetails(b.dataset.edit));
  v.querySelectorAll('[data-reopen]').forEach(b=>b.onclick=()=>cfgSave(()=>{Object.assign(CFG.sites[b.dataset.reopen],{status:'Active',closed:''})},'Site reopened'));
  v.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{SHOW_CLOSED=true;PREF.site=b.dataset.view;subscribeSite();go('dash')});
  const as=$('#addSite');if(as)as.onclick=async()=>{const a=await ask({title:'Open a new site',ok:'Create site',fields:[{l:'Site name',req:1},{l:'Service setting',o:Object.values(SETTINGS).map(o=>o.l),v:SETTINGS.transitional.l},{l:'Address',v:''},{l:'Number of living spaces',t:'number',v:0},{l:'Opening date',t:'date',v:today()}]});if(!a)return;
    const k='s'+uid();const sk=Object.keys(SETTINGS).find(kk=>SETTINGS[kk].l===a[1])||'transitional';await cfgSave(()=>{const s=mkSite(a[0].trim(),Math.max(0,Math.min(200,+a[3]||0)),sk==='supportive'?'housing':'shelter');setSiteSetting(s,sk);s.address=a[2].trim();s.opened=a[4]||today();CFG.sites[k]=s},'Site created');
    if(CFG.sites[k]){if(ALLOWED_RAW)ALLOWED_RAW=[...ALLOWED_RAW,k];PREF.site=k;savePref();subscribeSite();go('dash')}}}

async function download(name,data){
  if(DL){try{await DL.save({filename:name,data});toast('Saved '+name)}catch(e){if(e&&e.code!=='declined')toast('Could not save the file'+(e&&e.message?': '+e.message:''),'err')}return}
  if(MODE==='claude'){toast('Downloads aren\'t available in this view.','err');return}
  const b=data instanceof Blob?data:new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
/* One record as readable label → value pairs (Excel export and the Google Sheet's columns). */
function recFlat(m,r){const o={Site:S().sites[r.site]?.name||r.site||''};
  for(const f of fieldsOf(m)){const v=r[f.k];if(f.restricted&&!CAN_ADMIN)continue;
    if(f.t==='yntable'&&f.vals){for(const lb of f.o.map(optLabel)){const x=(v||{})[lb]||{};o[lb]=(x.v||'')+(x.n?` – ${x.n}`:'')}continue} /* rating tables: one column per item */
    o[f.l]=f.t==='unit'?(r[f.k+'Label']||unitLabel(v)):f.t==='multi'?(v||[]).join('; '):f.t==='yntable'?f.o.map(optLabel).map(o2=>`${o2}: ${(v||{})[o2]?.v||'-'}${(v||{})[o2]?.n?' ('+v[o2].n+')':''}`).join('; '):(v??'')}
  Object.assign(o,{'On shift':(r.shiftStaff||[]).join(' & '),Created:r.createdAt||'','Created by':r.createdBy||'','Last edited':r.updatedAt||'','Edited by':r.updatedBy||''});return o}
function flatRows(m,all){const objs=sorted(all?recs(m):siteRecs(m)).map(r=>recFlat(m,r));const head=Object.keys(recFlat(m,{}));return [head,...objs.map(o=>head.map(h=>o[h]))]}
function flatFor(c,d){
  if(c.startsWith('log-')&&M[c.slice(4)])return recFlat(c.slice(4),d);
  const sc=c.match(/^sites\/([^/]+)\/schedule$/);
  if(sc){const pd=pubDays(d);const o={Site:S().sites[sc[1]]?.name||sc[1],'Week of':d.week,Status:pd?'Published':d.submitted?'Waiting for approval':'Draft','Published by':d.publishedBy||''};weekDays(d.week).forEach(ds=>SHIFTS.forEach((sh,i)=>{o[`${dayName(ds)} ${ds.slice(5)} · ${sh.split(' ')[0]}`]=((pd||d.days||{})[ds]||{})[i]?.filter(Boolean).join(' & ')||''}));o.Notes=d.notes||'';return o}
  const sm=c.match(/^sites\/([^/]+)\/(staff|participants)$/);
  if(sm){const sn=S().sites[sm[1]]?.name||sm[1];return sm[2]==='staff'?{Site:sn,Name:d.name,Role:d.role,Phone:d.phone,Email:d.email,Start:d.start||'',End:d.end||'',Status:d.status}
    :{Site:sn,Participant:d.name,Status:d.status==='Active'?'Current':'Past',Unit:d.unit,'Moved in':d.moveIn,'Moved out':d.moveOut,'Exit reason':d.exitReason,'Approved appliances':d.appliances,Notes:d.notes}}
  if(c.startsWith('inv-')){const i=invCalc(d);return {Site:S().sites[c.slice(4)]?.name||c.slice(4),'Inventory ID':i.id,Category:i.cat,Item:i.item,Type:i.type,Frequency:i.freq,'Office Qty':i.office,'Bathroom Qty':i.bath,'Guest Unit Qty':i.guest,'Total Stock':i.total,'Par Level':i.par,'Stock Status':i.type==='Persistent'?'':i.status,'Qty to Order':i.type==='Persistent'?'':i.order,'Unit Price':i.price??'','Reorder Cost':i.cost||'',Condition:i.cond,'Operational Status':i.type==='Persistent'?i.opStatus:'','Assigned Location':i.assetLoc||'','Asset Value':i.assetValue??'','Item Name / Model':i.model||'','Storage Notes':i.storage||'','Notes / Details':i.details||''}}
  return {}}
const csvCell=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCsv=rows=>'﻿'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
function exportCSV(m){download(`HATS-${M[m].sheet.replace(/\W+/g,'-')}-${today()}.csv`,toCsv(flatRows(m)))}
const invRows=k=>[['Inventory ID','Inventory Type','Category','Item','Replacement Frequency','Office Qty','Bathroom Qty','Guest Unit Qty','Total Stock','Par Level','Stock Status','Qty to Order','Unit Price','Reorder Cost','Condition','Operational Status','Assigned Location','Asset Value','Item Name / Model','Storage Notes','Notes / Details'],...(INV[k]||[]).map(invCalc).map(i=>[i.id,i.type,i.cat,i.item,i.freq,i.office,i.bath,i.guest,i.total,i.par,i.type==='Persistent'?'':i.status,i.type==='Persistent'?'':i.order,i.price??'',i.cost||'',i.cond,i.type==='Persistent'?i.opStatus:'',i.assetLoc||'',i.assetValue??'',i.model||'',i.storage||'',i.details||''])];
function exportInvCSV(){download(`HATS-Inventory-${today()}.csv`,toCsv(invRows(curSite())))}
function exportExcel(){
  if(!window.XLSX){toast('The Excel exporter did not load. Use the CSV buttons on each log instead.','err');return}
  const wb=XLSX.utils.book_new();const used=new Set();
  const add=(name,rows)=>{let n=name.replace(/[\[\]:*?\/\\]/g,'').slice(0,31);while(used.has(n))n=n.slice(0,28)+'~'+used.size;used.add(n);const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map(()=>({wch:20}));XLSX.utils.book_append_sheet(wb,ws,n)};
  for(const m of MODS)add(M[m].sheet,flatRows(m,true));
  for(const k in S().sites)add('Inventory '+S().sites[k].name,invRows(k));
  add('Site Details Data',[['Site','Site status','Address','Unit','Unit status','Current participant','Unit notes'],...Object.entries(S().sites).flatMap(([k,s])=>s.units.map(u=>[s.name,s.status==='Archived'?'Closed':'Open',s.address,u.no,u.status,(pplOf(k).find(p=>p.id===u.participantId)||{}).name||u.name||'',u.notes]))]);
  add('Participants',[['Site','Participant','Status','Unit','Moved in','Moved out','Exit reason','Approved appliances','Notes','History'],...Object.entries(S().sites).flatMap(([k,s])=>pplOf(k).map(p=>[s.name,p.name,p.status==='Active'?'Current':'Past',p.unit,p.moveIn,p.moveOut,p.exitReason,p.appliances,p.notes,(p.history||[]).map(h=>`${h.date} ${h.event}`).join('; ')]))]);
  add('Schedule',[['Site','Date','Shift','Staff 1','Staff 2','Published'],...Object.entries(S().sites).flatMap(([k,s])=>(SCHED[k]||[]).flatMap(w=>weekDays(w.week).filter(ds=>weekStart(ds)===w.week||!schedWeek(k,weekStart(ds))).flatMap(ds=>SHIFTS.map((sh,i)=>{const pd=pubDays(w);const a=((pd||w.days||{})[ds]||{})[i]||[];return [s.name,ds,sh,a[0]||'',a[1]||'',pd?'Yes':'No']}).filter(r=>r[3]||r[4]))))]);
  add('Staff Roster',[['Site','Name','Role','Phone','Email','Start','End','Status'],...Object.entries(S().sites).flatMap(([k,s])=>staffOf(k).map(x=>[s.name,x.name,x.role,x.phone,x.email,x.start||'',x.end||'',x.status]))]);
  add('Contacts',[['Site','Role','Contact name','Phone / email','Escalate for'],...Object.values(S().sites).flatMap(s=>[[s.name,'Police non-emergency','',s.nonEmergency,''],[s.name,'Site phone','',s.sitePhone,''],...(s.contacts||[]).map(c=>[s.name,c.role,c.name,c.reach,c.when])])]);
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});download(`HATS-Site-Records-${today()}.xlsx`,new Blob([buf]))}
/* In the practice copy the backup is also the hand-in file, so it carries the Documents page too: drafts, finalized
   documents and every amendment with its history. The connected copy keeps documents on the server and leaves them out. */
function exportJSON(){const out={v:3,settings:clone(S()),rec:Object.fromEntries(MODS.map(m=>[m,recs(m)])),inv:INV,staff:STAFF,participants:PPL,schedule:SCHED};
  if(MODE==='local')out.docs=clone(LOCAL.docs||{});
  download(`HATS-backup-${today()}.json`,JSON.stringify(out,null,1))}
/* Documents from a practice backup. A document already here is replaced only by a later revision of the same document. */
function importDocs(d){if(MODE!=='local'||!d.docs||typeof d.docs!=='object')return 0;let n=0;LOCAL.docs=LOCAL.docs||{};
  for(const k in d.docs){if(!S().sites[k]||!Array.isArray(d.docs[k]))continue;const have=LOCAL.docs[k]||(LOCAL.docs[k]=[]);
    for(const r of d.docs[k]){if(!r||!r.record_id||!r.template_id||!docTemplate(r.template_id,r.template_version))continue;
      const i=have.findIndex(y=>y.record_id===r.record_id);
      if(i<0){have.push(clone(r));n++}else if((+r.record_revision||0)>(+have[i].record_revision||0)||String(r.updated_at||'')>String(have[i].updated_at||'')){have[i]=clone(r);n++}}}
  if(n){persistLocal();DOCS=null}return n}
/* Site details file ({type:'hats-site-details'}, or 'sots-site-details' from before the rename): a site's address and phones, contacts, staff roster and who is in each unit,
   gathered from a site's old operations workbook. Goes into the site that is open now. Only fills what is missing:
   filled-in fields, staff already on the roster and occupied units are left alone. Never holds passwords. */
async function importSiteDetails(d){
  if(!CAN_ADMIN)return toast('Only managers can import site details.','err');
  const k=curSite(),s=site(),info=d.site||{},norm=x=>String(x||'').trim().toLowerCase();
  const fields=[['address','Address'],['sitePhone','Site phone'],['nonEmergency','Police non-emergency']];
  const fill=fields.filter(([f])=>info[f]&&!String(s[f]||'').trim()),keep=fields.filter(([f])=>info[f]&&String(s[f]||'').trim()&&norm(s[f])!==norm(info[f]));
  const reach=new Set((s.contacts||[]).map(c=>norm(c.reach)));const newC=(d.contacts||[]).filter(c=>c&&c.reach&&!reach.has(norm(c.reach)));
  /* Workbooks often list staff by first name only ("Jessi"), while the roster has full names ("Jessi …"): a first name that
     matches someone already on the roster (or the other way round) is treated as the same person. */
  const cur=staffOf(k).filter(x=>x.status!=='Archived').map(x=>norm(x.name)),first=n=>n.split(/\s+/)[0];
  const onRoster=n=>{n=norm(n);return cur.some(c=>c===n||(!n.includes(' ')&&first(c)===n)||(!c.includes(' ')&&first(n)===c))};
  const newS=(d.staff||[]).filter(x=>x&&x.name&&!onRoster(x.name));
  const ppl=pplOf(k).filter(p=>p.status==='Active'),moveIns=[],already=[],skipped=[];
  for(const p of d.participants||[]){if(!p||!p.name)continue;const u=(s.units||[]).find(x=>String(x.no)===String(p.unit));
    if(ppl.some(q=>norm(q.name)===norm(p.name)))already.push(p.name);
    else if(!u)skipped.push(`${p.name} (there is no Unit ${p.unit})`);
    else if(u.participantId||u.status==='Occupied'||u.status==='Out of service'){const o=personById(u.participantId,k);skipped.push(`${p.name} (Unit ${p.unit} is ${o?'taken by '+o.name:u.status.toLowerCase()})`)}
    else moveIns.push([p,u])}
  const li=(l,a)=>a.length?`<li><b>${l}:</b> ${esc(a.join(', '))}</li>`:'';
  const body=`Into <b>${esc(s.name)}</b>${d.source?` from ${esc(d.source)}`:''}. Only what's missing is added; nothing here is overwritten.<ul style="margin:8px 0 0 18px;padding:0">
    ${li('Site details',fill.map(([f,l])=>`${l}: ${info[f]}`))}${li('Contacts',newC.map(c=>c.role+(c.name?' ('+c.name+')':'')))}
    ${li(`Staff (${newS.length})`,newS.map(x=>x.name+(x.role?' · '+x.role:'')))}${li(`Move-ins (${moveIns.length})`,moveIns.map(([p])=>`Unit ${p.unit}: ${p.name}`))}
    ${li('Already here, skipped',[...already,...keep.map(([f,l])=>`${l} (kept ${s[f]})`)])}${li('Not added',skipped)}</ul>`;
  if(!fill.length&&!newC.length&&!newS.length&&!moveIns.length)return ask({title:'Nothing to import',body,cancel:'',ok:'OK'});
  if(!await ask({title:'Import site details?',body,ok:'Import'}))return;
  try{
    for(const x of newS)await putSub(k,'staff',{id:uid(),name:String(x.name).trim(),role:String(x.role||'').trim(),phone:x.phone||'',email:x.email||'',start:x.start||'',end:'',status:'Active',employment:EMPLOYMENT.includes(x.employment)?x.employment:''});
    const linked=[];
    for(const [p,u] of moveIns){const date=p.moveIn||today();
      const r={id:uid(),name:String(p.name).trim(),unit:u.no,status:'Active',moveIn:date,moveOut:'',exitReason:'',appliances:String(p.appliances||'').trim(),notes:String(p.notes||'').trim(),history:[{date,event:'Moved in',unit:u.no,by:me()||'',note:'Imported from '+(d.source||'site details')}]};
      await putSub(k,'participants',r);linked.push([u.no,r.id])}
    await cfgSave(()=>{const c=CFG.sites[k];for(const [f] of fill)c[f]=String(info[f]).trim();c.contacts=[...(c.contacts||[]),...newC.map(x=>({role:x.role||'',name:x.name||'',reach:x.reach,when:x.when||''}))];
      for(const [no,id] of linked){const u=c.units.find(x=>String(x.no)===String(no));if(u)Object.assign(u,{status:'Occupied',participantId:id})}},'Site details imported');
  }catch(e){writeErr(e)}}
/* Old logs file ({type:'hats-log-import'}, or 'sots-log-import' from before the rename): a site's earlier records, per log, split into live (recent, still in use) and
   archive (older). Goes into the site open now. Sent in batches straight to the server; IDs come from the old workbook,
   so running it again skips what is already there. */
async function importLogs(d){
  if(!CAN_ADMIN)return toast('Only managers can import old records.','err');
  const k=curSite(),logs=d.logs||{},api=MODE==='api';
  const plan=Object.keys(logs).filter(m=>M[m]).map(m=>({m,live:logs[m].live||[],arch:logs[m].archive||[]}));
  const haveInv=new Set((INV[k]||[]).flatMap(i=>[String(i.id).toLowerCase(),String(i.item).trim().toLowerCase()]));
  const inv=(d.inv||[]).filter(i=>i&&i.id&&!haveInv.has(String(i.id).toLowerCase())&&!haveInv.has(String(i.item).trim().toLowerCase()));
  const total=plan.reduce((n,x)=>n+x.live.length+(api?x.arch.length:0),0)+inv.length;
  const rows=plan.map(x=>`<tr><td>${esc(M[x.m].nav)}</td><td style="text-align:right">${x.live.length}</td><td style="text-align:right">${x.arch.length}</td></tr>`).join('')+(d.inv?`<tr><td>Inventory items (new)</td><td style="text-align:right">${inv.length}</td><td></td></tr>`:'');
  if(!await ask({title:`Import old records into ${site().name}?`,ok:'Import',body:`From ${esc(d.source||'an old workbook')}.${d.note?' '+esc(d.note):''}
    <table style="margin:8px 0;width:100%"><thead><tr><th style="text-align:left">Log</th><th style="text-align:right">Live</th><th style="text-align:right">Archive</th></tr></thead><tbody>${rows}</tbody></table>
    ${api?'Archived entries go straight into the yearly archive files (search them on the Archive page). Keep the app open until it says it is done; it can take a few minutes. If it stops, run it again: entries already imported are skipped.':'<b>This copy only imports the live entries.</b> Import from the installed app to include the archive.'}`}))return;
  const prep=(m,r)=>{r=clone(r);r.site=k;for(const f of M[m].fields)if(f.t==='unit'&&f.k&&r[f.k]){const p=personById(unitPid(r[f.k]),k);const first=p&&String(p.name).split(' ')[0].toLowerCase();
      if(p&&first&&String(r[f.k+'Label']||'').toLowerCase().includes(first))r[f.k+'Pid']=p.id;if(!r[f.k+'Label'])r[f.k+'Label']=unitLabel(r[f.k])}return r};
  let done=0,added=0,skipped=0;const tick=()=>toast(`Importing old records… ${done} of ${total}`);
  try{
    for(const x of plan)for(const [list,arch] of [[x.live,false],[x.arch,true]]){if(arch&&!api)continue;
      for(let i=0;i<list.length;i+=300){const chunk=list.slice(i,i+300).map(r=>prep(x.m,r));
        if(api){const res=await API.run('importRecords',x.m,k,chunk.map(r=>({id:r.id,json:JSON.stringify(r),flat:JSON.stringify(flatFor('log-'+x.m,r))})),arch);added+=res.added;skipped+=res.skipped}
        else for(const r of chunk){if(recs(x.m).some(y=>y.id===r.id)){skipped++;continue}await putRec(x.m,r);added++}
        done+=chunk.length;tick()}}
    for(const it of inv){await putInv(k,Object.assign({},it,{updatedAt:new Date().toISOString(),updatedBy:me()||''}));added++;done++;if(done%20===0)tick()}
  }catch(e){if(api)API.poll();return ask({title:'Import stopped',cancel:'',ok:'OK',body:`Stopped after ${done} of ${total}: ${esc(e.message||String(e))}. Run the import again with the same file to carry on; entries already imported are skipped.`})}
  if(api)API.poll();
  await ask({title:'Old records imported',cancel:'',ok:'OK',body:`${added} added to ${esc(site().name)}${skipped?`, ${skipped} skipped (already here)`:''}.${api?' Archived entries are on the Archive page.':''}`})}
function importJSON(file){if(!file)return;const rd=new FileReader();rd.onload=async()=>{let d;try{d=JSON.parse(rd.result);if(d&&(d.type==='hats-site-details'||d.type==='sots-site-details'))return importSiteDetails(d);if(d&&(d.type==='hats-log-import'||d.type==='sots-log-import'))return importLogs(d);if(exIsSub(d)&&d.run&&d.data){if(MODE!=='local')return toast('Open submission files in the practice copy.','err');DEBRIEF={sub:d,idx:-1};return go('exercise')}if(!d||!d.rec)throw 0}catch(e){toast('That file is not a valid backup.','err');return}
  // Site setup (sites, staff and participant rosters, contacts): managers only, and only when asked.
  if(d.settings&&d.settings.sites&&CAN_ORG){const names=Object.values(d.settings.sites).map(s=>s.name).join(', ');
    if(await ask({title:'Also copy the site setup?',body:`The backup includes setup for: ${names}.\nThis replaces the sites, staff rosters, participant rosters and contacts here.`,ok:'Replace setup',cancel:'Keep current setup'})){
      const before=CFG;CFG=normalizeCfg(clone(d.settings));try{await putCfg();toast('Site setup copied')}catch(e){CFG=before;writeErr(e);return}}}
  const incoming=[];for(const m of MODS)for(const r of (d.rec[m]||[]))if(r&&r.id&&!recs(m).some(x=>x.id===r.id))incoming.push([m,r]);
  // Staff and participant records (backups from this version)
  if(CAN_ADMIN)for(const kind of ['staff','participants','schedule']){const src=d[kind]||{};let n=0;
    for(const k in src)if(S().sites[k])for(const x of src[k]||[]){const have=kind==='staff'?STAFF[k]:kind==='schedule'?SCHED[k]:PPL[k];if(x&&x.id&&!(have||[]).some(y=>y.id===x.id)){try{await putSub(k,kind,x);n++}catch(e){writeErr(e);break}}}
    if(n)toast(`Imported ${n} ${kind==='staff'?'staff records':'participant records'}`)}
  const invIn=[];for(const k in (d.inv||{}))if(S().sites[k])for(const it of d.inv[k]||[])if(it&&it.id&&!(INV[k]||[]).some(x=>x.id===it.id))invIn.push([k,it]);
  const docsIn=importDocs(d);if(docsIn)toast(`Imported ${docsIn} document${docsIn===1?'':'s'}`);
  if(!incoming.length&&!invIn.length){if(!docsIn)toast('Every entry in that backup is already here.');else render();return}
  if(!await ask({title:`Import ${incoming.length} entr${incoming.length===1?'y':'ies'}${invIn.length?` and ${invIn.length} inventory items`:''}?`,body:'They will be added to the shared log for everyone. Entries already here are kept.',ok:'Import'}))return;
  let n=0;const total=incoming.length+invIn.length;
  try{for(const [m,r] of incoming){if(!S().sites[r.site])r.site=curSite();await putRec(m,r);n++;if(n%20===0)toast(`Importing… ${n}/${total}`)}
    for(const [k,it] of invIn){await putInv(k,it);n++;if(n%20===0)toast(`Importing… ${n}/${total}`)}toast(`Imported ${n} items`)}catch(e){writeErr(e);toast(`Stopped after ${n} of ${total}`,'err')}};rd.readAsText(file)}

function toast(msg,kind){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast '+(kind||'');t.setAttribute('role','status');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),kind==='err'?4500:2200)}

