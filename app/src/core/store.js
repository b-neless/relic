/* RELIC local storage. Versioned, migrated with a backup, private by default.
   In this browser build data lives in localStorage on this device only.
   The desktop build will move this to SQLite (see docs/ARCHITECTURE.md). */
(function (R) {
  'use strict';
  const KEY = 'relic.v1';
  const SNAP = 'relic.v1.snapshot';
  const SCHEMA = 1;
  const memory = {};
  const ls = (() => { try { const t = '__relic_t'; globalThis.localStorage.setItem(t, '1'); globalThis.localStorage.removeItem(t); return globalThis.localStorage; } catch (e) { return null; } })();
  const get = (k) => { try { return ls ? ls.getItem(k) : memory[k] || null; } catch (e) { return memory[k] || null; } };
  const set = (k, v) => {
    let ok;
    try { if (ls) ls.setItem(k, v); else memory[k] = v; ok = true; } catch (e) { memory[k] = v; ok = false; }
    if (St && St.mirror) St.mirror(k, v); // desktop: durable SQLite copy
    return ok;
  };
  let St = null;

  const blank = () => ({
    schema: SCHEMA, createdAt: new Date().toISOString(),
    settings: { units: 'mi', mapStyle: 'relic-dark', density: 'comfortable', reducedMotion: false, sidebarCollapsed: false, maptilerKey: '', defaultRadius: 5, defaultMode: 'quick', disabledSources: [], nlsLayer: 'uk-osgb10k1888' },
    library: {}, collections: {}, recent: [], searches: [], overrides: { merges: [], splits: [] }, filterPresets: {}, lastSession: null,
    journal: [], permissions: [], plans: [], events: [], watches: [], corrections: [], feed: []
  });

  const migrate = (d) => {
    if (!d || typeof d !== 'object') return blank();
    if (d.schema === SCHEMA) { const b = blank(); d.settings = Object.assign(b.settings, d.settings || {}); for (const k of Object.keys(b)) if (d[k] == null) d[k] = b[k]; return d; }
    set('relic.backup.' + Date.now(), JSON.stringify(d)); // keep a copy before any upgrade
    if (St && St.backupHook) St.backupHook();
    return Object.assign(blank(), d, { schema: SCHEMA });
  };

  let data = (() => { try { return migrate(JSON.parse(get(KEY) || 'null')); } catch (e) { return blank(); } })();
  const listeners = [];
  const save = () => { const ok = set(KEY, JSON.stringify(data)); listeners.forEach((f) => f(data)); return ok; };

  St = {
    persistent: !!ls,
    reload: () => { try { data = migrate(JSON.parse(get(KEY) || 'null')); } catch (e) { /* keep current */ } listeners.forEach((f) => f(data)); return data; },
    saveQuiet: () => { set(KEY, JSON.stringify(data)); },
    /* API keys: Windows Credential Manager in the desktop app; this device's local storage in the browser build. */
    secret: (name, value) => {
      const D = R.desktop && R.desktop.active ? R.desktop : null;
      if (value === undefined) return D ? D.getSecret(name) : (data.settings[name + 'Key'] || '');
      if (D) return D.setSecret(name, value);
      data.settings[name + 'Key'] = value; save(); return Promise.resolve();
    },
    data: () => data,
    on: (f) => listeners.push(f),
    save,
    setting: (k, v) => { if (v === undefined) return data.settings[k]; data.settings[k] = v; save(); return v; },

    /* Library items keep a snapshot of the dossier at save time. */
    isSaved: (id) => !!data.library[id],
    saveItem: (entity, extra) => {
      const prev = data.library[entity.id] || {};
      data.library[entity.id] = Object.assign({ id: entity.id, savedAt: new Date().toISOString(), notes: '', tags: [] }, prev, { snapshot: St.snapshotOf(entity), updatedAt: new Date().toISOString() }, extra || {});
      save(); return data.library[entity.id];
    },
    removeItem: (id) => { delete data.library[id]; Object.values(data.collections).forEach((c) => { c.items = c.items.filter((x) => x !== id); }); save(); },
    updateItem: (id, patch) => { if (data.library[id]) { Object.assign(data.library[id], patch, { updatedAt: new Date().toISOString() }); save(); } },
    snapshotOf: (e) => JSON.parse(JSON.stringify({
      id: e.id, name: e.name, altNames: e.altNames, kind: e.kind, lat: e.lat, lon: e.lon, precision: e.precision, categories: e.categories,
      ids: e.ids, records: e.records, associations: e.associations, claims: e.claims, events: e.events, designations: e.designations, links: e.links,
      wikipedia: e.wikipedia, image: e.image, description: e.description, status: { key: e.status.key, label: e.status.label, confidence: e.status.confidence, note: e.status.note },
      access: { key: e.access.key, label: e.access.label, confidence: e.access.confidence, note: e.access.note }, assessments: e.assessments,
      marker: e.marker, sensitivity: e.sensitivity, related: e.related, articles: e.articles, nation: e.nation, area: e.area, rank: e.rank, earliestYear: e.earliestYear, base: e.base, flags: e.flags
    })),

    /* Add a parsed collection file (see core/share.js). Existing saved places are never overwritten. */
    importCollection: (parsed, fileName) => {
      const at = new Date().toISOString(); let added = 0, existing = 0;
      const id = R.util.uid('col');
      const col = { id, name: parsed.collection.name, description: parsed.collection.description, color: parsed.collection.color, items: [], notes: parsed.collection.notes || '', tags: [], createdAt: at, private: true, importedFrom: fileName || 'file', importedAt: at };
      for (const it of parsed.items) {
        const sid = it.snapshot.id;
        if (data.library[sid]) existing++;
        else { data.library[sid] = { id: sid, savedAt: at, updatedAt: at, notes: it.notes || '', tags: it.tags || [], snapshot: it.snapshot, importedFrom: fileName || 'file', importedAt: at }; added++; }
        if (!col.items.includes(sid)) col.items.push(sid);
      }
      data.collections[id] = col; save();
      return { collection: col, added, existing };
    },
    createCollection: (name, desc, color) => {
      const id = R.util.uid('col');
      data.collections[id] = { id, name: name || 'Untitled collection', description: desc || '', color: color || '#C4AD78', items: [], notes: '', tags: [], createdAt: new Date().toISOString(), private: true };
      save(); return data.collections[id];
    },
    updateCollection: (id, patch) => { if (data.collections[id]) { Object.assign(data.collections[id], patch); save(); } },
    deleteCollection: (id) => { delete data.collections[id]; save(); },
    addToCollection: (cid, eid) => { const c = data.collections[cid]; if (c && !c.items.includes(eid)) { c.items.push(eid); save(); } },
    removeFromCollection: (cid, eid) => { const c = data.collections[cid]; if (c) { c.items = c.items.filter((x) => x !== eid); save(); } },

    /* Explorer records (journal, permissions, plans, events, watches, corrections). */
    list: (k) => data[k] || [],
    upsert: (k, rec) => {
      const arr = data[k] = data[k] || [];
      rec.updatedAt = new Date().toISOString(); if (!rec.createdAt) rec.createdAt = rec.updatedAt;
      const i = arr.findIndex((x) => x.id === rec.id);
      if (i >= 0) arr[i] = rec; else arr.unshift(rec);
      save(); return rec;
    },
    removeFrom: (k, id) => { data[k] = (data[k] || []).filter((x) => x.id !== id); save(); },
    addFeed: (item) => { data.feed = [Object.assign({ id: R.util.uid('feed'), at: new Date().toISOString(), read: false }, item)].concat(data.feed || []).slice(0, 200); save(); },
    touchRecent: (e) => { data.recent = [{ id: e.id, name: e.name, at: new Date().toISOString(), marker: e.marker, cat: e.categories[0] }].concat(data.recent.filter((r) => r.id !== e.id)).slice(0, 30); save(); },
    addSearch: (s) => { data.searches = [s].concat(data.searches.filter((x) => x.label !== s.label || x.radiusKm !== s.radiusKm)).slice(0, 20); save(); },
    setOverrides: (o) => { data.overrides = o; save(); },
    setSession: (s) => { data.lastSession = Object.assign({ at: new Date().toISOString() }, s); save(); },

    /* The last research result is cached so reopening shows it, clearly marked as cached. */
    saveSnapshot: (snap) => set(SNAP, JSON.stringify(snap)),
    loadSnapshot: () => { try { return JSON.parse(get(SNAP) || 'null'); } catch (e) { return null; } },

    exportAll: () => JSON.stringify({ exportedAt: new Date().toISOString(), app: 'RELIC', schema: SCHEMA, data }, null, 2),
    importAll: (json) => {
      const parsed = JSON.parse(json);
      if (!parsed || parsed.app !== 'RELIC' || !parsed.data) throw new Error('Not a RELIC export file');
      set('relic.backup.' + Date.now(), JSON.stringify(data));
      if (St.backupHook) St.backupHook();
      data = migrate(parsed.data); save(); return data;
    },
    clearAll: () => { set('relic.backup.' + Date.now(), JSON.stringify(data)); if (St.backupHook) St.backupHook(); data = blank(); save(); set(SNAP, 'null'); },
    usageBytes: () => { try { return (get(KEY) || '').length + (get(SNAP) || '').length; } catch (e) { return 0; } }
  };
  R.store = St;
})(globalThis.RELIC = globalThis.RELIC || {});
