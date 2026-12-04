# Evidence model

RELIC never produces a single "abandonment percentage". Every location carries **five independent assessments**, each labelled with one of: Strong evidence · Moderate evidence · Limited evidence · Conflicting evidence · Insufficient information · Outdated information.

| Assessment | Question | How it is derived (`src/core/status.js`, `resolve.js`) |
|---|---|---|
| Identity | Do the sources describe the same place? | Strong: a shared official or Wikidata identifier links the records, or the user merged them. Moderate: similar names within 60 m, or a single exact-position record. Limited: partial name match within 25 m in the same category, or approximate coordinates. |
| History | How well documented is the past? | Counts independent **source families** (OSM, Wikidata, NHLE, HES, Cadw, NI HED, planning, each news story, Wikipedia) that give dated history or designation. 3+ Strong, 2 Moderate, 1 Limited, 0 Insufficient. |
| Current status | How reliable and recent is the status? | See temporal reasoning below. |
| Access | Has authorised public access been established? | Only from explicit evidence: OSM `tourism=museum/attraction`, OSM `access=*`, Wikidata museum/attraction classes. **Never from building condition.** |
| Freshness | How recent is the newest evidence? | Newest event, publication or source-update date, kept at the precision the source gives (a year stays a year). Under 1 year: recent. 1–3 years: fairly recent. 3–10 years: ageing. Over 10 years: outdated. |

## Claims

Connectors emit claims: `{ kind: 'status' | 'access' | 'event', value, subject: 'structure' | 'business' | 'land' | 'site', date, dateKind, text }`. When an entity is assembled, each claim gets its source, source type, weight and **independence group**:

- Weights (documented, not calibrated yet): official register 3, planning register 3, structured knowledge (Wikidata) 2, community open data (OSM) 2, news 1.5, encyclopedia 1.5, user 1.
- Independence group: the source family. Each news story is its own group, and syndicated copies of one story share a group (`news.storyKey` / `sameStory`, 80% headline-token overlap). **Several copies of one story never count as independent confirmation.**

## Current status with temporal reasoning

1. Business-scope claims (a closed shop or pub) are separated from structure claims. If only business claims exist, the label says "(business or use)" and the note states that building occupancy is not established.
2. The newest dated claim wins. Older claims stay in the timeline. Example tested: 2018 closure plus 2023 conversion gives **Repurposed**, with both events kept.
3. An undated official claim outranks a weak dated one only when nothing dated is reliable.
4. **Conflicts:** independent claims with a different status within two years of the newest, at ≥75% of its weight, or any "demolished" claim contradicted by later evidence that the place is standing.
5. Confidence: conflicting → Conflicting evidence. Newest supporting evidence over 10 years old → Outdated information. Two or more independent groups agreeing within 5 years → Strong. Two groups (older), or one official source within 5 years → Moderate. Otherwise → Limited.

## Statuses and access states

Statuses: Historical record only, Reported closed, Temporarily closed, Reported disused, Reported derelict, Ruin, Awaiting redevelopment, Redevelopment under way, Under renovation, Repurposed, Reopened, Demolished, Preserved, Operational, Status uncertain. *Ruin* and *Redevelopment under way* were added to the spec's list because OSM `building=ruins` and `construction:*` have no faithful equivalent there.

Access states: Public attraction, Public exterior viewing, Authorised guided tours, Permission required, No public access, Temporarily unavailable, Access status unknown.

## Map markers

Shape and colour both encode the marker class, so colour is never the only signal:

| Class | Shape | Colour | Meaning |
|---|---|---|---|
| public | rounded square | sage | Authorised public visiting evidenced |
| record | circle | bronze | Historical research record |
| verify | diamond | amber | Reported closed/disused/derelict/ruin: needs verification |
| change | square | slate blue | Restoration, redevelopment or repurposing |
| gone | ring | grey | Demolished or historical-record-only |
| restricted | triangle | clay | Generalised (hazardous) or no public access |

Sage is used only when access is evidenced, so an unverified site is never shown as "green".

## List ranking

Evidence first, never by how abandoned or unguarded something looks: identity + history + current-status confidence + number of records. There is a bonus for having a reported status, a Wikipedia article or Heritage at Risk inclusion, and a penalty for minor listed structures (walls, tombs, kiosks…).

## Calibration status

The weights and thresholds above are **documented but not yet calibrated** against a verified sample (spec §25). Planned: build a hand-verified set of ~200 locations across all four nations and measure label accuracy.
