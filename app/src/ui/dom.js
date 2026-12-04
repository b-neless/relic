/* RELIC UI primitives: icons, marker glyphs, toasts, dialogs, downloads. */
(function (R) {
  'use strict';
  const D = {};
  const esc = (s) => R.util.esc(s);
  D.$ = (s, el) => (el || document).querySelector(s);
  D.$$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  const P = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>';
  D.ICON = {
    home: P('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    discover: P('<path d="M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
    news: P('<rect x="3" y="4" width="15" height="16" rx="1.5"/><path d="M18 8h3v10a2 2 0 0 1-2 2M7 8h7M7 12h7M7 16h4"/>'),
    time: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/><path d="M3 5l2 2M21 5l-2 2"/>'),
    library: P('<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.5 4.6l3.8-1 3.2 15.4-3.8 1z" transform="translate(-2 1)"/>'),
    sources: P('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6M4.5 11.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6"/>'),
    settings: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    search: P('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    menu: P('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    back: P('<path d="M15 18l-6-6 6-6"/>'),
    close: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    save: P('<path d="M6 3h12v18l-6-4-6 4z"/>'),
    saved: P('<path d="M6 3h12v18l-6-4-6 4z" fill="currentColor"/>'),
    folder: P('<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/><path d="M12 10v6M9 13h6"/>'),
    export: P('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>'),
    copy: P('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    layers: P('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    style: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.5 0 1.8-1.3 1-2.2-.9-1-.4-2.3 1-2.3H17a3.5 3.5 0 0 0 3.5-3.5A8.5 8.5 0 0 0 12 3.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>'),
    ruler: P('<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>'),
    polygon: P('<path d="M5 7l7-4 7 5-2 10H7z"/><circle cx="5" cy="7" r="1.5" fill="currentColor"/><circle cx="19" cy="8" r="1.5" fill="currentColor"/><circle cx="17" cy="18" r="1.5" fill="currentColor"/>'),
    view: P('<rect x="3" y="5" width="18" height="14" rx="1.5" stroke-dasharray="3 2"/><path d="M12 9v6M9 12h6"/>'),
    expand: P('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    list: P('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
    legend: P('<circle cx="6" cy="7" r="2"/><rect x="4" y="15" width="4" height="4"/><path d="M11 7h9M11 17h9"/>'),
    stop: P('<rect x="6" y="6" width="12" height="12" rx="1.5"/>'),
    investigate: P('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M10.5 7.5v6M7.5 10.5h6"/>'),
    link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    split: P('<path d="M6 3v6a6 6 0 0 0 6 6h0a6 6 0 0 1 6 6M18 3v6"/><path d="M15 6l3-3 3 3M3 6l3-3 3 3"/>'),
    merge: P('<path d="M6 3v4a5 5 0 0 0 5 5h2a5 5 0 0 1 5 5v4M18 3v4a5 5 0 0 1-3 4.6"/>'),
    explorer: P('<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    bell: P('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    ask: P('<path d="M4 5h16v11H9l-5 4z"/><path d="M10 9.5a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.2M12 14.2h.01"/>'),
    warn: P('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
    sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    trash: P('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>'),
    plus: P('<path d="M12 5v14M5 12h14"/>'),
    edit: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    print: P('<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>'),
    cmd: P('<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>')
  };
  D.LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M15 54V29a17 17 0 0 1 34 0v25" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M21 54V30a11 11 0 0 1 22 0v24" fill="none" stroke="#627F64" stroke-width="1.6"/><path d="M29 9.6h6l-1 5.4h-4z" fill="#C4AD78"/><path d="M32 20l4.2 13L32 46l-4.2-13z" fill="#98A39A"/><path d="M32 20l4.2 13h-8.4z" fill="#C4AD78"/><circle cx="32" cy="33" r="2" fill="#101411" stroke="currentColor" stroke-width="1"/><path d="M11 54h42" stroke="#C4AD78" stroke-width="2.4" stroke-linecap="round"/></svg>';

  /* Marker glyph as inline SVG (list + legend). Shapes match the map icons. */
  D.SHAPES = {
    circle: '<circle cx="12" cy="12" r="10"/>',
    diamond: '<path d="M12 1.5L22.5 12 12 22.5 1.5 12z"/>',
    square: '<rect x="2.5" y="2.5" width="19" height="19" rx="2"/>',
    roundsquare: '<rect x="2" y="2" width="20" height="20" rx="7"/>',
    ring: '<circle cx="12" cy="12" r="9.2" fill="#1B211C" stroke-width="2.4"/>',
    triangle: '<path d="M12 1.8l10.6 19.4H1.4z"/>'
  };
  D.markerSvg = (marker, cat, cls) => {
    const m = R.status.MARKERS[marker] || R.status.MARKERS.record;
    const c = R.taxonomy.byId[cat] || R.taxonomy.byId.heritage;
    const ring = m.shape === 'ring';
    const tf = m.shape === 'triangle' ? 'translate(7.5 9.4) scale(.38)' : 'translate(6.6 6.6) scale(.45)';
    return '<svg class="' + (cls || 'mk') + '" viewBox="0 0 24 24" aria-hidden="true"><g fill="' + (ring ? '#1B211C' : m.color) + '" stroke="' + (ring ? m.color : '#101411') + '" stroke-width="' + (ring ? 2.4 : 1) + '">' + D.SHAPES[m.shape] + '</g><g transform="' + tf + '"><path d="' + c.icon + '" fill="' + (ring ? m.color : '#101411') + '" fill-rule="evenodd"/></g></svg>';
  };

  D.confClass = (c) => ({ 'Strong evidence': 'strong', 'Moderate evidence': 'moderate', 'Limited evidence': 'limited', 'Conflicting evidence': 'conflict', 'Insufficient information': 'none', 'Outdated information': 'old' })[c] || 'none';
  D.confPill = (c, prefix) => '<span class="pill ' + D.confClass(c) + '" title="' + esc((prefix ? prefix + ': ' : '') + c) + '">' + esc(c) + '</span>';

  D.toast = (msg, kind, ms) => {
    const box = D.$('#toasts');
    const t = document.createElement('div');
    t.className = 'toast' + (kind ? ' ' + kind : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    box.appendChild(t);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => t.remove(), ms || 4200);
  };

  /* Accessible modal. content: HTML string; returns { el, close }. */
  D.dialog = (title, bodyHtml, footerHtml, onClose) => {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><header><h2>' + esc(title) + '</h2><button class="icon-btn" data-close aria-label="Close">' + D.ICON.close + '</button></header><div class="body">' + bodyHtml + '</div>' + (footerHtml ? '<footer>' + footerHtml + '</footer>' : '') + '</div>';
    const prev = document.activeElement;
    const close = (v) => { scrim.remove(); document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); if (onClose) onClose(v); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Tab') {
        const f = D.$$('button, [href], input, select, textarea', scrim).filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim) close(); });
    scrim.querySelector('[data-close]').addEventListener('click', () => close());
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(scrim);
    const first = scrim.querySelector('.body button, .body input, .body select, .body textarea, footer button');
    (first || scrim.querySelector('[data-close]')).focus();
    return { el: scrim, close };
  };

  /* Downloads work in the local app; copying is offered as the alternative. */
  D.download = (filename, text, mime) => {
    if (R.desktop && R.desktop.active) {
      R.desktop.saveExport(filename, text).then((p) => D.toast('Saved to ' + p, '', 6000)).catch((e) => D.toast('Could not save: ' + e, 'err'));
      return true;
    }
    try {
      const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return true;
    } catch (e) { return false; }
  };
  D.copy = async (text) => { try { await navigator.clipboard.writeText(text); D.toast('Copied to clipboard'); return true; } catch (e) { D.toast('Copy was refused by the browser', 'warn'); return false; } };
  D.openPrint = (html) => {
    if (R.desktop && R.desktop.active) {
      R.desktop.saveExport('RELIC report ' + new Date().toISOString().slice(0, 10) + '.html', html).then((p) => { D.toast('Report saved to ' + p + '. Opening it so you can print or save as PDF.', '', 7000); R.desktop.invoke('plugin:opener|open_path', { path: p }).catch(() => {}); }).catch((e) => D.toast('Could not save: ' + e, 'err'));
      return true;
    }
    const w = window.open('', '_blank');
    if (!w) { D.toast('The print window was blocked. Use “Download HTML” and print from your browser.', 'warn', 6000); return false; }
    w.document.open(); w.document.write(html); w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* user can print manually */ } }, 400);
    return true;
  };
  D.safeFile = (s) => String(s || 'relic').replace(/[^A-Za-z0-9 _.-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'relic';
  D.ago = (iso) => {
    if (!iso) return '';
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  R.dom = D;
})(globalThis.RELIC = globalThis.RELIC || {});
