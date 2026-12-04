# Data source register

The register also appears inside the app (Sources → Source register), generated from the connector definitions in `app/src/connectors/sources.js`. "Live status" is from the live tests on 4 December 2026 (see TESTING.md). In the Windows app, all of these requests are made by the native client (`src-tauri/src/http.rs`) with an identifying User-Agent and the same host allow-list.

| Source | Coverage | Endpoint used | Licence / attribution | Limits RELIC applies | Live status |
|---|---|---|---|---|---|
| OpenStreetMap via Overpass API | UK | `overpass-api.de/api/interpreter` (POST) | ODbL 1.0 · © OpenStreetMap contributors | One query per scan, area ≤ 3,000 km², spaced ≥1 s | Working (CORS ok). Slowest source: 10–50 s |
| Wikidata Query Service | UK | `query.wikidata.org/sparql` | CC0 · Wikidata | Two queries per scan, radius ≤ 40 km | Working. Single combined query timed out on Dundee; now split |
| Historic England NHLE (listed buildings) | England | ArcGIS `National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer/0` (POST) | OGL v3 · © Historic England, contains OS data | ≤ 2 pages × 2,000; category name filter | Working after GET→POST fix (long WHERE gave HTTP 400) |
| Historic England Heritage at Risk 2026 | England | ArcGIS `Historic England Heritage at Risk Register 2026 points/FeatureServer/0` | OGL v3 | 1 page | Working |
| Historic Environment Scotland listed buildings | Scotland | `inspire.hes.scot/arcgis/rest/services/HES/Listed_Buildings/MapServer/0` (POST, no paging) | OGL v3 · HES attribution string | 1 request | Working after removing pagination ("Pagination is not supported") |
| Cadw listed buildings | Wales | DataMapWales GeoServer WFS `inspire-wg:Cadw_ListedBuildings` | OGL v3 · Cadw attribution string with date | ≤ 1,500 features | See TESTING.md |
| NI Historic Environment Division | Northern Ireland | ArcGIS `Historic_Environment_Division_GIS_Data/FeatureServer/{1,2,3,4}` | OGL v3 · DfC HED | 4 layer queries | See TESTING.md |
| planning.data.gov.uk brownfield land | England | `www.planning.data.gov.uk/entity.geojson?dataset=brownfield-land` | OGL v3 | Deep mode only, 1 request, first page only | Not yet exercised live (deep mode) |
| GDELT DOC 2.0 | UK news | `api.gdeltproject.org/api/v2/doc/doc` | GDELT metadata with attribution; articles remain publishers' copyright | One request per scan, ≥5 s spacing | **Restricted:** no CORS header, so browsers block it. RELIC links to GDELT's own results page and imports a saved JSON/CSV export. Not bypassed |
| postcodes.io | GB + NI postcodes; GB places | `api.postcodes.io` | OGL (ONS, OS Open Names) | On submit only | Working |
| Nominatim | UK | `nominatim.openstreetmap.org/search` | ODbL | ≤ 1 request/second, on submit only, never as-you-type | Working |
| Wikimedia Commons | photos near a site | `commons.wikimedia.org/w/api.php` (geosearch) | Per file, shown with each photo | On dossier open | See TESTING.md |
| Wikipedia REST | summaries | `en.wikipedia.org/api/rest_v1/page/summary` | CC BY-SA 4.0 | On dossier open | See TESTING.md |
| OpenFreeMap | base map | `tiles.openfreemap.org/planet` | © OpenMapTiles · © OSM contributors | Normal map use | Working |
| NLS historic maps via MapTiler | Great Britain | `api.maptiler.com/tiles/{layer}` | CC BY (NLS) via MapTiler; user's own key | Free non-commercial tier ≤ 100k tiles/month | Needs a user key; not tested live |
| MapTiler Satellite and Topographic (map styles) | UK | `api.maptiler.com/maps/{satellite,topo-v2}/256/{z}/{x}/{y}` | © MapTiler © OpenStreetMap contributors; user's own key | Normal map use on the user's MapTiler plan | Needs a user key; not tested live |
| Open-Meteo forecast (Plans) | UK | `api.open-meteo.com/v1/forecast` (daily) | CC BY 4.0 · Open-Meteo; free for non-commercial use | On request only, ≤ 16 days ahead, labelled as a forecast with fetch time | Built; exercised only with a synthetic route in tests |
| OSRM public demo server (Plans) | UK | `router.project-osrm.org/route/v1/driving` | OSRM · OpenStreetMap data (ODbL) | On request only, one call per plan, labelled as an estimate that ignores traffic | Built; not tested live |
| Ollama on this computer (optional) | n/a | `http://127.0.0.1:11434/api/chat` | User's own local model | Only when turned on; only the cited notes are sent | Built; tested only against a synthetic mock |

## Not integrated (linked manually in the app instead)

Heritage Gateway, PastMap, trove.scot, Coflein, NI Buildings Database, HARNI site, Scottish Buildings at Risk Register, Scottish Vacant and Derelict Land Survey, Britain from Above, National Archives Discovery, Geograph (needs an API key), Companies House, The Gazette, council planning portals, Google Places (optional, not built). The reason in each case is one of: no open API that RELIC uses, terms that don't permit automated extraction, or not yet built.
