/* RELIC UK place resolution.
   postcodes.io (ONS/OS open data, GB + NI postcodes; GB places from OS Open Names)
   + Nominatim (OSM; counties, local authorities, NI places, boundary polygons).
   Ambiguous names are returned as a list; RELIC never assumes the largest place. */
(function (R) {
  'use strict';
  const Q = {};
  const H = () => R.http;
  const PC_FULL = /^([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})$/i;
  const PC_OUT = /^[A-Z]{1,2}\d[A-Z\d]?$/i;
  const NATION = { 'England': 'England', 'Scotland': 'Scotland', 'Wales': 'Wales', 'Northern Ireland': 'Northern Ireland', 'Cymru / Wales': 'Wales', 'Alba / Scotland': 'Scotland' };

  const fromPostcode = (r) => ({
    id: 'pc:' + r.postcode, label: r.postcode, sub: [r.admin_ward, r.admin_district, r.country].filter(Boolean).join(', '),
    type: 'Postcode', lat: r.latitude, lon: r.longitude, nation: NATION[r.country] || r.country, source: 'postcodes.io',
    newsName: r.admin_district || r.parish || null, defaultRadiusKm: 1.609344 * 1
  });
  const fromOutcode = (r) => ({
    id: 'oc:' + r.outcode, label: r.outcode + ' postcode district', sub: [].concat(r.admin_district || []).slice(0, 3).join(', ') + (r.country ? ' · ' + [].concat(r.country)[0] : ''),
    type: 'Postcode district', lat: r.latitude, lon: r.longitude, nation: NATION[[].concat(r.country || [])[0]] || null, source: 'postcodes.io',
    newsName: [].concat(r.admin_district || [])[0] || null, defaultRadiusKm: 1.609344 * 3
  });
  const fromPlace = (r) => ({
    id: 'place:' + r.code, label: r.name_1 + (r.name_2 ? ' / ' + r.name_2 : ''), name: r.name_1, altName: r.name_2 || null,
    sub: [r.local_type, r.district_borough || r.county_unitary, r.region, r.country].filter(Boolean).join(', '),
    type: r.local_type || 'Place', lat: r.latitude, lon: r.longitude, nation: NATION[r.country] || r.country, source: 'postcodes.io (OS Open Names)',
    newsName: r.name_1, defaultRadiusKm: /City/.test(r.local_type) ? 1.609344 * 5 : /Town/.test(r.local_type) ? 1.609344 * 3 : 1.609344 * 1
  });
  const fromNominatim = (r) => {
    const a = r.address || {};
    const nation = NATION[a.country === 'United Kingdom' ? (a.state || '') : a.country] || NATION[a.state] || null;
    const b = r.boundingbox ? [+r.boundingbox[2], +r.boundingbox[0], +r.boundingbox[3], +r.boundingbox[1]] : null;
    const poly = r.geojson && /Polygon/.test(r.geojson.type) ? r.geojson : null;
    const type = (r.addresstype || r.type || 'place').replace(/_/g, ' ');
    return {
      id: 'osm:' + r.osm_type + '/' + r.osm_id, label: r.name || r.display_name.split(',')[0], sub: r.display_name.split(',').slice(1, 4).join(',').trim(),
      type: type.charAt(0).toUpperCase() + type.slice(1), lat: +r.lat, lon: +r.lon, bbox: b, geometry: poly, nation, source: 'Nominatim (OpenStreetMap)',
      osmUrl: 'https://www.openstreetmap.org/' + r.osm_type + '/' + r.osm_id, newsName: r.name || null,
      defaultRadiusKm: poly ? null : 1.609344 * 3, isBoundary: !!poly
    };
  };

  Q.search = async (text, signal) => {
    const q = String(text || '').trim();
    if (!q) return { candidates: [], errors: [] };
    const errors = [];
    if (PC_FULL.test(q)) {
      try {
        const j = await H().json('https://api.postcodes.io/postcodes/' + encodeURIComponent(q.replace(/\s+/g, '')), { signal });
        return { candidates: [fromPostcode(j.result)], errors };
      } catch (e) {
        if (e.status === 404) {
          try { const t = await H().json('https://api.postcodes.io/terminated_postcodes/' + encodeURIComponent(q.replace(/\s+/g, '')), { signal }); return { candidates: [Object.assign(fromPostcode({ postcode: t.result.postcode, latitude: t.result.latitude, longitude: t.result.longitude, country: '' }), { sub: 'Terminated postcode (' + t.result.year_terminated + ')' })], errors }; } catch (e2) { /* fall through */ }
          return { candidates: [], errors: ['Postcode not found'] };
        }
        errors.push('postcodes.io: ' + e.message);
      }
    }
    if (PC_OUT.test(q)) {
      try { const j = await H().json('https://api.postcodes.io/outcodes/' + encodeURIComponent(q), { signal }); if (j.result) return { candidates: [fromOutcode(j.result)], errors }; }
      catch (e) { if (e.status !== 404) errors.push('postcodes.io: ' + e.message); }
    }
    const [places, nomi] = await Promise.allSettled([
      H().json('https://api.postcodes.io/places?' + H().qs({ q, limit: 25 }), { signal }),
      H().json('https://nominatim.openstreetmap.org/search?' + H().qs({ q, format: 'jsonv2', countrycodes: 'gb', addressdetails: 1, polygon_geojson: 1, polygon_threshold: 0.0008, limit: 8, 'accept-language': 'en' }), { signal, timeoutMs: 20000 })
    ]);
    let cands = [];
    const lower = q.toLowerCase();
    if (places.status === 'fulfilled' && places.value && places.value.result) {
      const exact = places.value.result.filter((p) => (p.name_1 || '').toLowerCase() === lower || (p.name_2 || '').toLowerCase() === lower);
      const pick = exact.length ? exact : places.value.result.slice(0, 6);
      const order = { City: 0, Town: 1, Village: 2, 'Suburban Area': 3, Hamlet: 4, 'Other Settlement': 5 };
      cands = pick.sort((a, b) => (order[a.local_type] ?? 9) - (order[b.local_type] ?? 9)).map(fromPlace);
    } else if (places.status === 'rejected') errors.push('postcodes.io places: ' + places.reason.message);
    if (nomi.status === 'fulfilled' && Array.isArray(nomi.value)) {
      for (const r of nomi.value) {
        const c = fromNominatim(r);
        if (!R.geo.inUK(c.lat, c.lon)) continue;
        // Merge a boundary into a matching OS place rather than listing it twice.
        const twin = cands.find((x) => x.name && c.label.toLowerCase() === x.name.toLowerCase() && R.geo.haversineKm(x.lat, x.lon, c.lat, c.lon) < 6);
        if (twin) { if (c.geometry && !twin.geometry) { twin.geometry = c.geometry; twin.bbox = c.bbox; twin.isBoundary = true; twin.boundaryType = c.type; twin.osmUrl = c.osmUrl; } continue; }
        if (!cands.some((x) => x.id === c.id)) cands.push(c);
      }
    } else if (nomi.status === 'rejected') errors.push('Nominatim: ' + nomi.reason.message);
    return { candidates: cands.slice(0, 14), errors };
  };

  /* Build a search area from a chosen candidate and the user's area controls. */
  Q.makeArea = (c, opts) => {
    const o = opts || {};
    let geometry, description, radiusKm = null;
    if (o.mode === 'boundary' && c.geometry) {
      geometry = R.geo.simplifyGeometry(c.geometry, 400);
      description = 'Boundary of ' + c.label + ' (' + (c.boundaryType || c.type) + ', from OpenStreetMap via Nominatim)';
    } else if (o.mode === 'view' && o.bounds) {
      geometry = R.geo.bboxPolygon(o.bounds);
      description = 'Current map view';
    } else if (o.mode === 'polygon' && o.polygon) {
      geometry = o.polygon;
      description = 'Custom drawn area';
    } else {
      radiusKm = o.radiusKm || c.defaultRadiusKm || 4.828;
      geometry = R.geo.circlePolygon(c.lat, c.lon, radiusKm);
      description = R.geo.fmtDist(radiusKm, o.units || 'mi') + ' radius around ' + c.label;
    }
    const bbox = R.geo.bboxOfGeometry(geometry);
    const center = o.mode === 'view' || o.mode === 'polygon' ? R.geo.centroidOfBbox(bbox) : { lat: c.lat, lon: c.lon };
    return {
      label: o.mode === 'view' ? 'Map view' : o.mode === 'polygon' ? 'Drawn area' : c.label, candidate: c, mode: o.mode || 'radius', radiusKm, geometry, bbox, center,
      areaKm2: R.geo.polygonAreaKm2(geometry), nations: R.geo.nationsForBbox(bbox), primaryNation: c.nation || null,
      newsName: o.mode === 'view' || o.mode === 'polygon' ? (c.newsName || null) : (c.newsName || c.label), description
    };
  };

  R.geocode = Q;
})(globalThis.RELIC = globalThis.RELIC || {});
