// The Windows program's sign-in hand-off (desktop/signin.js), run with plain Node: no Electron, no browser, no Google.
// Run: node tests/desktop/signin.test.js
const assert = require('assert'), http = require('http'), path = require('path');
const signin = require(path.join(__dirname, '..', '..', 'desktop', 'signin.js'));
const APP = 'https://class.example/live/';
const jwt = (payload) => ['{"alg":"none"}', JSON.stringify(payload), 'sig'].map(s => Buffer.from(s).toString('base64url')).join('.');
const ask = (port, method, pathName, headers, body) => new Promise((res, rej) => {
  const r = http.request({ host: '127.0.0.1', port, method, path: pathName, headers }, x => { let b = ''; x.on('data', c => b += c); x.on('end', () => res({ status: x.statusCode, body: b, headers: x.headers })); });
  r.on('error', rej); if (body) r.write(body); r.end();
});
const begin = () => new Promise(res => { const s = signin.start(APP, url => res({ s, url: new URL(url) })); });
const soon = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('still waiting'), ms))]);
let ok = 0; const t = async (name, fn) => { await fn(); ok++; console.log('ok -', name); };

(async () => {
  await t('opens the class copy with a port and a one-time code, and listens on this computer only', async () => {
    const { s, url } = await begin();
    assert.strictEqual(url.origin + url.pathname, APP);
    const port = +url.searchParams.get('desktop'), code = url.hash.slice(1);
    assert(port >= 1024 && port <= 65535 && /^[A-Za-z0-9_-]{43}$/.test(code));
    const page = await ask(port, 'GET', '/', { host: '127.0.0.1:' + port });
    assert.strictEqual(page.status, 200); assert(/Finishing sign-in/.test(page.body) && !page.body.includes(code), 'the page does not carry the code');
    assert(/default-src 'none'/.test(page.headers['content-security-policy']));
    assert.strictEqual((await ask(port, 'GET', '/', { host: 'evil.example:' + port })).status, 403, 'another name for this computer is refused');
    assert.strictEqual((await ask(port, 'GET', '/other', { host: '127.0.0.1:' + port })).status, 404);
    s.cancel(); assert.strictEqual((await s.done).code, 'replaced');
  });
  await t('accepts the sign-in only with the right code, from its own page, carrying the same code', async () => {
    const { s, url } = await begin(); const port = +url.searchParams.get('desktop'), code = url.hash.slice(1);
    const h = { host: '127.0.0.1:' + port, origin: 'http://127.0.0.1:' + port, 'content-type': 'text/plain' }, exp = Math.floor(Date.now() / 1000) + 3000;
    const good = jwt({ email: 'stu1@class.test', nonce: code, exp });
    assert.strictEqual((await ask(port, 'POST', '/t', h, 'wrong'.repeat(9) + '.' + good)).status, 400, 'wrong code');
    assert.strictEqual((await ask(port, 'POST', '/t', h, code + '.' + jwt({ email: 'x@y.test', nonce: 'someone-elses', exp }))).status, 400, 'a sign-in made for another request');
    assert.strictEqual((await ask(port, 'POST', '/t', h, code + '.' + jwt({ email: 'x@y.test', nonce: code, exp: 1 }))).status, 400, 'an old sign-in');
    assert.strictEqual((await ask(port, 'POST', '/t', h, code + '.not-a-sign-in')).status, 400);
    assert.strictEqual((await ask(port, 'POST', '/t', Object.assign({}, h, { origin: 'https://evil.example' }), code + '.' + good)).status, 403, 'another site cannot post');
    assert.strictEqual((await ask(port, 'POST', '/t', { host: h.host }, code + '.' + good)).status, 403, 'nor can a request with no origin');
    assert.strictEqual(await soon(s.done, 50), 'still waiting', 'none of those finished the sign-in');
    assert.strictEqual((await ask(port, 'POST', '/t', h, code + '.' + good)).status, 204);
    const r = await s.done; assert.strictEqual(r.ok, true); assert.strictEqual(r.token, good);
    await new Promise(r => setTimeout(r, 500));
    await assert.rejects(ask(port, 'GET', '/', { host: h.host }), 'it stops listening once the sign-in is in');
  });
  await t('a browser that will not open ends the sign-in with a plain message', async () => {
    const s = signin.start(APP, () => Promise.reject(new Error('no browser')));
    const r = await s.done; assert.strictEqual(r.ok, false); assert.strictEqual(r.code, 'browser'); assert(/could not open your browser/.test(r.message));
  });
  console.log(ok + ' tests passed');
})().catch(e => { console.error('FAIL -', e && e.stack || e); process.exit(1); });
