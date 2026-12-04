/* RELIC private media store (journal photos and videos) in IndexedDB.
   Stays on this device. Falls back to memory (lost on close) if IndexedDB is unavailable. */
(function (R) {
  'use strict';
  const M = { persistent: true };
  const mem = new Map();
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res) => {
    try {
      const req = indexedDB.open('relic-media', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => res(req.result);
      req.onerror = () => { M.persistent = false; res(null); };
    } catch (e) { M.persistent = false; res(null); }
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    if (!db) return fn(null);
    return new Promise((res, rej) => {
      const t = db.transaction('files', mode), s = t.objectStore('files');
      const r = fn(s);
      t.oncomplete = () => res(r && r.result !== undefined ? r.result : r);
      t.onerror = () => rej(t.error);
    });
  };
  M.put = async (blob, meta) => {
    const id = R.util.uid('media');
    const rec = { id, blob, type: blob.type, size: blob.size, name: (meta && meta.name) || id, addedAt: new Date().toISOString() };
    const db = await open();
    if (!db) { mem.set(id, rec); return id; }
    await tx('readwrite', (s) => s.put(rec, id));
    return id;
  };
  M.get = async (id) => {
    const db = await open();
    if (!db) return mem.get(id) || null;
    return tx('readonly', (s) => s.get(id));
  };
  M.remove = async (id) => { const db = await open(); if (!db) { mem.delete(id); return; } await tx('readwrite', (s) => s.delete(id)); };
  const urls = new Map();
  M.url = async (id) => {
    if (urls.has(id)) return urls.get(id);
    const r = await M.get(id);
    if (!r) return null;
    const u = URL.createObjectURL(r.blob); urls.set(id, u); return u;
  };
  /* Re-encode an image through a canvas: the copy carries no EXIF, so no GPS location. */
  M.strippedCopy = async (id, maxSide) => {
    const r = await M.get(id);
    if (!r || !/^image\//.test(r.type)) return null;
    const bmp = await createImageBitmap(r.blob);
    const scale = maxSide ? Math.min(1, maxSide / Math.max(bmp.width, bmp.height)) : 1;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.92));
  };
  R.media = M;
})(globalThis.RELIC = globalThis.RELIC || {});
