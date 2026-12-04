# Location classification

Defined in `app/src/core/taxonomy.js`. A location can belong to several categories.

| Category | Examples (keywords and tags) |
|---|---|
| Industrial | mills, factories, works, warehouses, foundries, breweries, maltings, distilleries, kilns, brickworks, potteries, gasworks, collieries, shipyards |
| Medical heritage | hospitals, asylums, infirmaries, sanatoria, dispensaries, convalescent homes |
| Education | schools, colleges, academies, university buildings |
| Entertainment | cinemas, picture houses, theatres, music halls, ballrooms, nightclubs, amusement arcades, hippodromes |
| Leisure | baths, lidos, swimming pools, stadiums, grandstands, piers, holiday camps, rinks |
| Commercial | department stores, shopping centres, hotels, banks, market halls, exchanges, pubs and inns |
| Transport heritage | railway stations, lines, signal boxes, goods and engine sheds, viaducts, bridges, tramways, depots, canals, docks, lighthouses, toll houses |
| Religious | churches, chapels (incl. Welsh *eglwys*, *capel*), abbeys, priories, monasteries, meeting houses, synagogues, mosques, kirks |
| Military heritage | forts, batteries, pillboxes, barracks, drill halls, bunkers, airfields, hangars, coastal defences |
| Historic houses & castles | castles (*castell*), manors, country houses, mansions, palaces, tower houses (*plas*) |
| Civic & infrastructure | town halls, police and fire stations, courthouses, gaols, libraries, water towers, pumping stations, power stations, workhouses |
| Underground heritage | caves, caverns, ice houses, grottoes, tunnels, show caves |
| Lost history | deserted villages, earthworks, hillforts, archaeological sites, demolished landmarks |
| Brownfield & derelict land | brownfield register sites, OSM `landuse=brownfield`. Always *land*, never a building |
| Other heritage records | listed buildings, monuments and records without a more specific type (off by default) |

## How sources are classified

- **OpenStreetMap:** lifecycle prefixes are removed first (`disused:amenity=cinema` → `amenity=cinema`), then the tags are mapped (`amenity`, `building`, `railway`, `man_made`, `historic`, `landuse`, `leisure`, `tourism` and `museum=*`, `craft`, `power`, `aeroway`, `military`). `lifecycle.js` keeps the original meaning:
  - disused: not in use, still present
  - abandoned: unmaintained and decayed
  - demolished/razed/removed/destroyed: no longer present
  - was: former use, possibly changed
  - construction/proposed: future states, never evidence of abandonment
- **Wikidata:** class labels (P31) and state of use (P5817, current statements only, with start dates).
- **Official registers:** names (whole-word matching, ignoring weak words such as "hall" or "station" alone). In Northern Ireland, the recorded current and former use is also read. Minor listed structures (walls, tombs, kiosks, gate piers…) are not keyword-classified, so a house called "Pleasant Harbour" does not become a dock.

## Business vs building

A lifecycle tag on a business key (`disused:shop`, `disused:amenity=cafe`, `disused:office`) is recorded as **Reported closed (business or use)**, never as an empty building. Everyday business closures (newsagents, cafés, salons, offices) are skipped entirely as not heritage, and are often named after people. Uses of heritage interest are kept: cinemas, theatres, pubs, banks, schools, hospitals, places of worship, department stores, post offices, police and fire stations, baths, markets.

## Excluded or generalised (safety.js)

- Private homes that appear unoccupied: never listed.
- Operational military sites and operational critical infrastructure: never listed.
- Mine shafts, adits, cave entrances (non-tourist), sewers, drains: shown only at ~1 km with links withheld, and never recommended.
