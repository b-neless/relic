/* RELIC accessibility audit (offline, SYNTHETIC fixtures).
   1. Built-in checks run everywhere: accessible names, labels, alt text, duplicate ids,
      tab roles, dialog focus, keyboard reachability, and WCAG 2.x text contrast in each theme.
   2. axe-core (WCAG 2.1 A/AA rules) runs too when installed (CI installs it; this sandbox cannot).
   Usage: node tests/a11y.mjs [path-to-node_modules-with-playwright-or-playwright-core-and-axe-core] */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { routeSynthetic } from './fixtures/synthetown.synthetic.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'tests', 'results');
const mods = process.argv[2] || '/opt/npm-tools/node_modules/';
const require = createRequire(path.join(mods, 'noop.js'));
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
let axeSource = null; try { axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* not installed here */ }
const chrome = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p));

const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await routeSynthetic(ctx);
const page = await ctx.newPage();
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
const waitFor = waitForIn(page);
await page.goto('file://' + path.join(root, 'dist', 'RELIC.html'));
await page.waitForSelector('#view-home .hero');

/* Built-in audit, run inside the page. */
const audit = () => page.evaluate(() => {
  const issues = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]'); };
  const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim() || (el.getAttribute('aria-labelledby') && (document.getElementById(el.getAttribute('aria-labelledby')) || {}).textContent) || '';
  const desc = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ' “' + (el.textContent || '').trim().slice(0, 30) + '”';
  document.querySelectorAll('button, a[href], [role="button"], [role="tab"]').forEach((el) => { if (vis(el) && !name(el)) issues.push(['name', 'Control without an accessible name', desc(el)]); });
  document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
    if (!vis(el) && el.type !== 'file') return;
    const lab = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el.getAttribute('title');
    if (!lab) issues.push(['label', 'Form field without a label', desc(el)]);
  });
  document.querySelectorAll('img').forEach((el) => { if (!el.hasAttribute('alt')) issues.push(['alt', 'Image without alt attribute', desc(el)]); });
  const ids = {}; document.querySelectorAll('[id]').forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
  Object.entries(ids).filter(([, n]) => n > 1).forEach(([id, n]) => issues.push(['dup-id', 'Duplicate id (' + n + ')', id]));
  document.querySelectorAll('[role="tab"]').forEach((el) => { if (!el.closest('[role="tablist"]')) issues.push(['tab', 'Tab outside a tablist', desc(el)]); });
  /* WCAG contrast for visible text (normal text 4.5:1, large 3:1). Backgrounds are resolved through ancestors. */
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => { let base = { r: 0, g: 0, b: 0, a: 0 }; const chain = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) chain.push(n); for (let i = chain.length - 1; i >= 0; i--) { const cs = getComputedStyle(chain[i]); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 }; } return base.a ? base : { r: 255, g: 255, b: 255, a: 1 }; };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let checked = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const el = t.parentElement; if (!el || seen.has(el) || !t.textContent.trim() || !vis(el) || el.closest('.maplibregl-map, #map, svg, .plate, .titlebar, [aria-hidden="true"]')) continue;
    seen.add(el);
    const cs = getComputedStyle(el); const fg = parse(cs.color); const bg = bgOf(el);
    if (!fg || !bg || el.closest('button:disabled, [disabled]')) continue;
    const fgc = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
    const L1 = lum(fgc), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    checked++;
    if (ratio < need) issues.push(['contrast', 'Text contrast ' + ratio.toFixed(2) + ':1 (needs ' + need + ':1)', desc(el) + ' ' + cs.color + ' on rgb(' + Math.round(bg.r) + ',' + Math.round(bg.g) + ',' + Math.round(bg.b) + ')']);
  }
  return { issues, checked };
});
const runAxe = async () => {
  if (!axeSource) return null;
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, rules: { 'color-contrast': { enabled: true } } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) })); });
};

const report = [];
const scan = async (label) => { const a = await audit(); const x = await runAxe(); report.push({ view: label, builtIn: a, axe: x }); };

for (const theme of ['dark', 'light', 'contrast']) {
  await page.evaluate((t) => { window.RELIC.store.setting('theme', t); window.RELIC.app.applyAppearance(); }, theme);
  for (const v of ['home', 'library', 'explorer', 'sources', 'settings', 'news', 'time']) {
    await page.click('[data-nav="' + v + '"]');
    await page.waitForTimeout(150);
    await scan(theme + ' · ' + v);
  }
}
await page.evaluate(() => { window.RELIC.store.setting('theme', 'dark'); window.RELIC.app.applyAppearance(); });
await page.fill('#q', 'Synthetown'); await page.press('#q', 'Enter');
await page.waitForSelector('.cand'); await page.locator('.cand').first().click();
await waitFor(() => window.RELIC.app.state.job && window.RELIC.app.state.job.finishedAt, null, { timeout: 30000 });
await page.waitForTimeout(400); // let button colour transitions finish
await scan('dark · discover results');
await page.locator('.row').first().click(); await page.waitForSelector('.dossier');
await scan('dark · dossier');
await page.click('[data-act="ask"]'); await page.click('[data-q="What is the history of this building?"]');
await scan('dark · Ask RELIC dialog');
const focusInDialog = await page.evaluate(() => !!document.activeElement.closest('.dialog'));
await page.keyboard.press('Escape');
/* Keyboard: Tab from the top reaches the search box and the main navigation. */
await page.click('[data-nav="home"]');
await page.evaluate(() => document.activeElement && document.activeElement.blur());
const reached = new Set();
for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); reached.add(await page.evaluate(() => (document.activeElement.id || document.activeElement.dataset.nav || document.activeElement.tagName))); }
await browser.close();

const builtIn = report.flatMap((r) => r.builtIn.issues.map((i) => [r.view].concat(i)));
const byKind = builtIn.reduce((m, i) => { m[i[1]] = (m[i[1]] || 0) + 1; return m; }, {});
const axeAll = report.filter((r) => r.axe).flatMap((r) => r.axe.map((v) => Object.assign({ view: r.view }, v)));
const summary = {
  at: new Date().toISOString(), views: report.length, textElementsChecked: report.reduce((n, r) => n + r.builtIn.checked, 0),
  builtInIssues: builtIn.length, builtInByKind: byKind, axe: axeSource ? { violations: axeAll.length, ids: [...new Set(axeAll.map((v) => v.id))] } : 'not installed in this environment',
  dialogTakesFocus: focusInDialog, keyboardReachesSearchAndNav: reached.has('q') && reached.has('home')
};
fs.writeFileSync(path.join(out, 'a11y-latest.json'), JSON.stringify({ summary, builtIn, axe: axeAll }, null, 1));
console.log(JSON.stringify(summary, null, 1));
builtIn.slice(0, 40).forEach((i) => console.log(i.join(' | ')));
if (axeAll.length) axeAll.slice(0, 30).forEach((v) => console.log('axe | ' + v.view + ' | ' + v.id + ' (' + v.impact + ') | ' + v.help + ' | ' + v.nodes + ' | ' + v.sample.join(', ')));
process.exit(builtIn.length || axeAll.length || !focusInDialog || !summary.keyboardReachesSearchAndNav ? 1 : 0);
