'use strict';
/* The only things a page in the program's window can ask the program to do. Runs in a sandbox, apart from the page.
   The class copy gets the sign-in, session and size calls; the "no connection" page gets Try again; nothing else gets anything. */
const { contextBridge, ipcRenderer } = require('electron');
const arg = name => { const a = process.argv.find(x => x.startsWith('--hats-' + name + '=')); return a ? a.slice(name.length + 8) : ''; };
const appUrl = arg('app'), here = location.origin + location.pathname;

if (appUrl && here.startsWith(appUrl)) {
  contextBridge.exposeInMainWorld('HATS_DESKTOP', {
    version: arg('version'),
    signIn: () => ipcRenderer.invoke('hats:signin'),                          // -> { ok, token } or { ok: false, code, message }
    loadSession: () => ipcRenderer.sendSync('hats:session', 'get'),
    saveSession: v => { ipcRenderer.sendSync('hats:session', 'set', String(v)); },
    clearSession: () => { ipcRenderer.sendSync('hats:session', 'clear'); },
    getZoom: () => ipcRenderer.sendSync('hats:zoom', 'get'),                  // size of text and buttons: 1 is standard
    setZoom: z => { ipcRenderer.sendSync('hats:zoom', 'set', Number(z)); }
  });
} else if (location.protocol === 'file:' && /\/offline\.html$/.test(location.pathname)) {
  contextBridge.exposeInMainWorld('HATS_SHELL', { retry: () => ipcRenderer.send('hats:retry') });
}
