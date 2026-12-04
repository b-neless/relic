/* RELIC collection sharing by file (pure). Files are plain JSON the recipient imports.
   Private notes and tags are left out unless the sender chooses to include them.
   Imported files are untrusted: validated, size-limited, re-checked by the safety rules,
   and kept labelled as imported. Nothing is uploaded anywhere. */
(function (R) {
  'use strict';
  const SH = {};
  SH.KIND = 'relic-collection';
  SH.VERSION = 1;
  SH.MAX_ITEMS = 2000;
  SH.MAX_BYTES = 15 * 1024 * 1024;

  SH.build = (col, items, opts) => {
    const o = opts || {};
    return JSON.stringify({
      app: 'RELIC', kind: SH.KIND, version: SH.VERSION, exportedAt: (o.now || new Date()).toISOString(),
      notice: 'Shared from RELIC. Records are as retrieved on the dates shown and may be out of date. Status and history are never permission to visit.',
      collection: { name: col.name, description: col.description || '', color: col.color || '#C4AD78', notes: o.includeNotes ? (col.notes || '') : '' },
      items: items.map((i) => ({ snapshot: i.snapshot, savedAt: i.savedAt, notes: o.includeNotes ? (i.notes || '') : '', tags: o.includeNotes ? (i.tags || []) : [] }))
    }, null, 1);
  };

  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  SH.parse = (text) => {
    if (typeof text !== 'string' || text.length > SH.MAX_BYTES) throw new Error('File is empty or larger than 15 MB.');
    let j;
    try { j = JSON.parse(text); } catch (e) { throw new Error('Not a valid RELIC collection file (not JSON).'); }
    if (!j || j.app !== 'RELIC' || j.kind !== SH.KIND) throw new Error('Not a RELIC collection file.');
    if (j.version > SH.VERSION) throw new Error('This collection was made by a newer version of RELIC.');
    if (!Array.isArray(j.items) || j.items.length > SH.MAX_ITEMS) throw new Error('The file has no items or too many (limit ' + SH.MAX_ITEMS + ').');
    const col = j.collection || {};
    const out = { collection: { name: str(col.name, 120) || 'Imported collection', description: str(col.description, 2000), color: /^#[0-9a-f]{6}$/i.test(col.color || '') ? col.color : '#C4AD78', notes: str(col.notes, 20000) }, items: [], skipped: { invalid: 0, outsideUK: 0, withheld: 0 }, generalised: 0, exportedAt: str(j.exportedAt, 40) };
    for (const it of j.items) {
      const s = it && it.snapshot;
      if (!s || typeof s.id !== 'string' || typeof s.name !== 'string' || typeof s.lat !== 'number' || typeof s.lon !== 'number' || !s.status || !s.access) { out.skipped.invalid++; continue; }
      if (!R.geo.inUK(s.lat, s.lon)) { out.skipped.outsideUK++; continue; }
      const snap = JSON.parse(JSON.stringify(s));
      snap.name = str(snap.name, 300);
      snap.records = Array.isArray(snap.records) ? snap.records : [];
      snap.links = Array.isArray(snap.links) ? snap.links.filter((l) => l && (!l.url || /^https:\/\//i.test(l.url))) : [];
      snap.records.forEach((r) => { if (r.url && !/^https?:\/\//i.test(r.url)) r.url = null; });
      snap.categories = Array.isArray(snap.categories) && snap.categories.length ? snap.categories : ['heritage'];
      snap.altNames = Array.isArray(snap.altNames) ? snap.altNames : [];
      snap.claims = Array.isArray(snap.claims) ? snap.claims : []; snap.events = Array.isArray(snap.events) ? snap.events : [];
      snap.designations = Array.isArray(snap.designations) ? snap.designations : []; snap.base = snap.base || {}; snap.flags = snap.flags || {};
      const r = R.safety.apply([snap]);
      if (!r.kept.length) { out.skipped.withheld++; continue; }
      if (r.kept[0].precision === 'generalised') out.generalised++;
      out.items.push({ snapshot: r.kept[0], notes: str(it.notes, 20000), tags: Array.isArray(it.tags) ? it.tags.filter((t) => typeof t === 'string').slice(0, 30).map((t) => t.slice(0, 60)) : [], savedAt: str(it.savedAt, 40) });
    }
    return out;
  };
  R.share = SH;
})(globalThis.RELIC = globalThis.RELIC || {});
