/* RELIC application controller: search flow, area controls, filters,
   results list, activity drawer, command palette and session restore. */
(function (R) {
  'use strict';
  const A = {};
  const D = () => R.dom, U = () => R.util, esc = (s) => R.util.esc(s);
  const $ = (s) => document.querySelector(s);
  const S = A.state = {
    view: 'home', job: null, running: null, records: [], entities: [], filtered: [], articles: [], selectedId: null, hoverId: null, cached: null,
    filters: { cats: new Set(R.taxonomy.DEFAULT_SELECTED), status: 'all', access: 'all', evidence: 'all', source: 'all', designation: 'all', period: 'all', saved: false, statuses: null, publicOnly: false },
    sort: 'evidence', layout: 'split', areaMode: 'auto', radius: 5, units: 'mi', mode: 'quick', lastCandidate: null, drawn: null
  };
  const RADII = [1, 3, 5, 10, 25, 50];

  /* ---------- boot ---------- */
  A.boot = () => {
    const st = R.store.data().settings;
    S.units = st.units; S.radius = st.defaultRadius; S.mode = st.defaultMode;
    A.applyAppearance();
    D().$$('[data-icon]').forEach((el) => { el.insertAdjacentHTML('afterbegin', D().ICON[el.dataset.icon] || ''); });
    $('#brand').insertAdjacentHTML('afterbegin', D().LOGO);
    A.renderTopbar();
    A.wireShell();
    const mapOk = R.mapview.init('map', { style: st.mapStyle, units: S.units });
    if (!mapOk) {
      $('#mapwrap').insertAdjacentHTML('beforeend', '<div class="mapmsg"><div><h3>The map library could not load</h3><p class="small">RELIC needs an internet connection to load MapLibre and map tiles. Research results still appear in the list, and saved research works offline.</p></div></div>');
      S.layout = 'list';
    } else {
      R.mapview.on('select', (id) => A.openEntity(id, false));
      R.mapview.on('hover', (id) => A.highlightRow(id));
      R.mapview.onProviderFail = () => { D().toast('The vector map provider is not responding; switched to OpenStreetMap raster tiles (light use only).', 'warn', 7000); R.mapview.useFallback(); };
    }
    A.renderFilters();
    A.applyLayout();
    A.restore();
    window.addEventListener('online', A.netState); window.addEventListener('offline', A.netState); A.netState();
    window.addEventListener('beforeunload', A.persistSession);
    R.store.on(() => { if (S.view === 'library') R.views.library(); if (S.view === 'home') R.views.home(); if (R.watchUI) R.watchUI.paint(); });
    if (R.watchUI) { R.watchUI.paint(); R.watchUI.start(); }
  };

  A.applyAppearance = () => {
    const st = R.store.data().settings, root = document.documentElement;
    root.dataset.theme = st.theme || 'dark';
    R.util.dateStyle = st.dateFormat || 'long';
    const ACC = { sage: ['#86AF87', '#0f140f', '#4f7552', '#fff'], bronze: ['#C4AD78', '#1B211C', '#7a5c1c', '#fff'], slate: ['#7E93B3', '#0f140f', '#3f5a80', '#fff'], clay: ['#B98B82', '#1B211C', '#8c4a3d', '#fff'] }[st.accent || 'sage'];
    if (ACC && root.dataset.theme !== 'contrast') { const light = root.dataset.theme === 'light'; root.style.setProperty('--accent', light ? ACC[2] : ACC[0]); root.style.setProperty('--accent-ink', light ? ACC[3] : ACC[1]); root.style.setProperty('--sage', light ? ACC[2] : ACC[0]); }
    else { root.style.removeProperty('--accent'); root.style.removeProperty('--accent-ink'); root.style.removeProperty('--sage'); }
    root.dataset.density = st.density || 'comfortable';
    root.dataset.fontsize = st.fontSize || 'normal';
    root.dataset.motion = st.reducedMotion ? 'reduced' : 'normal';
    $('#app').classList.toggle('rail-wide', !st.sidebarCollapsed);
    A.rowH = null;
  };

  A.netState = () => {
    const on = navigator.onLine !== false, local = !!R.store.setting('localOnly');
    const el = $('#net'); el.classList.toggle('off', !on || local);
    el.querySelector('span').textContent = local ? 'Local-only mode' : on ? 'Online' : 'Offline: saved research only';
    el.title = local ? 'Local-only mode is on (Settings): RELIC is not contacting online sources.' : on ? 'Connected. Live sources available.' : 'Offline. Saved research and cached results remain available.';
  };

  /* ---------- top bar ---------- */
  A.renderTopbar = () => {
    const sel = (id, opts, val, label) => '<select class="ctl" id="' + id + '" aria-label="' + label + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    $('#topctl').innerHTML =
      sel('areaMode', [['auto', 'Area: automatic'], ['radius', 'Area: radius'], ['boundary', 'Area: boundary'], ['view', 'Area: map view'], ['polygon', 'Area: draw shape']], S.areaMode, 'Search area type') +
      sel('radius', RADII.map((r) => [r, r + (S.units === 'km' ? ' km' : ' mi')]).concat([['custom', 'Custom…']]), RADII.includes(S.radius) ? S.radius : 'custom', 'Search radius') +
      '<div class="unit-toggle" role="group" aria-label="Units"><button data-u="mi" aria-pressed="' + (S.units === 'mi') + '">mi</button><button data-u="km" aria-pressed="' + (S.units === 'km') + '">km</button></div>' +
      sel('mode', [['quick', 'Quick discovery'], ['deep', 'Deep research']], S.mode, 'Research depth') +
      '<button class="btn primary" id="scanBtn" type="submit" form="searchForm">' + D().ICON.search + ' <span>Scan</span></button>';
    $('#areaMode').addEventListener('change', (e) => { S.areaMode = e.target.value; $('#radius').disabled = /view|polygon|boundary/.test(S.areaMode); if (S.areaMode === 'polygon') A.startDraw(); if (S.areaMode === 'view') D().toast('Scan will search everything in the current map view.'); });
    $('#radius').addEventListener('change', (e) => {
      if (e.target.value === 'custom') {
        const d = D().dialog('Custom radius', '<label class="field"><span>Radius (' + S.units + ')</span><input type="number" id="cr" min="0.2" max="60" step="0.1" value="' + S.radius + '"><span class="hint">Between 0.2 and 60 ' + S.units + '. Larger areas limit some sources.</span></label>', '<button class="btn primary" data-ok>Use radius</button>');
        d.el.querySelector('[data-ok]').addEventListener('click', () => { const v = Math.min(60, Math.max(0.2, parseFloat(d.el.querySelector('#cr').value) || 5)); S.radius = v; d.close(); A.renderTopbar(); });
      } else S.radius = parseFloat(e.target.value);
    });
    $('#mode').addEventListener('change', (e) => { S.mode = e.target.value; });
    document.querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { A.setUnits(b.dataset.u); }));
    $('#radius').disabled = /view|polygon|boundary/.test(S.areaMode);
  };
  A.setUnits = (u) => {
    if (u === S.units) return;
    S.units = u; R.store.setting('units', u); R.mapview.setUnits(u); A.renderTopbar(); A.renderList();
  };

  A.wireShell = () => {
    document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => A.go(b.dataset.nav)));
    $('#railToggle').addEventListener('click', () => { const st = R.store.data().settings; R.store.setting('sidebarCollapsed', !st.sidebarCollapsed); A.applyAppearance(); setTimeout(R.mapview.resize, 50); });
    $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); if (S.running) { S.running.cancel(); return; } A.search($('#q').value); });
    $('#actHead').addEventListener('click', () => { $('#activity').classList.toggle('closed'); $('#actHead').setAttribute('aria-expanded', !$('#activity').classList.contains('closed')); setTimeout(R.mapview.resize, 50); });
    // panel resizer
    const rz = $('#resizer');
    rz.addEventListener('mousedown', (e) => {
      e.preventDefault(); rz.classList.add('drag');
      const split = $('#split'), rect = split.getBoundingClientRect();
      const move = (ev) => { const w = Math.min(Math.max(rect.right - ev.clientX, 300), rect.width - 300); split.style.setProperty('--panelw', w + 'px'); rz.setAttribute('aria-valuenow', Math.round(w)); };
      const up = () => { rz.classList.remove('drag'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); R.mapview.resize(); };
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    });
    rz.addEventListener('keydown', (e) => { if (!/Arrow(Left|Right)/.test(e.key)) return; const split = $('#split'); const cur = parseInt(getComputedStyle(split).getPropertyValue('--panelw')) || 420; const nw = Math.min(Math.max(cur + (e.key === 'ArrowLeft' ? 30 : -30), 300), 1200); split.style.setProperty('--panelw', nw + 'px'); rz.setAttribute('aria-valuenow', nw); R.mapview.resize(); });
    $('#panelBody').addEventListener('scroll', () => { if (!S.selectedId) A.paintRows(); });
    window.addEventListener('resize', U().debounce(() => { A.rowH = null; A.paintRows(); }, 120));
    document.addEventListener('keydown', A.keys);
    A.mapTools();
  };

  A.keys = (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); A.palette(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); $('#railToggle').click(); return; }
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 't') { e.preventDefault(); A.go('discover'); A.tabs.add(); return; }
    if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); return; }
    if (e.key === 'Escape') {
      if (R.mapview.toolMode()) { R.mapview.cancelTool(); A.hint(null); if (S.areaMode === 'polygon' && !S.drawn) { S.areaMode = 'auto'; A.renderTopbar(); } return; }
      if (S.selectedId && S.view === 'discover' && !document.querySelector('.scrim')) A.closeEntity();
    }
    if (e.key === 'Enter' && R.mapview.toolMode() === 'draw') R.mapview.finishTool();
  };

  A.go = (view) => {
    S.view = view;
    document.querySelectorAll('[data-nav]').forEach((b) => b.setAttribute('aria-current', b.dataset.nav === view ? 'page' : 'false'));
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view; });
    if (view === 'discover') setTimeout(() => { R.mapview.resize(); A.paintRows(); }, 30);
    if (R.views[view]) R.views[view]();
    A.persistSession();
  };

  /* ---------- search ---------- */
  A.search = async (text) => {
    const raw = String(text || '').trim();
    if (!raw && !/view|polygon/.test(S.areaMode)) { $('#q').focus(); D().toast('Type a UK town, city, village, postcode, county or a question like “historic cinemas in Kent”.'); return; }
    const pq = R.taxonomy.parseQuery(raw);
    if (pq.isNatural || pq.categories.length) {
      if (pq.categories.length) S.filters.cats = new Set(pq.categories);
      S.filters.statuses = pq.statuses.length ? pq.statuses : null;
      S.filters.publicOnly = pq.publicOnly;
      if (pq.wantsNews) S.mode = 'deep';
      A.renderFilters(); A.renderTopbar();
      D().toast('Understood: ' + [pq.categories.map((c) => R.taxonomy.byId[c].label).join(', '), pq.statuses.length ? 'reported status filter' : '', pq.publicOnly ? 'public visiting' : '', pq.wantsNews ? 'news (deep mode)' : '', pq.place ? 'in ' + pq.place : ''].filter(Boolean).join(' · '));
    }
    if (S.areaMode === 'view') return A.runArea(R.geocode.makeArea(S.lastCandidate || { label: 'Map view', lat: 0, lon: 0 }, { mode: 'view', bounds: R.mapview.bounds(), units: S.units }));
    if (S.areaMode === 'polygon') {
      if (!S.drawn) { A.startDraw(); return; }
      return A.runArea(R.geocode.makeArea(S.lastCandidate || { label: 'Drawn area', lat: 0, lon: 0 }, { mode: 'polygon', polygon: S.drawn, units: S.units }));
    }
    const place = pq.place || raw;
    if (!place) { D().toast('Add a place to search, e.g. “… in Birmingham”.', 'warn'); return; }
    A.busy(true, 'Finding “' + place + '”…');
    let res;
    try { res = await R.geocode.search(place); } catch (e) { res = { candidates: [], errors: [e.message] }; }
    A.busy(false);
    if (!res.candidates.length) { D().toast(res.errors.length ? 'Place search failed: ' + res.errors.join('; ') : 'No UK place matched “' + place + '”. Try a postcode, or add the county.', 'warn', 7000); return; }
    const choose = (c) => {
      S.lastCandidate = c;
      const mode = S.areaMode === 'auto' ? (c.isBoundary && !/Town|City|Village|Hamlet|Suburban|Postcode/.test(c.type) ? 'boundary' : 'radius') : S.areaMode;
      if (mode === 'boundary' && !c.geometry) D().toast('No boundary is available for ' + c.label + '; using a radius instead.', 'warn');
      const radiusKm = (S.areaMode === 'auto' && !RADII.includes(S.radius) ? S.radius : S.radius) * (S.units === 'km' ? 1 : R.geo.MI_TO_KM);
      A.runArea(R.geocode.makeArea(c, { mode: mode === 'boundary' && !c.geometry ? 'radius' : mode, radiusKm, units: S.units }));
    };
    const distinct = res.candidates;
    if (distinct.length === 1) return choose(distinct[0]);
    const d = D().dialog('Which “' + place + '”?', '<p class="small muted">Several UK places match. RELIC never assumes the largest one.</p>' + distinct.map((c, i) => '<button class="cand" data-i="' + i + '"><b>' + esc(c.label) + '</b><span class="small muted">' + esc(c.type) + (c.isBoundary ? ' · boundary available' : '') + '</span><span class="s">' + esc(c.sub || '') + ' · ' + esc(c.source) + '</span></button>').join(''));
    d.el.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { d.close(); choose(distinct[+b.dataset.i]); }));
    if (res.errors.length) d.el.querySelector('.body').insertAdjacentHTML('beforeend', '<p class="small muted">Some place sources failed: ' + esc(res.errors.join('; ')) + '</p>');
  };

  A.startDraw = () => {
    if (!R.mapview.available) { D().toast('Drawing needs the map.', 'warn'); return; }
    A.go('discover');
    S.drawn = null;
    A.hint('Click to add corners. Double-click or press Enter to finish. Esc cancels.');
    R.mapview.startTool('draw', () => {}, (poly) => { S.drawn = poly; A.hint(null); R.mapview.setArea(poly); D().toast('Area drawn. Press Scan to research it.'); });
  };

  A.runArea = (area) => {
    if (R.watchUI && R.watchUI.running) R.watchUI.cancel(); // your search takes priority over a background check
    A.go('discover');
    A.closeEntity(true);
    S.cached = null; $('#cachedBanner').hidden = true;
    R.mapview.setArea(area.geometry);
    R.mapview.fit(area.bbox);
    $('#q').value = $('#q').value || area.label;
    const params = { area, mode: S.mode, categories: Array.from(S.filters.cats), disabledSources: R.store.data().settings.disabledSources || [], overrides: R.store.data().overrides };
    $('#activity').classList.remove('closed');
    const job = R.pipeline.run(params, { onUpdate: A.renderActivity, onSave: A.saveJob });
    S.running = job;
    A.scanButton(true);
    A.renderActivity(job);
    job.promise.then((j) => {
      S.running = null; A.scanButton(false);
      S.job = j; S.entities = j.entities; S.articles = j.articles; S.records = j._records || [];
      A.tabs.upsert();
      A.refresh(true);
      if (window.innerHeight < 1000 && !j.cancelled) { $('#activity').classList.add('closed'); $('#actHead').setAttribute('aria-expanded', 'false'); } // keep the map and list usable on smaller screens; the summary line stays

      const failed = Object.values(j.sources).filter((s) => s.state === 'failed');
      R.ui && R.ui.sound && R.ui.sound('done');
      D().toast(j.entities.length + ' locations from ' + Object.values(j.sources).filter((s) => s.state === 'ok').length + ' sources' + (failed.length ? ' · ' + failed.length + ' source' + (failed.length > 1 ? 's' : '') + ' failed (see Sources)' : '') + (j.cancelled ? ' · cancelled, partial results kept' : ''), failed.length ? 'warn' : '');
    }).catch((e) => { S.running = null; A.scanButton(false); D().toast('Research failed: ' + e.message, 'err', 8000); });
  };
  /* Research tabs: several result sets open at once (kept in memory; the active one is cached). */
  S.tabs = []; S.activeTab = null;
  A.tabs = {
    MAX: 8,
    upsert: () => {
      if (!S.job) return;
      let t = S.tabs.find((x) => x.id === S.activeTab);
      if (!t) { t = { id: R.util.uid('tab') }; S.tabs.push(t); if (S.tabs.length > A.tabs.MAX) S.tabs.shift(); S.activeTab = t.id; }
      Object.assign(t, { label: S.job.area.label, job: S.job, entities: S.entities, articles: S.articles, records: S.records, cached: S.cached, cats: Array.from(S.filters.cats), blank: false });
      A.tabs.render();
    },
    add: () => {
      if (S.running) { D().toast('Wait for the current research to finish, or cancel it, before opening a new tab.'); return; }
      if (S.tabs.length >= A.tabs.MAX) { D().toast('Up to ' + A.tabs.MAX + ' research tabs. Close one first.', 'warn'); return; }
      const t = { id: R.util.uid('tab'), label: 'New research', blank: true };
      S.tabs.push(t); A.tabs.select(t.id);
      $('#q').value = ''; $('#q').focus();
    },
    select: (id) => {
      if (S.running) { D().toast('Research is running in this tab. Cancel it to switch.', 'warn'); return; }
      const t = S.tabs.find((x) => x.id === id); if (!t) return;
      S.activeTab = id;
      A.closeEntity(true);
      S.job = t.job || null; S.entities = t.entities || []; S.articles = t.articles || []; S.records = t.records || []; S.cached = t.cached || null;
      S.filters.cats = new Set(t.cats || []);
      $('#cachedBanner').hidden = !S.cached;
      R.mapview.setArea(S.job ? S.job.area.geometry : null);
      A.renderFilters(); A.refresh(!!S.job);
      if (S.job) { A.renderActivity(S.job); $('#q').value = S.job.area.label; A.snapshot(S.job, S.cached || S.job.finishedAt); }
      A.tabs.render();
      A.persistSession();
    },
    close: (id) => {
      const i = S.tabs.findIndex((x) => x.id === id); if (i < 0) return;
      if (S.running && id === S.activeTab) { D().toast('Cancel the running research before closing its tab.', 'warn'); return; }
      S.tabs.splice(i, 1);
      if (id === S.activeTab) { if (S.tabs.length) A.tabs.select(S.tabs[Math.max(0, i - 1)].id); else { S.activeTab = null; S.job = null; S.entities = []; S.articles = []; S.records = []; S.cached = null; $('#cachedBanner').hidden = true; R.mapview.setArea(null); A.refresh(false); } }
      A.tabs.render();
    },
    render: () => {
      const el = $('#rtabs'); if (!el) return;
      if (!S.tabs.length) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = '<div class="rtablist" role="tablist" aria-label="Research tabs">' + S.tabs.map((t) => '<div class="rtab" role="presentation"><button role="tab" aria-selected="' + (t.id === S.activeTab) + '" tabindex="' + (t.id === S.activeTab ? 0 : -1) + '" data-tab="' + esc(t.id) + '" title="' + esc((t.blank ? 'Empty tab: search an area' : t.label + ' · ' + (t.entities || []).length + ' locations' + (t.cached ? ' · cached' : '')) + '. Delete closes the tab; arrow keys move between tabs.') + '">' + esc(t.label) + (t.blank ? '' : ' <span class="n">' + (t.entities || []).length + '</span>') + '</button><span class="x" data-close="' + esc(t.id) + '" aria-hidden="true" title="Close tab">' + D().ICON.close + '</span></div>').join('') + '</div>' +
        '<button class="rtab-add" id="tabAdd" title="New research tab (Ctrl+Alt+T)" aria-label="New research tab">' + D().ICON.plus + '</button>';
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => A.tabs.select(b.dataset.tab)));
      el.querySelectorAll('[role="tab"]').forEach((b, i, all) => b.addEventListener('keydown', (ev) => {
        if (ev.key === 'Delete') { ev.preventDefault(); A.tabs.close(b.dataset.tab); const f = $('#rtabs [role="tab"][aria-selected="true"]'); if (f) f.focus(); }
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); const n = all[(i + (ev.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; A.tabs.select(n.dataset.tab); const f = $('#rtabs [data-tab="' + n.dataset.tab + '"]'); if (f) f.focus(); }
      }));
      el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); A.tabs.close(b.dataset.close); }));
      el.querySelector('#tabAdd').addEventListener('click', A.tabs.add);
    }
  };

  A.scanButton = (running) => { const b = $('#scanBtn'); b.innerHTML = running ? D().ICON.stop + ' <span>Cancel</span>' : D().ICON.search + ' <span>Scan</span>'; b.classList.toggle('primary', !running); };

  A.saveJob = (job) => {
    const area = job.area;
    R.store.addSearch({ label: area.label, description: area.description, at: job.finishedAt, count: job.entities.length, candidate: area.candidate, mode: area.mode, radiusKm: area.radiusKm, geometry: area.mode === 'polygon' || area.mode === 'view' ? area.geometry : null, depth: job.params.mode, cats: job.params.categories });
    A.snapshot(job);
  };
  A.snapshot = (job, savedAt) => {
    const plain = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'cancel' || k === 'promise' || k === 'basis' || k === '_records' ? undefined : v)));
    const snap = { savedAt: savedAt || job.finishedAt || new Date().toISOString(), job: plain(Object.assign({}, job, { entities: undefined, articles: undefined })), entities: plain(job.entities), articles: plain(job.articles) };
    if (!R.store.saveSnapshot(snap)) D().toast('Results are too large to cache on this device; they are still shown now.', 'warn');
  };

  A.restore = () => {
    const ses = R.store.data().lastSession;
    const snap = R.store.loadSnapshot();
    if (snap && snap.job && snap.entities) {
      S.job = snap.job; S.entities = snap.entities; S.articles = snap.articles || []; S.cached = snap.savedAt; S.records = [];
      if (snap.job.params && snap.job.params.categories) S.filters.cats = new Set(snap.job.params.categories);
      R.mapview.setArea(snap.job.area.geometry);
      $('#cachedBanner').hidden = false;
      $('#cachedText').textContent = 'Showing cached results for ' + snap.job.area.label + ' from ' + D().ago(snap.savedAt) + '. Live sources were not re-queried.';
      $('#rescan').onclick = () => { const c = snap.job.area.candidate; $('#q').value = snap.job.area.label; A.runArea(R.geocode.makeArea(c, { mode: snap.job.area.mode, radiusKm: snap.job.area.radiusKm, bounds: snap.job.area.bbox, polygon: snap.job.area.geometry, units: S.units })); };
      A.renderFilters(); A.refresh(false); A.renderActivity(snap.job);
      A.tabs.upsert();
      if (R.mapview.available) { const fitNow = () => R.mapview.fit(snap.job.area.bbox); if (R.mapview.map.loaded()) fitNow(); else R.mapview.map.once('load', fitNow); }
      $('#activity').classList.add('closed');
    }
    const start = R.store.setting('startView') || 'last';
    const startView = start === 'last' ? (ses && ses.view) : start;
    A.go(startView && document.getElementById('view-' + startView) ? startView : 'home');
    if (ses && ses.selectedId && S.entities.some((e) => e.id === ses.selectedId) && S.view === 'discover') A.openEntity(ses.selectedId, true);
  };
  A.persistSession = () => { try { R.store.setSession({ view: S.view, selectedId: S.selectedId, mapView: R.mapview.view() }); } catch (e) { /* storage unavailable */ } };

  A.busy = (on, msg) => { const b = $('#scanBtn'); if (!b) return; b.disabled = !!on; if (on && msg) $('#actTitle').textContent = msg; };
  A.hint = (msg) => { const h = $('#maphint'); h.hidden = !msg; h.textContent = msg || ''; };

  /* ---------- activity drawer ---------- */
  A.renderActivity = (job) => {
    if (!job || !job.stages) return;
    const st = Object.values(job.stages);
    const done = st.filter((s) => /done|skipped|error|cancelled/.test(s.state)).length;
    const srcs = Object.values(job.sources || {});
    const running = srcs.filter((s) => s.state === 'running').length;
    $('#actTitle').innerHTML = job.finishedAt ? '<b>' + esc(job.area.label) + '</b> · ' + (job.counts ? job.counts.entities : 0) + ' locations · ' + srcs.filter((s) => s.state === 'ok').length + ' sources with results' + (srcs.some((s) => s.state === 'failed') ? ' · <span style="color:var(--danger)">' + srcs.filter((s) => s.state === 'failed').length + ' failed</span>' : '') + (job.cancelled ? ' · cancelled' : '') : '<b>Researching ' + esc(job.area.label) + '</b> · ' + (running ? running + ' source' + (running > 1 ? 's' : '') + ' searching' : esc((st.find((s) => s.state === 'running') || {}).label || 'Working'));
    $('#actBar').style.width = Math.round(done / st.length * 100) + '%';
    $('#stages').innerHTML = st.map((s) => '<li><span class="dot ' + s.state + '"></span><span><span class="l">' + esc(s.label) + (s.ms != null && s.ms >= 50 ? ' · ' + U().fmtMs(s.ms) : '') + '</span><span class="x">' + esc(s.detail || (s.state === 'pending' ? 'Waiting' : '')) + '</span></span></li>').join('');
    $('#srcs').innerHTML = srcs.map((s) => '<li><span class="dot ' + s.state + '"></span><span><span class="l">' + esc(s.name) + ' — ' + esc(s.stateLabel || s.state) + (s.count != null ? ' (' + s.count + ')' : '') + (s.ms != null ? ' · ' + U().fmtMs(s.ms) : '') + '</span><span class="x">' + esc(s.error || s.note || '') + '</span></span></li>').join('');
    if (S.view === 'sources') R.views.sources();
  };

  /* ---------- filters ---------- */
  A.renderFilters = () => {
    const f = S.filters;
    const counts = {};
    S.entities.forEach((e) => e.categories.forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));
    const chips = R.taxonomy.CATEGORIES.map((c) => '<button class="chip" data-cat="' + c.id + '" aria-pressed="' + f.cats.has(c.id) + '" title="' + esc(c.label) + '"><svg viewBox="0 0 24 24"><path d="' + c.icon + '" fill="currentColor" fill-rule="evenodd"/></svg>' + esc(c.label) + (S.entities.length ? ' <span class="n">' + (counts[c.id] || 0) + '</span>' : '') + '</button>').join('');
    const opt = (id, label, opts, val) => '<select class="ctl fsel" id="' + id + '" aria-label="' + label + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (v === val ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    const statusOpts = [['all', 'Any status']].concat(Object.entries(R.status.STATUS).map(([k, v]) => [k, v.label]));
    const accessOpts = [['all', 'Any access']].concat(Object.entries(R.status.ACCESS).map(([k, v]) => [k, v]));
    const evOpts = [['all', 'Any evidence'], ['strong', 'Strong or moderate'], ['Strong evidence', 'Strong evidence'], ['Moderate evidence', 'Moderate evidence'], ['Limited evidence', 'Limited evidence'], ['Conflicting evidence', 'Conflicting evidence'], ['Insufficient information', 'Insufficient information'], ['Outdated information', 'Outdated information']];
    const srcOpts = [['all', 'Any source']].concat(R.connectors.list().map((c) => [c.id, c.name.split(':')[0].split(' (')[0]]));
    const desOpts = [['all', 'Any designation'], ['listed', 'Listed / designated'], ['risk', 'Heritage at Risk'], ['none', 'No designation']];
    const perOpts = [['all', 'Any period'], ['pre1800', 'Before 1800'], ['1800', '1800–1899'], ['1900', '1900–1945'], ['1946', '1946–1999'], ['2000', '2000 onwards'], ['undated', 'No dates']];
    const active = A.activeCount();
    const presets = R.store.data().filterPresets;
    $('#filterbar').innerHTML = '<button class="chip" data-allcats>All</button>' + chips +
      opt('fStatus', 'Status', statusOpts, f.status) + opt('fAccess', 'Access', accessOpts, f.access) + opt('fEvidence', 'Evidence', evOpts, f.evidence) + opt('fSource', 'Source', srcOpts, f.source) + opt('fDesig', 'Designation', desOpts, f.designation) + opt('fPeriod', 'Historical period', perOpts, f.period) +
      '<button class="chip" id="fSaved" aria-pressed="' + f.saved + '">' + D().ICON.save + 'Saved</button>' +
      (f.statuses ? '<button class="chip" id="fNl" aria-pressed="true" title="From your question">Reported status (from query) ✕</button>' : '') +
      (f.publicOnly ? '<button class="chip" id="fPub" aria-pressed="true">Public visiting only ✕</button>' : '') +
      '<span class="fcount" aria-live="polite">' + (active ? active + ' filter' + (active > 1 ? 's' : '') + ' active' : '') + '</span>' +
      '<button class="chip" id="fClear">Clear all</button><button class="chip" id="fSavePreset">Save filters</button>' +
      (Object.keys(presets).length ? '<select class="ctl fsel" id="fPreset" aria-label="Saved filter sets"><option value="">Saved filter sets</option>' + Object.keys(presets).map((k) => '<option>' + esc(k) + '</option>').join('') + '</select>' : '');
    const fb = $('#filterbar');
    fb.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', (ev) => {
      const id = b.dataset.cat;
      if (ev.shiftKey || ev.ctrlKey) S.filters.cats = new Set([id]); else if (S.filters.cats.has(id)) S.filters.cats.delete(id); else S.filters.cats.add(id);
      A.renderFilters(); A.refresh();
    }));
    fb.querySelector('[data-allcats]').addEventListener('click', () => { S.filters.cats = new Set(R.taxonomy.CATEGORIES.map((c) => c.id)); A.renderFilters(); A.refresh(); });
    [['fStatus', 'status'], ['fAccess', 'access'], ['fEvidence', 'evidence'], ['fSource', 'source'], ['fDesig', 'designation'], ['fPeriod', 'period']].forEach(([id, k]) => fb.querySelector('#' + id).addEventListener('change', (e) => { S.filters[k] = e.target.value; A.renderFilters(); A.refresh(); }));
    fb.querySelector('#fSaved').addEventListener('click', () => { S.filters.saved = !S.filters.saved; A.renderFilters(); A.refresh(); });
    if (fb.querySelector('#fNl')) fb.querySelector('#fNl').addEventListener('click', () => { S.filters.statuses = null; A.renderFilters(); A.refresh(); });
    if (fb.querySelector('#fPub')) fb.querySelector('#fPub').addEventListener('click', () => { S.filters.publicOnly = false; A.renderFilters(); A.refresh(); });
    fb.querySelector('#fClear').addEventListener('click', () => { Object.assign(S.filters, { cats: new Set(R.taxonomy.DEFAULT_SELECTED), status: 'all', access: 'all', evidence: 'all', source: 'all', designation: 'all', period: 'all', saved: false, statuses: null, publicOnly: false }); A.renderFilters(); A.refresh(); });
    fb.querySelector('#fSavePreset').addEventListener('click', () => {
      const d = D().dialog('Save filter set', '<label class="field"><span>Name</span><input type="text" id="pn" placeholder="e.g. Reported closures, strong evidence"></label>', '<button class="btn primary" data-ok>Save</button>');
      d.el.querySelector('[data-ok]').addEventListener('click', () => { const n = d.el.querySelector('#pn').value.trim(); if (!n) return; const p = R.store.data().filterPresets; p[n] = Object.assign({}, S.filters, { cats: Array.from(S.filters.cats) }); R.store.save(); d.close(); A.renderFilters(); D().toast('Filter set saved'); });
    });
    if (fb.querySelector('#fPreset')) fb.querySelector('#fPreset').addEventListener('change', (e) => { const p = presets[e.target.value]; if (!p) return; Object.assign(S.filters, p, { cats: new Set(p.cats) }); A.renderFilters(); A.refresh(); });
  };
  A.activeCount = () => {
    const f = S.filters; let n = 0;
    if (f.cats.size !== R.taxonomy.DEFAULT_SELECTED.length || R.taxonomy.DEFAULT_SELECTED.some((c) => !f.cats.has(c))) n++;
    ['status', 'access', 'evidence', 'source', 'designation', 'period'].forEach((k) => { if (f[k] !== 'all') n++; });
    if (f.saved) n++; if (f.statuses) n++; if (f.publicOnly) n++;
    return n;
  };
  const periodOf = (e) => { const y = e.earliestYear; if (!y) return 'undated'; return y < 1800 ? 'pre1800' : y < 1900 ? '1800' : y < 1946 ? '1900' : y < 2000 ? '1946' : '2000'; };
  A.applyFilters = () => {
    const f = S.filters;
    return S.entities.filter((e) => {
      if (!e.categories.some((c) => f.cats.has(c))) return false;
      if (f.status !== 'all' && e.status.key !== f.status) return false;
      if (f.statuses && !f.statuses.includes(e.status.key)) return false;
      if (f.access !== 'all' && e.access.key !== f.access) return false;
      if (f.publicOnly && e.marker !== 'public') return false;
      if (f.evidence === 'strong' && !/Strong|Moderate/.test(e.status.confidence)) return false;
      if (f.evidence !== 'all' && f.evidence !== 'strong' && e.status.confidence !== f.evidence) return false;
      if (f.source !== 'all' && !e.records.some((r) => r.source === f.source || (f.source === 'gdelt' && (e.articles || []).length))) return false;
      if (f.designation === 'listed' && !e.designations.some((d) => /listed|scheduled|designation/i.test(d.label))) return false;
      if (f.designation === 'risk' && !e.designations.some((d) => /risk/i.test(d.label))) return false;
      if (f.designation === 'none' && e.designations.length) return false;
      if (f.period !== 'all' && periodOf(e) !== f.period) return false;
      if (f.saved && !R.store.isSaved(e.id)) return false;
      return true;
    });
  };

  A.refresh = (fit) => {
    S.filtered = A.sortList(A.applyFilters());
    R.mapview.setResults(S.filtered);
    A.renderFilters();
    A.renderLegend();
    if (!S.selectedId) A.renderList();
    if (fit && S.job && S.job.area) R.mapview.fit(S.job.area.bbox);
  };
  A.sortList = (list) => {
    const c = S.job && S.job.area ? S.job.area.center : null;
    const by = {
      evidence: (a, b) => b.rank - a.rank,
      name: (a, b) => a.name.localeCompare(b.name),
      distance: (a, b) => c ? R.geo.haversineKm(c.lat, c.lon, a.lat, a.lon) - R.geo.haversineKm(c.lat, c.lon, b.lat, b.lon) : 0,
      earliest: (a, b) => (a.earliestYear || 9999) - (b.earliestYear || 9999),
      recent: (a, b) => (R.util.dateSortKey(b.assessments.freshness.newest) || 0) - (R.util.dateSortKey(a.assessments.freshness.newest) || 0)
    };
    return list.slice().sort(by[S.sort] || by.evidence);
  };

  /* ---------- results list (virtualised) ---------- */
  A.renderList = () => {
    const body = $('#panelBody');
    S.selectedId = null;
    $('#panelHead').innerHTML = '<h2>' + (S.job ? esc(S.job.area.label) : 'Research results') + '</h2>' +
      '<div class="seg" role="group" aria-label="Layout"><button data-lay="split" aria-pressed="' + (S.layout === 'split') + '" title="Map and list">' + D().ICON.discover + '</button><button data-lay="list" aria-pressed="' + (S.layout === 'list') + '" title="List only">' + D().ICON.list + '</button><button data-lay="map" aria-pressed="' + (S.layout === 'map') + '" title="Map only">' + D().ICON.expand + '</button></div>' +
      (S.job ? '<button class="icon-btn" id="askArea" title="Ask RELIC about these results" aria-label="Ask RELIC about these results">' + D().ICON.ask + '</button>' : '') + (S.job ? '<button class="icon-btn" id="followArea" title="' + (R.watchUI.findFor(S.job.area) ? 'You follow this area (Explorer → Area Watch)' : 'Follow this area: re-check it while RELIC is open') + '" aria-label="Follow this area" aria-pressed="' + !!R.watchUI.findFor(S.job.area) + '">' + D().ICON.bell + '</button><button class="icon-btn" id="areaReport" title="Export area report" aria-label="Export area report">' + D().ICON.export + '</button>' : '');
    $('#panelHead').querySelectorAll('[data-lay]').forEach((b) => b.addEventListener('click', () => { S.layout = b.dataset.lay; A.applyLayout(); A.renderList(); }));
    if ($('#areaReport')) $('#areaReport').addEventListener('click', A.areaReport);
    if ($('#askArea')) $('#askArea').addEventListener('click', () => R.assistantUI.open(null));
    if ($('#followArea')) $('#followArea').addEventListener('click', () => { const w = R.watchUI.findFor(S.job.area); if (w) { R.explorerUI.tab = 'watch'; A.go('explorer'); } else if (S.job.cancelled) D().toast('This research was cancelled; run it fully before following the area.', 'warn'); else { R.watchUI.follow(S.job); if (!S.selectedId) A.renderList(); } });
    if (!S.job) {
      body.innerHTML = '<div class="empty"><h3>Start with a place</h3><p>Search a UK town, city, village, postcode district or county above, or ask in plain words: <em>“former mills near Bradford”</em>, <em>“historic cinemas in Kent”</em>.</p><p class="small muted">RELIC queries official heritage registers, OpenStreetMap, Wikidata, planning data and news live, then shows how strong the evidence is for every place.</p></div>';
      return;
    }
    const hidden = S.entities.length - S.filtered.length;
    body.innerHTML = '<div class="rhead"><span>' + S.filtered.length + ' of ' + S.entities.length + ' locations' + (hidden ? ' (' + hidden + ' hidden by filters)' : '') + '</span><span class="grow"></span><label class="small">Sort <select class="ctl fsel" id="sortSel"><option value="evidence">Best evidenced</option><option value="name">Name</option><option value="distance">Distance from centre</option><option value="earliest">Earliest date</option><option value="recent">Most recent evidence</option></select></label></div>' +
      (S.filtered.length ? '<div class="vlist" id="vlist" role="list" aria-label="Research results"></div>' : '<div class="empty"><h3>No locations match</h3><p>' + (S.entities.length ? 'Your filters hide all ' + S.entities.length + ' locations found. <button class="btn sm" id="clearInline">Clear filters</button>' : 'The sources that answered returned nothing for this area. That does not mean nothing exists: check Sources for failed or limited sources, widen the area, or try Deep research.') + '</p></div>');
    $('#sortSel').value = S.sort;
    $('#sortSel').addEventListener('change', (e) => { S.sort = e.target.value; S.filtered = A.sortList(S.filtered); A.renderList(); });
    if ($('#clearInline')) $('#clearInline').addEventListener('click', () => $('#fClear').click());
    if (!S.filtered.length) return;
    $('#vlist').style.height = (S.filtered.length * A.rowHeight()) + 'px';
    A.paintRows();
  };
  A.rowHeight = () => A.rowH || (A.rowH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--row')) || 60);
  A.paintRows = () => {
    const v = $('#vlist'); if (!v || S.selectedId) return;
    const body = $('#panelBody'), h = A.rowHeight();
    const top = Math.max(0, body.scrollTop - v.offsetTop), first = Math.max(0, Math.floor(top / h) - 6), last = Math.min(S.filtered.length, Math.ceil((top + body.clientHeight) / h) + 6);
    const c = S.job && S.job.area ? S.job.area.center : null;
    let html = '';
    for (let i = first; i < last; i++) {
      const e = S.filtered[i];
      const dist = c && e.precision !== 'generalised' ? R.geo.fmtDist(R.geo.haversineKm(c.lat, c.lon, e.lat, e.lon), S.units) : '';
      html += '<button class="row' + (e.id === S.hoverId ? ' hl' : '') + '" role="listitem" style="top:' + (i * h) + 'px" data-id="' + esc(e.id) + '">' + D().markerSvg(e.marker, e.categories[0]) +
        '<span><span class="t">' + esc(e.name) + '</span><span class="m">' + esc(e.status.label) + ' · ' + esc(e.status.confidence.replace(' evidence', '').replace(' information', '')) + ' · ' + esc(R.taxonomy.byId[e.categories[0]] ? R.taxonomy.byId[e.categories[0]].label : '') + (e.altNames.length ? ' · aka ' + esc(e.altNames[0].name) : '') + '</span></span>' +
        '<span class="d">' + esc(dist) + '<br>' + e.records.length + ' src' + (R.store.isSaved(e.id) ? ' ★' : '') + '</span></button>';
    }
    v.innerHTML = html;
    v.querySelectorAll('.row').forEach((r) => {
      r.addEventListener('click', () => A.openEntity(r.dataset.id, true));
      r.addEventListener('mouseenter', () => { S.hoverId = r.dataset.id; R.mapview.select(r.dataset.id, false); });
      r.addEventListener('mouseleave', () => { S.hoverId = null; R.mapview.select(null); });
    });
  };
  A.highlightRow = (id) => { S.hoverId = id; document.querySelectorAll('.row').forEach((r) => r.classList.toggle('hl', r.dataset.id === id)); };

  A.applyLayout = () => {
    const sp = $('#split');
    sp.classList.toggle('list-only', S.layout === 'list');
    sp.classList.toggle('map-full', S.layout === 'map');
    setTimeout(() => { R.mapview.resize(); A.paintRows(); }, 60);
  };

  /* ---------- dossier ---------- */
  A.findEntity = (id) => S.entities.find((e) => e.id === id) || (R.store.data().library[id] && R.store.data().library[id].snapshot);
  A.openEntity = (id, fly) => {
    const e = A.findEntity(id);
    if (!e) return;
    if (S.view !== 'discover') A.go('discover');
    if (S.layout === 'map') { S.layout = 'split'; A.applyLayout(); }
    S.selectedId = id;
    R.mapview.select(id, fly);
    R.store.touchRecent(e);
    R.dossier.reset();
    R.dossier.render($('#panel'), e, A.dossierCtx());
    A.persistSession();
  };
  A.closeEntity = (silent) => {
    if (!S.selectedId && silent) { A.restorePanel(); return; }
    S.selectedId = null;
    R.mapview.select(null);
    A.restorePanel();
    if (!silent) A.renderList();
  };
  A.restorePanel = () => {
    const p = $('#panel');
    if (!$('#panelBody')) { p.innerHTML = '<div class="panel-head" id="panelHead"></div><div class="panel-body" id="panelBody"></div>'; $('#panelBody').addEventListener('scroll', () => { if (!S.selectedId) A.paintRows(); }); }
    A.renderList();
  };
  A.dossierCtx = () => ({
    onBack: () => A.closeEntity(),
    onChange: () => { A.renderFilters(); },
    onOpenTime: (e) => { R.views.timeTarget = e; A.go('time'); },
    nearby: (e) => S.entities.filter((x) => x.id !== e.id && x.precision !== 'generalised' && e.precision !== 'generalised').map((x) => ({ e: x, d: R.geo.distM(e, x) })).filter((x) => x.d <= 120).sort((a, b) => a.d - b.d).slice(0, 6),
    onMerge: (e, otherId) => A.override('merge', e, otherId),
    onSplit: (recId) => A.override('split', null, recId)
  });
  /* Manual entity-resolution decisions, re-applied to the raw records of this search. */
  A.override = (kind, e, ref) => {
    const ov = R.store.data().overrides;
    if (kind === 'merge') { const o = A.findEntity(ref); if (!o) return; ov.merges.push([e.records[0].id, o.records[0].id]); }
    else { ov.splits.push(ref); ov.merges = ov.merges.filter((m) => !m.includes(ref)); }
    R.store.setOverrides(ov);
    if (!S.records.length) { D().toast('Saved. Rescan this area to apply it (cached results do not keep raw records).', 'warn', 6000); return; }
    const built = R.resolve.build(S.records, ov, new Date());
    R.resolve.attachArticles(built.entities, S.articles, new Date());
    const safe = R.safety.apply(built.entities);
    safe.kept.forEach((x) => { x.area = S.job.area.label; x.nation = S.job.area.primaryNation || S.job.area.nations[0]; });
    S.entities = safe.kept; S.job.entities = safe.kept;
    A.snapshot(S.job);
    A.refresh();
    const target = kind === 'merge' ? S.entities.find((x) => x.records.some((r) => r.id === e.records[0].id)) : S.entities.find((x) => x.records.some((r) => r.id === ref));
    D().toast(kind === 'merge' ? 'Records merged. RELIC will remember this.' : 'Record split into its own location.');
    if (target) A.openEntity(target.id, false);
  };

  /* User-assisted news import (GDELT JSON/CSV saved by the user). */
  A.importNews = (list) => {
    if (!S.job) throw new Error('Run a search first');
    const arts = R.connectors.gdelt.toArticles(list, S.job.area.label, S.job.area.newsName).filter((a) => !S.articles.some((x) => x.id === a.id));
    arts.forEach((a) => { a.imported = true; });
    S.articles = S.articles.concat(arts); S.job.articles = S.articles;
    const linked = R.resolve.attachArticles(S.entities, arts, new Date());
    arts.forEach((a) => { a.linked = linked.has(a.id); });
    S.job.sources.gdelt.note = arts.length + ' headlines imported by you from GDELT'; S.job.sources.gdelt.count = S.articles.length;
    A.snapshot(S.job); A.refresh();
    return arts.length;
  };

  A.areaReport = () => {
    if (!S.job) return;
    const md = R.report.areaMarkdown(S.job, S.filtered, S.articles.filter((a) => a.classification.primary));
    const name = D().safeFile('RELIC area report ' + S.job.area.label);
    const d = D().dialog('Area research report', '<p class="small muted">A town heritage report of the ' + S.filtered.length + ' locations currently shown (your filters apply), with source coverage, news and full references.</p><textarea class="notes" readonly style="min-height:260px;font-family:var(--mono);font-size:12px">' + esc(md.slice(0, 20000)) + (md.length > 20000 ? '\n…' : '') + '</textarea>', '<button class="btn" data-copy>' + D().ICON.copy + ' Copy</button><button class="btn" data-md>' + D().ICON.export + ' Markdown</button><button class="btn" data-geo>' + D().ICON.export + ' GeoJSON</button><button class="btn" data-html>' + D().ICON.export + ' HTML</button><button class="btn primary" data-pdf>' + D().ICON.print + ' Print / PDF</button>');
    d.el.querySelector('[data-copy]').addEventListener('click', () => D().copy(md));
    d.el.querySelector('[data-md]').addEventListener('click', () => D().download(name + '.md', md, 'text/markdown;charset=utf-8'));
    d.el.querySelector('[data-html]').addEventListener('click', () => D().download(name + '.html', R.report.toHtml(md, name), 'text/html;charset=utf-8'));
    d.el.querySelector('[data-pdf]').addEventListener('click', () => D().openPrint(R.report.toHtml(md, name)));
    d.el.querySelector('[data-geo]').addEventListener('click', () => {
      const fc = { type: 'FeatureCollection', note: 'RELIC research export. Research only; not permission to visit. Generalised locations are rounded to ~1 km.', attribution: R.report.attributions(S.filtered), features: S.filtered.map((e) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [e.lon, e.lat] }, properties: { id: e.id, name: e.name, categories: e.categories.join(';'), status: e.status.label, statusEvidence: e.status.confidence, access: e.access.label, precision: e.precision, sources: e.records.map((r) => r.sourceName).join('; '), links: e.records.map((r) => r.url).filter(Boolean).join(' ') } })) };
      D().download(name + '.geojson', JSON.stringify(fc, null, 1), 'application/geo+json');
    });
  };

  /* ---------- map tools + legend ---------- */
  A.mapTools = () => {
    const bar = $('#maptools');
    bar.innerHTML = '<div class="mapbar"><button id="tStyle" title="Map style" aria-label="Map style">' + D().ICON.style + '</button><button id="tLayers" title="Layers" aria-label="Layers">' + D().ICON.layers + '</button><button id="tLegend" title="Legend" aria-label="Legend" aria-pressed="true">' + D().ICON.legend + '</button></div>' +
      '<div class="mapbar"><button id="tView" title="Search this map view" aria-label="Search this map view">' + D().ICON.view + '</button><button id="tDraw" title="Draw a search area" aria-label="Draw a search area">' + D().ICON.polygon + '</button><button id="tMeasure" title="Measure distance" aria-label="Measure distance">' + D().ICON.ruler + '</button></div>';
    const pop = (anchor, html, wire) => {
      document.querySelectorAll('.popover').forEach((p) => p.remove());
      const p = document.createElement('div'); p.className = 'popover'; p.innerHTML = html;
      $('#mapwrap').appendChild(p);
      const r = anchor.getBoundingClientRect(), w = $('#mapwrap').getBoundingClientRect();
      p.style.left = (r.right - w.left + 8) + 'px'; p.style.top = (r.top - w.top) + 'px';
      wire(p);
      setTimeout(() => document.addEventListener('mousedown', function off(ev) { if (!p.contains(ev.target)) { p.remove(); document.removeEventListener('mousedown', off); } }), 0);
    };
    $('#tStyle').addEventListener('click', (ev) => {
      const cur = R.store.setting('mapStyle');
      pop(ev.currentTarget, '<h3>Map style</h3>' + R.mapstyles.STYLES.map((s) => '<button class="opt" role="menuitemradio" aria-checked="' + (s.id === cur) + '" data-s="' + s.id + '">' + esc(s.label) + (s.needsKey && !R.store.secret('maptiler') ? ' <span class="small muted">· needs your key</span>' : '') + '</button>').join('') + '<p class="small muted" style="margin:6px 8px 0">Historic maps: Time Machine. Satellite and Topographic use MapTiler with your own key (Settings → Maps).</p>', (p) => p.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { if (R.mapview.setStyle(b.dataset.s) !== false) R.store.setting('mapStyle', b.dataset.s); p.remove(); })));
    });
    $('#tLayers').addEventListener('click', (ev) => {
      const hidden = new Set(R.store.setting('hiddenMarkers') || []);
      pop(ev.currentTarget, '<h3>Result layers</h3>' + Object.entries(R.status.MARKERS).map(([k, m]) => '<label class="opt"><input type="checkbox" data-m="' + k + '"' + (hidden.has(k) ? '' : ' checked') + '> ' + D().markerSvg(k, 'heritage', 'mk') + ' ' + esc(m.label) + '</label>').join('') + '<label class="opt"><input type="checkbox" id="lArea" checked> Search boundary</label>', (p) => {
        p.querySelectorAll('.mk').forEach((s) => { s.style.width = '16px'; s.style.height = '16px'; });
        p.querySelectorAll('[data-m]').forEach((c) => c.addEventListener('change', () => { const h = new Set(R.store.setting('hiddenMarkers') || []); if (c.checked) h.delete(c.dataset.m); else h.add(c.dataset.m); R.store.setting('hiddenMarkers', Array.from(h)); R.mapview.setHiddenMarkers(h); }));
        p.querySelector('#lArea').addEventListener('change', (e) => { const m = R.mapview.map; if (!m) return; ['area-fill', 'area-line'].forEach((l) => m.getLayer(l) && m.setLayoutProperty(l, 'visibility', e.target.checked ? 'visible' : 'none')); });
      });
    });
    $('#tLegend').addEventListener('click', (ev) => { const l = $('#legend'); l.hidden = !l.hidden; ev.currentTarget.setAttribute('aria-pressed', !l.hidden); R.store.setting('legendHidden', l.hidden); });
    const lh = R.store.setting('legendHidden'); const hideLegend = lh == null ? window.innerHeight < 820 : lh;
    $('#legend').hidden = hideLegend; $('#tLegend').setAttribute('aria-pressed', !hideLegend);
    $('#tView').addEventListener('click', () => { S.areaMode = 'view'; A.renderTopbar(); A.search($('#q').value); });
    $('#tDraw').addEventListener('click', () => { S.areaMode = 'polygon'; A.renderTopbar(); A.startDraw(); });
    $('#tMeasure').addEventListener('click', (ev) => {
      if (R.mapview.toolMode() === 'measure') { R.mapview.cancelTool(); A.hint(null); ev.currentTarget.setAttribute('aria-pressed', 'false'); return; }
      ev.currentTarget.setAttribute('aria-pressed', 'true');
      A.hint('Click points to measure. Esc to stop.');
      R.mapview.startTool('measure', (r) => A.hint(r.points < 2 ? 'Click the next point…' : 'Distance: ' + R.geo.fmtDist(r.km, S.units) + ' · Esc to stop'));
    });
    if (R.mapview.available) R.mapview.setHiddenMarkers(R.store.setting('hiddenMarkers') || []);
  };
  A.renderLegend = () => {
    const counts = {}; S.filtered.forEach((e) => { counts[e.marker] = (counts[e.marker] || 0) + 1; });
    $('#legend').innerHTML = Object.entries(R.status.MARKERS).map(([k, m]) => '<div>' + D().markerSvg(k, 'heritage') + '<span>' + esc(m.label) + (S.job ? ' <span class="muted">' + (counts[k] || 0) + '</span>' : '') + '</span></div>').join('') + '<div class="muted" style="margin-top:4px">Shape and colour show evidence, never safety or permission.</div>';
  };

  /* ---------- command palette ---------- */
  A.commands = () => {
    const nav = [['home', 'Home'], ['discover', 'Discover map'], ['news', 'News'], ['time', 'Time Machine'], ['library', 'Library'], ['explorer', 'Explorer: journal, permissions, plans'], ['sources', 'Sources and coverage'], ['settings', 'Settings']].map(([v, l]) => ({ label: 'Go to ' + l, k: 'Navigate', run: () => A.go(v) }));
    const acts = [
      { label: 'New search', k: 'Action', run: () => { $('#q').focus(); $('#q').select(); } },
      { label: 'New research tab', k: 'Action', run: () => { A.go('discover'); A.tabs.add(); } },
      { label: 'Ask RELIC about the results or the open place', k: 'Action', run: () => R.assistantUI.open(S.selectedId ? A.findEntity(S.selectedId) : null) },
      { label: 'Area Watch: followed areas', k: 'Action', run: () => { R.explorerUI.tab = 'watch'; A.go('explorer'); } },
      { label: 'New journal entry', k: 'Action', run: () => R.explorerUI.journalDialog(null) },
      { label: 'Record a permission', k: 'Action', run: () => R.explorerUI.permissionDialog(null) },
      { label: 'Export area report', k: 'Action', run: A.areaReport },
      { label: 'Toggle sidebar', k: 'Ctrl+B', run: () => $('#railToggle').click() },
      { label: 'Switch units to ' + (S.units === 'mi' ? 'kilometres' : 'miles'), k: 'Setting', run: () => A.setUnits(S.units === 'mi' ? 'km' : 'mi') },
      { label: 'Draw a search area', k: 'Map', run: () => { S.areaMode = 'polygon'; A.renderTopbar(); A.startDraw(); } },
      { label: 'Search the current map view', k: 'Map', run: () => { S.areaMode = 'view'; A.renderTopbar(); A.search(''); } },
      { label: 'Toggle Deep research mode', k: 'Setting', run: () => { S.mode = S.mode === 'deep' ? 'quick' : 'deep'; A.renderTopbar(); D().toast(S.mode === 'deep' ? 'Deep research on' : 'Quick discovery on'); } }
    ].concat(R.mapstyles.STYLES.map((s) => ({ label: 'Map style: ' + s.label, k: 'Map', run: () => { if (R.mapview.setStyle(s.id) !== false) R.store.setting('mapStyle', s.id); } })));
    const saved = Object.values(R.store.data().library).map((it) => ({ label: it.snapshot.name, k: 'Saved', run: () => A.openEntity(it.id, true) }));
    const results = S.entities.slice(0, 400).map((e) => ({ label: e.name, k: 'Result', run: () => A.openEntity(e.id, true) }));
    const recent = R.store.data().searches.map((s) => ({ label: 'Search again: ' + s.label, k: 'Recent', run: () => { $('#q').value = s.label; A.runArea(R.geocode.makeArea(s.candidate, { mode: s.mode, radiusKm: s.radiusKm, polygon: s.geometry, bounds: s.geometry ? R.geo.bboxOfGeometry(s.geometry) : null, units: S.units })); } }));
    const cols = Object.values(R.store.data().collections).map((c) => ({ label: 'Collection: ' + c.name, k: 'Library', run: () => { R.views.openCollection = c.id; A.go('library'); } }));
    return nav.concat(acts, recent, saved, cols, results);
  };
  A.palette = () => {
    if (document.querySelector('.palette')) return;
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.innerHTML = '<div class="dialog palette" role="dialog" aria-modal="true" aria-label="Command palette"><input type="text" placeholder="Search commands, saved places, results, settings…" aria-label="Command" role="combobox" aria-controls="palList" aria-expanded="true"><ul class="pal-list" id="palList" role="listbox"></ul></div>';
    document.body.appendChild(scrim);
    const input = scrim.querySelector('input'), list = scrim.querySelector('ul');
    const all = A.commands(); let items = all, idx = 0;
    const draw = () => {
      list.innerHTML = items.slice(0, 60).map((c, i) => '<li><button role="option" aria-selected="' + (i === idx) + '" data-i="' + i + '">' + esc(c.label) + '<span class="k">' + esc(c.k) + '</span></button></li>').join('') || '<li class="muted small" style="padding:10px">No matches</li>';
      list.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => run(+b.dataset.i)));
      const sel = list.querySelector('[aria-selected="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest' });
    };
    const close = () => scrim.remove();
    const run = (i) => { const c = items[i]; close(); if (c) c.run(); };
    input.addEventListener('input', () => { const q = input.value.toLowerCase().trim(); items = q ? all.filter((c) => (c.label + ' ' + c.k).toLowerCase().includes(q)) : all; idx = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(idx); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim) close(); });
    draw(); input.focus();
  };

  R.app = A;
})(globalThis.RELIC = globalThis.RELIC || {});
