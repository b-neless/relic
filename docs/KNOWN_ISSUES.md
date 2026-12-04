# Known issues and limitations

Found during the live tests on 4 December 2026 unless stated otherwise.

## Data sources

1. **planning.data.gov.uk is not verified live.** On 4 Dec 2026 neither the polygon query nor a simple point query returned within 28–40 s. The brownfield connector (Deep mode) fails cleanly and reports the timeout. Before relying on it, re-test, and consider querying by local planning authority instead of geometry.
2. **GDELT is intermittent from a browser.** Successful responses are readable (verified). Its rate-limit and error responses carry no CORS header, so they look like network failures. RELIC waits 6.5 s and retries once, then shows the source as *Restricted* with a link to GDELT's own results page and a JSON/CSV import. Several regional runs ended Restricted because test calls overlapped. The desktop build should make GDELT requests natively.
3. **Overpass (OSM) is slow:** 10–57 s per search on towns and cities. It returned HTTP 502 once (Clun), and the other sources' results were kept. Options: a second Overpass instance with its own usage policy (would need adding to the CSP and verifying), pre-built regional OSM extracts in the desktop build, or splitting queries by category.
4. **Wikidata data quality varies.** Example: the Severn Valley Railway carries an undated "decommissioned" state of use. RELIC now reads that as the original use when Wikidata also classes the item as a heritage railway or museum, and marks undated closed states that conflict with a post-1950 opening date as uncertain. Other undated states are still taken at face value (Limited evidence). Example: Kidderminster Town station appears as "Reported disused".
5. **Name-keyword classification of register entries is imperfect.** Example: Clun's "Trinity Hospital" (almshouses) is classed as Medical. Minor structures are excluded from keyword classification and rank lower, but entries such as "1-7, Church Street" still appear when Other heritage records is switched on.
6. **NI Historic Buildings Record addresses** sometimes name the current business ("Bargain Bottle") rather than the building.
7. **National bounding boxes are deliberately generous:** an area near the Welsh border also queries NHLE, which returns zero. This costs one quick request and never hides results.
8. **Cadw record links** go to Cadw's search page, not a per-record page, because a stable per-record URL was not verified.
9. **No calibration yet** of evidence weights and thresholds (EVIDENCE_MODEL.md).

## Application

10. **The Windows installer is unsigned.** SmartScreen shows a warning before installing. There is no auto-update channel; updates are new installers.
11. **Storage is a key-value mirror, not a relational spatial database.** The Windows app keeps every write in SQLite and restores from it, but there are no R*Tree or FTS5 indexes, and raw source records are not kept between sessions. So a manual merge or split on cached results applies at the next rescan (the user is told).
12. **The browser build loads MapLibre from jsDelivr.** If the CDN is unreachable it falls back to list-only and says so. The Windows app bundles MapLibre.
13. **Browser storage limits:** a very large result set may not fit the browser cache (5–10 MB). The user is told and results are still shown. Journal photos use IndexedDB and count against the browser's quota (shown in Settings → Storage).
14. **Needs your MapTiler key and not tested live with one:** Time Machine (NLS historic maps) and the Satellite and Topographic styles. Without a key, Time Machine links to the NLS viewer and the two styles explain what is needed.
15. **Plans: weather and road estimates are not live-verified.** Open-Meteo and the OSRM demo server are called only when you ask, and labelled as forecast or estimate. They were exercised only by code paths and synthetic routes here.
16. **Optional local model** (Ollama) was tested only against a synthetic mock. Its wording is always labelled unverified.
17. **Area Watch runs only while RELIC is open**, at most one check every two minutes. There is no background service and no Windows notification, by design.
18. **Research tabs live in memory.** Only the active tab's results are cached across restarts.
19. **Not built:** Community and online submissions (need a server, accounts and moderation), Google Places (optional, needs a key and terms review), saved custom layouts, configurable keyboard shortcuts, translated interface (Welsh, Gaelic, Irish), and a normalised spatial database.
20. **Accessibility:** automated checks pass (axe-core WCAG 2.1 A/AA and RELIC's built-in contrast, name and label checks in all three themes, in CI). It has **not** been tested with a screen reader or by disabled users.
