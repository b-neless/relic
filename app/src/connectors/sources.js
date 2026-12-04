/* RELIC area connectors. Each one documents its licence, attribution, limits
   and caching, decides whether it applies to an area, and returns normalised
   source records. A connector that fails never stops the others. */
(function (R) {
  'use strict';
  const H = () => R.http, T = () => R.taxonomy, L = () => R.lifecycle, U = () => R.util, G = () => R.geo;
  const C = {};
  const nowIso = () => new Date().toISOString();

  const base = (o) => Object.assign({ kind: 'structure', altNames: [], precision: 'exact', categories: [], ids: {}, claims: [], events: [], designations: [], links: [], details: [], base: {}, flags: {}, retrievedAt: nowIso() }, o);
  const arcgisEnvelope = (b) => H().qs({ geometry: b.join(','), geometryType: 'esriGeometryEnvelope', inSR: 4326, spatialRel: 'esriSpatialRelIntersects', outSR: 4326, returnGeometry: true, f: 'geojson' });
  const firstPoint = (g) => {
    if (!g) return null;
    if (g.type === 'Point') return g.coordinates;
    if (g.type === 'MultiPoint') return g.coordinates[0];
    if (/Polygon|LineString/.test(g.type)) { const b = G().bboxOfGeometry(g); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
    return null;
  };
  const pick = (p, keys) => { for (const k of keys) { const hit = Object.keys(p).find((x) => x.toLowerCase() === k.toLowerCase()); if (hit && p[hit] != null && p[hit] !== '') return p[hit]; } return null; };
  const yes = (v) => /^(y|yes|true|1)$/i.test(String(v == null ? '' : v).trim());

  /* Page through an ArcGIS layer politely; returns { features, capped }. */
  const arcgisQuery = async (layerUrl, area, ctx, extra, maxPages, noPaging) => {
    const out = []; let offset = 0, capped = false;
    for (let page = 0; page < (noPaging ? 1 : (maxPages || 2)); page++) {
      // Some MapServer layers (HES) reject resultOffset/resultRecordCount ("Pagination is not supported").
      const paging = noPaging ? {} : { resultOffset: offset, resultRecordCount: 2000 };
      const body = arcgisEnvelope(area.bbox) + '&' + H().qs(Object.assign({ outFields: '*', where: '1=1' }, paging, extra || {}));
      // POST: category WHERE clauses can exceed URL length limits (HTTP 400 seen live on NHLE).
      const j = await H().json(layerUrl + '/query', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctx.signal, timeoutMs: 40000 });
      if (j.error) throw new (H().SourceError)('http', 'ArcGIS error: ' + (j.error.message || JSON.stringify(j.error)).slice(0, 160));
      const f = j.features || [];
      out.push(...f);
      const exceeded = j.exceededTransferLimit || (j.properties && j.properties.exceededTransferLimit);
      if (!exceeded || f.length === 0) { capped = false; break; }
      if (noPaging) { capped = true; break; }
      offset += f.length; capped = true;
    }
    return { features: out, capped };
  };

  /* ------------------------------------------------------------------ */
  C.osm = {
    id: 'osm', name: 'OpenStreetMap (Overpass API)', family: 'Community open data', sourceType: 'open-data-community',
    url: 'https://wiki.openstreetmap.org/wiki/Overpass_API', coverage: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
    data: 'Lifecycle-tagged features (disused:, abandoned:, demolished:, was:), historic=* structures, ruins, disused railways, museums', api: 'Overpass QL (community-run public instance)', auth: 'None',
    licence: 'ODbL 1.0', attribution: '© OpenStreetMap contributors', rateLimit: 'Spaced ≥1 s; one query per scan; area capped at 3,000 km²', caching: 'Session cache; ODbL share-alike applies to derived databases', refresh: 'Live (minutes behind edits)', format: 'JSON',
    maxAreaKm2: 3000,
    HERITAGE_USE: /amenity=(cinema|theatre|pub|bank|nightclub|library|townhall|hospital|school|college|university|place_of_worship|monastery|post_office|police|fire_station|courthouse|prison|bus_station|swimming_pool|public_bath|arts_centre|music_venue|casino|marketplace)|shop=(department_store|mall)|tourism=(museum|attraction|hotel)|craft=(brewery|distillery|pottery)/,
    applies: (a) => a.areaKm2 > C.osm.maxAreaKm2 ? { ok: false, state: 'skipped-budget', reason: 'Area is ' + Math.round(a.areaKm2).toLocaleString() + ' km²; RELIC limits Overpass queries to ' + C.osm.maxAreaKm2.toLocaleString() + ' km² to avoid overloading a community service. Narrow the area.' } : { ok: true },
    query: (a, deep) => {
      const b = a.bbox, bb = [b[1], b[0], b[3], b[2]].map((x) => x.toFixed(5)).join(',');
      // Explicit lifecycle keys (indexed lookups) instead of a key regex, which forces Overpass to scan every tag.
      const life = [];
      ['disused', 'abandoned', 'demolished', 'razed', 'was'].forEach((p) => ['amenity', 'shop', 'building', 'railway', 'man_made', 'leisure', 'tourism', 'industrial', 'landuse', 'historic', 'power', 'military', 'aeroway', 'craft', 'office'].forEach((k) => life.push('nwr["' + p + ':' + k + '"](' + bb + ');')));
      return '[out:json][timeout:60][maxsize:268435456];(' + life.join('') +
        'nwr["historic"]["historic"!~"^(memorial|wayside_cross|wayside_shrine|boundary_stone|milestone|marker|stone|tomb|grave|grave_yard|cemetery|yes|district|citywalls|anchor|cannon|vehicle|locomotive|aircraft|ship|plaque|bench|stolperstein|highwater_mark|cross|statue|bust|sculpture|pound|well|trough|drinking_fountain|fountain|street_lamp|telephone|postbox|letter_box|pillar_box|mounting_block|tree_shrine|gallows|pillory|horse_trough|lamp)$"](' + bb + ');' +
        'nwr["building"="ruins"](' + bb + ');nwr["ruins"="yes"]["name"](' + bb + ');' +
        'way["railway"~"^(disused|abandoned|razed|dismantled)$"]["name"](' + bb + ');' +
        'nwr["disused"="yes"]["name"](' + bb + ');nwr["abandoned"="yes"]["name"](' + bb + ');' +
        'nwr["tourism"="museum"](' + bb + ');' +
        (deep ? 'nwr["landuse"="brownfield"](' + bb + ');' : '') +
        ');out meta center qt 5000;';
    },
    run: async (a, ctx) => {
      const body = 'data=' + encodeURIComponent(C.osm.query(a, ctx.params.mode === 'deep'));
      const j = await H().json('https://overpass-api.de/api/interpreter', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctx.signal, timeoutMs: 75000 });
      if (j.remark && /runtime error|timed out|out of memory/i.test(j.remark) && !(j.elements || []).length) throw new (H().SourceError)('http', 'Overpass: ' + j.remark.slice(0, 140));
      const recs = [];
      let dropped = 0, smallBiz = 0, roadLines = 0;
      for (const el of j.elements || []) {
        const t = el.tags || {};
        const lat = el.lat != null ? el.lat : el.center && el.center.lat, lon = el.lon != null ? el.lon : el.center && el.center.lon;
        if (lat == null) continue;
        const p = L().parse(t);
        const nm = L().names(t);
        let cats = T().fromOsm(p.base);
        if (!cats.length && nm.primary) cats = T().fromText(nm.primary, true);
        const interestingUnnamed = /^(castle|ruins|mill|watermill|windmill|kiln|lime_kiln|bunker|pillbox|fort|chapel|church|abbey|priory|railway_station|mine|mine_shaft|adit|icehouse|aqueduct|bridge|industrial|archaeological_site)$/.test(p.base.historic || '') || t.building === 'ruins' || /^(station|halt)$/.test(p.base.railway || '') && p.stage;
        if (!nm.primary && !interestingUnnamed) { dropped++; continue; }
        // Closed everyday businesses (newsagents, cafés, salons, offices) are not heritage and are often named after people.
        if (p.businessOnly && !p.currentUse && !t.historic && !t.heritage && !t.wikidata && !C.osm.HERITAGE_USE.test(Object.entries(p.base).filter(([k]) => /^(amenity|shop|office|tourism|craft|healthcare)$/.test(k)).map(([k, v]) => k + '=' + v).join(' '))) { smallBiz++; continue; }
        // Old railway/tram ways reused as roads or paths carry the road's name, not the railway's.
        if (el.type === 'way' && /^(disused|abandoned|razed|dismantled)$/.test(t.railway || '') && (t.highway || /\b(road|street|lane|avenue|way|drive|terrace|place|crescent|path|trail|walk|close|cycleway|footpath|greenway)$/i.test(nm.primary || ''))) { roadLines++; continue; }
        const what = p.base.historic || p.base.amenity || p.base.railway || p.base.man_made || p.base.building || p.base.landuse || 'feature';
        const stageWord = p.stage ? { disused: 'disused', abandoned: 'abandoned', demolished: 'demolished', razed: 'razed', removed: 'removed', destroyed: 'destroyed', was: 'former', ruins: 'ruined' }[p.stage] || '' : '';
        const name = nm.primary || ('Unnamed ' + (stageWord ? stageWord + ' ' : '') + String(what).replace(/_/g, ' '));
        const isLine = el.type === 'way' && /^(disused|abandoned|razed|dismantled)$/.test(t.railway || '');
        const kind = t.landuse === 'brownfield' ? 'land-parcel' : isLine ? 'linear' : 'structure';
        const edited = el.timestamp ? el.timestamp.slice(0, 10) : null;
        const events = [];
        if (t.start_date) events.push({ date: U().partialDate(t.start_date), type: 'construction', label: 'Built or opened (OSM start_date=' + t.start_date + ')' });
        if (t.end_date) events.push({ date: U().partialDate(t.end_date), type: 'closure', label: 'Ended (OSM end_date=' + t.end_date + ')' });
        const designations = [];
        if (t.listed_status || t.heritage) designations.push({ label: t.listed_status ? 'Listed (as tagged in OSM)' : 'Heritage designation (as tagged in OSM)', grade: t.listed_status || null });
        const keep = Object.entries(t).filter(([k]) => /^(name|old_name|.*:name|historic|building|amenity|shop|railway|man_made|tourism|museum|opening_hours|website|start_date|end_date|ruins|heritage|listed_status|HE_ref|wikidata|wikipedia|access|disused.*|abandoned.*|demolished.*|was:.*|razed.*|operator|description)$/.test(k)).slice(0, 24);
        recs.push(base({
          id: 'osm:' + el.type + '/' + el.id, source: 'osm', sourceName: 'OpenStreetMap', sourceType: 'open-data-community', kind,
          name, nameIsDescriptive: !nm.primary, altNames: nm.alts, lat, lon, precision: el.type === 'node' ? 'exact' : 'centroid',
          categories: kind === 'land-parcel' ? ['land'] : cats, ids: { wikidata: t.wikidata || null, nhle: t.HE_ref || null },
          claims: L().claims(p, t, edited).concat(kind === 'land-parcel' ? [{ kind: 'status', value: 'awaiting-redevelopment', subject: 'land', date: edited, dateKind: 'source-updated', text: 'Mapped as landuse=brownfield (previously developed land). This does not show whether any building stands on it.' }] : []),
          events, designations, url: 'https://www.openstreetmap.org/' + el.type + '/' + el.id, linkLabel: el.type + ' ' + el.id,
          licence: 'ODbL 1.0', attribution: '© OpenStreetMap contributors', sourceDate: edited,
          details: [['Lifecycle', p.found.length ? p.found.map((f) => f.tag).join(', ') : 'none']].concat(keep.map(([k, v]) => [k, v])).concat([['Last edited in OSM', edited || 'unknown']]),
          base: p.base, wikipedia: t.wikipedia && /^en:/.test(t.wikipedia) ? t.wikipedia.slice(3) : null,
          flags: { dwelling: T().DWELLING.has(p.base.building) && !p.base.amenity && !p.base.historic && !p.base.tourism, military: !!(t.landuse === 'military' || (t.military && !p.stage && !t.historic)), infrastructure: !!((t.power === 'plant' || t.power === 'substation') && !p.stage) }
        }));
      }
      return { records: recs, note: (j.elements || []).length + ' OSM elements; skipped ' + dropped + ' unnamed minor features, ' + smallBiz + ' closed everyday businesses (not heritage), ' + roadLines + ' old railway ways now named as roads or paths' };
    }
  };

  /* ------------------------------------------------------------------ */
  const STATE_MAP = [
    [/demolish|destroyed|razed/i, 'demolished'], [/abandon/i, 'reported-derelict'], [/ruin/i, 'ruin'],
    [/disused|out of (service|use)|unused|closed|decommission|defunct|derelict|vacant|inactive/i, 'reported-disused'],
    [/under construction/i, 'redevelopment'], [/restor|renovat|refurbish/i, 'under-renovation'], [/preserv/i, 'preserved'], [/^in use|operational|in service|open\b/i, 'operational']
  ];
  C.wikidata = {
    id: 'wikidata', name: 'Wikidata (SPARQL)', family: 'Structured knowledge', sourceType: 'structured-knowledge',
    url: 'https://query.wikidata.org/', coverage: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
    data: 'Items with state of use (P5817), end/closure dates (P576, P3999), heritage designations (P1435), national register IDs, Wikipedia links', api: 'Wikidata Query Service', auth: 'None',
    licence: 'CC0 1.0', attribution: 'Wikidata (CC0)', rateLimit: 'One query per scan; radius capped at 40 km', caching: 'Session cache', refresh: 'Live', format: 'SPARQL JSON',
    maxRadiusKm: 40,
    applies: () => ({ ok: true }),
    run: async (a, ctx) => {
      const c = G().centroidOfBbox(a.bbox);
      let r = a.radiusKm || G().coveringRadiusKm(a.bbox);
      let note = '';
      if (r > C.wikidata.maxRadiusKm) { note = 'Radius capped at ' + C.wikidata.maxRadiusKm + ' km around the area centre (partial coverage).'; r = C.wikidata.maxRadiusKm; }
      const center = (a.radiusKm ? a.center : c);
      const around = ' SERVICE wikibase:around { ?item wdt:P625 ?coord . bd:serviceParam wikibase:center "Point(' + center.lon.toFixed(5) + ' ' + center.lat.toFixed(5) + ')"^^geo:wktLiteral ; wikibase:radius "' + r.toFixed(2) + '" . }';
      const ids = ' OPTIONAL { ?item wdt:P1216 ?nhle } OPTIONAL { ?item wdt:P709 ?hes } OPTIONAL { ?item wdt:P1459 ?cadw } OPTIONAL { ?item wdt:P1460 ?nib } OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> } OPTIONAL { ?item wdt:P18 ?image }';
      const idAgg = ' (SAMPLE(?nhle) AS ?nhleId) (SAMPLE(?hes) AS ?hesId) (SAMPLE(?cadw) AS ?cadwId) (SAMPLE(?nib) AS ?nibId) (SAMPLE(?article) AS ?wp) (SAMPLE(?image) AS ?img)';
      // 1) Items with status statements: full detail.  2) Designated items without status: identifiers only (lighter; dense cities timed out live with one combined query).
      const q1 = 'SELECT ?item ?itemLabel ?itemDescription ?coord (GROUP_CONCAT(DISTINCT ?classLabel;separator="|") AS ?classes) (GROUP_CONCAT(DISTINCT CONCAT(?stateLabel, "@", COALESCE(STR(?stFrom), "")); separator="|") AS ?states) (SAMPLE(?inception) AS ?inc) (SAMPLE(?dissolved) AS ?dis) (SAMPLE(?closed) AS ?clo) (SAMPLE(?opened) AS ?ope) (GROUP_CONCAT(DISTINCT ?herLabel;separator="|") AS ?heritage)' + idAgg + ' WHERE {' + around +
        ' { ?item wdt:P5817 [] } UNION { ?item wdt:P576 [] } UNION { ?item wdt:P3999 [] }' +
        ' OPTIONAL { ?item wdt:P31 ?class . ?class rdfs:label ?classLabel . FILTER(LANG(?classLabel)="en") }' +
        ' OPTIONAL { ?item p:P5817 ?st . ?st ps:P5817 ?state . FILTER NOT EXISTS { ?st pq:P582 [] } OPTIONAL { ?st pq:P580 ?stFrom } ?state rdfs:label ?stateLabel . FILTER(LANG(?stateLabel)="en") }' +
        ' OPTIONAL { ?item wdt:P571 ?inception } OPTIONAL { ?item wdt:P576 ?dissolved } OPTIONAL { ?item wdt:P3999 ?closed } OPTIONAL { ?item wdt:P1619 ?opened }' +
        ' OPTIONAL { ?item wdt:P1435 ?her . ?her rdfs:label ?herLabel . FILTER(LANG(?herLabel)="en") }' + ids +
        ' SERVICE wikibase:label { bd:serviceParam wikibase:language "en,cy,gd,ga". } } GROUP BY ?item ?itemLabel ?itemDescription ?coord LIMIT 1500';
      const q2 = 'SELECT ?item ?itemLabel ?coord (SAMPLE(?herLabel) AS ?heritage) (SAMPLE(?classLabel) AS ?classes)' + idAgg + ' WHERE {' + around +
        ' ?item wdt:P1435 ?her . FILTER NOT EXISTS { ?item wdt:P5817 [] } FILTER NOT EXISTS { ?item wdt:P576 [] } FILTER NOT EXISTS { ?item wdt:P3999 [] }' +
        ' ?her rdfs:label ?herLabel . FILTER(LANG(?herLabel)="en") OPTIONAL { ?item wdt:P31 ?class . ?class rdfs:label ?classLabel . FILTER(LANG(?classLabel)="en") }' + ids +
        ' SERVICE wikibase:label { bd:serviceParam wikibase:language "en,cy,gd,ga". } } GROUP BY ?item ?itemLabel ?coord LIMIT 3000';
      const ask = (q) => H().json('https://query.wikidata.org/sparql?' + H().qs({ query: q, format: 'json' }), { signal: ctx.signal, timeoutMs: 65000, headers: { Accept: 'application/sparql-results+json' } });
      const [r1, r2] = await Promise.allSettled([ask(q1), ask(q2)]);
      if (r1.status === 'rejected' && r2.status === 'rejected') throw r1.reason;
      const parts = [];
      if (r1.status === 'rejected') parts.push('status query failed (' + r1.reason.message + ')');
      if (r2.status === 'rejected') parts.push('designations query failed (' + r2.reason.message + ')');
      const j = { results: { bindings: [].concat(r1.status === 'fulfilled' ? r1.value.results.bindings : [], r2.status === 'fulfilled' ? r2.value.results.bindings : []) } };
      if (parts.length) note = (note ? note + ' ' : '') + 'Partial: ' + parts.join('; ') + '.';
      const recs = [];
      const seenQ = new Set();
      for (const b of (j.results && j.results.bindings) || []) {
        const v = (k) => b[k] ? b[k].value : null;
        const qid = v('item').split('/').pop();
        if (seenQ.has(qid)) continue; seenQ.add(qid);
        const label = v('itemLabel');
        if (!label || label === qid) continue;
        const m = (v('coord') || '').match(/Point\(([-\d.eE]+) ([-\d.eE]+)\)/);
        if (!m) continue;
        const classes = (v('classes') || '').split('|').filter(Boolean);
        // Only current (not ended) state-of-use statements, with their start date when given.
        const stateParts = (v('states') || '').split('|').filter(Boolean).map((x) => { const i = x.lastIndexOf('@'); return { label: x.slice(0, i), from: U().wikidataDate(x.slice(i + 1)) }; });
        const states = stateParts.map((x) => x.label);
        const claims = [], events = [];
        for (const st of stateParts) { const hit = STATE_MAP.find(([rx]) => rx.test(st.label)); if (hit) claims.push({ kind: 'status', value: hit[1], subject: 'structure', date: st.from, dateKind: st.from ? 'event' : null, text: 'Wikidata state of use: ' + st.label + (st.from ? ' (since ' + U().fmtDate(st.from) + ')' : ' (no start date given)') }); }
        const inc = U().wikidataDate(v('inc')), dis = U().wikidataDate(v('dis')), clo = U().wikidataDate(v('clo')), ope = U().wikidataDate(v('ope'));
        if (inc) events.push({ date: inc, type: 'construction', label: 'Inception (Wikidata P571)' });
        if (ope) events.push({ date: ope, type: 'opening', label: 'Official opening (Wikidata P1619)' });
        if (clo) { events.push({ date: clo, type: 'closure', label: 'Official closure (Wikidata P3999)' }); claims.push({ kind: 'status', value: 'reported-closed', subject: 'structure', date: clo, dateKind: 'event', text: 'Wikidata date of official closure: ' + U().fmtDate(clo) }); }
        if (clo && ope && U().dateSortKey(ope) > U().dateSortKey(clo)) claims.push({ kind: 'status', value: 'reopened', subject: 'structure', date: ope, dateKind: 'event', text: 'Wikidata official opening (' + U().fmtDate(ope) + ') is later than its closure (' + U().fmtDate(clo) + ').' });
        if (dis) {
          const demol = states.some((s) => /demolish|destroyed/i.test(s));
          events.push({ date: dis, type: demol ? 'demolition' : 'end', label: demol ? 'Demolished (Wikidata P576)' : 'End date recorded (Wikidata P576: dissolved, abolished or demolished)' });
          claims.push({ kind: 'status', value: demol ? 'demolished' : 'historical-record', subject: 'structure', date: dis, dateKind: 'event', text: demol ? 'Wikidata demolition date ' + U().fmtDate(dis) : 'Wikidata records an end date (' + U().fmtDate(dis) + ') without saying whether that was closure, dissolution or demolition.' });
        }
        // Heritage reuse: "decommissioned" on an item Wikidata also classes as a heritage railway or museum describes its ORIGINAL use (Severn Valley Railway, seen live).
        const heritageUse = classes.find((c) => /heritage railway|museum|tourist attraction|visitor attraction/i.test(c));
        const closedStates = claims.filter((c) => c.kind === 'status' && /reported-disused|reported-closed/.test(c.value) && !c.date);
        if (heritageUse && closedStates.length) {
          closedStates.forEach((c) => { c.value = 'repurposed'; c.text = c.text + '. Read as the original use: Wikidata also classes it as a ' + heritageUse + '.'; });
          claims.push({ kind: 'access', value: 'public-attraction', text: 'Wikidata classes this as a ' + heritageUse + '. Confirm opening with the operator.' });
        } else if (closedStates.length && ope && parseInt(ope, 10) >= 1950 && !clo && !dis) {
          // An undated "decommissioned" next to a modern official opening date cannot be ordered: say so instead of guessing.
          claims.push({ kind: 'status', value: 'uncertain', subject: 'structure', date: ope, dateKind: 'event', text: 'Wikidata gives an official opening in ' + U().fmtDate(ope) + ' and an undated closed or decommissioned state; the order cannot be determined from these sources.' });
        }
        const heritage = (v('heritage') || '').split('|').filter(Boolean);
        const isAttraction = classes.some((c) => /museum|tourist attraction|visitor attraction|heritage railway|historic house museum|show cave/i.test(c)) && !claims.some((c) => /closed|disused|derelict|demolished/.test(c.value)) && !claims.some((c) => c.kind === 'access');
        if (isAttraction) claims.push({ kind: 'access', value: 'public-attraction', text: 'Wikidata classifies this as: ' + classes.filter((c) => /museum|attraction|railway|cave/i.test(c)).join(', ') + '. Confirm opening with the operator.' });
        let cats = U().uniq(classes.flatMap((c) => T().fromText(c)));
        if (!cats.length) cats = T().fromText(label, true);
        const img = v('img');
        recs.push(base({
          id: 'wikidata:' + qid, source: 'wikidata', sourceName: 'Wikidata', sourceType: 'structured-knowledge',
          name: label, lat: +m[2], lon: +m[1], precision: 'centroid', categories: cats,
          ids: { wikidata: qid, nhle: v('nhleId'), hes: v('hesId'), cadw: v('cadwId'), ni: v('nibId') },
          claims, events, designations: heritage.map((h) => ({ label: h })), url: 'https://www.wikidata.org/wiki/' + qid, linkLabel: qid,
          licence: 'CC0 1.0', attribution: 'Wikidata (CC0)', description: v('itemDescription'),
          wikipedia: v('wp') ? decodeURIComponent(v('wp').split('/wiki/')[1] || '').replace(/_/g, ' ') : null,
          image: img ? decodeURIComponent(img.split('/Special:FilePath/')[1] || '') : null,
          details: [['Classes', classes.join(', ') || '—'], ['State of use', states.join(', ') || '—'], ['Heritage designation', heritage.join(', ') || '—']]
        }));
      }
      return { records: recs, note: (note ? note + ' ' : '') + recs.length + ' items with status, end-date or designation statements' };
    }
  };

  /* ------------------------------------------------------------------ */
  const NHLE_LAYER = 'https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/arcgis/rest/services/National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer/0';
  C.nhle = {
    id: 'nhle', name: 'Historic England: National Heritage List (listed buildings)', family: 'Official heritage register', sourceType: 'official-register',
    url: 'https://historicengland.org.uk/listing/the-list/', coverage: ['England'],
    data: 'Listed building points: list entry number, name, grade, listing date', api: 'ArcGIS FeatureServer (Historic England open data)', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: '© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026. Released under OGL.', rateLimit: 'Up to 2 pages of 2,000 per scan', caching: 'Session cache', refresh: 'Updated daily by Historic England', format: 'GeoJSON',
    applies: (a) => a.nations.includes('England') ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'England only' },
    run: async (a, ctx) => {
      const cats = ctx.params.categories;
      const all = cats.includes('heritage');
      const words = all ? [] : T().registerKeywords(cats);
      const where = words.length ? words.map((w) => "UPPER(Name) LIKE '%" + w.toUpperCase().replace(/'/g, "''") + "%'").join(' OR ') : '1=1';
      const { features, capped } = await arcgisQuery(NHLE_LAYER, a, ctx, { where, outFields: 'ListEntry,Name,Grade,ListDate,AmendDate,hyperlink' }, 2);
      const recs = features.map((f) => {
        const p = f.properties || {}, pt = firstPoint(f.geometry);
        if (!pt) return null;
        const listed = U().partialDate(p.ListDate);
        return base({
          id: 'nhle:' + p.ListEntry, source: 'nhle', sourceName: 'Historic England (NHLE)', sourceType: 'official-register',
          name: p.Name, lat: pt[1], lon: pt[0], categories: R.resolve.MINOR.test(p.Name) ? [] : T().fromText(p.Name, true), ids: { nhle: p.ListEntry },
          designations: [{ label: 'Listed building', grade: p.Grade ? 'Grade ' + p.Grade : null, date: listed, ref: String(p.ListEntry) }],
          events: listed ? [{ date: listed, type: 'designation', label: 'Listed' + (p.Grade ? ' at Grade ' + p.Grade : '') + ' (NHLE ' + p.ListEntry + ')' }] : [],
          url: p.hyperlink || 'https://historicengland.org.uk/listing/the-list/list-entry/' + p.ListEntry, linkLabel: 'List entry ' + p.ListEntry,
          licence: 'OGL v3.0', attribution: C.nhle.attribution, sourceDate: U().partialDate(p.AmendDate),
          details: [['List entry', String(p.ListEntry)], ['Grade', p.Grade || '—'], ['First listed', listed ? U().fmtDate(listed) : '—'], ['Note', 'Listing records special interest. It says nothing about current use, vacancy or access.']]
        });
      }).filter(Boolean);
      return { records: recs, capped, note: (words.length ? 'Name filter for selected categories; ' : 'All listed buildings; ') + recs.length + ' entries' + (capped ? ' (more exist than were fetched)' : '') };
    }
  };

  const HAR_LAYER = 'https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/ArcGIS/rest/services/Historic%20England%20Heritage%20at%20Risk%20Register%202026%20points/FeatureServer/0';
  C.har = {
    id: 'har', name: 'Historic England: Heritage at Risk Register 2026', family: 'Official heritage register', sourceType: 'official-register',
    url: 'https://historicengland.org.uk/advice/heritage-at-risk/', coverage: ['England'],
    data: 'Register entries (points): list entry, entry name, heritage category, risk methodology, register URL', api: 'ArcGIS FeatureServer', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: '© Historic England 2026. Heritage at Risk Register. Released under OGL.', rateLimit: 'One page per scan', caching: 'Session cache', refresh: 'Annual register', format: 'GeoJSON',
    applies: (a) => a.nations.includes('England') ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'England only' },
    run: async (a, ctx) => {
      const { features, capped } = await arcgisQuery(HAR_LAYER, a, ctx, {}, 1);
      const recs = features.map((f) => {
        const p = f.properties || {}, pt = firstPoint(f.geometry);
        if (!pt) return null;
        return base({
          id: 'har:' + (p.uid || p.List_Entry || p.OBJECTID), source: 'har', sourceName: 'Heritage at Risk Register 2026', sourceType: 'official-register',
          name: p.EntryName, lat: pt[1], lon: pt[0], categories: T().fromText(p.EntryName + ' ' + (p.HeritageCa || ''), true), ids: { nhle: p.List_Entry || null },
          designations: [{ label: 'Heritage at Risk Register 2026', grade: p.HeritageCa || null }],
          events: [{ date: '2026', type: 'heritage-at-risk', label: 'On the Heritage at Risk Register 2026' + (p.HeritageCa ? ' (' + p.HeritageCa + ')' : '') }],
          url: p.URL || 'https://historicengland.org.uk/advice/heritage-at-risk/search-register/', linkLabel: 'Register entry',
          licence: 'OGL v3.0', attribution: C.har.attribution, sourceDate: '2026',
          details: [['Heritage category', p.HeritageCa || '—'], ['Assessment method', p.Risk_Metho || '—'], ['Important', 'Inclusion shows heritage concern. It is not evidence of abandonment or access; some entries are occupied or in use.']]
        });
      }).filter(Boolean);
      return { records: recs, capped, note: recs.length + ' register entries in area' };
    }
  };

  /* ------------------------------------------------------------------ */
  C.planning = {
    id: 'planning', name: 'planning.data.gov.uk: Brownfield land registers', family: 'Planning data', sourceType: 'planning',
    url: 'https://www.planning.data.gov.uk/dataset/brownfield-land', coverage: ['England'],
    data: 'Brownfield land register sites: address, size, planning permission status and type', api: 'Planning Data API (beta)', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: 'Contains public sector information from planning.data.gov.uk, licensed under OGL v3.0', rateLimit: 'One request per scan (first page only with a location filter)', caching: 'Session cache', refresh: 'As local authorities publish', format: 'GeoJSON',
    modes: ['deep'],
    applies: (a, p) => !a.nations.includes('England') ? { ok: false, state: 'not-applicable', reason: 'England only' } : p.mode !== 'deep' ? { ok: false, state: 'not-searched', reason: 'Runs in Deep Research mode' } : { ok: true },
    run: async (a, ctx) => {
      const wkt = G().toWKT(G().simplifyGeometry(a.geometry, 80));
      const url = 'https://www.planning.data.gov.uk/entity.geojson?' + H().qs({ dataset: 'brownfield-land', geometry: wkt, geometry_relation: 'intersects', limit: 500 });
      const j = await H().json(url, { signal: ctx.signal, timeoutMs: 60000 });
      const feats = j.features || [];
      const recs = feats.map((f) => {
        const p = f.properties || {}, pt = firstPoint(f.geometry);
        if (!pt) return null;
        const status = p['planning-permission-status'], type = p['planning-permission-type'], pdate = U().partialDate(p['planning-permission-date']);
        const events = [];
        const entry = U().partialDate(p['entry-date']), start = U().partialDate(p['start-date']);
        if (start) events.push({ date: start, type: 'register', label: 'Added to brownfield land register' });
        if (pdate) events.push({ date: pdate, type: 'planning', label: 'Planning permission: ' + [type, status].filter(Boolean).join(', ') + ' (not evidence that work has started)' });
        return base({
          id: 'planning:' + p.entity, source: 'planning', sourceName: 'Brownfield land register (planning.data.gov.uk)', sourceType: 'planning', kind: 'land-parcel',
          name: p['site-address'] || p.name || ('Brownfield site ' + (p.reference || p.entity)), lat: pt[1], lon: pt[0], precision: 'centroid', categories: ['land'],
          claims: [{ kind: 'status', value: 'awaiting-redevelopment', subject: 'land', date: entry || start, dateKind: 'source-updated', text: 'Listed on a local authority brownfield land register' + (status ? ' (planning permission status: ' + status + ')' : '') + '. This is land, not evidence of a standing building.' }],
          events, url: 'https://www.planning.data.gov.uk/entity/' + p.entity, linkLabel: 'Entity ' + p.entity,
          licence: 'OGL v3.0', attribution: C.planning.attribution, sourceDate: entry,
          details: [['Reference', p.reference || '—'], ['Hectares', p.hectares || '—'], ['Permission status', status || '—'], ['Permission type', type || '—'], ['Organisation', p['organisation-entity'] || '—']]
        });
      }).filter(Boolean);
      return { records: recs, capped: feats.length >= 500, note: recs.length + ' brownfield register sites' };
    }
  };

  /* ------------------------------------------------------------------ */
  const HES_LAYER = 'https://inspire.hes.scot/arcgis/rest/services/HES/Listed_Buildings/MapServer/0';
  C.hes = {
    id: 'hes', name: 'Historic Environment Scotland: Listed buildings', family: 'Official heritage register', sourceType: 'official-register',
    url: 'https://portal.historicenvironment.scot/', coverage: ['Scotland'],
    data: 'Listed building points: designation reference, title, category (A/B/C)', api: 'ArcGIS MapServer (HES INSPIRE)', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: 'Contains Historic Environment Scotland and Ordnance Survey data © Historic Environment Scotland - Scottish Charity No. SC045925 © Crown copyright and database right 2026', rateLimit: 'Up to 2 pages per scan', caching: 'Session cache', refresh: 'Regular HES updates', format: 'GeoJSON',
    applies: (a) => a.nations.includes('Scotland') ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'Scotland only' },
    run: async (a, ctx) => {
      const { features, capped } = await arcgisQuery(HES_LAYER, a, ctx, {}, 1, true);
      const recs = features.map((f) => {
        const p = f.properties || {}, pt = firstPoint(f.geometry);
        if (!pt) return null;
        // ENT_TITLE is the readable name ("Hillbank Mill, Alexander Street, Dundee"); DES_TITLE is the statutory address, often with former names ("… OR BLAKEY'S MILL").
        const ref = pick(p, ['DES_REF', 'des_ref']); const title = pick(p, ['ENT_TITLE', 'DES_TITLE', 'des_title', 'NAME']); const statutory = pick(p, ['DES_TITLE', 'des_title']);
        if (!title) return null;
        const cat = pick(p, ['CATEGORY', 'category']); const desig = U().partialDate(pick(p, ['DESIGNATED', 'designated']));
        const link = pick(p, ['LINK', 'WEBLINK', 'link']);
        return base({
          id: 'hes:' + (ref || p.OBJECTID), source: 'hes', sourceName: 'Historic Environment Scotland', sourceType: 'official-register',
          name: title, altNames: statutory && statutory !== title ? [statutory] : [], lat: pt[1], lon: pt[0], categories: R.resolve.MINOR.test(title) ? [] : U().uniq(T().fromText(title, true).concat(T().fromText(statutory || '', true))), ids: { hes: ref }, sourceDate: U().partialDate(pick(p, ['UPDATED'])),
          designations: [{ label: 'Listed building (Scotland)', grade: cat ? 'Category ' + cat : null, date: desig, ref }],
          events: desig ? [{ date: desig, type: 'designation', label: 'Listed' + (cat ? ' Category ' + cat : '') + ' (' + ref + ')' }] : [],
          url: link && /^https?:/.test(link) ? link : (ref ? 'https://portal.historicenvironment.scot/designation/' + ref : 'https://portal.historicenvironment.scot/'), linkLabel: ref || 'Designation',
          licence: 'OGL v3.0', attribution: C.hes.attribution,
          details: [['Designation', ref || '—'], ['Category', cat || '—'], ['Statutory address', statutory || '—'], ['Local authority', pick(p, ['LOCAL_AUTH']) || '—'], ['Position', pick(p, ['PRECISION']) || '—'], ['Note', 'Listing records special interest. It says nothing about current use, vacancy or access.']]
        });
      }).filter(Boolean);
      return { records: recs, capped, note: recs.length + ' listed buildings' };
    }
  };

  C.cadw = {
    id: 'cadw', name: 'Cadw: Listed buildings (DataMapWales)', family: 'Official heritage register', sourceType: 'official-register',
    url: 'https://cadw.gov.wales/advice-support/cof-cymru/search-cadw-records', coverage: ['Wales'],
    data: 'Listed buildings in Wales: record number, bilingual names, grade', api: 'OGC WFS (GeoServer, DataMapWales)', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: 'Designated Historic Asset GIS Data, The Welsh Historic Environment Service (Cadw), 2026, licensed under the Open Government Licence', rateLimit: 'One request (≤1,500 features) per scan', caching: 'Session cache', refresh: 'Regular Cadw updates', format: 'GeoJSON',
    applies: (a) => a.nations.includes('Wales') ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'Wales only' },
    run: async (a, ctx) => {
      const b = a.bbox;
      const url = 'https://datamap.gov.wales/geoserver/ows?' + H().qs({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typename: 'inspire-wg:Cadw_ListedBuildings', outputFormat: 'json', srsName: 'EPSG:4326', bbox: [b[0], b[1], b[2], b[3]].map((x) => x.toFixed(5)).join(',') + ',EPSG:4326', maxFeatures: 1500 });
      const j = await H().json(url, { signal: ctx.signal, timeoutMs: 45000 });
      const feats = j.features || [];
      const recs = feats.map((f) => {
        const p = f.properties || {}, pt = firstPoint(f.geometry);
        if (!pt) return null;
        const ref = pick(p, ['RecordNumber', 'Record_Number', 'record_no', 'RecordNo', 'LBRef', 'Reference', 'ref']);
        const en = pick(p, ['Name', 'NameEnglish', 'Name_En', 'name_en', 'Title', 'name']);
        const cy = pick(p, ['NameWelsh', 'Name_Cy', 'name_cy', 'Enw']);
        const grade = pick(p, ['Grade', 'grade', 'GradeEnglish']);
        const date = U().partialDate(pick(p, ['DateDesignated', 'Date_Designated', 'Designated', 'date_designated', 'DateListed']));
        const name = en || cy;
        if (!name) return null;
        return base({
          id: 'cadw:' + (ref || f.id), source: 'cadw', sourceName: 'Cadw', sourceType: 'official-register',
          name, altNames: cy && cy !== name ? [cy] : [], lat: pt[1], lon: pt[0], categories: T().fromText(name, true), ids: { cadw: ref },
          designations: [{ label: 'Listed building (Wales)', grade: grade ? 'Grade ' + String(grade).replace(/^grade\s*/i, '') : null, date, ref: ref ? String(ref) : null }],
          events: date ? [{ date, type: 'designation', label: 'Listed' + (grade ? ' Grade ' + grade : '') }] : [],
          url: 'https://cadw.gov.wales/advice-support/cof-cymru/search-cadw-records', linkLabel: ref ? 'Search Cadw for record ' + ref : 'Search Cadw records',
          licence: 'OGL v3.0', attribution: C.cadw.attribution,
          details: [['Record number', ref ? String(ref) : '—'], ['Name (Cymraeg)', cy || '—'], ['Grade', grade || '—'], ['Note', 'Listing records special interest. It says nothing about current use, vacancy or access.']]
        });
      }).filter(Boolean);
      return { records: recs, capped: feats.length >= 1500, note: recs.length + ' listed buildings' + (feats[0] ? '' : '') };
    }
  };

  const HED = 'https://services2.arcgis.com/BdBkthNLO9mzGAMO/ArcGIS/rest/services/Historic_Environment_Division_GIS_Data/FeatureServer/';
  const DWELLING_USE = /\b(house|dwelling|cottage|residence|residential|farmhouse|farm house|villa|flat|apartment|bungalow|manse|rectory|vicarage)\b/i;
  C.hed = {
    id: 'hed', name: 'NI Historic Environment Division (DfC)', family: 'Official heritage register', sourceType: 'official-register',
    url: 'https://www.communities-ni.gov.uk/topics/historic-environment', coverage: ['Northern Ireland'],
    data: 'Historic Buildings Record (listed buildings: current/former use, derelict flag), Industrial Heritage Record, Heritage at Risk NI, Defence Heritage Record', api: 'ArcGIS FeatureServer (DfC)', auth: 'None',
    licence: 'Open Government Licence v3.0', attribution: 'Historic Environment Division, Department for Communities. Contains public sector information licensed under OGL v3.0', rateLimit: 'Four layer queries per scan', caching: 'Session cache', refresh: 'Monthly', format: 'GeoJSON',
    applies: (a) => a.nations.includes('Northern Ireland') ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'Northern Ireland only' },
    run: async (a, ctx) => {
      const layers = await Promise.allSettled([1, 2, 3, 4].map((n) => arcgisQuery(HED + n, a, ctx, {}, 1)));
      const recs = []; const failed = [];
      const [hbr, ihr, har, dhr] = layers.map((l, i) => { if (l.status === 'rejected') { failed.push(['HBR', 'IHR', 'HARNI', 'DHR'][i] + ': ' + l.reason.message); return []; } return l.value.features; });
      for (const f of hbr) {
        const p = f.properties || {}, pt = firstPoint(f.geometry); if (!pt) continue;
        const name = p.Address || ('Historic building ' + p.HB_ref);
        const cur = p.CurrentUse || '', former = p.FormerUse || '';
        const dwelling = DWELLING_USE.test(cur) || (!cur && DWELLING_USE.test(former));
        const claims = [];
        if (/vacant|unused|disused/i.test(cur) && !yes(p.Derelict)) claims.push({ kind: 'status', value: 'reported-disused', subject: 'structure', date: null, text: 'Current use recorded as "' + cur + '" in the NI Historic Buildings Record (survey date not given).' });
        if (yes(p.Derelict)) claims.push({ kind: 'status', value: 'reported-derelict', subject: 'structure', date: null, text: 'Recorded as derelict in the NI Historic Buildings Record (survey date not given).' });
        const words = (x) => new Set(x.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3));
        const overlap = [...words(cur)].some((w) => words(former).has(w));
        if (cur && former && !overlap && !/vacant|unused|derelict|disused/i.test(cur) && !yes(p.Derelict)) claims.push({ kind: 'status', value: 'repurposed', subject: 'structure', date: null, text: 'Former use "' + former + '", current use "' + cur + '" (NI Historic Buildings Record).' });
        recs.push(base({
          id: 'ni:' + p.HB_ref, source: 'hed', sourceName: 'NI Historic Buildings Record', sourceType: 'official-register',
          name, lat: pt[1], lon: pt[0], categories: U().uniq(T().fromText(name, true).concat(T().fromText(cur + ' ' + former, true))), ids: { ni: p.HB_ref },
          designations: [{ label: 'Listed building (Northern Ireland)', grade: p.CurrentGra ? 'Grade ' + p.CurrentGra : null, ref: p.HB_ref }],
          events: (p.Date_Const ? [{ date: U().partialDate(p.Date_Const), type: 'construction', label: 'Date of construction: ' + p.Date_Const }] : []).concat(former ? [{ date: null, type: 'former-use', label: 'Former use: ' + former }] : []),
          claims, url: 'https://www.communities-ni.gov.uk/articles/listed-buildings', linkLabel: 'HB ref ' + p.HB_ref,
          licence: 'OGL v3.0', attribution: C.hed.attribution, flags: { dwelling },
          details: [['HB reference', p.HB_ref || '—'], ['Grade', p.CurrentGra || '—'], ['Current use', cur || '—'], ['Former use', former || '—'], ['Townland', p.Townland || '—'], ['Council', p.Council || '—']]
        }));
      }
      for (const f of ihr) {
        const p = f.properties || {}, pt = firstPoint(f.geometry); if (!pt) continue;
        const type = p.X_TYPE || 'Industrial site', where = p.LOCATION || p.TD || '';
        recs.push(base({
          id: 'ni-ihr:' + (p.IHR || p.OBJECTID), source: 'hed', sourceName: 'NI Industrial Heritage Record', sourceType: 'official-register',
          name: type + (where ? ', ' + where : ''), lat: pt[1], lon: pt[0], categories: U().uniq(['industrial'].concat(T().fromText(type, true))),
          url: 'https://www.communities-ni.gov.uk/topics/historic-environment', linkLabel: 'IHR ' + (p.IHR || ''),
          licence: 'OGL v3.0', attribution: C.hed.attribution, sourceDate: U().partialDate(p.UPDATEDATE),
          details: [['IHR reference', p.IHR || '—'], ['Type', type], ['Location', where || '—'], ['Updated', U().partialDate(p.UPDATEDATE) || '—']]
        }));
      }
      for (const f of har) {
        const p = f.properties || {}, pt = firstPoint(f.geometry); if (!pt) continue;
        const added = U().partialDate(p.Date_Added);
        recs.push(base({
          id: 'ni-har:' + (p.BHARNI_Ref || p.OBJECTID), source: 'hed', sourceName: 'Heritage at Risk NI', sourceType: 'official-register',
          name: p.Address || ('Heritage at Risk ' + p.BHARNI_Ref), lat: pt[1], lon: pt[0], categories: T().fromText(p.Address || '', true), ids: { ni: p.HB_Ref || null },
          designations: [{ label: 'Heritage at Risk NI', grade: p.Category || null }],
          events: [{ date: added, type: 'heritage-at-risk', label: 'Added to Heritage at Risk NI' }],
          url: 'https://apps.communities-ni.gov.uk/harni/', linkLabel: 'HARNI ' + (p.BHARNI_Ref || ''),
          licence: 'OGL v3.0', attribution: C.hed.attribution,
          details: [['HARNI reference', p.BHARNI_Ref || '—'], ['Category', p.Category || '—'], ['Important', 'Inclusion shows heritage concern, not abandonment or access.']]
        }));
      }
      for (const f of dhr) {
        const p = f.properties || {}, pt = firstPoint(f.geometry); if (!pt) continue;
        const cond = p.condition || '';
        recs.push(base({
          id: 'ni-dhr:' + (p.dhr_number || p.OBJECTID), source: 'hed', sourceName: 'NI Defence Heritage Record', sourceType: 'official-register',
          name: p.site_name || p.site_type || 'Defence heritage site', lat: pt[1], lon: pt[0], categories: ['military'],
          claims: /destroyed|demolished|removed/i.test(cond) ? [{ kind: 'status', value: 'demolished', subject: 'structure', date: U().partialDate(p.date_visited), text: 'Condition recorded as "' + cond + '" (NI Defence Heritage Record).' }] : [],
          description: p.general_history ? String(p.general_history).slice(0, 400) : null, flags: { heritageMilitary: true },
          url: 'https://www.communities-ni.gov.uk/topics/historic-environment', linkLabel: 'DHR ' + (p.dhr_number || ''),
          licence: 'OGL v3.0', attribution: C.hed.attribution,
          details: [['DHR number', p.dhr_number || '—'], ['Type', p.site_type || '—'], ['Period', p.period || '—'], ['Condition', cond || '—']]
        }));
      }
      if (failed.length === 4) throw new (H().SourceError)('http', failed.join('; '));
      return { records: recs, note: hbr.length + ' historic buildings, ' + ihr.length + ' industrial, ' + har.length + ' at risk, ' + dhr.length + ' defence' + (failed.length ? ' · failed: ' + failed.join('; ') : '') };
    }
  };

  /* ------------------------------------------------------------------ */
  C.gdelt = {
    id: 'gdelt', name: 'GDELT DOC 2.0 news search', family: 'News discovery', sourceType: 'news',
    url: 'https://www.gdeltproject.org/', coverage: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
    data: 'Recent online news (rolling ~3-month window): headline, publisher domain, date seen, URL', api: 'GDELT DOC 2.0 API', auth: 'None',
    licence: 'GDELT metadata free to use with attribution; articles remain the publishers\' copyright', attribution: 'News discovery by the GDELT Project', rateLimit: 'One request per scan, ≥5 s apart', caching: 'Session cache; RELIC stores headline, link and date only', refresh: 'Every 15 minutes', format: 'JSON',
    applies: (a) => a.newsName ? { ok: true } : { ok: false, state: 'not-applicable', reason: 'No place name for this area (map view or drawn area)' },
    run: async (a, ctx) => {
      // "Derry/Londonderry" broke GDELT's parser live ("query was too short or too long"): use the first name form.
      const place = String(a.newsName).split('/')[0].replace(/["()]/g, '').trim();
      const query = '"' + place + '" (closed OR closure OR closes OR demolition OR demolished OR derelict OR abandoned OR restoration OR restored OR reopen OR reopens OR "planning application" OR "listed building" OR heritage OR conversion OR converted) sourcecountry:UK';
      const url = 'https://api.gdeltproject.org/api/v2/doc/doc?' + H().qs({ query, mode: 'ArtList', maxrecords: 100, format: 'json', sort: 'DateDesc' });
      C.gdelt.lastQuery = query;
      let raw;
      // GDELT answers browsers when its one-request-per-5-seconds limit is respected; its rate-limit and error responses carry no CORS header, so they surface as network errors. Wait and retry once.
      for (let attempt = 0; ; attempt++) {
        try { raw = await H().request(url, { signal: ctx.signal, timeoutMs: 30000, as: 'text', cache: attempt === 0 }); break; }
        catch (e) {
          if (e.kind !== 'network') throw e;
          if (attempt === 0) { await U().sleep(6500, ctx.signal); continue; }
          throw new (H().SourceError)('restricted', 'GDELT did not return a readable response (it rate-limits to one request every 5 seconds and its error responses block browser access). Open the results on GDELT and import them from the News view, or rescan in a minute.');
        }
      }
      let j;
      try { j = JSON.parse(raw); } catch (e) { throw new (H().SourceError)('parse', 'GDELT: ' + String(raw).slice(0, 140)); }
      const arts = C.gdelt.toArticles(j.articles || [], a.label, place);
      return { records: [], articles: arts, note: arts.length + ' articles mentioning "' + place + '" with heritage or closure terms' };
    }
  };

  C.gdelt.toArticles = (list, area, place) => list.filter((x) => !x.language || /english/i.test(x.language)).filter((x) => x.url && x.title).map((x) => ({
    id: 'gdelt:' + x.url, title: U().stripHtml(x.title), url: x.url, publisher: x.domain || (x.url.match(/^https?:\/\/([^/]+)/) || [])[1] || '', seendate: x.seendate, sourcecountry: x.sourcecountry,
    retrievedAt: nowIso(), classification: R.news.classify(U().stripHtml(x.title), x.seendate), area, place
  }));
  C.gdelt.viewUrl = (query, format) => 'https://api.gdeltproject.org/api/v2/doc/doc?' + H().qs({ query, mode: 'ArtList', maxrecords: 100, format: format || 'html', sort: 'DateDesc' });
  /* User-assisted import of a GDELT JSON (format=json) or CSV export. */
  C.gdelt.parseImport = (text) => {
    const t = String(text || '').trim();
    if (t.startsWith('{')) return JSON.parse(t).articles || [];
    const rows = t.split(/\r?\n/).filter(Boolean).map((l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; });
    const head = rows.shift().map((h) => h.toLowerCase());
    const col = (...names) => head.findIndex((h) => names.some((n) => h.includes(n)));
    const iu = col('url'), it = col('title'), id = col('date', 'seen');
    if (iu < 0 || it < 0) throw new Error('Unrecognised GDELT file: expected URL and Title columns');
    return rows.map((r) => ({ url: r[iu], title: r[it], seendate: id >= 0 ? r[id].replace(/[^0-9T]/g, '').replace(/^(\d{8})(\d{6})$/, '$1T$2Z') : null }));
  };

  C.ORDER = ['osm', 'wikidata', 'nhle', 'har', 'hes', 'cadw', 'hed', 'planning', 'gdelt'];
  C.list = () => C.ORDER.map((k) => C[k]);
  R.connectors = C;
})(globalThis.RELIC = globalThis.RELIC || {});
