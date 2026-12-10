'use strict';
/* Sign-in for the Windows program.

   Google does not allow its sign-in inside a program's own window. So the program opens the class copy in the person's
   normal browser, they sign in with Google there, and that page hands the sign-in back to this program:

     1. start() listens on this computer only (127.0.0.1, a free port) and makes a one-time code.
     2. The browser opens  <class copy>?desktop=<port>#<code>.  The page asks Google for a sign-in that carries the code.
     3. The page sends the browser to  http://127.0.0.1:<port>/#<code>.<sign-in>.  Everything after # stays in the
        browser; the small page served here reads it and posts it back to this program.
     4. The program checks the code, and that the sign-in carries the same code, then stops listening.

   The sign-in is then swapped with the HATS server for the program's own session (see deskSession in server/Code.gs),
   which is what checks that the sign-in is genuine. Nothing here needs Electron, so tests/desktop/signin.test.js runs it
   with plain Node. */
const http = require('http'), crypto = require('crypto');

const WAIT_MS = 10 * 60 * 1000;
const b64json = s => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

function page(nonce) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HATS sign-in</title>
<style>body{font:16px/1.5 system-ui,"Segoe UI",sans-serif;background:#f8f4e9;color:#1d2b33;display:grid;place-items:center;min-height:100vh;margin:0}
main{background:#fff;border:1px solid #ded5c2;border-radius:14px;padding:28px 32px;max-width:440px;margin:16px;text-align:center}h1{font-size:20px;margin:0 0 8px;color:#00506b}p{margin:0}</style></head>
<body><main><h1 id="h">Finishing sign-in</h1><p id="p" role="status">One moment.</p></main>
<script nonce="${nonce}">(function(){var v=location.hash.slice(1);try{history.replaceState(null,'','/')}catch(e){}
var H=document.getElementById('h'),P=document.getElementById('p');function say(a,b){H.textContent=a;P.textContent=b}
var again='Go back to the HATS program and choose Sign in with Google again.';
if(!v){say('Nothing to finish here',again);return}
fetch('/t',{method:'POST',headers:{'Content-Type':'text/plain'},body:v}).then(function(r){
if(r.ok)say('You are signed in','Go back to the HATS program. You can close this tab.');else say('The sign-in did not finish',again)})
.catch(function(){say('The sign-in did not finish',again)})})();</script></body></html>`;
}

/** Starts one sign-in. open(url) shows the address in the person's browser. Returns { done, cancel }:
    done resolves to { ok: true, token } or { ok: false, code, message }, and never rejects. */
function start(appUrl, open) {
  const code = crypto.randomBytes(32).toString('base64url'), nonce = crypto.randomBytes(16).toString('base64');
  let port = 0, settled = false, timer = null, finish;
  const done = new Promise(res => { finish = res; });
  const server = http.createServer((req, res) => {
    const origin = 'http://127.0.0.1:' + port;
    const send = (status, type, body) => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` });
      res.end(body);
    };
    if (req.headers.host !== '127.0.0.1:' + port) return send(403, 'text/plain', 'Not allowed');       // only this computer, by its own address
    if (req.method === 'GET' && req.url === '/') return send(200, 'text/html; charset=utf-8', page(nonce));
    if (req.method !== 'POST' || req.url !== '/t') return send(404, 'text/plain', 'Not found');
    if (req.headers.origin !== origin) return send(403, 'text/plain', 'Not allowed');                  // only the page served above may post
    let body = '', over = false;
    req.setEncoding('utf8');
    req.on('data', c => { body += c; if (body.length > 8192) { over = true; req.destroy(); } });
    req.on('end', () => {
      if (over) return;
      const dot = body.indexOf('.'), got = body.slice(0, dot), token = body.slice(dot + 1);
      let ok = dot > 0 && same(got, code) && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
      if (ok) { try { const p = b64json(token.split('.')[1]); ok = same(p.nonce || '', code) && Number(p.exp) * 1000 > Date.now(); } catch (e) { ok = false; } }
      if (!ok) return send(400, 'text/plain', 'Not accepted');
      send(204, 'text/plain', '');
      end({ ok: true, token });
    });
  });
  function end(result) {
    if (settled) return; settled = true;
    clearTimeout(timer);
    setTimeout(() => { try { server.close(); server.closeAllConnections && server.closeAllConnections(); } catch (e) {} }, 250);   // let the last answer leave first
    finish(result);
  }
  server.on('error', () => end({ ok: false, code: 'listen', message: 'The program could not start the sign-in on this computer. Try again.' }));
  server.listen(0, '127.0.0.1', () => {
    port = server.address().port;
    timer = setTimeout(() => end({ ok: false, code: 'timeout', message: 'The sign-in was not finished in time. Choose Sign in with Google to try again.' }), WAIT_MS);
    Promise.resolve().then(() => open(appUrl + '?desktop=' + port + '#' + code))
      .catch(() => end({ ok: false, code: 'browser', message: 'The program could not open your browser. Try again.' }));
  });
  return { done, cancel: () => end({ ok: false, code: 'replaced', message: 'A newer sign-in was started.' }) };
}

module.exports = { start };
