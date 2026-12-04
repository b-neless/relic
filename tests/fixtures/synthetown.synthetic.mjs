/* SYNTHETIC FIXTURES shaped like real API responses, for offline UI tests only.
   Every place is invented ("Synthetown"); every URL is example.invalid. Never loaded by the app. */
export const SYN = 'SYNTHETIC FIXTURE';
export const fx = {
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


/* Route every request in a Playwright context to the fixtures; anything else is aborted (offline). */
export const routeSynthetic = async (ctx, extra) => {
  const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('file://') || u.startsWith('data:')) return route.continue();
    if (extra) { const r = extra(u, route, json); if (r) return r; }
    if (u.includes('api.postcodes.io/places')) return json(route, fx.places);
    if (u.includes('nominatim.openstreetmap.org')) return json(route, []);
    if (u.includes('overpass-api.de')) return json(route, fx.overpass);
    if (u.includes('query.wikidata.org')) return json(route, fx.wikidata);
    if (u.includes('National_Heritage_List_for_England')) return json(route, fx.nhle);
    if (u.includes('Heritage%20at%20Risk') || u.includes('Heritage at Risk')) return json(route, fx.har);
    if (u.includes('api.gdeltproject.org')) return json(route, fx.gdelt);
    if (u.includes('commons.wikimedia.org')) return json(route, { query: { pages: {} } });
    return route.abort();
  });
};
