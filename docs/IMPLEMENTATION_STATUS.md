# Implementation status

Status scale: Missing · Planned · In development · Functional · Tested · Blocked · Production-ready.
**Tested** means verified by the automated tests, the CI runs, and/or the live runs recorded in TESTING.md. No feature is Production-ready. Updated at the end of batch 2 (4 Dec 2026). This file also serves as FEATURE_MATRIX.

| § | Feature | Status | Evidence / files |
|---|---|---|---|
| 4 | Location taxonomy (15 categories, multi-category) | Tested | `core/taxonomy.js`; unit tests; live runs |
| 5 | UK coverage: England, Scotland, Wales, NI | Tested | Live runs in all four nations |
| 5/8 | Town/city/village/postcode/district/county search; ambiguity chooser | Tested | `connectors/geocode.js`; live Derry (4 candidates), Dundee (2) |
| 8 | Radius 1–50 mi or custom, km/mi, boundary, map view, drawn polygon | Functional | Radius and boundary tested. View and polygon built, not tested live |
| 6 | Natural-language search | Tested (parsing) | Unit tests on the spec examples |
| 7 | Quick discovery / Deep research | Tested | Live Kidderminster deep run |
| 7 | Historical Investigation | Tested | Live Foley Park Halt |
| 9 | Modular connectors with register metadata | Tested | `connectors/sources.js`; Sources view |
| 10 | Historic England NHLE + Heritage at Risk 2026 | Tested | Live |
| 11 | England planning data (brownfield) | Functional, **not verified** | API unresponsive on test day |
| 11 | Conservation areas, planning applications | Missing | Planned |
| 12 | Scotland: HES listed buildings | Tested | Live Dundee, Coatbridge |
| 12 | Scotland: Buildings at Risk, Vacant and Derelict Land | Missing | Linked only |
| 13 | Wales: Cadw listed buildings (bilingual) | Tested | Live Merthyr |
| 13 | Wales: Coflein / HERs | Missing | Linked only |
| 14 | NI: Historic Buildings, Industrial Heritage, Heritage at Risk, Defence Heritage | Tested | Live Derry |
| 15 | OpenStreetMap with lifecycle meaning preserved | Tested | `core/lifecycle.js`; unit and live |
| 16 | Google Places business status | Missing | Optional; terms documented |
| 17 | Local news discovery (GDELT) with classification | Functional (intermittent) | Classifier tested. Live source restricted at times; link and import built |
| 18 | Closure analysis and temporal reasoning | Tested | `core/news.js`, `core/status.js` |
| 19 | Council records | Missing | Planned per-council connectors |
| 20 | Companies House / Gazette | Missing | Linked only |
| 21 | Time Machine (NLS: swipe, side-by-side, overlay, opacity, legend, NLS link) | Functional, not tested with key | `ui/views.js`. Needs the user's MapTiler key |
| 22 | Historical photographs (Commons, attributed) | Tested | Live, after CSP fix |
| 22 | Britain from Above, National Archives, Geograph | Missing | Linked only |
| 23 | 17-stage pipeline with genuine progress, cancel, partial results | Tested | `pipeline.js`; offline and live |
| 24 | Entity resolution with reasons, merge guard, manual merge/split | Tested (auto); Functional (manual) | `core/resolve.js` |
| 25 | Five independent evidence assessments | Tested | `core/status.js`; EVIDENCE_MODEL.md. Not calibrated |
| 26 | Status and access state systems | Tested | |
| 27 | Event timeline with precision kept, type filters | Tested | Dossier History |
| 28 | MapLibre map: clustering, boundary, scale, compass, attribution, measure | Tested (core) | Live screenshots. Measure built, not tested live |
| 29 | Styles: Relic Dark, Atlas, Industrial, Minimal | Functional | Relic Dark tested live |
| 29 | Styles: Topographic, Satellite | Functional, **not verified live** | MapTiler raster tiles with the user's own key (`ui/mapstyles.js`). No key available in testing |
| 30 | Layer manager (marker classes, boundary) | Functional | Opacity only for the historic layer |
| 31 | Legend, shape + colour markers, category glyphs, clusters | Tested | |
| 32 | Filters (category, status, access, evidence, source, designation, period, saved), count, clear, saved sets | Functional | Offline test covers parts |
| 33 | Location dossiers (overview, history, evidence, visiting, notes) | Tested | |
| 34 | Research assistant (grounded, cited, fact/inference/unknown separated, refuses evasion) | Tested | `core/assistant.js`, `ui/assistant.js`; 7 unit tests, 2 e2e checks |
| 34 | Optional local model (Ollama) rephrasing, marked unverified | Functional, tested against a SYNTHETIC mock only | No local model in the test environment. No cloud AI (deliberately) |
| 35 | Reports: area, building, collection (Markdown, HTML, print/PDF, GeoJSON) | Tested (area MD) | Offline download test |
| 36 | Area Watch (follow area, checks only while open, honest diffs, history, pause, frequency) | Tested (logic); Functional (UI) | `core/watch.js` 3 unit tests. The UI was not exercised against live sources over days |
| 37 | Discovery feed (Updates, Followed areas, Coming up on Home; Home badge) | Functional | `ui/views.js` |
| 38 | Collections (private; name, description, colour, notes, report) | Tested | Offline and live |
| 39 | Explorer Journal (private media in IndexedDB, EXIF details, GPS warning, GPS-free export, before/after, calendar) | Tested | `ui/explorer.js`, `storage/media.js`; e2e with a SYNTHETIC EXIF/GPS JPEG |
| 40 | Photography tools | Functional | Sun, golden and blue hour (NOAA); EXIF camera summary; Open-Meteo forecast in Plans (not verified live) |
| 41 | Expedition planner (authorised destinations only, legs, checklist, export, light) | Tested | `core/explorer.js` 5 unit tests, e2e. OSRM road estimates and Open-Meteo forecasts built but **not verified live** |
| 42 | Heritage events (user-entered with source/booking links; official programme links) | Tested | e2e. No automatic import of programme listings (terms not reviewed) |
| 43 | Permission management (status, scope, conditions, dates, attached copy, expiry, plans gated on it) | Tested | unit and e2e |
| 44 | Safety and jurisdiction information | Functional | Sourced links in Visiting and Sources |
| 45 | Sensitive-location protection | Tested | `core/safety.js`; unit and live counts |
| 46 | Community | **Blocked** | Needs a server, accounts, moderation and hosting authorisation |
| 47 | Corrections and submissions (local, unverified, evidence rules, history, report-to-source links) | Tested | `core/corrections.js`; unit and e2e. Not shared with anyone (no server) |
| 48 | Library (grid, list, timeline, map, search, sort, tags, export/import, collection files) | Tested (collection files); Functional (map view) | Map view needs MapLibre, so it is not exercised offline |
| 49 | Home screen (no invented stats) | Tested | |
| 50 | Sidebar (collapsible), Ctrl+K palette, last workspace restored | Tested | |
| 51 | Original identity and logo (3 concepts, chosen mark, PNG and ICO assets) | Functional | `app/assets/`, `docs/logo-concepts.png` |
| 52 | Map-first workspace, resizable panel, layouts, density, research tabs | Tested (tabs) | Saved custom layouts missing |
| 53 | Restrained animation, reduced motion, optional synthesised sounds with volume | Functional | Sounds not audibly verified (headless) |
| 54 | Native Windows app (Tauri v2: native HTTP, SQLite, Credential Manager, bundled MapLibre, tray, window state) | Tested (CI, real Windows) | Installed-app tests on Windows Server 2025 runners: 10/10 in-app checks, including a live search through the native client (`tests/results/windows-ci/`). Not yet run on the owner's PC |
| 55 | Local-first; offline indicator; cached vs live labelled; local-only mode | Functional | |
| 56 | Database | Functional (partial) | Windows app: SQLite key-value mirror with backup, restore verified in CI. No R*Tree/FTS5 or normalised tables |
| 57 | Job tracking (counts, errors, timings, retry, cancel) | Tested | |
| 58 | Freshness tracking | Functional | Re-checks scheduled through Area Watch |
| 59 | Source register and licensing | Tested | DATA_SOURCE_REGISTER.md, in-app |
| 60 | Security (CSP, native allow-list, Credential Manager, escaping, prompt-injection resistance, no bypassing) | Functional | SECURITY.md. Installer unsigned |
| 61 | Performance (virtualised list, clustering, budgets, parallel cap, per-stage timings, diagnostics) | Functional | Overpass is slow (KNOWN_ISSUES) |
| 62 | Installer (NSIS, per-user, no admin; silent install and uninstall) | Tested (CI) | Install, two launches, uninstall and file removal verified each run. Unsigned; no upgrade test across versions yet |
| 63 | Custom window controls (title bar, drag region, minimise, maximise, close, F11), tray | Functional | Title bar present in installed-app screenshots; the buttons were not clicked by the tests |
| 64 | Settings (searchable; general, appearance, maps, research, storage, notifications, privacy, assistant, advanced) | Functional | Missing: interface language (English only), configurable shortcuts, worker limits beyond the parallel-query cap |
| 65 | Accessibility (keyboard, labels, high contrast, text size, shape+colour, reduced motion, dialogs, focus) | Tested (automated) | axe-core 0 violations and built-in checks 0 issues on 24 views in CI. **Not tested with a screen reader** |
| 66 | Coverage dashboard with distinct outcomes | Tested | |
| 67 | Data-quality fixtures (all 14) | Tested | Part of 65/65 unit |
| 71 | Mandatory demonstration steps 1–16 | Tested | In the browser live (batch 1) and in the installed Windows app in CI (launch, live search, dossier, save, restart, restore) |
| 72 | Multi-region research testing | Tested | 7 regions, TESTING.md |
| 73 | Real Windows installed-app testing | Tested (CI) | GitHub windows-latest (Windows Server 2025, WebView2 157). The owner's own PC has not run the installer yet |
| 74 | Documentation set | Functional | FEATURE_MATRIX is this file. SOURCE_COVERAGE.md lists per-nation coverage |
