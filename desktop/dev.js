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
  if (js) setInterval(async () => {
    const w = getWin(); if (!w || !fs.existsSync(js)) return;
    const code = fs.readFileSync(js, 'utf8'); fs.rmSync(js, { force: true });
    let out; try { out = JSON.stringify(await w.webContents.executeJavaScript(code, true)); } catch (e) { out = 'ERROR ' + (e && e.message || e); }
    fs.writeFileSync(js + '.out', String(out));
  }, 500);
};
