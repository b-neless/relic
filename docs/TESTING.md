# Testing

## How to run

```bash
node tests/unit.test.mjs            # core logic, synthetic fixtures (no network)
node scripts/build.mjs              # builds dist/RELIC.html
node tests/e2e.offline.mjs          # UI flow in headless Chrome, synthetic API responses, offline
```

Results are written to `tests/results/`.

## 1. Unit tests: 47/47 passing

`tests/unit.test.mjs` loads the same `app/src/core` files the app uses. It covers:

- **All 14 data-quality cases from spec §67** (synthetic fixtures in `tests/fixtures/data-quality-cases.synthetic.mjs`, every record marked `synthetic: true`):
  1. closed business with a new tenant → Repurposed
  2. relocation → no building status
  3. demolished → grey, never a visit
  4. operational listed church → Operational
  5. newer restoration beats an older disused tag
  6. brownfield stays land, never a derelict building
  7. approximate coordinates → Limited identity
  8. two same-name cinemas 30 km apart → not merged
  9. one building with several names → one entity with aliases, Strong identity
  10. contradictory independent reports → Conflicting evidence
  11. 2025 reopening after a 2018 closure → Reopened
  12. private house → withheld
  13. adit → generalised to ~1 km, links withheld
  14. museum with opening hours → public visit
- **Temporal reasoning:** the spec §18 example (2018 closure, 2023 conversion → Repurposed, both kept).
- **Syndication:** copies of one story count once.
- **Closure language:** "closed for the evening", "temporarily for refurbishment", "to close next year", "enters administration", "converted into flats", "plans to demolish… approved", "demolished after fire", "reopens", "closes with loss of jobs", "being renovated", "to be preserved".
- **OSM lifecycle:** `railway=abandoned`, `demolished:`, `disused:shop` (business scope), `construction:`.
- **Natural-language queries** from spec §6, and plain place names.
- **Geography:** haversine, radius containment, nation boxes (including the Derry/Scotland regression).
- **Merge guards:** linear vs structure (the Tay Bridge regression).
- **Date precision**, and generalised locations staying out of reports.

## 2. Offline end-to-end UI test: 25/25 passing

`tests/e2e.offline.mjs` drives `dist/RELIC.html` in headless Chrome with every network response replaced by **synthetic "Synthetown" fixtures**. MapLibre is unavailable offline, so this also proves the list-only fallback. Checked:

- home screen
- ambiguity chooser
- all 17 pipeline stages
- privacy and safety rules
- cross-source merging
- nation applicability
- quick/deep source selection
- results list
- dossier assessments, timeline and evidence
- save
- new collection
- Markdown area report download (coverage table, disclaimer, no leaked adit link)
- News hiding a "closed for the evening" story
- Sources coverage
- Ctrl+K palette
- reload persistence (saved item, cached results, last workspace)
- zero uncaught script errors

## 3. Live tests against real UK sources (4 December 2026)

**Environment:** the Claude desktop app's built-in browser on the owner's Windows PC (Chromium-based). RELIC was served from this GitHub repo at a fixed commit through `rawcdn.githack.com`. The browser pane can't open local files, so a real HTTPS origin was used. All data was live. Raw results: `tests/results/live-regions-2026-12-04.json`. Screenshots: `docs/screenshots/live-*.jpg`.

| Region (spec §72) | Search | Time | Records → locations | Sources that answered | Notes |
|---|---|---|---|---|---|
| Smaller English town | Kidderminster, 3 mi | 36 s | 546 → 404 | OSM 38, Wikidata 384, NHLE 121, HAR 3 | 107 NHLE↔Wikidata identifier links, 100 merges correctly refused |
| Major English city | Birmingham, 2 mi | 56 s | 1,539 → 1,187 | OSM 145, Wikidata 1,122, NHLE 248, HAR 24 | Curzon Street station (4 sources) ranked first |
| Rural English area | Clun, 3 mi | 20 s | 288 → 213 | Wikidata 212, NHLE 73, HAR 3 | **Overpass HTTP 502**; partial results kept and reported |
| Scottish city | Dundee, 3 mi | 53 s | 2,613 → 1,303 | OSM 127, Wikidata 1,234, **HES 1,252** | 1,206 identifier links. Found and fixed a wrong merge (1879 Tay Bridge line into today's bridge) |
| Scottish industrial area | Coatbridge, 3 mi | 53 s | 541 → 282 | OSM 97, Wikidata 234, HES 210 | |
| Welsh town | Merthyr Tydfil, 3 mi | 53 s | 805 → 532 | OSM 80, Wikidata 478, **Cadw 247** | Bilingual names. 4 mining features generalised |
| Northern Irish city | Derry/Londonderry, 3 mi | 52 s | 1,682 → 1,018 | OSM 62, Wikidata 445, **NI HED 1,175** (4 registers) | Chooser offered 4 "Derry"s. Found and fixed HES being queried (box overlap) and GDELT's slash failure |

**Also verified live:**

- MapLibre vector map with RELIC's style, clustering, boundary and selection fly-to
- Commons photos with photographer and licence (12 found for Foley Park Halt). A CSP bug blocking the new `thumb.wikimedia.org` host was found and fixed, then rendering was verified
- Wikipedia summary
- Historical Investigation: full Wikidata item read, aliases added, GDELT answered
- Severn Valley Railway corrected from "Reported disused" to Repurposed + Public attraction after a rule fix
- Sources coverage table
- Time Machine without a key (NLS link offered)
- Reload restoring the last view, the selected dossier, cached results, the saved place and a collection. My test data was removed afterwards
- Deep mode

**Sources that could not be verified live:** planning.data.gov.uk (no response within 28–40 s, even for a point query). GDELT was intermittently readable: some live calls succeeded, while rate-limited and error responses are blocked by the browser. NLS historic tiles need a MapTiler key.

## Measured issues (spec §72 metrics)

- **Search completion time:** 20–56 s for 33–73 km² areas. Dominated by Overpass, at 35–57 s; the official registers took 0.1–1.2 s.
- **Geographic filtering:** results are clipped to the exact search shape after retrieval (e.g. Kidderminster 1st run: 10 records outside the circle removed).
- **Duplicates:** see the table. Merges are explained per location, and merges between different official IDs are refused.
- **False positives found and fixed:**
  - 115 closed everyday businesses in Dundee (now skipped as not heritage)
  - road-named old railway ways
  - the Tay Bridge merge
  - the Severn Valley Railway status
  - the NI "repurposed" rule (now requires genuinely different uses)
- **Not yet measured:** a formal classification-accuracy rate against a hand-verified sample (planned, see ROADMAP).

## 4. Windows desktop testing

Not performed. There is no installer or native build yet (see DEVELOPMENT_HANDOFF.md). The live tests above ran on Windows in a Chromium-based browser pane, not in an installed application.
