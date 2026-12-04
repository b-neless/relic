/* RELIC research reports (Markdown, and HTML for print/PDF).
   Reports carry source attribution and coverage, withhold generalised
   locations, and repeat that research is not permission to visit. */
(function (R) {
  'use strict';
  const P = {};
  const U = () => R.util;
  const md = (s) => String(s == null ? '' : s).replace(/([\\`*_[\]|])/g, '\\$1');
  const DISCLAIMER = 'Research only. Historical or status information is not permission to enter any property. Do not enter derelict, unsafe or private sites; use official visiting information and the owner\'s permission.';

  const loc = (e) => e.precision === 'generalised' ? 'Location generalised (~1 km) for safety' : e.lat.toFixed(5) + ', ' + e.lon.toFixed(5) + (e.precision === 'approx' ? ' (approximate)' : '');

  P.entityMarkdown = (e) => {
    const L = [];
    L.push('## ' + md(e.name));
    if (e.altNames && e.altNames.length) L.push('*Also recorded as:* ' + e.altNames.map((a) => md(a.name)).join('; '));
    L.push('');
    L.push('| | |', '|---|---|');
    L.push('| Category | ' + e.categories.map((c) => R.taxonomy.byId[c] ? R.taxonomy.byId[c].label : c).join(', ') + ' |');
    L.push('| Location | ' + loc(e) + ' |');
    L.push('| Documented status | ' + md(e.status.label) + ' — ' + e.status.confidence + ' |');
    L.push('| Access | ' + md(e.access.label) + ' — ' + e.access.confidence + ' |');
    L.push('| Identity | ' + e.assessments.identity.confidence + ' (' + md(e.assessments.identity.note || '') + ') |');
    L.push('| History | ' + e.assessments.history.confidence + ' |');
    L.push('| Freshness | ' + e.assessments.freshness.label + ' |');
    if (e.designations.length) L.push('| Designations | ' + e.designations.map((d) => md(d.label + (d.grade ? ' ' + d.grade : ''))).join('; ') + ' |');
    L.push('');
    if (e.status.note) L.push('> ' + md(e.status.note), '');
    if (e.events.length) {
      L.push('**Timeline**', '');
      e.events.forEach((v) => L.push('- ' + U().fmtDate(v.date) + ' — ' + md(v.label || v.type) + (v.text ? ': ' + md(v.text) : '') + ' *(' + md(v.sourceName) + ')*'));
      L.push('');
    }
    if (e.status.conflicts && e.status.conflicts.length) {
      L.push('**Conflicting information**', '');
      e.status.conflicts.forEach((c) => L.push('- ' + md(R.status.STATUS[c.value].label) + ' (' + md(c.sourceName) + (c.date ? ', ' + U().fmtDate(c.date) : '') + '): ' + md(c.text || '')));
      L.push('');
    }
    L.push('**Sources**', '');
    e.records.forEach((r) => L.push('- ' + md(r.sourceName) + (r.url ? ' — <' + r.url + '>' : ' — link withheld') + (r.licence ? ' · ' + md(r.licence) : '') + (r.retrievedAt ? ' · retrieved ' + r.retrievedAt.slice(0, 10) : '')));
    (e.articles || []).forEach((a) => L.push('- ' + md(a.publisher) + ': ' + md(a.title) + ' — <' + a.url + '> (' + U().fmtDate(a.classification.date) + ')'));
    L.push('');
    return L.join('\n');
  };

  P.areaMarkdown = (job, entities, articles) => {
    const L = [];
    const a = job.area;
    L.push('# RELIC area research: ' + md(a.label));
    L.push('');
    L.push('Generated ' + new Date().toLocaleString('en-GB') + ' · Search area: ' + md(a.description) + ' · Mode: ' + job.params.mode);
    L.push('', '> ' + DISCLAIMER, '');
    L.push('## Source coverage', '', '| Source | Outcome | Records | Note |', '|---|---|---|---|');
    Object.values(job.sources).forEach((s) => L.push('| ' + md(s.name) + ' | ' + md(s.stateLabel || s.state) + ' | ' + (s.count == null ? '—' : s.count) + ' | ' + md(s.note || s.error || '') + ' |'));
    L.push('', 'No source list is complete. A source returning nothing does not mean nothing exists.', '');
    const byCat = {};
    entities.forEach((e) => e.categories.forEach((c) => { (byCat[c] = byCat[c] || []).push(e); }));
    L.push('## Summary', '');
    L.push('- ' + entities.length + ' records shown after filters (' + job.counts.retrieved + ' source records retrieved, ' + job.counts.duplicates + ' merged as duplicates).');
    Object.keys(byCat).forEach((c) => L.push('- ' + (R.taxonomy.byId[c] ? R.taxonomy.byId[c].label : c) + ': ' + byCat[c].length));
    if (job.withheld && Object.keys(job.withheld).length) L.push('- Withheld for privacy or safety: ' + Object.entries(job.withheld).map(([k, v]) => k + ' (' + v + ')').join(', '));
    L.push('');
    const pub = entities.filter((e) => e.marker === 'public');
    if (pub.length) { L.push('## Public heritage attractions (verify opening times with the operator)', ''); pub.forEach((e) => L.push('- ' + md(e.name) + ' — ' + md(e.access.label))); L.push(''); }
    const change = entities.filter((e) => e.marker === 'change');
    if (change.length) { L.push('## Restoration, redevelopment and changes of use', ''); change.forEach((e) => L.push('- ' + md(e.name) + ' — ' + md(e.status.label) + ' (' + e.status.confidence + ')')); L.push(''); }
    if (articles && articles.length) {
      L.push('## Recent news (GDELT, rolling recent window)', '');
      articles.slice(0, 40).forEach((n) => L.push('- ' + U().fmtDate(n.classification.date) + ' · ' + md(n.classification.label) + ' · ' + md(n.title) + ' — ' + md(n.publisher) + ' <' + n.url + '>'));
      L.push('');
    }
    L.push('## Records', '');
    entities.slice().sort((x, y) => y.rank - x.rank).forEach((e) => L.push(P.entityMarkdown(e)));
    L.push('---', 'Attribution: ' + P.attributions(entities).join(' · '));
    return L.join('\n');
  };

  P.collectionMarkdown = (col, items) => {
    const L = ['# ' + md(col.name), ''];
    if (col.description) L.push(md(col.description), '');
    L.push('> ' + DISCLAIMER, '');
    items.forEach((it) => {
      L.push(P.entityMarkdown(it.snapshot));
      if (it.notes) L.push('**My notes:** ' + md(it.notes), '');
      if (it.tags && it.tags.length) L.push('**Tags:** ' + it.tags.map(md).join(', '), '');
    });
    L.push('---', 'Attribution: ' + P.attributions(items.map((i) => i.snapshot)).join(' · '));
    return L.join('\n');
  };

  P.attributions = (entities) => U().uniq(entities.flatMap((e) => e.records.map((r) => r.attribution)).filter(Boolean));

  /* Minimal, safe Markdown -> HTML for the print view (our own generated Markdown only). */
  P.toHtml = (markdown, title) => {
    const esc = U().esc;
    const lines = markdown.split('\n');
    let html = '', inTable = false, inList = false;
    const inline = (s) => esc(s).replace(/&lt;(https?:[^&]+?)&gt;/g, '<a href="$1">$1</a>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\\([\\`*_[\]|])/g, '$1');
    for (const ln of lines) {
      if (/^\|/.test(ln)) {
        if (/^\|[-| ]+\|$/.test(ln)) continue;
        if (!inTable) { html += '<table>'; inTable = true; }
        html += '<tr>' + ln.split(/(?<!\\)\|/).slice(1, -1).map((c) => '<td>' + inline(c.trim()) + '</td>').join('') + '</tr>';
        continue;
      } else if (inTable) { html += '</table>'; inTable = false; }
      if (/^- /.test(ln)) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + inline(ln.slice(2)) + '</li>'; continue; } else if (inList) { html += '</ul>'; inList = false; }
      if (/^# /.test(ln)) html += '<h1>' + inline(ln.slice(2)) + '</h1>';
      else if (/^## /.test(ln)) html += '<h2>' + inline(ln.slice(3)) + '</h2>';
      else if (/^> /.test(ln)) html += '<blockquote>' + inline(ln.slice(2)) + '</blockquote>';
      else if (/^---$/.test(ln)) html += '<hr>';
      else if (ln.trim()) html += '<p>' + inline(ln) + '</p>';
    }
    if (inTable) html += '</table>'; if (inList) html += '</ul>';
    return '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>body{font:14px/1.5 Georgia,serif;max-width:820px;margin:32px auto;padding:0 24px;color:#1b211c}h1{font-size:26px}h2{font-size:19px;margin-top:28px;border-bottom:1px solid #c4ad78;padding-bottom:4px}table{border-collapse:collapse;width:100%;margin:8px 0}td{border:1px solid #ccc;padding:4px 8px;vertical-align:top;font-size:13px}blockquote{border-left:3px solid #c4ad78;margin:12px 0;padding:4px 12px;background:#f6f2e8}a{color:#293a2d;word-break:break-all}@media print{a{color:#000}}</style></head><body>' + html + '</body></html>';
  };

  P.DISCLAIMER = DISCLAIMER;
  R.report = P;
})(globalThis.RELIC = globalThis.RELIC || {});
