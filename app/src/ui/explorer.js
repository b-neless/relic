/* RELIC Explorer workspace: Journal, Permissions, Plans (authorised destinations only),
   Events and a Calendar. Everything is private and stays on this device. */
(function (R) {
  'use strict';
  const XU = { tab: 'journal', month: null, openPlan: null, day: null };
  const D = () => R.dom, U = () => R.util, esc = (s) => R.util.esc(s), A = () => R.app, E = () => R.explorer, St = () => R.store;
  const $ = (s) => document.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const localDate = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const fmtDay = (iso) => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'No date';
  const list = (k) => St().list(k);
  const units = () => St().setting('units') || 'mi';
  const dist = (km) => units() === 'mi' ? (km * 0.621371).toFixed(1) + ' mi' : km.toFixed(1) + ' km';

  /* Places the user can link to: saved library items and the current results. */
  XU.places = () => {
    const m = new Map();
    Object.values(St().data().library).forEach((i) => m.set(i.id, i.snapshot));
    ((A() && A().state.entities) || []).forEach((e) => { if (!m.has(e.id)) m.set(e.id, e); });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  };
  XU.place = (id) => id ? (A().findEntity(id) || null) : null;
  const placeOptions = (sel, filter) => '<option value="">— Not linked to a RELIC place —</option>' + XU.places().filter(filter || (() => true)).map((e) => '<option value="' + esc(e.id) + '"' + (e.id === sel ? ' selected' : '') + '>' + esc(e.name) + (e.area ? ' · ' + esc(e.area) : '') + '</option>').join('');
  const placeName = (r) => (r.entityId && XU.place(r.entityId) ? XU.place(r.entityId).name : r.placeName) || 'Unlinked place';
  const hydrate = (root) => root.querySelectorAll('img[data-media]').forEach(async (img) => { const u = await R.media.url(img.dataset.media); if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('span'), { className: 'small muted', textContent: 'Missing file' })); });
  const val = (root, sel) => { const x = root.querySelector(sel); return x ? x.value.trim() : ''; };

  /* ---------- workspace ---------- */
  XU.render = () => {
    const tabs = [['journal', 'Journal'], ['permissions', 'Permissions'], ['plans', 'Plans'], ['events', 'Events'], ['calendar', 'Calendar']];
    $('#view-explorer').innerHTML = '<div class="page"><h1>Explorer</h1><p class="muted">Your visit journal, permissions, plans and events. Private, on this device only. RELIC plans visits only to places with evidenced public access, your recorded written permission, or an official open day.</p>' +
      '<div class="tabs xtabs" role="tablist">' + tabs.map(([k, l]) => '<button class="tab" role="tab" data-xtab="' + k + '" aria-selected="' + (XU.tab === k) + '">' + l + '</button>').join('') + '</div><div id="xbody"></div></div>';
    document.querySelectorAll('[data-xtab]').forEach((b) => b.addEventListener('click', () => { XU.tab = b.dataset.xtab; XU.render(); }));
    XU[XU.tab]($('#xbody'));
  };

  /* ---------- Journal ---------- */
  XU.journal = (el) => {
    const items = list('journal').slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    let h = '<div class="toolbar"><button class="btn primary sm" data-x="new">' + D().ICON.plus + ' New journal entry</button><span class="small muted">' + (R.media.persistent ? 'Photos are kept privately in this app\'s storage on this device.' : '<b>This browser is blocking private storage, so photos last only until you close RELIC.</b>') + '</span></div>';
    if (!items.length) h += '<div class="empty"><h3>No journal entries yet</h3><p>Record legitimate visits: what you saw, the conditions, and your photographs. Location data inside photos is detected and removed from anything you export.</p></div>';
    let month = '';
    items.forEach((j) => {
      const m = (j.date || '').slice(0, 7);
      if (m !== month) { month = m; h += '<div class="sec">' + (m ? new Date(m + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'Undated') + '</div>'; }
      const pics = (j.photos || []).filter((p) => /^image\//.test(p.type)).slice(0, 5);
      h += '<button class="jcard" data-j="' + esc(j.id) + '"><span class="jdate">' + esc(fmtDay(j.date)) + '</span><span class="jt">' + esc(j.title || 'Untitled visit') + '</span><span class="small muted">' + esc(placeName(j)) + ((j.photos || []).length ? ' · ' + j.photos.length + ' file' + (j.photos.length === 1 ? '' : 's') : '') + '</span>' +
        (pics.length ? '<span class="thumbs">' + pics.map((p) => '<img data-media="' + esc(p.mediaId) + '" alt="' + esc(p.caption || p.name) + '">').join('') + '</span>' : '') +
        (j.notes ? '<span class="small jn">' + esc(j.notes.slice(0, 220)) + (j.notes.length > 220 ? '…' : '') + '</span>' : '') + '</button>';
    });
    el.innerHTML = h;
    hydrate(el);
    el.querySelector('[data-x="new"]').addEventListener('click', () => XU.journalDialog(null));
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => XU.journalDialog(list('journal').find((j) => j.id === b.dataset.j))));
  };

  XU.journalDialog = (existing, entity) => {
    const j = existing ? JSON.parse(JSON.stringify(existing)) : { id: U().uid('jrnl'), date: localDate(), title: '', entityId: entity ? entity.id : '', placeName: entity ? entity.name : '', notes: '', conditions: '', photos: [], compare: null };
    const body = () => '<div class="field"><label for="jt">Title</label><input type="text" id="jt" value="' + esc(j.title) + '" placeholder="e.g. Open day at the old pumping station"></div>' +
      '<div class="row2"><div class="field"><label for="jd">Date of visit</label><input type="date" id="jd" value="' + esc(j.date || '') + '"></div><div class="field"><label for="jp">Place</label><select id="jp">' + placeOptions(j.entityId) + '</select></div></div>' +
      '<div class="field"><label for="jc">Conditions you observed</label><input type="text" id="jc" value="' + esc(j.conditions || '') + '" placeholder="Weather, light, access arrangements"></div>' +
      '<div class="field"><label for="jn">Notes</label><textarea id="jn" style="min-height:120px">' + esc(j.notes || '') + '</textarea></div>' +
      '<div class="sec">Photographs and video</div><div id="jph">' + photosHtml(j) + '</div>' +
      '<div class="toolbar"><label class="btn sm">' + D().ICON.plus + ' Add files<input type="file" id="jf" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" multiple hidden></label><span class="small muted">Up to 40 MB each. Originals stay on this device.</span></div>' +
      (comparable(j).length >= 2 ? '<div class="sec">Before and after</div><div class="row2"><div class="field"><label for="jcb">Before</label><select id="jcb">' + compareOpts(j, j.compare && j.compare.before) + '</select></div><div class="field"><label for="jca">After</label><select id="jca">' + compareOpts(j, j.compare && j.compare.after) + '</select></div></div><div id="jcmp"></div>' : '');
    const foot = '<button class="btn primary" data-x="save">Save entry</button>' + (existing ? '<button class="btn" data-x="export">' + D().ICON.export + ' Export without location data</button><button class="btn ghost" data-x="del">Delete</button>' : '') + '<button class="btn ghost" data-close-btn>Cancel</button>';
    const dlg = D().dialog(existing ? 'Journal entry' : 'New journal entry', body(), foot);
    const root = dlg.el;
    root.querySelector('.dialog').classList.add('wide');
    const collect = () => {
      j.title = val(root, '#jt'); j.date = val(root, '#jd'); j.entityId = val(root, '#jp'); j.conditions = val(root, '#jc'); j.notes = root.querySelector('#jn').value;
      const p = XU.place(j.entityId); if (p) j.placeName = p.name;
      root.querySelectorAll('[data-cap]').forEach((i) => { const ph = j.photos.find((x) => x.mediaId === i.dataset.cap); if (ph) ph.caption = i.value; });
      root.querySelectorAll('[data-credit]').forEach((i) => { const ph = j.photos.find((x) => x.mediaId === i.dataset.credit); if (ph) ph.credit = i.value; });
      const b = root.querySelector('#jcb'), a = root.querySelector('#jca');
      j.compare = b && a && b.value && a.value && b.value !== a.value ? { before: b.value, after: a.value } : null;
    };
    const refresh = () => { collect(); root.querySelector('.body').innerHTML = body(); bind(); };
    const bind = () => {
      hydrate(root);
      root.querySelector('#jf').addEventListener('change', async (ev) => {
        const files = [...ev.target.files];
        for (const f of files) {
          if (f.size > 40e6) { D().toast(f.name + ' is larger than 40 MB and was not added.', 'warn'); continue; }
          const buf = await f.arrayBuffer();
          const exif = /jpe?g/i.test(f.type) ? E().readExif(buf) : null;
          const mediaId = await R.media.put(new Blob([buf], { type: f.type }), { name: f.name });
          j.photos.push({ mediaId, name: f.name, type: f.type, size: f.size, caption: '', credit: '', exif: exif || null });
          if (exif && exif.hasGps) D().toast(f.name + ' contains GPS location data. It stays private on this device and is removed from exports.', 'warn', 7000);
          const xd = E().exifDate(exif);
          if (xd && !existing && !j.dateFromPhoto) { root.querySelector('#jd').value = xd; j.dateFromPhoto = true; }
        }
        refresh();
      });
      root.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', async () => { collect(); j.photos = j.photos.filter((p) => p.mediaId !== b.dataset.rm); j.removed = (j.removed || []).concat(b.dataset.rm); refresh(); }));
      const cmp = () => { const b = root.querySelector('#jcb'), a = root.querySelector('#jca'), host = root.querySelector('#jcmp'); if (!b || !host) return; host.innerHTML = b.value && a.value && b.value !== a.value ? compareHtml(j, b.value, a.value) : '<p class="small muted">Choose two different photographs.</p>'; bindCompare(host); hydrate(host); };
      ['#jcb', '#jca'].forEach((s) => { const x = root.querySelector(s); if (x) x.addEventListener('change', cmp); });
      cmp();
    };
    bind();
    root.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    root.querySelector('[data-x="save"]').addEventListener('click', async () => {
      collect();
      if (!j.title && !j.notes && !j.photos.length) { D().toast('Add a title, notes or a photograph first.', 'warn'); return; }
      for (const id of j.removed || []) await R.media.remove(id);
      delete j.removed; delete j.dateFromPhoto;
      St().upsert('journal', j); dlg.close(); D().toast('Journal entry saved'); XU.feed('journal', 'Journal: ' + (j.title || placeName(j)));
      if ($('#view-explorer') && !$('#view-explorer').hidden) XU.render();
    });
    const ex = root.querySelector('[data-x="export"]'); if (ex) ex.addEventListener('click', () => { collect(); XU.exportEntry(j); });
    const del = root.querySelector('[data-x="del"]'); if (del) del.addEventListener('click', async () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Delete entry and its files permanently?'; return; }
      for (const p of j.photos) await R.media.remove(p.mediaId);
      St().removeFrom('journal', j.id); dlg.close(); D().toast('Entry deleted'); XU.render();
    });
  };
  const comparable = (j) => (j.photos || []).filter((p) => /^image\//.test(p.type));
  const compareOpts = (j, sel) => '<option value="">Choose…</option>' + comparable(j).map((p, i) => '<option value="' + esc(p.mediaId) + '"' + (p.mediaId === sel ? ' selected' : '') + '>' + esc((i + 1) + '. ' + (p.caption || p.name)) + '</option>').join('');
  const compareHtml = (j, b, a) => {
    const pb = j.photos.find((p) => p.mediaId === b), pa = j.photos.find((p) => p.mediaId === a);
    return '<div class="compare" style="--pos:50%"><img data-media="' + esc(a) + '" alt="After: ' + esc(pa.caption || pa.name) + '"><div class="cb"><img data-media="' + esc(b) + '" alt="Before: ' + esc(pb.caption || pb.name) + '"></div><span class="cl l">Before</span><span class="cl r">After</span></div><input type="range" class="crange" min="0" max="100" value="50" aria-label="Compare before and after">' +
      '<p class="small muted">' + esc((pb.credit ? 'Before: ' + pb.credit + '. ' : '') + (pa.credit ? 'After: ' + pa.credit + '.' : '')) + '</p>';
  };
  const bindCompare = (host) => { const r = host.querySelector('.crange'), c = host.querySelector('.compare'); if (r && c) r.addEventListener('input', () => c.style.setProperty('--pos', r.value + '%')); };
  const photosHtml = (j) => (j.photos || []).length ? '<div class="phgrid">' + j.photos.map((p) => {
    const img = /^image\//.test(p.type), x = p.exif || {};
    return '<div class="ph">' + (img ? '<img data-media="' + esc(p.mediaId) + '" alt="' + esc(p.caption || p.name) + '">' : '<span class="vid">' + D().ICON.time + ' Video</span>') +
      '<div class="small"><b>' + esc(p.name) + '</b> · ' + (p.size / 1e6).toFixed(1) + ' MB' + (E().cameraSummary(x) ? '<br><span class="muted">' + esc(E().cameraSummary(x)) + '</span>' : '') + (x.dateTime ? '<br><span class="muted">Taken ' + esc(x.dateTime) + '</span>' : '') +
      (x.hasGps ? '<br><span class="pill conflict">Contains GPS location · removed on export</span>' : '') + (!img ? '<br><span class="muted">Videos are kept privately and are not included in exports, because RELIC cannot remove their location metadata.</span>' : '') + '</div>' +
      '<input type="text" data-cap="' + esc(p.mediaId) + '" value="' + esc(p.caption || '') + '" placeholder="Caption" aria-label="Caption for ' + esc(p.name) + '">' +
      '<input type="text" data-credit="' + esc(p.mediaId) + '" value="' + esc(p.credit || '') + '" placeholder="Credit or source (if not your photo)" aria-label="Credit for ' + esc(p.name) + '">' +
      '<button class="btn sm ghost" data-rm="' + esc(p.mediaId) + '">Remove</button></div>';
  }).join('') + '</div>' : '<p class="small muted">No files yet.</p>';

  /* Export: images are re-encoded, so the copy carries no EXIF/GPS. Videos are left out. */
  XU.exportEntry = async (j) => {
    D().toast('Preparing export without location data…');
    const imgs = [];
    for (const p of comparable(j)) {
      const blob = await R.media.strippedCopy(p.mediaId, 1800);
      if (!blob) continue;
      const url = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      imgs.push('<figure><img src="' + url + '" alt="' + esc(p.caption || '') + '"><figcaption>' + esc(p.caption || '') + (p.credit ? ' · ' + esc(p.credit) : '') + '</figcaption></figure>');
    }
    const videos = (j.photos || []).length - comparable(j).length;
    const html = '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>' + esc(j.title || 'RELIC journal entry') + '</title><style>body{font:15px/1.55 Georgia,serif;max-width:860px;margin:32px auto;padding:0 20px;color:#1d1d1b}h1{font-weight:500}figure{margin:18px 0}img{max-width:100%;height:auto}figcaption{font:13px system-ui;color:#555}.m{font:13px system-ui;color:#555}</style></head><body>' +
      '<h1>' + esc(j.title || 'Journal entry') + '</h1><p class="m">' + esc(fmtDay(j.date)) + ' · ' + esc(placeName(j)) + (j.conditions ? ' · ' + esc(j.conditions) : '') + '</p>' +
      (j.notes ? '<p>' + esc(j.notes).replace(/\n/g, '<br>') + '</p>' : '') + imgs.join('') +
      '<p class="m">Exported from RELIC on ' + esc(new Date().toLocaleDateString('en-GB')) + '. Photographs were re-encoded to remove camera metadata, including any GPS location.' + (videos ? ' ' + videos + ' video file(s) were not included.' : '') + '</p></body></html>';
    D().download(D().safeFile('RELIC journal ' + (j.date || '') + ' ' + (j.title || '')) + '.html', html, 'text/html;charset=utf-8');
  };

  /* ---------- Permissions ---------- */
  const STATUS_CLASS = { granted: 'strong', requested: 'limited', awaiting: 'limited', refused: 'conflict', expired: 'old' };
  XU.permissions = (el) => {
    const t = localDate();
    const items = list('permissions').slice().sort((a, b) => (b.requestedOn || '').localeCompare(a.requestedOn || ''));
    let h = '<div class="toolbar"><button class="btn primary sm" data-x="new">' + D().ICON.plus + ' Record a permission</button><span class="small muted">Keep a record of who you asked, what they allowed and until when. RELIC never contacts anyone for you.</span></div>';
    if (!items.length) h += '<div class="empty"><h3>No permissions recorded</h3><p>When an owner or manager gives you written permission, record its scope and dates here. Plans can then include that place on the permitted dates.</p></div>';
    h += items.map((p) => {
      const s = E().permissionStatus(p, t);
      const soon = s === 'granted' && p.validUntil && (new Date(p.validUntil) - new Date(t)) / 864e5 <= 14;
      return '<div class="rec perm"><div class="rt"><b>' + esc(placeName(p)) + '</b><span class="pill ' + (STATUS_CLASS[s] || 'none') + '">' + esc(E().PERMISSION_STATES[s] || s) + '</span>' + (soon ? '<span class="pill limited">Expires ' + esc(fmtDay(p.validUntil)) + '</span>' : '') + '<span style="flex:1"></span><button class="btn sm" data-edit="' + esc(p.id) + '">Edit</button></div>' +
        '<dl class="facts"><dt>From</dt><dd>' + esc(p.owner || 'Not recorded') + (p.method ? '<small>Asked by ' + esc(p.method) + (p.requestedOn ? ' on ' + esc(fmtDay(p.requestedOn)) : '') + '</small>' : '') + '</dd>' +
        '<dt>Valid</dt><dd>' + (p.validFrom || p.validUntil ? esc((p.validFrom ? fmtDay(p.validFrom) : 'open') + ' to ' + (p.validUntil ? fmtDay(p.validUntil) : 'no end date recorded')) : '<span class="muted">No dates recorded</span>') + '</dd>' +
        '<dt>Scope</dt><dd>' + esc(p.scope || 'Not recorded') + '</dd>' + (p.conditions ? '<dt>Conditions</dt><dd>' + esc(p.conditions) + '</dd>' : '') + (p.reference ? '<dt>Reference</dt><dd>' + esc(p.reference) + '</dd>' : '') +
        (p.notes ? '<dt>Private notes</dt><dd>' + esc(p.notes) + '</dd>' : '') + (p.docId ? '<dt>Document</dt><dd><button class="btn sm ghost" data-doc="' + esc(p.docId) + '">Open attached copy</button></dd>' : '') + '</dl></div>';
    }).join('');
    el.innerHTML = h;
    el.querySelector('[data-x="new"]').addEventListener('click', () => XU.permissionDialog(null));
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => XU.permissionDialog(list('permissions').find((p) => p.id === b.dataset.edit))));
    el.querySelectorAll('[data-doc]').forEach((b) => b.addEventListener('click', async () => { const u = await R.media.url(b.dataset.doc); if (u) window.open(u, '_blank'); }));
  };
  XU.permissionDialog = (existing, entity) => {
    const p = existing ? Object.assign({}, existing) : { id: U().uid('perm'), entityId: entity ? entity.id : '', placeName: entity ? entity.name : '', status: 'requested', requestedOn: localDate(), method: 'email' };
    const opt = (v, cur, l) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + (l || v) + '</option>';
    const body = '<div class="row2"><div class="field"><label for="pp">Place</label><select id="pp">' + placeOptions(p.entityId) + '</select></div><div class="field"><label for="pn">Place name (if not linked)</label><input type="text" id="pn" value="' + esc(p.placeName || '') + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="po">Owner or manager</label><input type="text" id="po" value="' + esc(p.owner || '') + '" placeholder="Organisation or role, e.g. Estates team"></div><div class="field"><label for="pm">How you asked</label><select id="pm">' + ['email', 'letter', 'phone', 'online form', 'in person'].map((v) => opt(v, p.method)).join('') + '</select></div></div>' +
      '<div class="row2"><div class="field"><label for="pr">Requested on</label><input type="date" id="pr" value="' + esc(p.requestedOn || '') + '"></div><div class="field"><label for="ps">Status</label><select id="ps">' + ['requested', 'awaiting', 'granted', 'refused'].map((v) => opt(v, p.status, E().PERMISSION_STATES[v])).join('') + '</select></div></div>' +
      '<div class="row2"><div class="field"><label for="pf">Valid from</label><input type="date" id="pf" value="' + esc(p.validFrom || '') + '"></div><div class="field"><label for="pu">Valid until</label><input type="date" id="pu" value="' + esc(p.validUntil || '') + '"></div></div>' +
      '<div class="field"><label for="psc">Scope: what is permitted</label><textarea id="psc" placeholder="Areas, activities (photography, filming), group size">' + esc(p.scope || '') + '</textarea></div>' +
      '<div class="field"><label for="pc">Conditions</label><textarea id="pc" placeholder="Escort, PPE, insurance, times">' + esc(p.conditions || '') + '</textarea></div>' +
      '<div class="row2"><div class="field"><label for="pref">Reference</label><input type="text" id="pref" value="' + esc(p.reference || '') + '" placeholder="Letter or email reference"></div><div class="field"><label>Copy of the permission</label><label class="btn sm">' + (p.docId ? 'Replace attached file' : 'Attach file') + '<input type="file" id="pdoc" accept="image/*,application/pdf" hidden></label><span class="hint" id="pdocn">' + (p.docName ? esc(p.docName) : 'Optional. Kept privately on this device.') + '</span></div></div>' +
      '<div class="field"><label for="pnotes">Private notes</label><textarea id="pnotes">' + esc(p.notes || '') + '</textarea></div>' +
      '<p class="small muted">Store only what you need. Avoid keeping personal contact details of private individuals here.</p>';
    const dlg = D().dialog(existing ? 'Permission record' : 'Record a permission', body, '<button class="btn primary" data-x="save">Save</button>' + (existing ? '<button class="btn ghost" data-x="del">Delete</button>' : '') + '<button class="btn ghost" data-close-btn>Cancel</button>');
    const root = dlg.el; root.querySelector('.dialog').classList.add('wide');
    let newDoc = null;
    root.querySelector('#pdoc').addEventListener('change', (ev) => { newDoc = ev.target.files[0] || null; root.querySelector('#pdocn').textContent = newDoc ? newDoc.name : ''; });
    root.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    root.querySelector('[data-x="save"]').addEventListener('click', async () => {
      Object.assign(p, { entityId: val(root, '#pp'), placeName: val(root, '#pn'), owner: val(root, '#po'), method: val(root, '#pm'), requestedOn: val(root, '#pr'), status: val(root, '#ps'), validFrom: val(root, '#pf'), validUntil: val(root, '#pu'), scope: val(root, '#psc'), conditions: val(root, '#pc'), reference: val(root, '#pref'), notes: val(root, '#pnotes') });
      const pl = XU.place(p.entityId); if (pl) p.placeName = pl.name;
      if (!p.entityId && !p.placeName) { D().toast('Choose a place or type its name.', 'warn'); return; }
      if (p.validFrom && p.validUntil && p.validUntil < p.validFrom) { D().toast('The end date is before the start date.', 'warn'); return; }
      if (p.status === 'granted' && !p.scope) { D().toast('Record what the permission covers (scope) before marking it granted.', 'warn'); return; }
      if (newDoc) { if (p.docId) await R.media.remove(p.docId); p.docId = await R.media.put(newDoc, { name: newDoc.name }); p.docName = newDoc.name; }
      St().upsert('permissions', p); dlg.close(); D().toast('Permission record saved'); XU.feed('permission', 'Permission ' + (E().PERMISSION_STATES[p.status] || p.status).toLowerCase() + ': ' + placeName(p));
      XU.refreshIfOpen();
    });
    const del = root.querySelector('[data-x="del"]'); if (del) del.addEventListener('click', async () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Delete this record permanently?'; return; }
      if (p.docId) await R.media.remove(p.docId);
      St().removeFrom('permissions', p.id); dlg.close(); XU.refreshIfOpen();
    });
  };

  /* ---------- Plans (authorised destinations only) ---------- */
  const authCtx = () => ({ permissions: list('permissions'), events: list('events') });
  XU.plans = (el) => {
    const plans = list('plans').slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    let h = '<div class="toolbar"><button class="btn primary sm" data-x="new">' + D().ICON.plus + ' New plan</button><span class="small muted">Only places with evidenced public access, a current written permission, or an official open day on the plan date can be added.</span></div>';
    if (!plans.length) h += '<div class="empty"><h3>No plans yet</h3><p>Create a plan for a day out, then add destinations from your library or current results.</p></div>';
    h += plans.map((p) => '<button class="jcard" data-plan="' + esc(p.id) + '"><span class="jdate">' + esc(fmtDay(p.date)) + '</span><span class="jt">' + esc(p.name) + '</span><span class="small muted">' + p.stops.length + ' destination' + (p.stops.length === 1 ? '' : 's') + ' · checklist ' + p.checklist.filter((c) => c.done).length + '/' + p.checklist.length + '</span></button>').join('');
    el.innerHTML = h;
    el.querySelector('[data-x="new"]').addEventListener('click', () => XU.newPlan());
    el.querySelectorAll('[data-plan]').forEach((b) => b.addEventListener('click', () => XU.planDialog(b.dataset.plan)));
  };
  XU.newPlan = (thenAdd) => {
    const dlg = D().dialog('New plan', '<div class="field"><label for="pln">Name</label><input type="text" id="pln" placeholder="e.g. Heritage Open Day, Saltaire"></div><div class="field"><label for="pld">Date</label><input type="date" id="pld" value="' + localDate() + '"></div>', '<button class="btn primary" data-x="ok">Create plan</button><button class="btn ghost" data-close-btn>Cancel</button>');
    dlg.el.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    dlg.el.querySelector('[data-x="ok"]').addEventListener('click', () => {
      const plan = { id: U().uid('plan'), name: val(dlg.el, '#pln') || 'Untitled plan', date: val(dlg.el, '#pld') || localDate(), stops: [], checklist: E().DEFAULT_CHECKLIST.map((t) => ({ text: t, done: false })), notes: '', route: null, weather: null };
      St().upsert('plans', plan); dlg.close();
      if (thenAdd) XU.addStop(plan.id, thenAdd); else { XU.refreshIfOpen(); XU.planDialog(plan.id); }
    });
  };
  XU.addStop = (planId, entity) => {
    const plan = list('plans').find((p) => p.id === planId); if (!plan) return false;
    if (plan.stops.some((s) => s.entityId === entity.id)) { D().toast('Already in this plan'); return false; }
    const a = E().authorisation(entity, Object.assign({ date: plan.date }, authCtx()));
    if (!a.ok) { D().toast(a.reason, 'warn', 7000); return false; }
    plan.stops.push({ entityId: entity.id, name: entity.name, lat: entity.lat, lon: entity.lon, area: entity.area || '' });
    plan.route = null; St().upsert('plans', plan); D().toast('Added to ' + plan.name); return true;
  };
  XU.addToPlanDialog = (entity) => {
    const plans = list('plans');
    const rows = plans.map((p) => { const a = E().authorisation(entity, Object.assign({ date: p.date }, authCtx())); return '<li><button data-p="' + esc(p.id) + '"' + (a.ok ? '' : ' disabled') + '><span>' + esc(p.name) + '<br><span class="small muted">' + esc(fmtDay(p.date)) + ' · ' + esc(a.ok ? a.label : a.reason) + '</span></span><span class="when">' + p.stops.length + '</span></button></li>'; }).join('');
    const dlg = D().dialog('Add to a plan', (plans.length ? '<ul class="list">' + rows + '</ul>' : '<p class="muted">No plans yet.</p>') + '<p class="small muted">Visits are planned only on dates with authorised access. Record permission or an official open day first if needed.</p>', '<button class="btn" data-x="new">' + D().ICON.plus + ' New plan</button><button class="btn ghost" data-close-btn>Close</button>');
    dlg.el.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    dlg.el.querySelector('[data-x="new"]').addEventListener('click', () => { dlg.close(); XU.newPlan(entity); });
    dlg.el.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { if (XU.addStop(b.dataset.p, entity)) dlg.close(); }));
  };
  XU.planDialog = (planId) => {
    const plan = () => list('plans').find((p) => p.id === planId);
    const dlg = D().dialog('Plan', '<div id="planbody"></div>', '<button class="btn" data-x="export">' + D().ICON.export + ' Export plan</button><button class="btn" data-x="copy">' + D().ICON.copy + ' Copy summary</button><button class="btn ghost" data-x="del">Delete plan</button><button class="btn ghost" data-close-btn>Close</button>');
    const root = dlg.el; root.querySelector('.dialog').classList.add('wide');
    const save = (p) => { St().upsert('plans', p); draw(); XU.refreshIfOpen(); };
    const draw = () => {
      const p = plan(); if (!p) { dlg.close(); return; }
      const ctx = Object.assign({ date: p.date }, authCtx());
      const stopsAuth = p.stops.map((s) => ({ s, e: XU.place(s.entityId), a: XU.place(s.entityId) ? E().authorisation(XU.place(s.entityId), ctx) : { ok: false, reason: 'This place is no longer in your library or results; save it to keep it in plans.' } }));
      const legs = E().legs(p.stops);
      const cand = XU.places().filter((e) => !p.stops.some((s) => s.entityId === e.id));
      const ok = cand.filter((e) => E().authorisation(e, ctx).ok);
      const sun = p.stops[0] ? R.enrich.sunTimes(new Date(p.date + 'T12:00:00'), p.stops[0].lat, p.stops[0].lon) : null;
      const f = (d) => d ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';
      let h = '<div class="row2"><div class="field"><label for="pn2">Name</label><input type="text" id="pn2" value="' + esc(p.name) + '"></div><div class="field"><label for="pd2">Date</label><input type="date" id="pd2" value="' + esc(p.date) + '"></div></div>';
      h += '<div class="sec">Destinations</div>' + (p.stops.length ? '<ol class="stops">' + stopsAuth.map(({ s, e, a }, i) => '<li><div class="rt"><b>' + esc(s.name) + '</b>' + (a.ok ? '<span class="pill strong">' + esc(a.label) + '</span>' : '<span class="pill conflict">Not authorised on this date</span>') + '<span style="flex:1"></span><button class="icon-btn" data-up="' + i + '" aria-label="Move up"' + (i ? '' : ' disabled') + '>↑</button><button class="icon-btn" data-down="' + i + '" aria-label="Move down"' + (i < p.stops.length - 1 ? '' : ' disabled') + '>↓</button><button class="btn sm ghost" data-rmstop="' + i + '">Remove</button></div>' +
        '<div class="small muted">' + esc(a.ok ? a.note : a.reason) + (e && e.base && e.base.opening_hours ? ' · Opening hours in OpenStreetMap: ' + esc(e.base.opening_hours) + ' (confirm with the operator)' : '') + '</div>' +
        (i < legs.length ? '<div class="leg">↓ ' + dist(legs[i].km) + ' straight line' + (p.route && p.route.legs[i] ? ' · about ' + dist(p.route.legs[i].km) + ' and ' + Math.round(p.route.legs[i].min) + ' min by road (OSRM estimate)' : '') + '</div>' : '') + '</li>').join('') + '</ol>' : '<p class="small muted">No destinations yet.</p>');
      h += '<div class="toolbar"><select class="ctl" id="addsel" aria-label="Add a destination"><option value="">Add a destination…</option>' + ok.map((e) => '<option value="' + esc(e.id) + '">' + esc(e.name) + (e.area ? ' · ' + esc(e.area) : '') + '</option>').join('') + '</select>' + (p.stops.length > 1 ? '<button class="btn sm" data-x="route">Estimate road distances</button>' : '') + '</div>' +
        '<p class="small muted">' + ok.length + ' of ' + cand.length + ' places in your library and results can be added for ' + esc(fmtDay(p.date)) + '. The others have no evidenced public access, recorded permission or open day on that date.</p>' +
        (p.route ? '<p class="small muted">Road estimates: OSRM public demo server using OpenStreetMap roads, fetched ' + esc(D().ago(p.route.fetchedAt)) + '. They ignore traffic, closures and parking and are not for navigation.</p>' : '');
      h += '<div class="sec">Light and weather</div>' + (sun ? '<dl class="facts"><dt>Sunrise · sunset</dt><dd>' + f(sun.sunrise) + ' · ' + f(sun.sunset) + '<small>Calculated for the first destination on ' + esc(fmtDay(p.date)) + ' (NOAA method).</small></dd><dt>Golden hour</dt><dd>until ' + f(sun.goldenMorningEnd) + ' · from ' + f(sun.goldenEveningStart) + '</dd></dl>' : '<p class="small muted">Add a destination to calculate light.</p>') +
        (p.weather ? weatherHtml(p.weather) : '') + (p.stops.length ? '<div class="toolbar"><button class="btn sm" data-x="wx">' + (p.weather ? 'Refresh forecast' : 'Get forecast') + '</button></div>' : '');
      h += '<div class="sec">Checklist</div><ul class="check">' + p.checklist.map((c, i) => '<li><label><input type="checkbox" data-ck="' + i + '"' + (c.done ? ' checked' : '') + '> ' + esc(c.text) + '</label><button class="icon-btn" data-rmck="' + i + '" aria-label="Remove item">' + D().ICON.close + '</button></li>').join('') + '</ul><div class="toolbar"><input type="text" class="ctl" id="ckadd" placeholder="Add an item" style="cursor:text"><button class="btn sm" data-x="ckadd">Add</button></div>';
      h += '<div class="field"><label for="pnotes2">Notes</label><textarea id="pnotes2">' + esc(p.notes || '') + '</textarea></div>' +
        '<div class="callout"><strong>Before you go.</strong> Tell someone your plan and when you expect to be back (export or copy it). Stay within what each permission or event allows. In an emergency call 999 or 112.</div>';
      root.querySelector('#planbody').innerHTML = h;
      root.querySelector('#pn2').addEventListener('change', (ev) => { const q = plan(); q.name = ev.target.value || q.name; save(q); });
      root.querySelector('#pd2').addEventListener('change', (ev) => { const q = plan(); q.date = ev.target.value || q.date; q.weather = null; save(q); });
      root.querySelector('#pnotes2').addEventListener('change', (ev) => { const q = plan(); q.notes = ev.target.value; St().upsert('plans', q); });
      root.querySelector('#addsel').addEventListener('change', (ev) => { const e = XU.place(ev.target.value); if (e && XU.addStop(planId, e)) draw(); });
      root.querySelectorAll('[data-up],[data-down]').forEach((b) => b.addEventListener('click', () => { const q = plan(), i = +(b.dataset.up || b.dataset.down), j2 = b.dataset.up ? i - 1 : i + 1; [q.stops[i], q.stops[j2]] = [q.stops[j2], q.stops[i]]; q.route = null; save(q); }));
      root.querySelectorAll('[data-rmstop]').forEach((b) => b.addEventListener('click', () => { const q = plan(); q.stops.splice(+b.dataset.rmstop, 1); q.route = null; save(q); }));
      root.querySelectorAll('[data-ck]').forEach((c) => c.addEventListener('change', () => { const q = plan(); q.checklist[+c.dataset.ck].done = c.checked; St().upsert('plans', q); }));
      root.querySelectorAll('[data-rmck]').forEach((b) => b.addEventListener('click', () => { const q = plan(); q.checklist.splice(+b.dataset.rmck, 1); save(q); }));
      root.querySelector('[data-x="ckadd"]').addEventListener('click', () => { const t = val(root, '#ckadd'); if (!t) return; const q = plan(); q.checklist.push({ text: t, done: false }); save(q); });
      const rt = root.querySelector('[data-x="route"]'); if (rt) rt.addEventListener('click', async () => { rt.disabled = true; rt.textContent = 'Asking OSRM…'; try { const q = plan(); q.route = await XU.route(q.stops); save(q); } catch (e) { D().toast('Road estimate unavailable: ' + e.message, 'warn', 6000); rt.disabled = false; rt.textContent = 'Estimate road distances'; } });
      const wx = root.querySelector('[data-x="wx"]'); if (wx) wx.addEventListener('click', async () => { wx.disabled = true; wx.textContent = 'Asking Open-Meteo…'; try { const q = plan(); q.weather = await XU.forecast(q.stops[0], q.date); save(q); } catch (e) { D().toast(e.message, 'warn', 6000); wx.disabled = false; wx.textContent = 'Get forecast'; } });
    };
    draw();
    root.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    root.querySelector('[data-x="copy"]').addEventListener('click', () => D().copy(XU.planText(plan())));
    root.querySelector('[data-x="export"]').addEventListener('click', () => { const p = plan(); D().download(D().safeFile('RELIC plan ' + p.date + ' ' + p.name) + '.txt', XU.planText(p)); });
    const del = root.querySelector('[data-x="del"]');
    del.addEventListener('click', () => { if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Delete this plan?'; return; } St().removeFrom('plans', planId); dlg.close(); XU.refreshIfOpen(); });
  };
  const WMO = { 0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Rain showers', 81: 'Heavy showers', 82: 'Violent showers', 85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Severe thunderstorm with hail' };
  const weatherHtml = (w) => '<dl class="facts"><dt>Forecast</dt><dd><b>' + esc(WMO[w.code] || 'Code ' + w.code) + '</b>, ' + Math.round(w.tmin) + '–' + Math.round(w.tmax) + ' °C, rain chance ' + (w.pop == null ? 'n/a' : w.pop + '%') + ', wind up to ' + Math.round(w.wind) + ' km/h<small>Forecast for ' + esc(w.place) + ' from Open-Meteo (CC BY 4.0), fetched ' + esc(D().ago(w.fetchedAt)) + '. Forecasts change: check again before you go.</small></dd></dl>';

  /* Open-Meteo daily forecast (no key; free for non-commercial use; up to 16 days ahead). */
  XU.forecast = async (stop, date) => {
    const days = Math.round((new Date(date + 'T12:00:00') - new Date(localDate() + 'T12:00:00')) / 864e5);
    if (days < 0) throw new Error('That date has passed: no forecast.');
    if (days > 15) throw new Error('Open-Meteo forecasts cover the next 16 days. Try again nearer the date.');
    const url = 'https://api.open-meteo.com/v1/forecast?' + R.http.qs({ latitude: stop.lat.toFixed(4), longitude: stop.lon.toFixed(4), daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max', timezone: 'Europe/London', start_date: date, end_date: date });
    const j = await R.http.json(url, { cache: false, timeoutMs: 20000 });
    const d = j && j.daily;
    if (!d || !d.time || !d.time.length) throw new Error('Open-Meteo returned no forecast for that date.');
    return { place: stop.name, date, code: d.weather_code[0], tmax: d.temperature_2m_max[0], tmin: d.temperature_2m_min[0], pop: d.precipitation_probability_max ? d.precipitation_probability_max[0] : null, wind: d.wind_speed_10m_max[0], fetchedAt: new Date().toISOString() };
  };
  /* OSRM public demo server: occasional, user-triggered requests only (its usage policy). */
  XU.route = async (stops) => {
    const coords = stops.map((s) => s.lon.toFixed(5) + ',' + s.lat.toFixed(5)).join(';');
    const j = await R.http.json('https://router.project-osrm.org/route/v1/driving/' + coords + '?overview=false', { timeoutMs: 20000, retries: 0 });
    if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error((j && j.message) || 'No route found');
    return { fetchedAt: new Date().toISOString(), legs: j.routes[0].legs.map((l) => ({ km: l.distance / 1000, min: l.duration / 60 })) };
  };
  XU.planText = (p) => {
    const ctx = Object.assign({ date: p.date }, authCtx());
    const legs = E().legs(p.stops);
    return 'RELIC plan: ' + p.name + '\nDate: ' + fmtDay(p.date) + '\n\n' + p.stops.map((s, i) => {
      const e = XU.place(s.entityId), a = e ? E().authorisation(e, ctx) : { ok: false, reason: 'not found' };
      return (i + 1) + '. ' + s.name + (s.area ? ', ' + s.area : '') + '\n   Access: ' + (a.ok ? a.label + ' (' + a.note + ')' : 'NOT AUTHORISED: ' + a.reason) + '\n   Location: ' + s.lat.toFixed(5) + ', ' + s.lon.toFixed(5) + (i < legs.length ? '\n   Next: ' + dist(legs[i].km) + ' straight line' + (p.route && p.route.legs[i] ? ', about ' + Math.round(p.route.legs[i].min) + ' min by road (OSRM estimate)' : '') : '');
    }).join('\n') + (p.weather ? '\n\nForecast (Open-Meteo, ' + new Date(p.weather.fetchedAt).toLocaleString('en-GB') + '): ' + (WMO[p.weather.code] || p.weather.code) + ', ' + Math.round(p.weather.tmin) + '–' + Math.round(p.weather.tmax) + ' °C' : '') +
      '\n\nChecklist:\n' + p.checklist.map((c) => (c.done ? '[x] ' : '[ ] ') + c.text).join('\n') + (p.notes ? '\n\nNotes:\n' + p.notes : '') + '\n\nExpected back: ____________   Emergency: 999 or 112\n';
  };

  /* ---------- Events ---------- */
  XU.events = (el) => {
    const t = localDate();
    const evs = list('events').slice().sort((a, b) => (a.dateFrom || '').localeCompare(b.dateFrom || ''));
    const up = evs.filter((v) => (v.dateTo || v.dateFrom) >= t), past = evs.filter((v) => (v.dateTo || v.dateFrom) < t);
    const row = (v) => '<div class="rec"><div class="rt"><b>' + esc(v.name) + '</b><span class="pill">Entered by you</span><span style="flex:1"></span>' + (v.booking ? '<a class="btn sm" href="' + esc(v.booking) + '" target="_blank" rel="noopener">' + D().ICON.link + ' Booking</a>' : '') + (v.source ? '<a class="btn sm ghost" href="' + esc(v.source) + '" target="_blank" rel="noopener">Source</a>' : '') + '<button class="btn sm" data-ev="' + esc(v.id) + '">Edit</button></div><div class="small">' + esc(fmtDay(v.dateFrom)) + (v.dateTo && v.dateTo !== v.dateFrom ? ' to ' + esc(fmtDay(v.dateTo)) : '') + ' · ' + esc(placeName(v)) + (v.organiser ? ' · ' + esc(v.organiser) : '') + '</div>' + (v.notes ? '<div class="small muted">' + esc(v.notes) + '</div>' : '') + '</div>';
    el.innerHTML = '<div class="grid2"><div><div class="toolbar"><button class="btn primary sm" data-x="new">' + D().ICON.plus + ' Add an event</button></div>' +
      '<p class="small muted">Add open days, guided tours and talks you have found on an official programme or the operator\'s website. A recorded event lets you plan a visit to that place on the event dates.</p>' +
      (up.length ? '<div class="sec">Upcoming</div>' + up.map(row).join('') : '<p class="small muted">No upcoming events recorded.</p>') + (past.length ? '<div class="sec">Past</div>' + past.map(row).join('') : '') + '</div>' +
      '<div class="card"><h3>Official open-days programmes</h3><p class="small muted">RELIC links to these programmes but does not copy their listings.</p><ul class="list">' + E().OPEN_DAYS.map(([l, u, s]) => '<li><a class="li" href="' + esc(u) + '" target="_blank" rel="noopener"><span>' + esc(l) + '<br><span class="small muted">' + esc(s) + '</span></span><span class="when">↗</span></a></li>').join('') + '</ul></div></div>';
    el.querySelector('[data-x="new"]').addEventListener('click', () => XU.eventDialog(null));
    el.querySelectorAll('[data-ev]').forEach((b) => b.addEventListener('click', () => XU.eventDialog(list('events').find((v) => v.id === b.dataset.ev))));
  };
  XU.eventDialog = (existing, entity) => {
    const v = existing ? Object.assign({}, existing) : { id: U().uid('evt'), entityId: entity ? entity.id : '', placeName: entity ? entity.name : '', name: '', dateFrom: '', dateTo: '' };
    const body = '<div class="field"><label for="en">Event name</label><input type="text" id="en" value="' + esc(v.name) + '" placeholder="e.g. Heritage Open Days tour"></div>' +
      '<div class="row2"><div class="field"><label for="ep">Place</label><select id="ep">' + placeOptions(v.entityId) + '</select></div><div class="field"><label for="epn">Place name (if not linked)</label><input type="text" id="epn" value="' + esc(v.placeName || '') + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="ef">From</label><input type="date" id="ef" value="' + esc(v.dateFrom || '') + '"></div><div class="field"><label for="et">To</label><input type="date" id="et" value="' + esc(v.dateTo || '') + '"></div></div>' +
      '<div class="field"><label for="eo">Organiser</label><input type="text" id="eo" value="' + esc(v.organiser || '') + '"></div>' +
      '<div class="row2"><div class="field"><label for="es">Source page (where you found it)</label><input type="text" id="es" value="' + esc(v.source || '') + '" placeholder="https://"></div><div class="field"><label for="eb">Booking page</label><input type="text" id="eb" value="' + esc(v.booking || '') + '" placeholder="https://"></div></div>' +
      '<div class="field"><label for="enotes">Notes</label><textarea id="enotes">' + esc(v.notes || '') + '</textarea></div>';
    const dlg = D().dialog(existing ? 'Event' : 'Add an event', body, '<button class="btn primary" data-x="save">Save</button>' + (existing ? '<button class="btn ghost" data-x="del">Delete</button>' : '') + '<button class="btn ghost" data-close-btn>Cancel</button>');
    const root = dlg.el; root.querySelector('.dialog').classList.add('wide');
    root.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    root.querySelector('[data-x="save"]').addEventListener('click', () => {
      Object.assign(v, { name: val(root, '#en'), entityId: val(root, '#ep'), placeName: val(root, '#epn'), dateFrom: val(root, '#ef'), dateTo: val(root, '#et') || val(root, '#ef'), organiser: val(root, '#eo'), source: val(root, '#es'), booking: val(root, '#eb'), notes: val(root, '#enotes') });
      const pl = XU.place(v.entityId); if (pl) v.placeName = pl.name;
      if (!v.name || !v.dateFrom) { D().toast('An event needs a name and a date.', 'warn'); return; }
      if (v.dateTo < v.dateFrom) { D().toast('The end date is before the start date.', 'warn'); return; }
      for (const k of ['source', 'booking']) if (v[k] && !/^https:\/\//i.test(v[k])) { D().toast('Links must start with https://', 'warn'); return; }
      St().upsert('events', v); dlg.close(); D().toast('Event saved'); XU.feed('event', 'Event: ' + v.name + ' · ' + fmtDay(v.dateFrom)); XU.refreshIfOpen();
    });
    const del = root.querySelector('[data-x="del"]'); if (del) del.addEventListener('click', () => { if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Delete this event?'; return; } St().removeFrom('events', v.id); dlg.close(); XU.refreshIfOpen(); });
  };

  /* ---------- Calendar ---------- */
  XU.calendarItems = () => {
    const out = [];
    list('journal').forEach((j) => j.date && out.push({ date: j.date, kind: 'journal', label: j.title || placeName(j), id: j.id }));
    list('plans').forEach((p) => out.push({ date: p.date, kind: 'plan', label: p.name, id: p.id }));
    list('events').forEach((v) => { let d = new Date(v.dateFrom + 'T12:00:00'); const end = new Date((v.dateTo || v.dateFrom) + 'T12:00:00'); for (let n = 0; d <= end && n < 62; n++, d = new Date(d.getTime() + 864e5)) out.push({ date: localDate(d), kind: 'event', label: v.name, id: v.id }); });
    list('permissions').forEach((p) => { if (p.status === 'granted' && p.validUntil) out.push({ date: p.validUntil, kind: 'perm', label: 'Permission ends: ' + placeName(p), id: p.id }); });
    return out;
  };
  XU.calendar = (el) => {
    const m = XU.month || localDate().slice(0, 7);
    const [y, mo] = m.split('-').map(Number);
    const first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const items = XU.calendarItems().filter((i) => i.date.startsWith(m));
    const t = localDate();
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="cd empty"></div>';
    for (let d = 1; d <= days; d++) {
      const iso = m + '-' + pad(d), its = items.filter((i) => i.date === iso);
      cells += '<button class="cd' + (iso === t ? ' today' : '') + (XU.day === iso ? ' sel' : '') + '" data-day="' + iso + '" aria-label="' + esc(fmtDay(iso) + (its.length ? ', ' + its.length + ' item' + (its.length === 1 ? '' : 's') : '')) + '"><span class="n">' + d + '</span><span class="dots">' + its.slice(0, 4).map((i) => '<i class="k-' + i.kind + '"></i>').join('') + '</span></button>';
    }
    const sel = XU.day && XU.day.startsWith(m) ? XU.calendarItems().filter((i) => i.date === XU.day) : items;
    el.innerHTML = '<div class="toolbar"><button class="btn sm" data-m="-1" aria-label="Previous month">‹</button><b style="min-width:150px;text-align:center">' + first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</b><button class="btn sm" data-m="1" aria-label="Next month">›</button><button class="btn sm ghost" data-m="0">Today</button><span class="calkey small muted"><i class="k-journal"></i>Journal <i class="k-plan"></i>Plan <i class="k-event"></i>Event <i class="k-perm"></i>Permission ends</span></div>' +
      '<div class="cal"><div class="cdh">Mon</div><div class="cdh">Tue</div><div class="cdh">Wed</div><div class="cdh">Thu</div><div class="cdh">Fri</div><div class="cdh">Sat</div><div class="cdh">Sun</div>' + cells + '</div>' +
      '<div class="sec">' + (XU.day && XU.day.startsWith(m) ? esc(fmtDay(XU.day)) : 'This month') + '</div>' + (sel.length ? '<ul class="list">' + sel.sort((a, b) => a.date.localeCompare(b.date)).map((i) => '<li><button data-item="' + i.kind + ':' + esc(i.id) + '"><span><i class="kdot k-' + i.kind + '"></i>' + esc(i.label) + '</span><span class="when">' + esc(fmtDay(i.date)) + '</span></button></li>').join('') + '</ul>' : '<p class="small muted">Nothing recorded.</p>');
    el.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.m; if (!k) { XU.month = null; XU.day = localDate(); } else { const d = new Date(y, mo - 1 + k, 1); XU.month = d.getFullYear() + '-' + pad(d.getMonth() + 1); XU.day = null; } XU.calendar(el); }));
    el.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => { XU.day = b.dataset.day; XU.calendar(el); }));
    el.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => {
      const [k, id] = b.dataset.item.split(':');
      if (k === 'journal') XU.journalDialog(list('journal').find((j) => j.id === id));
      if (k === 'plan') XU.planDialog(id);
      if (k === 'event') XU.eventDialog(list('events').find((v) => v.id === id));
      if (k === 'perm') XU.permissionDialog(list('permissions').find((p) => p.id === id));
    }));
  };

  /* ---------- dossier section: this place's visit records ---------- */
  XU.dossierHtml = (e) => {
    const perms = list('permissions').filter((p) => p.entityId === e.id), evs = list('events').filter((v) => v.entityId === e.id);
    const plans = list('plans').filter((p) => p.stops.some((s) => s.entityId === e.id)), jr = list('journal').filter((j) => j.entityId === e.id);
    const a = E().authorisation(e, Object.assign({ date: localDate() }, authCtx()));
    let h = '<div class="sec">Your visit records</div><p class="small">' + (a.ok ? '<span class="pill strong">' + esc(a.label) + '</span> ' + esc(a.note) : '<span class="pill none">No authorised access recorded for today</span> <span class="muted">' + esc(a.reason) + '</span>') + '</p>';
    const items = perms.map((p) => ['perm', p.id, 'Permission: ' + (E().PERMISSION_STATES[E().permissionStatus(p, localDate())] || p.status)]).concat(evs.map((v) => ['event', v.id, 'Event: ' + v.name + ' · ' + fmtDay(v.dateFrom)]), plans.map((p) => ['plan', p.id, 'Plan: ' + p.name + ' · ' + fmtDay(p.date)]), jr.map((j) => ['journal', j.id, 'Journal: ' + (j.title || fmtDay(j.date))]));
    if (items.length) h += '<ul class="list">' + items.map(([k, id, l]) => '<li><button data-xitem="' + k + ':' + esc(id) + '"><span>' + esc(l) + '</span><span class="when">Open</span></button></li>').join('') + '</ul>';
    const hazardous = e.sensitivity && e.sensitivity.level !== 'ok';
    h += '<div class="toolbar"><button class="btn sm" data-xact="perm">Record permission</button><button class="btn sm" data-xact="event">Add event</button><button class="btn sm" data-xact="plan"' + (hazardous ? ' disabled' : '') + '>Add to a plan</button><button class="btn sm" data-xact="journal">Journal entry</button></div>';
    return h;
  };
  XU.bindDossier = (el, e) => {
    const on = (k, fn) => { const b = el.querySelector('[data-xact="' + k + '"]'); if (b) b.addEventListener('click', fn); };
    on('perm', () => XU.permissionDialog(null, e)); on('event', () => XU.eventDialog(null, e)); on('plan', () => XU.addToPlanDialog(e)); on('journal', () => XU.journalDialog(null, e));
    el.querySelectorAll('[data-xitem]').forEach((b) => b.addEventListener('click', () => {
      const [k, id] = b.dataset.xitem.split(':');
      if (k === 'journal') XU.journalDialog(list('journal').find((j) => j.id === id));
      if (k === 'plan') XU.planDialog(id);
      if (k === 'event') XU.eventDialog(list('events').find((v) => v.id === id));
      if (k === 'perm') XU.permissionDialog(list('permissions').find((p) => p.id === id));
    }));
  };

  XU.refreshIfOpen = () => { const v = $('#view-explorer'); if (v && !v.hidden) XU.render(); };
  /* Activity feed on Home (local events only; Area Watch adds research changes). */
  XU.feed = (kind, text) => { if (St().addFeed) St().addFeed({ kind, text }); };

  R.explorerUI = XU;
  R.views = R.views || {};
  R.views.explorer = XU.render;
})(globalThis.RELIC = globalThis.RELIC || {});
