// Development check, run with `npm run smoke` (never shipped): opens the app, exercises every desktop call the page
// uses, saves a screenshot, writes the results to E6_SMOKE_OUT (or prints them) and quits.
// Run it with HOME pointing at an empty folder so nothing touches your real ~/.e6-sync.
'use strict';
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

module.exports = win => {
  const out = process.env.E6_SMOKE_OUT || '';
  const folder = process.env.E6_SMOKE_FOLDER || '';
  win.webContents.on('console-message', e => { if (String(e.message).startsWith('smoke:')) console.log(e.message); });
  win.webContents.once('did-finish-load', async () => {
    let result;
    try {
      result = await win.webContents.executeJavaScript(`(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), r = {};
        r.host = window.claude && window.claude.host;
        const d = await window.claude.use('desktop');
        r.other = await window.claude.use('db');
        r.keys = Object.keys(d).sort().join(',');
        for (let i = 0; i < 40 && !(window.__e6 && window.__e6.S.mode === 'desktop' && window.__e6.H.loaded); i++) await wait(100);
        r.mode = window.__e6.S.mode; r.reportLoaded = window.__e6.H.loaded; r.md5 = typeof SparkMD5;
        const dir = (await d.os.tmpdir()).replace(/\\\\/g, '/') + '/e6-smoke-' + Date.now();
        await d.fs.mkdir(dir + '/a/b', { recursive: true });
        await d.fs.writeFile(dir + '/t.txt', 'hello', 'utf8'); await d.fs.appendFile(dir + '/t.txt', ' world', 'utf8');
        r.text = await d.fs.readFile(dir + '/t.txt', 'utf8');
        await d.fs.writeFile(dir + '/b.bin', new Uint8Array([1, 2, 3, 250]));
        const b = await d.fs.readFile(dir + '/b.bin'); r.bin = b instanceof Uint8Array ? [...b].join(',') : 'not bytes: ' + typeof b;
        const st = await d.fs.stat(dir + '/t.txt'); r.stat = [st.size, st.mtimeMs > 0];
        r.list = (await d.fs.readdir(dir)).map(e => e.name + (e.isDirectory ? '/' : e.isFile ? '' : '?')).sort().join(' ');
        await d.fs.rename(dir + '/t.txt', dir + '/u.txt'); r.exists = [await d.fs.exists(dir + '/t.txt'), await d.fs.exists(dir + '/u.txt'), await d.fs.exists('~')];
        try { await d.fs.readFile(dir + '/missing'); r.missing = 'no error'; } catch (e) { r.missing = String(e.message).slice(0, 40); }
        await d.fs.rm(dir, { recursive: true, force: true }); r.removed = !(await d.fs.exists(dir));
        const win = (await d.os.platform()) === 'win32';
        r.exec = await d.childProcess.exec(win ? 'findstr "^"' : 'cat', { input: 'piped in', timeout: 10000 });
        r.exit = (await d.childProcess.exec(win ? 'exit /b 3' : 'exit 3', { timeout: 5000 })).code;
        try { await d.childProcess.exec(win ? 'ping -n 6 127.0.0.1' : 'sleep 5', { timeout: 500 }); r.timeout = 'no error'; } catch (e) { r.timeout = e.message; }
        const net = await d.childProcess.exec('curl -s -o ' + (win ? 'NUL' : '/dev/null') + ' -w "%{http_code} %{curl_version}" -A "e6-sync/smoke (desktop app check)" "https://e621.net/posts.json?limit=1"', { timeout: 30000 });
        r.curl = net.stdout.slice(0, 60);
        r.version = document.querySelector('#verNote').textContent;
        r.photosText = (document.querySelector('.hostName') || {}).textContent;
        if (${JSON.stringify(folder)}) {
          const ents = await d.fs.readdir(${JSON.stringify(folder)}), S = window.__e6.S;
          window.__e6.addItems(ents.filter(e => e.isFile && !e.name.startsWith('.')).map(e => ({ path: ${JSON.stringify(folder)} + '/' + e.name, name: e.name })));
          for (let i = 0; i < 90 && !(S.items.length && S.items.every(it => it.status === 'done' || it.status === 'error')); i++) {
            if (i % 5 === 0) console.log('smoke: ' + i + 's ' + S.items.map(it => it.name + '=' + it.status).join(' ') + ' phase=' + S.phase + ' paused=' + S.paused);
            await wait(1000);
          }
          r.items = S.items.map(it => ({ name: it.name, status: it.status, bucket: window.__e6.bucket(it), sim: it.matches && it.matches[it.pick] ? it.matches[it.pick].sim : null, err: it.error || null }));
          await wait(1500);
          r.reportFile = await d.fs.exists('~/.e6-sync/report.jsonl');
        }
        return r;
      })()`);
    } catch (e) { result = { error: String(e && e.stack || e) }; }
    try {
      const img = await win.webContents.capturePage();
      if (out) fs.writeFileSync(out.replace(/\.json$/, '') + '.png', img.toPNG());
    } catch (e) { result.shotError = String(e); }
    const text = JSON.stringify(result, null, 1);
    if (out) fs.writeFileSync(out, text); else console.log(text);
    app.quit();
  });
};
