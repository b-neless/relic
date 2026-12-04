/* RELIC Area Watch: followed areas are re-checked only while RELIC is open,
   at the frequency the user chose, one at a time, and never in local-only mode.
   Changes go to the Updates feed on Home. Nothing runs in the background when closed. */
(function (R) {
  'use strict';
  const WU = { running: null, timer: null };
  const D = () => R.dom, U = () => R.util, esc = (s) => R.util.esc(s), St = () => R.store;
  const list = () => St().list('watches');
  const plainArea = (a) => JSON.parse(JSON.stringify(a));

  WU.findFor = (area) => list().find((w) => w.label === area.label && w.description === area.description);

  WU.follow = (job) => {
    if (!job || !job.area) return null;
    const existing = WU.findFor(job.area);
    if (existing) { D().toast('You already follow ' + existing.label); return existing; }
    const w = {
      id: U().uid('watch'), label: job.area.label, description: job.area.description, area: plainArea(job.area),
      categories: (job.params && job.params.categories) || [], frequencyDays: 7, paused: false,
      lastChecked: job.finishedAt || new Date().toISOString(), baseline: R.watch.fingerprint(job.entities, job.articles), history: []
    };
    St().upsert('watches', w);
    D().toast('Following ' + w.label + '. RELIC re-checks it weekly while the app is open.');
    return w;
  };
  WU.unfollow = (id) => { if (WU.running && WU.running.id === id) WU.cancel(); St().removeFrom('watches', id); };

  WU.cancel = () => { if (WU.running) { WU.running.job.cancel(); WU.running = null; WU.paint(); } };

  /* Re-run the research for a followed area and record the differences. */
  WU.check = async (id) => {
    const w = list().find((x) => x.id === id);
    if (!w || WU.running) return null;
    if (St().setting('localOnly')) { D().toast('Local-only mode is on, so Area Watch cannot check online sources.', 'warn'); return null; }
    if (navigator.onLine === false) { D().toast('You appear to be offline. Area Watch will try again later.', 'warn'); return null; }
    const params = { area: w.area, mode: 'quick', categories: w.categories || [], disabledSources: St().setting('disabledSources') || [], overrides: St().data().overrides };
    const job = R.pipeline.run(params, {});
    WU.running = { id: w.id, job, startedAt: Date.now() };
    WU.paint();
    let j;
    try { j = await job.promise; } catch (e) { WU.running = null; WU.paint(); D().toast('Area Watch check failed: ' + e.message, 'warn'); return null; }
    WU.running = null;
    if (j.cancelled) { WU.paint(); return null; }
    const states = Object.entries(j.sources);
    const ok = states.filter(([, s]) => s.state === 'ok' || s.state === 'zero').map(([k]) => k);
    const failed = states.filter(([, s]) => /failed|restricted|skipped-budget/.test(s.state)).map(([, s]) => s.name);
    const after = R.watch.fingerprint(j.entities, j.articles);
    const fresh = list().find((x) => x.id === id) || w;
    const changes = R.watch.diff(fresh.baseline, after, ok);
    const summary = R.watch.summary(changes);
    fresh.baseline = R.watch.nextBaseline(fresh.baseline, after, ok);
    fresh.lastChecked = new Date().toISOString();
    fresh.history = [{ at: fresh.lastChecked, summary, changes, failedSources: failed, found: j.entities.length }].concat(fresh.history || []).slice(0, 20);
    St().upsert('watches', fresh);
    if (changes.length) {
      St().addFeed({ kind: 'watch', watchId: fresh.id, text: fresh.label + ': ' + summary, changes: changes.slice(0, 12) });
      D().toast('Area Watch · ' + fresh.label + ': ' + summary, '', 7000);
      R.ui && R.ui.sound && R.ui.sound('alert');
    }
    WU.paint();
    return { changes, failed };
  };

  /* While open: check due areas one at a time, starting shortly after launch. */
  WU.start = () => {
    clearTimeout(WU.timer);
    const tick = async () => {
      const app = R.app && R.app.state;
      const auto = St().setting('watchAuto') !== false;
      if (auto && !WU.running && !(app && app.running) && navigator.onLine !== false && !St().setting('localOnly')) {
        const due = list().find((w) => R.watch.due(w));
        if (due) await WU.check(due.id);
      }
      WU.timer = setTimeout(tick, 120000);
    };
    WU.timer = setTimeout(tick, 20000);
  };

  WU.unread = () => (St().list('feed') || []).filter((f) => !f.read).length;
  WU.markRead = () => { St().list('feed').forEach((f) => { f.read = true; }); St().save(); };

  /* Badge on the Home nav button and any open Area Watch tab. */
  WU.paint = () => {
    const n = WU.unread(), b = document.querySelector('[data-nav="home"]');
    if (b) { let s = b.querySelector('.badge'); if (n && !s) { s = document.createElement('span'); s.className = 'badge'; b.appendChild(s); } if (s) { if (n) s.textContent = n > 99 ? '99+' : n; else s.remove(); } }
    if (R.explorerUI && R.explorerUI.tab === 'watch') R.explorerUI.refreshIfOpen();
  };

  WU.renderTab = (el) => {
    const ws = list();
    const running = WU.running;
    let h = '<p class="small muted">Follow an area from its results (the bell button above the list). RELIC re-runs a quick discovery for each followed area at the frequency you choose, <b>only while RELIC is open</b>, and reports what changed. ' + (St().setting('localOnly') ? '<b>Local-only mode is on, so checks are paused.</b>' : '') + '</p>';
    if (!ws.length) h += '<div class="empty"><h3>No followed areas</h3><p>Run a search, then choose “Follow this area”.</p></div>';
    h += ws.map((w) => {
      const last = (w.history || [])[0];
      const isRun = running && running.id === w.id;
      return '<div class="rec"><div class="rt"><b>' + esc(w.label) + '</b><span class="small muted">' + esc(w.description || '') + '</span><span style="flex:1"></span>' +
        '<select class="ctl sm" data-freq="' + esc(w.id) + '" aria-label="Check frequency">' + Object.entries(R.watch.FREQUENCIES).map(([d, l]) => '<option value="' + d + '"' + (+d === (w.frequencyDays || 7) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
        '<button class="btn sm" data-wcheck="' + esc(w.id) + '"' + (running ? ' disabled' : '') + '>' + (isRun ? 'Checking…' : 'Check now') + '</button><button class="btn sm ghost" data-wpause="' + esc(w.id) + '">' + (w.paused ? 'Resume' : 'Pause') + '</button><button class="btn sm ghost" data-wopen="' + esc(w.id) + '">Open results</button><button class="btn sm ghost" data-wdel="' + esc(w.id) + '">Unfollow</button></div>' +
        '<div class="small" style="margin-top:6px">Last checked ' + esc(D().ago(w.lastChecked)) + (w.paused ? ' · <b>paused</b>' : ' · next check ' + esc(nextText(w))) + (last ? ' · ' + esc(last.summary) + (last.failedSources && last.failedSources.length ? ' · <span class="muted">did not answer: ' + esc(last.failedSources.join(', ')) + '</span>' : '') : ' · baseline recorded') + '</div>' +
        ((w.history || []).length ? '<details style="margin-top:6px"><summary class="small">History (' + w.history.length + ')</summary>' + w.history.map((hh) => '<div class="small" style="margin:6px 0"><b>' + esc(new Date(hh.at).toLocaleString('en-GB')) + '</b> · ' + esc(hh.summary) + ' · ' + hh.found + ' locations' + (hh.changes.length ? '<ul>' + hh.changes.slice(0, 15).map((c) => '<li>' + esc(c.text) + '</li>').join('') + (hh.changes.length > 15 ? '<li class="muted">and ' + (hh.changes.length - 15) + ' more</li>' : '') + '</ul>' : '') + '</div>').join('') + '</details>' : '') + '</div>';
    }).join('');
    el.innerHTML = h;
    el.querySelectorAll('[data-freq]').forEach((s) => s.addEventListener('change', () => { const w = list().find((x) => x.id === s.dataset.freq); w.frequencyDays = +s.value; St().upsert('watches', w); WU.renderTab(el); }));
    el.querySelectorAll('[data-wcheck]').forEach((b) => b.addEventListener('click', () => WU.check(b.dataset.wcheck)));
    el.querySelectorAll('[data-wpause]').forEach((b) => b.addEventListener('click', () => { const w = list().find((x) => x.id === b.dataset.wpause); w.paused = !w.paused; St().upsert('watches', w); WU.renderTab(el); }));
    el.querySelectorAll('[data-wopen]').forEach((b) => b.addEventListener('click', () => { const w = list().find((x) => x.id === b.dataset.wopen); R.app.runArea(w.area); }));
    el.querySelectorAll('[data-wdel]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Unfollow?'; return; } WU.unfollow(b.dataset.wdel); WU.renderTab(el); }));
  };
  const nextText = (w) => { if (!w.lastChecked) return 'soon'; const t = new Date(new Date(w.lastChecked).getTime() + (w.frequencyDays || 7) * 864e5); return t <= new Date() ? 'when due (RELIC is open)' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };

  R.watchUI = WU;
})(globalThis.RELIC = globalThis.RELIC || {});
