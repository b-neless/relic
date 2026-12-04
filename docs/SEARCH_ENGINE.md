# Search engine

## Input understanding (`taxonomy.parseQuery`, `geocode.search`)

| Input | Handling |
|---|---|
| Full postcode (`DY10 1AA`) | postcodes.io. Terminated postcodes fall back to the terminated-postcode record and are labelled as such. Default radius 1 mile. |
| Postcode district (`DY10`, `BT1`) | postcodes.io outcode centroid. Default radius 3 miles. |
| Place name | postcodes.io `/places` (OS Open Names: cities, towns, villages, hamlets, suburbs in Great Britain, with Welsh and Gaelic names where present), **plus** Nominatim (counties, local authorities, Northern Ireland, boundary polygons). A Nominatim boundary that matches an OS place within 6 km is attached to it rather than listed twice. |
| Ambiguous names | If more than one candidate matches, a chooser lists every one with type, district, region and source. RELIC never assumes the largest place. |
| Natural language | `"<subject> in/near/around/across/within/throughout <place>"`. Categories and synonyms come from the taxonomy keywords. Status hints: former, disused, abandoned, derelict, forgotten, lost, demolished, closures, restoration, redevelopment. "Open to visitors / tours / museums" turns on public-visiting only. "Recent / news / reported" switches to Deep research. Examples tested: "Former industrial buildings in Yorkshire", "Historic cinemas in Kent", "Railway heritage around Manchester", "Forgotten railway history near Birmingham", "Disused architecture in Wales", "Unusual heritage sites open to visitors". |

## Area controls

Automatic (towns use a radius; counties and authorities with a boundary use the boundary), Radius (1, 3, 5, 10, 25, 50 miles or a custom 0.2–60, in miles or km), Boundary (Nominatim/OSM polygon, simplified to ≤400 points), Map view, Draw shape (click corners, then double-click or Enter). The chosen shape is drawn on the map, and results are clipped to the exact shape after retrieval.

## Modes

- **Quick discovery:** OSM, Wikidata, the national registers that apply, and GDELT.
- **Deep research:** adds brownfield land registers (England) and OSM `landuse=brownfield`. News is requested in both modes.
- **Historical Investigation** (per location, from the dossier): reads the full Wikidata item (aliases, official names with dates, state-of-use history with start dates, uses, architect, style, designations with dates, dates at their stated precision) and runs a name-specific news search. It reports which sources ran or failed and names the archives that are not searched automatically.

## Budgets (no uncontrolled nationwide scraping)

| Source | Budget |
|---|---|
| Overpass | area ≤ 3,000 km²; larger areas are skipped with a reason |
| Wikidata | radius ≤ 40 km around the area centre (partial coverage is labelled) |
| NHLE | ≤ 2 pages of 2,000, with a server-side name filter from the selected categories |
| HES | one request, no paging (server limit applies; marked capped if exceeded) |
| Cadw | ≤ 1,500 features |
| NI HED | one page per layer |
| Brownfield | first page of 500 (the API allows only one page with a location filter) |
| GDELT | one request, ≥5 s apart (currently restricted in browsers) |

## Pipeline stages (all report real counts)

Resolve area → validate boundary → coverage → local datasets (none installed in this build, reported as skipped) → query connectors (parallel, isolated) → extract and clip → identify events (record events plus headline classification) → match (identifiers, name plus proximity, linear features, manual) → aliases → duplicates → conflicts → status → evidence quality → privacy and sensitive-site rules → present → summaries → save. Cancelling stops network requests and keeps the partial results.

## Filters

Category (multi; Shift-click for one only), status, access, evidence (current-status confidence), source, designation (listed, Heritage at Risk, none), historical period (earliest dated event), saved only, natural-language status set, and public visiting only. The active filter count is shown, Clear all is available, and filter sets can be saved by name. The map and list always show the same filtered set.
