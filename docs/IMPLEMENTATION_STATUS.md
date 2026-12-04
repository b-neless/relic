# Implementation status

Status scale: Missing · Planned · In development · Functional · Tested · Blocked · Production-ready.
**Tested** means verified by the automated tests and/or the live runs recorded in TESTING.md. No feature is Production-ready. This file also serves as FEATURE_MATRIX.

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
| 29 | Styles: Topographic, Satellite | Missing | Need licensed providers |
| 30 | Layer manager (marker classes, boundary) | Functional | Opacity only for the historic layer |
| 31 | Legend, shape + colour markers, category glyphs, clusters | Tested | |
| 32 | Filters (category, status, access, evidence, source, designation, period, saved), count, clear, saved sets | Functional | Offline test covers parts |
| 33 | Location dossiers (overview, history, evidence, visiting, notes) | Tested | |
| 34 | Research assistant | Missing | Planned |
| 35 | Reports: area, building, collection (Markdown, HTML, print/PDF, GeoJSON) | Tested (area MD) | Offline download test |
| 36 | Area Watch | Missing | |
| 37 | Discovery feed | Missing | |
| 38 | Collections (private; name, description, colour, notes, report) | Tested | Offline and live |
| 39 | Explorer Journal | Missing | |
| 40 | Photography tools | In development | Sun, golden and blue hour computed (NOAA). No weather |
| 41 | Expedition planner | Missing | |
| 42 | Heritage events | In development | Links to the four official open-days programmes only |
| 43 | Permission management | In development | Request template only |
| 44 | Safety and jurisdiction information | Functional | Sourced links in Visiting and Sources |
| 45 | Sensitive-location protection | Tested | `core/safety.js`; unit and live counts |
| 46–47 | Community, submissions | Missing | |
| 48 | Library (grid, list, timeline, search, sort, tags, export/import) | Functional | Map and calendar views missing |
| 49 | Home screen (no invented stats) | Tested | |
| 50 | Sidebar (collapsible), Ctrl+K palette, last workspace restored | Tested | |
| 51 | Original identity and logo (3 concepts, chosen mark, PNG and ICO assets) | Functional | `app/assets/`, `docs/logo-concepts.png` |
| 52 | Map-first workspace, resizable panel, layouts, density | Functional | Multiple research tabs and custom layouts missing |
| 53 | Restrained animation, reduced motion | Functional | Sound effects missing |
| 54 | Native Windows app (Tauri) | **Missing** | See DEVELOPMENT_HANDOFF.md |
| 55 | Local-first; offline indicator; cached vs live labelled | Functional | |
| 56 | Database (SQLite/spatial/FTS) | Missing | localStorage with schema version and backups instead |
| 57 | Job tracking (counts, errors, timings, retry, cancel) | Tested | |
| 58 | Freshness tracking | Functional | Next-refresh scheduling missing |
| 59 | Source register and licensing | Tested | DATA_SOURCE_REGISTER.md, in-app |
| 60 | Security (CSP, escaping, no remote code, no bypassing) | Functional | SECURITY.md |
| 61 | Performance (virtualised list, clustering, budgets, diagnostics) | Functional | Overpass is slow (KNOWN_ISSUES) |
| 62–63 | Installer, custom window controls | Missing | |
| 64 | Settings (searchable) | Functional | Some sections from the spec not present |
| 65 | Accessibility | In development | Not tested with a screen reader |
| 66 | Coverage dashboard with distinct outcomes | Tested | |
| 67 | Data-quality fixtures (all 14) | Tested | 47/47 unit |
| 71 | Mandatory demonstration steps 1–16 | Tested (in browser) | "Launch" is opening the HTML, not an installed app |
| 72 | Multi-region research testing | Tested | 7 regions, TESTING.md |
| 73 | Real Windows installed-app testing | **Blocked** | No native build yet |
| 74 | Documentation set | Functional | FEATURE_MATRIX is this file. SOURCE_COVERAGE.md lists per-nation coverage |
