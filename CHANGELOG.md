# Changelog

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
