/* RELIC dossier enrichment (on demand, per location):
   Wikimedia Commons photos near the site, the Wikipedia summary, and a
   Historical Investigation that reads the full Wikidata item (aliases,
   dated statements with precision, former uses) plus a name-specific news search. */
(function (R) {
  'use strict';
  const E = {};
  const H = () => R.http, U = () => R.util;

  E.photos = async (lat, lon, signal) => {
    const url = 'https://commons.wikimedia.org/w/api.php?' + H().qs({ action: 'query', generator: 'geosearch', ggscoord: lat.toFixed(5) + '|' + lon.toFixed(5), ggsradius: 200, ggslimit: 12, ggsnamespace: 6, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 420, format: 'json', origin: '*' });
    const j = await H().json(url, { signal, timeoutMs: 20000 });
    const pages = Object.values((j.query && j.query.pages) || {});
    return pages.map((p) => {
      const ii = (p.imageinfo || [])[0] || {}, m = ii.extmetadata || {};
      const val = (k) => m[k] ? U().stripHtml(m[k].value) : null;
      return { title: p.title.replace(/^File:/, ''), thumb: ii.thumburl, page: ii.descriptionurl, artist: val('Artist') || 'Unknown', licence: val('LicenseShortName') || 'See file page', licenceUrl: m.LicenseUrl ? m.LicenseUrl.value : null, date: U().partialDate(val('DateTimeOriginal')), caption: (val('ImageDescription') || '').slice(0, 180) };
    }).filter((p) => p.thumb && !/\.(svg|pdf|tif|tiff|ogg|webm)$/i.test(p.title));
  };

  E.wikipedia = async (title, signal) => {
    const j = await H().json('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')), { signal, timeoutMs: 15000 });
    return { title: j.title, extract: j.extract, url: j.content_urls && j.content_urls.desktop ? j.content_urls.desktop.page : 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title) };
  };

  const timeOf = (snak) => snak && snak.datavalue && snak.datavalue.value && snak.datavalue.value.time ? U().wikidataDate(snak.datavalue.value.time.replace(/^\+/, ''), snak.datavalue.value.precision) : null;
  const itemOf = (snak) => snak && snak.datavalue && snak.datavalue.value && snak.datavalue.value.id;
  const textOf = (snak) => snak && snak.datavalue && snak.datavalue.value && (snak.datavalue.value.text || snak.datavalue.value);

  /* Historical Investigation: read the full Wikidata item. Owner (P127) is
     deliberately not read: it can name private individuals. */
  E.investigateWikidata = async (qid, signal) => {
    const j = await H().json('https://www.wikidata.org/w/api.php?' + H().qs({ action: 'wbgetentities', ids: qid, props: 'claims|aliases|labels|descriptions', languages: 'en|cy|gd|ga', format: 'json', origin: '*' }), { signal, timeoutMs: 20000 });
    const ent = j.entities && j.entities[qid];
    if (!ent) return null;
    const claims = ent.claims || {};
    const ids = new Set();
    ['P5817', 'P366', 'P1435', 'P149', 'P84', 'P31'].forEach((p) => (claims[p] || []).forEach((c) => { const id = itemOf(c.mainsnak); if (id) ids.add(id); (c.qualifiers && c.qualifiers.P518 || []).forEach((q) => { const i2 = itemOf(q); if (i2) ids.add(i2); }); }));
    let labels = {};
    if (ids.size) {
      const lj = await H().json('https://www.wikidata.org/w/api.php?' + H().qs({ action: 'wbgetentities', ids: Array.from(ids).slice(0, 50).join('|'), props: 'labels', languages: 'en', format: 'json', origin: '*' }), { signal, timeoutMs: 20000 });
      Object.values(lj.entities || {}).forEach((x) => { labels[x.id] = x.labels && x.labels.en ? x.labels.en.value : x.id; });
    }
    const lab = (id) => labels[id] || id;
    const q = (c, p) => (c.qualifiers && c.qualifiers[p] || [])[0];
    const out = { aliases: [], officialNames: [], events: [], statusClaims: [], uses: [], architects: [], styles: [] };
    Object.values(ent.aliases || {}).forEach((arr) => arr.forEach((a) => out.aliases.push(a.value)));
    (claims.P1448 || []).forEach((c) => { const t = textOf(c.mainsnak); if (t) out.officialNames.push({ name: t, from: timeOf(q(c, 'P580')), to: timeOf(q(c, 'P582')) }); });
    (claims.P1449 || []).forEach((c) => { const t = textOf(c.mainsnak); if (t) out.aliases.push(t); });
    const ev = (p, type, label) => (claims[p] || []).forEach((c) => { const d = timeOf(c.mainsnak); if (d) out.events.push({ date: d, type, label }); });
    ev('P571', 'construction', 'Inception (Wikidata P571, precision kept)');
    ev('P1619', 'opening', 'Official opening (Wikidata P1619)');
    ev('P3999', 'closure', 'Official closure (Wikidata P3999)');
    ev('P576', 'end', 'End date (Wikidata P576)');
    (claims.P5817 || []).forEach((c) => {
      const s = lab(itemOf(c.mainsnak)), from = timeOf(q(c, 'P580')), to = timeOf(q(c, 'P582'));
      if (to) return; // ended state: history, not current
      out.statusClaims.push({ label: s, date: from });
      out.events.push({ date: from, type: 'state', label: 'State of use: ' + s + (from ? ' (from ' + U().fmtDate(from) + ')' : '') });
    });
    (claims.P1435 || []).forEach((c) => { const from = timeOf(q(c, 'P580')); out.events.push({ date: from, type: 'designation', label: 'Heritage designation: ' + lab(itemOf(c.mainsnak)) }); });
    (claims.P366 || []).forEach((c) => out.uses.push({ use: lab(itemOf(c.mainsnak)), from: timeOf(q(c, 'P580')), to: timeOf(q(c, 'P582')) }));
    (claims.P84 || []).forEach((c) => { const id = itemOf(c.mainsnak); if (id) out.architects.push(lab(id)); });
    (claims.P149 || []).forEach((c) => { const id = itemOf(c.mainsnak); if (id) out.styles.push(lab(id)); });
    out.uses.forEach((u) => { if (u.from || u.to) out.events.push({ date: u.from || u.to, type: 'use', label: 'Use: ' + u.use + (u.from ? ' from ' + U().fmtDate(u.from) : '') + (u.to ? ' until ' + U().fmtDate(u.to) : '') }); });
    out.url = 'https://www.wikidata.org/wiki/' + qid;
    return out;
  };

  E.newsForName = async (name, place, signal) => {
    const n = String(name).replace(/["()]/g, '').trim();
    const query = '"' + n + '"' + (place ? ' "' + String(place).replace(/["()]/g, '') + '"' : '') + ' sourcecountry:UK';
    let raw;
    try { raw = await H().request('https://api.gdeltproject.org/api/v2/doc/doc?' + H().qs({ query, mode: 'ArtList', maxrecords: 30, format: 'json', sort: 'DateDesc' }), { signal, timeoutMs: 30000, as: 'text' }); }
    catch (e) { if (e.kind === 'network') { const err = new (H().SourceError)('restricted', 'GDELT blocks direct browser requests'); err.viewUrl = R.connectors.gdelt.viewUrl(query); throw err; } throw e; }
    let j; try { j = JSON.parse(raw); } catch (e) { throw new (H().SourceError)('parse', 'GDELT: ' + String(raw).slice(0, 120)); }
    return (j.articles || []).map((x) => ({ id: 'gdelt:' + x.url, title: U().stripHtml(x.title), url: x.url, publisher: x.domain, seendate: x.seendate, retrievedAt: new Date().toISOString(), classification: R.news.classify(U().stripHtml(x.title), x.seendate) }));
  };

  /* NLS historic maps (via MapTiler; user key required, CC BY attribution to NLS). */
  E.NLS_LAYERS = [
    { id: 'uk-osgb10k1888', label: 'OS six-inch, 1888–1913', years: '1888–1913', coverage: 'Great Britain' },
    { id: 'uk-osgb63k1885', label: 'OS one-inch "Hills", 1885–1903', years: '1885–1903', coverage: 'Great Britain' },
    { id: 'uk-osgb1888', label: 'OS 1:1M–1:10,560, 1900s', years: '1900s', coverage: 'Great Britain' },
    { id: 'uk-osgb1919', label: 'OS 1:1M–1:63,360, 1920s–1940s', years: '1920s–1940s', coverage: 'Great Britain' },
    { id: 'uk-oslondon1k1893', label: 'OS five-foot London, 1893–1896', years: '1893–1896', coverage: 'London' }
  ];
  E.nlsTiles = (layer, key) => 'https://api.maptiler.com/tiles/' + layer + '/{z}/{x}/{y}.jpg?key=' + encodeURIComponent(key);
  E.nlsViewer = (lat, lon, z) => 'https://maps.nls.uk/geo/explore/side-by-side/#zoom=' + Math.round(z || 15) + '&lat=' + lat.toFixed(5) + '&lon=' + lon.toFixed(5) + '&layers=1&right=ESRIWorld';

  /* Sun times (NOAA algorithm) for photography planning: real astronomy, computed locally. */
  E.sunTimes = (date, lat, lon) => {
    const rad = Math.PI / 180, day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2000, 0, 1, 12)) / 864e5) + 1;
    const n = day - lon / 360, M = (357.5291 + 0.98560028 * n) % 360, Cc = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const lam = (M + Cc + 180 + 102.9372) % 360, Jt = 2451545 + n + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lam * rad);
    const dec = Math.asin(Math.sin(lam * rad) * Math.sin(23.44 * rad));
    const at = (alt) => { const c = (Math.sin(alt * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec)); if (c < -1 || c > 1) return null; const w = Math.acos(c) / rad; const toDate = (J) => new Date((J - 2440587.5) * 864e5); return [toDate(Jt - w / 360), toDate(Jt + w / 360)]; };
    const sun = at(-0.833), gold = at(6), blue = at(-4), civil = at(-6);
    return { sunrise: sun && sun[0], sunset: sun && sun[1], goldenMorningEnd: gold && gold[0], goldenEveningStart: gold && gold[1], blueMorning: civil && blue && [civil[0], blue[0]], blueEvening: civil && blue && [blue[1], civil[1]] };
  };

  R.enrich = E;
})(globalThis.RELIC = globalThis.RELIC || {});
