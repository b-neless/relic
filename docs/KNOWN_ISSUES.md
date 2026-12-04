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

10. **Not a native Windows app yet.** It runs as one HTML file in Chrome or Edge. There is no Tauri build, installer, custom window controls, tray, Windows Credential Manager or SQLite (see DEVELOPMENT_HANDOFF.md).
11. **MapLibre loads from jsDelivr.** If the CDN is unreachable, RELIC falls back to list-only and says so.
12. **Local storage limits:** a very large result set may not fit in the cache (5–10 MB browser limit). The user is told, and results are still shown.
13. **Manual merge/split after reopening:** cached results do not keep raw records, so the decision is saved and applied on the next rescan. The user is told.
14. **Historic maps need the user's MapTiler key.** Without one, Time Machine offers the NLS viewer link only. The Time Machine comparison code has not been tested live with a key.
15. **Not built yet:** Journal, Expedition Planner, Community, Area Watch, Discovery Feed, research assistant, permission tracker (only the template exists), heritage events integration (links only), sound effects, Topographic/Satellite styles, multiple research tabs, saved custom layouts, configurable shortcuts.
16. **Accessibility** has been designed in but not formally tested with a screen reader: keyboard navigation, visible focus, ARIA labels on controls, shape plus colour markers, a list alternative to the map, reduced motion and large text.
