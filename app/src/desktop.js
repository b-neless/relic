/* RELIC desktop integration (Tauri v2). Inactive in the browser build.
   - Network: requests go through the native allow-listed client (http_request).
   - Storage: the localStorage state is mirrored to SQLite (store_read/store_write) and restored from it on start.
   - Secrets: API keys live in Windows Credential Manager (secret_get/secret_set).
   - Window: custom RELIC title bar with native minimise/maximise/close, drag and snap.
   - Files: exports are written to Downloads\RELIC; external links open in the system browser. */
(function (R) {
  'use strict';
  const T = globalThis.__TAURI__;
  const X = { active: !!(T && T.core && T.core.invoke), secrets: {} };
  const invoke = (cmd, args) => T.core.invoke(cmd, args);
  X.invoke = invoke;
  const KEYS = ['relic.v1', 'relic.v1.snapshot'];

  X.init = async () => {
    if (!X.active) return;
    document.documentElement.classList.add('desktop');
    // Network transport: same interface as fetch's response, used by connectors/http.js.
    R.http.transport = async (url, opts) => {
      const res = await invoke('http_request', { req: { method: opts.method || 'GET', url, headers: Object.entries(opts.headers || {}), body: opts.body || null, timeoutMs: opts.timeoutMs || 30000 } });
      return { status: res.status, ok: res.status >= 200 && res.status < 300, statusText: '', text: async () => res.body };
    };
    // Storage: restore from SQLite if it holds data (survives WebView cache clears), then mirror every save.
    try {
      for (const k of KEYS) {
        const v = await invoke('store_read', { key: k });
        if (v != null) { try { localStorage.setItem(k, v); } catch (e) { /* quota */ } }
      }
      R.store.reload();
      R.store.mirror = (k, v) => { invoke('store_write', { key: k, value: v }).catch(() => {}); };
      R.store.backupHook = () => invoke('store_backup').catch(() => null);
      const s = R.store.data(); R.store.mirror('relic.v1', JSON.stringify(s));
      X.info = await invoke('app_info');
    } catch (e) { X.storageError = String(e); }
    // Secrets
    try { X.secrets.maptiler = (await invoke('secret_get', { name: 'maptiler' })) || ''; } catch (e) { X.secretError = String(e); }
    X.titlebar();
    X.links();
  };

  X.getSecret = (name) => X.secrets[name] || '';
  X.setSecret = async (name, value) => { X.secrets[name] = value; await invoke('secret_set', { name, value }); };
  X.saveExport = (filename, text) => invoke('save_export', { filename, contents: text });
  X.openUrl = (url) => invoke('plugin:opener|open_url', { url }).catch(() => { window.location.href = url; });

  X.titlebar = () => {
    const win = T.window && T.window.getCurrentWindow ? T.window.getCurrentWindow() : null;
    const bar = document.createElement('div');
    bar.className = 'titlebar';
    bar.setAttribute('data-tauri-drag-region', '');
    bar.innerHTML = '<span class="tb-title" data-tauri-drag-region>' + R.dom.LOGO + '<b data-tauri-drag-region>RELIC</b><span class="tb-sub" data-tauri-drag-region>UK heritage research</span></span>' +
      '<span class="tb-ctl"><button type="button" data-w="min" aria-label="Minimise" title="Minimise"><svg viewBox="0 0 12 12"><path d="M2 6.5h8" stroke="currentColor"/></svg></button>' +
      '<button type="button" data-w="max" aria-label="Maximise or restore" title="Maximise"><svg viewBox="0 0 12 12"><rect x="2.5" y="2.5" width="7" height="7" fill="none" stroke="currentColor"/></svg></button>' +
      '<button type="button" data-w="close" class="tb-close" aria-label="Close" title="Close"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor"/></svg></button></span>';
    document.body.insertBefore(bar, document.body.firstChild);
    if (!win) return;
    bar.querySelector('[data-w="min"]').addEventListener('click', () => win.minimize());
    bar.querySelector('[data-w="max"]').addEventListener('click', () => win.toggleMaximize());
    bar.querySelector('[data-w="close"]').addEventListener('click', () => win.close());
    document.addEventListener('keydown', async (e) => { if (e.key === 'F11') { e.preventDefault(); const f = await win.isFullscreen(); win.setFullscreen(!f); } });
  };

  X.links = () => {
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (/^https?:\/\//i.test(href)) { e.preventDefault(); X.openUrl(href); }
    }, true);
  };

  R.desktop = X;
})(globalThis.RELIC = globalThis.RELIC || {});
