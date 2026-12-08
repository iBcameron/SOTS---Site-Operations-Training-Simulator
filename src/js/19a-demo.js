/* =====================================================================
   DEMO SCENARIO (practice copy only)
   A fictional site with a few days of history, so the simulator can be shown or practised on
   without typing anything first. Every person, unit and event here is invented.
   Dates are worked out from today, so the scenario always looks current.
   ===================================================================== */
function buildDemo(){
  const pad=n=>String(n).padStart(2,'0');
  const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
  const at=(n,t)=>new Date(`${day(n)}T${t}:00`).toISOString();
  let seq=0;const id=p=>`demo-${p}-${++seq}`;
  const k='c1';
  const staffNames=[['Avery Lindqvist','Site Supervisor','Full-Time'],['Jordan Okafor','Community Facilitator','Full-Time'],['Priya Nandakumar','Community Facilitator','Full-Time'],
    ['Marcus Bellefleur','Community Facilitator','Part-Time'],['Sofia Marchetti','Community Facilitator','Part-Time'],['Devon Whitehorse','Program Manager','Full-Time']];
  const staff=staffNames.map(([name,role,employment])=>({id:id('staff'),name,role,phone:'',email:'',start:day(200),end:'',status:'Active',employment:EMPLOYMENT.includes(employment)?employment:''}));
  const people=[[1,'Walter B.',160,'Mini fridge'],[2,'Renée T.',95,''],[3,'Calvin D.',41,'Kettle'],[4,'Mei-Ling S.',212,'Mini fridge, fan'],[6,'Tobias K.',12,''],
    [7,'Darlene M.',130,'Microwave'],[8,'Hassan R.',66,''],[10,'Gwen P.',18,'Kettle'],[11,'Leon V.',250,'Mini fridge']]
    .map(([unit,name,since,appliances])=>({id:id('p'),name,unit,status:'Active',moveIn:day(since),moveOut:'',exitReason:'',appliances,notes:'',history:[{date:day(since),event:'Moved in',unit,by:'Avery Lindqvist'}]}));
  const pid=no=>(people.find(p=>p.unit===no)||{}).id||'';
  const pname=no=>(people.find(p=>p.unit===no)||{}).name||'';
  const site=mkSite('Harbour House (demo)',12,'shelter');
  Object.assign(site,{address:'100 Example Street',sitePhone:'555-0100',nonEmergency:'555-0199',opened:day(400),setupDone:true,setting:'transitional'});
  site.units.forEach(u=>{if(pid(u.no)){u.status='Occupied';u.participantId=pid(u.no)}});
  site.units.find(u=>u.no===5).status='Pending Move-in';
  Object.assign(site.units.find(u=>u.no===12),{status:'Out of service',notes:'Heater being replaced'});
  site.contacts.push({role:'On-call supervisor',name:'Avery Lindqvist',reach:'555-0101',when:'Anything urgent outside office hours'},{role:'Maintenance',name:'Example Property Services',reach:'555-0150',when:'Work orders and after-hours repairs'});
  const U=no=>({unit:String(no),label:`Unit ${no} · ${pname(no)}`,pid:pid(no)});
  const base=(n,t,by)=>({site:k,createdAt:at(n,t),createdBy:by,date:day(n)});
  const shiftOf=t=>{const h=+t.slice(0,2);return SHIFTS[h>=8&&h<16?0:h>=16?1:2]};
  const rec={};MODS.forEach(m=>rec[m]=[]);
  const note=(n,t,by,no,type,text,x)=>{const u=no?U(no):{unit:'Site (general)',label:'Site (general)',pid:''};
    rec.notes.push(Object.assign(base(n,t,by),{id:id('note'),time:t,shift:shiftOf(t),priority:'LOW',participant:u.unit,participantLabel:u.label,participantPid:u.pid,location:'Admin Building',type,notes:text,reporter:by,followUp:'No',followUpStatus:'Open',escalation:'No'},x||{}))};
  note(3,'09:20','Jordan Okafor',3,'Weekly Check-in','Calvin came to the office for his weekly check-in. Said he has a housing viewing next week and asked for help filling in the application. Calm and talkative.');
  note(3,'19:45','Marcus Bellefleur',7,'One on One','Darlene asked to talk. Said she has been sleeping poorly since her medication changed. She plans to call her pharmacist tomorrow. No safety concerns observed.',{priority:'MEDIUM'});
  note(2,'10:05','Priya Nandakumar',0,'Group Activity','Morning coffee group in the Admin Building. Six participants attended. Conversation about the upcoming community meal; Gwen offered to help cook.',{location:'Kitchen / Common area'});
  note(2,'14:30','Priya Nandakumar',6,'One on One','Tobias said he is still settling in and finds the evenings loud. Reviewed quiet hours with him and showed him where earplugs are kept.');
  note(2,'22:10','Sofia Marchetti',8,'Wellness Check','Hassan did not answer the door at the 22:00 check. Knocked twice and called out. He answered on the third knock, said he had been asleep. Appeared well.',{location:'Micro-home exterior'});
  note(1,'11:15','Jordan Okafor',1,'Reminder','Reminded Walter that his unit inspection is this week. He asked that it be in the morning.',{followUp:'Yes',followUpWho:'Day shift',followUpBy:day(0)+'T10:00',followUpDetails:'Book Walter\'s unit inspection for a morning and tell him the time.'});
  note(1,'16:40','Marcus Bellefleur',4,'One on One','Mei-Ling reported that the light outside her unit has been flickering for two nights. Work order submitted.',{location:'Micro-home exterior'});
  note(1,'21:30','Sofia Marchetti',2,'Incident Report filed','Renée returned to site at 21:20, unsteady on her feet and slurring her words. See Incident Report. Stayed with her until she was settled in her unit.',{priority:'HIGH',irStatus:'Filed',location:'Gate / Perimeter',followUp:'Yes',followUpWho:'Incoming shift',followUpBy:day(0)+'T09:00',followUpDetails:'Check on Renée in the morning. Ask how she is feeling and whether she wants to speak with her case manager.',escalation:'Yes',escCategory:'Urgent, non-emergency',escalationNotes:'On-call supervisor informed by phone at 21:40.'});
  note(0,'08:25','Jordan Okafor',0,'Reminder','Food bank order is due by noon today. Community meal is tomorrow at 17:00.',{location:'Admin Building'});
  const patrol=(n,t,by,by2,type,cls,x)=>rec.patrols.push(Object.assign(base(n,t,by),{id:id('patrol'),time:t,checkType:type,staff:by,staff2:by2,areas:['Courtyard & pathways','Shared bathrooms / showers / laundry','Micro-home exteriors','Emergency exits latched & locked','Perimeter fence','Exterior lighting'],observed:[],internal:'',external:'',classification:cls,escalation:'None',actions:''},x||{}));
  patrol(2,'08:40','Priya Nandakumar','Jordan Okafor','Morning Safety Walkthrough (8–10 AM)','All-Clear');
  patrol(2,'21:45','Sofia Marchetti','Marcus Bellefleur','Evening Site Check (9:30–10 PM)','All-Clear');
  patrol(1,'08:35','Jordan Okafor','Priya Nandakumar','Morning Safety Walkthrough (8–10 AM)','Noteworthy',{observed:['Trash / broken glass'],internal:'Broken bottle beside the laundry door. Swept up and binned.',actions:'Glass cleared at 08:50.'});
  patrol(1,'13:10','Jordan Okafor','Priya Nandakumar','Midday Spot Check (12–2 PM)','All-Clear');
  patrol(1,'21:50','Sofia Marchetti','Marcus Bellefleur','Evening Site Check (9:30–10 PM)','Noteworthy',{observed:['Maintenance needed'],external:'Light outside Unit 4 is flickering. Work order already open.'});
  patrol(0,'08:45','Jordan Okafor','Priya Nandakumar','Morning Safety Walkthrough (8–10 AM)','All-Clear');
  rec.incidents.push(Object.assign(base(1,'21:35','Sofia Marchetti'),{id:id('inc'),time:'21:20',location:'Gate / Perimeter',locationDetail:'Main gate',reportType:'Medical Emergency or Overdose',
    involved:'Renée T. (Unit 2)',staffOnSite:'Sofia Marchetti, Marcus Bellefleur',otherServices:'',
    description:'Renée arrived at the main gate at 21:20. She was unsteady on her feet, her speech was slurred and she was slow to answer questions. She said she had "taken something to sleep" but could not say what or how much. She was breathing normally and knew where she was.',
    actions:'Both staff walked with Renée to the Admin Building and sat with her. Offered water. Asked about what she had taken; she declined to say more. Checked breathing and responsiveness every five minutes for 30 minutes. Naloxone kit kept within reach, not used. Called the on-call supervisor at 21:40. Renée asked to go to her unit at 21:55 and walked there unaided. Checked on her at 22:30 and 23:30; she was asleep and breathing normally.',
    supContacted:'Yes',supWho:'Avery Lindqvist',services:[],naloxone:'No',unit:'2',unitLabel:U(2).label,unitPid:pid(2),reporter:'Sofia Marchetti',review:'Submitted',escStep:'—',agencies:'N/A',reviewNotes:''}));
  const visit=(n,by,name,agency,purpose,i,o,vtype,visiting)=>rec.visitors.push(Object.assign(base(n,i,by),{id:id('vis'),name,agency,purpose,timeIn:i,timeOut:o,vtype,visiting,consent:visiting?'Yes':'N/A',staff:by,notes:''}));
  visit(2,'Priya Nandakumar','Naomi Castellanos','Example Outreach Services','Case management visit','10:30','11:20','Agency worker / case manager','Unit 3');
  visit(1,'Jordan Okafor','Ray Thibodeau','Example Property Services','Heater replacement, Unit 12','09:10','11:45','Contractor / maintenance','');
  visit(1,'Marcus Bellefleur','Irene M.','','Visiting her sister','17:15','18:40','Guest (participant visitor)','Unit 7');
  const req=(n,by,no,category,item,reason,approval)=>rec.requests.push(Object.assign(base(n,'10:00',by),{id:id('req'),unit:String(no),unitLabel:U(no).label,unitPid:pid(no),category,item,reason,approval,approvedBy:approval==='Pending'?'':'Avery Lindqvist',approvalNotes:'',staff:by}));
  req(3,'Jordan Okafor',10,'Bedding / Linens','Extra blanket','Unit is cold at night','Approved');
  req(1,'Priya Nandakumar',6,'Appliance Approval','Space heater','Says the unit is cold in the mornings','Pending');
  req(0,'Jordan Okafor',8,'Hygiene Supplies','Shampoo and soap','Ran out','Pending');
  const wo=(n,by,where,description,severity,stage,x)=>rec.workorders.push(Object.assign(base(n,'16:45',by),{id:id('wo'),where,description,source:'Participant report',severity,stage,assigned:'',submittedBy:by,escalated:'No',escNotes:''},x||{}));
  wo(4,'Priya Nandakumar','Unit 12','Heater not producing heat. Unit taken out of service.','2 — Urgent','In Progress',{assigned:'Example Property Services',scheduled:day(1),source:'Staff observation'});
  wo(1,'Marcus Bellefleur','Unit 4','Exterior light above the door flickers on and off.','3 — Routine','Awaiting Review');
  rec.intakes.push(Object.assign(base(2,'13:20','Priya Nandakumar'),{id:id('intake'),time:'13:20',name:'Example applicant A',contact:'Through Example Outreach Services',hifis:'Yes',referral:'Example Outreach Services',status:'Contact Logged',urgent:'No',lastContact:day(2),notes:'Referred for Unit 5. Viewing booked for this week.'}),
    Object.assign(base(0,'09:05','Jordan Okafor'),{id:id('intake'),time:'09:05',name:'Example applicant B',contact:'Called the office',hifis:'Unsure',referral:'Self-referred',status:'New Inquiry',urgent:'Yes',lastContact:day(0),notes:'Sleeping outside. Asked to be called back today.'}));
  rec.engagement.push(Object.assign(base(2,'10:00','Priya Nandakumar'),{id:id('eng'),category:'Social Connection',activity:'Morning coffee group',focus:'Community Building',facilitator:'Priya Nandakumar',attendance:6,rating:'4',location:'Admin Building',notes:'Planning for the community meal.'}));
  const ho=(n,shift,t,out,out2,inc,inc2,x)=>rec.handoff.push(Object.assign(base(n,t,out),{id:id('ho'),shift:SHIFTS[shift],outgoing:out,outgoing2:out2,incoming:inc,incoming2:inc2,participantUpdates:'',siteUpdates:'',incidents:'',appointments:'',programming:'',toFollowUp:'',verbal:'Yes',signoff:'Both signed off',status:'Acknowledged',ackBy:inc},x));
  ho(1,0,'15:50','Jordan Okafor','Priya Nandakumar','Sofia Marchetti','Marcus Bellefleur',{participantUpdates:'Walter (Unit 1) wants his inspection in the morning. Mei-Ling (Unit 4) reported a flickering light.',siteUpdates:'Heater replaced in Unit 12; unit stays out of service until it is tested.',toFollowUp:'Book Walter\'s inspection. Watch the Unit 4 light on the evening check.'});
  ho(1,1,'23:50','Sofia Marchetti','Marcus Bellefleur','Jordan Okafor','Priya Nandakumar',{participantUpdates:'Renée (Unit 2) returned unwell at 21:20. Settled in her unit by 21:55; asleep and breathing normally at 22:30 and 23:30.',siteUpdates:'Unit 4 exterior light still flickering.',incidents:'Incident Report filed for Renée (Unit 2). On-call supervisor informed.',appointments:'Food bank order due by noon. Community meal tomorrow at 17:00.',toFollowUp:'Check on Renée first thing. Ask how she is feeling and whether she wants to speak with her case manager. Supervisor to review the Incident Report.',status:'Pending',ackBy:''});
  return {cfg:{portalUrl:'',sites:{[k]:site}},rec,inv:{[k]:SEED_INV.map(seedInvItem).map((it,i)=>Object.assign(it,{office:Math.max(0,it.par-(i%5===0?Math.ceil(it.par*.7):0))}))},checks:{},audits:{},staff:{[k]:staff},participants:{[k]:people},schedule:{[k]:[]},arch:{}};
}
const localHasWork=()=>!!LOCAL&&(MODS.some(m=>(LOCAL.rec[m]||[]).length)||Object.values(LOCAL.participants||{}).some(a=>a.length)||Object.values(LOCAL.staff||{}).some(a=>a.length));
function replaceLocal(data){LOCAL=data;PREF={meBy:{},site:''};savePref();persistLocal();location.hash='dash';location.reload()}
async function loadDemo(){
  if(SHARED)return;
  if(localHasWork()&&!await ask({title:'Load the demo scenario?',body:'This replaces everything in this practice copy with the demo site, Harbour House. Back up first (Reference → Sites & Export) if you want to keep your work.',ok:'Replace with demo'}))return;
  replaceLocal(buildDemo())}
async function startOver(){
  if(SHARED)return;
  if(!await ask({title:'Start over with an empty copy?',body:'This erases everything in this practice copy on this computer. It cannot be undone. Back up first if you want to keep your work.',ok:'Erase everything'}))return;
  replaceLocal({cfg:DEFAULT_CFG(),rec:{},inv:{},checks:{},audits:{},staff:{},participants:{},schedule:{},arch:{}})}
