'use strict';
/* Human-Services Applied-Training Simulator for Windows.

   The program is a window onto the class copy of the app (the address in package.json), which signs in and syncs to
   the class's Google Sheets through the HATS server exactly as it does in a browser. What the program adds:
     - it fills the screen with no window frame (or runs in an ordinary window, chosen on the app's Settings page);
       the app draws its own Minimize and Close buttons when there is no frame;
     - its own icon and Start menu entry, with no browser around it and no menu bar: Settings, Help & Support
       and Print are pages and buttons in the app itself, and the usual hotkeys still work (see hotkeys below);
     - it keeps working without a connection after the first run (the app's own offline copy and its queue of unsent entries);
     - sign-in through the normal browser (signin.js), and a session kept in Windows' protected storage;
     - new versions of the app arrive by themselves, the same way they do in a browser.
   The page in the window is treated as a web page: it runs in a sandbox, cannot reach this computer's files, and can
   ask the program for only the few things listed in preload.js. Anything that is not the class copy opens in the
   normal browser instead of in this window. */
const { app, BrowserWindow, Menu, ipcMain, shell, safeStorage, session, dialog } = require('electron');
/* HATS.exe --self-check starts the program without showing it, and exits with 0 once its window has tried to load the
   app, or with 1 on any start-up error (which would otherwise sit in an error box). The installer build runs this on
   the packaged program, so a program that cannot start is never published. It must stay above everything else here. */
const SELF_CHECK = process.argv.includes('--self-check');
if (SELF_CHECK) {
  const fail = (title, detail) => { try { console.error('HATS self-check failed:', title, detail || ''); } catch (e) {} process.exit(1); };
  dialog.showErrorBox = fail;
  process.on('uncaughtException', e => fail('error', e && e.stack || e));
  process.on('unhandledRejection', e => fail('error', e && e.stack || e));
  setTimeout(() => fail('timeout', 'the window did not try to load within 60 seconds'), 60000);
}
const fs = require('fs'), path = require('path');
/* Only the "hats" section and the version are read from package.json: the installer build removes its "build" section. */
const pkg = require('./package.json');
const signin = require('./signin.js');

const NAME = 'Human-Services Applied-Training Simulator';
/* While developing, HATS_DEV_URL points the window at a local test copy. An installed program always uses its own address. */
const APP_URL = (!app.isPackaged && process.env.HATS_DEV_URL) || pkg.hats.appUrl;
const OFFLINE = path.join(__dirname, 'offline.html');
let win = null, pending = null;

const inApp = url => typeof url === 'string' && url.startsWith(APP_URL);
const isOffline = url => { try { const u = new URL(url); return u.protocol === 'file:' && path.resolve(decodeURIComponent(u.pathname).replace(/^\/(?=[A-Za-z]:)/, '')) === path.resolve(OFFLINE); } catch (e) { return false; } };
/* A request from the page counts only when it comes from the window's own top page and that page is the class copy. */
/* The class copy, or the program's own "no connection" page: both may ask for the window to be minimized or closed. */
const fromShell = e => fromApp(e) || !!(win && e.sender === win.webContents && e.senderFrame && e.senderFrame === win.webContents.mainFrame && isOffline(e.senderFrame.url));
const fromApp = e => !!(win && e.senderFrame && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && inApp(e.senderFrame.url));
/* The browser for sign-in. While developing, HATS_DEV_OPEN=<file> writes the address to a file instead, so a test can play the browser's part. */
const openBrowser = url => (!app.isPackaged && process.env.HATS_DEV_OPEN) ? fs.promises.writeFile(process.env.HATS_DEV_OPEN, url) : shell.openExternal(url);
function openOutside(url) { try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'mailto:') shell.openExternal(u.href); } catch (e) {} }

/* ---- The session the server gave this program: encrypted for this Windows account (Windows' own protected storage),
   never left readable on disk. It is read once at start, so the page can ask for it without waiting. ---- */
const sessionFile = () => path.join(app.getPath('userData'), 'session.bin');
let kept = null;
async function sessionLoad() {
  try {
    if (!fs.existsSync(sessionFile()) || !(await safeStorage.isAsyncEncryptionAvailable())) return;
    const r = await safeStorage.decryptStringAsync(fs.readFileSync(sessionFile()));
    kept = typeof r.result === 'string' ? r.result : null;
    if (kept && r.shouldReEncrypt) sessionSet(kept);
  } catch (e) { kept = null; }
}
function sessionSet(v) {
  if (typeof v !== 'string' || v.length > 4096) return;
  kept = v;   // if Windows cannot protect it, it lasts only until the program closes
  safeStorage.encryptStringAsync(v).then(buf => { if (kept === v) fs.writeFileSync(sessionFile(), buf); }).catch(() => {});
}
function sessionClear() { kept = null; try { fs.rmSync(sessionFile(), { force: true }); } catch (e) {} }

/* ---- Size of text and buttons: chosen on the app's Settings page or with Ctrl and + or -, and remembered for this computer. ---- */
const ZOOMS = [0.8, 0.9, 1, 1.1, 1.25, 1.5];
const prefsFile = () => path.join(app.getPath('userData'), 'program-settings.json');
let zoom = 1, windowed = false;   // windowed false: fills the screen with no frame, which is how the program first opens
function prefsLoad() { try { const p = JSON.parse(fs.readFileSync(prefsFile(), 'utf8')), z = Number(p.zoom); if (z >= 0.5 && z <= 3) zoom = z; windowed = p.windowed === true; } catch (e) {} }
function prefsSave() { try { fs.writeFileSync(prefsFile(), JSON.stringify({ zoom, windowed })); } catch (e) {} }
function zoomSet(z) {
  z = Number(z); if (!(z >= 0.5 && z <= 3)) return;
  zoom = z; if (win) win.webContents.setZoomFactor(zoom);
  prefsSave();
}
/* ---- Full screen with no frame, or an ordinary window. Chosen on the Settings page or with F11, and remembered. ---- */
function windowedSet(w) {
  windowed = !!w; prefsSave();
  if (win && win.isFullScreen() === windowed) win.setFullScreen(!windowed);
}
/* Safety net: with no frame, the page's own Minimize and Close buttons are the way out. A page that has them asks for the
   window's state as it starts. If a page has not asked a few seconds after loading (an older copy of the app, or a page
   that failed to start), the program shows the ordinary window frame for now, without changing the saved choice. */
let buttonsSeen = false, framedForNow = false;
function frameCheck() {
  setTimeout(() => { if (win && !buttonsSeen && !windowed && win.isFullScreen()) { framedForNow = true; win.setFullScreen(false); } }, 6000);
}
ipcMain.on('hats:window', (e, what, value) => {
  if (!fromShell(e)) { e.returnValue = true; return; }
  buttonsSeen = true;
  if (what === 'set') { framedForNow = false; windowedSet(value); }
  else if (framedForNow && !windowed && win) { framedForNow = false; win.setFullScreen(true); }
  e.returnValue = windowed;
});
ipcMain.on('hats:window-do', (e, what) => { if (!fromShell(e) || !win) return; if (what === 'minimize') win.minimize(); else if (what === 'close') win.close(); });
function zoomStep(dir) { const i = ZOOMS.reduce((best, z, n) => Math.abs(z - zoom) < Math.abs(ZOOMS[best] - zoom) ? n : best, 0); zoomSet(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + dir))]); }
ipcMain.on('hats:zoom', (e, what, value) => { if (!fromApp(e)) { e.returnValue = 1; return; } if (what === 'set') zoomSet(value); e.returnValue = zoom; });

/* ---- Hotkeys. There is no menu bar, so the few a menu would carry are handled here. Cut, copy, paste, undo and
   select-all need nothing: they work in any text box as they do in a browser. ---- */
function hotkey(e, input) {
  if (input.type !== 'keyDown' || input.alt) return;
  const k = input.key, ctrl = input.control && !input.shift;
  let done = true;
  if (k === 'F11' && !input.control) windowedSet(!windowed);
  else if (k === 'F5' || (ctrl && (k === 'r' || k === 'R'))) win.loadURL(APP_URL);
  else if (ctrl && (k === 'p' || k === 'P')) win.webContents.executeJavaScript('window.print()', true).catch(() => {});   // the page's own print, so it prints in light colours
  else if (input.control && (k === '=' || k === '+')) zoomStep(1);
  else if (ctrl && (k === '-' || k === '_')) zoomStep(-1);
  else if (ctrl && k === '0') zoomSet(1);
  else done = false;
  if (done) e.preventDefault();
}

ipcMain.on('hats:session', (e, what, value) => {
  if (!fromApp(e)) { e.returnValue = null; return; }
  if (what === 'set') sessionSet(value); else if (what === 'clear') sessionClear();
  e.returnValue = what === 'get' ? kept : true;
});
ipcMain.handle('hats:signin', async e => {
  if (!fromApp(e)) return { ok: false, code: 'refused', message: 'Sign-in is not available on this page.' };
  if (pending) pending.cancel();
  const mine = pending = signin.start(APP_URL, openBrowser);
  const result = await mine.done;
  if (pending === mine) pending = null;
  if (result.ok && win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  return result;
});
ipcMain.on('hats:retry', e => { if (win && e.sender === win.webContents && e.senderFrame && isOffline(e.senderFrame.url)) win.loadURL(APP_URL); });

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 380, minHeight: 560, title: NAME, backgroundColor: '#f8f4e9', show: false, fullscreen: !windowed && !SELF_CHECK,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, spellcheck: true,
      additionalArguments: ['--hats-app=' + APP_URL, '--hats-version=' + app.getVersion()]
    }
  });
  const wc = win.webContents;
  win.once('ready-to-show', () => { if (!SELF_CHECK) win.show(); });
  win.on('page-title-updated', e => e.preventDefault());           // the window keeps the full name
  /* If Windows itself takes the program in or out of full screen, remember that too. */
  win.on('enter-full-screen', () => { if (windowed) { windowed = false; prefsSave(); } });
  win.on('leave-full-screen', () => { if (!windowed && !framedForNow) { windowed = true; prefsSave(); } });
  win.on('closed', () => { win = null; if (pending) pending.cancel(); });
  wc.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (inApp(url) || isOffline(url)) return; e.preventDefault(); openOutside(url); });
  wc.on('will-redirect', (e, url) => { if (!inApp(url)) e.preventDefault(); });
  wc.on('will-attach-webview', e => e.preventDefault());
  wc.on('before-input-event', hotkey);
  wc.on('did-navigate', () => { buttonsSeen = false; });   // a new page, not a move within the app
  wc.on('did-finish-load', frameCheck);
  wc.on('dom-ready', () => { if (wc.getZoomFactor() !== zoom) wc.setZoomFactor(zoom); });
  /* No connection on a first run (later runs open from the app's own offline copy): show a plain page with Try again. */
  wc.on('did-fail-load', (e, code, desc, url, isMainFrame) => { if (isMainFrame && code !== -3 && !isOffline(url)) win.loadFile(OFFLINE); });
  if (SELF_CHECK) { const pass = () => { console.log('HATS self-check passed'); app.exit(0); }; wc.once('did-finish-load', pass); wc.once('did-fail-load', pass); }
  win.loadURL(APP_URL);
}

if (!SELF_CHECK && !app.requestSingleInstanceLock()) app.quit();   // one copy at a time; a self-check never gives way to an open copy
else {
  app.setAppUserModelId(pkg.hats.appId);
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('web-contents-created', (e, contents) => { contents.on('will-attach-webview', ev => ev.preventDefault()); });
  app.whenReady().then(async () => {
    /* The app needs no camera, microphone, location or notifications; copying to the clipboard is the one thing it asks for. */
    session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(permission === 'clipboard-sanitized-write'));
    Menu.setApplicationMenu(null);   // no File / Edit / View / Help bar: those live in the app's own pages
    prefsLoad();
    await sessionLoad();
    createWindow();
    if (!app.isPackaged && process.env.HATS_DEV_HOOKS) require('./dev.js')(() => win);   // test helpers, never part of the installed program
  });
  app.on('window-all-closed', () => app.quit());
}
