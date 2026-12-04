/* RELIC discovery pipeline. Every stage reports real counts from real work;
   nothing is animated for show. Cancellation keeps genuine partial results. */
(function (R) {
  'use strict';
  const P = {};
  const U = () => R.util;

  P.STAGES = [
    ['resolve', 'Resolve the geographic area'], ['validate', 'Validate the search boundary'], ['coverage', 'Determine source coverage'],
    ['datasets', 'Load local licensed datasets'], ['query', 'Query source connectors'], ['extract', 'Extract historical entities'],
    ['events', 'Identify reported events'], ['match', 'Match entities across sources'], ['aliases', 'Resolve aliases and former names'],
    ['dedupe', 'Detect duplicate records'], ['conflicts', 'Evaluate conflicting information'], ['status', 'Assess current status'],
    ['evidence', 'Determine evidence quality'], ['safety', 'Apply privacy and sensitive-site rules'], ['present', 'Prepare map results'],
    ['summaries', 'Generate area summary'], ['save', 'Save research metadata']
  ];
  P.SOURCE_STATES = {
    pending: 'Waiting', running: 'Searching', ok: 'Returned results', zero: 'Returned zero results', failed: 'Failed', 'not-applicable': 'Not applicable to this area',
    'not-configured': 'Not configured', 'skipped-budget': 'Skipped: area over limit', cancelled: 'Cancelled', disabled: 'Disabled in settings', 'not-searched': 'Not searched in this mode', restricted: 'Restricted by provider (link and import offered)'
  };

  P.run = (params, hooks) => {
    const ctrl = new AbortController();
    const job = {
      id: U().uid('job'), params, area: params.area, startedAt: new Date().toISOString(), finishedAt: null, cancelled: false,
      stages: {}, sources: {}, counts: { retrieved: 0, outsideArea: 0, duplicates: 0, entities: 0, strongStatus: 0, uncertain: 0, articles: 0 },
      withheld: {}, generalised: {}, errors: [], entities: [], articles: [], associations: [], stats: {}
    };
    P.STAGES.forEach(([id, label]) => { job.stages[id] = { id, label, state: 'pending', detail: '' }; });
    const emit = () => hooks && hooks.onUpdate && hooks.onUpdate(job);
    let lastEnd = Date.now();
    const stage = (id, state, detail) => {
      const s = job.stages[id], now = Date.now();
      if (state === 'running' && !s.startedAt) s.startedAt = now;
      if (/done|skipped|error|cancelled/.test(state)) { s.ms = now - (s.startedAt || lastEnd); lastEnd = now; }
      Object.assign(s, { state, detail: detail == null ? s.detail : detail, at: now });
      emit();
    };
    job.cancel = () => { job.cancelled = true; ctrl.abort(); };

    job.promise = (async () => {
      const a = params.area;
      stage('resolve', 'done', a.description + ' · ' + Math.round(a.areaKm2).toLocaleString() + ' km²');
      // Validate
      const valid = R.geo.inUK(a.center.lat, a.center.lon);
      if (!valid) { stage('validate', 'error', 'The area centre is outside the UK.'); job.finishedAt = new Date().toISOString(); emit(); return job; }
      stage('validate', 'done', 'Inside UK · national registers checked: ' + a.nations.join(', ') + (a.primaryNation ? ' (place is in ' + a.primaryNation + ')' : '') + (a.areaKm2 > 3000 ? ' · large area: some sources are limited' : ''));

      // Coverage
      const disabled = new Set(params.disabledSources || []);
      const runnable = [];
      for (const c of R.connectors.list()) {
        const base = { id: c.id, name: c.name, family: c.family, count: null, ms: null, note: '', error: null };
        if (disabled.has(c.id)) { job.sources[c.id] = Object.assign(base, { state: 'disabled', note: 'Turned off in Settings' }); continue; }
        const ap = c.applies(a, params);
        if (!ap.ok) { job.sources[c.id] = Object.assign(base, { state: ap.state || 'not-applicable', note: ap.reason }); continue; }
        job.sources[c.id] = Object.assign(base, { state: 'pending' });
        runnable.push(c);
      }
      Object.values(job.sources).forEach((s) => { s.stateLabel = P.SOURCE_STATES[s.state]; });
      stage('coverage', 'done', runnable.length + ' of ' + R.connectors.list().length + ' sources apply to this area and mode');
      stage('datasets', 'skipped', 'No offline datasets are installed in this build; all sources are queried live.');

      // Query (parallel, each isolated)
      stage('query', 'running', '0 of ' + runnable.length + ' complete');
      let done = 0;
      const records = [];
      const maxPar = Math.max(1, +((R.store && R.store.data().settings.maxParallel) || runnable.length));
      let slots = maxPar; const waiters = [];
      const acquire = () => slots > 0 ? (slots--, Promise.resolve()) : new Promise((r) => waiters.push(r));
      const release = () => { const w = waiters.shift(); if (w) w(); else slots++; };
      await Promise.all(runnable.map(async (c) => {
        await acquire();
        try {
        const s = job.sources[c.id];
        s.state = 'running'; s.stateLabel = P.SOURCE_STATES.running; const t0 = Date.now(); emit();
        try {
          const res = await c.run(a, { signal: ctrl.signal, params });
          const recs = res.records || [];
          records.push(...recs);
          if (res.articles) job.articles.push(...res.articles);
          s.count = recs.length + (res.articles ? res.articles.length : 0);
          s.state = s.count ? 'ok' : 'zero'; s.note = res.note || ''; s.capped = !!res.capped;
          s.retrievedAt = new Date().toISOString();
        } catch (e) {
          s.state = e.kind === 'cancelled' ? 'cancelled' : e.kind === 'restricted' ? 'restricted' : e.kind === 'budget' ? 'skipped-budget' : 'failed'; s.error = e.message; job.errors.push(c.name + ': ' + e.message);
        }
        s.ms = Date.now() - t0; s.stateLabel = P.SOURCE_STATES[s.state];
        done++; stage('query', 'running', done + ' of ' + runnable.length + ' complete');
        } finally { release(); }
      }));
      const okN = Object.values(job.sources).filter((s) => s.state === 'ok' || s.state === 'zero').length;
      const failN = Object.values(job.sources).filter((s) => s.state === 'failed').length;
      stage('query', job.cancelled ? 'cancelled' : 'done', okN + ' answered, ' + failN + ' failed' + (job.cancelled ? ', cancelled by you (partial results kept)' : ''));

      // Extract + spatial filter
      job.counts.retrieved = records.length;
      const inside = records.filter((r) => R.geo.pointInGeometry(r.lon, r.lat, a.geometry));
      job._records = inside; // kept in memory so manual merge/split can be re-applied
      job.counts.outsideArea = records.length - inside.length;
      const byKind = U().groupBy(inside, (r) => r.kind);
      stage('extract', 'done', inside.length + ' records inside the boundary (' + job.counts.outsideArea + ' outside the shape removed) · ' + Object.entries(byKind).map(([k, v]) => v.length + ' ' + k).join(', '));

      // Events
      const evCount = inside.reduce((n, r) => n + (r.events || []).length, 0);
      const classified = job.articles.filter((x) => x.classification.primary).length;
      job.counts.articles = job.articles.length;
      stage('events', 'done', evCount + ' dated events from records · ' + classified + ' of ' + job.articles.length + ' news headlines classified');

      // Resolve
      const built = R.resolve.build(inside, params.overrides, new Date());
      job.associations = built.associations; job.stats = built.stats;
      stage('match', 'done', built.stats.byIdentifier + ' links by shared identifiers, ' + built.stats.byNameProximity + ' by name and proximity, ' + built.stats.byLinear + ' linear' + (built.stats.manual ? ', ' + built.stats.manual + ' manual' : '') + (built.stats.refusedClash ? ' · ' + built.stats.refusedClash + ' merges refused (different official IDs)' : ''));
      const withAliases = built.entities.filter((e) => e.altNames.length).length;
      stage('aliases', 'done', withAliases + ' locations carry alternative or former names');
      job.counts.duplicates = inside.length - built.entities.length;
      stage('dedupe', 'done', inside.length + ' records → ' + built.entities.length + ' locations (' + job.counts.duplicates + ' duplicates merged)');

      // News linking, then conflicts/status/evidence
      const linked = R.resolve.attachArticles(built.entities, job.articles, new Date());
      job.articles.forEach((x) => { x.linked = linked.has(x.id); });
      const conflicted = built.entities.filter((e) => e.status.confidence === 'Conflicting evidence').length;
      stage('conflicts', 'done', conflicted + ' locations with conflicting status reports · ' + linked.size + ' headlines linked to locations');
      const bySt = U().groupBy(built.entities, (e) => e.status.key);
      stage('status', 'done', Object.entries(bySt).sort((x, y) => y[1].length - x[1].length).slice(0, 5).map(([k, v]) => v.length + ' ' + R.status.STATUS[k].label.toLowerCase()).join(', '));
      const byConf = U().groupBy(built.entities, (e) => e.status.confidence);
      job.counts.strongStatus = (byConf['Strong evidence'] || []).length + (byConf['Moderate evidence'] || []).length;
      job.counts.uncertain = (byConf['Insufficient information'] || []).length + (byConf['Conflicting evidence'] || []).length;
      stage('evidence', 'done', Object.entries(byConf).map(([k, v]) => v.length + ' ' + k.toLowerCase()).join(', '));

      // Safety
      const safe = R.safety.apply(built.entities);
      job.withheld = safe.withheld; job.generalised = safe.generalised;
      const wN = Object.values(safe.withheld).reduce((x, y) => x + y, 0), gN = Object.values(safe.generalised).reduce((x, y) => x + y, 0);
      stage('safety', 'done', wN + ' withheld' + (wN ? ' (' + Object.entries(safe.withheld).map(([k, v]) => k.toLowerCase() + ': ' + v).join(', ') + ')' : '') + ' · ' + gN + ' generalised to ~1 km');
      safe.kept.forEach((e) => { e.area = a.label; e.nation = a.primaryNation || a.nations[0]; });
      job.entities = safe.kept;
      job.counts.entities = safe.kept.length;

      stage('present', 'done', safe.kept.length + ' locations ready for the map and list');
      const byMarker = U().groupBy(safe.kept, (e) => e.marker);
      job.summary = { byMarker: Object.fromEntries(Object.entries(byMarker).map(([k, v]) => [k, v.length])), byCategory: {} };
      safe.kept.forEach((e) => e.categories.forEach((c) => { job.summary.byCategory[c] = (job.summary.byCategory[c] || 0) + 1; }));
      stage('summaries', 'done', Object.entries(job.summary.byCategory).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => v + ' ' + (R.taxonomy.byId[k] ? R.taxonomy.byId[k].label.toLowerCase() : k)).join(', ') || 'No locations');
      job.finishedAt = new Date().toISOString();
      try {
        if (hooks && hooks.onSave) hooks.onSave(job);
        stage('save', 'done', 'Search history and a cached copy of these results saved on this device');
      } catch (e) { stage('save', 'error', 'Could not save locally: ' + e.message); }
      emit();
      return job;
    })();
    return job;
  };

  R.pipeline = P;
})(globalThis.RELIC = globalThis.RELIC || {});
