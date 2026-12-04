# Roadmap

Sequenced by technical dependency. Status of each item is in IMPLEMENTATION_STATUS.md.

## Next batch (Milestone 1 completion and Milestone 2)

1. **Tauri desktop shell** (Windows): wrap `app/`, bundle MapLibre locally, route provider requests through Rust (`reqwest`), which removes the CORS limits on GDELT and similar sources. Add Windows Credential Manager for keys, a custom title bar with native snapping and accessibility, and an NSIS/MSI installer with repair, upgrade, uninstall and an option to keep data. Needs a Windows build machine or CI with the MSVC toolchain.
2. **SQLite + SpatiaLite/R*Tree + FTS5** local store, replacing localStorage. Migrations with automatic backup. Keep raw source records so merges and splits apply without rescanning.
3. **Re-test planning.data.gov.uk.** Switch to local-planning-authority queries, and add conservation areas as a map layer.
4. **Calibration set:** ~200 hand-verified locations across the four nations, then tune weights and thresholds.
5. **More connectors:** HES Buildings at Risk (if an open service exists), Scottish Vacant and Derelict Land Survey (land records), NI Sites and Monuments Record, Coflein (if terms allow), Geograph (user API key), optional Google Places business status (separate store, user key, never mixed into exports).

## Then

- Area Watch with scheduled monitoring that runs only while the app is open (or a user-configured service), with daily and weekly summaries and links to originals.
- Explorer Journal (photos with GPS stripped on share, calendar and timeline views), Expedition Planner (authorised destinations only; routing via a licensed provider), heritage events (Heritage Open Days, Doors Open Days, Open Doors, EHOD feeds where licensed), permission tracker.
- Grounded research assistant (local model option): answers only from retrieved records with citations, separates fact from inference, treats retrieved text as untrusted, and gives no entry or evasion advice.
- Community (accounts, moderation, submissions kept separate from official records). Needs a server and authorisation, deferred until the core is solid.
