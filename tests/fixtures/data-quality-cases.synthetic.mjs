/*
 * SYNTHETIC TEST FIXTURES — NOT REAL PLACES OR REAL REPORTS.
 * Used only by tests/unit.test.mjs to check classification behaviour for the
 * 14 data-quality situations in MASTER_SPECIFICATION.md §67.
 * Every name below is invented and every record is marked synthetic: true.
 * These fixtures are never loaded by the application.
 */
let n = 0;
export const rec = (o) => Object.assign({
  id: 'synthetic:' + (++n), synthetic: true, source: 'osm', sourceName: 'Synthetic OSM', sourceType: 'open-data-community',
  kind: 'structure', name: null, altNames: [], lat: 52.0, lon: -2.0, precision: 'exact', categories: [], ids: {},
  claims: [], events: [], designations: [], url: 'https://example.invalid/synthetic', licence: 'synthetic', attribution: 'Synthetic fixture',
  retrievedAt: '2026-12-04T00:00:00Z', sourceDate: null, base: {}, flags: {}
}, o);

export const article = (id, title, date, publisher) => ({ id: 'synthetic-news:' + id, synthetic: true, title, url: 'https://example.invalid/news/' + id, publisher, seendate: date });
