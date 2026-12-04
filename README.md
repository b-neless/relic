# RELIC

**Discover the forgotten.** RELIC is a UK urban-heritage research application. Search any area of England, Scotland, Wales or Northern Ireland and it queries official heritage registers, OpenStreetMap, Wikidata, planning data and recent news. It links the evidence for each place and shows how strong that evidence is, with history, current status and access kept apart, because a closed business is not an empty building and an empty building is not an invitation.

![RELIC research results for Kidderminster (live data)](docs/screenshots/live-01-kidderminster-results.jpg)

## Run it

1. Download `dist/RELIC.html` (or clone the repo).
2. Open it in **Chrome or Edge** with an internet connection. Nothing to install.
3. Type a town, postcode, county, or a question such as *"former mills near Bradford"*, then press **Scan**.

Saved places, notes and collections stay in your browser on this device. Historic map comparison (Time Machine) needs a free non-commercial MapTiler key, added in Settings.

## What works now (batch 1)

- UK place search with an ambiguity chooser. Radius, boundary, map-view and drawn-shape areas.
- Live connectors:
  - OpenStreetMap lifecycle features
  - Wikidata
  - Historic England listed buildings and Heritage at Risk
  - Historic Environment Scotland listed buildings
  - Cadw listed buildings
  - NI Historic Environment Division (four registers)
  - Brownfield registers (Deep mode)
  - GDELT news (with link and import when the browser blocks it)
- A 17-stage research pipeline with real progress, cancellation and partial results.
- Entity resolution with reasons, refusing merges between different official IDs. Manual merge and split.
- Five separate evidence assessments: identity, history, current status, access, freshness. Temporal reasoning and closure-language analysis.
- Privacy and safety rules: no vacant private homes, no operational military or infrastructure, and hazardous underground features generalised to ~1 km.
- MapLibre map with RELIC's own styles, clustering, shape plus colour markers, legend, measuring and drawing.
- Dossiers with timeline, evidence, attributed Commons photos, Wikipedia summary, Historical Investigation, visiting information, light times and a permission-request template.
- Library and private collections. Area, building and collection reports (Markdown, HTML, print/PDF, GeoJSON). Ctrl+K palette.

Not yet built: the native Windows app and installer, SQLite storage, Journal, Expedition Planner, Area Watch, Community and the research assistant. Full, honest status: [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## Develop

```bash
node tests/unit.test.mjs      # 47 core tests (synthetic fixtures)
node scripts/build.mjs        # writes dist/RELIC.html
node tests/e2e.offline.mjs    # 25 UI checks in headless Chrome (needs Playwright + Chrome)
```

Open `app/index.html` directly while developing (each module loads separately).

## Documentation

- Brief: [MASTER_SPECIFICATION.md](MASTER_SPECIFICATION.md)
- How it's built: [Architecture](docs/ARCHITECTURE.md) · [Search engine](docs/SEARCH_ENGINE.md) · [Evidence model](docs/EVIDENCE_MODEL.md) · [Classification](docs/LOCATION_CLASSIFICATION.md) · [Map](docs/MAP_ARCHITECTURE.md)
- Data: [Source register](docs/DATA_SOURCE_REGISTER.md) · [Coverage](docs/SOURCE_COVERAGE.md) · [Licensing](docs/DATA_LICENSING.md)
- Status and testing: [Testing](docs/TESTING.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Roadmap](docs/ROADMAP.md) · [Handoff](docs/DEVELOPMENT_HANDOFF.md)
- Policies: [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md)

## Responsible use

RELIC is a research tool. Historical or status information is never permission to enter a property. Use official visiting information, heritage open days and the owner's permission. RELIC does not assess structural safety.

Data © the respective providers, credited in the app and in every export. Map data © OpenStreetMap contributors (ODbL). Base map by OpenFreeMap / © OpenMapTiles.
