# RELIC

**Discover the forgotten.** RELIC is a UK urban-heritage research application. Search any area of England, Scotland, Wales or Northern Ireland and it queries official heritage registers, OpenStreetMap, Wikidata, planning data and recent news. It links the evidence for each place and shows how strong that evidence is, with history, current status and access kept apart, because a closed business is not an empty building and an empty building is not an invitation.

## ⬇ [Download RELIC for Windows (RELIC-Setup.exe)](https://github.com/b-neless/relic/releases/latest/download/RELIC-Setup.exe)

One click downloads the installer. Double-click it, then press **Next**, **Next**, **Finish** and RELIC opens. It installs for your Windows user only: no administrator rights, about 10 MB. Windows 10 and 11 (64-bit).

> The installer isn't code-signed yet, so Windows may show **"Windows protected your PC"**. Choose **More info → Run anyway**. Each installer is built from this repository and tested automatically on Windows before release ([all releases](https://github.com/b-neless/relic/releases)).

![RELIC research results for Kidderminster (live data)](docs/screenshots/live-01-kidderminster-results.jpg)

![The installed Windows app during an automated test on a GitHub Windows runner (live data)](docs/screenshots/windows-ci-app-03-dossier.png)

## Run it

**Windows app.** Use the download link at the top of this page (always the latest release). To remove RELIC later, go to Windows Settings → Apps → Installed apps → RELIC → Uninstall. Your saved research stays in `%APPDATA%\uk.relic.heritage` unless you delete it.

**In a browser.** Open `dist/RELIC.html` in Chrome or Edge with an internet connection. Nothing to install.

Then type a town, postcode, county, or a question such as *"former mills near Bradford"*, and press **Scan**.

Historic map comparison (Time Machine) and the Satellite and Topographic styles need a free non-commercial MapTiler key, added in Settings → Maps.

## What it does

- **Research:** UK place search with an ambiguity chooser; radius, boundary, map-view and drawn areas; research tabs.
  - Live connectors: OpenStreetMap lifecycle features, Wikidata, Historic England listed buildings and Heritage at Risk, Historic Environment Scotland, Cadw, NI Historic Environment Division (four registers), brownfield registers (Deep mode), and GDELT news (with a link and import when the provider refuses).
  - A 17-stage pipeline with real progress, per-stage timings, cancellation and partial results.
- **Evidence:** entity resolution with reasons and an official-ID merge guard, and five separate assessments (identity, history, current status, access, freshness). A closed business is never treated as an empty building, and condition never implies access.
- **Safety and privacy:** no vacant private homes, no operational military or infrastructure; hazardous underground features generalised to ~1 km; local-only mode; no analytics.
- **Map and dossiers:** MapLibre with RELIC's own styles, clustering, shape plus colour markers, measuring and drawing. Dossiers with timeline, evidence, attributed photos, Wikipedia, Historical Investigation, visiting information and light times.
- **Ask RELIC:** answers from the retrieved records only, with numbered citations; inference and unknowns are kept apart; evasion advice is refused. An optional local model (Ollama) can reword answers, always marked unverified.
- **Explorer:** journal (photos stay private; exports strip GPS), permission records, plans limited to authorised destinations (public access, written permission or an open day) with light, forecast and road estimates, events and a calendar.
- **Area Watch:** follow an area and see what changed, checked only while RELIC is open.
- **Library:** saved places, collections, grid/list/timeline/map views, reports (Markdown, HTML, print/PDF, GeoJSON), collection files to share, local corrections with report-to-source links.
- **Windows app:** native HTTP client, SQLite storage, keys in Windows Credential Manager, custom title bar, tray, and installer.

Community features (accounts, shared submissions) need a server and are not built. Full, honest status: [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## Develop

```bash
node tests/unit.test.mjs      # core tests (synthetic fixtures)
node scripts/build.mjs        # writes dist/RELIC.html
node tests/e2e.offline.mjs    # UI checks in headless Chrome (Playwright + Chrome)
node tests/a11y.mjs           # accessibility audit (axe-core too, if installed)
```

Open `app/index.html` directly while developing. The Windows app is built by `.github/workflows/windows-desktop.yml` (Rust, Tauri v2, NSIS) on GitHub's Windows runners. Its test evidence is pushed to the `ci-results` branch, and the web test evidence to `ci-results-web`.

## Documentation

- Brief: [MASTER_SPECIFICATION.md](MASTER_SPECIFICATION.md)
- How it's built: [Architecture](docs/ARCHITECTURE.md) · [Search engine](docs/SEARCH_ENGINE.md) · [Evidence model](docs/EVIDENCE_MODEL.md) · [Classification](docs/LOCATION_CLASSIFICATION.md) · [Map](docs/MAP_ARCHITECTURE.md)
- Data: [Source register](docs/DATA_SOURCE_REGISTER.md) · [Coverage](docs/SOURCE_COVERAGE.md) · [Licensing](docs/DATA_LICENSING.md)
- Status and testing: [Testing](docs/TESTING.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Roadmap](docs/ROADMAP.md) · [Handoff](docs/DEVELOPMENT_HANDOFF.md)
- Policies: [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md)

## Responsible use

RELIC is a research tool. Historical or status information is never permission to enter a property. Use official visiting information, heritage open days and the owner's permission. RELIC does not assess structural safety.

Data © the respective providers, credited in the app and in every export. Map data © OpenStreetMap contributors (ODbL). Base map by OpenFreeMap / © OpenMapTiles.
