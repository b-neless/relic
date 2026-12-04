/* RELIC sensitive-site protection. Applied to every entity before display or export.
   excluded    -> never shown, never exported; only counted by reason
   generalised -> shown at ~1 km precision, no exact links, never recommended
   ok          -> shown normally (still never treated as permission to enter) */
(function (R) {
  'use strict';
  const F = {};
  const T = () => R.taxonomy;

  const HAZARD_RX = /\b(mine ?shaft|shaft|adit|level entrance|drift mine|sewer|storm drain|culvert|catacomb)\b/i;
  const STATUS_VACANT = /closed|disused|derelict|ruin|awaiting/;

  F.assess = (e) => {
    const b = e.base || {}, f = e.flags || {};
    const lifecycle = e.claims.some((c) => c.kind === 'status' && STATUS_VACANT.test(c.value));
    const isAttraction = b.tourism === 'museum' || b.tourism === 'attraction' || (e.access && /^(public|guided)/.test(e.access.key));
    const hasHeritage = !!(b.historic || e.designations.length);

    // Private homes that appear unoccupied are never listed (spec §4, §45).
    const dwelling = f.dwelling || T().DWELLING.has(b.building) || T().DWELLING.has(b['disused:building']);
    if (dwelling && !isAttraction && (lifecycle || !hasHeritage)) {
      return { level: 'excluded', reason: 'Private residential property' };
    }
    // Operational or restricted military sites.
    if ((b.landuse === 'military' || b.military || f.military) && !b.historic && !isAttraction && !lifecycle && !f.heritageMilitary) {
      return { level: 'excluded', reason: 'Operational or restricted military site' };
    }
    // Operational critical infrastructure.
    if ((b.power === 'plant' || b.power === 'substation' || /^(water_works|pumping_station|wastewater_plant)$/.test(b.man_made || '') || b.telecom || f.infrastructure) && !b.historic && !lifecycle && !isAttraction) {
      return { level: 'excluded', reason: 'Operational infrastructure' };
    }
    // Hazardous underground features: area-level only.
    const hazardTag = /^(mineshaft|adit)$/.test(b.man_made || '') || /^(mine_shaft|adit|mine)$/.test(b.historic || '') || (b.natural === 'cave_entrance' && !isAttraction) || f.hazardUnderground;
    if ((hazardTag || HAZARD_RX.test(e.name)) && !isAttraction) {
      return { level: 'generalised', reason: 'Hazardous underground feature' };
    }
    return { level: 'ok', reason: null };
  };

  /* Apply in place; returns counts of withheld/generalised entities by reason. */
  F.apply = (entities) => {
    const kept = [], withheld = {}, generalised = {};
    for (const e of entities) {
      const s = F.assess(e);
      e.sensitivity = s;
      if (s.level === 'excluded') { withheld[s.reason] = (withheld[s.reason] || 0) + 1; continue; }
      if (s.level === 'generalised') {
        generalised[s.reason] = (generalised[s.reason] || 0) + 1;
        const g = R.geo.generalise(e.lat, e.lon);
        e.lat = g.lat; e.lon = g.lon; e.precision = 'generalised';
        e.links = e.links.map((l) => ({ label: l.label, url: null, withheld: true }));
        e.records.forEach((r) => { r.url = null; r.lat = g.lat; r.lon = g.lon; });
        e.marker = 'restricted';
      }
      kept.push(e);
    }
    return { kept, withheld, generalised };
  };

  /* General hazard guidance shown on dossiers whose status suggests a neglected structure. */
  F.needsHazardNotice = (e) => e.status && /derelict|disused|ruin|closed|redevelopment|demolished/.test(e.status.key);

  F.JURISDICTION = {
    'England': { text: 'There is no general right to enter buildings or private land. Access land and public rights of way do not include buildings.', links: [['Open access land: rights and responsibilities (GOV.UK)', 'https://www.gov.uk/open-access-land-management-rights-and-responsibilities'], ['Historic England: visiting heritage', 'https://historicengland.org.uk/']] },
    'Wales': { text: 'Open access land and rights of way do not include buildings. Welsh guardianship monuments are opened by Cadw on published terms.', links: [['Cadw: places to visit', 'https://cadw.gov.wales/visit'], ['Open access land in Wales (Natural Resources Wales)', 'https://naturalresourceswales.gov.uk/days-out/recreation-and-access-policy-advice-and-guidance/managing-access/open-access-land/?lang=en']] },
    'Scotland': { text: 'Scottish outdoor access rights (Land Reform (Scotland) Act 2003) do not apply to buildings, their curtilage, or land around houses.', links: [['Scottish Outdoor Access Code', 'https://www.outdooraccess-scotland.scot/'], ['Historic Environment Scotland: visit a place', 'https://www.historicenvironment.scot/visit-a-place/']] },
    'Northern Ireland': { text: 'Northern Ireland has no general right of access to the countryside or to buildings; access depends on rights of way and landowner permission.', links: [['Historic Environment Division (DfC)', 'https://www.communities-ni.gov.uk/topics/historic-environment']] }
  };
  F.HAZARDS = ['Unstable structures, floors and roofs', 'Asbestos and contamination', 'Unprotected drops and voids', 'Flooding and deep water', 'Live electrics and active machinery', 'Construction activity', 'Unsafe underground environments'];
  F.HAZARD_LINKS = [['HSE: asbestos', 'https://www.hse.gov.uk/asbestos/']];

  R.safety = F;
})(globalThis.RELIC = globalThis.RELIC || {});
