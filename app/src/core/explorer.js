/* RELIC explorer logic (pure): authorised-visit rules, permission status,
   trip legs, and a small EXIF reader used to warn about and remove GPS data.
   Rule from the brief: plans and visits are only for authorised destinations. */
(function (R) {
  'use strict';
  const E = {};

  E.PERMISSION_STATES = {
    requested: 'Permission requested', awaiting: 'Awaiting response', granted: 'Permission granted',
    refused: 'Permission refused', expired: 'Permission expired'
  };

  /* Effective permission status: a grant past its end date is expired. */
  E.permissionStatus = (p, today) => {
    if (!p) return null;
    const t = today || new Date().toISOString().slice(0, 10);
    if (p.status === 'granted' && p.validUntil && p.validUntil < t) return 'expired';
    if (p.status === 'granted' && p.validFrom && p.validFrom > t) return 'awaiting';
    return p.status;
  };

  /* Is a visit to this place authorised on a given date, and on what basis?
     Public access must be evidenced by a source; otherwise a current written
     permission or a dated heritage event recorded by the user is needed.
     Building condition never counts. */
  E.authorisation = (entity, opts) => {
    const o = opts || {};
    const date = o.date || new Date().toISOString().slice(0, 10);
    if (!entity) return { ok: false, reason: 'Unknown location' };
    if (entity.status && entity.status.key === 'demolished') return { ok: false, reason: 'Recorded as demolished: nothing to visit.' };
    if (entity.sensitivity && entity.sensitivity.level !== 'ok') return { ok: false, reason: 'Hazardous or generalised location: RELIC never plans visits here.' };
    const acc = entity.access ? entity.access.key : 'unknown';
    if (/^(public-attraction|guided-tours|public-exterior)$/.test(acc) && entity.access.confidence !== 'Conflicting evidence') {
      return { ok: true, basis: 'public', label: R.status ? R.status.ACCESS[acc] : acc, note: acc === 'public-exterior' ? 'Exterior viewing from public places only.' : 'Check opening times with the operator.' };
    }
    const perms = (o.permissions || []).filter((p) => p.entityId === entity.id);
    const live = perms.find((p) => E.permissionStatus(p, date) === 'granted' && (!p.validFrom || p.validFrom <= date) && (!p.validUntil || p.validUntil >= date));
    if (live) return { ok: true, basis: 'permission', label: 'Written permission', note: 'Scope: ' + (live.scope || 'not recorded') + (live.validUntil ? ' · until ' + live.validUntil : ''), permission: live };
    const ev = (o.events || []).find((v) => v.entityId === entity.id && v.dateFrom <= date && (v.dateTo || v.dateFrom) >= date);
    if (ev) return { ok: true, basis: 'event', label: ev.name, note: 'Only during the event: ' + ev.dateFrom + (ev.dateTo && ev.dateTo !== ev.dateFrom ? ' to ' + ev.dateTo : '') + (ev.booking ? ' · booking: ' + ev.booking : ''), event: ev };
    return { ok: false, reason: 'No authorised access is recorded for ' + date + '. Add the owner\'s written permission or an official open-day event first.' };
  };

  /* Straight-line legs between consecutive stops (km). Never presented as a journey time. */
  E.legs = (stops) => {
    const out = [];
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      out.push({ from: a.name, to: b.name, km: R.geo.haversineKm(a.lat, a.lon, b.lat, b.lon) });
    }
    return out;
  };

  /* Minimal EXIF reader for JPEG: capture date, camera, exposure and whether GPS is present. */
  E.readExif = (buf) => {
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return null;
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off), len = v.getUint16(off + 2);
      if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
      if ((marker & 0xFF00) !== 0xFF00) break;
      off += 2 + len;
    }
    return {};
  };
  const parseTiff = (v, t) => {
    const le = v.getUint16(t) === 0x4949;
    const u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le);
    const out = {};
    const str = (o, n) => { let s = ''; for (let i = 0; i < n - 1 && o + i < v.byteLength; i++) { const c = v.getUint8(o + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
    const rat = (o) => { const a = u32(o), b = u32(o + 4); return b ? a / b : null; };
    const read = (ifd, tags) => {
      if (ifd + 2 > v.byteLength) return;
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12; if (e + 12 > v.byteLength) break;
        const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), valOff = cnt * ([0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][type] || 1) > 4 ? t + u32(e + 8) : e + 8;
        tags(tag, type, cnt, valOff);
      }
    };
    read(t + u32(t + 4), (tag, type, cnt, o) => {
      if (tag === 0x010F) out.make = str(o, cnt);
      if (tag === 0x0110) out.model = str(o, cnt);
      if (tag === 0x8769) read(t + u32(o), (tg, ty, c, oo) => {
        if (tg === 0x9003) out.dateTime = str(oo, c);
        if (tg === 0x829A) out.exposure = rat(oo);
        if (tg === 0x829D) out.fNumber = rat(oo);
        if (tg === 0x8827) out.iso = u16(oo);
        if (tg === 0x920A) out.focalLength = rat(oo);
      });
      if (tag === 0x8825) out.hasGps = true;
    });
    return out;
  };
  E.cameraSummary = (x) => {
    if (!x) return '';
    const parts = [];
    if (x.model) parts.push((x.make && !x.model.startsWith(x.make) ? x.make + ' ' : '') + x.model);
    if (x.fNumber) parts.push('f/' + (Math.round(x.fNumber * 10) / 10));
    if (x.exposure) parts.push(x.exposure >= 1 ? x.exposure + ' s' : '1/' + Math.round(1 / x.exposure) + ' s');
    if (x.iso) parts.push('ISO ' + x.iso);
    if (x.focalLength) parts.push(Math.round(x.focalLength) + ' mm');
    return parts.join(' · ');
  };
  E.exifDate = (x) => x && x.dateTime ? x.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2}).*/, '$1-$2-$3') : null;

  E.OPEN_DAYS = [
    ['Heritage Open Days (England)', 'https://www.heritageopendays.org.uk/', 'September, annually'],
    ['Doors Open Days (Scotland)', 'https://www.doorsopendays.org.uk/', 'September, annually'],
    ['Open Doors (Wales, Cadw)', 'https://cadw.gov.wales/opendoors', 'September, annually'],
    ['European Heritage Open Days (Northern Ireland)', 'https://www.communities-ni.gov.uk/articles/european-heritage-open-days', 'September, annually'],
    ['National Trust events', 'https://www.nationaltrust.org.uk/visit/events', 'Year round'],
    ['English Heritage events', 'https://www.english-heritage.org.uk/visit/whats-on/', 'Year round']
  ];
  E.DEFAULT_CHECKLIST = ['Camera and spare batteries', 'Memory cards with free space', 'Lens cloth', 'Tripod (check the site allows tripods)', 'Printed or saved permission or ticket', 'Opening times confirmed with the operator', 'Weather forecast checked', 'Travel and parking checked'];

  R.explorer = E;
})(globalThis.RELIC = globalThis.RELIC || {});
