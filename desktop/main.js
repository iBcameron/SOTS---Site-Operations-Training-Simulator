'use strict';
/* Human-Services Applied Training Simulator for Windows.

   The program is a window onto the class copy of the app (the address in package.json), which signs in and syncs to
   the class's Google Sheets through the HATS server exactly as it does in a browser. What the program adds:
     - its own window, icon and Start menu entry, with no browser around it;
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

const NAME = 'Human-Services Applied Training Simulator';
/* While developing, HATS_DEV_URL points the window at a local test copy. An installed program always uses its own address. */
const APP_URL = (!app.isPackaged && process.env.HATS_DEV_URL) || pkg.hats.appUrl;
const OFFLINE = path.join(__dirname, 'offline.html');
let win = null, pending = null;

const inApp = url => typeof url === 'string' && url.startsWith(APP_URL);
const isOffline = url => { try { const u = new URL(url); return u.protocol === 'file:' && path.resolve(decodeURIComponent(u.pathname).replace(/^\/(?=[A-Za-z]:)/, '')) === path.resolve(OFFLINE); } catch (e) { return false; } };
/* A request from the page counts only when it comes from the window's own top page and that page is the class copy. */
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
    width: 1320, height: 880, minWidth: 380, minHeight: 560, title: NAME, backgroundColor: '#f8f4e9', show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, spellcheck: true,
      additionalArguments: ['--hats-app=' + APP_URL, '--hats-version=' + app.getVersion()]
    }
  });
  const wc = win.webContents;
  win.once('ready-to-show', () => { if (!SELF_CHECK) win.show(); });
  win.on('page-title-updated', e => e.preventDefault());           // the window keeps the full name
  win.on('closed', () => { win = null; if (pending) pending.cancel(); });
  wc.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (inApp(url) || isOffline(url)) return; e.preventDefault(); openOutside(url); });
  wc.on('will-redirect', (e, url) => { if (!inApp(url)) e.preventDefault(); });
  wc.on('will-attach-webview', e => e.preventDefault());
  /* No connection on a first run (later runs open from the app's own offline copy): show a plain page with Try again. */
  wc.on('did-fail-load', (e, code, desc, url, isMainFrame) => { if (isMainFrame && code !== -3 && !isOffline(url)) win.loadFile(OFFLINE); });
  if (SELF_CHECK) { const pass = () => { console.log('HATS self-check passed'); app.exit(0); }; wc.once('did-finish-load', pass); wc.once('did-fail-load', pass); }
  win.loadURL(APP_URL);
}

function menu() {
  const about = () => dialog.showMessageBox(win, { type: 'info', title: 'About', buttons: ['OK'], noLink: true,
    message: NAME, detail: 'Applied Learning for Person-Centered Support\n\nVersion ' + app.getVersion() + ' for Windows\nCameron Human Services Technologies\n\n' +
      'For practice with fictional scenarios. It is not workplace policy, clinical guidance or legal instructions.' });
  return Menu.buildFromTemplate([
    { label: '&File', submenu: [{ label: 'Print…', accelerator: 'Ctrl+P', click: () => win && win.webContents.print() }, { type: 'separator' }, { role: 'quit', label: 'Exit' }] },
    { label: '&Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: '&View', submenu: [{ label: 'Reload', accelerator: 'Ctrl+R', click: () => win && win.loadURL(APP_URL) }, { type: 'separator' },
      { role: 'resetZoom', label: 'Actual size' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen', label: 'Full screen' }] },
    { label: '&Help', submenu: [{ label: 'Get the latest version of this program', click: () => openOutside(pkg.hats.downloadUrl) }, { type: 'separator' }, { label: 'About', click: about }] }
  ]);
}

if (!SELF_CHECK && !app.requestSingleInstanceLock()) app.quit();   // one copy at a time; a self-check never gives way to an open copy
else {
  app.setAppUserModelId(pkg.hats.appId);
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('web-contents-created', (e, contents) => { contents.on('will-attach-webview', ev => ev.preventDefault()); });
  app.whenReady().then(async () => {
    /* The app needs no camera, microphone, location or notifications; copying to the clipboard is the one thing it asks for. */
    session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(permission === 'clipboard-sanitized-write'));
    Menu.setApplicationMenu(menu());
    await sessionLoad();
    createWindow();
    if (!app.isPackaged && process.env.HATS_DEV_HOOKS) require('./dev.js')(() => win);   // test helpers, never part of the installed program
  });
  app.on('window-all-closed', () => app.quit());
}
