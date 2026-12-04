# RELIC: instructions for coding agents

Read `MASTER_SPECIFICATION.md` (the owner's full brief) and `docs/IMPLEMENTATION_STATUS.md` before changing anything.

## Non-negotiables from the brief

- No fake locations, results, citations, progress, statistics or AI capabilities. Synthetic data is allowed **only** in `tests/` and must be labelled SYNTHETIC.
- A closed business is not an empty building. An empty building is not an abandoned one. Abandonment is not permission. Never infer access from condition.
- Never bypass rate limits, CORS, paywalls or terms. If a provider blocks automated access, offer a link or a user-assisted import.
- Private homes that look unoccupied, operational military sites, critical infrastructure and hazardous underground access points must never be exposed (`app/src/core/safety.js`).
- RELIC is separate from the owner's "Waver" project. Never touch Waver's repository, settings or files.

## Working rules

- Keep meaning-making logic in `app/src/core/` (pure, no DOM, no network) and cover it with `tests/unit.test.mjs`.
- Every connector in `app/src/connectors/sources.js` must declare licence, attribution, limits, caching and coverage, and must fail in isolation.
- After any change: `node tests/unit.test.mjs && node scripts/build.mjs && node tests/e2e.offline.mjs`.
- Update `docs/IMPLEMENTATION_STATUS.md` honestly. A feature is not "Functional" because its interface exists. Record the verification evidence.
- Live verification needs a browser with internet. Record dates, builds and results in `docs/TESTING.md` and `tests/results/`.
