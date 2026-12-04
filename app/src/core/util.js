/* RELIC core utilities. Classic script: attaches to globalThis.RELIC so it runs
   from file://, inside a future Tauri webview, and in Node tests. */
(function (R) {
  'use strict';
  const U = {};

  U.esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  U.stripHtml = (s) => String(s == null ? '' : s)
    .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();

  U.sleep = (ms, signal) => new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });

  let seq = 0;
  U.uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + '-' + (++seq).toString(36) + Math.random().toString(36).slice(2, 6);

  U.titleCase = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g, (m, a, b) => a + b.toUpperCase())
    .replace(/\b(Of|And|The|On|In|At|To|For|By|With)\b/g, (w) => w.toLowerCase()).replace(/^./, (c) => c.toUpperCase());

  /* Partial dates. RELIC never invents precision: '1898', '1898-05' and
     '1898-05-12' are kept as given. dateSortKey is only for ordering. */
  U.partialDate = (v) => {
    if (v == null || v === '') return null;
    if (typeof v === 'number') {
      if (Math.abs(v) > 1e10) { const d = new Date(v); return isNaN(d) ? null : d.toISOString().slice(0, 10); } // epoch ms (ArcGIS dates, incl. pre-1970)
      if (v >= 1000 && v <= 2999) return String(v);
      return null;
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[0];
    m = s.match(/^(\d{4})-(\d{2})$/); if (m) return m[0];
    m = s.match(/^(\d{4})(\d{2})(\d{2})T/); if (m) return m[1] + '-' + m[2] + '-' + m[3]; // GDELT seendate
    m = s.match(/^(\d{4})$/); if (m) return m[1];
    m = s.match(/^c\.?\s*(\d{4})/i); if (m) return m[1];
    m = s.match(/\b(1[0-9]{3}|20[0-9]{2})\b/); if (m) return m[1];
    return null;
  };

  /* Wikidata returns xsd:dateTime with no precision in SPARQL output. Year
     precision is stored as YYYY-01-01, so we treat Jan 1st as year-only and
     the 1st of any month as month-only. This can under-state precision but
     never over-states it. */
  U.wikidataDate = (iso, precision) => {
    if (!iso) return null;
    const m = String(iso).match(/^([+-]?\d{1,4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const y = String(Math.abs(parseInt(m[1], 10))).padStart(4, '0');
    if (precision != null) {
      if (precision <= 9) return y;
      if (precision === 10) return y + '-' + m[2];
      return y + '-' + m[2] + '-' + m[3];
    }
    if (m[2] === '01' && m[3] === '01') return y;
    if (m[3] === '01') return y + '-' + m[2];
    return y + '-' + m[2] + '-' + m[3];
  };

  U.dateSortKey = (d) => {
    if (!d) return null;
    const p = String(d).split('-').map((x) => parseInt(x, 10));
    if (!p[0]) return null;
    return p[0] * 10000 + (p[1] || 6) * 100 + (p[2] || 15);
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  U.dateStyle = 'long';
  U.fmtDate = (d) => {
    if (!d) return 'Date unknown';
    if (U.dateStyle === 'iso') return String(d);
    const p = String(d).split('-');
    if (p.length === 1) return p[0];
    if (p.length === 2) return MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  };

  U.yearsSince = (d, now) => {
    const k = U.dateSortKey(d); if (!k) return null;
    const n = now || new Date();
    const y = Math.floor(k / 10000), m = Math.floor((k % 10000) / 100);
    return (n.getFullYear() - y) + (n.getMonth() + 1 - m) / 12;
  };

  U.todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  U.nowStamp = () => new Date().toISOString();

  U.debounce = (fn, ms) => { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(this, a), ms); }; };

  U.groupBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {});
  U.uniq = (arr) => Array.from(new Set(arr.filter((x) => x != null && x !== '')));
  U.plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));

  U.fmtMs = (ms) => ms == null ? '' : ms < 1000 ? ms + ' ms' : (ms / 1000).toFixed(1) + ' s';

  R.util = U;
})(globalThis.RELIC = globalThis.RELIC || {});
