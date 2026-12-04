/* RELIC Area Watch logic (pure): fingerprints of a research result and the honest
   differences between two runs. A place that is no longer returned is reported only
   when every source that described it answered this time, and never as "demolished". */
(function (R) {
  'use strict';
  const W = {};

  W.FREQUENCIES = { 1: 'Daily', 7: 'Weekly', 30: 'Monthly' };

  W.fingerprint = (entities, articles) => {
    const fp = {};
    (entities || []).forEach((e) => {
      fp[e.id] = {
        name: e.name, status: e.status ? e.status.key : null, statusLabel: e.status ? e.status.label : '', access: e.access ? e.access.key : null, accessLabel: e.access ? e.access.label : '',
        sources: Array.from(new Set((e.records || []).map((r) => r.source))).sort(), records: (e.records || []).map((r) => r.id).sort(),
        articles: (e.articles || []).map((a) => a.url).slice(0, 30)
      };
    });
    return { at: new Date().toISOString(), entities: fp, areaArticles: (articles || []).map((a) => a.url).slice(0, 200) };
  };

  /* okSources: ids of sources that answered (ok or zero results) in the new run. */
  W.diff = (before, after, okSources) => {
    const ok = new Set(okSources || []);
    const changes = [];
    const B = (before && before.entities) || {}, A = (after && after.entities) || {};
    for (const [id, n] of Object.entries(A)) {
      const o = B[id];
      if (!o) { changes.push({ type: 'new', id, name: n.name, text: 'Newly found: ' + n.name + (n.statusLabel ? ' (' + n.statusLabel + ')' : '') }); continue; }
      if (o.status !== n.status) changes.push({ type: 'status', id, name: n.name, from: o.statusLabel, to: n.statusLabel, text: n.name + ': documented status changed from ' + (o.statusLabel || 'unknown') + ' to ' + (n.statusLabel || 'unknown') });
      if (o.access !== n.access) changes.push({ type: 'access', id, name: n.name, from: o.accessLabel, to: n.accessLabel, text: n.name + ': access evidence changed from ' + (o.accessLabel || 'unknown') + ' to ' + (n.accessLabel || 'unknown') });
      const newRecs = n.records.filter((r) => !o.records.includes(r));
      if (newRecs.length) changes.push({ type: 'records', id, name: n.name, count: newRecs.length, text: n.name + ': ' + newRecs.length + ' new source record' + (newRecs.length > 1 ? 's' : '') });
      const newArts = n.articles.filter((u) => !o.articles.includes(u));
      if (newArts.length) changes.push({ type: 'news', id, name: n.name, count: newArts.length, urls: newArts, text: n.name + ': ' + newArts.length + ' new news report' + (newArts.length > 1 ? 's' : '') + ' linked by headline' });
    }
    for (const [id, o] of Object.entries(B)) {
      if (A[id]) continue;
      const checked = o.sources.length && o.sources.every((s) => ok.has(s));
      if (checked) changes.push({ type: 'missing', id, name: o.name, text: o.name + ' was not returned this time. Every source that described it answered, so its record may have been edited, merged or removed. This is not evidence of demolition or closure.' });
    }
    const beforeArts = new Set((before && before.areaArticles) || []);
    const areaNew = ((after && after.areaArticles) || []).filter((u) => !beforeArts.has(u));
    if (areaNew.length) changes.push({ type: 'area-news', count: areaNew.length, text: areaNew.length + ' new news report' + (areaNew.length > 1 ? 's' : '') + ' for this area' });
    return changes;
  };

  /* Next baseline: the new run, plus places whose sources did not all answer this time
     (so they are not reported as "new" when those sources answer again). */
  W.nextBaseline = (before, after, okSources) => {
    const ok = new Set(okSources || []);
    const next = JSON.parse(JSON.stringify(after));
    for (const [id, o] of Object.entries((before && before.entities) || {})) {
      if (!next.entities[id] && !(o.sources.length && o.sources.every((s) => ok.has(s)))) next.entities[id] = o;
    }
    return next;
  };

  W.due = (watch, now) => {
    if (!watch || watch.paused) return false;
    if (!watch.lastChecked) return true;
    const days = watch.frequencyDays || 7;
    return (new Date(now || Date.now()) - new Date(watch.lastChecked)) / 864e5 >= days;
  };

  W.summary = (changes) => {
    if (!changes.length) return 'No changes';
    const n = (t) => changes.filter((c) => c.type === t).length;
    const parts = [];
    if (n('new')) parts.push(n('new') + ' new');
    if (n('status')) parts.push(n('status') + ' status change' + (n('status') > 1 ? 's' : ''));
    if (n('access')) parts.push(n('access') + ' access change' + (n('access') > 1 ? 's' : ''));
    if (n('records')) parts.push(n('records') + ' with new records');
    const news = n('news') + n('area-news');
    if (news) parts.push(news + ' news update' + (news > 1 ? 's' : ''));
    if (n('missing')) parts.push(n('missing') + ' no longer returned');
    return parts.join(' · ');
  };

  R.watch = W;
})(globalThis.RELIC = globalThis.RELIC || {});
