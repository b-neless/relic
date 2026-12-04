/* RELIC network layer: timeouts, cancellation, polite per-host spacing,
   one retry on 429/5xx, and readable failure reasons. No scraping, no
   bypassing of rate limits or access controls. */
(function (R) {
  'use strict';
  const H = {};
  const lastAt = {};
  const chains = {};
  /* Minimum spacing between requests to one host, from each provider's usage policy. */
  H.SPACING = { 'nominatim.openstreetmap.org': 1100, 'api.gdeltproject.org': 5200, 'overpass-api.de': 1000, 'query.wikidata.org': 400 };
  const cache = new Map();

  class SourceError extends Error {
    constructor(kind, message, status) { super(message); this.kind = kind; this.status = status; }
  }
  H.SourceError = SourceError;

  const hostOf = (u) => { try { return new URL(u).host; } catch (e) { return ''; } };

  const spaced = (host, fn) => {
    const gap = H.SPACING[host] || 0;
    const prev = chains[host] || Promise.resolve();
    const next = prev.catch(() => {}).then(async () => {
      const wait = (lastAt[host] || 0) + gap - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      lastAt[host] = Date.now();
    });
    chains[host] = next;
    return next.then(fn);
  };

  H.request = async (url, opts) => {
    const o = Object.assign({ timeoutMs: 30000, retries: 1, as: 'json', cache: true }, opts || {});
    const key = (o.method || 'GET') + ' ' + url + (o.body ? ' ' + o.body : '');
    if (o.cache && cache.has(key)) return cache.get(key);
    const host = hostOf(url);
    let attempt = 0;
    for (;;) {
      if (o.signal && o.signal.aborted) throw new SourceError('cancelled', 'Cancelled');
      const ctrl = new AbortController();
      const onAbort = () => ctrl.abort();
      if (o.signal) o.signal.addEventListener('abort', onAbort, { once: true });
      const timer = setTimeout(() => ctrl.abort(), o.timeoutMs);
      const started = Date.now();
      try {
        H.checkBudget(host);
        const res = await spaced(host, () => (H.transport
          ? Promise.race([H.transport(url, { method: o.method, headers: o.headers, body: o.body, timeoutMs: o.timeoutMs }), new Promise((_, rej) => ctrl.signal.addEventListener('abort', () => rej(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true }))])
          : fetch(url, { method: o.method || 'GET', headers: o.headers, body: o.body, signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' })));
        H.countRequest(host);
        if (res.status === 429 || res.status >= 500) {
          if (attempt < o.retries) { attempt++; await new Promise((r) => setTimeout(r, (res.status === 429 ? 4000 : 1500) * attempt)); continue; }
          throw new SourceError(res.status === 429 ? 'rate-limited' : 'http', (res.status === 429 ? 'Rate limited by provider' : 'Provider error') + ' (HTTP ' + res.status + ')', res.status);
        }
        if (!res.ok) throw new SourceError('http', 'HTTP ' + res.status + ' ' + (res.statusText || ''), res.status);
        const text = await res.text();
        let out = text;
        if (o.as === 'json') {
          try { out = JSON.parse(text); } catch (e) { throw new SourceError('parse', 'Unexpected response (not JSON): ' + text.slice(0, 120).replace(/\s+/g, ' ')); }
        }
        if (o.cache) cache.set(key, out);
        H.log.push({ url, host, ms: Date.now() - started, ok: true, at: new Date().toISOString() });
        return out;
      } catch (e) {
        if (H.transport && e && typeof e === 'string') {
          H.log.push({ url, host, ms: Date.now() - started, ok: false, error: e });
          if (/^timeout/.test(e)) throw new SourceError('timeout', 'Timed out after ' + Math.round(o.timeoutMs / 1000) + ' s');
          if (/^blocked/.test(e)) throw new SourceError('restricted', e);
          throw new SourceError('network', 'Network failure: ' + e.replace(/^network:\s*/, '').slice(0, 140));
        }
        if (e instanceof SourceError) { H.log.push({ url, host, ms: Date.now() - started, ok: false, error: e.message }); throw e; }
        if (o.signal && o.signal.aborted) throw new SourceError('cancelled', 'Cancelled');
        if (e && e.name === 'AbortError') {
          if (attempt < o.retries && o.retryOnTimeout) { attempt++; continue; }
          H.log.push({ url, host, ms: Date.now() - started, ok: false, error: 'timeout' });
          throw new SourceError('timeout', 'Timed out after ' + Math.round(o.timeoutMs / 1000) + ' s');
        }
        H.log.push({ url, host, ms: Date.now() - started, ok: false, error: String(e && e.message) });
        throw new SourceError('network', (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'Offline' : 'Network failure or the provider refused browser access (CORS)');
      } finally {
        clearTimeout(timer);
        if (o.signal) o.signal.removeEventListener('abort', onAbort);
      }
    }
  };
  /* Local-only mode and optional daily request budgets per host (Settings → Advanced). */
  H.dayKey = () => new Date().toISOString().slice(0, 10);
  H.checkBudget = (host) => {
    const st = R.store && R.store.data ? R.store.data().settings : {};
    if (st.localOnly) throw new SourceError('restricted', 'Local-only mode is on: RELIC is not contacting online sources (Settings → Privacy).');
    const limit = st.budgets && st.budgets[host];
    if (limit && limit > 0) {
      const used = (R.store.data().usage || {})[H.dayKey() + ' ' + host] || 0;
      if (used >= limit) throw new SourceError('budget', 'Daily request budget for ' + host + ' reached (' + limit + '). Change it in Settings → Advanced.');
    }
  };
  H.countRequest = (host) => {
    if (!R.store || !R.store.data) return;
    const d = R.store.data(); d.usage = d.usage || {};
    const k = H.dayKey() + ' ' + host; d.usage[k] = (d.usage[k] || 0) + 1;
    Object.keys(d.usage).forEach((x) => { if (x.slice(0, 10) < H.dayKey()) delete d.usage[x]; });
    R.store.saveQuiet && R.store.saveQuiet();
  };

  H.json = (url, opts) => H.request(url, Object.assign({ as: 'json' }, opts));
  H.log = [];
  H.qs = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

  R.http = H;
})(globalThis.RELIC = globalThis.RELIC || {});
