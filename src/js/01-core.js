'use strict';
/* Full-name logo (assets/hats-wordmark.svg): the mark, then both names in full. HATS and ALPS are the spoken short forms, not part of the logo., embedded so every copy of the app works offline */
const LOGO='{{LOGO_DATA_URI}}';
/* The server version this app needs (SERVER_API in server/Code.gs, filled in by build.py). When the pasted server is older,
   managers see a banner telling them to paste the latest server/Code.gs and deploy a new version. */
const SERVER_API_NEEDED={{SERVER_API}};let SERVER_API_SEEN=null;
/* The class copy (signs in, saves to its server) and its exercise sandbox. While a learner has an exercise open in the
   class copy, the app runs as a practice site held in this browser, with its own storage keys, so nothing written in
   an exercise can reach the class's site records. See src/js/19c-class-exercise.js. */
const CLASS_COPY=!!(window.APP_CONFIG&&window.APP_CONFIG.apiUrl);
/* Set only inside the Windows program (desktop/), which shows the class copy in its own window. The program opens the
   normal browser for Google sign-in and keeps the session the server gives it. See the sign-in section of 20-boot.js. */
const DESK=window.HATS_DESKTOP||null;
/* How the app looks on this device: the colour theme ('' follows the device's own setting). Kept apart from the site
   preferences so it survives signing out and loading a scenario. Changed on the Settings page. */
const LOOK_KEY='sots-look-v1';let LOOK={theme:''};try{LOOK=Object.assign(LOOK,JSON.parse(localStorage.getItem(LOOK_KEY)||'{}'))}catch(e){}
/* The signed-out screens (sign in, device approval, the program's hand-off) take the whole window: no menu, no top bar. */
function gate(on){document.documentElement.classList.toggle('gate',!!on)}
/* Back to the top of the page. On a wide window the page column scrolls inside the frame; on a phone the window does. */
function pageTop(){window.scrollTo(0,0);const m=document.querySelector('main');if(m)m.scrollTop=0}
function saveLook(){try{localStorage.setItem(LOOK_KEY,JSON.stringify(LOOK))}catch(e){}}
function applyLook(){const t=LOOK.theme==='light'||LOOK.theme==='dark'?LOOK.theme:'';if(t)document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
applyLook();
/* Where to download the Windows program (programUrl in config.js). Shown in the browser only, never inside the program. */
const PROGRAM_URL=(()=>{const u=window.APP_CONFIG&&window.APP_CONFIG.programUrl;return !DESK&&typeof u==='string'&&u.startsWith('https://')?u:''})();
const SANDBOX=(()=>{if(!CLASS_COPY)return false;try{return !!JSON.parse(localStorage.getItem('sots-class-exercise-run-v1')||'null')}catch(e){return false}})();
/* =========================================================
   HATS (previously SOTS, Site Operations Training Simulator) — shared site documentation
   Records live in this artifact's shared database (db capability).
   Without it (signed out / local preview) the page falls back to this browser only.
   ========================================================= */
const $=(s,el=document)=>el.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const nowTime=()=>{const d=new Date();return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const addDays=(ds,n)=>{const d=new Date(ds+'T12:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const hoursSince=iso=>(Date.now()-new Date(iso).getTime())/36e5;
const fmtDate=ds=>{if(!ds)return'';const d=new Date(ds+'T12:00');return isNaN(d)?ds:d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})};
const dow=ds=>new Date(ds+'T12:00').getDay();
const clone=o=>JSON.parse(JSON.stringify(o));
const SHIFTS=['Day (08:00–16:00)','Evening (16:00–00:00)','Night (00:00–08:00)'];
function shiftFor(t){const h=+String(t||nowTime()).split(':')[0];return h>=8&&h<16?SHIFTS[0]:h>=16?SHIFTS[1]:SHIFTS[2]}

/* ---------- Defaults (no personal data lives in the page itself) ---------- */
const SEED_INV=[["INV-001","Consumable","Office Supplies","Pencils","Monthly",10],["INV-002","Consumable","Office Supplies","Pens","Monthly",15],["INV-003","Consumable","Office Supplies","Dry Erase Markers","Monthly",4],["INV-004","Consumable","Office Supplies","Sharpies - Regular","Monthly",2],["INV-005","Consumable","Office Supplies","Sharpies - Thick","Monthly",2],["INV-006","Consumable","Office Supplies","Highlighters","Quarterly",2],["INV-007","Persistent","Office Supplies","Scissors","As Needed",2],["INV-008","Persistent","Office Supplies","Stapler","As Needed",1],["INV-009","Consumable","Office Supplies","Staples","As Needed",2],["INV-010","Consumable","Office Supplies","Paper Clips - Standard","As Needed",50],["INV-011","Consumable","Office Supplies","Paper Clips - Large","As Needed",5],["INV-012","Consumable","Office Supplies","Paper - Printer","Monthly",200],["INV-013","Consumable","Office Supplies","Sticky Notes","Monthly",5],["INV-014","Consumable","Office Supplies","Tape - Clear Scotch","Monthly",2],["INV-015","Consumable","Office Supplies","Tape - Duct White","Monthly",1],["INV-016","Consumable","Office Supplies","Tape - Packing Clear","Monthly",1],["INV-017","Consumable","Office Supplies","Glue - Sticks","As Needed",1],["INV-018","Consumable","Office Supplies","Envelopes - Letter","As Needed",20],["INV-019","Consumable","Cleaning & Sanitation","Toilet Paper","Weekly",15],["INV-020","Consumable","Cleaning & Sanitation","Paper Towel","Weekly",6],["INV-021","Consumable","Cleaning & Sanitation","Dish Soap","Weekly",2],["INV-022","Consumable","Cleaning & Sanitation","Floor Cleaner","Monthly",2],["INV-023","Consumable","Cleaning & Sanitation","Multipurpose Cleaner","Bi-weekly",2],["INV-024","Consumable","Cleaning & Sanitation","Lysol Wipes","Weekly",4],["INV-025","Consumable","Cleaning & Sanitation","Sponges - Dish","Bi-weekly",4],["INV-026","Consumable","Cleaning & Sanitation","Bleach","Monthly",1],["INV-027","Consumable","Cleaning & Sanitation","Toilet Bowl Cleaner","Monthly",1],["INV-028","Consumable","Cleaning & Sanitation","Hand Soap Refill","Monthly",4],["INV-029","Consumable","Cleaning & Sanitation","Hand Sanitizer Refill","Monthly",2],["INV-030","Consumable","Cleaning & Sanitation","45L Long White Garbage Bags","Weekly",20],["INV-031","Consumable","Cleaning & Sanitation","Large Black Garbage Bags","Weekly",20],["INV-032","Consumable","Cleaning & Sanitation","Kleenex","Bi-weekly",5],["INV-033","Consumable","Cleaning & Sanitation","Laundry Pods","Monthly",50],["INV-034","Consumable","Cleaning & Sanitation","Mop Head Regular","Monthly",2],["INV-035","Consumable","Cleaning & Sanitation","Magic Eraser","Monthly",2],["INV-036","Consumable","Safety & Aid","Gloves - Nitrile","Monthly",200],["INV-037","Consumable","Safety & Aid","Facemasks","Monthly",50],["INV-038","Consumable","Safety & Aid","Naloxone Kits","Monthly",14],["INV-039","Persistent","Safety & Aid","First Aid Kit","Monthly",2],["INV-040","Consumable","Safety & Aid","AA Batteries","Monthly",4],["INV-041","Consumable","Safety & Aid","AAA Batteries","Monthly",10],["INV-042","Persistent","Safety & Aid","Flashlights","As Needed",4],["INV-043","Consumable","Programming & Meals","Coffee","Weekly",2],["INV-044","Consumable","Programming & Meals","Coffee Filters","Monthly",10]];
const INV_CATS=["Office Supplies","Cleaning & Sanitation","Safety & Aid","Programming & Meals","Entertainment & Games","Seasonal & Outdoor","Facilities & Storage","Appliances","Cleaning Equipment"];
const ASSET_LOCS=['Office','Staff Lounge','Staff Bathroom','Laundry Room','Electrical Room','Courtyard','Guest Unit','Storage'];
const ASSET_COND=['Good','Needs Repair','Missing','New'],ASSET_STATUS=['Operational','Needs Maintenance','Required'];
const seedInvItem=([id,type,cat,item,freq,par])=>({id,type,cat,item,freq,office:0,bath:0,guest:0,par,cond:'Good'});
const DIRECTORY=[
 /* Template roles only: each site fills in its own names and numbers under Participants & Contacts. */
 ["Site Supervisor","","","Shift emergencies, a participant in crisis, appliance approvals, supervisor handoff"],
 ["Site Manager","","","Escalations, on-call decisions, unit transfers and move-outs"],
 ["Safety Lead","","","Equipment hazards, untrained task concerns, safety audit findings"],
 ["HR — Office & Personnel Files","","","VSC results, non-urgent HR concerns, office admin"],
 ["HR — Payroll, Benefits & Attendance","","","Payroll, time punches, benefits"],
 ["HR — Governance & Safe Spaces","","","Confidential boundary concerns, whistleblower matters"],
 ["Emergency Services","Police · Fire · EMS","911","Active violence, weapons, medical emergency, fire"],
 ["Police — Non-Emergency","","","Someone won't leave after a trespass notice; non-urgent police matters"]];
/* ---------- Site lifecycle data model ----------
   config/main            org settings + each site's details, units, contacts (managers edit)
   sites/<site>/staff         one record per staff member (Active / Inactive / Archived)
   sites/<site>/participants  one record per participant stay (Active / Archived, with move history)
   log-<log>              live log entries;  arch-<log>  archived log entries (kept, searchable) */
const UNIT_STATUSES=['Occupied','Vacant','Pending Move-in','Out of service'];
const STAFF_STATUSES=['Active','Inactive','Archived'];
const STAFF_LABEL={Active:'Active',Inactive:'On leave',Archived:'Former staff'};
const EXIT_REASONS=['Moved to permanent housing','Moved to other housing / family','Program completion','Chose to move on','Program participation ended','Transfer to another site','Hospital / treatment (long term)','In custody','Passed away','Other'];
const DEFAULT_PORTAL='';
const mkUnits=(n,start=1)=>Array.from({length:n},(_,i)=>({no:start+i,status:'Vacant',participantId:'',notes:''}));
const DEFAULT_CONTACTS=()=>DIRECTORY.map(([role,name,reach,when])=>({role,name,reach,when}));
const mkSite=(name,n,kind)=>({name,kind:kind||'shelter',address:'',status:'Active',opened:today(),closed:'',units:mkUnits(n),contacts:DEFAULT_CONTACTS(),nonEmergency:'',sitePhone:'',setupDone:false});
const DEFAULT_CFG=()=>({portalUrl:DEFAULT_PORTAL,sites:{c1:mkSite('Site 1',0)}});
/* Older setups kept staff lists and participant names inside the config. Keep them readable here;
   a manager's device moves them into their own records the first time it loads (see migrateLegacy). */
function normalizeCfg(c){if(!c||!c.sites)return c;
  if(c.portalUrl==null)c.portalUrl=DEFAULT_PORTAL;
  for(const k in c.sites){const s=c.sites[k];
    if(!Array.isArray(s.staff)&&Array.isArray(c.staff))s.staff=clone(c.staff);
    if(Array.isArray(s.staff))s.staff=s.staff.map(x=>typeof x==='string'?{name:x,active:true}:x);
    if(!Array.isArray(s.contacts))s.contacts=DEFAULT_CONTACTS();
    if(s.nonEmergency==null)s.nonEmergency=c.nonEmergency||'';
    if(s.sitePhone==null)s.sitePhone=c.sitePhone||'';
    if(!Array.isArray(s.units))s.units=[];
    s.units.forEach(u=>{if(!UNIT_STATUSES.includes(u.status))u.status='Vacant';if(u.participantId==null)u.participantId=''});
    if(!s.status)s.status='Active';if(s.address==null)s.address='';if(s.opened==null)s.opened='';if(s.closed==null)s.closed=''}
  delete c.staff;delete c.nonEmergency;delete c.sitePhone;return c}

