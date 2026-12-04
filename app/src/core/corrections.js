/* RELIC local corrections (pure): your submissions about a place, kept apart from the
   official and open records, never treated as verified, with a revision history and links
   to report the issue to the organisation that maintains each source. */
(function (R) {
  'use strict';
  const K = {};
  K.TYPES = {
    history: { label: 'Correct historical information', source: true },
    source: { label: 'Add a reliable source', source: true },
    demolished: { label: 'Report a demolished building', source: true },
    repurposed: { label: 'Report a repurposed building', source: true },
    name: { label: 'Correct a historical name', source: true },
    tour: { label: 'Add an authorised public tour', source: true },
    outdated: { label: 'Report outdated information', source: false },
    map: { label: 'Flag inaccurate map data', source: false }
  };
  K.validate = (c) => {
    const t = K.TYPES[c.type];
    if (!t) return 'Choose what kind of correction this is.';
    if (!c.details || c.details.trim().length < 10) return 'Describe the correction in a sentence or two.';
    if (t.source && !/^https:\/\/\S+\.\S+/i.test(c.sourceUrl || '') && !(c.sourceRef || '').trim()) return 'This kind of correction needs evidence: a source link (https://) or a citation such as a book, archive reference or newspaper and date.';
    if (c.sourceUrl && !/^https:\/\//i.test(c.sourceUrl)) return 'Source links must start with https://';
    return null;
  };
  K.create = (entity, fields, now) => {
    const at = (now || new Date()).toISOString();
    return Object.assign({ id: R.util.uid('corr'), entityId: entity.id, entityName: entity.name, status: 'unverified', createdAt: at, history: [{ at, action: 'Created' }] }, fields);
  };
  K.revise = (c, fields, now) => {
    const at = (now || new Date()).toISOString();
    const changed = Object.keys(fields).filter((k) => fields[k] !== c[k]);
    return Object.assign({}, c, fields, { history: (c.history || []).concat([{ at, action: changed.length ? 'Edited: ' + changed.join(', ') : 'Saved without changes' }]) });
  };
  K.withdraw = (c, now) => Object.assign({}, c, { status: 'withdrawn', history: (c.history || []).concat([{ at: (now || new Date()).toISOString(), action: 'Withdrawn' }]) });

  /* Where to report a problem to the maintainers of each source behind this place. */
  K.reportLinks = (e) => {
    const out = [];
    const srcs = new Set((e.records || []).map((r) => r.source));
    if (srcs.has('osm') && e.precision !== 'generalised') out.push(['OpenStreetMap: add a map note at this location', 'https://www.openstreetmap.org/note/new#map=19/' + e.lat.toFixed(5) + '/' + e.lon.toFixed(5)]);
    if (e.ids && e.ids.wikidata) out.push(['Wikidata: edit or discuss item ' + e.ids.wikidata, 'https://www.wikidata.org/wiki/' + encodeURIComponent(e.ids.wikidata)]);
    if (e.ids && e.ids.nhle) {
      out.push(['Historic England: request a minor amendment to List entry ' + e.ids.nhle, 'https://www.historicengland.org.uk/listing/the-list/minor-amendments/']);
      out.push(['Historic England: add photos or knowledge (Missing Pieces Project)', 'https://historicengland.org.uk/listing/enrich-the-list']);
    }
    if (srcs.has('har')) out.push(['Historic England: Heritage at Risk', 'https://historicengland.org.uk/listing/heritage-at-risk/']);
    if (e.ids && e.ids.hes) out.push(['Historic Environment Scotland: trove.scot (record ' + e.ids.hes + ')', 'https://trove.scot/']);
    if (srcs.has('cadw') || (e.ids && e.ids.cadw)) out.push(['Cadw: contact', 'https://cadw.gov.wales/contact-us']);
    if (srcs.has('hed') || (e.ids && e.ids.ni)) out.push(['Department for Communities (NI) Historic Environment Division', 'https://www.communities-ni.gov.uk/']);
    return out;
  };
  R.corrections = K;
})(globalThis.RELIC = globalThis.RELIC || {});
