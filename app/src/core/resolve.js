/* RELIC entity resolution.
   Groups source records that describe the same physical place, keeps every
   association's reason, refuses merges between records carrying different
   official identifiers, and keeps land parcels separate from structures. */
(function (R) {
  'use strict';
  const X = {};
  const U = () => R.util, G = () => R.geo, S = () => R.status;

  const STOP = new Set(['the', 'of', 'and', 'former', 'old', 'disused', 'abandoned', 'derelict', 'site', 'building', 'buildings', 'ltd', 'limited', 'plc', 'co', 'company', 'uk', 'listed', 'remains', 'adjoining', 'attached', 'to', 'at', 'in', 'on', 'a', 'an', 'its', 'with', 'formerly', 'known', 'as', 'now', 'grade']);
  const GENERIC = new Set(['church', 'chapel', 'mill', 'hotel', 'station', 'school', 'hospital', 'cinema', 'theatre', 'house', 'hall', 'street', 'road', 'lane', 'park', 'centre', 'works', 'farm', 'cottage', 'cottages', 'st', 'saint', 'mary', 'john', 'new', 'high', 'north', 'south', 'east', 'west', 'upper', 'lower', 'great', 'little', 'railway', 'public', 'inn', 'arms', 'bridge', 'castle', 'tower', 'wall', 'walls', 'gate', 'gates', 'lodge', 'court', 'place', 'square', 'row', 'terrace', 'way']);
  X.ID_KEYS = ['wikidata', 'nhle', 'hes', 'cadw', 'ni'];
  const ID_LABEL = { wikidata: 'Wikidata item', nhle: 'National Heritage List for England entry', hes: 'Historic Environment Scotland designation', cadw: 'Cadw record', ni: 'NI Historic Buildings reference' };

  /* Minor listed structures (walls, tombs, kiosks…) stay searchable but rank below buildings. */
  X.MINOR = /\b(walls?|gate ?piers?|gates|railings|tombs?|headstones?|chest tomb|monument to|memorial|milestones?|boundary (stone|post)|telephone kiosk|k6|pumps?|lamp ?posts?|mounting block|steps|outbuildings?|storeroom|stables?|barns?|cart ?shed|dovecote|pigsty|privy|well ?head|sundial|cross base|churchyard cross|lychgate|garden wall|ha-ha|urn|statue)\b/i;

  X.normName = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/\bsaint\b/g, 'st').replace(/\bst\./g, 'st')
    .replace(/['’]/g, '').replace(/[^a-z0-9À-ɏ ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w));
  X.nameSim = (a, b) => {
    const A = new Set(X.normName(a)), B = new Set(X.normName(b));
    if (!A.size || !B.size) return 0;
    let inter = 0; A.forEach((w) => { if (B.has(w)) inter++; });
    const union = A.size + B.size - inter;
    return 0.5 * (inter / Math.min(A.size, B.size)) + 0.5 * (inter / union);
  };
  X.distinctiveTokens = (s) => X.normName(s).filter((w) => !GENERIC.has(w) && w.length >= 3 && !/^\d+$/.test(w));

  const normId = (k, v) => {
    if (v == null || v === '') return null;
    const s = String(v).trim().toUpperCase();
    if (k === 'hes') return s.replace(/^LB\s*/, 'LB').replace(/^(\d+)$/, 'LB$1');
    if (k === 'ni') return s.replace(/\s+/g, '');
    if (k === 'wikidata') return /^Q\d+$/.test(s) ? s : null;
    return s.replace(/\.0$/, '');
  };

  /* Union-find with per-cluster identifier sets for the merge guard. */
  function DSU(records) {
    const parent = records.map((_, i) => i);
    const ids = records.map((r) => { const m = {}; X.ID_KEYS.forEach((k) => { const v = normId(k, r.ids && r.ids[k]); if (v) m[k] = new Set([v]); }); return m; });
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    // Two clusters that carry different identifiers of the same kind are different places.
    const clash = (a, b) => X.ID_KEYS.some((k) => ids[a][k] && ids[b][k] && ![...ids[a][k]].some((v) => ids[b][k].has(v)));
    const union = (i, j, force) => {
      const a = find(i), b = find(j);
      if (a === b) return 'same';
      if (!force && clash(a, b)) return 'clash';
      parent[b] = a;
      X.ID_KEYS.forEach((k) => { if (ids[b][k]) { ids[a][k] = ids[a][k] || new Set(); ids[b][k].forEach((v) => ids[a][k].add(v)); } });
      return 'merged';
    };
    return { find, union };
  }

  X.build = (records, overrides, now) => {
    const ov = overrides || { merges: [], splits: [] };
    const splits = new Set(ov.splits || []);
    const recs = records.filter((r) => isFinite(r.lat) && isFinite(r.lon) && r.kind !== 'article');
    const dsu = DSU(recs);
    const assoc = [];
    const stats = { byIdentifier: 0, byNameProximity: 0, byLinear: 0, refusedClash: 0, manual: 0, relations: 0 };
    const index = new Map(recs.map((r, i) => [r.id, i]));

    // 1. Shared identifiers.
    const byId = {};
    recs.forEach((r, i) => {
      if (splits.has(r.id)) return;
      X.ID_KEYS.forEach((k) => { const v = normId(k, r.ids && r.ids[k]); if (v) (byId[k + ':' + v] = byId[k + ':' + v] || []).push(i); });
    });
    for (const [key, list] of Object.entries(byId)) {
      for (let j = 1; j < list.length; j++) {
        const res = dsu.union(list[0], list[j]);
        if (res === 'merged') { stats.byIdentifier++; assoc.push({ a: recs[list[0]].id, b: recs[list[j]].id, reason: 'Shared ' + ID_LABEL[key.split(':')[0]] + ' (' + key.split(':').slice(1).join(':') + ')', strength: 'strong' }); }
        else if (res === 'clash') stats.refusedClash++;
      }
    }

    // 2. Name + proximity within a spatial grid (~550 m cells).
    const cell = (r) => Math.floor(r.lat / 0.005) + ':' + Math.floor(r.lon / 0.008);
    const grid = {};
    recs.forEach((r, i) => { (grid[cell(r)] = grid[cell(r)] || []).push(i); });
    const near = (i) => {
      const r = recs[i], cy = Math.floor(r.lat / 0.005), cx = Math.floor(r.lon / 0.008), out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) (grid[(cy + dy) + ':' + (cx + dx)] || []).forEach((j) => { if (j > i) out.push(j); });
      return out;
    };
    recs.forEach((a, i) => {
      if (splits.has(a.id) || a.kind === 'land-parcel') return;
      for (const j of near(i)) {
        const b = recs[j];
        if (splits.has(b.id) || b.kind === 'land-parcel') continue;
        if (a.nameIsDescriptive || b.nameIsDescriptive || !a.name || !b.name) continue;
        // A linear feature (old railway) and a structure can share a name and sit side by side (the 1879 Tay Bridge piers beside today's bridge, seen live): never merge them by name.
        if ((a.kind === 'linear') !== (b.kind === 'linear')) continue;
        const d = G().distM(a, b);
        const sim = X.nameSim(a.name, b.name);
        const sameSource = a.source === b.source;
        let reason = null, strength = null;
        if (sameSource) { if (sim >= 0.9 && d <= 40) { reason = 'Same source, matching name ' + Math.round(d) + ' m apart'; strength = 'moderate'; } }
        else if (sim >= 0.75 && d <= 60) { reason = 'Similar names (' + sim.toFixed(2) + ') ' + Math.round(d) + ' m apart'; strength = 'moderate'; }
        else if (sim >= 0.5 && d <= 25 && a.categories.some((c) => b.categories.includes(c))) { reason = 'Partly similar names (' + sim.toFixed(2) + '), same category, ' + Math.round(d) + ' m apart'; strength = 'limited'; }
        if (!reason) continue;
        const res = dsu.union(i, j);
        if (res === 'merged') { stats.byNameProximity++; assoc.push({ a: a.id, b: b.id, reason, strength }); }
        else if (res === 'clash') stats.refusedClash++;
      }
    });

    // 3. Linear features (old railway lines) split into many ways.
    const lin = recs.map((r, i) => [r, i]).filter(([r]) => r.kind === 'linear' && r.name && !splits.has(r.id));
    for (let x = 0; x < lin.length; x++) for (let y = x + 1; y < lin.length; y++) {
      const [a, i] = lin[x], [b, j] = lin[y];
      if (X.normName(a.name).join(' ') === X.normName(b.name).join(' ') && G().distM(a, b) < 3000) {
        if (dsu.union(i, j) === 'merged') { stats.byLinear++; assoc.push({ a: a.id, b: b.id, reason: 'Same named linear feature within 3 km', strength: 'moderate' }); }
      }
    }

    // 4. Manual merges (user decisions win, and are labelled as such).
    (ov.merges || []).forEach(([p, q]) => {
      if (index.has(p) && index.has(q) && dsu.union(index.get(p), index.get(q), true) === 'merged') { stats.manual++; assoc.push({ a: p, b: q, reason: 'Merged manually by you', strength: 'manual' }); }
    });

    // Assemble clusters.
    const clusters = {};
    recs.forEach((r, i) => { const k = dsu.find(i); (clusters[k] = clusters[k] || []).push(r); });
    const entities = Object.values(clusters).map((rs) => X.assemble(rs, assoc, now));

    // Relations: structures that sit within/near land parcels (kept separate).
    const parcels = entities.filter((e) => e.kind === 'land-parcel');
    for (const p of parcels) {
      for (const e of entities) {
        if (e === p || e.kind === 'land-parcel') continue;
        if (G().distM(p, e) <= 80) { p.related.push({ id: e.id, name: e.name, reason: 'Structure record within 80 m of this land record' }); e.related.push({ id: p.id, name: p.name, reason: 'Within 80 m of a land record' }); stats.relations++; }
      }
    }
    return { entities, associations: assoc, stats };
  };

  const SOURCE_RANK = { wikidata: 1, nhle: 2, hes: 2, cadw: 2, hed: 2, har: 3, osm: 4, planning: 5 };

  X.assemble = (rs, assoc, now) => {
    const sorted = rs.slice().sort((a, b) => (SOURCE_RANK[a.source] || 9) - (SOURCE_RANK[b.source] || 9));
    const named = sorted.filter((r) => r.name && !r.nameIsDescriptive);
    const display = (named[0] || sorted[0]);
    let name = display.name || 'Unnamed record';
    if (name === name.toUpperCase() && /[A-Z]{3}/.test(name)) name = U().titleCase(name);
    const ids = {};
    rs.forEach((r) => X.ID_KEYS.forEach((k) => { const v = normId(k, r.ids && r.ids[k]); if (v && !ids[k]) ids[k] = v; }));
    const idKey = X.ID_KEYS.find((k) => ids[k]);
    const id = idKey ? idKey + ':' + ids[idKey] : rs.map((r) => r.id).sort()[0];
    const pos = sorted.find((r) => r.precision === 'exact' && r.source !== 'wikidata') || sorted.find((r) => r.precision === 'exact') || sorted[0];
    const altSet = new Map();
    const normPrimary = X.normName(name).join(' ');
    rs.forEach((r) => [r.name].concat(r.altNames || []).forEach((n) => {
      if (!n || (r.nameIsDescriptive && n === r.name)) return;
      const nn = X.normName(n).join(' ');
      if (nn && nn !== normPrimary && !altSet.has(nn)) altSet.set(nn, { name: n === n.toUpperCase() && /[A-Z]{3}/.test(n) ? U().titleCase(n) : n, source: r.sourceName });
    }));
    const claims = [], events = [], designations = [], links = [], details = [];
    rs.forEach((r) => {
      const w = S().SOURCE_WEIGHT[r.sourceType] || 1;
      (r.claims || []).forEach((c) => claims.push(Object.assign({ sourceId: r.id, source: r.source, sourceName: r.sourceName, sourceType: r.sourceType, weight: w, group: r.source, url: r.url }, c)));
      (r.events || []).forEach((ev) => events.push(Object.assign({ sourceId: r.id, sourceName: r.sourceName, group: r.source, url: r.url, quality: r.sourceType === 'official-register' ? 'Official record' : r.sourceType === 'structured-knowledge' ? 'Structured open data' : r.sourceType === 'news' ? 'News report' : 'Community open data' }, ev)));
      (r.designations || []).forEach((d) => designations.push(Object.assign({ sourceId: r.id, sourceName: r.sourceName }, d)));
      if (r.url) links.push({ label: r.sourceName + (r.linkLabel ? ': ' + r.linkLabel : ''), url: r.url, withheld: false });
      (r.links || []).forEach((l) => links.push(l));
    });
    let cats = U().uniq(rs.flatMap((r) => r.categories || []));
    if (cats.length > 1) cats = cats.filter((c) => c !== 'heritage'); // a specific category beats the generic one
    const kind = rs.every((r) => r.kind === 'land-parcel') ? 'land-parcel' : rs.some((r) => r.kind === 'linear') && rs.every((r) => r.kind !== 'structure') ? 'linear' : 'structure';
    const recIds = new Set(rs.map((r) => r.id));
    const e = {
      id, name, altNames: Array.from(altSet.values()), kind,
      lat: pos.lat, lon: pos.lon, precision: pos.precision || 'exact',
      categories: cats.length ? cats : ['heritage'],
      ids, records: rs.map((r) => ({ id: r.id, source: r.source, sourceName: r.sourceName, sourceType: r.sourceType, name: r.name, url: r.url, licence: r.licence, attribution: r.attribution, retrievedAt: r.retrievedAt, sourceDate: r.sourceDate, details: r.details || [], lat: r.lat, lon: r.lon, precision: r.precision })),
      associations: assoc.filter((a) => recIds.has(a.a) || recIds.has(a.b)),
      claims, events: events.sort((a, b) => (U().dateSortKey(a.date) || 0) - (U().dateSortKey(b.date) || 0)),
      designations, links, details,
      wikipedia: (rs.find((r) => r.wikipedia) || {}).wikipedia || null,
      image: (rs.find((r) => r.image) || {}).image || null,
      description: (rs.find((r) => r.description) || {}).description || null,
      base: Object.assign({}, ...rs.map((r) => r.base || {})),
      flags: Object.assign({ minor: X.MINOR.test(name) }, ...rs.map((r) => r.flags || {})),
      related: [], articles: []
    };
    X.evaluate(e, now);
    return e;
  };

  /* (Re)compute assessments, used again after news is attached. */
  X.evaluate = (e, now) => {
    e.status = S().assessStatus(e.claims, now);
    e.access = S().assessAccess(e.claims);
    if (e.kind === 'land-parcel' && e.status.key === 'uncertain') e.status.note = 'Land record only. It does not show whether any building stands on the site.';
    const strongest = e.associations.some((a) => a.strength === 'strong' || a.strength === 'manual') ? 'Strong evidence'
      : e.associations.some((a) => a.strength === 'moderate') ? 'Moderate evidence'
        : e.associations.length ? 'Limited evidence' : null;
    e.assessments = {
      identity: e.records.length === 1
        ? { confidence: e.precision === 'approx' ? 'Limited evidence' : 'Moderate evidence', note: 'Single source record' + (e.precision === 'approx' ? ' with approximate coordinates' : '') }
        : { confidence: strongest || 'Limited evidence', note: e.records.length + ' records associated' },
      history: S().assessHistory(e),
      status: { confidence: e.status.confidence },
      access: { confidence: e.access.confidence },
      freshness: S().assessFreshness([].concat(e.claims.map((c) => c.date), e.events.map((v) => v.date), e.records.map((r) => r.sourceDate)), now)
    };
    e.marker = S().markerClass(e);
    e.rank = S().evidenceRank(e);
    const firstDate = e.events.map((v) => U().dateSortKey(v.date)).filter(Boolean).sort((a, b) => a - b)[0];
    e.earliestYear = firstDate ? Math.floor(firstDate / 10000) : null;
    return e;
  };

  /* Link area-level news articles to entities when the headline names them. */
  X.attachArticles = (entities, articles, now) => {
    const linked = new Set();
    for (const a of articles) {
      const title = String(a.title || '').toLowerCase();
      for (const e of entities) {
        if (e.kind === 'land-parcel' || (e.sensitivity && e.sensitivity.level !== 'ok')) continue;
        const toks = X.distinctiveTokens(e.name);
        if (!toks.length) continue;
        const hit = toks.filter((t) => new RegExp('\\b' + t.replace(/[^a-z0-9]/g, '') + '\\b').test(title));
        const typeWord = X.normName(e.name).find((w) => GENERIC.has(w) && w.length > 3 && title.includes(w));
        const ok = (hit.length >= 2) || (hit.length === 1 && hit[0].length >= 5 && typeWord);
        if (!ok) continue;
        const cls = a.classification;
        const group = 'news:' + R.news.storyKey(a.title);
        e.articles.push(Object.assign({ matchReason: 'Headline mentions ' + hit.map((h) => '"' + h + '"').join(' and ') + (typeWord ? ' and "' + typeWord + '"' : '') }, a));
        e.events.push({ date: cls.date, type: cls.primary || 'news', label: cls.label, text: a.title, sourceId: a.id, sourceName: a.publisher, group, url: a.url, quality: 'News report (headline match, limited identity)' });
        if (cls.status) e.claims.push({ kind: 'status', value: cls.status, subject: cls.subject, date: cls.date, dateKind: 'published', text: cls.label + ': "' + a.title + '"', sourceId: a.id, source: 'news', sourceName: a.publisher, sourceType: 'news', weight: S().SOURCE_WEIGHT.news, group, url: a.url });
        linked.add(a.id);
        X.evaluate(e, now);
      }
    }
    return linked;
  };

  R.resolve = X;
})(globalThis.RELIC = globalThis.RELIC || {});
