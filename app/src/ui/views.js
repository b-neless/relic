/* RELIC secondary workspaces: Home, News, Time Machine, Library, Sources, Settings. */
(function (R) {
  'use strict';
  const W = {};
  const D = () => R.dom, U = () => R.util, esc = (s) => R.util.esc(s), A = () => R.app;
  const $ = (s) => document.querySelector(s);

  const RESEARCH_LINKS = [
    ['Historic England: Heritage Gateway', 'https://historicengland.org.uk/listing/heritage-gateway/', 'England · local Historic Environment Records'],
    ['Historic England: Heritage at Risk', 'https://historicengland.org.uk/listing/heritage-at-risk/', 'England'],
    ['PastMap', 'https://pastmap.org.uk/', 'Scotland · designations and HER map'],
    ['trove.scot', 'https://trove.scot/', 'Scotland · HES records and archives'],
    ['Coflein', 'https://coflein.gov.uk/', 'Wales · National Monuments Record'],
    ['Cadw records (Cof Cymru)', 'https://cadw.gov.wales/advice-support/cof-cymru/search-cadw-records', 'Wales · designations'],
    ['Heritage at Risk NI (HARNI)', 'https://apps.communities-ni.gov.uk/harni/', 'Northern Ireland'],
    ['NLS georeferenced maps', 'https://maps.nls.uk/', 'Great Britain · historic Ordnance Survey'],
    ['Britain from Above', 'https://www.britainfromabove.org.uk/', 'Historic aerial photographs 1919–2006'],
    ['The National Archives Discovery', 'https://discovery.nationalarchives.gov.uk/', 'Archive catalogue'],
    ['Geograph Britain and Ireland', 'https://www.geograph.org.uk/', 'Community photographs (CC BY-SA)'],
    ['Scottish Vacant and Derelict Land Survey', 'https://www.gov.scot/publications/the-scottish-vacant-and-derelict-land-survey-site-register/', 'Scotland · land, not buildings'],
    ['Companies House', 'https://find-and-update.company-information.service.gov.uk/', 'Company history (not proof premises are empty)'],
    ['The Gazette', 'https://www.thegazette.co.uk/', 'Official notices: insolvency, planning']
  ];
  const OPEN_DAYS = [
    ['Heritage Open Days (England)', 'https://www.heritageopendays.org.uk/'],
    ['Doors Open Days (Scotland)', 'https://www.doorsopendays.org.uk/'],
    ['Open Doors (Wales, Cadw)', 'https://cadw.gov.wales/opendoors'],
    ['European Heritage Open Days (Northern Ireland)', 'https://www.communities-ni.gov.uk/articles/european-heritage-open-days']
  ];
  const linkList = (arr) => '<ul class="list">' + arr.map(([l, u, s]) => '<li><a class="li" href="' + esc(u) + '" target="_blank" rel="noopener"><span>' + esc(l) + (s ? '<br><span class="small muted">' + esc(s) + '</span>' : '') + '</span><span class="when">↗</span></a></li>').join('') + '</ul>';

  /* ---------- Home ---------- */
  W.home = () => {
    const d = R.store.data();
    const searches = d.searches.slice(0, 6), recent = d.recent.slice(0, 6), cols = Object.values(d.collections).slice(0, 6);
    $('#view-home').innerHTML = '<div class="page"><section class="hero"><div><h1>Discover the forgotten.</h1><p>Search any area of the United Kingdom. RELIC reads official heritage registers, OpenStreetMap, Wikidata, planning data and recent news, links the evidence for each place, and tells you how sure it can be about its history, status and access.</p>' +
      '<form id="heroForm" role="search"><input id="heroQ" type="search" placeholder="Town, postcode, county, or “former mills near Halifax”" aria-label="Search a UK area" autocomplete="off"><button class="btn primary" type="submit">' + D().ICON.search + ' Research</button></form>' +
      '<div class="examples">' + ['Kidderminster', 'Former industrial buildings in Bradford', 'Historic cinemas in Margate', 'Railway heritage around Swindon', 'Merthyr Tydfil', 'Dundee', 'Derry', 'BT1'].map((x) => '<button class="chip" data-ex="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div></div>' +
      '<div class="plate" aria-hidden="true">' + W.plateSvg() + '</div></section>' +
      '<div class="grid3"><div class="card"><h3>Continue research</h3>' + (searches.length ? '<ul class="list">' + searches.map((s, i) => '<li><button data-search="' + i + '"><span>' + esc(s.label) + '<br><span class="small muted">' + esc(s.description || '') + ' · ' + s.count + ' locations</span></span><span class="when">' + D().ago(s.at) + '</span></button></li>').join('') + '</ul>' : '<p class="muted small">Your searches will appear here.</p>') + '</div>' +
      '<div class="card"><h3>Recently viewed</h3>' + (recent.length ? '<ul class="list">' + recent.map((r) => '<li><button data-open="' + esc(r.id) + '"><span>' + esc(r.name) + '</span><span class="when">' + D().ago(r.at) + '</span></button></li>').join('') + '</ul>' : '<p class="muted small">Locations you open will appear here.</p>') + '</div>' +
      '<div class="card"><h3>Collections</h3>' + (cols.length ? '<ul class="list">' + cols.map((c) => '<li><button data-col="' + esc(c.id) + '"><span><span class="colsw" style="background:' + esc(c.color) + '"></span>' + esc(c.name) + '</span><span class="when">' + c.items.length + '</span></button></li>').join('') + '</ul>' : '<p class="muted small">Group saved places into private collections from any dossier.</p>') + '</div></div>' +
      W.updatesRow() +
      '<div class="grid3"><div class="card"><h3>How RELIC weighs evidence</h3><p class="small">Every place carries five separate judgements: <b>identity</b> (are the sources about the same place), <b>history</b>, <b>current status</b>, <b>access</b> and <b>freshness</b>. There is no single “abandonment score”, and a closed business is never treated as an empty building.</p><p class="small muted">Status and history are never permission to visit.</p></div>' +
      '<div class="card"><h3>Visit legitimately</h3><p class="small muted">Annual open-days programmes open buildings that are normally closed.</p>' + linkList(OPEN_DAYS) + '</div>' +
      '<div class="card"><h3>Research further</h3><p class="small muted">Archives RELIC links to but does not search automatically.</p>' + linkList(RESEARCH_LINKS.slice(0, 6)) + '</div></div></div>';
    const v = $('#view-home');
    v.querySelector('#heroForm').addEventListener('submit', (e) => { e.preventDefault(); const q = v.querySelector('#heroQ').value; $('#q').value = q; A().search(q); });
    v.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => { $('#q').value = b.dataset.ex; A().search(b.dataset.ex); }));
    v.querySelectorAll('[data-search]').forEach((b) => b.addEventListener('click', () => { const s = d.searches[+b.dataset.search]; $('#q').value = s.label; A().runArea(R.geocode.makeArea(s.candidate, { mode: s.mode, radiusKm: s.radiusKm, polygon: s.geometry, bounds: s.geometry ? R.geo.bboxOfGeometry(s.geometry) : null, units: A().state.units })); }));
    v.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { if (A().findEntity(b.dataset.open)) A().openEntity(b.dataset.open, true); else D().toast('That location is not in the current results or your library. Search its area again.', 'warn'); }));
    v.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { W.openCollection = b.dataset.col; A().go('library'); }));
    v.querySelectorAll('[data-feed]').forEach((b) => b.addEventListener('click', () => { const f = R.store.list('feed').find((x) => x.id === b.dataset.feed); if (f) { f.read = true; R.store.save(); } R.explorerUI.tab = 'watch'; A().go('explorer'); }));
    v.querySelectorAll('[data-watch]').forEach((b) => b.addEventListener('click', () => { R.explorerUI.tab = 'watch'; A().go('explorer'); }));
    const mr = v.querySelector('#markRead'); if (mr) mr.addEventListener('click', () => R.watchUI.markRead());
    v.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => { const [k, id] = b.dataset.up.split(':'); const X = R.explorerUI, L = (n) => R.store.list(n); if (k === 'plan') X.planDialog(id); if (k === 'event') X.eventDialog(L('events').find((x) => x.id === id)); if (k === 'perm') X.permissionDialog(L('permissions').find((x) => x.id === id)); }));
  };
  /* Home: Area Watch updates, followed areas, and what is coming up in the next 30 days. */
  W.updatesRow = () => {
    const feed = R.store.list('feed').filter((f) => f.kind === 'watch').slice(0, 6), unread = feed.filter((f) => !f.read).length;
    const ws = R.store.list('watches').slice(0, 6);
    const now = new Date(), t = now.toISOString().slice(0, 10), end = new Date(now.getTime() + 30 * 864e5).toISOString().slice(0, 10);
    const up = [].concat(
      R.store.list('plans').filter((p) => p.date >= t && p.date <= end).map((p) => ({ d: p.date, k: 'plan:' + p.id, l: 'Plan: ' + p.name })),
      R.store.list('events').filter((v) => (v.dateTo || v.dateFrom) >= t && v.dateFrom <= end).map((v) => ({ d: v.dateFrom, k: 'event:' + v.id, l: 'Event: ' + v.name })),
      R.store.list('permissions').filter((p) => p.status === 'granted' && p.validUntil && p.validUntil >= t && p.validUntil <= end).map((p) => ({ d: p.validUntil, k: 'perm:' + p.id, l: 'Permission ends: ' + (p.placeName || 'place') }))
    ).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 6);
    const day = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return '<div class="grid3"><div class="card"><h3>Updates' + (unread ? ' <span class="badge inline">' + unread + '</span>' : '') + '</h3>' + (feed.length ? '<ul class="list">' + feed.map((f) => '<li><button data-feed="' + esc(f.id) + '"' + (f.read ? '' : ' class="unread"') + '><span>' + esc(f.text) + '</span><span class="when">' + D().ago(f.at) + '</span></button></li>').join('') + '</ul>' + (unread ? '<div class="toolbar"><button class="btn sm ghost" id="markRead">Mark all read</button></div>' : '') : '<p class="muted small">Changes in areas you follow appear here. RELIC checks them only while it is open.</p>') + '</div>' +
      '<div class="card"><h3>Followed areas</h3>' + (ws.length ? '<ul class="list">' + ws.map((w) => '<li><button data-watch="' + esc(w.id) + '"><span>' + esc(w.label) + '<br><span class="small muted">' + esc(((w.history || [])[0] || {}).summary || 'Baseline recorded') + '</span></span><span class="when">' + D().ago(w.lastChecked) + '</span></button></li>').join('') + '</ul>' : '<p class="muted small">Use the bell above any results list to follow that area.</p>') + '</div>' +
      '<div class="card"><h3>Coming up</h3>' + (up.length ? '<ul class="list">' + up.map((u) => '<li><button data-up="' + esc(u.k) + '"><span>' + esc(u.l) + '</span><span class="when">' + day(u.d) + '</span></button></li>').join('') + '</ul>' : '<p class="muted small">Plans, events and permission end dates in the next 30 days.</p>') + '</div></div>';
  };
  /* The home "survey plate": contour lines, a survey grid and an arched ruin under a compass. */
  W.plateSvg = () => {
    let contours = '';
    for (let i = 0; i < 9; i++) { const r = 40 + i * 26; contours += '<ellipse cx="300" cy="250" rx="' + (r * 1.35) + '" ry="' + r + '" fill="none" stroke="#3a4a3c" stroke-width="' + (i % 3 === 0 ? 1.4 : 0.7) + '" transform="rotate(-12 300 250)"/>'; }
    let grid = ''; for (let x = 0; x <= 480; x += 60) grid += '<path d="M' + x + ' 0V360" stroke="#26332a" stroke-width=".6"/>'; for (let y = 0; y <= 360; y += 60) grid += '<path d="M0 ' + y + 'H480" stroke="#26332a" stroke-width=".6"/>';
    return '<svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + grid + contours +
      '<path d="M40 300 C 120 280, 160 320, 240 296 S 380 270, 470 300" stroke="#4d5f86" stroke-width="2" fill="none" opacity=".6"/>' +
      '<g transform="translate(205 120)"><path d="M0 150V60a45 45 0 0 1 90 0v90" fill="none" stroke="#E8E2D4" stroke-width="7" stroke-linecap="round"/><path d="M18 150V64a27 27 0 0 1 54 0v86" fill="none" stroke="#627F64" stroke-width="3"/><path d="M38 2h14l-3 13h-8z" fill="#C4AD78"/><path d="M-26 152h142" stroke="#C4AD78" stroke-width="5" stroke-linecap="round"/><path d="M45 40l9 30-9 30-9-30z" fill="#98A39A"/><path d="M45 40l9 30h-18z" fill="#C4AD78"/></g>' +
      '<g fill="#C4AD78" font-family="Constantia, Georgia, serif" font-size="11" opacity=".75"><text x="16" y="24">PLATE I</text><text x="370" y="344">N 52° · W 2°</text></g>' +
      '<g transform="translate(410 60)"><circle r="24" fill="none" stroke="#C4AD78" stroke-width="1"/><path d="M0 -20l5 20-5 20-5-20z" fill="#E8E2D4"/><text y="-28" text-anchor="middle" font-size="10" fill="#C4AD78" font-family="Georgia, serif">N</text></g></svg>';
  };

  /* ---------- News ---------- */
  W.newsFilter = { type: 'all', unclassified: false, linked: false };
  W.news = () => {
    const S = A().state, f = W.newsFilter;
    const arts = S.articles || [];
    const cls = arts.filter((a) => f.unclassified || (a.classification.primary && a.classification.primary !== 'transient')).filter((a) => f.type === 'all' || a.classification.primary === f.type).filter((a) => !f.linked || a.linked);
    const stories = R.news.groupStories(cls);
    const types = U().uniq(arts.map((a) => a.classification.primary).filter(Boolean));
    const src = S.job && S.job.sources && S.job.sources.gdelt;
    $('#view-news').innerHTML = '<div class="page"><h1>News</h1><p class="muted">' + (S.job ? 'Recent reports mentioning <b>' + esc(S.job.area.newsName || S.job.area.label) + '</b> together with heritage, closure, restoration or planning terms.' : 'Search an area to see recent local reports.') + '</p>' +
      (src && (src.state === 'restricted' || src.state === 'failed') && R.connectors.gdelt.lastQuery ? '<div class="callout warn"><strong>The news source could not be queried from this app.</strong> ' + esc(src.error || '') + '<div class="toolbar"><a class="btn sm" target="_blank" rel="noopener" href="' + esc(R.connectors.gdelt.viewUrl(R.connectors.gdelt.lastQuery, 'html')) + '">' + D().ICON.link + ' Read these results on GDELT</a><a class="btn sm" target="_blank" rel="noopener" href="' + esc(R.connectors.gdelt.viewUrl(R.connectors.gdelt.lastQuery, 'json')) + '">' + D().ICON.export + ' Open as JSON (save it, then import)</a><label class="btn sm">Import GDELT JSON or CSV<input type="file" id="nImport" accept=".json,.csv,application/json,text/csv" hidden></label></div><span class="small muted">Imported headlines are classified and linked to locations on this device exactly as live results would be. The desktop build will query GDELT directly.</span></div>' : '') +
      (src ? '<div class="callout">Source: GDELT DOC 2.0 (rolling recent window, roughly three months). Status: ' + esc(src.stateLabel || src.state) + (src.error ? ' — ' + esc(src.error) : '') + '. RELIC stores headlines, links and dates only and links to the publisher; it never reproduces articles. A headline mentioning a building is not proof of its condition.</div>' : '') +
      '<div class="toolbar"><select class="ctl" id="nType" aria-label="Event type"><option value="all">All event types</option>' + types.map((t) => '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + esc(R.news.TYPES[t].label) + '</option>').join('') + '</select>' +
      '<label class="checks"><label><input type="checkbox" id="nLinked"' + (f.linked ? ' checked' : '') + '> Linked to a location only</label></label><label class="checks"><label><input type="checkbox" id="nUn"' + (f.unclassified ? ' checked' : '') + '> Include short-term and unclassified</label></label><span class="muted small">' + stories.length + ' stories from ' + cls.length + ' articles (' + arts.length + ' retrieved)</span></div>' +
      (stories.length ? stories.map((g) => { const a = g[0], c = a.classification; return '<article class="news-item"><div class="when">' + esc(U().fmtDate(c.date)) + '<br><span class="small">seen by GDELT</span></div><div><h3><a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.title) + '</a></h3><div class="small"><span class="pill limited">' + esc(c.label) + '</span> ' + esc(a.publisher) + (g.length > 1 ? ' · ' + g.length + ' near-identical reports (counted once)' : '') + (c.note ? ' · <span class="muted">' + esc(c.note) + '</span>' : '') + '</div>' + (a.linked ? '<div class="small" style="margin-top:4px">' + W.linkedTo(a) + '</div>' : '') + '<div class="small muted">Retrieved ' + esc((a.retrievedAt || '').slice(0, 10)) + '</div></div></article>'; }).join('') : '<div class="empty"><h3>No matching reports</h3><p class="small">' + (S.job ? (src && src.state === 'failed' ? 'The news source failed for this search.' : 'Nothing in the recent window matched. Older reporting is not covered by this source.') : 'Run a search first.') + '</p></div>') + '</div>';
    const v = $('#view-news');
    v.querySelector('#nType').addEventListener('change', (e) => { f.type = e.target.value; W.news(); });
    v.querySelector('#nLinked').addEventListener('change', (e) => { f.linked = e.target.checked; W.news(); });
    v.querySelector('#nUn').addEventListener('change', (e) => { f.unclassified = e.target.checked; W.news(); });
    v.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => A().openEntity(b.dataset.open, true)));
    const imp = v.querySelector('#nImport');
    if (imp) imp.addEventListener('change', (e) => { const fl = e.target.files[0]; if (fl) fl.text().then((t) => { try { const n = A().importNews(R.connectors.gdelt.parseImport(t)); D().toast(n + ' headlines imported and classified'); W.news(); } catch (err) { D().toast('Import failed: ' + err.message, 'err'); } }); });
  };
  W.linkedTo = (a) => A().state.entities.filter((e) => (e.articles || []).some((x) => x.id === a.id)).map((e) => '<button class="btn sm" data-open="' + esc(e.id) + '">→ ' + esc(e.name) + '</button>').join(' ');

  /* ---------- Time Machine ---------- */
  W.tm = { mode: 'swipe', opacity: 0.85, a: null, b: null };
  W.time = () => {
    const key = R.store.secret('maptiler');
    const layer = R.store.setting('nlsLayer') || R.enrich.NLS_LAYERS[0].id;
    const S = A().state;
    const target = W.timeTarget || null;
    const c = target ? { lat: target.lat, lon: target.lon, z: 16 } : S.job ? { lat: S.job.area.center.lat, lon: S.job.area.center.lon, z: 14 } : (R.mapview.view() ? { lat: R.mapview.view().center.lat, lon: R.mapview.view().center.lng, z: Math.max(12, R.mapview.view().zoom) } : { lat: 54.3, lon: -2.6, z: 6 });
    const meta = R.enrich.NLS_LAYERS.find((l) => l.id === layer) || R.enrich.NLS_LAYERS[0];
    const v = $('#view-time');
    v.className = 'view workspace';
    v.style.gridTemplateRows = 'auto 1fr';
    v.innerHTML = '<div class="tm-controls"><b style="font-family:var(--display);font-size:17px">Time Machine</b>' + (target ? '<span class="pill">' + esc(target.name) + '</span>' : '') +
      '<select class="ctl" id="tmLayer" aria-label="Historic map">' + R.enrich.NLS_LAYERS.map((l) => '<option value="' + l.id + '"' + (l.id === layer ? ' selected' : '') + '>' + esc(l.label) + ' · ' + esc(l.coverage) + '</option>').join('') + '</select>' +
      '<div class="seg" role="group" aria-label="Comparison mode">' + [['swipe', 'Swipe'], ['side', 'Side by side'], ['overlay', 'Overlay']].map(([k, l]) => '<button data-tmm="' + k + '" aria-pressed="' + (W.tm.mode === k) + '">' + l + '</button>').join('') + '</div>' +
      '<label class="small">Opacity <input type="range" id="tmOp" min="0" max="1" step="0.05" value="' + W.tm.opacity + '"' + (W.tm.mode !== 'overlay' ? ' disabled' : '') + '></label>' +
      '<a class="btn sm" id="tmNls" target="_blank" rel="noopener" href="' + esc(R.enrich.nlsViewer(c.lat, c.lon, c.z)) + '">' + D().ICON.link + ' Open this spot in the NLS viewer</a></div>' +
      '<div class="mapwrap" id="tmWrap">' + (key && typeof maplibregl !== 'undefined' ? '<div class="tm-stage ' + (W.tm.mode === 'side' ? 'side' : '') + '" id="tmStage"><div class="tmap" id="tmA"></div><div class="tmap top" id="tmB"></div>' + (W.tm.mode === 'swipe' ? '<div class="swipe-handle" id="tmHandle" role="slider" tabindex="0" aria-label="Swipe position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></div>' : '') + '</div><div class="legend" style="bottom:26px"><div><b>' + esc(meta.label) + '</b></div><div>' + esc(meta.years) + ' · ' + esc(meta.coverage) + '</div><div class="muted">Historic map: National Library of Scotland (CC BY), served by MapTiler. Left/base: modern OpenStreetMap.</div><div class="muted">A building drawn differently on two maps is not evidence of abandonment.</div></div>'
        : '<div class="mapmsg"><div><h2>Historic maps need a provider key</h2><p>The National Library of Scotland\'s georeferenced Ordnance Survey layers are licensed CC BY and served through MapTiler, which needs a free (non-commercial, up to 100,000 tiles a month) API key.</p><p><button class="btn primary" id="tmSettings">Add a MapTiler key in Settings</button></p><p class="small muted">Until then you can compare maps at this location in the NLS\'s own side-by-side viewer using the button above.</p>' + (typeof maplibregl === 'undefined' ? '<p class="small muted">The map library is also not loaded (offline?).</p>' : '') + '</div></div>') + '</div>';
    v.querySelector('#tmLayer').addEventListener('change', (e) => { R.store.setting('nlsLayer', e.target.value); W.time(); });
    v.querySelectorAll('[data-tmm]').forEach((b) => b.addEventListener('click', () => { W.tm.mode = b.dataset.tmm; W.time(); }));
    v.querySelector('#tmOp').addEventListener('input', (e) => { W.tm.opacity = +e.target.value; const t = $('#tmB'); if (t) t.style.opacity = W.tm.opacity; });
    if (v.querySelector('#tmSettings')) v.querySelector('#tmSettings').addEventListener('click', () => A().go('settings'));
    if (!key || typeof maplibregl === 'undefined') return;
    [W.tm.a, W.tm.b].forEach((m) => { try { m && m.remove(); } catch (e) { /* already removed */ } });
    W.tm.a = new maplibregl.Map({ container: 'tmA', style: R.mapstyles.build('atlas'), center: [c.lon, c.lat], zoom: c.z, attributionControl: false });
    W.tm.b = new maplibregl.Map({ container: 'tmB', style: { version: 8, sources: { nls: { type: 'raster', tiles: [R.enrich.nlsTiles(layer, key)], tileSize: 256, maxzoom: 17, attribution: '<a href="https://maps.nls.uk/">National Library of Scotland</a> (CC BY) via MapTiler' } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e8e2d4' } }, { id: 'nls', type: 'raster', source: 'nls' }] }, center: [c.lon, c.lat], zoom: c.z, attributionControl: false });
    W.tm.a.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    W.tm.b.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    W.tm.b.addControl(new maplibregl.NavigationControl(), 'top-right');
    if (target) [W.tm.a, W.tm.b].forEach((m) => new maplibregl.Marker({ color: '#C4AD78' }).setLngLat([target.lon, target.lat]).addTo(m));
    let lock = false;
    const sync = (from, to) => () => { if (lock) return; lock = true; to.jumpTo({ center: from.getCenter(), zoom: from.getZoom(), bearing: from.getBearing() }); lock = false; $('#tmNls').href = R.enrich.nlsViewer(from.getCenter().lat, from.getCenter().lng, from.getZoom()); };
    W.tm.a.on('move', sync(W.tm.a, W.tm.b)); W.tm.b.on('move', sync(W.tm.b, W.tm.a));
    W.tm.b.on('error', (e) => { if (/401|403|key/i.test(String(e && e.error && e.error.message))) D().toast('MapTiler refused the key for historic tiles. Check it in Settings.', 'err', 7000); });
    const stage = $('#tmStage');
    if (W.tm.mode === 'overlay') { $('#tmB').style.clipPath = 'none'; $('#tmB').style.opacity = W.tm.opacity; }
    if (W.tm.mode === 'swipe') {
      const h = $('#tmHandle');
      const setPos = (pct) => { pct = Math.max(2, Math.min(98, pct)); stage.style.setProperty('--swipe', pct + '%'); h.setAttribute('aria-valuenow', Math.round(pct)); };
      h.addEventListener('mousedown', (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); const mv = (ev) => setPos((ev.clientX - r.left) / r.width * 100); const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); }; document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
      h.addEventListener('keydown', (e) => { const cur = parseFloat(stage.style.getPropertyValue('--swipe')) || 50; if (e.key === 'ArrowLeft') setPos(cur - 5); if (e.key === 'ArrowRight') setPos(cur + 5); });
    }
  };

  /* ---------- Library ---------- */
  W.lib = { q: '', sort: 'recent', view: 'grid', tag: '' };
  W.library = () => {
    const d = R.store.data(), L = W.lib;
    if (W.openCollection && d.collections[W.openCollection]) return W.collection(d.collections[W.openCollection]);
    W.openCollection = null;
    let items = Object.values(d.library);
    const tags = U().uniq(items.flatMap((i) => i.tags || []));
    if (L.q) items = items.filter((i) => (i.snapshot.name + ' ' + (i.notes || '') + ' ' + (i.tags || []).join(' ') + ' ' + i.snapshot.altNames.map((a) => a.name).join(' ')).toLowerCase().includes(L.q.toLowerCase()));
    if (L.tag) items = items.filter((i) => (i.tags || []).includes(L.tag));
    items.sort(L.sort === 'name' ? (a, b) => a.snapshot.name.localeCompare(b.snapshot.name) : L.sort === 'earliest' ? (a, b) => (a.snapshot.earliestYear || 9999) - (b.snapshot.earliestYear || 9999) : (a, b) => (b.updatedAt || b.savedAt).localeCompare(a.updatedAt || a.savedAt));
    const cols = Object.values(d.collections);
    $('#view-library').innerHTML = '<div class="page"><h1>Library</h1><p class="muted">Saved places, private notes and collections. Stored only on this device' + (R.store.persistent ? '' : ' — <b>this browser is not allowing local storage, so saves last only until you close RELIC</b>') + '.</p>' +
      '<h2 style="margin-top:22px">Collections</h2><div class="toolbar"><button class="btn sm" id="newCol">' + D().ICON.plus + ' New collection</button></div>' +
      (cols.length ? '<div class="libgrid">' + cols.map((c) => '<button class="libcard" data-col="' + esc(c.id) + '"><span class="t"><span class="colsw" style="background:' + esc(c.color) + '"></span>' + esc(c.name) + '</span><span class="small muted">' + c.items.length + ' place' + (c.items.length === 1 ? '' : 's') + ' · private</span>' + (c.description ? '<span class="small">' + esc(c.description) + '</span>' : '') + '</button>').join('') + '</div>' : '<p class="muted small">No collections yet.</p>') +
      '<h2 style="margin-top:28px">Saved places (' + Object.keys(d.library).length + ')</h2>' +
      '<div class="toolbar"><input type="search" id="libQ" placeholder="Search names, notes, tags" value="' + esc(L.q) + '" aria-label="Search library"><select class="ctl" id="libSort" aria-label="Sort"><option value="recent">Recently updated</option><option value="name">Name</option><option value="earliest">Earliest date</option></select>' +
      (tags.length ? '<select class="ctl" id="libTag" aria-label="Tag"><option value="">All tags</option>' + tags.map((t) => '<option' + (t === L.tag ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' : '') +
      '<div class="seg" role="group" aria-label="View"><button data-lv="grid" aria-pressed="' + (L.view === 'grid') + '">Grid</button><button data-lv="list" aria-pressed="' + (L.view === 'list') + '">List</button><button data-lv="timeline" aria-pressed="' + (L.view === 'timeline') + '">Timeline</button><button data-lv="map" aria-pressed="' + (L.view === 'map') + '">Map</button></div>' +
      '<span style="flex:1"></span><button class="btn sm" id="libExport">' + D().ICON.export + ' Export library</button><label class="btn sm">Import<input type="file" id="libImport" accept="application/json,.json" hidden></label><label class="btn sm">Import collection file<input type="file" id="colImport" accept=".json,application/json" hidden></label></div>' +
      (items.length ? W.libItems(items, L.view) : '<div class="empty"><h3>Nothing saved yet</h3><p class="small">Open any location and press Save. Saved dossiers open even when you are offline.</p></div>') + '</div>';
    const v = $('#view-library');
    v.querySelector('#libSort').value = L.sort;
    v.querySelector('#libQ').addEventListener('input', U().debounce((e) => { L.q = e.target.value; W.library(); setTimeout(() => { const q = $('#libQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 0); }, 250));
    v.querySelector('#libSort').addEventListener('change', (e) => { L.sort = e.target.value; W.library(); });
    if (v.querySelector('#libTag')) v.querySelector('#libTag').addEventListener('change', (e) => { L.tag = e.target.value; W.library(); });
    v.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { L.view = b.dataset.lv; W.library(); }));
    v.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { W.openCollection = b.dataset.col; W.library(); }));
    v.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => A().openEntity(b.dataset.item, true)));
    v.querySelector('#newCol').addEventListener('click', () => R.dossier.newCollection(() => W.library()));
    v.querySelector('#colImport').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > R.share.MAX_BYTES) { D().toast('That file is larger than 15 MB.', 'err'); return; } f.text().then((t) => { try { const p = R.share.parse(t); if (!p.items.length) throw new Error('No usable places in the file.'); const r = R.store.importCollection(p, f.name); const sk = p.skipped.invalid + p.skipped.outsideUK + p.skipped.withheld; D().toast('Imported “' + r.collection.name + '”: ' + r.added + ' new place' + (r.added === 1 ? '' : 's') + (r.existing ? ', ' + r.existing + ' already saved (kept yours)' : '') + (sk ? ', ' + sk + ' skipped by safety or validation rules' : '') + '.', '', 8000); W.openCollection = r.collection.id; W.library(); } catch (err) { D().toast('Import failed: ' + err.message, 'err', 7000); } }); });
    if (L.view === 'map') W.libMap(items);
    v.querySelector('#libExport').addEventListener('click', () => { if (!D().download('RELIC library ' + U().todayISO() + '.json', R.store.exportAll(), 'application/json')) D().copy(R.store.exportAll()); });
    v.querySelector('#libImport').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then((t) => { try { R.store.importAll(t); D().toast('Library imported (your previous data was backed up first).'); W.library(); } catch (err) { D().toast('Import failed: ' + err.message, 'err'); } });
    });
  };
  /* Library map: saved places on their own small map (generalised places shown as approximate). */
  W.libMap = (items) => {
    const host = $('#libmap'); if (!host) return;
    if (typeof maplibregl === 'undefined') { host.innerHTML = '<div class="empty"><p>The map library is not available offline. Use Grid, List or Timeline.</p></div>'; return; }
    if (W._libMap) { try { W._libMap.remove(); } catch (e) { /* old map */ } }
    const style = R.mapview.styleFor(R.store.setting('mapStyle')) || R.mapstyles.build('relic-dark');
    const map = W._libMap = new maplibregl.Map({ container: host, style, center: [-2.6, 54.3], zoom: 5, attributionControl: { compact: true } });
    const fc = { type: 'FeatureCollection', features: items.map((i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [i.snapshot.lon, i.snapshot.lat] }, properties: { id: i.id, name: i.snapshot.name, status: i.snapshot.status.label, approx: i.snapshot.precision === 'generalised' } })) };
    map.on('load', () => {
      map.addSource('lib', { type: 'geojson', data: fc });
      map.addLayer({ id: 'lib-pt', type: 'circle', source: 'lib', paint: { 'circle-radius': 7, 'circle-color': ['case', ['get', 'approx'], '#B98B82', '#C4AD78'], 'circle-stroke-color': '#101411', 'circle-stroke-width': 1.5 } });
      map.addLayer({ id: 'lib-lb', type: 'symbol', source: 'lib', minzoom: 12, layout: { 'text-field': ['get', 'name'], 'text-font': R.mapstyles.FONT, 'text-size': 11.5, 'text-offset': [0, 1.2], 'text-anchor': 'top' }, paint: { 'text-color': '#E8E2D4', 'text-halo-color': '#101411', 'text-halo-width': 1.4 } });
      if (items.length) { const b = items.reduce((a, i) => [Math.min(a[0], i.snapshot.lon), Math.min(a[1], i.snapshot.lat), Math.max(a[2], i.snapshot.lon), Math.max(a[3], i.snapshot.lat)], [180, 90, -180, -90]); map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 60, maxZoom: 14, duration: 0 }); }
      map.on('click', 'lib-pt', (e) => A().openEntity(e.features[0].properties.id, true));
      map.on('mouseenter', 'lib-pt', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'lib-pt', () => { map.getCanvas().style.cursor = ''; });
    });
  };
  W.libItems = (items, view) => {
    if (view === 'map') return '<div id="libmap" class="libmap" role="region" aria-label="Map of saved places. The same places are listed in the List view."></div><p class="small muted">Bronze: exact location. Clay: generalised location (approximate area only).</p>';
    const card = (i) => { const s = i.snapshot; return '<button class="libcard" data-item="' + esc(i.id) + '"><span style="display:flex;gap:8px;align-items:center">' + D().markerSvg(s.marker, s.categories[0]) + '<span class="t">' + esc(s.name) + '</span></span><span class="small muted">' + esc(s.status.label) + ' · ' + esc(s.area || '') + '</span>' + ((i.tags || []).length ? '<span class="small">' + i.tags.map((t) => '<span class="pill">' + esc(t) + '</span>').join(' ') + '</span>' : '') + (i.notes ? '<span class="small muted">' + esc(i.notes.slice(0, 90)) + (i.notes.length > 90 ? '…' : '') + '</span>' : '') + '<span class="small muted">Saved ' + D().ago(i.savedAt) + '</span></button>'; };
    if (view === 'grid') return '<div class="libgrid">' + items.map(card).join('') + '</div>';
    if (view === 'list') return '<div class="scroll"><table class="tbl"><thead><tr><th>Name</th><th>Status</th><th>Evidence</th><th>Area</th><th>Tags</th><th>Saved</th></tr></thead><tbody>' + items.map((i) => '<tr><td><a href="#" data-item="' + esc(i.id) + '">' + esc(i.snapshot.name) + '</a></td><td>' + esc(i.snapshot.status.label) + '</td><td>' + esc(i.snapshot.status.confidence) + '</td><td>' + esc(i.snapshot.area || '') + '</td><td>' + esc((i.tags || []).join(', ')) + '</td><td class="num">' + esc((i.savedAt || '').slice(0, 10)) + '</td></tr>').join('') + '</tbody></table></div>';
    const byYear = items.slice().sort((a, b) => (a.snapshot.earliestYear || 9999) - (b.snapshot.earliestYear || 9999));
    return '<ol class="timeline" style="margin-top:10px">' + byYear.map((i) => '<li class="' + (i.snapshot.earliestYear ? '' : 'undated') + '"><div class="when">' + (i.snapshot.earliestYear || 'Undated') + '</div><div><a href="#" data-item="' + esc(i.id) + '">' + esc(i.snapshot.name) + '</a> <span class="small muted">' + esc(i.snapshot.status.label) + '</span></div></li>').join('') + '</ol><p class="small muted">Ordered by the earliest dated event in each saved dossier.</p>';
  };
  W.collection = (c) => {
    const d = R.store.data();
    const items = c.items.map((id) => d.library[id]).filter(Boolean);
    $('#view-library').innerHTML = '<div class="page"><button class="btn sm ghost" id="colBack">' + D().ICON.back + ' Library</button>' +
      '<div style="display:flex;gap:12px;align-items:center;margin-top:10px"><span class="colsw" style="width:18px;height:18px;background:' + esc(c.color) + '"></span><h1 style="flex:1">' + esc(c.name) + '</h1><button class="btn sm" id="colEdit">' + D().ICON.edit + ' Edit</button><button class="btn sm" id="colReport">' + D().ICON.export + ' Collection report</button><button class="btn sm" id="colShare">' + D().ICON.copy + ' Share as file</button><button class="btn sm danger" id="colDel">' + D().ICON.trash + ' Delete</button></div>' +
      (c.description ? '<p>' + esc(c.description) + '</p>' : '') + '<p class="small muted">Private collection · ' + items.length + ' place' + (items.length === 1 ? '' : 's') + ' · created ' + D().ago(c.createdAt) + '</p>' +
      '<label class="field"><span>Collection notes</span><textarea id="colNotes">' + esc(c.notes || '') + '</textarea></label>' +
      (items.length ? '<div class="scroll"><table class="tbl"><thead><tr><th>Name</th><th>Status</th><th>Access</th><th>My notes</th><th></th></tr></thead><tbody>' + items.map((i) => '<tr><td><a href="#" data-item="' + esc(i.id) + '">' + esc(i.snapshot.name) + '</a><br><span class="small muted">' + esc(i.snapshot.area || '') + '</span></td><td>' + esc(i.snapshot.status.label) + '<br><span class="small muted">' + esc(i.snapshot.status.confidence) + '</span></td><td>' + esc(i.snapshot.access.label) + '</td><td class="small">' + esc((i.notes || '').slice(0, 120)) + '</td><td><button class="btn sm ghost" data-rm="' + esc(i.id) + '">Remove</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty"><p>Add places from any dossier with “Add to collection”.</p></div>') + '</div>';
    const v = $('#view-library');
    v.querySelector('#colBack').addEventListener('click', () => { W.openCollection = null; W.library(); });
    v.querySelector('#colNotes').addEventListener('input', U().debounce((e) => R.store.updateCollection(c.id, { notes: e.target.value }), 500));
    v.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); A().openEntity(b.dataset.item, true); }));
    v.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { R.store.removeFromCollection(c.id, b.dataset.rm); W.collection(R.store.data().collections[c.id]); }));
    v.querySelector('#colDel').addEventListener('click', () => { const dd = D().dialog('Delete collection?', '<p>Delete “' + esc(c.name) + '”? Saved places stay in your library.</p>', '<button class="btn" data-no>Cancel</button><button class="btn danger" data-yes>Delete collection</button>'); dd.el.querySelector('[data-no]').addEventListener('click', () => dd.close()); dd.el.querySelector('[data-yes]').addEventListener('click', () => { R.store.deleteCollection(c.id); dd.close(); W.openCollection = null; W.library(); }); });
    v.querySelector('#colEdit').addEventListener('click', () => {
      const dd = D().dialog('Edit collection', '<label class="field"><span>Name</span><input type="text" id="en" value="' + esc(c.name) + '"></label><label class="field"><span>Description</span><textarea id="ed">' + esc(c.description) + '</textarea></label><label class="field"><span>Colour</span><input type="color" id="ec" value="' + esc(c.color) + '" style="width:64px;height:36px;border:0;background:none"></label>', '<button class="btn primary" data-ok>Save</button>');
      dd.el.querySelector('[data-ok]').addEventListener('click', () => { R.store.updateCollection(c.id, { name: dd.el.querySelector('#en').value.trim() || c.name, description: dd.el.querySelector('#ed').value.trim(), color: dd.el.querySelector('#ec').value }); dd.close(); W.collection(R.store.data().collections[c.id]); });
    });
    v.querySelector('#colShare').addEventListener('click', () => {
      const dd = D().dialog('Share “' + c.name + '” as a file', '<p class="small">Creates a RELIC collection file you can send to someone; they import it in their Library. It contains the saved dossiers (sources, assessments and dates as retrieved). Nothing is uploaded by RELIC.</p><div class="checks"><label><input type="checkbox" id="shNotes"> Include my private notes and tags</label></div><p class="small muted">Generalised locations stay generalised and their links stay withheld.</p>', '<button class="btn" data-no>Cancel</button><button class="btn primary" data-yes>' + D().ICON.export + ' Save file</button>');
      dd.el.querySelector('[data-no]').addEventListener('click', () => dd.close());
      dd.el.querySelector('[data-yes]').addEventListener('click', () => { const txt = R.share.build(c, items, { includeNotes: dd.el.querySelector('#shNotes').checked }); D().download(D().safeFile('RELIC collection ' + c.name) + '.relic.json', txt, 'application/json'); dd.close(); });
    });
    v.querySelector('#colReport').addEventListener('click', () => {
      const md = R.report.collectionMarkdown(c, items); const name = D().safeFile('RELIC collection ' + c.name);
      const dd = D().dialog('Collection report', '<textarea class="notes" readonly style="min-height:240px;font-family:var(--mono);font-size:12px">' + esc(md) + '</textarea>', '<button class="btn" data-copy>' + D().ICON.copy + ' Copy</button><button class="btn" data-md>Markdown</button><button class="btn" data-html>HTML</button><button class="btn primary" data-pdf>' + D().ICON.print + ' Print / PDF</button>');
      dd.el.querySelector('[data-copy]').addEventListener('click', () => D().copy(md));
      dd.el.querySelector('[data-md]').addEventListener('click', () => D().download(name + '.md', md, 'text/markdown;charset=utf-8'));
      dd.el.querySelector('[data-html]').addEventListener('click', () => D().download(name + '.html', R.report.toHtml(md, c.name), 'text/html;charset=utf-8'));
      dd.el.querySelector('[data-pdf]').addEventListener('click', () => D().openPrint(R.report.toHtml(md, c.name)));
    });
  };

  /* ---------- Sources ---------- */
  W.sources = () => {
    const S = A().state, job = S.job;
    const conns = R.connectors.list();
    const nations = ['England', 'Scotland', 'Wales', 'Northern Ireland'];
    let h = '<div class="page"><h1>Sources and coverage</h1><p class="muted">What RELIC searched, what answered, and what each source is licensed for. No list of sources is complete: a source that returns nothing does not mean nothing exists.</p>';
    if (job && job.sources) {
      h += '<h2 style="margin-top:20px">Last search: ' + esc(job.area.label) + '</h2><p class="small muted">' + esc(job.area.description) + ' · ' + Math.round(job.area.areaKm2).toLocaleString() + ' km² · ' + esc(job.area.nations.join(', ')) + ' · ' + esc(job.params.mode === 'deep' ? 'Deep research' : 'Quick discovery') + (S.cached ? ' · cached ' + D().ago(S.cached) : ' · ' + D().ago(job.finishedAt)) + '</p>' +
        '<div class="scroll"><table class="tbl"><thead><tr><th>Source</th><th>Family</th><th>Outcome</th><th class="num">Records</th><th class="num">Time</th><th>Detail</th></tr></thead><tbody>' +
        Object.values(job.sources).map((s) => '<tr><td>' + esc(s.name) + '</td><td class="small">' + esc(s.family || '') + '</td><td><span class="dot ' + esc(s.state) + '" style="display:inline-block;vertical-align:middle;margin:0 6px 0 0"></span>' + esc(s.stateLabel || s.state) + (s.capped ? ' <span class="pill limited">capped</span>' : '') + '</td><td class="num">' + (s.count == null ? '—' : s.count) + '</td><td class="num">' + U().fmtMs(s.ms) + '</td><td class="small">' + esc(s.error || s.note || '') + '</td></tr>').join('') + '</tbody></table></div>' +
        '<p class="small muted">Outcomes are distinguished: <b>returned zero results</b> (the source answered and had nothing), <b>failed</b> (error or blocked), <b>not applicable</b> (outside its nation), <b>not searched</b> (mode), <b>skipped</b> (area over a polite limit), <b>disabled</b> (your settings).</p>';
      const w = Object.entries(job.withheld || {}), g = Object.entries(job.generalised || {});
      if (w.length || g.length) h += '<div class="callout restrict"><strong>Privacy and safety rules applied.</strong> ' + (w.length ? 'Withheld: ' + w.map(([k, n]) => esc(k) + ' (' + n + ')').join(', ') + '. ' : '') + (g.length ? 'Generalised to ~1 km: ' + g.map(([k, n]) => esc(k) + ' (' + n + ')').join(', ') + '.' : '') + '</div>';
    } else h += '<div class="callout">Run a search to see per-source outcomes for an area.</div>';
    h += '<h2 style="margin-top:26px">Coverage by nation</h2><div class="scroll"><table class="tbl"><thead><tr><th>Source</th>' + nations.map((n) => '<th>' + n + '</th>').join('') + '<th>Mode</th></tr></thead><tbody>' + conns.map((c) => '<tr><td>' + esc(c.name) + '</td>' + nations.map((n) => '<td>' + (c.coverage.includes(n) ? '✓' : '<span class="muted">—</span>') + '</td>').join('') + '<td class="small">' + (c.modes ? 'Deep only' : 'Quick and deep') + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="small muted">Not yet integrated (linked below instead): Scottish Buildings at Risk Register and Vacant and Derelict Land Survey, Coflein/Welsh HERs, NI Sites and Monuments Record, council planning portals, Companies House, The Gazette, Google Places (optional, needs your own key; not built), Geograph (needs an API key).</p>';
    h += '<h2 style="margin-top:26px">Source register</h2><div class="regs">' + conns.map((c) => '<div class="card"><h3>' + esc(c.name) + '</h3><dl><dt>Official URL</dt><dd><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.url) + '</a></dd><dt>Data</dt><dd>' + esc(c.data) + '</dd><dt>API</dt><dd>' + esc(c.api) + '</dd><dt>Authentication</dt><dd>' + esc(c.auth) + '</dd><dt>Licence</dt><dd>' + esc(c.licence) + '</dd><dt>Attribution</dt><dd>' + esc(c.attribution) + '</dd><dt>Limits</dt><dd>' + esc(c.rateLimit) + '</dd><dt>Caching</dt><dd>' + esc(c.caching) + '</dd><dt>Refresh</dt><dd>' + esc(c.refresh) + '</dd><dt>Format</dt><dd>' + esc(c.format) + '</dd></dl></div>').join('') +
      '<div class="card"><h3>Place search</h3><dl><dt>Sources</dt><dd>postcodes.io (ONS Postcode Directory, OS Open Names; OGL) and Nominatim (OpenStreetMap, ODbL)</dd><dt>Limits</dt><dd>Nominatim at most one request per second, only on submit, never as-you-type</dd><dt>Base map</dt><dd>OpenFreeMap vector tiles · © OpenMapTiles · © OpenStreetMap contributors</dd><dt>Photos</dt><dd>Wikimedia Commons (licence shown per photo)</dd><dt>Summaries</dt><dd>Wikipedia REST API (CC BY-SA 4.0)</dd></dl></div></div>';
    h += '<h2 style="margin-top:26px">Research further (manual)</h2><p class="small muted">These archives either have no open API RELIC uses or their terms do not permit automated access. RELIC links to them instead of scraping.</p>' + linkList(RESEARCH_LINKS);
    h += '<h2 style="margin-top:26px">Access rules differ across the UK</h2>' + Object.entries(R.safety.JURISDICTION).map(([n, j]) => '<div class="callout"><strong>' + esc(n) + '.</strong> ' + esc(j.text) + '<br>' + j.links.map(([l, u]) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(l) + '</a>').join(' · ') + '</div>').join('') + '<p class="small muted">General information, not legal advice. Always follow the owner\'s and operator\'s published terms.</p>';
    const log = R.http.log.slice(-25).reverse();
    h += '<h2 style="margin-top:26px">Network diagnostics (this session)</h2>' + (log.length ? '<div class="scroll"><table class="tbl"><thead><tr><th>Host</th><th>Result</th><th class="num">Time</th><th>When</th></tr></thead><tbody>' + log.map((l) => '<tr><td class="mono">' + esc(l.host) + '</td><td>' + (l.ok ? 'OK' : esc(l.error || 'failed')) + '</td><td class="num">' + U().fmtMs(l.ms) + '</td><td class="small">' + esc((l.at || '').slice(11, 19)) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="small muted">No requests yet in this session.</p>') + '</div>';
    $('#view-sources').innerHTML = h;
  };

  /* ---------- Settings ---------- */
  W.settings = () => {
    const st = R.store.data().settings;
    const disabled = new Set(st.disabledSources || []);
    const kb = Math.round(R.store.usageBytes() / 1024);
    const sel = (id, opts, val) => '<select class="ctl" id="' + id + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    $('#view-settings').innerHTML = '<div class="page" style="max-width:860px"><h1>Settings</h1>' +
      '<div class="toolbar"><input type="search" id="setQ" placeholder="Search settings" aria-label="Search settings"></div>' +
      '<section class="card" data-s="general units radius depth"><h3>General</h3><div class="field"><span>Units</span>' + sel('sUnits', [['mi', 'Miles'], ['km', 'Kilometres']], st.units) + '</div><div class="field"><span>Default search radius</span>' + sel('sRadius', [1, 3, 5, 10, 25, 50].map((r) => [r, r + ' ' + st.units]), st.defaultRadius) + '</div><div class="field"><span>Default research depth</span>' + sel('sDepth', [['quick', 'Quick discovery'], ['deep', 'Deep research (adds brownfield land registers)']], st.defaultMode) + '</div><div class="field"><span>Date format</span>' + sel('sDateFmt', [['long', '4 Dec 2026'], ['iso', '2026-12-04']], st.dateFormat || 'long') + '</div><div class="field"><span>On startup, open</span>' + sel('sStart', [['last', 'Where I left off'], ['home', 'Home'], ['discover', 'Discover'], ['library', 'Library'], ['explorer', 'Explorer']], st.startView || 'last') + '</div><div class="field"><span>Language</span><span class="small">English (United Kingdom). Place names keep their Welsh, Gaelic and Irish forms from the sources; the interface is not yet translated.</span></div></section>' +
      '<section class="card" data-s="appearance theme density font motion" style="margin-top:14px"><h3>Appearance</h3><div class="field"><span>Theme</span>' + sel('sTheme', [['dark', 'Relic (dark)'], ['light', 'Parchment (light)'], ['contrast', 'High contrast']], st.theme || 'dark') + '</div><div class="field"><span>Interface density</span>' + sel('sDensity', [['comfortable', 'Comfortable'], ['compact', 'Compact']], st.density) + '</div><div class="field"><span>Text size</span>' + sel('sFont', [['normal', 'Standard'], ['large', 'Large']], st.fontSize || 'normal') + '</div><div class="field"><span>Accent colour</span>' + sel('sAccent', [['sage', 'Sage'], ['bronze', 'Bronze'], ['slate', 'Slate'], ['clay', 'Clay']], st.accent || 'sage') + '</div><div class="checks"><label><input type="checkbox" id="sMotion"' + (st.reducedMotion ? ' checked' : '') + '> Reduce motion (your system preference is also respected)</label></div></section>' +
      '<section class="card" data-s="maps style maptiler nls historic key" style="margin-top:14px"><h3>Maps</h3><div class="field"><span>Default map style</span>' + sel('sStyle', R.mapstyles.STYLES.map((s) => [s.id, s.label]), st.mapStyle) + '</div><div class="field"><span>Marker size</span>' + sel('sMarker', [['small', 'Small'], ['normal', 'Standard'], ['large', 'Large']], st.markerSize || 'normal') + '</div><div class="checks"><label><input type="checkbox" id="sCluster"' + (st.clustering !== false ? ' checked' : '') + '> Group nearby markers into clusters</label></div><label class="field"><span>MapTiler API key (NLS historic maps in Time Machine, Satellite and Topographic styles)</span><input type="password" id="sKey" value="' + esc(R.store.secret('maptiler')) + '" autocomplete="off" placeholder="Paste your key"><span class="hint">Free for non-commercial use up to 100,000 tiles a month at maptiler.com. ' + (R.desktop && R.desktop.active ? 'Stored in Windows Credential Manager.' : 'In the browser build the key is kept in this device\'s local storage; the desktop app stores it in Windows Credential Manager.') + '</span></label></section>' +
      '<section class="card" data-s="research sources enable disable" style="margin-top:14px"><h3>Research sources</h3><p class="small muted">Turn off sources you do not want queried. Turned-off sources show as “Disabled” in coverage.</p><div class="checks">' + R.connectors.list().map((c) => '<label><input type="checkbox" data-src="' + c.id + '"' + (disabled.has(c.id) ? '' : ' checked') + '> ' + esc(c.name) + ' <span class="small muted">(' + esc(c.coverage.length === 4 ? 'UK' : c.coverage.join(', ')) + ')</span></label>').join('') + '</div></section>' +
      '<section class="card" data-s="research history clear searches recent" style="margin-top:14px"><h3>Research history</h3><p class="small">' + R.store.data().searches.length + ' recent searches and ' + R.store.data().recent.length + ' recently viewed places are kept on this device for Home and the command palette.</p><button class="btn sm" id="sHist">Clear research history</button></section>' +
      '<section class="card" data-s="storage backup export import clear data location photos reports" style="margin-top:14px"><h3>Storage and backup</h3><p class="small">RELIC data on this device: about ' + kb + ' KB' + (R.store.persistent ? '' : ' (<b>local storage unavailable: data is lost when RELIC closes</b>)') + '. <span id="sQuota"></span></p>' +
      '<dl class="facts"><dt>Research data</dt><dd>' + (R.desktop && R.desktop.active && R.desktop.info ? esc(R.desktop.info.database || 'SQLite database in the app data folder') + '<small>SQLite ' + esc(R.desktop.info.sqlite || '') + '</small>' : 'This browser\'s local storage for this page') + '</dd><dt>Journal photos</dt><dd>' + (R.desktop && R.desktop.active ? 'App data folder (WebView storage), private to RELIC' : 'This browser\'s IndexedDB for this page') + '</dd><dt>Reports and exports</dt><dd>' + (R.desktop && R.desktop.active ? 'Downloads\\RELIC' : 'Your browser\'s downloads folder') + '</dd></dl><div class="toolbar"><button class="btn sm" id="sExport">' + D().ICON.export + ' Export all data</button><label class="btn sm">Import data<input type="file" id="sImport" accept=".json,application/json" hidden></label><button class="btn sm danger" id="sClear">' + D().ICON.trash + ' Clear all data</button></div><p class="small muted">A backup copy is kept automatically before any import, upgrade or clear.' + (R.desktop && R.desktop.active ? ' <button class="btn sm" id="sDbBackup">Back up database now</button>' : '') + '</p></section>' +
      '<section class="card" data-s="privacy analytics account local-only offline network" style="margin-top:14px"><h3>Privacy and network</h3><p class="small">No account, no analytics, no tracking. Saved places, notes, journal, permissions and collections never leave this device unless you export them. Searches go directly from your computer to each public source listed under Sources; those providers see your IP address as with any website.</p><div class="checks"><label><input type="checkbox" id="sLocal"' + (st.localOnly ? ' checked' : '') + '> Local-only mode: do not contact any online source (library, journal and cached results still work)</label></div></section>' +
      '<section class="card" data-s="area watch follow notifications updates events reminders" style="margin-top:14px"><h3>Notifications</h3><p class="small muted">Notifications appear inside RELIC (toasts, the Home badge and the Updates and Coming up cards). Nothing is sent outside the app.</p><div class="checks"><label><input type="checkbox" id="sWatch"' + (st.watchAuto !== false ? ' checked' : '') + '> Re-check followed areas automatically while RELIC is open</label></div><p class="small muted">Checks run one at a time, at each area\'s chosen frequency, and stop when you start your own search. Nothing runs while RELIC is closed.</p></section>' +
      '<section class="card" data-s="sound audio volume" style="margin-top:14px"><h3>Sound</h3><div class="checks"><label><input type="checkbox" id="sSound"' + (st.sound ? ' checked' : '') + '> Play short sounds when research finishes, a place is saved, or Area Watch finds changes</label></div><div class="field"><label for="sVol">Volume</label><input type="range" id="sVol" min="0" max="100" value="' + (st.soundVolume == null ? 40 : st.soundVolume) + '"></div><button class="btn sm" id="sTest">Test sound</button></section>' +
      '<section class="card" data-s="assistant ai local model ollama language" style="margin-top:14px"><h3>Research assistant</h3><p class="small">Ask RELIC answers from retrieved records only, with numbered citations. It needs no AI service. No cloud AI is used.</p><div class="checks"><label><input type="checkbox" id="sLLM"' + (st.localModel ? ' checked' : '') + '> Optionally rephrase answers with a language model running on this computer (Ollama at 127.0.0.1:11434)</label></div><div class="field"><label for="sLLMName">Local model name</label><input type="text" id="sLLMName" value="' + esc(st.localModelName || '') + '" placeholder="e.g. llama3.2"><span class="hint">Install and run Ollama yourself. RELIC sends it only the cited notes for your question. Its wording is shown as unverified next to the sourced answer.</span></div><button class="btn sm" id="sLLMTest">Test connection</button> <span class="small muted" id="sLLMRes"></span></section>' +
      '<section class="card" data-s="advanced budget limits requests rate api" style="margin-top:14px"><h3>Advanced: daily request limits</h3><p class="small muted">Optional caps per provider for this device, per day (blank = no cap). RELIC already spaces requests to respect each provider; caps are for your own control. A capped source shows as “Skipped: request budget reached”.</p><div class="field"><span>Sources queried at the same time</span>' + sel('sPar', [['', 'All applicable (fastest)'], [4, '4'], [2, '2'], [1, '1 (gentlest)']], st.maxParallel || '') + '</div><table class="budgets"><thead><tr><th>Provider</th><th>Used today</th><th>Daily cap</th></tr></thead><tbody>' + W.BUDGET_HOSTS.map((h) => '<tr><td>' + esc(h) + '</td><td>' + (((R.store.data().usage || {})[R.http.dayKey() + ' ' + h]) || 0) + '</td><td><input type="number" min="0" step="1" data-budget="' + esc(h) + '" value="' + esc((st.budgets || {})[h] || '') + '" aria-label="Daily cap for ' + esc(h) + '"></td></tr>').join('') + '</tbody></table><div class="toolbar"><button class="btn sm" id="sDiag">' + D().ICON.copy + ' Copy diagnostics</button><span class="small muted">Version, storage, last research timings and source states. No personal notes. Paste it into a bug report if you choose.</span></div></section>' +
      '<section class="card" data-s="about shortcuts keyboard version" style="margin-top:14px"><h3>About and shortcuts</h3><p class="small">RELIC ' + esc(R.VERSION || '') + ' · research build. <kbd>Ctrl</kbd>+<kbd>K</kbd> command palette · <kbd>/</kbd> search · <kbd>Ctrl</kbd>+<kbd>B</kbd> sidebar · <kbd>Esc</kbd> close dossier or tool · <kbd>Shift</kbd>+click a category to show only that category.</p></section></div>';
    const v = $('#view-settings');
    v.querySelectorAll('.field > span:first-child + select').forEach((s) => { const sp = s.previousElementSibling; sp.id = s.id + 'Lbl'; s.setAttribute('aria-labelledby', sp.id); });
    const bind = (id, key, after) => v.querySelector('#' + id).addEventListener('change', (e) => { R.store.setting(key, e.target.type === 'checkbox' ? e.target.checked : e.target.value); if (after) after(e.target.value); });
    bind('sUnits', 'units', (u) => { A().state.units = 'x'; A().setUnits(u); W.settings(); });
    bind('sRadius', 'defaultRadius', (r) => { A().state.radius = +r; R.store.setting('defaultRadius', +r); A().renderTopbar(); });
    bind('sDepth', 'defaultMode', (m) => { A().state.mode = m; A().renderTopbar(); });
    bind('sTheme', 'theme', () => A().applyAppearance());
    bind('sDensity', 'density', () => { A().applyAppearance(); });
    bind('sFont', 'fontSize', () => { A().applyAppearance(); });
    bind('sMotion', 'reducedMotion', () => A().applyAppearance());
    bind('sStyle', 'mapStyle', (s) => { if (R.mapview.setStyle(s) === false) { R.store.setting('mapStyle', 'relic-dark'); W.settings(); } });
    bind('sDateFmt', 'dateFormat', (f) => { U().dateStyle = f; });
    bind('sStart', 'startView');
    bind('sAccent', 'accent', () => A().applyAppearance());
    bind('sMarker', 'markerSize', () => R.mapview.reload());
    bind('sCluster', 'clustering', () => R.mapview.reload());
    bind('sPar', 'maxParallel');
    v.querySelector('#sHist').addEventListener('click', () => { const d = R.store.data(); d.searches = []; d.recent = []; R.store.save(); D().toast('Research history cleared'); W.settings(); });
    const dbb = v.querySelector('#sDbBackup'); if (dbb) dbb.addEventListener('click', () => R.desktop.invoke('store_backup').then((p) => D().toast('Backup written: ' + p, '', 7000)).catch((e) => D().toast('Backup failed: ' + e, 'err')));
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((q) => { const el = v.querySelector('#sQuota'); if (el && q.quota) el.textContent = 'This app may use up to about ' + Math.round(q.quota / 1048576).toLocaleString() + ' MB here; about ' + Math.round((q.usage || 0) / 1048576).toLocaleString() + ' MB is used, including journal photos.'; }).catch(() => {});
    v.querySelector('#sDiag').addEventListener('click', () => {
      const S = A().state, j = S.job;
      const diag = { app: 'RELIC', version: R.VERSION, desktop: !!(R.desktop && R.desktop.active), desktopInfo: (R.desktop && R.desktop.info) || null, userAgent: navigator.userAgent, online: navigator.onLine, settings: Object.assign({}, R.store.data().settings, { maptilerKey: undefined }), storageBytes: R.store.usageBytes(),
        lastResearch: j ? { area: j.area.description, mode: j.params.mode, startedAt: j.startedAt, finishedAt: j.finishedAt, counts: j.counts, stages: Object.values(j.stages).map((s) => s.id + ':' + s.state + (s.ms != null ? ':' + s.ms + 'ms' : '')), sources: Object.values(j.sources).map((s) => s.id + ':' + s.state + (s.ms != null ? ':' + s.ms + 'ms' : '') + (s.error ? ':' + s.error : '')) } : null,
        records: { library: Object.keys(R.store.data().library).length, journal: R.store.list('journal').length, watches: R.store.list('watches').length } };
      D().copy(JSON.stringify(diag, null, 2));
    });
    bind('sLocal', 'localOnly', () => { A().netState(); D().toast(R.store.setting('localOnly') ? 'Local-only mode on: RELIC will not contact online sources.' : 'Local-only mode off.'); });
    bind('sWatch', 'watchAuto');
    bind('sLLM', 'localModel');
    bind('sLLMName', 'localModelName');
    v.querySelector('#sLLMTest').addEventListener('click', async () => { const out = v.querySelector('#sLLMRes'); out.textContent = 'Checking…'; try { const ms = await R.assistantUI.testLocalModel(); out.textContent = ms.length ? 'Connected. Models: ' + ms.join(', ') : 'Connected, but no models are installed.'; } catch (e) { out.textContent = 'Not reachable: ' + e.message + '. Is Ollama running?'; } });
    bind('sSound', 'sound', () => { if (R.store.setting('sound')) R.sound.play('save'); });
    v.querySelector('#sVol').addEventListener('change', (e) => { R.store.setting('soundVolume', +e.target.value); R.sound.play('save', true); });
    v.querySelector('#sTest').addEventListener('click', () => { if (!R.sound.play('done', true)) D().toast('Sound is not available here.', 'warn'); });
    v.querySelectorAll('[data-budget]').forEach((i) => i.addEventListener('change', () => { const b = Object.assign({}, R.store.setting('budgets') || {}); const n = parseInt(i.value, 10); if (n > 0) b[i.dataset.budget] = n; else delete b[i.dataset.budget]; R.store.setting('budgets', b); }));
    v.querySelector('#sKey').addEventListener('change', (e) => { Promise.resolve(R.store.secret('maptiler', e.target.value.trim())).then(() => D().toast(e.target.value.trim() ? 'Key saved' : 'Key removed')).catch((err) => D().toast('Could not save key: ' + err, 'err')); });
    v.querySelectorAll('[data-src]').forEach((c) => c.addEventListener('change', () => { const s = new Set(R.store.setting('disabledSources') || []); if (c.checked) s.delete(c.dataset.src); else s.add(c.dataset.src); R.store.setting('disabledSources', Array.from(s)); }));
    v.querySelector('#sExport').addEventListener('click', () => { if (!D().download('RELIC data ' + U().todayISO() + '.json', R.store.exportAll(), 'application/json')) D().copy(R.store.exportAll()); });
    v.querySelector('#sImport').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => { try { R.store.importAll(t); D().toast('Data imported; previous data backed up.'); W.settings(); } catch (err) { D().toast('Import failed: ' + err.message, 'err'); } }); });
    v.querySelector('#sClear').addEventListener('click', () => { const dd = D().dialog('Clear all RELIC data?', '<p>This removes saved places, notes, collections, search history and cached results from this device. A backup copy is kept in local storage.</p>', '<button class="btn" data-no>Cancel</button><button class="btn danger" data-yes>Clear everything</button>'); dd.el.querySelector('[data-no]').addEventListener('click', () => dd.close()); dd.el.querySelector('[data-yes]').addEventListener('click', () => { R.store.clearAll(); dd.close(); D().toast('All data cleared'); W.settings(); }); });
    v.querySelector('#setQ').addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); v.querySelectorAll('section[data-s]').forEach((s) => { s.hidden = q && !(s.dataset.s + ' ' + s.textContent).toLowerCase().includes(q); }); });
  };

  W.BUDGET_HOSTS = ['api.postcodes.io', 'nominatim.openstreetmap.org', 'overpass-api.de', 'query.wikidata.org', 'www.wikidata.org', 'services-eu1.arcgis.com', 'services2.arcgis.com', 'inspire.hes.scot', 'datamap.gov.wales', 'www.planning.data.gov.uk', 'api.gdeltproject.org', 'commons.wikimedia.org', 'en.wikipedia.org', 'api.open-meteo.com', 'router.project-osrm.org'];
  W.discover = () => {};
  R.views = W;
})(globalThis.RELIC = globalThis.RELIC || {});
