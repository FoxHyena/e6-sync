// Gives the page the same `claude.use('desktop')` API it gets inside the Claude desktop app, so e6-sync.html runs
// unchanged. Only the calls e6 Sync makes are implemented. Paths may start with "~/" (the home folder).
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

// Only the app's own page gets the API; main.js also blocks navigation away from it.
if (location.protocol === 'file:' && /\/app\/index\.html$/.test(decodeURIComponent(location.pathname))) {
  const HOME = os.homedir();
  const P = p => {
    p = String(p);
    if (p === '~') return HOME;
    if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(HOME, p.slice(2));
    return p;
  };
  const kind = async (dir, d) => {
    if (!d.isSymbolicLink()) return { isFile: d.isFile(), isDirectory: d.isDirectory() };
    try { const s = await fsp.stat(path.join(dir, d.name)); return { isFile: s.isFile(), isDirectory: s.isDirectory() }; }
    catch { return { isFile: false, isDirectory: false }; }
  };

  const fs = {
    async readFile(p, enc) { const b = await fsp.readFile(P(p)); return enc ? b.toString(enc === 'utf8' || enc === 'utf-8' ? 'utf8' : enc) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength); },
    async writeFile(p, data) { await fsp.writeFile(P(p), typeof data === 'string' ? data : Buffer.from(data)); },
    async appendFile(p, data) { await fsp.appendFile(P(p), typeof data === 'string' ? data : Buffer.from(data)); },
    async stat(p) { const s = await fsp.stat(P(p)); return { size: s.size, mtimeMs: s.mtimeMs, isFile: s.isFile(), isDirectory: s.isDirectory() }; },
    async exists(p) { try { await fsp.access(P(p)); return true; } catch { return false; } },
    async mkdir(p, o) { await fsp.mkdir(P(p), { recursive: !!(o && o.recursive) }); },
    async rm(p, o) { await fsp.rm(P(p), { recursive: !!(o && o.recursive), force: !!(o && o.force) }); },
    async rename(a, b) { await fsp.rename(P(a), P(b)); },
    async readdir(p) {
      const dir = P(p), list = await fsp.readdir(dir, { withFileTypes: true });
      return Promise.all(list.map(async d => ({ name: d.name, ...(await kind(dir, d)) })));
    },
  };

  // Runs a command through the system shell (sh on macOS, cmd on Windows) and resolves with
  // { stdout, stderr, code }. `input` is written to its standard input. Rejects only if it cannot start or times out.
  const childProcess = {
    exec(cmd, o = {}) {
      return new Promise((resolve, reject) => {
        let out = '', err = '', done = false, timer = null;
        const cp = spawn(String(cmd), { shell: true, cwd: HOME, windowsHide: true, env: process.env });
        const finish = f => { if (done) return; done = true; clearTimeout(timer); f(); };
        if (o.timeout > 0) timer = setTimeout(() => finish(() => { cp.kill(); reject(new Error('The command took too long and was stopped.')); }), o.timeout);
        cp.stdout.setEncoding('utf8'); cp.stderr.setEncoding('utf8');
        cp.stdout.on('data', c => { out += c; });
        cp.stderr.on('data', c => { if (err.length < 1e6) err += c; });
        cp.on('error', e => finish(() => reject(new Error('Could not run that command: ' + e.message))));
        cp.on('close', code => finish(() => resolve({ stdout: out, stderr: err, code })));
        cp.stdin.on('error', () => {});
        cp.stdin.end(o.input != null ? String(o.input) : undefined);
      });
    },
  };

  let trayClick = null;
  ipcRenderer.on('tray:click', () => { if (typeof trayClick === 'function') trayClick(); });
  const call = (ch, ...a) => ipcRenderer.invoke(ch, ...a);

  const desktop = {
    fs,
    childProcess,
    os: { homedir: async () => HOME, tmpdir: async () => os.tmpdir(), platform: async () => process.platform },
    permissions: {
      // The person grants everything by installing the app.
      state: async () => 'granted',
      request: async names => Object.fromEntries([].concat(names || []).map(n => [n, 'granted'])),
      manage: async () => {},
    },
    notification: { show: async o => call('note:show', { title: o && o.title, body: o && o.body }) },
    tray: {
      set: async o => { trayClick = o && o.click; return call('tray:set', { icon: o && o.icon, toolTip: o && o.toolTip }); },
      remove: async () => { trayClick = null; return call('tray:remove'); },
    },
    app: { dock: { setBadge: async t => call('dock:badge', String(t || '')), setIcon: async () => {} } },
    window: { setOptions: async o => call('win:options', o || {}), show: async () => call('win:show') },
    shell: { openPath: async p => call('shell:open', P(p)), showItemInFolder: async p => call('shell:show', P(p)) },
  };

  contextBridge.exposeInMainWorld('claude', {
    host: 'e6 Sync',
    use: async name => (name === 'desktop' ? desktop : null),
  });
}
