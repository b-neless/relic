# Roadmap

Sequenced by technical dependency. Status of each item is in IMPLEMENTATION_STATUS.md.

## Next

1. **Live checks that need a key or a person:** Time Machine and Satellite/Topographic with a MapTiler key; Open-Meteo and OSRM in Plans; a screen-reader pass (NVDA on Windows); the installed app on the owner's own PC.
2. **Spatial database:** move from the SQLite key-value mirror to normalised tables (sources, records, entities, claims, events) with R*Tree and FTS5. Keep raw records so merges and splits apply without rescanning, and so the library can be searched in full text.
3. **planning.data.gov.uk:** re-test, switch to local-planning-authority queries, and add conservation areas as a map layer.
4. **Calibration set:** about 200 hand-verified locations across the four nations, then tune evidence weights and thresholds.
5. **More connectors:** HES Buildings at Risk (if an open service exists), Scottish Vacant and Derelict Land Survey (land records), NI Sites and Monuments Record, Coflein (if terms allow), Geograph (user API key), optional Google Places business status (separate store, user key, never mixed into exports).
6. **Code signing and updates** for the Windows installer (needs a certificate).

## Then

- Saved custom layouts and configurable shortcuts.
- Interface translations (Welsh first).
- Community: accounts, moderation and submissions kept apart from official records. This needs a server, hosting costs and authorisation from the owner, so it is deferred.
