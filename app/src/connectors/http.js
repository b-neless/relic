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
        const res = await spaced(host, () => fetch(url, { method: o.method || 'GET', headers: o.headers, body: o.body, signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' }));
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
  H.json = (url, opts) => H.request(url, Object.assign({ as: 'json' }, opts));
  H.log = [];
  H.qs = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

  R.http = H;
})(globalThis.RELIC = globalThis.RELIC || {});
