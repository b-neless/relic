# Security

## Implemented

- **Content Security Policy** in `app/index.html`. Scripts and styles come only from the page itself and jsDelivr (pinned MapLibre). `connect-src` lists exactly the data providers RELIC uses. Images come only from Commons, OSM tiles and MapTiler. Workers are blob-only. No `unsafe-eval`.
- **All external content is untrusted data.** Every value from a source, news headline, Commons caption or Wikipedia extract is HTML-escaped (`util.esc`) or set as text. HTML is stripped from Commons metadata before display. Nothing retrieved is ever executed: no JSONP, no eval, no remote scripts besides the pinned map library.
- **No bypassing.** Providers that refuse browser access (GDELT has no CORS header) are reported as *Restricted* and offered as a link plus user-assisted import. RELIC uses no CORS proxies, scraping, rate-limit evasion or paywall circumvention.
- **Requests** use `credentials: 'omit'` (no cookies) and a strict referrer policy, and have timeouts and cancellation. Per-host spacing follows provider policies (Nominatim ≥1.1 s, GDELT ≥5.2 s, Overpass ≥1 s).
- **Imports** (library JSON, GDELT JSON/CSV) are parsed as data, validated for the expected shape, and backed up before they replace anything.
- **Exports** are generated from RELIC's own Markdown with a minimal escaping renderer. Generalised (hazardous) locations stay generalised in every export and their source links are withheld.

## Known gaps (tracked in KNOWN_ISSUES.md)

- The MapTiler key is stored in `localStorage` in this browser build. The desktop build should use Windows Credential Manager (spec §60).
- The research assistant (spec §34) is not built, so prompt-injection defences for retrieved text are not yet exercised beyond "never execute, always escape".
- No accounts or server exist yet, so authentication, authorisation and server hardening do not apply yet.
- `dist/RELIC.html` relies on jsDelivr for MapLibre. A desktop build should bundle a vetted copy (with an integrity hash) instead.
