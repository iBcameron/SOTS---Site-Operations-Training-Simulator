/* A stand-in for the Apps Script server, for trying the class copy on this computer only.
   It runs the real server/Code.gs against the in-memory Google mock used by the server tests.
   Sign-in is faked: the "token" is the text  test:<email>. Nothing here is real, and nothing is kept after it stops.

     node tests/app/classmock.js            (listens on http://127.0.0.1:8767)

   Accounts: owner@class.test (developer), teach@class.test (instructor), stu1@class.test and stu2@class.test (students),
   all on one site, "Training Site (class)". */
const vm = require('vm'), fs = require('fs'), path = require('path'), http = require('http');
const env = require('../server/gasmock.js');
const dir = path.join(__dirname, '..', '..', 'server');
const ctx = vm.createContext(Object.assign({}, env.globals));
vm.runInContext(fs.readFileSync(path.join(dir, 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
if (fs.existsSync(path.join(dir, 'Templates.gs'))) vm.runInContext(fs.readFileSync(path.join(dir, 'Templates.gs'), 'utf8'), ctx, { filename: 'Templates.gs' });
const run = code => vm.runInContext(code, ctx);
const fresh = () => run("REG_ = null; BOOK_ = {}; CacheService.getScriptCache().remove('tab_access'); CacheService.getScriptCache().remove('tab_devices'); CacheService.getScriptCache().remove('tab_sessions');");
ctx.ContentService = { createTextOutput: s => ({ setMimeType() { return this; }, getContent: () => s }), MimeType: { JSON: 'json' } };
// A program session (hs1.…) goes through the real check. A made-up Google sign-in (a token in three parts whose middle part
// names a class.test email) stands in for the sign-in the Windows program gets from the browser.
ctx.verifyToken_ = t => { t = String(t || ''); if (t.indexOf('hs1.') === 0) return run('sessionEmail_')(t);
  let m = /^test:([a-z0-9.]+@class\.test)$/.exec(t);
  if (!m && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t)) { try { m = /^()([a-z0-9.]+@class\.test)$/.exec(JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).email); if (m) m = [0, m[2]]; } catch (e) {} }
  if (!m) throw new Error('AUTH: Sign in to continue.'); return m[1]; };

const central = new env.Spreadsheet('SOTS – Data');
env.FILES[central.id].moveTo(env.ROOT.createFolder('SOTS'));
env.setActive(central); env.setOwner('owner@class.test');
const F = ['Collection', 'ID', 'Server Updated', 'Deleted', 'Record (JSON)', 'Saved By'];
const sheet = (name, rows) => { const s = central.insertSheet(name); s.rows = rows; s.frozen = 1; return s; };
sheet('Access', [['Email', 'Role', 'Sites', 'Notes'], ['teach@class.test', 'Administrator', 'c1', ''], ['stu1@class.test', 'Facilitator', 'c1', ''], ['stu2@class.test', 'Facilitator', 'c1', '']]);
const cfg = JSON.parse(process.env.SOTS_CFG || 'null') || { sites: { c1: { name: 'Training Site (class)', n: 12, setting: 'supportive' } } };
sheet('Setup', [F.slice(), ['config', 'main', 100, false, JSON.stringify(cfg), 'owner@class.test']]);
env.props.ts = '100';
ctx.REQ_EMAIL = 'owner@class.test'; ctx.REQ_DEVICE = { id: '', label: '' };
console.log('setup:', run('setup()'));

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'POST') { res.end('SOTS class mock'); return; }
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    fresh();
    const out = ctx.doPost({ postData: { contents: body } });
    res.setHeader('Content-Type', 'application/json'); res.end(out.getContent ? out.getContent() : String(out.content || out));
  });
}).listen(8767, '127.0.0.1', () => console.log('class mock on http://127.0.0.1:8767'));
