/* RELIC location dossier: overview, history, evidence, visiting, personal notes.
   Missing facts are shown as unknown, never filled in. */
(function (R) {
  'use strict';
  const X = {};
  const D = () => R.dom, U = () => R.util, esc = (s) => R.util.esc(s);
  const enrichCache = new Map();
  let state = { tab: 'overview', evFilter: 'all' };

  const catLabels = (e) => e.categories.map((c) => R.taxonomy.byId[c] ? R.taxonomy.byId[c].label : c).join(', ');
  const kindLabel = { structure: 'Physical structure', 'land-parcel': 'Land record (not a building)', linear: 'Linear feature (route)' };
  const sourceBadge = (t) => ({ 'official-register': 'Official register', 'structured-knowledge': 'Structured open data', 'open-data-community': 'Community open data', planning: 'Planning register', news: 'News report', encyclopedic: 'Encyclopedia' })[t] || t;

  X.render = (host, e, ctx) => {
    X.ctx = ctx; X.e = e; X.host = host;
    const saved = R.store.isSaved(e.id);
    const aka = e.altNames.length ? 'Also recorded as ' + e.altNames.slice(0, 4).map((a) => esc(a.name)).join(' · ') + (e.altNames.length > 4 ? ' · +' + (e.altNames.length - 4) : '') : '';
    host.innerHTML = '<div class="dossier">' +
      '<div class="dhead"><div class="top"><button class="icon-btn" data-act="back" aria-label="Back to results">' + D().ICON.back + '</button><h2 id="dname">' + esc(e.name) + '</h2>' + D().markerSvg(e.marker, e.categories[0], 'mk big') + '</div>' +
      (aka ? '<div class="aka">' + aka + '</div>' : '') +
      '<div class="acts"><button class="btn sm ' + (saved ? '' : 'primary') + '" data-act="save">' + (saved ? D().ICON.saved + ' Saved' : D().ICON.save + ' Save') + '</button>' +
      '<button class="btn sm" data-act="collect">' + D().ICON.folder + ' Add to collection</button>' +
      '<button class="btn sm" data-act="investigate"' + (e.sensitivity && e.sensitivity.level !== 'ok' ? ' disabled' : '') + '>' + D().ICON.investigate + ' Investigate</button>' +
      '<button class="btn sm" data-act="ask">' + D().ICON.ask + ' Ask</button>' +
      '<button class="btn sm" data-act="export">' + D().ICON.export + ' Report</button></div></div>' +
      '<div class="tabs" role="tablist">' + [['overview', 'Overview'], ['history', 'History'], ['evidence', 'Evidence (' + (e.records.length + (e.articles || []).length) + ')'], ['visiting', 'Visiting'], ['notes', 'My notes']].map(([k, l]) => '<button class="tab" role="tab" data-tab="' + k + '" aria-selected="' + (state.tab === k) + '">' + l + '</button>').join('') + '</div>' +
      '<div class="dbody" id="dbody" role="tabpanel" tabindex="0" aria-labelledby="dname"></div></div>';
    host.querySelector('.mk').style.cssText = 'width:26px;height:26px;flex:none;margin-top:2px';
    host.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; host.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', x === b)); X.body(); }));
    host.querySelector('[data-act="back"]').addEventListener('click', () => ctx.onBack());
    host.querySelector('[data-act="save"]').addEventListener('click', () => { if (R.store.isSaved(e.id)) { R.store.removeItem(e.id); D().toast('Removed from your library'); } else { R.store.saveItem(e); D().toast('Saved to your library'); ctx.sound && ctx.sound('save'); } X.render(host, e, ctx); ctx.onChange && ctx.onChange(); });
    host.querySelector('[data-act="collect"]').addEventListener('click', () => X.collectDialog(e));
    host.querySelector('[data-act="investigate"]').addEventListener('click', () => X.investigate(e));
    host.querySelector('[data-act="export"]').addEventListener('click', () => X.exportDialog(e));
    host.querySelector('[data-act="ask"]').addEventListener('click', () => R.assistantUI.open(e));
    X.body();
  };

  X.body = () => {
    const e = X.e, el = D().$('#dbody', X.host);
    if (!el) return;
    el.innerHTML = X[state.tab](e);
    el.scrollTop = 0;
    X.wire(el, e);
  };

  X.overview = (e) => {
    const s = e.status, a = e.access, as = e.assessments;
    let h = '';
    if (e.sensitivity && e.sensitivity.level === 'generalised') h += '<div class="callout restrict"><strong>' + esc(e.sensitivity.reason) + '.</strong> The location is shown only to about 1 km and source links are withheld. RELIC never recommends entering mines, shafts, drains, tunnels or other hazardous underground spaces.</div>';
    h += '<dl class="facts">' +
      '<dt>Category</dt><dd>' + esc(catLabels(e)) + '<small>' + esc(kindLabel[e.kind] || '') + '</small></dd>' +
      '<dt>General location</dt><dd>' + (e.precision === 'generalised' ? 'Generalised to ~1 km' : e.lat.toFixed(5) + ', ' + e.lon.toFixed(5)) + (e.precision === 'approx' ? ' <span class="pill limited">approximate</span>' : '') + '<small>' + esc([e.area, e.nation].filter(Boolean).join(' · ')) + '</small></dd>' +
      '<dt>Documented status</dt><dd><b>' + esc(s.label) + '</b> ' + D().confPill(s.confidence, 'Current-status evidence') + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</dd>' +
      '<dt>Access</dt><dd><b>' + esc(a.label) + '</b> ' + D().confPill(a.confidence, 'Access evidence') + '<small>' + esc(a.note || '') + '</small></dd>' +
      '<dt>Identity</dt><dd>' + D().confPill(as.identity.confidence) + '<small>' + esc(as.identity.note || '') + '</small></dd>' +
      '<dt>History</dt><dd>' + D().confPill(as.history.confidence) + '<small>' + as.history.sources + ' independent source' + (as.history.sources === 1 ? '' : 's') + ' with dated history</small></dd>' +
      '<dt>Freshness</dt><dd>' + esc(as.freshness.label) + (as.freshness.newest ? '<small>Newest dated evidence: ' + U().fmtDate(as.freshness.newest) + '</small>' : '') + '</dd>' +
      '<dt>Designations</dt><dd>' + (e.designations.length ? U().uniq(e.designations.map((d) => d.label + (d.grade ? ' (' + d.grade + ')' : ''))).map(esc).join('<br>') : '<span class="muted">None recorded in these sources</span>') + '</dd>' +
      '<dt>Original purpose</dt><dd>' + X.purpose(e) + '</dd>' +
      '</dl>';
    if (s.conflicts && s.conflicts.length) h += '<div class="callout warn"><strong>Sources disagree.</strong> ' + s.conflicts.map((c) => esc(R.status.STATUS[c.value].label) + ' (' + esc(c.sourceName) + (c.date ? ', ' + U().fmtDate(c.date) : '') + ')').join('; ') + '. See Evidence.</div>';
    if (R.safety.needsHazardNotice(e)) h += '<div class="callout warn"><strong>Research only.</strong> A reported status is not permission to visit, and neglected structures can hide serious hazards. RELIC does not assess structural safety.</div>';
    if (e.description) h += '<p class="muted small">' + esc(e.description) + '</p>';
    h += '<div class="sec">Photographs near this location</div><div id="photos" class="muted small">' + (e.precision === 'generalised' ? 'Not shown for generalised locations.' : 'Loading Wikimedia Commons…') + '</div>';
    return h;
  };
  X.purpose = (e) => {
    const former = e.events.filter((v) => v.type === 'former-use' || v.type === 'use').map((v) => v.label.replace(/^Former use: |^Use: /, ''));
    if (former.length) return esc(U().uniq(former).join('; '));
    const was = e.claims.filter((c) => c.tags && c.tags.length).flatMap((c) => c.tags).filter((t) => /^(disused|abandoned|was|demolished):/.test(t));
    if (was.length) return esc(was.map((t) => t.split('=')[1].replace(/_/g, ' ')).join(', ')) + ' <small>From OSM lifecycle tags</small>';
    return '<span class="muted">Not yet verified</span>';
  };

  X.history = (e) => {
    const groups = { all: 'All', construction: 'Building & opening', closure: 'Closures & endings', designation: 'Designation', planning: 'Planning', news: 'News', state: 'Status' };
    const typeGroup = (t) => /construction|opening/.test(t) ? 'construction' : /closure|end|demolition|administration|relocation|temporary|transient/.test(t) ? 'closure' : /designation|heritage-at-risk|listing/.test(t) ? 'designation' : /planning|register/.test(t) ? 'planning' : /state|use/.test(t) ? 'state' : 'news';
    const evs = e.events.filter((v) => state.evFilter === 'all' || typeGroup(v.type) === state.evFilter);
    let h = '<div class="sec">Historical summary</div><div id="wiki" class="small muted">' + (e.wikipedia ? 'Loading Wikipedia summary…' : 'No linked Wikipedia article in these sources.') + '</div>';
    h += '<div class="toolbar"><button class="btn sm" data-act="investigate2"' + (e.sensitivity && e.sensitivity.level !== 'ok' ? ' disabled' : '') + '>' + D().ICON.investigate + ' Run Historical Investigation</button>' + (e.precision !== 'generalised' ? '<button class="btn sm" data-act="time">' + D().ICON.time + ' Compare historic maps</button>' : '') + '</div>';
    h += '<div id="invest"></div>';
    h += '<div class="sec">Timeline</div><div class="examples" role="group" aria-label="Filter events">' + Object.entries(groups).map(([k, l]) => '<button class="chip" data-evf="' + k + '" aria-pressed="' + (state.evFilter === k) + '">' + l + '</button>').join('') + '</div>';
    if (!evs.length) h += '<p class="muted">No dated events in the retrieved sources' + (state.evFilter !== 'all' ? ' for this filter' : '') + '. Run a Historical Investigation to read more sources.</p>';
    else h += '<ol class="timeline" style="margin-top:12px">' + evs.map((v) => '<li class="' + (v.date ? '' : 'undated') + '"><div class="when">' + esc(v.date ? U().fmtDate(v.date) : 'Undated') + '</div><div>' + esc(v.label || v.type) + '</div>' + (v.text && v.text !== v.label ? '<div class="small">' + esc(v.text) + '</div>' : '') + '<div class="src">' + esc(v.sourceName || '') + ' · ' + esc(v.quality || '') + (v.url ? ' · <a href="' + esc(v.url) + '" target="_blank" rel="noopener">source</a>' : '') + '</div></li>').join('') + '</ol>';
    h += '<p class="small muted">Dates keep the precision the source gives. A year means only the year is known.</p>';
    return h;
  };

  X.evidence = (e) => {
    let h = '';
    if (e.associations.length) h += '<div class="sec">Why these records were linked</div><ul class="small" style="margin:0;padding-left:18px">' + e.associations.map((a) => '<li>' + esc(a.reason) + ' <span class="pill ' + (a.strength === 'strong' || a.strength === 'manual' ? 'strong' : a.strength === 'moderate' ? 'moderate' : 'limited') + '">' + esc(a.strength) + '</span></li>').join('') + '</ul>';
    if (e.status.conflicts && e.status.conflicts.length) h += '<div class="sec">Conflicting information</div>' + e.status.conflicts.map((c) => '<div class="callout warn">' + esc(R.status.STATUS[c.value].label) + ' — ' + esc(c.sourceName) + (c.date ? ', ' + U().fmtDate(c.date) : '') + '<br><span class="muted">' + esc(c.text || '') + '</span></div>').join('');
    h += '<div class="sec">Source records</div>';
    h += e.records.map((r) => '<div class="rec"><div class="rt"><b>' + esc(r.sourceName) + '</b><span class="pill">' + esc(sourceBadge(r.sourceType)) + '</span>' + (r.precision === 'approx' ? '<span class="pill limited">approximate position</span>' : '') +
      '<span style="flex:1"></span>' + (r.url ? '<a class="btn sm" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + D().ICON.link + ' Open original</a>' : '<span class="small muted">Link withheld</span>') +
      (e.records.length > 1 ? '<button class="btn sm ghost" data-split="' + esc(r.id) + '" title="Treat this record as a different place">' + D().ICON.split + ' Split</button>' : '') + '</div>' +
      '<div class="kv"><span>Recorded name</span><span>' + esc(r.name || '—') + '</span>' + r.details.map(([k, v]) => '<span>' + esc(k) + '</span><span>' + esc(v) + '</span>').join('') +
      '<span>Licence</span><span>' + esc(r.licence || '—') + '</span><span>Attribution</span><span>' + esc(r.attribution || '—') + '</span><span>Retrieved</span><span>' + esc((r.retrievedAt || '').replace('T', ' ').slice(0, 16)) + '</span></div></div>').join('');
    if ((e.articles || []).length) {
      h += '<div class="sec">News reports linked by headline</div>' + e.articles.map((a) => '<div class="rec"><div class="rt"><b>' + esc(a.publisher) + '</b><span class="pill">News report</span><span class="pill limited">' + esc(a.classification.label) + '</span><span style="flex:1"></span><a class="btn sm" href="' + esc(a.url) + '" target="_blank" rel="noopener">' + D().ICON.link + ' Read at publisher</a></div><div class="small" style="margin-top:6px">' + esc(a.title) + '</div><div class="small muted">' + esc(U().fmtDate(a.classification.date)) + ' · ' + esc(a.matchReason) + '. Identity is limited: confirm the article refers to this site.</div></div>').join('');
    }
    const near = X.ctx.nearby ? X.ctx.nearby(e) : [];
    if (near.length) h += '<div class="sec">Nearby records (not linked)</div><p class="small muted">If one of these is the same place, merge it. RELIC remembers your decision.</p>' + near.map((n) => '<div class="rec"><div class="rt">' + D().markerSvg(n.e.marker, n.e.categories[0]) + '<b>' + esc(n.e.name) + '</b><span class="small muted">' + Math.round(n.d) + ' m away · ' + esc(n.e.records.map((r) => r.sourceName).join(', ')) + '</span><span style="flex:1"></span><button class="btn sm" data-merge="' + esc(n.e.id) + '">' + D().ICON.merge + ' Merge</button></div></div>').join('');
    h += '<p class="small muted">Coverage note: these are the records found in this search. Absence of a source here does not mean the place has no other records.</p>';
    return h;
  };

  X.visiting = (e) => {
    const a = e.access;
    const site = (e.records.flatMap((r) => r.details).find(([k]) => k === 'website') || [])[1];
    const hours = e.base && e.base.opening_hours;
    let h = '<dl class="facts"><dt>Access status</dt><dd><b>' + esc(a.label) + '</b> ' + D().confPill(a.confidence) + '<small>' + esc(a.note || '') + '</small></dd>' +
      '<dt>Opening hours</dt><dd>' + (hours ? esc(hours) + '<small>As mapped in OpenStreetMap. Confirm with the operator.</small>' : '<span class="muted">Not verified</span>') + '</dd>' +
      '<dt>Official information</dt><dd>' + (site && /^https?:/.test(site) ? '<a href="' + esc(site) + '" target="_blank" rel="noopener">' + esc(site) + '</a><small>Website tag from OSM; check it is the official operator.</small>' : '<span class="muted">No official visitor page found in these sources</span>') + '</dd>' +
      '<dt>Guided tours</dt><dd><span class="muted">Not verified. Heritage Open Days (England), Doors Open Days (Scotland), Open Doors (Wales) and European Heritage Open Days (NI) sometimes open sites that are normally closed.</span></dd>' +
      '<dt>Accessibility</dt><dd><span class="muted">Not verified</span></dd></dl>';
    const j = R.safety.JURISDICTION[e.nation];
    if (j) h += '<div class="callout"><strong>Access rules in ' + esc(e.nation) + '.</strong> ' + esc(j.text) + '<br>' + j.links.map(([l, u]) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(l) + '</a>').join(' · ') + '</div>';
    if (R.safety.needsHazardNotice(e)) h += '<div class="callout warn"><strong>Hazards at neglected structures</strong> include: ' + R.safety.HAZARDS.map(esc).join('; ') + '. RELIC does not assess safety from data, photographs or AI. <a href="' + R.safety.HAZARD_LINKS[0][1] + '" target="_blank" rel="noopener">' + esc(R.safety.HAZARD_LINKS[0][0]) + '</a></div>';
    if (e.precision !== 'generalised') {
      const t = R.enrich.sunTimes(new Date(), e.lat, e.lon);
      const f = (d) => d ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';
      h += '<div class="sec">Photography light today (computed for this location)</div><dl class="facts"><dt>Sunrise · sunset</dt><dd>' + f(t.sunrise) + ' · ' + f(t.sunset) + '</dd><dt>Golden hour</dt><dd>until ' + f(t.goldenMorningEnd) + ' · from ' + f(t.goldenEveningStart) + '</dd><dt>Blue hour</dt><dd>' + (t.blueMorning ? f(t.blueMorning[0]) + '–' + f(t.blueMorning[1]) : '—') + ' · ' + (t.blueEvening ? f(t.blueEvening[0]) + '–' + f(t.blueEvening[1]) : '—') + '</dd></dl><p class="small muted">Times are astronomical calculations (NOAA method), shown in your computer\'s time zone. Photograph only from public places or with the owner\'s permission.</p>';
    }
    if (R.explorerUI) h += R.explorerUI.dossierHtml(e);
    h += '<div class="sec">Ask for permission</div><p class="small muted">A polite template for architectural photography or research. Send it yourself through the owner\'s or operator\'s public contact channel; RELIC never sends messages or looks up private contact details.</p><textarea class="notes" id="permtpl" style="min-height:170px">' + esc(X.permissionTemplate(e)) + '</textarea><div class="toolbar"><button class="btn sm" data-act="copytpl">' + D().ICON.copy + ' Copy template</button></div>';
    return h;
  };
  X.permissionTemplate = (e) => 'Dear site manager,\n\nI research the history of historic buildings and would be grateful to know whether it might be possible to photograph ' + e.name + ' (' + (e.area || 'your site') + ') for non-commercial historical research, at a time convenient to you and under any conditions you set.\n\nI would follow any safety requirements, stay only where permitted, and am happy to share the photographs and research with you.\n\nKind regards,\n[Your name]\n[Your contact details]';

  X.notes = (e) => X.notesOnly(e) + X.correctionsHtml(e);
  X.notesOnly = (e) => {
    const it = R.store.data().library[e.id];
    if (!it) return '<div class="empty"><h3>Private notes</h3><p>Save this location to keep notes, tags and collections. Everything stays on this device.</p><button class="btn primary" data-act="save2">' + D().ICON.save + ' Save location</button></div>';
    const cols = Object.values(R.store.data().collections);
    return '<label class="field"><span>Notes (private, saved automatically)</span><textarea class="notes" id="notes">' + esc(it.notes || '') + '</textarea></label>' +
      '<label class="field"><span>Tags</span><input type="text" id="tags" value="' + esc((it.tags || []).join(', ')) + '" placeholder="e.g. art deco, revisit, photographed"><span class="hint">Separate tags with commas.</span></label>' +
      '<div class="sec">Collections</div><div class="checks">' + (cols.length ? cols.map((c) => '<label><input type="checkbox" data-col="' + esc(c.id) + '"' + (c.items.includes(e.id) ? ' checked' : '') + '><span class="colsw" style="background:' + esc(c.color) + '"></span>' + esc(c.name) + '</label>').join('') : '<span class="muted small">No collections yet.</span>') + '</div>' +
      '<div class="toolbar"><button class="btn sm" data-act="newcol">' + D().ICON.plus + ' New collection</button></div><p class="small muted">Saved ' + D().ago(it.savedAt) + '. A snapshot of this dossier is kept so it opens offline.</p>';
  };

  X.wire = (el, e) => {
    const ctx = X.ctx;
    el.querySelectorAll('[data-evf]').forEach((b) => b.addEventListener('click', () => { state.evFilter = b.dataset.evf; X.body(); }));
    const inv = el.querySelector('[data-act="investigate2"]'); if (inv) inv.addEventListener('click', () => X.investigate(e));
    const tm = el.querySelector('[data-act="time"]'); if (tm) tm.addEventListener('click', () => ctx.onOpenTime && ctx.onOpenTime(e));
    const s2 = el.querySelector('[data-act="save2"]'); if (s2) s2.addEventListener('click', () => { R.store.saveItem(e); X.render(X.host, e, ctx); ctx.onChange && ctx.onChange(); });
    if (R.explorerUI && el.querySelector('[data-xact]')) R.explorerUI.bindDossier(el, e);
    const cn = el.querySelector('[data-act="corr-new"]'); if (cn) cn.addEventListener('click', () => X.correctionDialog(e));
    el.querySelectorAll('[data-corr-edit]').forEach((b) => b.addEventListener('click', () => X.correctionDialog(e, R.store.list('corrections').find((c) => c.id === b.dataset.corrEdit))));
    el.querySelectorAll('[data-corr-wd]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Withdraw?'; return; } const c = R.store.list('corrections').find((x) => x.id === b.dataset.corrWd); R.store.upsert('corrections', R.corrections.withdraw(c)); X.body(); }));
    const ct = el.querySelector('[data-act="copytpl"]'); if (ct) ct.addEventListener('click', () => D().copy(el.querySelector('#permtpl').value));
    el.querySelectorAll('[data-split]').forEach((b) => b.addEventListener('click', () => ctx.onSplit(b.dataset.split)));
    el.querySelectorAll('[data-merge]').forEach((b) => b.addEventListener('click', () => ctx.onMerge(e, b.dataset.merge)));
    const notes = el.querySelector('#notes');
    if (notes) {
      const save = U().debounce(() => R.store.updateItem(e.id, { notes: notes.value }), 500);
      notes.addEventListener('input', save);
      el.querySelector('#tags').addEventListener('change', (ev) => R.store.updateItem(e.id, { tags: U().uniq(ev.target.value.split(',').map((t) => t.trim())) }));
      el.querySelectorAll('[data-col]').forEach((c) => c.addEventListener('change', () => { if (c.checked) R.store.addToCollection(c.dataset.col, e.id); else R.store.removeFromCollection(c.dataset.col, e.id); }));
      el.querySelector('[data-act="newcol"]').addEventListener('click', () => X.newCollection((col) => { R.store.addToCollection(col.id, e.id); X.body(); }));
    }
    if (state.tab === 'overview' && e.precision !== 'generalised') X.loadPhotos(e);
    if (state.tab === 'history' && e.wikipedia) X.loadWiki(e);
    if (state.tab === 'history' && e._investigation) X.showInvestigation(e._investigation);
  };

  /* Your corrections: separate from official and open records, never treated as verified. */
  X.correctionsHtml = (e) => {
    const K = R.corrections, mine = R.store.list('corrections').filter((c) => c.entityId === e.id);
    const links = K.reportLinks(e);
    return '<div class="sec">Your corrections and reports</div><p class="small muted">Kept only on this device, separate from the source records, and never used to change RELIC\'s assessments. To fix the record for everyone, report it to the organisation that maintains it.</p>' +
      (mine.length ? mine.map((c) => '<div class="rec"><div class="rt"><b>' + esc(K.TYPES[c.type] ? K.TYPES[c.type].label : c.type) + '</b><span class="pill ' + (c.status === 'withdrawn' ? 'none' : 'limited') + '">' + (c.status === 'withdrawn' ? 'Withdrawn' : 'Your submission · unverified') + '</span><span style="flex:1"></span>' + (c.status !== 'withdrawn' ? '<button class="btn sm" data-corr-edit="' + esc(c.id) + '">Edit</button><button class="btn sm ghost" data-corr-wd="' + esc(c.id) + '">Withdraw</button>' : '') + '</div><div class="small" style="margin-top:6px">' + esc(c.details) + '</div>' + (c.sourceUrl || c.sourceRef ? '<div class="small muted">Evidence: ' + (c.sourceUrl ? '<a href="' + esc(c.sourceUrl) + '" target="_blank" rel="noopener">' + esc(c.sourceUrl) + '</a> ' : '') + esc(c.sourceRef || '') + '</div>' : '') + '<details><summary class="small">History (' + (c.history || []).length + ')</summary>' + (c.history || []).map((h) => '<div class="small muted">' + esc(new Date(h.at).toLocaleString('en-GB')) + ' · ' + esc(h.action) + '</div>').join('') + '</details></div>').join('') : '') +
      '<div class="toolbar"><button class="btn sm" data-act="corr-new">' + D().ICON.plus + ' Suggest a correction</button></div>' +
      (links.length ? '<div class="small"><b>Report to the source:</b><ul class="list">' + links.map(([l, u]) => '<li><a class="li" href="' + esc(u) + '" target="_blank" rel="noopener"><span>' + esc(l) + '</span><span class="when">↗</span></a></li>').join('') + '</ul></div>' : '');
  };
  X.correctionDialog = (e, existing) => {
    const K = R.corrections, c = existing || {};
    const body = '<div class="field"><label for="ct">What kind of correction?</label><select id="ct">' + Object.entries(K.TYPES).map(([k, t]) => '<option value="' + k + '"' + (k === c.type ? ' selected' : '') + '>' + esc(t.label) + (t.source ? ' (evidence needed)' : '') + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="cd">Details</label><textarea id="cd" placeholder="What is wrong, and what is correct?">' + esc(c.details || '') + '</textarea></div>' +
      '<div class="field"><label for="cu">Source link</label><input type="text" id="cu" value="' + esc(c.sourceUrl || '') + '" placeholder="https://"></div>' +
      '<div class="field"><label for="cr">Or a citation</label><input type="text" id="cr" value="' + esc(c.sourceRef || '') + '" placeholder="Book, archive reference, newspaper and date"></div>' +
      '<div class="field"><label for="co">Date you observed this (if relevant)</label><input type="date" id="co" value="' + esc(c.observedOn || '') + '"></div>' +
      '<p class="small muted">Do not include private individuals\' details or information about getting into closed sites.</p>';
    const dlg = D().dialog(existing ? 'Edit your correction' : 'Suggest a correction for ' + e.name, body, '<button class="btn primary" data-x="ok">Save</button><button class="btn ghost" data-x="no">Cancel</button>');
    dlg.el.querySelector('[data-x="no"]').addEventListener('click', () => dlg.close());
    dlg.el.querySelector('[data-x="ok"]').addEventListener('click', () => {
      const v = (s) => dlg.el.querySelector(s).value.trim();
      const fields = { type: v('#ct'), details: v('#cd'), sourceUrl: v('#cu'), sourceRef: v('#cr'), observedOn: v('#co') };
      const err = K.validate(fields);
      if (err) { D().toast(err, 'warn', 6000); return; }
      R.store.upsert('corrections', existing ? K.revise(existing, fields) : K.create(e, fields));
      dlg.close(); D().toast('Saved on this device as your unverified correction'); X.body();
    });
  };

  X.loadPhotos = async (e) => {
    const box = D().$('#photos', X.host); if (!box) return;
    const key = 'p:' + e.id;
    try {
      const list = enrichCache.get(key) || await R.enrich.photos(e.lat, e.lon);
      enrichCache.set(key, list);
      if (!D().$('#photos', X.host)) return;
      if (!list.length) { box.textContent = 'No geotagged Wikimedia Commons photographs within 200 m.'; return; }
      box.className = 'photos';
      box.innerHTML = list.map((p) => '<figure class="photo"><a href="' + esc(p.page) + '" target="_blank" rel="noopener"><img src="' + esc(p.thumb) + '" alt="' + esc(p.caption || p.title) + '" loading="lazy"></a><figcaption>' + esc(p.artist) + ' · ' + esc(p.licence) + (p.date ? ' · ' + esc(U().fmtDate(p.date)) : '') + '</figcaption></figure>').join('') + '';
      box.insertAdjacentHTML('afterend', '<p class="small muted">Photographs from Wikimedia Commons within 200 m, shown with photographer and licence. They may show nearby subjects; check the file page.</p>');
    } catch (err) { if (D().$('#photos', X.host)) box.textContent = 'Wikimedia Commons could not be reached (' + err.message + ').'; }
  };
  X.loadWiki = async (e) => {
    const box = D().$('#wiki', X.host); if (!box) return;
    const key = 'w:' + e.wikipedia;
    try {
      const w = enrichCache.get(key) || await R.enrich.wikipedia(e.wikipedia);
      enrichCache.set(key, w);
      if (!D().$('#wiki', X.host)) return;
      box.className = 'small';
      box.innerHTML = '<blockquote class="callout" style="margin:6px 0">' + esc(w.extract || 'No summary available.') + '</blockquote><span class="muted">From Wikipedia, <a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + esc(w.title) + '</a> (CC BY-SA 4.0). Encyclopedic text, not a survey of current condition.</span>';
    } catch (err) { if (D().$('#wiki', X.host)) box.textContent = 'Wikipedia could not be reached (' + err.message + ').'; }
  };

  /* Historical Investigation: read more sources for one place, then re-evaluate. */
  X.investigate = async (e) => {
    state.tab = 'history';
    X.host.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', x.dataset.tab === 'history'));
    X.body();
    const box = D().$('#invest', X.host);
    const ran = [];
    if (box) box.innerHTML = '<div class="callout">Investigating… reading the full Wikidata item and searching recent news for this name.</div>';
    let added = 0, aliases = 0;
    if (e.ids.wikidata) {
      try {
        const w = await R.enrich.investigateWikidata(e.ids.wikidata);
        if (w) {
          const have = new Set(e.events.map((v) => (v.date || '') + '|' + v.label));
          w.events.forEach((v) => { const k = (v.date || '') + '|' + v.label; if (!have.has(k)) { e.events.push(Object.assign({ sourceName: 'Wikidata (investigation)', group: 'wikidata', url: w.url, quality: 'Structured open data' }, v)); added++; } });
          const names = new Set([e.name].concat(e.altNames.map((a) => a.name)).map((n) => n.toLowerCase()));
          w.aliases.concat(w.officialNames.map((o) => o.name)).forEach((n) => { if (!names.has(n.toLowerCase())) { e.altNames.push({ name: n, source: 'Wikidata' }); names.add(n.toLowerCase()); aliases++; } });
          w.statusClaims.forEach((s) => {
            const hit = [[/demolish|destroyed/i, 'demolished'], [/abandon/i, 'reported-derelict'], [/disused|closed|out of/i, 'reported-disused'], [/in use|operational/i, 'operational'], [/ruin/i, 'ruin'], [/restor/i, 'under-renovation']].find(([rx]) => rx.test(s.label));
            if (hit && s.date) e.claims.push({ kind: 'status', value: hit[1], subject: 'structure', date: s.date, dateKind: 'event', text: 'Wikidata state of use "' + s.label + '" from ' + U().fmtDate(s.date), sourceId: 'wikidata:' + e.ids.wikidata, source: 'wikidata', sourceName: 'Wikidata', sourceType: 'structured-knowledge', weight: 2, group: 'wikidata', url: w.url });
          });
          ran.push('Wikidata item: ' + added + ' events, ' + aliases + ' names' + (w.architects.length ? ', architect: ' + w.architects.join(', ') : '') + (w.styles.length ? ', style: ' + w.styles.join(', ') : ''));
        }
      } catch (err) { ran.push('Wikidata item: failed (' + err.message + ')'); }
    } else ran.push('Wikidata item: none linked to this location');
    try {
      const arts = await R.enrich.newsForName(e.name, e.area);
      const before = (e.articles || []).length;
      const fresh = arts.filter((a) => !(e.articles || []).some((x) => x.url === a.url));
      R.resolve.attachArticles([e], fresh, new Date());
      ran.push('News (GDELT, recent window): ' + arts.length + ' articles found, ' + ((e.articles || []).length - before) + ' linked by headline');
    } catch (err) { ran.push(err.viewUrl ? { text: 'News (GDELT): the provider blocks direct browser requests. ', link: err.viewUrl, linkText: 'Open this name search on GDELT' } : 'News (GDELT): failed (' + err.message + ')'); }
    e.events.sort((a, b) => (U().dateSortKey(a.date) || 0) - (U().dateSortKey(b.date) || 0));
    R.resolve.evaluate(e, new Date());
    e._investigation = { at: new Date().toISOString(), ran };
    if (R.store.isSaved(e.id)) R.store.saveItem(e);
    X.ctx.onChange && X.ctx.onChange(e);
    X.render(X.host, e, X.ctx);
  };
  X.showInvestigation = (inv) => {
    const box = D().$('#invest', X.host); if (!box) return;
    box.innerHTML = '<div class="callout"><strong>Historical Investigation, ' + D().ago(inv.at) + '.</strong><ul class="small" style="margin:6px 0 0;padding-left:18px">' + inv.ran.map((r) => '<li>' + (typeof r === 'string' ? esc(r) : esc(r.text) + '<a href="' + esc(r.link) + '" target="_blank" rel="noopener">' + esc(r.linkText) + '</a>') + '</li>').join('') + '</ul><span class="small muted">Archives without open APIs (National Archives Discovery, Britain from Above, local HERs) are not searched automatically. Open them from Sources.</span></div>';
  };

  X.collectDialog = (e) => {
    const cols = Object.values(R.store.data().collections);
    const d = D().dialog('Add to collection', (cols.length ? '<div class="checks">' + cols.map((c) => '<label><input type="checkbox" data-col="' + esc(c.id) + '"' + (c.items.includes(e.id) ? ' checked' : '') + '><span class="colsw" style="background:' + esc(c.color) + '"></span>' + esc(c.name) + ' <span class="muted small">(' + c.items.length + ')</span></label>').join('') + '</div>' : '<p class="muted">No collections yet.</p>'), '<button class="btn" data-new>' + D().ICON.plus + ' New collection</button><button class="btn primary" data-done>Done</button>');
    d.el.querySelectorAll('[data-col]').forEach((c) => c.addEventListener('change', () => { if (!R.store.isSaved(e.id)) R.store.saveItem(e); if (c.checked) R.store.addToCollection(c.dataset.col, e.id); else R.store.removeFromCollection(c.dataset.col, e.id); }));
    d.el.querySelector('[data-done]').addEventListener('click', () => { d.close(); X.render(X.host, e, X.ctx); X.ctx.onChange && X.ctx.onChange(); });
    d.el.querySelector('[data-new]').addEventListener('click', () => { d.close(); X.newCollection((col) => { if (!R.store.isSaved(e.id)) R.store.saveItem(e); R.store.addToCollection(col.id, e.id); D().toast('Added to “' + col.name + '”'); X.render(X.host, e, X.ctx); X.ctx.onChange && X.ctx.onChange(); }); });
  };
  X.newCollection = (done) => {
    const d = D().dialog('New collection', '<label class="field"><span>Name</span><input type="text" id="cname" placeholder="e.g. Forgotten cinemas"></label><label class="field"><span>Description</span><textarea id="cdesc"></textarea></label><label class="field"><span>Colour</span><input type="color" id="ccol" value="#C4AD78" style="width:64px;height:36px;border:0;background:none"></label><p class="small muted">Collections are private and stay on this device.</p>', '<button class="btn" data-close2>Cancel</button><button class="btn primary" data-ok>Create</button>');
    d.el.querySelector('[data-close2]').addEventListener('click', () => d.close());
    const ok = () => { const n = d.el.querySelector('#cname').value.trim() || 'Untitled collection'; const col = R.store.createCollection(n, d.el.querySelector('#cdesc').value.trim(), d.el.querySelector('#ccol').value); d.close(); done && done(col); };
    d.el.querySelector('[data-ok]').addEventListener('click', ok);
    d.el.querySelector('#cname').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ok(); });
  };
  X.exportDialog = (e) => {
    const md = R.report.entityMarkdown(e) + '\n\n> ' + R.report.DISCLAIMER + '\n';
    const name = D().safeFile('RELIC ' + e.name);
    const d = D().dialog('Building report', '<p class="small muted">An individual building report with names, status evidence, timeline and references. Generalised locations stay generalised.</p><textarea class="notes" readonly style="min-height:240px;font-family:var(--mono);font-size:12px">' + esc(md) + '</textarea>', '<button class="btn" data-copy>' + D().ICON.copy + ' Copy Markdown</button><button class="btn" data-md>' + D().ICON.export + ' Markdown</button><button class="btn" data-html>' + D().ICON.export + ' HTML</button><button class="btn primary" data-pdf>' + D().ICON.print + ' Print / PDF</button>');
    d.el.querySelector('[data-copy]').addEventListener('click', () => D().copy(md));
    d.el.querySelector('[data-md]').addEventListener('click', () => D().download(name + '.md', md, 'text/markdown;charset=utf-8'));
    d.el.querySelector('[data-html]').addEventListener('click', () => D().download(name + '.html', R.report.toHtml(md, e.name), 'text/html;charset=utf-8'));
    d.el.querySelector('[data-pdf]').addEventListener('click', () => D().openPrint(R.report.toHtml(md, e.name)));
  };

  X.reset = () => { state.tab = 'overview'; state.evFilter = 'all'; };
  R.dossier = X;
})(globalThis.RELIC = globalThis.RELIC || {});
