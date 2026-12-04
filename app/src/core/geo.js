/* RELIC geography helpers: distances, circles, bounding boxes, point-in-polygon. */
(function (R) {
  'use strict';
  const G = {};
  const RAD = Math.PI / 180;
  G.MI_TO_KM = 1.609344;

  G.haversineKm = (lat1, lon1, lat2, lon2) => {
    const dLat = (lat2 - lat1) * RAD, dLon = (lon2 - lon1) * RAD;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  };
  G.distM = (a, b) => G.haversineKm(a.lat, a.lon, b.lat, b.lon) * 1000;

  G.circlePolygon = (lat, lon, km, steps) => {
    const n = steps || 72, ring = [];
    for (let i = 0; i <= n; i++) {
      const brg = (i / n) * 2 * Math.PI, d = km / 6371;
      const la = Math.asin(Math.sin(lat * RAD) * Math.cos(d) + Math.cos(lat * RAD) * Math.sin(d) * Math.cos(brg));
      const lo = lon * RAD + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(lat * RAD), Math.cos(d) - Math.sin(lat * RAD) * Math.sin(la));
      ring.push([+(lo / RAD).toFixed(6), +(la / RAD).toFixed(6)]);
    }
    return { type: 'Polygon', coordinates: [ring] };
  };

  /* bbox = [west, south, east, north] */
  G.bboxOfGeometry = (g) => {
    let w = 180, s = 90, e = -180, n = -90;
    const visit = (c) => {
      if (typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); return; }
      c.forEach(visit);
    };
    visit(g.coordinates);
    return [w, s, e, n];
  };

  G.bboxAreaKm2 = (b) => {
    const midLat = (b[1] + b[3]) / 2;
    const wKm = G.haversineKm(midLat, b[0], midLat, b[2]);
    const hKm = G.haversineKm(b[1], b[0], b[3], b[0]);
    return wKm * hKm;
  };

  /* Ring area (km²) via spherical excess approximation; adequate for UI. */
  G.polygonAreaKm2 = (g) => {
    const ringArea = (ring) => {
      let a = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        const [x1, y1] = ring[i], [x2, y2] = ring[i + 1];
        a += (x2 - x1) * RAD * (2 + Math.sin(y1 * RAD) + Math.sin(y2 * RAD));
      }
      return Math.abs(a * 6371 * 6371 / 2);
    };
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return polys.reduce((t, p) => t + ringArea(p[0]) - p.slice(1).reduce((h, r) => h + ringArea(r), 0), 0);
  };

  const inRing = (x, y, ring) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  };
  G.pointInGeometry = (lon, lat, g) => {
    if (!g) return true;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
    if (!polys) return true;
    return polys.some((p) => inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h)));
  };

  G.centroidOfBbox = (b) => ({ lon: (b[0] + b[2]) / 2, lat: (b[1] + b[3]) / 2 });

  /* Smallest centred radius (km) that covers a bbox, used for radius-only APIs. */
  G.coveringRadiusKm = (b) => {
    const c = G.centroidOfBbox(b);
    return Math.max(G.haversineKm(c.lat, c.lon, b[1], b[0]), G.haversineKm(c.lat, c.lon, b[3], b[2]));
  };

  G.bboxPolygon = (b) => ({ type: 'Polygon', coordinates: [[[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]] });

  G.toWKT = (g) => {
    const ring = (r) => '(' + r.map((c) => c[0].toFixed(5) + ' ' + c[1].toFixed(5)).join(',') + ')';
    if (g.type === 'Polygon') return 'POLYGON(' + g.coordinates.map(ring).join(',') + ')';
    if (g.type === 'MultiPolygon') return 'MULTIPOLYGON(' + g.coordinates.map((p) => '(' + p.map(ring).join(',') + ')').join(',') + ')';
    return null;
  };

  /* Decimate a ring so WKT/URL lengths stay polite. */
  G.simplifyGeometry = (g, maxPts) => {
    const lim = maxPts || 120;
    const thin = (ring) => {
      if (ring.length <= lim) return ring;
      const step = Math.ceil(ring.length / lim), out = ring.filter((_, i) => i % step === 0);
      const last = ring[ring.length - 1];
      if (out[out.length - 1] !== last) out.push(last);
      if (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1]) out.push(out[0]);
      return out;
    };
    if (g.type === 'Polygon') return { type: 'Polygon', coordinates: g.coordinates.slice(0, 1).map(thin) };
    if (g.type === 'MultiPolygon') {
      const sorted = g.coordinates.slice().sort((a, b) => b[0].length - a[0].length).slice(0, 6);
      return { type: 'MultiPolygon', coordinates: sorted.map((p) => [thin(p[0])]) };
    }
    return g;
  };

  G.fmtDist = (km, units) => units === 'km'
    ? (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(km < 10 ? 1 : 0) + ' km')
    : ((km / G.MI_TO_KM) < 0.2 ? Math.round(km * 1093.6) + ' yd' : (km / G.MI_TO_KM).toFixed(km / G.MI_TO_KM < 10 ? 1 : 0) + ' mi');

  /* Round a coordinate to ~1 km for generalised (sensitive) display. */
  G.generalise = (lat, lon) => ({ lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 });

  /* Rough national extents, used only to decide which national registers are
     worth querying for an area. Registers outside their nation return nothing,
     so a generous box costs little and never hides a result. */
  // Scotland is two boxes so it does not swallow Northern Ireland's north coast (a Derry search queried HES live).
  G.NATION_BOXES = {
    'England': [[-6.45, 49.85, 1.80, 55.82]],
    'Scotland': [[-5.45, 54.60, -0.70, 60.90], [-8.70, 55.28, -5.45, 60.90]],
    'Wales': [[-5.45, 51.35, -2.65, 53.45]],
    'Northern Ireland': [[-8.20, 54.00, -5.40, 55.35]]
  };
  G.bboxIntersects = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
  G.nationsForBbox = (b) => Object.keys(G.NATION_BOXES).filter((n) => G.NATION_BOXES[n].some((x) => G.bboxIntersects(b, x)));
  G.inUK = (lat, lon) => Object.values(G.NATION_BOXES).some((boxes) => boxes.some((x) => lon >= x[0] && lon <= x[2] && lat >= x[1] && lat <= x[3]));

  R.geo = G;
})(globalThis.RELIC = globalThis.RELIC || {});
