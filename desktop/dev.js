'use strict';
/* Helpers for trying the program on a developer's computer. Loaded only when the program is run from source with
   HATS_DEV_HOOKS set (see main.js); it is not in the installer's file list, and an installed program never loads it.
     HATS_DEV_SHOT=<file.png>  saves a picture of the window every few seconds
     HATS_DEV_JS=<file.js>     when this file appears, runs it in the page and writes the answer to <file.js>.out
     HATS_DEV_SAVE=<folder>    saves downloads there without asking, and prints their names */
const fs = require('fs'), path = require('path');
module.exports = getWin => {
  const shot = process.env.HATS_DEV_SHOT, js = process.env.HATS_DEV_JS, save = process.env.HATS_DEV_SAVE;
  if (save) require('electron').session.defaultSession.on('will-download', (e, item) => { item.setSavePath(path.join(save, item.getFilename())); item.once('done', (x, state) => console.log('download', item.getFilename(), state)); });
  if (shot) setInterval(async () => { const w = getWin(); if (!w) return; try { fs.writeFileSync(shot, (await w.webContents.capturePage()).toPNG()); } catch (e) {} }, 3000);
  /* <file.js>.pdf appearing as an empty file asks for the page as it would print; the PDF replaces it. <file.js>.key holds a hotkey to press, such as "ctrl+=" or "F11". <file.js>.printshot asks for a picture of the page laid out for printing. */
  if (js) setInterval(async () => {
    const w = getWin(); if (!w) return;
    try { if (fs.existsSync(js + '.pdf') && fs.statSync(js + '.pdf').size === 0) fs.writeFileSync(js + '.pdf', await w.webContents.printToPDF({ printBackground: false })); } catch (e) { fs.writeFileSync(js + '.pdf', 'ERROR ' + e.message); }
    if (fs.existsSync(js + '.printshot')) { fs.rmSync(js + '.printshot', { force: true });   // a picture of the page laid out as it would print
      try { const d = w.webContents.debugger; if (!d.isAttached()) d.attach('1.3'); await d.sendCommand('Emulation.setEmulatedMedia', { media: 'print' }); await new Promise(r => setTimeout(r, 400));
        fs.writeFileSync(js + '.printshot.png', (await w.webContents.capturePage()).toPNG()); await d.sendCommand('Emulation.setEmulatedMedia', { media: '' }); d.detach(); } catch (e) { fs.writeFileSync(js + '.printshot.png', 'ERROR ' + e.message); } }
    if (fs.existsSync(js + '.key')) { const parts = fs.readFileSync(js + '.key', 'utf8').trim().split('+'); fs.rmSync(js + '.key', { force: true }); const keyCode = parts.pop(), modifiers = parts.map(m => m.toLowerCase());
      w.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers }); w.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers }); }
  }, 500);
  if (js) setInterval(async () => {
    const w = getWin(); if (!w || !fs.existsSync(js)) return;
    const code = fs.readFileSync(js, 'utf8'); fs.rmSync(js, { force: true });
    let out; try { out = JSON.stringify(await w.webContents.executeJavaScript(code, true)); } catch (e) { out = 'ERROR ' + (e && e.message || e); }
    fs.writeFileSync(js + '.out', String(out));
  }, 500);
};
