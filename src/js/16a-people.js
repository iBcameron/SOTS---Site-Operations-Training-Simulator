/* =====================================================================
   MY SITES and STUDENTS & ACCESS (connected copy)
   My Sites: the sites this account may open, as a list to choose from.
   Students & Access: instructors add people to their sites and take them off again.
   The server decides what each account may do; this page only shows what it allows.
   ===================================================================== */
const roleName=r=>CLASSROOM?({Facilitator:'Student',Manager:'Instructor',Administrator:'Instructor'}[r]||r):({Facilitator:'Staff'}[r]||r);
const isTop=()=>CLASSROOM?ROLE==='Developer':(RANK[ROLE]??0)>=RANK.Administrator;
function renderMySites(v){const list=allowedSites().filter(k=>S().sites[k]);
  v.innerHTML=`<h1>My Sites</h1><p class="sub">${list.length?'Choose the site to work in. You only see the sites you have been given access to.':'You have not been given access to a site yet. Ask your instructor to add you.'}</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">${list.map(k=>{const s=S().sites[k],set=SETTINGS[s.setting]||SETTINGS[s.kind==='housing'?'supportive':'transitional'];
    return `<div class="card"><b style="font-size:16px" data-typed>${esc(s.name)}</b><p class="meta" style="margin:4px 0 10px">${esc(set.l)}${s.status==='Archived'?' · closed':''}${k===curSite()?' · open now':''}</p><button class="btn ${k===curSite()?'':'pri'}" type="button" data-open="${esc(k)}">${k===curSite()?'Go to dashboard':'Open'}</button>${CAN_ADMIN&&CAN_WRITE&&CFG&&s.status!=='Archived'?` <button class="btn" type="button" data-edit="${esc(k)}" aria-label="Edit details for ${esc(s.name)}">Edit details</button>`:''}</div>`}).join('')}</div>`;
  v.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editSiteDetails(b.dataset.edit));
  v.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{PREF.site=b.dataset.open;SHOW_CLOSED=S().sites[PREF.site].status==='Archived';savePref();subscribeSite();go('dash')})}

let PEOPLE=null,PEOPLE_ERR='',PEOPLE_BUSY=false;
async function loadPeople(){if(PEOPLE_BUSY)return;PEOPLE_BUSY=true;try{PEOPLE=(await API.run('people')).list;PEOPLE_ERR=''}catch(e){PEOPLE_ERR=e.message||'Could not load the list.'}PEOPLE_BUSY=false;if(cur==='people')render()}
function renderPeople(v){
  const mine=allowedSites().filter(k=>S().sites[k]&&S().sites[k].status!=='Archived'),nm=k=>(S().sites[k]||{}).name||k;
  const roles=isTop()?(CLASSROOM?['Facilitator','Supervisor','Viewer','Administrator']:['Facilitator','Supervisor','Viewer','Manager','Administrator']):['Facilitator','Supervisor','Viewer'];
  if(PEOPLE===null&&!PEOPLE_ERR)loadPeople();
  const rows=(PEOPLE||[]).slice().sort((a,b)=>a.email.localeCompare(b.email));
  v.innerHTML=`<h1>Students &amp; Access</h1><p class="sub">Add people to your sites by email. They sign in with that Google account and see only the sites listed for them.${PROGRAM_URL?` Students can work in a browser, or in the Windows program: <a href="${esc(PROGRAM_URL)}">download link to give them</a>.`:''}</p>
  <div class="card" style="margin-bottom:16px;max-width:980px"><b style="font-size:16px">Add people</b>
   <div class="fld" style="margin-top:8px"><label for="pp_emails">Email addresses</label><textarea id="pp_emails" rows="3" placeholder="One per line, or separated by commas. Paste a class list here."></textarea></div>
   <div class="grid g2"><div class="fld"><label for="pp_role">Role</label><select id="pp_role">${roles.map(r=>`<option value="${r}">${esc(roleName(r))}</option>`).join('')}</select><span class="hint">${CLASSROOM?'Students make and edit entries. Viewers can only read. Supervisors can also review reports.':''}</span></div>
   <div class="fld"><label>Sites</label><div id="pp_sites" style="display:flex;flex-direction:column;gap:4px">${mine.map(k=>`<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" value="${esc(k)}" ${k===curSite()?'checked':''}> <span data-typed>${esc(nm(k))}</span></label>`).join('')||'<span class="meta">Open a site first.</span>'}</div></div></div>
   <button class="btn pri" type="button" id="pp_add">Add to these sites</button></div>
  ${PEOPLE_ERR?`<div class="infob warn">${esc(PEOPLE_ERR)}</div>`:''}
  <div class="tblwrap"><table><thead><tr><th>Email</th><th>Role</th><th>Sites</th><th></th></tr></thead><tbody>
  ${PEOPLE===null&&!PEOPLE_ERR?'<tr><td colspan="4" class="empty">Loading…</td></tr>':rows.map(p=>`<tr><td data-typed>${esc(p.email)}</td><td>${esc(roleName(p.role))}</td><td data-typed>${p.sites?esc(p.sites.map(nm).join(', ')):'Every site'}</td>
    <td style="text-align:right;white-space:nowrap">${p.email===MY_UID?'<span class="meta">you</span>':`<button class="btn sm" type="button" data-pedit="${esc(p.email)}">Change sites</button> <button class="btn sm ghost danger" type="button" data-prm="${esc(p.email)}">Remove</button>`}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">Nobody has been added yet.</td></tr>'}
  </tbody></table></div>`;
  const fail=e=>toast(e.message||'That did not work.','err');
  $('#pp_add').onclick=async()=>{const emails=[...new Set($('#pp_emails').value.split(/[\s,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))],sites=[...v.querySelectorAll('#pp_sites input:checked')].map(x=>x.value),role=$('#pp_role').value;
    if(!emails.length)return toast('Enter at least one email address.','err');if(!sites.length)return toast('Choose at least one site.','err');
    const b=$('#pp_add');b.disabled=true;let n=0;const bad=[];
    for(const e of emails){b.textContent=`Adding ${n+bad.length+1} of ${emails.length}…`;const had=(PEOPLE||[]).find(p=>p.email===e);
      try{await API.run('setPerson',e,role,[...new Set([...(had&&had.sites||[]),...sites])]);n++}catch(x){bad.push(`${e}: ${x.message||'not added'}`)}}
    if(bad.length)await ask({title:`${bad.length} not added`,body:bad.map(esc).join('<br>'),ok:'OK',cancel:'Close'});
    if(n)toast(`${n} ${n===1?'person':'people'} added`);PEOPLE=null;render()};
  v.querySelectorAll('[data-pedit]').forEach(b=>b.onclick=async()=>{const p=PEOPLE.find(x=>x.email===b.dataset.pedit);if(!p)return;
    const a=await ask({title:`Sites for ${p.email}`,ok:'Save',fields:[{l:'Sites',multi:mine.map(nm),v:(p.sites||mine).map(nm)}]});if(!a)return;
    const pick=mine.filter(k=>[].concat(a[0]).includes(nm(k)));if(!pick.length)return toast('Choose at least one site, or use Remove.','err');
    try{await API.run('setPerson',p.email,p.role,pick);toast('Sites saved');PEOPLE=null;render()}catch(e){fail(e)}});
  v.querySelectorAll('[data-prm]').forEach(b=>b.onclick=async()=>{const e=b.dataset.prm;
    if(!await ask({title:'Remove this person?',body:`${esc(e)} will lose access to your sites. Entries they made are kept.`,ok:'Remove',danger:true}))return;
    try{await API.run('removePerson',e);toast('Removed');PEOPLE=null;render()}catch(x){fail(x)}})}
