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

/* SYNTHETIC: a minimal EXIF APP1 segment (big-endian TIFF) with a camera model, ISO,
   capture date and an (empty) GPS IFD pointer, for testing GPS detection and removal. */
export const exifApp1 = ({ model = 'SYNTH CAM', iso = 400, dateTime = '2026:11:02 10:15:00' } = {}) => {
  const b = []; const w16 = (v) => b.push(v >> 8 & 255, v & 255); const w32 = (v) => { w16(v >>> 16); w16(v & 65535); };
  w16(0xFFE1); const lenAt = b.length; w16(0); w32(0x45786966); w16(0);
  const t = b.length; w16(0x4D4D); w16(42); w32(8);
  const m = model + '\0', dt = dateTime + '\0';
  w16(3);
  w16(0x0110); w16(2); w32(m.length); w32(8 + 2 + 36 + 4);
  w16(0x8769); w16(4); w32(1); w32(8 + 2 + 36 + 4 + m.length);
  w16(0x8825); w16(4); w32(1); w32(0);
  w32(0);
  for (const c of m) b.push(c.charCodeAt(0));
  w16(2);
  w16(0x8827); w16(3); w32(1); w16(iso); w16(0);
  const at = b.length - t; w16(0x9003); w16(2); w32(dt.length); w32(at + 12 + 4);
  w32(0);
  for (const c of dt) b.push(c.charCodeAt(0));
  const len = b.length - lenAt; b[lenAt] = len >> 8; b[lenAt + 1] = len & 255;
  return Uint8Array.from(b);
};
