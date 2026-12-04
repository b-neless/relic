# Development handoff

## Where things stand (end of batch 2, 4 Dec 2026)

- **Windows desktop app (Tauri v2):** built, installed, launched and uninstalled on GitHub's Windows Server 2025 runners on every push. CI also drives the installed app through a separate test build (details below). Results are on the `ci-results` branch.
- **Browser build** (`dist/RELIC.html`): unit, offline UI and accessibility tests run on Linux CI. Results are on `ci-results-web`.
- **Explorer tools, Area Watch, the research assistant, corrections, research tabs, collection files and the settings sections** are built and tested (see IMPLEMENTATION_STATUS.md). Community is blocked because it needs a server.

## How the Windows build works

- `scripts/build.mjs` → `dist/RELIC.html`. Then `scripts/build-desktop.mjs <maplibre dist>` → `desktop-dist/index.html` with MapLibre vendored and the desktop CSP.
- `src-tauri/`:
  - `http.rs`: allow-listed `reqwest` client.
  - `store.rs`: SQLite key-value mirror, `VACUUM INTO` backups and `app_info`.
  - `lib.rs`: Credential Manager secrets, `save_export` to Downloads\RELIC, the tray, window clamping, the window-state and opener plugins.
- The workflow `.github/workflows/windows-desktop.yml`:
  1. Builds the release installer, keeps it aside, and smoke-tests it: silent install, two launches, screenshots, SQLite present, uninstall.
  2. Builds a **CI test build** with `src-tauri/tauri.ci-debug.conf.json`. Its only difference is a WebView2 remote-debugging port, which Tauri would otherwise override.
  3. Installs the test build and runs `scripts/ci-windows-e2e.mjs` over CDP: one live search through the native client, save, wipe the webview storage, relaunch and restore from SQLite, a Credential Manager round trip, and an export to Downloads\RELIC. Then it uninstalls.
  4. Publishes a pre-release only when run manually with `release: true`. **Only the release installer is ever uploaded or published.**

## Exact next tasks

1. **Run the release on the owner's PC** (needs the owner to download and run the installer; SmartScreen will warn because it is unsigned).
2. **Live checks needing a key or a person:** MapTiler (Time Machine, Satellite, Topographic), Open-Meteo and OSRM in Plans, an NVDA or Narrator pass.
3. **Normalised SQLite schema** with R*Tree and FTS5, keeping raw records per job (see ROADMAP).
4. **planning.data.gov.uk:** re-test and move to LPA-scoped queries.
5. **Calibration set** for the evidence labels.
6. **Code signing** if a certificate becomes available.

## Conventions

- `core/` is pure and tested. Any change to meaning (status, access, safety, authorisation, diffs, assistant answers) needs a test.
- Connectors declare licence, attribution, limits, caching and coverage, and throw `SourceError` with a kind.
- Never fabricate data or progress. Synthetic fixtures live only in `tests/` and are labelled SYNTHETIC.
- Tests must keep RELIC's CSP on: poll with `page.evaluate`, never `waitForFunction`.
- RELIC is independent of the owner's Waver project.
