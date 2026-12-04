# Changelog

## 0.2.0 (4 December 2026): Desktop app and explorer tools, batch 2

### Added
- **Windows desktop app (Tauri v2)** with an NSIS installer (per-user):
  - native, allow-listed HTTP client with an identifying User-Agent
  - SQLite mirror of all data, restored on launch, with on-demand backup
  - API keys in Windows Credential Manager
  - custom title bar, tray menu, remembered window size and position, window clamped to small screens
  - bundled MapLibre (no CDN), stricter desktop CSP
  - exports and reports saved to Downloads\RELIC
- **CI on real Windows** (GitHub Actions): build, silent install, first and second launch, an in-app test over WebView2 CDP (live search through the native client, SQLite restore, Credential Manager, exports), and uninstall. Evidence goes to the `ci-results` branch.
- **Explorer workspace:**
  - Journal with private photo and video storage, EXIF camera details, GPS warnings, GPS-free exports, and before/after comparison
  - Permission records with scope, conditions, dates, attached copy and expiry
  - Plans limited to authorised destinations (evidenced public access, current permission, or a recorded open day), with straight-line legs, optional OSRM road estimates, sun times, optional Open-Meteo forecast, checklist and export
  - Events entered by you, with official open-day programme links
  - Calendar
- **Area Watch:** follow an area; re-checks run only while RELIC is open; honest differences; Updates, Followed areas and Coming up on Home; badge on Home.
- **Ask RELIC:** grounded research assistant with numbered citations, facts, inference and unknowns kept apart, and refusal of evasion advice. Optional local model (Ollama) rephrasing, marked unverified.
- **Corrections:** local, unverified, evidence-required, with history and links to report to each source's maintainer.
- **Research tabs**, per-stage timings, Satellite and Topographic styles via your MapTiler key, library map view, and collection sharing by file.
- **Settings:** startup view, date format, accent colour, high-contrast theme, marker size, clustering, local-only mode, notifications, sounds, assistant, per-provider daily caps, parallel-query limit, storage locations and quota, database backup, diagnostics, research history.
- **Accessibility audit** (axe-core plus built-in checks in three themes) in CI. Fixed the issues it found.
- Linux CI for unit, offline end-to-end and accessibility tests (`ci-results-web` branch).

### Fixed
- Windows paths in build scripts.
- Light-theme text contrast; unlabelled settings selects; map-message colours in the light theme.
- Workspace layout when the cached-results banner or the tab bar is shown.
- The tests no longer need `unsafe-eval`, so they run with RELIC's real CSP.

## 0.1.0 (4 December 2026): Foundation, batch 1

### Added
- Core evidence model:
  - taxonomy with natural-language parsing
  - OSM lifecycle interpretation
  - closure and event classifier with tense
  - status and access with temporal reasoning
  - five independent assessments
  - entity resolution with reasons and an official-ID merge guard
  - safety rules
  - versioned local store with backups
  - Markdown/HTML reports
- Connectors: postcodes.io and Nominatim place search; Overpass, Wikidata, NHLE, Heritage at Risk 2026, HES, Cadw, NI HED (4 layers), brownfield registers, GDELT; Commons, Wikipedia and Wikidata enrichment; NLS via MapTiler.
- 17-stage research pipeline with real progress, cancellation and partial results.
- Interface:
  - map-first workspace (MapLibre, four original styles, clustering, shape plus colour markers, legend, measuring, drawing)
  - filters and saved filter sets
  - virtualised results list
  - dossiers
  - News, Time Machine, Library and collections, Sources and coverage, Settings, Ctrl+K palette
  - session and cached-results restore
- Identity: three logo concepts, the chosen arch-and-compass mark, PNG and ICO icon set.
- Tests: 47 unit tests (including all 14 spec §67 cases) and 25 offline end-to-end checks.
- Live verification in seven regions across all four nations (docs/TESTING.md).

### Fixed during live testing
- NHLE HTTP 400: long WHERE clauses are now sent by POST.
- HES "Pagination is not supported": no paging, ENT_TITLE names, statutory address as an alias.
- Wikidata timeouts on dense cities: query split. Ended state-of-use statements ignored, start dates kept. Heritage-railway reuse read correctly.
- Connector errors were raised incorrectly (`new H().SourceError`).
- Closed everyday businesses and road-named old railway ways no longer flood results.
- 1879 Tay Bridge line no longer merged into the current bridge (linear/structure merge guard).
- Scotland's bounding box overlapped Northern Ireland.
- GDELT: place names with "/" broke queries. Retry within the provider's rate limit, then link and import.
- The CSP blocked Commons' new thumbnail host.
- Library card marker size; the list layout.
