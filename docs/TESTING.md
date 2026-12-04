# Testing

## How to run

```bash
node tests/unit.test.mjs            # core logic, synthetic fixtures (no network)
node scripts/build.mjs              # builds dist/RELIC.html
node tests/e2e.offline.mjs          # UI flow in headless Chrome, synthetic API responses, offline
node tests/a11y.mjs [node_modules]  # accessibility audit: built-in checks, plus axe-core if installed
```

Continuous integration runs the same tests on every push: `.github/workflows/web-tests.yml` (Linux: unit, offline UI, accessibility with axe-core) and `.github/workflows/windows-desktop.yml` (Windows: build, installed-app tests). Evidence is pushed to the `ci-results-web` and `ci-results` branches.

Results are written to `tests/results/`.

## 1. Unit tests: 65/65 passing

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
- **Explorer (batch 2):** plans refuse a disused place without permission; accept a current written permission and reject an expired one; accept an open day only on its dates; accept evidenced public access but never hazardous or demolished sites, or conflicting access evidence. Also straight-line legs, and an EXIF reader (camera, ISO, date, GPS presence) on a synthetic JPEG segment.
- **Area Watch:** new, status and news changes; a place is never reported gone when its source failed, and never as demolished; baselines carry unchecked places; due dates and pause.
- **Ask RELIC:** every history fact is cited; "why did it close" states the gap and does not guess; evasion questions are refused with legitimate routes, without false refusals ("the way in which…"); the brief's eight example questions route correctly; tours use evidenced access only; an injected instruction in a headline is quoted as data; the area-era answer labels its limits.
- **Corrections:** evidence required for factual changes; revision history; report-to-source links; no OSM note link for generalised places.
- **Collection files:** private notes excluded by default; on import, a vacant private house is withheld, an out-of-UK item and an invalid item are skipped; wrong file kinds are rejected.

## 2. Offline end-to-end UI test: 50/50 passing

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
- **Batch 2:**
  - Ask RELIC answers with numbered citations and refuses an evasion question
  - optional local model: the reply is labelled unverified, and the model receives only the cited notes with the data-not-instructions rule (Ollama replaced by a SYNTHETIC mock)
  - corrections: refused without evidence, saved as unverified with report-to-source links, and the assessed status is unchanged
  - research tabs: new empty tab, second search, switch back restores the first
  - collection shared as a file without notes, then imported without duplicating saved places
  - plans: the museum (public access) is offered and the disused cinema is not; after recording written permission it is; the plan shows the access basis and straight-line legs
  - journal: a canvas JPEG with a SYNTHETIC EXIF/GPS block shows camera details and a GPS warning; the entry date is taken from the photo; the export embeds a re-encoded image with no EXIF; the original stays in IndexedDB
  - events labelled as user-entered; calendar markers
  - explorer records survive a reload

## 3. Accessibility audit (`tests/a11y.mjs`)

Runs on 24 views: seven workspaces in each of the dark, light and high-contrast themes, plus results, a dossier and the Ask dialog.

- **Built-in checks:** accessible names, form labels, image alt text, duplicate ids, tabs inside tablists, WCAG contrast for every visible text element (about 2,400 checked), the dialog taking focus, and keyboard reach to the search box and navigation.
- **axe-core 4.10** (WCAG 2.1 A/AA) runs in CI, where it can be installed.
- **First run** found 105 light-theme contrast failures, 24 unlabelled settings selects, map-message colours, a separator without a value, a tablist containing non-tab buttons, and scroll regions that were not focusable. All are fixed.
- **Latest:** 0 built-in issues and **0 axe violations** (CI run on `ci-results-web`, `ci-web/a11y-latest.json`).
- **Not done:** testing with a screen reader (NVDA or Narrator) and with disabled users.
- zero uncaught script errors

## 4. Live tests against real UK sources (4 December 2026)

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

## 5. Windows desktop testing (installed app, CI)

**Environment:** GitHub Actions `windows-latest` (Windows Server 2025, build 26100) with Edge WebView2 157. Workflow `.github/workflows/windows-desktop.yml`. Evidence for the latest run: the `ci-results` branch. Runs 14 (commit 9758ade) and 15 (commit fdb661a) both passed every check. A copy of run 15's evidence is in `tests/results/windows-ci/` and `docs/screenshots/windows-*.png`.

**Release installer** (`RELIC_0.2.0_x64-setup.exe`, 3.2 MB, NSIS, per-user):
- Silent install, exit code 0. Installed to `%LOCALAPPDATA%\RELIC\relic.exe`.
- First launch: process alive after 25 s, window title "RELIC", 31 MB working set. SQLite store created in `%APPDATA%\uk.relic.heritage`.
- Second launch: alive after 15 s.
- Silent uninstall, exit code 0. The executable was removed.

**In-app test** (`scripts/ci-windows-e2e.mjs`, 10/10). This runs on a separate CI test build, identical except that it opens a WebView2 debugging port so playwright-core can drive it. The port can't be added at run time: Tauri overrides the environment variable, as the captured process command line showed.
1. The desktop bridge is active, with the custom title bar. The app reports SQLite 3.46.0 and the database path.
2. MapLibre loads from the bundled copy; there is no CDN script.
3. **A live search through the native Rust HTTP client** (Kidderminster, 1 mi) returned 91 locations:
   - OSM 7, Wikidata 84, NHLE 50, Heritage at Risk 1.
   - GDELT answered **HTTP 429** (rate limited; GitHub runners share IP addresses). It was reported as failed, not bypassed.
   - An earlier 5-mile run had Overpass time out at 75 s.
4. A live result was saved to the library.
5. A file was exported to `Downloads\RELIC`.
6. The webview's own storage was wiped, then the app relaunched. **The library and cached research were restored from SQLite.**
7. A SYNTHETIC key was stored in Windows Credential Manager, read back after the restart, then removed.
8. There were no uncaught errors.

**Found and fixed by these runs:**
- Windows path handling in the build scripts.
- The window was larger than a 1024×768 screen; it is now clamped and centred.
- The activity panel squeezed the map and list on short windows; it now collapses after research.
- The tests' use of `waitForFunction` required `unsafe-eval`; the tests now poll instead, so the real CSP stays on.
- A PowerShell parameter clashed with a variable of the same name in another letter case.

**Not tested on Windows yet:**
- the owner's own PC
- upgrade from an earlier installed version
- the title-bar buttons by click
- SmartScreen behaviour for a downloaded installer
- a screen reader
- high-DPI scaling
