# Development handoff

## Where things stand (end of batch 1, 4 Dec 2026)

A working, live-tested research application runs from `dist/RELIC.html` in Chrome or Edge. It covers the mandatory demonstration flow (spec §71) end to end with real data from all four UK nations. The native Windows build, database, installer and most explorer tools are not built yet. See IMPLEMENTATION_STATUS.md and KNOWN_ISSUES.md.

## Exact next implementation tasks

1. **Tauri v2 shell** (needs a Windows machine or CI with Rust, MSVC and WebView2):
   - `cargo create-tauri-app`, set `frontendDist` to `../app`, and copy MapLibre 4.7.1 (`maplibre-gl.js`/`.css`) into `app/vendor/` with SRI, replacing the jsDelivr tags.
   - Add a Rust command `http_get(url, opts)` / `http_post` using `reqwest`, with an allow-list identical to the CSP `connect-src`. Change `connectors/http.js` to use `window.__TAURI__` when present. This removes the browser CORS limit (GDELT).
   - Custom title bar (`decorations: false` plus a drag region and window-control buttons), keeping snap layouts.
   - Keys in Windows Credential Manager (`keyring` crate).
   - NSIS installer with logo assets (`app/assets/icons/relic.ico`, PNG sizes), repair/upgrade/uninstall, and a "keep my data" option.
2. **SQLite store** (`rusqlite` + R*Tree + FTS5): migrate `relic.v1` localStorage data on first run (backup first). Persist raw SourceRecords per job so manual merge/split applies without rescanning.
3. **Calibration set** for evidence labels (EVIDENCE_MODEL.md).
4. **planning.data.gov.uk:** re-test, and move to LPA-scoped queries.
5. **Overpass resilience:** regional extracts or a second instance, plus category-split queries.

## Conventions

- `core/` is pure and tested. Any change to meaning (status, access, safety) needs a test.
- Connectors declare licence, attribution, limits, caching and coverage, and throw `SourceError` with a kind.
- Never fabricate data or progress. Synthetic fixtures live only in `tests/` and are labelled.
- RELIC is independent of the owner's Waver project.
