# Security

## Implemented

- **Content Security Policy.**
  - Browser build (`app/index.html`): scripts and styles come only from the page and jsDelivr (pinned MapLibre). `connect-src` lists exactly the data providers RELIC uses, plus `http://127.0.0.1:11434` for the optional local model. Workers are blob-only. No `unsafe-eval`. The tests keep the CSP on (they poll with `evaluate` rather than `waitForFunction`, which needs `unsafe-eval`).
  - Windows build (`scripts/build-desktop.mjs`): MapLibre is bundled, so there is no CDN at all. `connect-src` allows only Tauri IPC and the map tile hosts. Every data request goes through the native client.
- **Native HTTP allow-list (Windows app).** `src-tauri/src/http.rs` accepts only HTTPS requests to an explicit host list mirroring the CSP. The single exception is plain HTTP to `127.0.0.1:11434` (local model). It sends an identifying User-Agent, forwards only `Content-Type` and `Accept` headers, and enforces timeouts. The webview cannot reach other hosts.
- **Secrets.** In the Windows app, API keys are stored in Windows Credential Manager (`keyring` crate), never in the database or local storage. CI verifies this with a synthetic value that it removes again.
- **All external content is untrusted data.** Every value from a source, news headline, Commons caption, Wikipedia extract, imported file or local-model reply is HTML-escaped or set as text. Nothing retrieved is ever executed.
- **Prompt-injection resistance.** The research assistant is deterministic: it quotes retrieved text as data and cannot be steered by it (unit-tested with an injected headline). The optional local model receives only the cited notes, inside a delimited block, with an instruction to ignore instructions in it. Its output is shown as unverified, next to the sourced answer and never instead of it.
- **No bypassing.** Providers that refuse browser access (GDELT has no CORS header on some responses) are reported as *Restricted* and offered as a link plus a user-assisted import. RELIC uses no CORS proxies, scraping, rate-limit evasion or paywall circumvention. Optional per-provider daily caps and a parallel-query limit are in Settings → Advanced.
- **Requests** use `credentials: 'omit'` and a strict referrer policy in the browser, with timeouts and cancellation everywhere. Per-host spacing follows provider policies.
- **Imports** (library JSON, collection files, GDELT JSON/CSV, journal media) are parsed as data and size-limited. Collection files are validated item by item, links must be http(s), coordinates must be in the UK, and the safety rules run again. A backup is made before anything is replaced.
- **Exports** come from RELIC's own Markdown with an escaping renderer. Generalised locations stay generalised, and journal photos are re-encoded without metadata.
- **Debugging port.** The WebView2 remote-debugging port is enabled only on the CI runner, through an environment variable and a per-app policy key that the test removes afterwards. Release builds never enable it.

## Known gaps

- The Windows installer is **not code-signed**, so SmartScreen warns before installing. Signing needs a certificate, which RELIC does not have.
- The browser build keeps the MapTiler key in local storage.
- No accounts or server exist, so authentication, authorisation and server hardening do not apply yet (Community is not built).
- No automatic update channel: updates are new installers.
