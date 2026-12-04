# Architecture

RELIC is in its first vertical slice: a **local-first web application** (plain JavaScript, no build-time framework) that runs from one HTML file in Chrome or Edge and queries public UK sources directly from the user's machine. The same `app/` folder is meant to become the front end of a Tauri desktop build (see `DEVELOPMENT_HANDOFF.md`). That build is **not built yet**.

```
app/
  index.html               development entry (loads each module separately)
  styles/relic.css         identity, layout, components
  src/core/                pure logic, no DOM, no network (unit-tested in Node)
    util.js geo.js taxonomy.js lifecycle.js news.js status.js resolve.js safety.js store.js report.js
  src/connectors/          network layer and data sources
    http.js                timeouts, cancellation, per-host spacing, readable errors
    geocode.js             postcodes.io + Nominatim place resolution, search-area builder
    sources.js             area connectors (OSM, Wikidata, NHLE, HAR, HES, Cadw, NI HED, planning, GDELT)
    enrich.js              per-dossier lookups (Commons photos, Wikipedia, Wikidata investigation, NLS tiles, sun times)
  src/pipeline.js          17-stage research job with real progress, cancellation and partial results
  src/ui/                  dom.js mapstyles.js mapview.js dossier.js views.js app.js
dist/RELIC.html            single-file build (scripts/build.mjs inlines everything except MapLibre)
tests/                     unit tests (Node) and offline end-to-end test (Playwright + Chrome)
```

## Why this shape

- **Classic scripts on a shared namespace (`globalThis.RELIC`)** so the app works from `file://` (ES modules are blocked there), inside a webview, and in Node tests without a bundler. This build environment had no package registry access, so no npm dependencies are used. The one runtime library is MapLibre GL JS 4.7.1, loaded from jsDelivr at a pinned version.
- **Pure core and impure edges.** Everything that decides meaning (lifecycle tags, closure language, status, evidence, entity resolution, safety) is in `src/core` and is tested with synthetic fixtures. Connectors only fetch and normalise.
- **Source records → entities.** Each connector returns `SourceRecord`s. `resolve.build()` groups them into entities, keeping the reason for every link. `status.js` derives five separate assessments. `safety.js` runs last, before anything is shown or exported.

## Data flow of one search

1. `geocode.search()` resolves the text (full postcode, postcode district, OS Open Names place, or Nominatim for counties, local authorities, Northern Ireland and boundaries). Ambiguous names return a list for the user to choose from.
2. `geocode.makeArea()` builds the search geometry: radius circle, administrative boundary, current map view or a drawn polygon.
3. `pipeline.run()` decides which connectors apply (by nation, mode, area-size budget and the user's settings) and runs them in parallel. Each runs in isolation with its own timeout and error.
4. Records are clipped to the exact shape, resolved, linked to news headlines, assessed, passed through the safety rules, summarised and cached locally.

## Storage

- `store.js` keeps settings, the library (saved dossier snapshots, notes, tags), collections, overrides (manual merge/split), search history, filter presets and last session in `localStorage` under `relic.v1`. It has a schema version and keeps a backup copy before any import, upgrade or clear.
- The last result set is cached separately (`relic.v1.snapshot`), so reopening RELIC shows it, marked as cached.
- **Planned:** SQLite with spatial and FTS5 indexes in the Tauri build (the spec's suggested entities map onto `SourceRecord`, entity, claim, event, collection and so on). Not implemented.

## Performance notes (measured, see TESTING.md)

- The map uses MapLibre's built-in clustering. The results list is virtualised, so only visible rows render.
- Overpass is the slowest source (tens of seconds on dense towns). Lifecycle keys are queried explicitly instead of by key regex. Area is capped at 3,000 km².
- Wikidata is split into two lighter queries after a single combined query timed out live on Dundee.
