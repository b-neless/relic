/* RELIC status, access and evidence model.
   Five separate assessments, never one "abandonment score":
   identity, history, current status, access, freshness. */
(function (R) {
  'use strict';
  const S = {};
  const U = () => R.util;

  S.STATUS = {
    'historical-record': { label: 'Historical record only', standing: null },
    'reported-closed': { label: 'Reported closed', standing: true },
    'temporarily-closed': { label: 'Temporarily closed', standing: true },
    'reported-disused': { label: 'Reported disused', standing: true },
    'reported-derelict': { label: 'Reported derelict', standing: true },
    'ruin': { label: 'Ruin', standing: true },
    'awaiting-redevelopment': { label: 'Awaiting redevelopment', standing: null },
    'redevelopment': { label: 'Redevelopment under way', standing: null },
    'under-renovation': { label: 'Under renovation', standing: true },
    'repurposed': { label: 'Repurposed', standing: true },
    'reopened': { label: 'Reopened', standing: true },
    'demolished': { label: 'Demolished', standing: false },
    'preserved': { label: 'Preserved', standing: true },
    'operational': { label: 'Operational', standing: true },
    'uncertain': { label: 'Status uncertain', standing: null }
  };
  S.ACCESS = {
    'public-attraction': 'Public attraction',
    'public-exterior': 'Public exterior viewing',
    'guided-tours': 'Authorised guided tours',
    'permission-required': 'Permission required',
    'no-public-access': 'No public access',
    'temporarily-unavailable': 'Temporarily unavailable',
    'unknown': 'Access status unknown'
  };
  S.LABELS = ['Strong evidence', 'Moderate evidence', 'Limited evidence', 'Conflicting evidence', 'Insufficient information', 'Outdated information'];

  /* How much a claim from each kind of source counts. Documented in docs/EVIDENCE_MODEL.md. */
  S.SOURCE_WEIGHT = { 'official-register': 3, 'structured-knowledge': 2, 'open-data-community': 2, 'encyclopedic': 1.5, 'news': 1.5, 'planning': 3, 'user': 1 };

  const effDate = (c) => c.date || null;
  const isBusiness = (c) => c.subject === 'business';

  /* Current status with temporal reasoning:
     newest dated evidence wins, older evidence stays in the timeline,
     independent disagreement near the newest date is a conflict, and a
     demolition claim contradicted by later "standing" evidence is a conflict. */
  S.assessStatus = (claims, now) => {
    const all = (claims || []).filter((c) => c.kind === 'status' && c.value && S.STATUS[c.value]);
    if (!all.length) return { key: 'uncertain', label: S.STATUS.uncertain.label, confidence: 'Insufficient information', basis: [], conflicts: [], scope: null, note: 'No source in this search describes the current status.' };
    const building = all.filter((c) => !isBusiness(c));
    const pool = building.length ? building : all;
    const scope = building.length ? 'structure' : 'business';
    const keyOf = (c) => U().dateSortKey(effDate(c));
    const dated = pool.filter((c) => keyOf(c)).sort((a, b) => keyOf(b) - keyOf(a));
    const undated = pool.filter((c) => !keyOf(c)).sort((a, b) => (b.weight || 1) - (a.weight || 1));
    let current = dated[0] || undated[0];
    // An undated official claim outranks a weak dated one only when nothing dated is reliable.
    if (dated.length && undated.length && (dated[0].weight || 1) < 2 && (undated[0].weight || 1) >= 3) current = undated[0];

    const conflicts = [];
    const curKey = keyOf(current);
    for (const c of pool) {
      if (c === current || c.value === current.value) continue;
      if (c.group && c.group === current.group) continue;
      const k = keyOf(c);
      const near = curKey && k ? Math.abs(Math.floor(curKey / 10000) - Math.floor(k / 10000)) <= 2 : !curKey && !k;
      const strongEnough = (c.weight || 1) >= (current.weight || 1) * 0.75;
      const standingClash = (c.value === 'demolished' && S.STATUS[current.value].standing === true) || (current.value === 'demolished' && S.STATUS[c.value].standing === true && (!curKey || !k || k >= curKey));
      if ((near && strongEnough) || standingClash) conflicts.push(c);
    }
    const supporters = pool.filter((c) => c.value === current.value);
    const groups = new Set(supporters.map((c) => c.group || c.sourceId));
    const newest = supporters.map(keyOf).filter(Boolean).sort((a, b) => b - a)[0];
    const age = newest ? U().yearsSince(String(Math.floor(newest / 10000)) + '-' + String(Math.floor((newest % 10000) / 100)).padStart(2, '0'), now) : null;
    let confidence;
    if (conflicts.length) confidence = 'Conflicting evidence';
    else if (age != null && age > 10) confidence = 'Outdated information';
    else if (groups.size >= 2 && (age == null || age <= 5)) confidence = 'Strong evidence';
    else if (groups.size >= 2 || (supporters.some((c) => (c.weight || 1) >= 3) && (age == null || age <= 5))) confidence = 'Moderate evidence';
    else confidence = 'Limited evidence';
    const note = scope === 'business'
      ? 'Only a business or use status is reported. Whether the building is occupied has not been established.'
      : (dated.length > 1 && dated[0].value !== dated[dated.length - 1].value ? 'Newer evidence supersedes older reports; all are kept in the timeline.' : '');
    return { key: current.value, label: S.STATUS[current.value].label + (scope === 'business' ? ' (business or use)' : ''), confidence, basis: supporters, conflicts, scope, note, current };
  };

  S.assessAccess = (claims) => {
    const acc = (claims || []).filter((c) => c.kind === 'access' && S.ACCESS[c.value]);
    if (!acc.length) return { key: 'unknown', label: S.ACCESS.unknown, confidence: 'Insufficient information', basis: [], note: 'No source establishes authorised public access. Building condition is never used to infer access.' };
    const pub = acc.filter((c) => /^public|guided/.test(c.value));
    const closed = acc.filter((c) => c.value === 'no-public-access' || c.value === 'temporarily-unavailable');
    if (pub.length && closed.length) return { key: 'unknown', label: S.ACCESS.unknown, confidence: 'Conflicting evidence', basis: acc, note: 'Sources disagree about public access.' };
    const best = acc.slice().sort((a, b) => (b.weight || 1) - (a.weight || 1))[0];
    const groups = new Set(acc.filter((c) => c.value === best.value).map((c) => c.group || c.sourceId));
    return { key: best.value, label: S.ACCESS[best.value], confidence: groups.size >= 2 ? 'Moderate evidence' : 'Limited evidence', basis: acc.filter((c) => c.value === best.value), note: /^public|guided/.test(best.value) ? 'Confirm opening times with the official operator before travelling.' : '' };
  };

  /* Independent sources = source families (OSM, Wikidata, NHLE, a news story...), not records. */
  S.assessHistory = (entity) => {
    const fam = (id) => String(id || '').split(':')[0];
    const sources = new Set();
    (entity.events || []).forEach((e) => { if (e.date && e.type !== 'retrieved') sources.add(e.group || fam(e.sourceId)); });
    (entity.designations || []).forEach((d) => sources.add(fam(d.sourceId)));
    if (entity.wikipedia) sources.add('wikipedia');
    const n = sources.size;
    return { confidence: n >= 3 ? 'Strong evidence' : n === 2 ? 'Moderate evidence' : n === 1 ? 'Limited evidence' : 'Insufficient information', sources: n };
  };

  S.assessFreshness = (dates, now) => {
    // Keep the newest date exactly as the source gave it (a year stays a year).
    const list = (dates || []).filter((d) => U().dateSortKey(d)).sort((a, b) => U().dateSortKey(b) - U().dateSortKey(a));
    if (!list.length) return { label: 'Undated', confidence: 'Insufficient information', newest: null };
    const newest = list[0];
    const age = U().yearsSince(newest, now);
    const label = age < 1 ? 'Recent (under a year)' : age < 3 ? 'Fairly recent (1–3 years)' : age < 10 ? 'Ageing (3–10 years)' : 'Outdated (over 10 years)';
    return { label, confidence: age >= 10 ? 'Outdated information' : age < 3 ? 'Strong evidence' : 'Moderate evidence', newest, ageYears: age };
  };

  /* Map marker classes. Colour is never the only signal: each class also has its own shape. */
  S.MARKERS = {
    public: { label: 'Authorised public visiting', color: '#86AF87', shape: 'roundsquare' },
    record: { label: 'Historical research record', color: '#C4AD78', shape: 'circle' },
    verify: { label: 'Reported status, needs verification', color: '#D9A441', shape: 'diamond' },
    change: { label: 'Restoration or redevelopment', color: '#7E93B3', shape: 'square' },
    gone: { label: 'Demolished or historical feature', color: '#8C918C', shape: 'ring' },
    restricted: { label: 'Restricted or generalised location', color: '#B98B82', shape: 'triangle' }
  };
  S.markerClass = (e) => {
    if (e.sensitivity && e.sensitivity.level === 'generalised') return 'restricted';
    if (e.access && /^(public|guided)/.test(e.access.key) && e.access.confidence !== 'Conflicting evidence' && !(e.status && /closed|derelict|demolished/.test(e.status.key))) return 'public';
    const k = e.status ? e.status.key : 'uncertain';
    if (k === 'demolished' || k === 'historical-record') return 'gone';
    if (/renovation|redevelopment|repurposed/.test(k)) return 'change';
    if (/closed|disused|derelict|ruin/.test(k)) return 'verify';
    if (e.access && e.access.key === 'no-public-access') return 'restricted';
    return 'record';
  };

  /* Ordering for lists: well-evidenced records first, never by "how abandoned". */
  const RANK = { 'Strong evidence': 4, 'Moderate evidence': 3, 'Limited evidence': 2, 'Conflicting evidence': 1.5, 'Outdated information': 1.2, 'Insufficient information': 1 };
  S.evidenceRank = (e) => (RANK[e.assessments.identity.confidence] || 1) + (RANK[e.assessments.history.confidence] || 1) + (RANK[e.status.confidence] || 1) * 0.8 + Math.min(e.records.length, 4) * 0.5
    + (e.status.key !== 'uncertain' ? 1.5 : 0) + (e.wikipedia ? 1 : 0) + (e.designations.some((d) => /risk/i.test(d.label)) ? 1 : 0) - (e.flags && e.flags.minor ? 2.5 : 0);

  R.status = S;
})(globalThis.RELIC = globalThis.RELIC || {});
