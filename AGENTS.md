# Agents

This repository follows `CLAUDE.md` for all agents. Suggested ownership boundaries for parallel work, so agents don't make conflicting edits:

| Area | Files | Contract |
|---|---|---|
| Core evidence model | `app/src/core/status.js`, `resolve.js`, `news.js`, `lifecycle.js` | Claim and entity shapes documented in `docs/EVIDENCE_MODEL.md`. Must keep `tests/unit.test.mjs` green. |
| Connectors | `app/src/connectors/*.js` | Return `{ records, articles?, note, capped }`, where records follow the SourceRecord shape in `docs/ARCHITECTURE.md`. Throw `SourceError` kinds: network, http, timeout, parse, rate-limited, restricted, cancelled. |
| Safety and privacy | `app/src/core/safety.js` | Runs last before display and export. Any change needs a matching test in §67 style. |
| Interface | `app/src/ui/*`, `app/styles/relic.css` | No business logic. Read state via `RELIC.app.state`. |
| Desktop packaging | `src-tauri/` (not created yet) | See `docs/DEVELOPMENT_HANDOFF.md`. |

Agents must provide genuine implementation evidence (test output, live-run results) and must not produce planning documents in place of working code.
