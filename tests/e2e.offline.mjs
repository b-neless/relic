/* RELIC offline end-to-end UI test (headless Chrome via Playwright).
 * Every network response here is a SYNTHETIC FIXTURE shaped like the real API,
 * clearly named "Synthetown". It verifies the UI flow (search, ambiguity,
 * pipeline, filters, dossier, save, collection, export, reload persistence)
 * without network access. Live data is verified separately (docs/TESTING.md).
 * Run: node scripts/build.mjs && node tests/e2e.offline.mjs */
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'tests', 'results');
fs.mkdirSync(out, { recursive: true });

const SYN = 'SYNTHETIC FIXTURE';
const fx = {
  places: { status: 200, result: [
    { code: 'syn1', name_1: 'Synthetown', name_2: null, local_type: 'Town', district_borough: 'Synthshire District', county_unitary: 'Synthshire', region: 'West Midlands', country: 'England', latitude: 52.3880, longitude: -2.2500 },
    { code: 'syn2', name_1: 'Synthetown', name_2: 'Trefsynth', local_type: 'Village', county_unitary: 'Powys', region: 'Wales', country: 'Wales', latitude: 52.40, longitude: -3.40 }
  ] },
  overpass: { remark: SYN, elements: [
    { type: 'node', id: 1, lat: 52.3885, lon: -2.2490, timestamp: '2024-05-01T10:00:00Z', tags: { 'disused:amenity': 'cinema', name: 'Synthetown Regal (synthetic)', building: 'yes', start_date: '1931' } },
    { type: 'way', id: 2, center: { lat: 52.3900, lon: -2.2550 }, timestamp: '2023-02-01T10:00:00Z', tags: { 'abandoned:building': 'industrial', 'abandoned:man_made': 'works', name: 'Synthetown Carpet Works (synthetic)', wikidata: 'Q999000101' } },
    { type: 'node', id: 3, lat: 52.3860, lon: -2.2440, timestamp: '2022-01-01T10:00:00Z', tags: { building: 'house', abandoned: 'yes', name: 'Synthetic Cottage' } },
    { type: 'node', id: 4, lat: 52.3912, lon: -2.2401, timestamp: '2025-03-01T10:00:00Z', tags: { tourism: 'museum', historic: 'building', name: 'Synthetown Museum of Industry (synthetic)', opening_hours: 'Tu-Su 10:00-16:00', museum: 'industrial', website: 'https://example.invalid/museum' } },
    { type: 'node', id: 5, lat: 52.3801, lon: -2.2602, timestamp: '2021-01-01T10:00:00Z', tags: { man_made: 'adit', 'disused:man_made': 'adit', historic: 'adit', name: 'Synthetic Old Level' } },
    { type: 'way', id: 6, center: { lat: 52.3840, lon: -2.2580 }, timestamp: '2020-01-01T10:00:00Z', tags: { railway: 'abandoned', name: 'Synthetown Branch Line (synthetic)' } }
  ] },
  wikidata: { head: { vars: [] }, results: { bindings: [
    { item: { value: 'http://www.wikidata.org/entity/Q999000101' }, itemLabel: { value: 'Synthetown Carpet Works' }, itemDescription: { value: SYN }, coord: { value: 'Point(-2.2551 52.3901)' }, classes: { value: 'factory|carpet mill' }, states: { value: 'abandoned' }, inc: { value: '1879-01-01T00:00:00Z' }, heritage: { value: 'Grade II listed building' }, nhleId: { value: '9999001' } },
    { item: { value: 'http://www.wikidata.org/entity/Q999000102' }, itemLabel: { value: 'Synthetown Gasholder' }, coord: { value: 'Point(-2.2470 52.3950)' }, classes: { value: 'gas holder' }, states: { value: 'demolished or destroyed' }, dis: { value: '2016-01-01T00:00:00Z' } }
  ] } },
  nhle: { type: 'FeatureCollection', features: [
    { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-2.2552, 52.3902]] }, properties: { ListEntry: 9999001, Name: 'SYNTHETOWN CARPET WORKS', Grade: 'II', ListDate: -315619200000, AmendDate: 1600000000000, hyperlink: 'https://example.invalid/nhle/9999001' } },
    { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-2.2489, 52.3884]] }, properties: { ListEntry: 9999002, Name: 'FORMER REGAL CINEMA, SYNTHETOWN', Grade: 'II', ListDate: 1200000000000, AmendDate: null, hyperlink: 'https://example.invalid/nhle/9999002' } }
  ] },
  har: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [-2.2552, 52.3902] }, properties: { uid: 'syn-har-1', List_Entry: 9999001, EntryName: 'Synthetown Carpet Works', HeritageCa: 'Listed Building', Risk_Metho: 'Condition', URL: 'https://example.invalid/har/1' } }] },
  gdelt: { articles: [
    { url: 'https://example.invalid/news/1', title: 'Synthetown Regal cinema closes its doors for the final time', seendate: '20251002T090000Z', domain: 'synthetic-news.invalid', language: 'English', sourcecountry: 'United Kingdom' },
    { url: 'https://example.invalid/news/2', title: 'Plans to restore Synthetown Carpet Works approved', seendate: '20251101T090000Z', domain: 'synthetic-gazette.invalid', language: 'English', sourcecountry: 'United Kingdom' },
    { url: 'https://example.invalid/news/3', title: 'Synthetown market closed for the evening due to storms', seendate: '20251115T090000Z', domain: 'synthetic-news.invalid', language: 'English', sourcecountry: 'United Kingdom' }
  ] }
};

const results = [];
const check = (name, ok, extra) => { results.push([ok ? 'PASS' : 'FAIL', name, extra || '']); };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
await ctx.route('**/*', (route) => {
  const u = route.request().url();
  if (u.startsWith('file://') || u.startsWith('data:')) return route.continue();
  if (u.includes('api.postcodes.io/places')) return json(route, fx.places);
  if (u.includes('nominatim.openstreetmap.org')) return json(route, []);
  if (u.includes('overpass-api.de')) return json(route, fx.overpass);
  if (u.includes('query.wikidata.org')) return json(route, fx.wikidata);
  if (u.includes('National_Heritage_List_for_England')) return json(route, fx.nhle);
  if (u.includes('Heritage%20at%20Risk') || u.includes('Heritage at Risk')) return json(route, fx.har);
  if (u.includes('api.gdeltproject.org')) return json(route, fx.gdelt);
  if (u.includes('commons.wikimedia.org')) return json(route, { query: { pages: {} } });
  return route.abort(); // CDN, tiles: offline in this environment
});

await page.goto('file://' + path.join(root, 'dist', 'RELIC.html'));
await page.waitForSelector('#view-home .hero');
check('Home renders without a search', await page.isVisible('text=Discover the forgotten.'));
check('Map unavailable offline falls back to list with explanation', (await page.locator('.mapmsg').count()) === 1);
await page.screenshot({ path: path.join(out, 'offline-01-home.png') });

await page.fill('#q', 'Synthetown');
await page.press('#q', 'Enter');
await page.waitForSelector('.cand');
check('Ambiguous place name shows a choice (2 candidates)', (await page.locator('.cand').count()) === 2);
await page.screenshot({ path: path.join(out, 'offline-02-ambiguous.png') });
await page.locator('.cand').first().click();
await page.waitForFunction(() => window.RELIC.app.state.job && window.RELIC.app.state.job.finishedAt, null, { timeout: 30000 });
const st = await page.evaluate(() => { const S = window.RELIC.app.state; return { n: S.entities.length, names: S.entities.map((e) => e.name), sources: Object.fromEntries(Object.entries(S.job.sources).map(([k, v]) => [k, v.state])), withheld: S.job.withheld, gen: S.job.generalised, stages: Object.values(S.job.stages).map((s) => s.state) }; });
check('Pipeline completed every stage', st.stages.every((s) => /done|skipped/.test(s)), st.stages.join(','));
check('Private house withheld', st.withheld['Private residential property'] === 1, JSON.stringify(st.withheld));
check('Adit generalised', st.gen['Hazardous underground feature'] === 1, JSON.stringify(st.gen));
check('OSM + Wikidata + NHLE + HAR records merged into one Carpet Works entity', st.names.filter((n) => /Carpet Works/i.test(n)).length === 1, st.names.join(' | '));
check('Scotland/Wales/NI registers marked not applicable for an English area', ['hes', 'cadw', 'hed'].every((k) => st.sources[k] === 'not-applicable'), JSON.stringify(st.sources));
check('Planning data not searched in quick mode', st.sources.planning === 'not-searched');
const rows = await page.locator('.row').count();
check('Results list rendered', rows > 0, rows + ' rows');
await page.click('#actHead');
await page.screenshot({ path: path.join(out, 'offline-03-results.png') });

// Dossier
await page.locator('.row', { hasText: 'Carpet Works' }).first().click();
await page.waitForSelector('.dossier');
const facts = await page.textContent('.facts');
check('Dossier shows separate status and access assessments', /Documented status/.test(facts) && /Access/.test(facts) && /Identity/.test(facts));
check('Carpet works status reflects newer restoration approval? (planning approval must NOT set status)', !/Under renovation/.test(facts), facts.match(/Documented status[^A-Z]*([A-Z][a-z ]+)/) ? facts.match(/Documented status([^]*?)Access/)[1].trim().slice(0, 60) : '');
await page.screenshot({ path: path.join(out, 'offline-04-dossier.png') });
await page.click('[data-tab="history"]');
check('Timeline lists dated events', (await page.locator('.timeline li').count()) >= 3);
await page.click('[data-tab="evidence"]');
check('Evidence lists linking reasons', /Shared/.test(await page.textContent('.dbody')));
await page.screenshot({ path: path.join(out, 'offline-05-evidence.png') });

// Save + collection
await page.click('[data-act="save"]');
await page.click('[data-act="collect"]');
await page.click('[data-new]');
await page.fill('#cname', 'Synthetic test collection');
await page.click('[data-ok]');
const lib = await page.evaluate(() => { const d = window.RELIC.store.data(); return { saved: Object.keys(d.library).length, cols: Object.values(d.collections).map((c) => c.items.length) }; });
check('Location saved and added to a new collection', lib.saved === 1 && lib.cols[0] === 1, JSON.stringify(lib));

// Export area report
await page.click('[data-act="back"]');
await page.click('#areaReport');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-md]')]);
const mdPath = path.join(out, 'offline-area-report.md');
await dl.saveAs(mdPath);
const md = fs.readFileSync(mdPath, 'utf8');
check('Area report downloaded with coverage table and disclaimer', /Source coverage/.test(md) && /not permission/.test(md), md.length + ' chars');
check('Report never contains the generalised adit link', !/Old Level[^\n]*example\.invalid/.test(md));
await page.keyboard.press('Escape');

// News view classification
await page.click('[data-nav="news"]');
const newsText = await page.textContent('#view-news');
check('News view hides the transient "closed for the evening" story by default', !/closed for the evening/.test(newsText));
check('News view shows classified closure', /Closure/.test(newsText));
await page.screenshot({ path: path.join(out, 'offline-06-news.png') });

// Sources view
await page.click('[data-nav="sources"]');
check('Sources view shows coverage table', /Not applicable to this area/.test(await page.textContent('#view-sources')));
await page.screenshot({ path: path.join(out, 'offline-07-sources.png'), fullPage: false });

// Command palette
await page.keyboard.press('Control+k');
await page.fill('.palette input', 'library');
await page.keyboard.press('Enter');
check('Ctrl+K palette navigates', await page.isVisible('#view-library h1'));
await page.screenshot({ path: path.join(out, 'offline-08-library.png') });

// Reload: persistence
await page.reload();
await page.waitForSelector('.rail');
const after = await page.evaluate(() => ({ saved: Object.keys(window.RELIC.store.data().library).length, cached: !!window.RELIC.app.state.cached, n: window.RELIC.app.state.entities.length, view: window.RELIC.app.state.view }));
check('After reload: saved location persists', after.saved === 1);
check('After reload: cached results restored and labelled', after.cached && after.n > 0, JSON.stringify(after));
check('After reload: last workspace restored', after.view === 'library', after.view);
check('No uncaught script errors', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' || '));

await browser.close();
const pass = results.filter((r) => r[0] === 'PASS').length;
const txt = results.map((r) => r.join(' | ')).join('\n') + `\n\n${pass}/${results.length} passed · ${new Date().toISOString()} · SYNTHETIC FIXTURES, offline`;
fs.writeFileSync(path.join(out, 'e2e-offline-latest.txt'), txt + '\n');
console.log(txt);
process.exit(pass === results.length ? 0 : 1);
