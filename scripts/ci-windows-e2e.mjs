/* In-app test of the INSTALLED Windows desktop build (GitHub windows-latest runner).
   Launches relic.exe with WebView2's remote debugging port, connects with playwright-core over CDP,
   and checks the native paths that the browser build cannot exercise:
     - desktop bridge active, MapLibre loaded from the bundled copy (no CDN),
     - one LIVE search through the native Rust HTTP client (real public sources, light use),
     - save to library -> quit -> clear the webview's localStorage -> relaunch -> restored from SQLite,
     - API key round-trip through Windows Credential Manager (a SYNTHETIC test value, removed afterwards),
     - export written to Downloads\RELIC.
   Usage: node scripts/ci-windows-e2e.mjs <path-to-relic.exe> <playwright-core dir>
   Writes ci-e2e.txt, ci-e2e.json and ci-app-*.png in the current directory. */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const exe = process.argv[2];
const require = createRequire(path.join(process.argv[3] || process.cwd(), 'noop.js'));
const { chromium } = require('playwright-core');
const PORT = 9333;
const results = [];
const facts = {};
const check = (name, ok, extra) => { results.push([ok ? 'PASS' : 'FAIL', name, extra == null ? '' : String(extra)]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* Poll with page.evaluate: page.waitForFunction needs 'unsafe-eval', which RELIC's CSP rightly forbids. */
const waitForIn = (pg) => async (fn, arg, opts) => {
  const timeout = (opts && opts.timeout) || 30000, t0 = Date.now();
  for (;;) {
    let ok = false;
    try { ok = await pg.evaluate(fn, arg); } catch (e) { /* page navigating */ }
    if (ok) return ok;
    if (Date.now() - t0 > timeout) throw new Error('Timed out waiting for: ' + String(fn).slice(0, 120));
    await new Promise((r) => setTimeout(r, 100));
  }
};


/* A WebView2 browser process left over from an earlier launch would be reused without the
   debugging flag, so make sure none is running before each launch. */
const killWebViews = async () => { spawnSync('taskkill', ['/F', '/IM', 'relic.exe']); spawnSync('taskkill', ['/F', '/IM', 'msedgewebview2.exe']); await sleep(3000); };
const diag = () => {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"name='msedgewebview2.exe'\" | Select-Object -First 3 -ExpandProperty CommandLine; Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -eq " + PORT + " | Format-Table -AutoSize | Out-String"], { encoding: 'utf8' });
  return (r.stdout || '').replace(/\s+/g, ' ').slice(0, 1500);
};
/* CI only: WebView2's per-app policy key, in addition to the environment variable. Removed at the end. */
const POLICY = 'HKCU\\Software\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments';
const setPolicy = (on) => on
  ? spawnSync('reg', ['add', POLICY, '/v', 'relic.exe', '/t', 'REG_SZ', '/d', '--remote-debugging-port=' + PORT, '/f'], { encoding: 'utf8' })
  : spawnSync('reg', ['delete', POLICY, '/v', 'relic.exe', '/f'], { encoding: 'utf8' });
const launch = async () => {
  await killWebViews();
  setPolicy(true);
  const child = spawn(exe, [], { env: Object.assign({}, process.env, { WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=' + PORT + ' --remote-allow-origins=*' }), stdio: 'ignore', detached: false });
  let browser = null;
  for (let i = 0; i < 60 && !browser; i++) { await sleep(1000); try { browser = await chromium.connectOverCDP('http://127.0.0.1:' + PORT); } catch (e) { /* not ready */ } }
  if (!browser) { facts.diagnostics = diag(); throw new Error('Could not connect to the WebView2 debugging port. ' + facts.diagnostics.slice(0, 400)); }
  let page = null;
  for (let i = 0; i < 30 && !page; i++) { page = browser.contexts().flatMap((c) => c.pages()).find((p) => /index\.html|tauri\.localhost|^tauri:/.test(p.url()) || p.url().length > 0); if (!page) await sleep(500); }
  await waitForIn(page)(() => window.RELIC && window.RELIC.app && document.querySelector('#view-home .hero'), null, { timeout: 30000 });
  return { child, browser, page };
};
const quit = async (s) => { try { await s.browser.close(); } catch (e) { /* ignore */ } try { process.kill(s.child.pid); } catch (e) { /* ignore */ } await killWebViews(); };

let s;
try {
  s = await launch();
  let p = s.page;
  facts.url = p.url();
  const env = await p.evaluate(() => ({ desktop: !!(window.RELIC.desktop && window.RELIC.desktop.active), cls: document.documentElement.classList.contains('desktop'), titlebar: !!document.querySelector('.titlebar'), maplibre: typeof window.maplibregl !== 'undefined', mapmsg: !!document.querySelector('.mapmsg'), cdn: [...document.scripts].some((x) => /cdn\.jsdelivr/.test(x.src)), info: window.RELIC.desktop.info || null, version: window.RELIC.VERSION }));
  facts.env = env;
  check('Desktop bridge active with custom title bar', env.desktop && env.cls && env.titlebar, JSON.stringify(env.info));
  check('MapLibre loaded from the bundled copy (no CDN script)', env.maplibre && !env.cdn && !env.mapmsg);
  await p.screenshot({ path: 'ci-app-01-home.png' });

  // One live search through the native HTTP client.
  await p.fill('#q', 'Kidderminster');
  await p.press('#q', 'Enter');
  await waitForIn(p)(() => document.querySelector('.cand') || (window.RELIC.app.state.running || window.RELIC.app.state.job), null, { timeout: 60000 });
  if (await p.locator('.cand').count()) await p.locator('.cand').first().click();
  await waitForIn(p)(() => window.RELIC.app.state.job && window.RELIC.app.state.job.finishedAt, null, { timeout: 240000 });
  const job = await p.evaluate(() => { const j = window.RELIC.app.state.job; return { n: j.entities.length, sources: Object.fromEntries(Object.entries(j.sources).map(([k, v]) => [k, v.state + (v.count != null ? ':' + v.count : '') + (v.error ? ' (' + String(v.error).slice(0, 80) + ')' : '')])), area: j.area.description }; });
  facts.liveSearch = job;
  const okCount = Object.values(job.sources).filter((v) => /^(ok|zero)/.test(v)).length;
  check('Live search through the native HTTP client returned results', job.n > 0 && okCount >= 3, job.n + ' locations; ' + okCount + ' sources answered');
  await sleep(2500);
  await p.screenshot({ path: 'ci-app-02-results.png' });

  await p.locator('.row').first().click();
  await p.waitForSelector('.dossier');
  const name = await p.textContent('#dname');
  await p.click('[data-act="save"]');
  await p.screenshot({ path: 'ci-app-03-dossier.png' });
  check('Saved a live result to the library', await p.evaluate(() => Object.keys(window.RELIC.store.data().library).length === 1), name);

  // Credential Manager round trip with a synthetic value.
  await p.evaluate(() => window.RELIC.store.secret('maptiler', 'SYNTHETIC-CI-TEST-VALUE'));
  // Export to Downloads\RELIC.
  await p.evaluate(() => window.RELIC.dom.download('RELIC ci export test.txt', 'SYNTHETIC export written by CI', 'text/plain'));
  await sleep(2000);
  const exportPath = path.join(os.homedir(), 'Downloads', 'RELIC', 'RELIC ci export test.txt');
  check('Export saved to Downloads\\RELIC', fs.existsSync(exportPath) && /SYNTHETIC/.test(fs.readFileSync(exportPath, 'utf8')), exportPath);

  // Wipe the webview's own storage so the next launch can only recover from SQLite.
  await p.evaluate(() => localStorage.clear());
  await quit(s);

  s = await launch();
  p = s.page;
  const after = await p.evaluate(async () => ({ saved: Object.values(window.RELIC.store.data().library).map((i) => i.snapshot.name), cached: !!window.RELIC.app.state.cached, key: await window.RELIC.desktop.invoke('secret_get', { name: 'maptiler' }) }));
  facts.afterRestart = { saved: after.saved, cached: after.cached, keyMatches: after.key === 'SYNTHETIC-CI-TEST-VALUE' };
  check('After restart with webview storage wiped: library restored from SQLite', after.saved.length === 1 && after.saved[0] === name, after.saved.join(', '));
  check('After restart: cached research restored from SQLite', after.cached);
  check('API key stored in and read back from Windows Credential Manager', after.key === 'SYNTHETIC-CI-TEST-VALUE');
  await p.evaluate(() => window.RELIC.store.secret('maptiler', ''));
  const gone = await p.evaluate(() => window.RELIC.desktop.invoke('secret_get', { name: 'maptiler' }));
  check('Test key removed from Credential Manager', !gone);
  await p.click('[data-nav="explorer"]');
  await p.screenshot({ path: 'ci-app-04-explorer.png' });
  await p.click('[data-nav="settings"]');
  await p.screenshot({ path: 'ci-app-05-settings.png' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await sleep(1000);
  check('No uncaught errors on the settings page', errs.length === 0, errs.join(' | '));
} catch (e) {
  check('In-app test completed', false, e.message);
  try { if (s) await s.page.screenshot({ path: 'ci-app-failure.png' }); } catch (x) { /* ignore */ }
} finally {
  if (s) await quit(s);
  setPolicy(false);
}
const pass = results.filter((r) => r[0] === 'PASS').length;
const txt = results.map((r) => r.join(' | ')).join('\n') + '\n\n' + pass + '/' + results.length + ' passed · ' + new Date().toISOString() + ' · installed Windows app, live sources for one search';
fs.writeFileSync('ci-e2e.txt', txt + '\n');
fs.writeFileSync('ci-e2e.json', JSON.stringify({ results, facts }, null, 2));
console.log(txt);
process.exit(pass === results.length ? 0 : 1);
