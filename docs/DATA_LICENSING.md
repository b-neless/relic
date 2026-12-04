# Data licensing

RELIC displays attribution for every record (dossier → Evidence), lists all attributions at the foot of every exported report, and shows map attribution on the map.

| Data | Licence | What RELIC does |
|---|---|---|
| OpenStreetMap (Overpass, Nominatim, OpenFreeMap tiles) | ODbL 1.0 | "© OpenStreetMap contributors" on the map and every OSM record. Any database RELIC derives from OSM (cached results, exports) is share-alike under ODbL. Overpass and Nominatim are used within their usage policies (polite spacing, no autocomplete, area caps). |
| Wikidata | CC0 | Attributed anyway as courtesy. |
| Wikipedia summaries | CC BY-SA 4.0 | Shown as a quoted extract with title, link and licence. Not modified. |
| Wikimedia Commons photos | Per file | Photographer, licence and date shown under every thumbnail, linked to the file page. Images are not downloaded into exports. |
| Historic England NHLE and Heritage at Risk | OGL v3 | "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026." |
| Historic Environment Scotland | OGL v3 | HES's required attribution string, including the charity number. |
| Cadw (DataMapWales) | OGL v3 | Cadw's required statement including the data date. |
| NI Historic Environment Division | OGL v3 | "Historic Environment Division, Department for Communities." |
| planning.data.gov.uk | OGL v3 | Attributed. Beta API: changes are expected. |
| postcodes.io | OGL (ONS, OS Open Names) | Used for place resolution only. |
| GDELT | Free use with attribution | Only headline, URL, publisher domain and date are stored. Articles stay with their publishers, and RELIC never reproduces article text. |
| NLS historic maps | CC BY (NLS) via MapTiler terms | NLS attribution and link shown. The free tier is for non-commercial use up to 100,000 tiles a month, and the user supplies their own key. |

## Provider separation

Google Maps Platform is not integrated. If it is added later (spec §16) it must stay optional, its content must be kept out of RELIC's open-data cache and exports, and it must never be shown over non-Google base maps where the terms forbid it.

## Commercial use

Every source above allows free non-commercial use as RELIC uses it. Before any commercial distribution, review: OpenFreeMap terms (free, donation-funded), MapTiler/NLS (paid tiers), Overpass and Nominatim (heavy use needs self-hosting or a commercial provider), and GDELT terms.
