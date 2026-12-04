# Architecture

RELIC is a **local-first application** in plain JavaScript (no framework). The same `app/` front end runs two ways:

- **Windows desktop app** (Tauri v2, `src-tauri/`): native HTTP client, SQLite store, Windows Credential Manager, custom title bar, tray, window-state memory and an NSIS installer. It is built and tested on GitHub's Windows runners (`.github/workflows/windows-desktop.yml`).
- **Single HTML file** (`dist/RELIC.html`) for Chrome or Edge, with the same features except the native ones.

```
app/
  index.html               development entry (loads each module separately)
  styles/relic.css         identity, layout, components
  src/core/                pure logic, no DOM, no network (unit-tested in Node)
    util.js geo.js taxonomy.js lifecycle.js news.js status.js resolve.js safety.js store.js report.js
    explorer.js            authorised-visit rules, permission status, trip legs, EXIF reader
    watch.js               Area Watch fingerprints and honest diffs
    assistant.js           grounded question answering with citations
    corrections.js         local corrections with evidence rules and history
    share.js               collection files (build, validate, safety re-check)
  src/storage/media.js     private journal media in IndexedDB, metadata-free export copies
  src/desktop.js           Tauri bridge: native HTTP transport, SQLite mirror, secrets, exports, title bar
  src/connectors/          network layer and data sources
    http.js                timeouts, cancellation, per-host spacing, readable errors
    geocode.js             postcodes.io + Nominatim place resolution, search-area builder
    sources.js             area connectors (OSM, Wikidata, NHLE, HAR, HES, Cadw, NI HED, planning, GDELT)
    enrich.js              per-dossier lookups (Commons photos, Wikipedia, Wikidata investigation, NLS tiles, sun times)
  src/pipeline.js          17-stage research job with real progress, cancellation and partial results
  src/ui/                  dom.js mapstyles.js mapview.js dossier.js views.js app.js
                           explorer.js (Journal, Permissions, Plans, Events, Calendar) watch.js assistant.js sound.js
src-tauri/                 Rust: http.rs (allow-listed reqwest), store.rs (SQLite kv + backup), lib.rs (secrets, exports, tray)
scripts/                   build.mjs (single file), build-desktop.mjs (vendored MapLibre, desktop CSP), CI smoke and in-app tests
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

- `store.js` keeps settings, the library (saved dossier snapshots, notes, tags), collections, explorer records (journal, permissions, plans, events, watches, corrections, feed), overrides, search history and last session as one versioned document (`relic.v1`). The last result set is cached separately (`relic.v1.snapshot`) and labelled as cached when reopened. A backup is made before any import, upgrade or clear.
- **Windows app:** every write is mirrored to SQLite (`relic.sqlite`, WAL mode, table `kv`) through `store_write`, and on launch SQLite is the source that restores the webview's storage. CI proves this by wiping the webview storage between launches. `store_backup` writes a `VACUUM INTO` copy.
- Journal photos and permission documents are blobs in IndexedDB (`relic-media`), never in the JSON document.
- **Not done:** a normalised relational schema with R*Tree spatial and FTS5 indexes (the spec's entity tables). The key-value mirror gives durability and backups, not spatial queries. Raw source records are still not persisted between sessions.

## Performance notes (measured, see TESTING.md)

- The map uses MapLibre's built-in clustering. The results list is virtualised, so only visible rows render.
- Overpass is the slowest source (tens of seconds on dense towns). Lifecycle keys are queried explicitly instead of by key regex. Area is capped at 3,000 km².
- Wikidata is split into two lighter queries after a single combined query timed out live on Dundee.

## Desktop specifics

- `desktop.js` runs before the app boots when `window.__TAURI__` exists. It replaces `http.transport` with the `http_request` command, restores storage from SQLite, mirrors writes, loads the MapTiler key from Credential Manager, adds the custom title bar (drag region, minimise, maximise, close, F11), and routes external links and saved reports to the system opener.
- `scripts/build-desktop.mjs` vendors MapLibre 4.7.1 from the npm tarball and writes a desktop CSP with no CDN.
- The window is clamped to the monitor on launch, and its size and position are remembered (window-state plugin). Closing the window quits; the tray menu offers Show and Quit.

## Explorer, Area Watch and the assistant

- **Plans** accept a destination only if `explorer.authorisation()` finds evidenced public access, a current written permission, or a recorded official event on the plan's date. Building condition is never an input.
- **Area Watch** stores a fingerprint per followed area. `watch.diff()` reports a place as no longer returned only when every source that described it answered, and never calls that demolition. Checks run only while the app is open, one at a time, and yield to the user's own searches.
- **Ask RELIC** (`assistant.js`) routes a question to an intent, finds the place by name tokens (or uses the open dossier), and builds facts with numbered citations, inferences labelled as such, and explicit unknowns. Evasion and trespass requests are refused, with legitimate routes offered instead.
