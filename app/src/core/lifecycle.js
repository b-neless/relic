/* OpenStreetMap lifecycle interpretation.
   Keeps the original meaning of each tag (https://wiki.openstreetmap.org/wiki/Lifecycle_prefix):
   disused:   not in use, but still standing and could be brought back
   abandoned: no longer maintained, in a decayed state
   demolished:/razed:/removed:/destroyed: no longer physically present
   was:       former use; the feature may now be something else
   construction:/proposed: future states, never evidence of abandonment
   A lifecycle tag is a mapper's observation, not proof of vacancy or access. */
(function (R) {
  'use strict';
  const L = {};
  const PREFIXES = ['disused', 'abandoned', 'demolished', 'razed', 'removed', 'destroyed', 'was', 'construction', 'proposed', 'historic', 'ruins'];
  const BASE_KEYS = ['amenity', 'shop', 'building', 'railway', 'man_made', 'leisure', 'tourism', 'office', 'industrial', 'craft', 'landuse', 'power', 'historic', 'military', 'aeroway', 'healthcare'];
  const BUSINESS_KEYS = new Set(['amenity', 'shop', 'office', 'craft', 'healthcare', 'tourism']);

  L.STAGE_INFO = {
    disused: { status: 'reported-disused', label: 'Disused (OSM lifecycle)', note: 'OSM mappers record this use as no longer active; the structure is described as still present and possibly maintained.' },
    abandoned: { status: 'reported-derelict', label: 'Abandoned (OSM lifecycle)', note: 'OSM mappers record this feature as abandoned: not maintained and in a decayed state. This says nothing about ownership, security or safety.' },
    demolished: { status: 'demolished', label: 'Demolished (OSM lifecycle)', note: 'OSM records that this feature no longer physically exists.' },
    razed: { status: 'demolished', label: 'Razed (OSM lifecycle)', note: 'OSM records that this feature was razed and no longer physically exists.' },
    removed: { status: 'demolished', label: 'Removed (OSM lifecycle)', note: 'OSM records that this feature has been removed.' },
    destroyed: { status: 'demolished', label: 'Destroyed (OSM lifecycle)', note: 'OSM records that this feature was destroyed.' },
    was: { status: 'historical-record', label: 'Former use (OSM was: prefix)', note: 'OSM records a former use. The site may since have changed use.' },
    construction: { status: 'redevelopment', label: 'Under construction (OSM lifecycle)', note: 'OSM records construction in progress.' },
    proposed: { status: null, label: 'Proposed (OSM lifecycle)', note: 'OSM records a proposal only. Proposals are not evidence of current condition.' },
    ruins: { status: 'ruin', label: 'Ruins (OSM)', note: 'OSM records this structure as a ruin. A ruin may be a managed heritage site or unsafe; condition is not assessed.' }
  };

  L.parse = (tags) => {
    const t = tags || {};
    const base = {};
    const found = [];
    for (const [k, v] of Object.entries(t)) {
      const i = k.indexOf(':');
      if (i > 0) {
        const p = k.slice(0, i), rest = k.slice(i + 1);
        if (PREFIXES.includes(p) && p !== 'historic' && BASE_KEYS.includes(rest)) {
          found.push({ prefix: p, key: rest, value: v, tag: k + '=' + v });
          if (!base[rest]) base[rest] = v;
          continue;
        }
        if (p === 'historic' && BASE_KEYS.includes(rest)) { if (!base[rest]) base[rest] = v; found.push({ prefix: 'historic', key: rest, value: v, tag: k + '=' + v }); continue; }
      }
    }
    for (const k of BASE_KEYS) if (t[k] && !base[k]) base[k] = t[k];
    ['museum', 'ruins', 'cave', 'natural', 'heritage', 'access', 'opening_hours'].forEach((k) => { if (t[k]) base[k] = t[k]; });

    // Old-style yes/no tags and value-style lifecycle (railway=abandoned).
    if (t.disused === 'yes') found.push({ prefix: 'disused', key: '*', value: 'yes', tag: 'disused=yes' });
    if (t.abandoned === 'yes') found.push({ prefix: 'abandoned', key: '*', value: 'yes', tag: 'abandoned=yes' });
    if (/^(disused|abandoned|razed|dismantled)$/.test(t.railway || '')) {
      const p = t.railway === 'dismantled' ? 'razed' : t.railway;
      found.push({ prefix: p, key: 'railway', value: t.railway, tag: 'railway=' + t.railway });
    }
    if (t.building === 'ruins' || t.ruins === 'yes') found.push({ prefix: 'ruins', key: 'building', value: 'ruins', tag: t.building === 'ruins' ? 'building=ruins' : 'ruins=yes' });

    // Most significant stage wins for the summary; all are kept as evidence.
    const ORDER = ['demolished', 'razed', 'destroyed', 'removed', 'abandoned', 'ruins', 'disused', 'was', 'construction', 'proposed'];
    let stage = null;
    for (const s of ORDER) if (found.some((f) => f.prefix === s)) { stage = s; break; }

    // was:/disused: on a business key with a different current use => repurposed.
    // A current tag on the same key with a different value (disused:amenity=pub + amenity=restaurant) is a new use.
    let currentUse = null;
    for (const k of ['amenity', 'shop', 'office', 'craft', 'tourism', 'leisure']) {
      if (!t[k] || t[k] === 'yes' || t[k] === 'vacant') continue;
      const old = found.filter((f) => f.key === k && f.prefix !== 'historic').map((f) => f.value);
      if (!old.includes(t[k])) { currentUse = k + '=' + t[k]; break; }
    }
    const businessOnly = found.length > 0 && found.every((f) => BUSINESS_KEYS.has(f.key) || f.prefix === 'historic');
    return { stage, found, base, currentUse, businessOnly };
  };

  /* Turn a parse result into status/access claims (see status.js for keys). */
  L.claims = (p, tags, dateHint) => {
    const out = [];
    const t = tags || {};
    if (p.stage && p.stage !== 'proposed') {
      const info = L.STAGE_INFO[p.stage];
      let status = info.status;
      let note = info.note;
      let subject = 'structure';
      if (p.businessOnly && (p.stage === 'disused' || p.stage === 'abandoned')) {
        status = 'reported-closed'; subject = 'business';
        note = 'OSM records that the ' + p.found[0].key + ' use here (' + p.found[0].value + ') is no longer operating. That is a business or use closure, not evidence the building is empty.';
      }
      if ((p.stage === 'was' || p.stage === 'disused') && p.currentUse) {
        status = 'repurposed'; subject = 'structure';
        note = 'Former use recorded (' + p.found.map((f) => f.tag).join(', ') + ') and a current use is mapped (' + p.currentUse + ').';
      }
      if (status) out.push({ kind: 'status', value: status, subject, date: dateHint || null, dateKind: dateHint ? 'source-updated' : null, text: note, tags: p.found.map((f) => f.tag) });
    }
    if (p.stage === 'proposed') out.push({ kind: 'event', value: 'proposed', date: null, text: L.STAGE_INFO.proposed.note, tags: p.found.map((f) => f.tag) });

    // Access: only from explicit tags, never from condition.
    if (t.tourism === 'museum' || t.tourism === 'attraction') {
      out.push({ kind: 'access', value: 'public-attraction', text: 'Mapped as tourism=' + t.tourism + (t.opening_hours ? ' with opening hours "' + t.opening_hours + '"' : '') + '. Check the operator\'s official site before visiting.', tags: ['tourism=' + t.tourism] });
      if (!p.stage) out.push({ kind: 'status', value: 'operational', subject: 'site', date: dateHint || null, dateKind: dateHint ? 'source-updated' : null, text: 'Mapped as an operating ' + t.tourism + '.', tags: ['tourism=' + t.tourism] });
    } else if (/^(no|private)$/.test(t.access || '')) {
      out.push({ kind: 'access', value: 'no-public-access', text: 'OSM access=' + t.access + '.', tags: ['access=' + t.access] });
    } else if (/^(yes|permissive)$/.test(t.access || '') && (t.historic || t.ruins === 'yes')) {
      out.push({ kind: 'access', value: 'public-exterior', text: 'OSM access=' + t.access + ' on a historic feature (public or permissive access recorded by mappers).', tags: ['access=' + t.access] });
    }
    // Operating, non-lifecycle features (e.g. a working church that is listed).
    if (!p.stage && !t.tourism && (t.amenity || t.shop || t.office) && !t.historic) {
      out.push({ kind: 'status', value: 'operational', subject: 'business', date: dateHint || null, dateKind: dateHint ? 'source-updated' : null, text: 'A current use is mapped in OSM (' + (t.amenity ? 'amenity=' + t.amenity : t.shop ? 'shop=' + t.shop : 'office=' + t.office) + ').', tags: [] });
    }
    return out;
  };

  /* Name to show: current name, then lifecycle/old names. */
  L.names = (t) => {
    const primary = t.name || t['disused:name'] || t['abandoned:name'] || t['was:name'] || t.old_name || t['historic:name'] || t.official_name || null;
    const alts = [t.old_name, t['was:name'], t['disused:name'], t['abandoned:name'], t['historic:name'], t.alt_name, t.official_name, t['name:cy'], t['name:gd'], t['name:ga'], t.loc_name]
      .filter((x) => x && x !== primary);
    return { primary, alts: R.util ? R.util.uniq(alts.flatMap((a) => String(a).split(';').map((s) => s.trim()))) : alts };
  };

  R.lifecycle = L;
})(globalThis.RELIC = globalThis.RELIC || {});
