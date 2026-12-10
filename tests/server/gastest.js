const vm = require('vm'), fs = require('fs'), assert = require('assert');
const env = require('./gasmock.js');
assert.deepStrictEqual = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const ctx = vm.createContext(Object.assign({}, env.globals));
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), ctx, { filename: 'Code.gs' });
{ const tg = require('path').join(require('path').dirname(process.argv[2]), 'Templates.gs'); if (fs.existsSync(tg)) vm.runInContext(fs.readFileSync(tg, 'utf8'), ctx, { filename: 'Templates.gs' }); }
const run = (code) => vm.runInContext(code, ctx);
run('CLASSROOM = false');   // the workplace rules are tested first; the classroom tests at the end turn it on
// each Apps Script request starts fresh; tests edit the Access and Devices tabs by hand, so the one-minute tab cache is cleared too
const reset = () => run("REG_ = null; BOOK_ = {}; REQ_SESSION = ''; CacheService.getScriptCache().remove('tab_access'); CacheService.getScriptCache().remove('tab_devices'); CacheService.getScriptCache().remove('tab_sessions');");
const DEV = 'devLaptopA123456789abcd', DEV2 = 'devPhone0123456789abcde';
const as = (email, dev) => { reset(); ctx.REQ_EMAIL = email; ctx.REQ_DEVICE = { id: dev === undefined ? DEV : dev, label: 'Windows · Chrome' }; };
let ok = 0; const t = (name, fn) => { fn(); ok++; console.log('ok -', name); };

// ---- a central sheet as it is today: everything in one file, archives per site in script properties ----
const central = new env.Spreadsheet('SOTS – Data');
const dataFolder = env.ROOT.createFolder('SOTS'); env.FILES[central.id].moveTo(dataFolder);
env.setActive(central);
const F = ['Collection', 'ID', 'Server Updated', 'Deleted', 'Record (JSON)', 'Saved By'];
const sheet = (ss, name, rows) => { const s = ss.insertSheet(name); s.rows = [F.slice(), ...rows]; s.frozen = 1; return s; };
const cfg = { sites: { s1: { name: 'Site 1' }, s2: { name: 'Site 3' } } };
sheet(central, 'Access', []).rows = [['Email', 'Role', 'Sites', 'Notes'], ['boss@x.org', 'Administrator', '', ''], ['m1@x.org', 'Manager', 'Site 1', ''], ['m2@x.org', 'Manager', 's2', ''], ['f@x.org', 'Facilitator', 'Site 1', '', 'Yes'], ['pf@x.org', 'Facilitator', 'Site 1', ''], ['*@x.org', 'Facilitator', '', '']];
sheet(central, 'Setup', [['config', 'main', 100, false, JSON.stringify(cfg), 'boss@x.org']]);
const rec = (id, site, date, extra) => JSON.stringify(Object.assign({ id, site, date }, extra || {}));
const notes = sheet(central, 'Notes Data', [
  ['log-notes', 'n1', 200, false, rec('n1', 's1', '2025-03-01'), 'a', 'readable'],
  ['log-notes', 'n2', 210, false, rec('n2', 's2', '2026-01-01'), 'a', 'readable'],
  ['log-notes', 'n3', 220, true, '', 'a', 'old deleted entry'],
  ['log-notes', 'n4', 230, false, rec('n4', 's1', '2026-11-01'), 'a', 'readable']]);
notes.rows[0].push('Notes');
sheet(central, 'Participants', [['sites/s1/participants', 'p1', 240, false, JSON.stringify({ id: 'p1', name: 'Test Ava' }), 'a']]);
sheet(central, 'Inventory', [['inv-s2', 'i1', 250, false, JSON.stringify({ id: 'i1', item: 'Soap' }), 'a']]);
const oldArch = new env.Spreadsheet('SOTS Archive – Site 1 – 2024');
sheet(oldArch, 'Notes Data', [['arch-notes', 'a1', 50, false, rec('a1', 's1', '2024-05-05'), 'a']]);
env.props.archiveBooks = JSON.stringify({ s1: { '2024': oldArch.id } });
env.props.ts = '250';
env.setOwner('owner@x.org');

t('setup moves records into site files and merges old archives', () => {
  as('owner@x.org');
  const msg = run('setup()');
  assert(/Done: moved 5 /.test(msg), msg);
  reset();
  const b1 = run('siteBook_("s1", false)'), b2 = run('siteBook_("s2", false)');
  assert(b1 && b2, 'site books exist');
  assert.strictEqual(b1.getName(), 'HATS – Site 1');
  assert.strictEqual(central.getName(), 'HATS – Data', 'the data sheet made under the old name is renamed');
  assert.strictEqual(dataFolder.name, 'HATS', 'and so is its folder');
  // a file still carrying the old name is renamed once, found by ID; a second run changes nothing
  b1.rename('SOTS – Site 1'); run(`regSet_('book','s1','${b1.id}','SOTS – Site 1','')`); env.props.brand = '';
  assert.strictEqual(run('renameToHats_()'), 1); assert.strictEqual(b1.getName(), 'HATS – Site 1');
  reset(); assert.strictEqual(run('siteBook_("s1", false)').id, b1.id, 'same file, found by ID');
  assert.strictEqual(run('renameToHats_()'), 0);
  assert.deepStrictEqual(b1.getSheetByName('Notes Data').rows.slice(1).map(r => r[1]), ['n1', 'n4']);
  assert.strictEqual(b1.getSheetByName('Notes Data').rows[1][6], 'readable', 'readable columns copied by header');
  assert.deepStrictEqual(b2.getSheetByName('Notes Data').rows.slice(1).map(r => r[1]), ['n2']);
  assert.deepStrictEqual(central.getSheetByName('Notes Data').rows.slice(1).map(r => r[1]), ['n3'], 'only the old deleted row stays central');
  assert.strictEqual(b1.getSheetByName('Participants').getLastRow(), 2);
  assert.strictEqual(b2.getSheetByName('Inventory').getLastRow(), 2);
  const a24 = run('archiveBook_("2024", false)');
  assert(a24 && a24.getSheetByName('Notes Data').rows.some(r => r[1] === 'a1'), 'old site archive merged into the yearly archive');
  assert.strictEqual(oldArch.getSheetByName('Notes Data').getLastRow(), 1);
  assert(b1.getSheetByName('Notes Data').prot, 'site tabs carry the edit warning');
  assert.strictEqual(env.triggers.length, 2);
  assert(env.FILES[b1.id].parent.name === 'Site 1' && env.FILES[b1.id].parent.parent.name === 'HATS – Records', 'book sits in its site folder');
  assert.deepStrictEqual(run('siteFolder_("s1")').viewers, ['m1@x.org']);
  assert.deepStrictEqual(run('siteFolder_("s2")').viewers, ['m2@x.org']);
});

t('running setup again changes nothing', () => {
  as('owner@x.org');
  const before = JSON.stringify(Object.keys(env.FILES).length);
  run('setup()');
  assert.strictEqual(JSON.stringify(Object.keys(env.FILES).length), before, 'no new files');
  reset();
  assert.strictEqual(run('siteBook_("s1", false)').getSheetByName('Notes Data').getLastRow(), 3);
  assert.strictEqual(env.triggers.length, 2);
});

let since;
t('a supervisor or manager registers a site device', () => {
  as('m1@x.org');
  run(`registerDevice('${DEV}','s1','Site 1 laptop')`);
  const d = central.getSheetByName('Devices').rows.find(r => r[0] === DEV);
  assert.strictEqual(d[4], 'Active'); assert.strictEqual(d[2], 's1'); assert.strictEqual(d[1], 'DEVL-APTO');
});
t('changes: a site-limited account only gets its site', () => {
  as('f@x.org');
  const r = run('changes(0)');
  const ids = r.docs.map(d => d.id).sort();
  assert(ids.includes('n1') && ids.includes('n4') && ids.includes('p1') && ids.includes('main'), ids.join());
  assert(!ids.includes('n2') && !ids.includes('i1'), 'no Site 3 records: ' + ids.join());
  since = r.ts;
  as('boss@x.org');
  const all = run('changes(0)').docs.map(d => d.id);
  assert(all.includes('n2') && all.includes('i1') && all.includes('a1') === false);
});

t('put writes to the site file and changes() picks it up', () => {
  as('f@x.org');
  run(`put('log-notes','n5',${JSON.stringify(rec('n5', 's1', '2026-11-28'))},${JSON.stringify(JSON.stringify({ Notes: '=SUM(1)' }))})`);
  reset();
  const sh = run('siteBook_("s1", false)').getSheetByName('Notes Data');
  const row = sh.rows.find(r => r[1] === 'n5');
  assert(row, 'saved in site file');
  assert.strictEqual(row[6], "'=SUM(1)", 'formula text neutralised');
  as('f@x.org');
  const r = run(`changes(${since})`);
  assert.deepStrictEqual(r.docs.map(d => d.id), ['n5']);
  as('m2@x.org');
  assert.deepStrictEqual(run(`changes(${since})`).docs.map(d => d.id), [], 'Site 3 manager does not get Site 1 changes');
});

t('a site-limited account cannot write to another site', () => {
  as('f@x.org');
  assert.throws(() => run(`put('log-notes','n6',${JSON.stringify(rec('n6', 's2', '2026-11-28'))},'{}')`), /not set up for that site/);
});

t('editing an entry still in the central sheet moves it to the site file', () => {
  notes.rows.push(['log-notes', 'n7', 260, false, rec('n7', 's2', '2026-02-02'), 'a', 'x', 'https://doc/7', 270]);
  as('m2@x.org');
  run(`put('log-notes','n7',${JSON.stringify(rec('n7', 's2', '2026-02-02', { notes: 'edited' }))},'{}')`);
  reset();
  assert(!central.getSheetByName('Notes Data').rows.some(r => r[1] === 'n7'), 'gone from central');
  const sh = run('siteBook_("s2", false)').getSheetByName('Notes Data');
  assert.strictEqual(sh.rows.filter(r => r[1] === 'n7').length, 1);
});

t('remove marks the row deleted in the site file', () => {
  as('m1@x.org');
  run(`remove('log-notes','n5')`);
  reset();
  const row = run('siteBook_("s1", false)').getSheetByName('Notes Data').rows.find(r => r[1] === 'n5');
  assert.strictEqual(row[3], true);
  as('f@x.org');
  assert(run(`changes(${since})`).docs.some(d => d.id === 'n5' && d.del));
});

t('archive, search and restore use the yearly archive files', () => {
  as('m1@x.org');
  assert.strictEqual(run(`archiveMove('notes',['n1'])`).moved, 1);
  reset();
  assert(!run('siteBook_("s1", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'n1'));
  assert(run('archiveBook_("2025", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'n1' && r[0] === 'arch-notes'));
  as('m1@x.org');
  assert.deepStrictEqual(run(`archiveQuery('notes','s1','','')`).map(d => d.id).sort(), ['a1', 'n1']);
  as('m2@x.org');
  assert.throws(() => run(`archiveQuery('notes','s1','','')`), /not set up/);
  assert.deepStrictEqual(run(`archiveQuery('notes','s2','','')`), []);
  as('m1@x.org');
  assert.strictEqual(run(`archiveRestore('notes',['n1'],'s1','2025')`).restored, 1);
  reset();
  assert(run('siteBook_("s1", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'n1' && r[0] === 'log-notes'));
  assert(!central.getSheetByName('Removed').rows.some(r => r[1] === 'n1'), 'tombstone cleared on restore');
});

t('deleting every data row keeps the sheet valid', () => {
  reset();
  const sh = run('siteBook_("s2", false)').getSheetByName('Inventory');
  sh.extra = 0;
  ctx.__sh = sh;
  run('deleteRowsAt_(__sh, [2])');
  assert.strictEqual(sh.getLastRow(), 1);
});

t('survives a copy of the script (script properties lost): files are found through the Files tab', () => {
  const saved = Object.assign({}, env.props);
  Object.keys(env.props).forEach(k => delete env.props[k]);
  const count = Object.keys(env.FILES).length;
  as('f@x.org');
  run(`put('log-notes','n8',${JSON.stringify(rec('n8', 's1', '2026-11-28'))},'{}')`);
  reset();
  assert.strictEqual(Object.keys(env.FILES).length, count, 'no duplicate files made');
  assert(run('siteBook_("s1", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'n8'));
  Object.assign(env.props, saved, { ts: env.props.ts, tabTs: env.props.tabTs });
});

t('a broken file ID is reconnected by name, not duplicated', () => {
  const files = central.getSheetByName('Files');
  const row = files.rows.find(r => r[0] === 'book' && r[1] === 's1');
  const real = row[2]; row[2] = 'ss-missing';
  as('f@x.org');
  run(`put('log-notes','n9',${JSON.stringify(rec('n9', 's1', '2026-11-28'))},'{}')`);
  assert.strictEqual(files.rows.find(r => r[0] === 'book' && r[1] === 's1')[2], real);
});

t('backups copy every live file and keep the newest 8', () => {
  as('owner@x.org');
  const msg = run('backupNow()');
  assert(/Backed up 5 files/.test(msg), msg); // central, 2 sites, and archives on the first backup of the month
  assert(Object.values(env.FILES).some(f => /backup/.test(f.name())));
});

t('sharing follows the Access tab', () => {
  const acc = central.getSheetByName('Access');
  acc.rows.find(r => r[0] === 'm2@x.org')[1] = 'Supervisor';
  as('owner@x.org');
  run('shareSiteFolders()');
  reset();
  assert.deepStrictEqual(run('siteFolder_("s2")').viewers, [], 'access removed from someone no longer a manager');
});

t('ownership transfer hands over every file and folder', () => {
  as('owner@x.org');
  run('NEW_OWNER = "newowner@x.org"');
  const msg = run('transferOwnership()');
  assert(/^Done/.test(msg), msg);
  reset();
  assert.strictEqual(env.FILES[central.id].owner, 'newowner@x.org');
  assert.strictEqual(env.FILES[run('siteBook_("s1", false)').id].owner, 'newowner@x.org');
  assert.strictEqual(run('rootFolder_()').owner, 'newowner@x.org');
});

t('whoami gives managers their own site sheet links', () => {
  as('m1@x.org');
  const w = run('whoami()');
  assert.deepStrictEqual(Object.keys(w.siteSheets), ['s1']);
  assert.strictEqual(w.sheetUrl, '', 'the central sheet link is for administrators');
  as('boss@x.org');
  assert(run('whoami()').sheetUrl);
});
t('personal facilitator accounts are refused, even on a registered device', () => {
  as('pf@x.org');
  assert.throws(() => run('whoami()'), /personal account/);
  as('someone@x.org'); // matched only by the *@ row
  assert.throws(() => run('changes(0)'), /personal account/);
});
t('a site account on an unregistered device waits for approval', () => {
  as('f@x.org', DEV2);
  assert.throws(() => run('changes(0)'), /DEVICE: This device isn't registered/);
  const row = central.getSheetByName('Devices').rows.find(r => r[0] === DEV2);
  assert.strictEqual(row[4], 'Waiting'); assert.strictEqual(row[2], 's1', 'site guessed from the account'); assert.strictEqual(row[5], 'f@x.org');
  as('f@x.org', '');
  assert.throws(() => run('whoami()'), /DEVICE: This copy of the app is out of date/);
});
t('supervisors and up sign in anywhere; the Devices page lists only their sites', () => {
  as('m2@x.org', '');
  central.getSheetByName('Access').rows.find(r => r[0] === 'm2@x.org')[1] = 'Manager';
  as('m2@x.org', DEV2);
  const r = run('devices()');
  assert.strictEqual(r.me.code, 'DEVP-HONE');
  assert.deepStrictEqual(r.list.map(d => d.id), [], 'Site 3 manager sees no Site 1 devices');
  assert.throws(() => run(`registerDevice('${DEV2}','s1','x')`), /not set up for that site/);
  as('m1@x.org', DEV2);
  assert.deepStrictEqual(run('devices()').list.map(d => d.id).sort(), [DEV, DEV2].sort());
  run(`registerDevice('${DEV2}','s1','Office phone')`);
  as('f@x.org', DEV2);
  assert(run('changes(0)').docs.length > 0, 'approved device works');
});
t('a device for another site, or a revoked device, is refused', () => {
  as('m2@x.org');
  central.getSheetByName('Access').rows.push(['s3dev@x.org', 'Facilitator', 'Site 3', '', 'Yes']);
  as('s3dev@x.org', DEV);
  assert.throws(() => run('changes(0)'), /registered to a different site/);
  as('m1@x.org');
  run(`revokeDevice('${DEV2}')`);
  as('f@x.org', DEV2);
  assert.throws(() => run('changes(0)'), /access was removed/);
  as('f@x.org', DEV2);
  assert.throws(() => run(`devices()`), /access was removed/);
});
t('Devices stays out of the data the app receives', () => {
  as('boss@x.org');
  assert(!run('changes(0)').docs.some(d => String(d.id).startsWith('dev')));
});

// ---- schedule emails ----
const MAILS = []; ctx.MailApp = { sendEmail: o => MAILS.push(o), getRemainingDailyQuota: () => 100 };
t('publishing a pay period emails each scheduled staff member their shifts', () => {
  as('m1@x.org');
  run(`put('sites/s1/staff','st1',${JSON.stringify(JSON.stringify({id:'st1',name:'Sam Lee',email:'sam@x.org',status:'Active'}))})`);
  as('m1@x.org');
  run(`put('sites/s1/staff','st2',${JSON.stringify(JSON.stringify({id:'st2',name:'Ana Diaz',email:'ana@x.org',status:'Active'}))})`);
  as('m1@x.org');
  run(`put('sites/s1/staff','st3',${JSON.stringify(JSON.stringify({id:'st3',name:'Kim Roe',email:'',status:'Active'}))})`);
  const w1 = { id: '2026-11-29', week: '2026-11-29', days: {}, publishedDays: { '2026-11-30': { 0: ['Sam Lee', 'Ana Diaz'], 2: ['Kim Roe', 'Sam Lee'] } }, published: true };
  const w2 = { id: '2026-12-06', week: '2026-12-06', days: {}, publishedDays: { '2026-12-11': { 1: ['Ana Diaz', ''] } }, published: true };
  as('m1@x.org'); run(`put('sites/s1/schedule','2026-11-29',${JSON.stringify(JSON.stringify(w1))})`);
  as('m1@x.org'); run(`put('sites/s1/schedule','2026-12-06',${JSON.stringify(JSON.stringify(w2))})`);
  as('m1@x.org'); const r = run(`emailSchedule('s1','2026-11-29')`);
  assert.deepStrictEqual(r.sent.sort(), ['Ana Diaz', 'Sam Lee']); assert.deepStrictEqual(r.noEmail, ['Kim Roe']);
  const sam = MAILS.find(m => m.to === 'sam@x.org');
  assert(/Monday, November the 30th, Morning shift \(08:00–16:00\), 2026 with Ana Diaz/.test(sam.body), sam.body);
  assert(/Monday, November the 30th, Overnight shift \(00:00–08:00, the night of Sunday into Monday\), 2026 with Kim Roe/.test(sam.body), sam.body);
  assert(/Friday, December the 11th, Evening shift \(16:00–00:00\), 2026 with no shift partner assigned yet/.test(MAILS.find(m => m.to === 'ana@x.org').body));
  assert.strictEqual(sam.replyTo, 'm1@x.org'); assert(/^Your schedule: Site 1, November 29 – December 12, 2026$/.test(sam.subject), sam.subject);
  // republish after a change: only the people whose shifts changed hear about it
  MAILS.length = 0; w2.publishedDays['2026-12-11'][1] = ['Ana Diaz', 'Kim Roe']; w1.publishedDays['2026-11-30'][0] = ['Ana Diaz', ''];
  as('m1@x.org'); run(`put('sites/s1/schedule','2026-11-29',${JSON.stringify(JSON.stringify(w1))})`);
  as('m1@x.org'); run(`put('sites/s1/schedule','2026-12-06',${JSON.stringify(JSON.stringify(w2))})`);
  as('m1@x.org'); const r2 = run(`emailSchedule('s1','2026-11-29')`);
  assert.deepStrictEqual(r2.updated.sort(), ['Ana Diaz', 'Sam Lee']);
  assert(/^Updated schedule/.test(MAILS[0].subject));
  MAILS.length = 0; as('m1@x.org'); const r3 = run(`emailSchedule('s1','2026-11-29')`);
  assert.strictEqual(MAILS.length, 0); assert.deepStrictEqual(r3.unchanged.sort(), ['Ana Diaz', 'Sam Lee']);
  as('m1@x.org'); run(`emailSchedule('s1','2026-11-29',true)`); assert.strictEqual(MAILS.length, 2, 'send again to everyone');
  // someone taken off every shift is told
  MAILS.length = 0; w1.publishedDays = { '2026-11-30': { 0: ['Ana Diaz', ''] } };
  as('m1@x.org'); run(`put('sites/s1/schedule','2026-11-29',${JSON.stringify(JSON.stringify(w1))})`);
  as('m1@x.org'); const r4 = run(`emailSchedule('s1','2026-11-29')`);
  assert.deepStrictEqual(r4.cancelled, ['Sam Lee']); assert(/no longer scheduled/.test(MAILS.find(m => m.to === 'sam@x.org').body));
});
t('only managers of the site can send schedule emails', () => {
  as('m2@x.org'); assert.throws(() => run(`emailSchedule('s1','2026-11-29')`), /not set up for that site/);
  as('f@x.org'); assert.throws(() => run(`emailSchedule('s1','2026-11-29')`), /Only managers/);
});
t('importRecords writes old logs live or straight into the yearly archive, once', () => {
  const item = (id, date, site) => { const d = { id, site: site || 's2', date, notes: 'old note ' + id }; return { id, json: JSON.stringify(d), flat: JSON.stringify({ Date: date, Notes: d.notes, 'Google Doc': 'x' }) }; };
  as('m2@x.org');
  const r = run(`importRecords('notes','s2',${JSON.stringify([item('o1', '2026-11-20'), item('o2', '2026-11-21')])},false)`);
  assert.strictEqual(r.added, 2, JSON.stringify(r));
  as('m2@x.org');
  const a = run(`importRecords('notes','s2',${JSON.stringify([item('o3', '2026-05-01'), item('o4', '2025-12-31'), item('bad', '2026-05-01', 's1')])},true)`);
  assert.strictEqual(a.added, 2); assert.strictEqual(a.invalid, 1, 'an entry for another site is refused');
  reset();
  const live = run('siteBook_("s2", false)').getSheetByName('Notes Data');
  assert(live.rows.some(r => r[1] === 'o1' && r[0] === 'log-notes'));
  assert(!live.rows[0].includes('Google Doc'), 'doc columns are never set by an import');
  assert(run('archiveBook_("2026", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'o3' && r[0] === 'arch-notes'));
  assert(run('archiveBook_("2025", false)').getSheetByName('Notes Data').rows.some(r => r[1] === 'o4'));
  as('m2@x.org');
  assert.deepStrictEqual(run(`archiveQuery('notes','s2','2026-01-01','2026-12-31')`).map(d => d.id).filter(x => /^o/.test(x)), ['o3']);
  as('m2@x.org'); assert(run(`changes(0)`).docs.some(d => d.id === 'o1'), 'live imports reach the app');
  as('m2@x.org'); const again = run(`importRecords('notes','s2',${JSON.stringify([item('o1', '2026-11-20'), item('o3', '2026-05-01')])},false)`);
  assert.strictEqual(again.added + again.skipped, 2); assert.strictEqual(run(`importRecords('notes','s2',${JSON.stringify([item('o1', '2026-11-20')])},false)`).added, 0);
  as('m2@x.org'); assert.strictEqual(run(`importRecords('notes','s2',${JSON.stringify([item('o3', '2026-05-01')])},true)`).skipped, 1, 'archived once only');
  as('m1@x.org'); assert.throws(() => run(`importRecords('notes','s2',[],false)`), /not set up for that site/);
  as('f@x.org'); assert.throws(() => run(`importRecords('notes','s1',[],false)`), /Only managers/);
});
t('the Access and Devices tabs are cached between requests; approving a device applies at once', () => {
  as('m1@x.org'); run('whoami()');
  const acc = central.getSheetByName('Access'); const row = acc.rows.find(r => r[0] === 'pf@x.org'); row[1] = 'Viewer';
  ctx.REQ_EMAIL = 'pf@x.org'; ctx.REQ_DEVICE = { id: DEV, label: 'x' }; // same minute, no reset: still the cached role
  assert.throws(() => run('whoami()'), /personal account/);
  as('pf@x.org'); assert.throws(() => run('whoami()'), /personal account/); row[1] = 'Facilitator';
  const D3 = 'devLaptop0123456789abcdef';
  as('f@x.org', D3); assert.throws(() => run('whoami()'), /DEVICE/);
  ctx.REQ_EMAIL = 'm1@x.org'; run(`registerDevice('${D3}','s1','Office laptop')`);
  ctx.REQ_EMAIL = 'f@x.org'; ctx.REQ_DEVICE = { id: D3, label: 'x' }; // no reset: the approval must not wait for the cache
  assert.strictEqual(run('whoami()').email, 'f@x.org');
});
// ---- classroom use: instructors open their own sites and add students from the app ----
t('classroom: a student needs no approved device and only gets their sites', () => {
  run('CLASSROOM = true');
  as('boss@x.org');
  run(`setPerson('stu1@school.test','Student',['s1'],'Class A')`);
  as('stu1@school.test', 'someNewLaptop000000000000');
  assert.strictEqual(run('whoami()').role, 'Facilitator');
  const docs = run('changes(0)').docs;
  assert(docs.length > 0 && !docs.some(d => d.d && d.d.site === 's2'), 'only site s1 records');
  assert.throws(() => run('people()'), /Only instructors/);
});
t('classroom: an instructor adds and removes students on their own sites only', () => {
  as('m1@x.org');
  assert.throws(() => run(`setPerson('stu2@school.test','Student',['s2'])`), /your own sites/);
  assert.throws(() => run(`setPerson('stu2@school.test','Instructor',['s1'])`), /Only the developer/);
  assert.throws(() => run(`setPerson('stu2@school.test','Student',[])`), /at least one site/);
  assert.throws(() => run(`setPerson('not-an-email','Student',['s1'])`), /not a valid email/);
  assert.throws(() => run(`setPerson('m2@x.org','Student',['s1'])`), /Only the developer can change/);
  run(`setPerson('stu2@school.test','Student',['s1'])`);
  assert.deepStrictEqual(run('people()').list.map(p => p.email).filter(e => /^stu/.test(e)).sort(), ['stu1@school.test', 'stu2@school.test']);
  as('m2@x.org');
  run(`setPerson('stu2@school.test','Student',['s2'])`);          // a second instructor adds the same student to their site
  assert.deepStrictEqual(run('people()').list.filter(p => p.email === 'stu2@school.test')[0].sites, ['s2']);
  as('boss@x.org');
  assert.deepStrictEqual(run('people()').list.filter(p => p.email === 'stu2@school.test')[0].sites.sort(), ['s1', 's2']);
  as('m1@x.org');
  run(`removePerson('stu2@school.test')`);                        // off m1's site, still on m2's
  as('stu2@school.test', 'x');
  assert(!run('changes(0)').docs.some(d => d.d && d.d.site === 's1'));
  as('m2@x.org');
  run(`removePerson('stu2@school.test')`);
  as('stu2@school.test', 'x');
  assert.throws(() => run('whoami()'), /not on the HATS access list/);
});
t('classroom: an instructor opens a new site, gets access to it, and cannot touch other sites', () => {
  as('m1@x.org');
  const cfg1 = JSON.parse(JSON.stringify(run('readConfig_()')));
  cfg1.sites.sNew = { name: 'Lesson 4 care home', kind: 'shelter', setting: 'care', units: [] };
  run(`put('config','main',${JSON.stringify(JSON.stringify(cfg1))})`);
  as('m1@x.org');
  assert(run('allowedIds_(user_())').sNew === true, 'the new site is on the instructor\'s own row');
  run(`setPerson('stu1@school.test','Student',['s1','sNew'])`);
  const cfg2 = JSON.parse(JSON.stringify(run('readConfig_()')));
  cfg2.sites.s2.name = 'Renamed by someone else';
  assert.throws(() => run(`put('config','main',${JSON.stringify(JSON.stringify(cfg2))})`), /not set up for that site/);
  const cfg3 = JSON.parse(JSON.stringify(run('readConfig_()')));
  delete cfg3.sites.sNew;
  assert.throws(() => run(`put('config','main',${JSON.stringify(JSON.stringify(cfg3))})`), /Only the developer can remove a site/);
  run('CLASSROOM = false');
});

// ---- document templates (mock sites and people only) ----
const SET = { transitional: 'bridge_housing', supportive: 'supportive_housing', shelter: 'emergency_shelter', transition: 'transition_house', group: 'group_home',
  care: 'assisted_living', youth: 'youth_residence', halfway: 'halfway_house', treatment: 'treatment_residence' };
const J = o => JSON.stringify(JSON.stringify(o));
const save = (site, id, tpl, caseRef, payload, action, reason) => run(`docSave('${site}','${id}','${tpl}','${caseRef || ''}',${J(payload)},'${action}',${JSON.stringify(reason || '')})`);
const putCfg = fn => { const c = JSON.parse(JSON.stringify(run('readConfig_()'))); fn(c); run(`put('config','main',${J(c)})`); };
const T1 = '2026-01-15T19:10:00-04:00';
t('templates: each of nine site types gets 11 shared forms and its own 2; controlled reviews are off', () => {
  const cat = run('DOC_CATALOG');
  assert.strictEqual(cat.templates.length, 31);
  Object.keys(SET).forEach(k => {
    const ids = run(`docTemplatesFor({setting:'${k}'}).map(function(t){return t.id})`);
    const ext = cat.site_types.find(s => s.id === SET[k]).extension_template_ids;
    assert.strictEqual(ids.length, 13, k);
    assert.deepStrictEqual(ids.filter(i => i[0] !== 'C').sort(), ext.slice().sort(), k);
    assert.deepStrictEqual(ids.filter(i => i[0] === 'C'), ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11'], k);
  });
  assert.deepStrictEqual(run(`docTemplatesFor({name:'Emergency shelter'})`), [], 'a site with no setting gets nothing, whatever its name');
});
t('templates: an unclassified site cannot issue a form, and another site\'s user cannot list or open records', () => {
  as('boss@x.org');
  putCfg(c => { Object.keys(SET).forEach(k => { c.sites['t' + k] = { name: 'TEST-' + k, setting: k, units: [] }; }); c.sites.tnone = { name: 'TEST-unclassified', units: [] }; });
  as('boss@x.org');
  run(`put('sites/tshelter/participants','pp1',${J({ id: 'pp1', name: 'Mock Person', unit: 1, status: 'Active' })})`);
  run(`put('sites/ttransition/participants','pp2',${J({ id: 'pp2', name: 'Mock Person Two', unit: 1, status: 'Active' })})`);
  central.getSheetByName('Access').rows.push(['sup@d.test', 'Supervisor', 'tshelter, ttransition, tcare', ''], ['mgr@d.test', 'Manager', 'tshelter, ttransition, tcare, tyouth', ''], ['other@d.test', 'Manager', 's1', '']);
  as('boss@x.org');
  assert.deepStrictEqual(run(`docList('tnone')`).templates, []);
  assert.throws(() => save('tnone', 'dnone', 'C03', '', {}, 'draft'), /no service setting/);
  as('sup@d.test');
  save('tshelter', 'MOCK-E01-01', 'E01', '', { request_at: T1, placement: 'no_space', alternative_offered: 'Staff provided the approved after-hours referral option' }, 'draft');
  as('other@d.test');
  assert.throws(() => run(`docList('tshelter')`), /not set up for that site/);
  assert.throws(() => save('tshelter', 'MOCK-E01-01', 'E01', '', {}, 'draft'), /not set up for that site/);
  assert.throws(() => save('s1', 'MOCK-E01-01', 'E01', '', {}, 'draft'), /no service setting|not set up/);
});
t('templates: documents never travel with the ordinary sync and cannot be written or deleted around the rules', () => {
  as('boss@x.org');
  assert(!run('changes(0)').docs.some(d => d.c === 'log-docs'), 'not in changes()');
  assert.throws(() => run(`put('log-docs','x1',${J({ site: 'tshelter', site_id: 'tshelter', record_state: 'finalized' })})`), /Documents page/);
  assert.throws(() => run(`remove('log-docs','MOCK-E01-01')`), /not deleted/);
});
t('templates: drafts may be incomplete; finalizing checks required fields, dates, options and references', () => {
  as('sup@d.test');
  save('tshelter', 'd1', 'E01', '', {}, 'draft');
  assert.throws(() => save('tshelter', 'd1', 'E01', '', {}, 'finalize'), /Request date and time is required.*Placement is required/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: '15 Jan 2026', placement: 'assigned' }, 'draft'), /enter a date and time/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'maybe' }, 'draft'), /listed options/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, verified: true }, 'draft'), /not a field on this form/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'assigned' }, 'finalize'), /Bed reference is required/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'no_space' }, 'finalize'), /Alternative offered is required/);
  const r = save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'no_space', alternative_offered: 'Referral given' }, 'finalize');
  assert.strictEqual(r.record_state, 'finalized'); assert.strictEqual(r.case_ref, ''); assert.strictEqual(r.site_type_id_at_creation, 'emergency_shelter');
  assert.throws(() => save('tshelter', 'd2', 'C02', 'nobody', {}, 'draft'), /not on this site's roster/);
  assert.throws(() => save('tshelter', 'd2', 'C02', 'pp2', {}, 'draft'), /not on this site's roster/, 'a person from another site is not a valid reference');
  assert.throws(() => save('tshelter', 'd2', 'C02', '', { topics_reviewed: ['rights'], materials_version: 'v1', receipt_status: 'declined_to_sign' }, 'finalize'), /Choose who this document is about/);
  assert.strictEqual(save('tshelter', 'd2', 'C02', 'pp1', { topics_reviewed: ['rights'], materials_version: 'v1', receipt_status: 'declined_to_sign' }, 'finalize').record_state, 'finalized');
  assert.throws(() => save('tshelter', 'd3', 'C03', 'pp1', {}, 'draft'), /never linked to a person/);
  assert.throws(() => save('tshelter', 'd3', 'B01', '', {}, 'draft'), /not available at this site/);
});
t('templates: access classes are enforced on list, open and save', () => {
  as('sup@d.test');                                  // workplace rules: a supervisor reaches restricted, not highly restricted or clinical
  let l = run(`docList('ttransition')`);
  assert(l.templates.includes('C04') && !l.templates.includes('T01') && !l.templates.includes('T02'));
  assert.throws(() => save('ttransition', 't1', 'T01', 'pp2', {}, 'draft'), /do not have access to this form/);
  assert(!run(`docList('tcare')`).templates.some(i => i[0] === 'A'));
  as('mgr@d.test');
  assert.throws(() => save('ttransition', 't1', 'T01', 'pp2', { allowed_channels: ['none', 'phone'], message_permission: 'none' }, 'finalize'), /cannot be combined/);
  assert.throws(() => save('ttransition', 't1', 'T01', 'pp2', { allowed_channels: ['none'], message_permission: 'neutral_callback' }, 'finalize'), /does not allow this step/);
  assert.throws(() => save('ttransition', 't1', 'T01', 'pp2', { message_permission: 'none' }, 'finalize'), /Allowed channels is required/);
  save('ttransition', 't1', 'T01', 'pp2', { allowed_channels: ['none'], message_permission: 'none', safe_windows: 'MOCK protected detail' }, 'finalize');
  as('sup@d.test');
  l = run(`docList('ttransition')`);
  assert(!JSON.stringify(l).includes('MOCK protected detail'), 'a supervisor never receives the highly restricted record');
  assert.throws(() => save('ttransition', 't1', 'T01', 'pp2', {}, 'amend', 'x'), /do not have access/);
  run('CLASSROOM = true');                           // classroom rules: every form is open to a student, but only at the sites they are allowed into
  central.getSheetByName('Access').rows.push(['stu9@school.test', 'Student', 'ttransition, tcare', '']);
  as('stu9@school.test', 'x');
  l = run(`docList('ttransition')`);
  assert(l.templates.includes('C04') && l.templates.includes('T01') && l.templates.includes('T02') && JSON.stringify(l).includes('MOCK protected detail'));
  assert.strictEqual(run(`docList('tcare')`).templates.filter(i => i[0] === 'A').length, 2);
  assert.strictEqual(save('ttransition', 't2', 'T01', 'pp2', { allowed_channels: ['none'], message_permission: 'none' }, 'finalize').record_state, 'finalized');
  assert.throws(() => run(`docList('tshelter')`), /not set up for that site/, 'a student still cannot reach a site they were not given');
  assert.throws(() => save('tshelter', 't3', 'C03', '', {}, 'draft'), /not set up for that site/);
  run('CLASSROOM = false');
});
t('templates: a finalized document is amended without losing history, and keeps its form after the site type changes', () => {
  as('sup@d.test');
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'waitlist' }, 'finalize'), /not available for this document/);
  assert.throws(() => save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'waitlist' }, 'amend', ''), /reason for the amendment/);
  const a = save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'waitlist' }, 'amend', 'A bed list place was offered');
  assert.strictEqual(a.record_state, 'amended'); assert.strictEqual(a.record_revision, 2);
  assert.strictEqual(a.revisions.length, 1); assert.strictEqual(a.revisions[0].payload.placement, 'no_space'); assert.strictEqual(a.revisions[0].record_state, 'finalized');
  assert.strictEqual(a.amendments[0].by, 'sup@d.test');
  as('boss@x.org');
  putCfg(c => { c.sites.tshelter.setting = 'group'; });
  as('sup@d.test');
  const l = run(`docList('tshelter')`);
  assert.strictEqual(l.siteType, 'group_home');
  const old = l.docs.find(d => d.record_id === 'd1');
  assert(old && old.template_id === 'E01' && old.site_type_id_at_creation === 'emergency_shelter', 'the old record still opens as it was made');
  assert(!l.templates.includes('E01') && l.templates.includes('G02'));
  assert.throws(() => save('tshelter', 'd9', 'E01', '', {}, 'draft'), /not available at this site/);
  assert.strictEqual(save('tshelter', 'd1', 'E01', '', { request_at: T1, placement: 'assigned', bed_reference: 'B-4' }, 'amend', 'Bed assigned').record_revision, 3);
  as('m1@x.org');
  assert.throws(() => putCfg(c => { c.sites.s1.setting = 'youth'; }), /Only administrators can change a site's service setting/);
});
t('templates: controlled reviews need a manager, confirmed attestations and verified rights; nothing is issued', () => {
  as('mgr@d.test');
  assert.throws(() => save('ttransition', 'c12', 'C12', '', {}, 'draft'), /not available at this site/, 'off by default');
  as('boss@x.org');
  putCfg(c => { c.sites.ttransition.docs = { on: ['C12', 'C13'], off: [] }; });
  as('sup@d.test');
  assert(!run(`docList('ttransition')`).templates.includes('C12'), 'supervisors do not reach controlled reviews');
  as('mgr@d.test');
  const base = { nonparticipant_ref: 'REF-1', restricted_area: 'Main entrance', factual_reason: 'Mock reason' };
  assert.throws(() => save('ttransition', 'c12', 'C12', '', base, 'finalize'), /not available for this document/);
  save('ttransition', 'c12', 'C12', '', base, 'submit');
  assert.throws(() => save('ttransition', 'c12', 'C12', '', base, 'review'), /Delegated authority reference is required[\s\S]*person is not participant/);
  const full = Object.assign({ delegated_authority_ref: 'AUTH-1', start_at: T1, end_or_review_at: T1, review_contact: 'Mock contact', exceptions_and_safe_access: 'None' }, base);
  assert.throws(() => save('ttransition', 'c12', 'C12', '', full, 'review'), /must confirm: person is not participant/);
  assert.throws(() => save('ttransition', 'c12', 'C12', '', Object.assign({ person_is_not_participant: true }, full), 'review'), /not a field on this form/, 'a flag sent by the app is not a confirmation');
  ['person_is_not_participant', 'no_applicable_occupancy_or_access_rights', 'delegated_decision_maker'].forEach(k => run(`docVerify('ttransition','c12','${k}')`));
  assert.throws(() => run(`docVerify('ttransition','c12','anything_else')`), /not something this form asks/);
  const done = save('ttransition', 'c12', 'C12', '', full, 'review');
  assert.strictEqual(done.record_state, 'reviewed'); assert.strictEqual(done.reviewed_by, 'mgr@d.test');
  const c13 = { occupancy_basis: 'program_placement', current_right_of_access: 'active', separation_summary: 'Mock summary', access_restriction_status: 'approved_instrument_verified',
    decision_maker: 'Mock manager', authority_and_evidence_ref: 'AUTH-2', manager_review: 'Reviewed', approved_restriction_instrument_ref: 'INS-1', proposed_restriction_scope: 'Mock scope', restriction_end_or_review_at: T1 };
  save('ttransition', 'c13', 'C13', 'pp2', c13, 'submit');
  ['restriction_authorized_under_applicable_arrangement', 'current_access_rights_ended'].forEach(k => run(`docVerify('ttransition','c13','${k}')`));
  assert.throws(() => save('ttransition', 'c13', 'C13', 'pp2', c13, 'review'), /Current right of access: the current answer does not allow this step/, 'active rights block the restriction');
  assert.throws(() => save('ttransition', 'c13', 'C13', 'pp2', Object.assign({}, c13, { current_right_of_access: 'unknown' }), 'review'), /does not allow this step/, 'unknown rights block the review');
  assert.strictEqual(save('ttransition', 'c13', 'C13', 'pp2', Object.assign({}, c13, { current_right_of_access: 'ended_verified' }), 'review').record_state, 'reviewed');
  assert.strictEqual(run(`docOutput(docTemplate('C13'))`), 'disabled'); assert.strictEqual(run(`docOutput(docTemplate('T01'))`), 'disabled'); assert.strictEqual(run(`docOutput(docTemplate('C04'))`), 'internal_redacted_only');
  const sheetRow = env.FILES[run(`siteBook_('ttransition', false)`).id];
  assert(!MAILS.some(m => /C12|C13|restriction/i.test(JSON.stringify(m))), 'no message is sent by any document step');
});

// ---- roles: Developer at the top; in classroom mode an Administrator is an instructor ----
t('roles: the developer sees everything and the background files; an instructor is an Administrator limited to their own sites', () => {
  run('CLASSROOM = true');
  as('owner@x.org');
  let w = run('whoami()');
  assert.strictEqual(w.role, 'Developer'); assert(w.sheetUrl && w.recordsUrl, 'the developer gets the background files');
  run(`setPerson('teach@school.test','Instructor',['s1'],'Instructor')`);
  assert.strictEqual(central.getSheetByName('Access').rows.find(r => r[0] === 'teach@school.test')[1], 'Administrator');
  assert(run('people()').list.some(p => p.email === 'm2@x.org'), 'the developer sees every account');
  as('teach@school.test', 'x');
  w = run('whoami()');
  assert.strictEqual(w.role, 'Administrator');
  assert(!w.sheetUrl && !w.recordsUrl && !Object.keys(w.siteSheets).length && !Object.keys(w.siteFolders).length, 'an instructor gets no background files');
  assert(!run('changes(0)').docs.some(d => d.d && d.d.site === 's2'), 'only their own site');
  run(`setPerson('stu7@school.test','Student',['s1'])`);
  assert.throws(() => run(`setPerson('stu7@school.test','Student',['s2'])`), /your own sites/);
  assert.throws(() => run(`setPerson('other@school.test','Instructor',['s1'])`), /Only the developer/);
  assert.throws(() => run(`setPerson('other@school.test','Developer',['s1'])`), /Only the developer/);
  assert.throws(() => run(`removePerson('m2@x.org')`), /Only the developer/);
  assert(!run('people()').list.some(p => p.email === 'm2@x.org' || p.email === 'boss@x.org'), 'an instructor sees only people on their own sites');
  const c = JSON.parse(JSON.stringify(run('readConfig_()'))); delete c.sites.s2;
  assert.throws(() => run(`put('config','main',${J(c)})`), /Only the developer can remove a site|not set up/);
  as('boss@x.org');
  assert(!run('whoami()').sheetUrl, 'an Administrator row is not a developer in classroom mode');
  run('CLASSROOM = false');
  as('boss@x.org');
  assert(run('whoami()').sheetUrl, 'workplace mode is unchanged: administrators keep the data sheet link');
  as('owner@x.org'); run(`removePerson('teach@school.test')`); run(`removePerson('stu7@school.test')`);
});

// ---- class exercises: assignments, live progress, hand-in and marking ----
run('CLASSROOM = true');
as('owner@x.org');
run(`setPerson('teach@school.test','Instructor',['s1'],'Instructor')`);
run(`setPerson('teach2@school.test','Instructor',['s2'],'Instructor')`);
as('teach@school.test', 'x');
run(`setPerson('stu1@school.test','Student',['s1'])`); run(`setPerson('stu2@school.test','Student',['s1'])`); run(`setPerson('view@school.test','Viewer',['s1'])`);
const AS = 'as_abc12345', R1 = 'SOTS-AAAA1111', R2 = 'HATS-BBBB2222'; // R1 is an attempt started before the rename; both forms are accepted
const body = (id, pad) => JSON.stringify({ type: /^HATS/.test(id) ? 'hats-submission' : 'sots-submission', v: 1, exercise: { id: 'ps-wellness-choice' }, run: { id, learner: 'Stu' }, data: { rec: { notes: [{ id: 'n', text: '=SUM(1) -5 +3 @x ' + 'y'.repeat(pad || 0) }] } } });

t('exercises: only an instructor of the site can assign; students see open assignments', () => {
  as('stu1@school.test', 'x');
  assert.throws(() => run(`exAssign('s1','${AS}',${J({ ex: 'ps-wellness-choice', title: 'A declined check-in', pace: 'led', open: true })})`), /Only an instructor/);
  as('teach2@school.test', 'x');
  assert.throws(() => run(`exAssign('s1','${AS}',${J({ ex: 'ps-wellness-choice', open: true })})`), /not set up for that site/);
  as('teach@school.test', 'x');
  assert.throws(() => run(`exAssign('s1','bad id',${J({ ex: 'ps-wellness-choice' })})`), /Invalid assignment/);
  assert.throws(() => run(`exAssign('s1','${AS}',${J({ ex: '<script>' })})`), /Choose an exercise/);
  const a = run(`exAssign('s1','${AS}',${J({ ex: 'ps-wellness-choice', title: 'A declined check-in', pace: 'led', due: '2026-12-15', note: 'Pairs', open: true, by: 'someone@else', released: 0 })})`);
  assert.strictEqual(a.by, 'teach@school.test'); assert.strictEqual(a.pace, 'led');
  as('stu1@school.test', 'x');
  const l = run(`exList('')`);
  assert.strictEqual(l.sites.s1.assigns.length, 1); assert.strictEqual(l.sites.s1.inst, false); assert(!l.sites.s2);
  as('view@school.test', 'x');
  assert.throws(() => run(`exList('')`), /view-only/);
});

t('exercises: progress is per learner, and a led class gets the events the instructor releases', () => {
  as('stu1@school.test', 'x');
  let s = run(`exPulse('s1','${AS}','${R1}',${J({ learner: 'Stu One', attempt: 1, mode: 'led', rel: 1, dec: 0, startedAt: '2026-12-08T14:00:00.000Z' })})`);
  assert.deepStrictEqual(s, { released: 0, open: true, pace: 'led' });
  assert.throws(() => run(`exPulse('s1','as_missing99','${R1}','{}')`), /assignment was not found/);
  assert.throws(() => run(`exPulse('s1','${AS}','n1','{}')`), /Invalid attempt/);
  as('stu2@school.test', 'x');
  assert.throws(() => run(`exPulse('s1','${AS}','${R1}',${J({ learner: 'Stu Two' })})`), /belongs to someone else/);
  run(`exPulse('s1','${AS}','${R2}',${J({ learner: 'Stu Two', attempt: 1, rel: 1 })})`);
  assert.strictEqual(run(`exList('s1')`).sites.s1.runs.length, 1, 'a learner sees only their own attempt');
  as('teach@school.test', 'x');
  const l = run(`exList('s1')`).sites.s1;
  assert.strictEqual(l.runs.length, 2); assert.strictEqual(l.runs.find(r => r.id === R1).by, 'stu1@school.test');
  run(`exAssign('s1','${AS}',${J({ ex: 'something-else', title: 'A declined check-in', pace: 'led', open: true, released: 3 })})`);
  as('stu1@school.test', 'x');
  s = run(`exPulse('s1','${AS}','${R1}',${J({ learner: 'Stu One', attempt: 1, rel: 3, dec: 2 })})`);
  assert.strictEqual(s.released, 3);
  assert.strictEqual(run(`exList('s1')`).sites.s1.assigns[0].ex, 'ps-wellness-choice', 'the exercise of an assignment cannot be swapped');
  assert(!run('changes(0)').docs.some(d => d.c === 'log-exwork'), 'exercise work never travels with the site records');
  assert.throws(() => run(`put('log-exwork','${R1}',${J({ id: R1, site: 's1', kind: 'run', by: 'stu1@school.test' })})`), /Exercises page/);
  as('teach@school.test', 'x');
  assert.throws(() => run(`remove('log-exwork','${R1}')`), /not deleted/);
});

t('exercises: a hand-in is kept whole, only its owner and the instructor can open it', () => {
  as('stu1@school.test', 'x');
  const big = body(R1, 120000);
  assert.throws(() => run(`exSubmit('s1','${AS}','${R1}','{}',${J({ type: 'other' }).replace(/^"|"$/g, m => m)})`), /could not be read/);
  assert.throws(() => run(`exSubmit('s1','${AS}','${R1}','{}',${JSON.stringify(body(R2))})`), /could not be read/);
  assert.throws(() => run(`exSubmit('s1','${AS}','${R1}','{}',${JSON.stringify('x'.repeat(900001))})`), /too large/);
  ctx.BIG = big;
  run(`exSubmit('s1','${AS}','${R1}',${J({ learner: 'Stu One', attempt: 1, rel: 5, dec: 2, talk: 1, wrote: 4, endedAt: '2026-12-08T14:28:00.000Z' })},BIG)`);
  const o = run(`exOpen('s1','${R1}')`);
  assert.strictEqual(o.body, big, 'the submission comes back exactly as sent, across several cells');
  assert.strictEqual(o.run.sub.parts, 3);
  assert.deepStrictEqual(run(`exPulse('s1','${AS}','${R1}',${J({ learner: 'Changed', rel: 1 })})`), { released: 3, open: true, pace: 'led' });
  assert.strictEqual(run(`exList('s1')`).sites.s1.runs[0].learner, 'Stu One', 'progress is final after hand-in');
  as('stu2@school.test', 'x');
  assert.throws(() => run(`exOpen('s1','${R1}')`), /not found/);
  assert.throws(() => run(`exOpen('s1','${R2}')`), /not been handed in/);
  as('teach2@school.test', 'x');
  assert.throws(() => run(`exOpen('s1','${R1}')`), /not set up for that site/);
  as('teach@school.test', 'x');
  assert.strictEqual(run(`exOpen('s1','${R1}')`).body, big);
});

t('exercises: a mark is hidden from the learner until it is returned, then the attempt is locked', () => {
  as('stu1@school.test', 'x');
  assert.throws(() => run(`exMark('s1','${R1}',${J({ scores: { noticed: 3 } })})`), /Only an instructor/);
  as('teach@school.test', 'x');
  assert.throws(() => run(`exMark('s1','${R2}',${J({ scores: { noticed: 3 } })})`), /not been handed in/);
  let d = run(`exMark('s1','${R1}',${J({ scores: { noticed: 3, privacy: 2, owned: 9, 'bad key': 1, handoff: 1.5 }, comments: { noticed: 'Saw the gap' }, overall: 'Good start', returned: false, by: 'x' })})`);
  assert.deepStrictEqual(d.mark.scores, { noticed: 3, privacy: 2 }); assert.strictEqual(d.mark.by, 'teach@school.test');
  as('stu1@school.test', 'x');
  assert(!run(`exList('s1')`).sites.s1.runs[0].mark, 'an unreturned mark is not sent to the learner');
  assert(!run(`exOpen('s1','${R1}')`).run.mark);
  ctx.BIG = body(R1);
  run(`exSubmit('s1','${AS}','${R1}',${J({ learner: 'Stu One', attempt: 1 })},BIG)`);   // may still be replaced before it is returned
  as('teach@school.test', 'x');
  assert.strictEqual(run(`exOpen('s1','${R1}')`).body, body(R1), 'a replaced submission leaves no pieces of the old one');
  run(`exMark('s1','${R1}',${J({ scores: { noticed: 3, privacy: 2 }, overall: 'Good start', returned: true })})`);
  as('stu1@school.test', 'x');
  assert.strictEqual(run(`exOpen('s1','${R1}')`).run.mark.overall, 'Good start');
  assert.throws(() => run(`exSubmit('s1','${AS}','${R1}','{}',BIG)`), /already been marked/);
  as('teach@school.test', 'x');
  run(`exAssign('s1','${AS}',${J({ ex: 'ps-wellness-choice', title: 'A declined check-in', pace: 'led', open: false, released: 3 })})`);
  as('stu2@school.test', 'x');
  ctx.BIG = body(R2);
  run(`exSubmit('s1','${AS}','${R2}',${J({ learner: 'Stu Two' })},BIG)`);   // started before it closed, so it may still be handed in
  assert.throws(() => run(`exPulse('s1','${AS}','SOTS-CCCC3333','{}')`), /closed/);
  assert.strictEqual(run(`exList('')`).sites.s1.assigns.length, 1, 'a closed assignment stays listed for a learner who has an attempt in it');
  as('owner@x.org');
  const sh = run(`exSheet_('s1', false)`), head = sh.rows[0];
  assert.strictEqual(sh.rows.find(r => r[1] === R1)[head.indexOf('Score')], 5);
  ['teach@school.test', 'teach2@school.test', 'stu1@school.test', 'stu2@school.test', 'view@school.test'].forEach(e => run(`removePerson('${e}')`));
  run('CLASSROOM = false');
});

// ---- sessions for the Windows program ----
const PC = 'pcProgram0123456789abcdef', PC2 = 'pcOther00123456789abcdef';
const viaSession = (token, dev) => { reset(); ctx.REQ_DEVICE = { id: dev, label: 'Windows · HATS program' }; ctx.REQ_EMAIL = run(`verifyToken_(${JSON.stringify(token)})`); };
const sessTab = () => central.getSheetByName('Sessions').rows.slice(1).filter(r => r[0]);
t('program session: started with a Google sign-in, kept as a fingerprint, and tied to its device', () => {
  as('m1@x.org', PC);
  const s = run('deskSession()');
  assert(/^hs1\.[a-f0-9]{96}$/.test(s.token) && s.exp > Date.now() + 29 * 86400000 && s.exp < Date.now() + 31 * 86400000);
  assert.strictEqual(sessTab().length, 1);
  assert(!JSON.stringify(sessTab()).includes(s.token.slice(4)), 'the session itself is not written to the sheet');
  viaSession(s.token, PC);
  assert.strictEqual(ctx.REQ_EMAIL, 'm1@x.org');
  assert.strictEqual(run('whoami()').role, 'Manager', 'the Access tab still decides what the account may do');
  assert.throws(() => run('deskSession()'), /Sign in with Google/, 'a session cannot start another session');
  assert.throws(() => viaSession(s.token, PC2), /sign-in has ended/, 'copied to another device, it does not work');
  assert.throws(() => viaSession('hs1.' + 'a'.repeat(96), PC), /sign-in has ended/);
  assert.throws(() => viaSession('hs1.short', PC), /sign-in has ended/);
});
t('program session: signing in again replaces it, signing out ends it, and it runs out', () => {
  as('m1@x.org', PC); const a = run('deskSession()');
  assert.strictEqual(sessTab().length, 1, 'one session for this account on this device');
  as('m1@x.org', PC); const b = run('deskSession()');
  assert.strictEqual(sessTab().length, 1);
  assert.throws(() => viaSession(a.token, PC), /sign-in has ended/);
  viaSession(b.token, PC);
  assert.strictEqual(run('endSession()'), true);
  assert.strictEqual(sessTab().length, 0);
  assert.throws(() => viaSession(b.token, PC), /sign-in has ended/);
  as('m1@x.org', PC); const c = run('deskSession()');
  central.getSheetByName('Sessions').rows.find(r => r[1] === 'm1@x.org')[5] = new Date(Date.now() - 1000);
  assert.throws(() => viaSession(c.token, PC), /sign-in has ended/, 'past its end date');
  as('m2@x.org', PC2); run('deskSession()');
  assert.deepStrictEqual(sessTab().map(r => r[1]), ['m2@x.org'], 'ended sessions are cleared when the next one starts');
  as('m2@x.org', PC2); assert.strictEqual(run('endSession()'), false, 'a Google sign-in has no session to end');
});
t('program session: only accounts on the access list get one, at most five each, and the tab never reaches the app', () => {
  as('stranger@elsewhere.test', PC);
  assert.throws(() => run('deskSession()'), /not on the HATS access list/);
  as('pf@x.org', PC);
  assert.throws(() => run('deskSession()'), /personal account/, 'workplace rules for staff devices still apply');
  as('m1@x.org', '');
  assert.throws(() => run('deskSession()'), /out of date/);
  for (let i = 0; i < 7; i++) { as('m1@x.org', 'pcNumber' + i + '0123456789abcdef'); run('deskSession()'); }
  assert.strictEqual(sessTab().filter(r => r[1] === 'm1@x.org').length, 5);
  assert(!sessTab().some(r => r[2] === 'pcNumber00123456789abcdef'), 'the oldest was ended');
  as('boss@x.org');
  assert(!JSON.stringify(run('changes(0)')).includes('pcNumber6'), 'Sessions stays on the server');
  central.getSheetByName('Sessions').rows.splice(1);
});

console.log(ok + ' tests passed');
