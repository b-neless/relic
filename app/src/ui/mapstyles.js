/* RELIC original map styles over OpenFreeMap vector tiles (OpenMapTiles schema,
   OpenStreetMap data). Provider-independent: swap TILE_URL/GLYPHS to self-host. */
(function (R) {
  'use strict';
  const M = {};
  M.TILE_URL = 'https://tiles.openfreemap.org/planet';
  M.GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
  M.FONT = ['Noto Sans Regular'];
  M.FONT_B = ['Noto Sans Bold'];
  M.FONT_I = ['Noto Sans Italic'];

  const P = {
    'relic-dark': { label: 'Relic Dark', bg: '#18201a', wood: '#1f2d22', grass: '#1c271e', farm: '#1a221b', res: '#1c231d', ind: '#25261f', rail: '#232520', cem: '#1e2a20', park: '#1f2e22', water: '#0f1b20', wline: '#16303a', bld: '#273028', bldl: '#323c33', minor: '#323a33', minorc: '#151a16', sec: '#454c43', pri: '#5a5c4f', mot: '#7d6f4c', casing: '#101411', railc: '#6f736b', bnd: '#4b5a4c', place: '#E8E2D4', place2: '#b9bfb5', halo: '#101411', road: '#98A39A', wlab: '#6f93a0' },
    'atlas': { label: 'Atlas', bg: '#efebe2', wood: '#d6e0cb', grass: '#e1e7d3', farm: '#ebe8dc', res: '#e7e2d6', ind: '#e2dccf', rail: '#e0dbd0', cem: '#d9e2cf', park: '#d3e0c5', water: '#b8cfd8', wline: '#9fbfcb', bld: '#ddd5c6', bldl: '#cbc1ae', minor: '#ffffff', minorc: '#d3cbbb', sec: '#fbf6ea', pri: '#f5e3b5', mot: '#e8c98a', casing: '#b8ad96', railc: '#8d8679', bnd: '#a99d87', place: '#20261f', place2: '#3d453d', halo: '#f7f4ed', road: '#59605a', wlab: '#4b7686' },
    'industrial': { label: 'Industrial', bg: '#d9d7d1', wood: '#c8cdc0', grass: '#cfd3c7', farm: '#d6d4cc', res: '#d3d1ca', ind: '#c4b3a0', rail: '#bfb7aa', cem: '#c6ccbd', park: '#c4cdbb', water: '#a7b7bd', wline: '#8fa3aa', bld: '#c2bfb8', bldl: '#aaa59b', minor: '#f2f1ee', minorc: '#bdb9b0', sec: '#f4f1ea', pri: '#e9e2d2', mot: '#d6c39c', casing: '#9e978a', railc: '#3f423e', bnd: '#8f877a', place: '#23272a', place2: '#3a3f42', halo: '#e9e7e2', road: '#4b4f50', wlab: '#4d6670' },
    'minimal': { label: 'Minimal', bg: '#f4f3ef', wood: '#ebeee5', grass: '#eef0e8', farm: '#f2f1ec', res: '#f0eee9', ind: '#ecebe6', rail: '#eceae4', cem: '#eaede4', park: '#e7ecdf', water: '#d6dfe2', wline: '#c7d4d8', bld: '#e9e6df', bldl: '#e0dcd3', minor: '#ffffff', minorc: '#e4e0d7', sec: '#ffffff', pri: '#ffffff', mot: '#f1e6cf', casing: '#d8d2c4', railc: '#b9b4aa', bnd: '#c9c2b4', place: '#2b302c', place2: '#5a615b', halo: '#f4f3ef', road: '#7c837d', wlab: '#6f8a93', minimal: true }
  };
  /* Licensed imagery and terrain through the user's own MapTiler key (raster map tiles, 256 px). */
  M.KEYED = {
    satellite: { label: 'Satellite (MapTiler)', tiles: 'https://api.maptiler.com/maps/satellite/256/{z}/{x}/{y}.jpg?key=', place: '#ffffff', halo: '#000000', labels: true },
    topo: { label: 'Topographic (MapTiler)', tiles: 'https://api.maptiler.com/maps/topo-v2/256/{z}/{x}/{y}.png?key=', place: '#1B211C', halo: '#ffffff', labels: false }
  };
  M.STYLES = Object.keys(P).map((k) => ({ id: k, label: P[k].label })).concat(Object.keys(M.KEYED).map((k) => ({ id: k, label: M.KEYED[k].label, needsKey: true })));
  M.needsKey = (id) => !!M.KEYED[id];
  M.keyedStyle = (id, key) => {
    const k = M.KEYED[id];
    const layers = [{ id: 'bg', type: 'background', paint: { 'background-color': '#0f1411' } }, { id: 'raster', type: 'raster', source: 'mt' }];
    const sources = { mt: { type: 'raster', tiles: [k.tiles + encodeURIComponent(key)], tileSize: 256, maxzoom: 20, attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">© MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>' } };
    if (k.labels) {
      sources.omt = { type: 'vector', url: M.TILE_URL };
      const name = ['coalesce', ['get', 'name'], ['get', 'name:latin']];
      layers.push({ id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 8, filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'village']]], layout: { 'text-field': name, 'text-font': M.FONT_B, 'text-size': 13 }, paint: { 'text-color': k.place, 'text-halo-color': k.halo, 'text-halo-width': 1.6 } });
    }
    return { version: 8, name: 'RELIC ' + k.label, glyphs: M.GLYPHS, sources, layers };
  };

  const lw = (a, b, c) => ['interpolate', ['exponential', 1.5], ['zoom'], 6, a, 12, b, 17, c];
  const name = ['coalesce', ['get', 'name'], ['get', 'name:latin']];

  M.build = (id) => {
    const c = P[id] || P['relic-dark'];
    const L = [];
    L.push({ id: 'bg', type: 'background', paint: { 'background-color': c.bg } });
    L.push({ id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', paint: { 'fill-color': ['match', ['get', 'class'], 'wood', c.wood, 'forest', c.wood, 'grass', c.grass, 'farmland', c.farm, 'wetland', c.grass, c.grass], 'fill-opacity': 0.9 } });
    L.push({ id: 'landuse', type: 'fill', source: 'omt', 'source-layer': 'landuse', paint: { 'fill-color': ['match', ['get', 'class'], 'residential', c.res, 'industrial', c.ind, 'commercial', c.ind, 'retail', c.res, 'railway', c.rail, 'cemetery', c.cem, 'quarry', c.ind, c.res], 'fill-opacity': id === 'industrial' ? 1 : 0.85 } });
    L.push({ id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': c.park, 'fill-opacity': 0.7 } });
    L.push({ id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': c.water } });
    L.push({ id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': c.wline, 'line-width': ['match', ['get', 'class'], 'river', 1.6, 'canal', 1.4, 0.7] } });
    if (!c.minimal) L.push({ id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': c.bld, 'fill-outline-color': c.bldl, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, 1] } });
    const road = (cls, color, w, min) => ({ id: 'road-' + cls.join('-'), type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: min || 0, filter: ['all', ['in', ['get', 'class'], ['literal', cls]], ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': w } });
    L.push(Object.assign(road(['minor', 'service'], c.minorc, lw(0.4, 3.2, 14), 12), { id: 'road-minor-casing' }));
    L.push(road(['minor', 'service'], c.minor, lw(0.3, 2.2, 11), 12));
    L.push(road(['track', 'path'], c.minor, lw(0.2, 0.6, 1.6), 14));
    L.push(road(['tertiary', 'secondary'], c.sec, lw(0.5, 2.6, 13), 8));
    L.push(road(['primary', 'trunk'], c.pri, lw(0.7, 3.2, 15), 6));
    L.push(road(['motorway'], c.mot, lw(0.9, 3.6, 16), 5));
    L.push({ id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 9, filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], paint: { 'line-color': c.railc, 'line-width': id === 'industrial' ? lw(0.8, 1.6, 3.2) : lw(0.5, 1.1, 2.2), 'line-dasharray': [3, 2] } });
    L.push({ id: 'boundary', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['<=', ['get', 'admin_level'], 6], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.bnd, 'line-width': ['match', ['get', 'admin_level'], 2, 1.4, 4, 1.1, 0.7], 'line-dasharray': [4, 2], 'line-opacity': 0.7 } });
    if (!c.minimal) L.push({ id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': M.FONT, 'text-size': 11 }, paint: { 'text-color': c.road, 'text-halo-color': c.halo, 'text-halo-width': 1.4 } });
    L.push({ id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'water_name', minzoom: 9, layout: { 'text-field': name, 'text-font': M.FONT_I, 'text-size': 12 }, paint: { 'text-color': c.wlab, 'text-halo-color': c.halo, 'text-halo-width': 1.2 } });
    L.push({ id: 'place-minor', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['village', 'hamlet', 'suburb', 'neighbourhood', 'quarter']]], layout: { 'text-field': name, 'text-font': M.FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11, 15, 13.5], 'text-max-width': 8 }, paint: { 'text-color': c.place2, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } });
    L.push({ id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 7, filter: ['==', ['get', 'class'], 'town'], layout: { 'text-field': name, 'text-font': M.FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 11, 13, 16], 'text-max-width': 8 }, paint: { 'text-color': c.place, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } });
    L.push({ id: 'place-city', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 4, filter: ['==', ['get', 'class'], 'city'], layout: { 'text-field': name, 'text-font': M.FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 12, 20], 'text-max-width': 8, 'text-letter-spacing': 0.04 }, paint: { 'text-color': c.place, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } });
    return { version: 8, name: 'RELIC ' + c.label, glyphs: M.GLYPHS, sources: { omt: { type: 'vector', url: M.TILE_URL } }, layers: L };
  };

  /* Fallback if the vector provider is unreachable: OSM standard raster tiles (light use only, per OSMF tile policy). */
  M.rasterFallback = () => ({ version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] });

  M.palette = (id) => P[id] || (M.KEYED[id] ? { place: M.KEYED[id].place, halo: M.KEYED[id].halo } : P['relic-dark']);
  R.mapstyles = M;
})(globalThis.RELIC = globalThis.RELIC || {});
