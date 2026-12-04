# Map architecture

- **Engine:** MapLibre GL JS 4.7.1 (BSD-3), loaded at a pinned version.
- **Base tiles:** OpenFreeMap vector tiles (OpenMapTiles schema, OSM data), with no key and no account. The style JSON is RELIC's own (`app/src/ui/mapstyles.js`), so the provider can be swapped by changing `TILE_URL` and `GLYPHS` (for example to self-hosted PMTiles or a commercial OpenMapTiles host). If the vector provider fails repeatedly, RELIC switches to OSM standard raster tiles and says so (light use only, per the OSMF tile policy).
- **Styles built:**
  - **Relic Dark:** charcoal ground, forest-green landcover, muted roads, bronze motorways, readable parchment labels
  - **Atlas:** light cartographic
  - **Industrial:** muted greys, highlighted industrial and railway landuse, bold dashed rail
  - **Minimal**
  - **Not built:** Topographic, Satellite. Both need licensed terrain or aerial providers; they are listed as missing in IMPLEMENTATION_STATUS.md.
- **Historical:** NLS georeferenced Ordnance Survey layers (CC BY, NLS) via MapTiler, with the user's own key. Time Machine offers swipe, side-by-side and overlay modes with opacity, a layer year/coverage legend, synced movement, a target marker, and a deep link to the NLS side-by-side viewer at the same spot (which works without a key).
- **Results layer:** one clustered GeoJSON source. Marker icons are drawn at load time on a canvas: shape by evidence class, category glyph inside, colour as a secondary cue. Cluster expansion runs on click. A hover popup gives the name and status, and a bronze selection halo marks the open dossier. Labels appear from zoom 14.5.
- **Controls:** zoom, compass and rotation, scale bar (miles or km), compact attribution, style switcher, layer toggles per marker class, search-boundary visibility, legend, search this view, draw shape, distance measurement. Esc cancels any tool.
- **Accessibility:** every map result is also in the virtualised list, and the list is the default when the map cannot load.
- **Sensitive data:** generalised locations are rounded to 0.01° (~1 km) before they reach the map, list, dossier or exports. No routes or access directions are generated anywhere.
