/* RELIC map engine (MapLibre GL JS): clustered evidence markers with shape +
   colour + category glyph, search boundary, style switching, measuring and
   area drawing. The app keeps working as a list if the map cannot load. */
(function (R) {
  'use strict';
  const V = { available: false, map: null };
  let data = { type: 'FeatureCollection', features: [] };
  let area = null, selectedId = null, hiddenMarkers = new Set(), styleId = 'relic-dark', units = 'mi';
  const handlers = { select: [], hover: [] };
  const tool = { mode: null, pts: [], cb: null };

  const markerKeys = () => Object.keys(R.status.MARKERS);
  const catKeys = () => R.taxonomy.CATEGORIES.map((c) => c.id);

  /* Draw marker icons (shape by status class, glyph by category) to ImageData. */
  const drawIcon = (marker, cat, ratio) => {
    const m = R.status.MARKERS[marker], c = R.taxonomy.byId[cat];
    const s = 30 * ratio, cv = document.createElement('canvas');
    cv.width = s; cv.height = s;
    const x = cv.getContext('2d');
    x.scale(ratio * 30 / 24, ratio * 30 / 24);
    const ring = m.shape === 'ring';
    x.fillStyle = ring ? '#1B211C' : m.color; x.strokeStyle = ring ? m.color : '#0b0e0c'; x.lineWidth = ring ? 2.4 : 1.2;
    x.beginPath();
    if (m.shape === 'circle' || m.shape === 'ring') x.arc(12, 12, ring ? 9.2 : 10, 0, Math.PI * 2);
    else if (m.shape === 'diamond') { x.moveTo(12, 1.5); x.lineTo(22.5, 12); x.lineTo(12, 22.5); x.lineTo(1.5, 12); x.closePath(); }
    else if (m.shape === 'square') x.rect(2.5, 2.5, 19, 19);
    else if (m.shape === 'roundsquare') { if (x.roundRect) x.roundRect(2, 2, 20, 20, 7); else x.rect(2, 2, 20, 20); }
    else if (m.shape === 'triangle') { x.moveTo(12, 1.8); x.lineTo(22.6, 21.2); x.lineTo(1.4, 21.2); x.closePath(); }
    x.fill(); x.stroke();
    x.save();
    if (m.shape === 'triangle') { x.translate(7.5, 9.4); x.scale(0.38, 0.38); } else { x.translate(6.6, 6.6); x.scale(0.45, 0.45); }
    x.fillStyle = ring ? m.color : '#0b0e0c';
    try { x.fill(new Path2D(c.icon), 'evenodd'); } catch (e) { /* Path2D unsupported */ }
    x.restore();
    return x.getImageData(0, 0, s, s);
  };
  const addImages = () => {
    const r = 2;
    for (const mk of markerKeys()) for (const ct of catKeys()) {
      const id = 'm-' + mk + '-' + ct;
      if (!V.map.hasImage(id)) V.map.addImage(id, drawIcon(mk, ct, r), { pixelRatio: r });
    }
  };

  const filterExpr = () => hiddenMarkers.size ? ['!', ['in', ['get', 'marker'], ['literal', Array.from(hiddenMarkers)]]] : true;

  const addLayers = () => {
    const map = V.map;
    addImages();
    map.addSource('area', { type: 'geojson', data: area || { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'area-fill', type: 'fill', source: 'area', paint: { 'fill-color': '#C4AD78', 'fill-opacity': 0.05 } });
    map.addLayer({ id: 'area-line', type: 'line', source: 'area', paint: { 'line-color': '#C4AD78', 'line-width': 2, 'line-dasharray': [3, 2], 'line-opacity': 0.9 } });
    map.addSource('tool', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'tool-line', type: 'line', source: 'tool', paint: { 'line-color': '#86AF87', 'line-width': 2.5, 'line-dasharray': [2, 1] } });
    map.addLayer({ id: 'tool-pt', type: 'circle', source: 'tool', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 4, 'circle-color': '#86AF87', 'circle-stroke-color': '#101411', 'circle-stroke-width': 1.5 } });
    const st = (R.store && R.store.data().settings) || {};
    const ms = { small: 0.8, normal: 1, large: 1.3 }[st.markerSize || 'normal'] || 1;
    map.addSource('results', { type: 'geojson', data: filteredData(), cluster: st.clustering !== false, clusterRadius: 44, clusterMaxZoom: 15, promoteId: 'id' });
    map.addLayer({ id: 'clusters', type: 'circle', source: 'results', filter: ['has', 'point_count'], paint: { 'circle-color': ['step', ['get', 'point_count'], '#3d4a3e', 20, '#4b5a4c', 80, '#5d6b55'], 'circle-stroke-color': '#C4AD78', 'circle-stroke-width': 1.5, 'circle-radius': ['step', ['get', 'point_count'], 15, 20, 19, 80, 24] } });
    map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'results', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': R.mapstyles.FONT_B, 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#E8E2D4' } });
    map.addLayer({ id: 'sel-halo', type: 'circle', source: 'results', filter: ['==', ['get', 'id'], selectedId || ''], paint: { 'circle-radius': 19, 'circle-color': 'rgba(196,173,120,.18)', 'circle-stroke-color': '#C4AD78', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'points', type: 'symbol', source: 'results', filter: ['!', ['has', 'point_count']], layout: { 'icon-image': ['concat', 'm-', ['get', 'marker'], '-', ['get', 'cat']], 'icon-allow-overlap': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.75 * ms, 15, 1 * ms] } });
    map.addLayer({ id: 'labels', type: 'symbol', source: 'results', minzoom: 14.5, filter: ['!', ['has', 'point_count']], layout: { 'text-field': ['get', 'name'], 'text-font': R.mapstyles.FONT, 'text-size': 11.5, 'text-offset': [0, 1.4], 'text-anchor': 'top', 'text-max-width': 10, 'text-optional': true }, paint: { 'text-color': R.mapstyles.palette(styleId).place || '#E8E2D4', 'text-halo-color': R.mapstyles.palette(styleId).halo || '#101411', 'text-halo-width': 1.5 } });
    if (V.nls) addNls(V.nls.layer, V.nls.key, V.nls.opacity);
  };

  const filteredData = () => hiddenMarkers.size ? { type: 'FeatureCollection', features: data.features.filter((f) => !hiddenMarkers.has(f.properties.marker)) } : data;

  V.init = (container, opts) => {
    styleId = (opts && opts.style) || styleId; units = (opts && opts.units) || units;
    if (typeof maplibregl === 'undefined') { V.available = false; return false; }
    try {
      V.map = new maplibregl.Map({ container, style: V.styleFor(styleId) || R.mapstyles.build('relic-dark'), center: [-2.6, 54.3], zoom: 5.1, attributionControl: false, dragRotate: true, pitchWithRotate: false, maxPitch: 0, hash: false });
    } catch (e) { V.available = false; V.error = e.message; return false; }
    V.available = true;
    const map = V.map;
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'RELIC · Search data: see Sources' }), 'bottom-right');
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'top-right');
    V.scale = new maplibregl.ScaleControl({ maxWidth: 120, unit: units === 'km' ? 'metric' : 'imperial' });
    map.addControl(V.scale, 'bottom-right');
    let failedTiles = 0;
    map.on('error', (e) => {
      const msg = e && e.error && e.error.message || '';
      if (/openfreemap/i.test(msg) || (e.sourceId === 'omt')) { failedTiles++; if (failedTiles === 6 && !V.fallback) { V.fallback = true; V.onProviderFail && V.onProviderFail(); } }
    });
    map.on('style.load', () => { try { addLayers(); } catch (e) { /* layers already exist */ } V.onStyle && V.onStyle(); });
    map.on('click', 'clusters', async (e) => {
      const f = e.features[0];
      try { const z = await map.getSource('results').getClusterExpansionZoom(f.properties.cluster_id); map.easeTo({ center: f.geometry.coordinates, zoom: z + 0.2 }); } catch (err) { map.easeTo({ center: f.geometry.coordinates, zoom: map.getZoom() + 2 }); }
    });
    map.on('click', 'points', (e) => { if (tool.mode) return; const id = e.features[0].properties.id; handlers.select.forEach((h) => h(id)); });
    let pop = null;
    map.on('mousemove', 'points', (e) => {
      if (tool.mode) return;
      map.getCanvas().style.cursor = 'pointer';
      const p = e.features[0].properties;
      if (!pop) pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, maxWidth: '260px' });
      pop.setLngLat(e.features[0].geometry.coordinates).setHTML('<strong>' + R.util.esc(p.name) + '</strong><br><span style="opacity:.75">' + R.util.esc(p.statusLabel) + '</span>').addTo(map);
      handlers.hover.forEach((h) => h(p.id));
    });
    map.on('mouseleave', 'points', () => { map.getCanvas().style.cursor = ''; if (pop) pop.remove(); handlers.hover.forEach((h) => h(null)); });
    map.on('mouseenter', 'clusters', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'clusters', () => { map.getCanvas().style.cursor = ''; });
    map.on('click', (e) => { if (tool.mode) toolClick(e.lngLat); });
    map.on('dblclick', (e) => { if (tool.mode === 'draw') { e.preventDefault(); V.finishTool(); } });
    return true;
  };

  V.useFallback = () => { if (!V.map) return; V.map.setStyle(Object.assign(R.mapstyles.rasterFallback(), { glyphs: R.mapstyles.GLYPHS })); };
  V.styleFor = (id) => {
    if (R.mapstyles.needsKey(id)) { const key = R.store.secret('maptiler'); if (key) return R.mapstyles.keyedStyle(id, key); return null; }
    return R.mapstyles.build(id);
  };
  V.setStyle = (id) => {
    const st = V.styleFor(id);
    if (!st) { R.dom.toast('Satellite and Topographic use MapTiler imagery with your own free key. Add it in Settings → Maps.', 'warn', 7000); return false; }
    styleId = id; if (V.map) { V.fallback = false; V.map.setStyle(st); } return true;
  };
  V.reload = () => { if (V.map && styleId) V.setStyle(styleId); };
  V.setUnits = (u) => { units = u; if (V.scale) V.scale.setUnit(u === 'km' ? 'metric' : 'imperial'); };
  V.on = (ev, fn) => handlers[ev].push(fn);

  V.setArea = (geometry) => {
    area = geometry ? { type: 'Feature', geometry, properties: {} } : { type: 'FeatureCollection', features: [] };
    if (V.map && V.map.getSource('area')) V.map.getSource('area').setData(area);
  };
  V.setResults = (entities) => {
    data = { type: 'FeatureCollection', features: entities.map((e) => ({ type: 'Feature', id: e.id, geometry: { type: 'Point', coordinates: [e.lon, e.lat] }, properties: { id: e.id, name: e.name, marker: e.marker, cat: e.categories[0] || 'heritage', statusLabel: e.status.label } })) };
    if (V.map && V.map.getSource('results')) V.map.getSource('results').setData(filteredData());
  };
  V.setHiddenMarkers = (set) => { hiddenMarkers = new Set(set); if (V.map && V.map.getSource('results')) V.map.getSource('results').setData(filteredData()); };
  V.select = (id, fly) => {
    selectedId = id;
    if (!V.map || !V.map.getLayer('sel-halo')) return;
    V.map.setFilter('sel-halo', ['all', ['!', ['has', 'point_count']], ['==', ['get', 'id'], id || '']]);
    if (fly && id) {
      const f = data.features.find((x) => x.properties.id === id);
      if (f) V.map.easeTo({ center: f.geometry.coordinates, zoom: Math.max(V.map.getZoom(), 15.2), duration: 600 });
    }
  };
  V.fit = (bbox, pad) => { if (V.map && bbox) V.map.fitBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding: pad || 40, duration: 700, maxZoom: 15 }); };
  V.flyTo = (lat, lon, z) => { if (V.map) V.map.easeTo({ center: [lon, lat], zoom: z || 13, duration: 700 }); };
  V.bounds = () => { if (!V.map) return null; const b = V.map.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; };
  V.view = () => V.map ? { center: V.map.getCenter(), zoom: V.map.getZoom() } : null;
  V.resize = () => { if (V.map) V.map.resize(); };

  /* Historic overlay on the main map (Time Machine "overlay" mode reuses the same helper). */
  const addNls = (layer, key, opacity) => {
    const map = V.map;
    if (map.getLayer('nls')) map.removeLayer('nls');
    if (map.getSource('nls')) map.removeSource('nls');
    map.addSource('nls', { type: 'raster', tiles: [R.enrich.nlsTiles(layer, key)], tileSize: 256, maxzoom: 17, attribution: 'Historic map: <a href="https://maps.nls.uk/">National Library of Scotland</a> (CC BY) via MapTiler' });
    map.addLayer({ id: 'nls', type: 'raster', source: 'nls', paint: { 'raster-opacity': opacity == null ? 0.75 : opacity } }, 'area-fill');
  };
  V.setNls = (cfg) => { V.nls = cfg; if (!V.map || !V.map.isStyleLoaded()) return; if (!cfg) { if (V.map.getLayer('nls')) V.map.removeLayer('nls'); if (V.map.getSource('nls')) V.map.removeSource('nls'); return; } addNls(cfg.layer, cfg.key, cfg.opacity); };

  /* Measuring and drawing */
  const toolData = () => {
    const feats = tool.pts.map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p }, properties: {} }));
    if (tool.pts.length > 1) feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: tool.mode === 'draw' ? tool.pts.concat([tool.pts[0]]) : tool.pts }, properties: {} });
    return { type: 'FeatureCollection', features: feats };
  };
  const toolClick = (ll) => {
    tool.pts.push([ll.lng, ll.lat]);
    V.map.getSource('tool').setData(toolData());
    if (tool.mode === 'measure') {
      let km = 0; for (let i = 1; i < tool.pts.length; i++) km += R.geo.haversineKm(tool.pts[i - 1][1], tool.pts[i - 1][0], tool.pts[i][1], tool.pts[i][0]);
      tool.cb && tool.cb({ km, points: tool.pts.length });
    } else tool.cb && tool.cb({ points: tool.pts.length });
  };
  V.startTool = (mode, cb, done) => {
    if (!V.map) return;
    V.cancelTool();
    tool.mode = mode; tool.pts = []; tool.cb = cb; tool.done = done;
    V.map.getCanvas().style.cursor = 'crosshair';
    if (mode === 'draw') V.map.doubleClickZoom.disable();
  };
  V.finishTool = () => {
    if (tool.mode === 'draw' && tool.pts.length >= 3 && tool.done) {
      const ring = tool.pts.concat([tool.pts[0]]);
      tool.done({ type: 'Polygon', coordinates: [ring] });
    }
    V.cancelTool(true);
  };
  V.cancelTool = (keepDone) => {
    if (!V.map) return;
    const wasDraw = tool.mode === 'draw';
    tool.mode = null; tool.pts = []; if (!keepDone) tool.done = null;
    if (V.map.getSource('tool')) V.map.getSource('tool').setData({ type: 'FeatureCollection', features: [] });
    V.map.getCanvas().style.cursor = '';
    if (wasDraw) setTimeout(() => V.map.doubleClickZoom.enable(), 300);
  };
  V.toolMode = () => tool.mode;

  R.mapview = V;
})(globalThis.RELIC = globalThis.RELIC || {});
