/* RELIC location taxonomy: categories, icons, source-tag mapping and the
   natural-language query parser. A location may belong to several categories. */
(function (R) {
  'use strict';
  const T = {};

  /* kw: word stems matched against names, class labels and queries. */
  T.CATEGORIES = [
    { id: 'industrial', label: 'Industrial', icon: 'M3 20V11l4.5 2.5V11l4.5 2.5V11l4.5 2.5V5h3v15H3z',
      kw: ['mill', 'mills', 'factory', 'factories', 'works', 'warehouse', 'foundry', 'brewery', 'breweries', 'maltings', 'malthouse', 'distillery', 'kiln', 'brickworks', 'pottery', 'potteries', 'forge', 'ironworks', 'steelworks', 'engine house', 'chimney', 'colliery', 'gasworks', 'gasholder', 'tannery', 'ropewalk', 'dye works', 'textile', 'cotton', 'spinning', 'weaving', 'shipyard', 'shipbuilding', 'quarry', 'industrial', 'manufactory', 'furnace', 'smelt', 'mine', 'mines', 'mining'] },
    { id: 'medical', label: 'Medical heritage', icon: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
      kw: ['hospital', 'hospitals', 'asylum', 'asylums', 'infirmary', 'sanatorium', 'sanatoria', 'sanitorium', 'dispensary', 'convalescent', 'medical', 'lunatic', 'isolation hospital', 'fever hospital'] },
    { id: 'education', label: 'Education', icon: 'M12 4L2 9l10 5 8-4v6h2V9zM6 12.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-3.5l-6 3z',
      kw: ['school', 'schools', 'college', 'colleges', 'academy', 'university', 'schoolhouse', 'seminary', 'grammar school', 'board school', 'education'] },
    { id: 'entertainment', label: 'Entertainment', icon: 'M4 5h16v14H4zM6 7v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zm10-8v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM10 8.5v7l5-3.5z',
      kw: ['cinema', 'cinemas', 'picture house', 'picturedrome', 'theatre', 'theatres', 'theater', 'music hall', 'ballroom', 'dance hall', 'nightclub', 'nightclubs', 'amusement arcade', 'bingo', 'odeon', 'gaumont', 'playhouse', 'hippodrome', 'coliseum', 'opera house', 'concert hall', 'entertainment', 'music venue', 'electric palace', 'kinema', 'regal cinema'] },
    { id: 'leisure', label: 'Leisure', icon: 'M2 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5V16c-2 0-2 1.5-4 1.5s-2-1.5-4-1.5-2 1.5-4 1.5-2-1.5-4-1.5-2 1.5-4 1.5zM8 4h2v9H8zm6 0h2v9h-2zM8 7h8v2H8z',
      kw: ['swimming pool', 'swimming baths', 'baths', 'lido', 'lidos', 'leisure centre', 'sports centre', 'stadium', 'stadiums', 'grandstand', 'racecourse', 'pavilion', 'bandstand', 'holiday camp', 'amusement park', 'pleasure ground', 'pleasure gardens', 'pier', 'skating rink', 'ice rink', 'roller rink', 'leisure', 'football ground', 'greyhound'] },
    { id: 'commercial', label: 'Commercial', icon: 'M3 4h18l1 5c0 1.5-1.2 2.5-2.5 2.5S17 10.5 17 9c0 1.5-1.2 2.5-2.5 2.5S12 10.5 12 9c0 1.5-1.2 2.5-2.5 2.5S7 10.5 7 9c0 1.5-1.2 2.5-2.5 2.5S2 10.5 2 9zM4 13h16v7H4zm3 2v5h4v-5z',
      kw: ['department store', 'shopping centre', 'shopping arcade', 'hotel', 'hotels', 'bank', 'offices', 'office block', 'market hall', 'corn exchange', 'exchange', 'emporium', 'co-operative', 'public house', 'inn', 'tavern', 'pub', 'pubs', 'restaurant', 'commercial', 'store', 'stores', 'shop', 'shops', 'arcade'] },
    { id: 'transport', label: 'Transport heritage', icon: 'M7 3h10a3 3 0 013 3v9a2 2 0 01-2 2l2 3h-2.5l-2-3h-7l-2 3H4l2-3a2 2 0 01-2-2V6a3 3 0 013-3zM6 7v4h12V7zm1.5 6a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm9 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
      kw: ['railway', 'railways', 'station', 'stations', 'halt', 'signal box', 'goods shed', 'engine shed', 'viaduct', 'viaducts', 'bridge', 'bridges', 'tramway', 'tram', 'trams', 'tram depot', 'bus depot', 'bus station', 'canal', 'canals', 'lock', 'wharf', 'dock', 'docks', 'harbour', 'lighthouse', 'toll house', 'tollhouse', 'turnpike', 'transport', 'trackbed', 'branch line', 'aqueduct', 'level crossing', 'locomotive'] },
    { id: 'religious', label: 'Religious', icon: 'M11 2h2v2h2v2h-2v2l5 4v9h-5v-5h-2v5H6v-9l5-4V6H9V4h2z',
      kw: ['church', 'churches', 'chapel', 'chapels', 'cathedral', 'abbey', 'abbeys', 'priory', 'priories', 'monastery', 'monasteries', 'friary', 'nunnery', 'convent', 'meeting house', 'synagogue', 'mosque', 'temple', 'kirk', 'minster', 'tabernacle', 'mission hall', 'gurdwara', 'eglwys', 'capel', 'religious', 'chantry', 'oratory'] },
    { id: 'military', label: 'Military heritage', icon: 'M3 8V4h3v2h2V4h3v2h2V4h3v2h2V4h3v4l-2 2v10H5V10zm7 12h4v-5h-4z',
      kw: ['fort', 'forts', 'fortress', 'battery', 'pillbox', 'pillboxes', 'barracks', 'drill hall', 'armoury', 'bunker', 'bunkers', 'anti-tank', 'anti tank', 'gun emplacement', 'airfield', 'aerodrome', 'hangar', 'observation post', 'martello', 'defence', 'defences', 'coastal defence', 'ordnance', 'powder magazine', 'military', 'wartime', 'ww2', 'wwii', 'world war', 'raf', 'royal observer corps', 'searchlight', 'anti-aircraft'] },
    { id: 'residential', label: 'Historic houses & castles', icon: 'M12 3l10 5H2zM4 10h16v2H4zm1 3h2v6H5zm4 0h2v6H9zm4 0h2v6h-2zm4 0h2v6h-2zM3 20h18v2H3z',
      kw: ['castle', 'castles', 'manor', 'manor house', 'country house', 'mansion', 'mansions', 'palace', 'tower house', 'stately home', 'castell', 'plas', 'estate', 'hall'] },
    { id: 'civic', label: 'Civic & infrastructure', icon: 'M13 2L4 14h6l-1 8 9-12h-6z',
      kw: ['town hall', 'guildhall', 'police station', 'fire station', 'court house', 'courthouse', 'gaol', 'jail', 'prison', 'library', 'water tower', 'waterworks', 'pumping station', 'reservoir', 'power station', 'power stations', 'telephone exchange', 'post office', 'workhouse', 'almshouse', 'almshouses', 'municipal', 'public baths', 'institute', 'infrastructure', 'sewage'] },
    { id: 'underground', label: 'Underground heritage', icon: 'M2 20c0-6 4.5-11 10-11s10 5 10 11h-5c0-3-2.2-6-5-6s-5 3-5 6z',
      kw: ['cave', 'caves', 'cavern', 'caverns', 'tunnel', 'tunnels', 'ice house', 'icehouse', 'grotto', 'catacomb', 'underground', 'mine tour', 'show cave'] },
    { id: 'lost', label: 'Lost history', icon: 'M4 20V9h3v2h2V9h3v6h2v-3h3v8z',
      kw: ['deserted medieval village', 'deserted village', 'lost village', 'lost villages', 'shrunken village', 'site of', 'demolished', 'lost', 'archaeological', 'earthwork', 'earthworks', 'settlement', 'hillfort', 'forgotten', 'vanished'] },
    { id: 'land', label: 'Brownfield & derelict land', icon: 'M3 3h18v18H3zm2 2v6h6V5zm8 0v6h6V5zm-8 8v6h6v-6zm8 0v6h6v-6z',
      kw: ['brownfield', 'derelict land', 'vacant land', 'vacant and derelict', 'development site'] },
    { id: 'heritage', label: 'Other heritage records', icon: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z',
      kw: ['heritage', 'monument', 'monuments', 'listed building', 'listed buildings', 'historic building', 'historic buildings', 'architecture', 'landmark', 'landmarks'] }
  ];
  T.byId = {}; T.CATEGORIES.forEach((c) => { T.byId[c.id] = c; });
  T.DEFAULT_SELECTED = T.CATEGORIES.filter((c) => c.id !== 'heritage').map((c) => c.id);

  /* Words that are too generic to classify on their own when found in a name. */
  const NAME_ONLY_WEAK = new Set(['hall', 'estate', 'store', 'stores', 'shop', 'shops', 'lock', 'works', 'exchange', 'institute', 'lost', 'settlement', 'mine', 'mines', 'arcade', 'temple', 'station', 'stations', 'pier', 'bridge', 'bridges', 'inn', 'battery', 'tram', 'trams']);

  const rx = {};
  const wordRx = (k) => rx[k] || (rx[k] = new RegExp('(^|[^a-z])' + k.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '($|[^a-z])', 'i'));

  /* Classify free text (a name or a class label). strict=true ignores weak words. */
  T.fromText = (text, strict) => {
    const s = String(text || '').toLowerCase();
    if (!s) return [];
    const out = [];
    for (const c of T.CATEGORIES) {
      for (const k of c.kw) {
        if (strict && NAME_ONLY_WEAK.has(k)) continue;
        if (wordRx(k).test(s)) { out.push(c.id); break; }
      }
    }
    // "railway station" should not also make a generic "station" civic/police etc.
    if (/power station|police station|fire station|pumping station/.test(s)) return out.filter((x) => x !== 'transport' || /railway/.test(s));
    return out;
  };

  /* --- OpenStreetMap tags (after lifecycle prefixes are removed) --- */
  const OSM = {
    amenity: { cinema: 'entertainment', theatre: 'entertainment', nightclub: 'entertainment', arts_centre: 'entertainment', casino: 'entertainment', music_venue: 'entertainment', hospital: 'medical', clinic: 'medical', school: 'education', college: 'education', university: 'education', place_of_worship: 'religious', monastery: 'religious', pub: 'commercial', bar: 'commercial', restaurant: 'commercial', bank: 'commercial', marketplace: 'commercial', townhall: 'civic', police: 'civic', fire_station: 'civic', courthouse: 'civic', prison: 'civic', library: 'civic', post_office: 'civic', community_centre: 'civic', public_bath: 'leisure', swimming_pool: 'leisure', bus_station: 'transport', ferry_terminal: 'transport' },
    building: { church: 'religious', chapel: 'religious', cathedral: 'religious', mosque: 'religious', synagogue: 'religious', temple: 'religious', religious: 'religious', monastery: 'religious', factory: 'industrial', industrial: 'industrial', warehouse: 'industrial', manufacture: 'industrial', brewery: 'industrial', hospital: 'medical', school: 'education', college: 'education', university: 'education', train_station: 'transport', transportation: 'transport', hotel: 'commercial', retail: 'commercial', commercial: 'commercial', office: 'commercial', supermarket: 'commercial', castle: 'residential', palace: 'residential', stadium: 'leisure', grandstand: 'leisure', sports_hall: 'leisure', pavilion: 'leisure', bunker: 'military', military: 'military', barracks: 'military', civic: 'civic', public: 'civic', government: 'civic', fire_station: 'civic', water_tower: 'civic', cinema: 'entertainment', theatre: 'entertainment' },
    railway: { station: 'transport', halt: 'transport', platform: 'transport', signal_box: 'transport', rail: 'transport', light_rail: 'transport', tram: 'transport', narrow_gauge: 'transport', disused: 'transport', abandoned: 'transport', dismantled: 'transport', razed: 'transport', preserved: 'transport', tram_stop: 'transport', turntable: 'transport', roundhouse: 'transport' },
    man_made: { works: 'industrial', chimney: 'industrial', kiln: 'industrial', gasometer: 'industrial', windmill: 'industrial', watermill: 'industrial', water_tower: 'civic', reservoir_covered: 'civic', pumping_station: 'civic', water_works: 'civic', lighthouse: 'transport', bridge: 'transport', pier: 'leisure', mineshaft: 'underground', adit: 'underground', tunnel: 'underground' },
    historic: { castle: 'residential', manor: 'residential', palace: 'residential', house: 'residential', fort: 'military', church: 'religious', chapel: 'religious', abbey: 'religious', monastery: 'religious', priory: 'religious', wayside_chapel: 'religious', mill: 'industrial', watermill: 'industrial', windmill: 'industrial', industrial: 'industrial', kiln: 'industrial', lime_kiln: 'industrial', factory: 'industrial', furnace: 'industrial', blast_furnace: 'industrial', mine: 'industrial', mine_shaft: 'underground', adit: 'underground', railway: 'transport', railway_station: 'transport', railway_car: 'transport', bridge: 'transport', aqueduct: 'transport', canal: 'transport', lock: 'transport', tollhouse: 'transport', milestone: 'transport', bunker: 'military', pillbox: 'military', battlefield: 'military', military: 'military', tank_trap: 'military', gun_emplacement: 'military', archaeological_site: 'lost', deserted_village: 'lost', settlement: 'lost', hillfort: 'lost', building: 'heritage', monument: 'heritage', tower: 'heritage', city_gate: 'heritage', school: 'education', hospital: 'medical', theatre: 'entertainment', cinema: 'entertainment', icehouse: 'underground', ice_house: 'underground', cave: 'underground' },
    landuse: { industrial: 'industrial', brownfield: 'land', railway: 'transport', quarry: 'industrial' },
    leisure: { stadium: 'leisure', sports_centre: 'leisure', swimming_pool: 'leisure', water_park: 'leisure', ice_rink: 'leisure', amusement_arcade: 'entertainment', bandstand: 'leisure', track: 'leisure', dance: 'entertainment' },
    tourism: { theme_park: 'leisure', museum: 'heritage', attraction: 'heritage' },
    shop: { department_store: 'commercial', mall: 'commercial' },
    power: { plant: 'civic' },
    craft: { brewery: 'industrial', distillery: 'industrial', pottery: 'industrial' },
    aeroway: { aerodrome: 'military', hangar: 'military' },
    military: { bunker: 'military', barracks: 'military', airfield: 'military', trench: 'military' },
    office: {}
  };
  const MUSEUM = { railway: 'transport', transport: 'transport', industrial: 'industrial', industry: 'industrial', military: 'military', war: 'military', medical: 'medical', mining: 'industrial', technology: 'industrial', local: 'heritage', history: 'heritage' };

  T.DWELLING = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'residential', 'apartments', 'farm', 'cottage', 'houseboat', 'static_caravan', 'dormitory', 'flats']);

  T.fromOsm = (base) => {
    const out = new Set();
    for (const k of Object.keys(OSM)) {
      const v = base[k];
      if (!v) continue;
      if (OSM[k][v]) out.add(OSM[k][v]);
      else if (k === 'shop' || k === 'office') out.add('commercial');
      else if (k === 'amenity' && /^(cafe|fast_food)$/.test(v)) out.add('commercial');
    }
    if (base.tourism === 'museum' && base.museum && MUSEUM[base.museum]) { out.delete('heritage'); out.add(MUSEUM[base.museum]); }
    if (base.ruins === 'yes' || base.building === 'ruins') { if (!out.size) out.add('heritage'); }
    if (base.cave === 'yes' || base.natural === 'cave_entrance') out.add('underground');
    return Array.from(out);
  };

  /* --- Natural-language queries --- */
  const STATUS_HINTS = [
    { rx: /\b(disused|abandoned|derelict|forgotten|empty|vacant|ruined|ruins|closed|closures?|former|old|lost|demolished|defunct)\b/, statuses: ['reported-closed', 'temporarily-closed', 'reported-disused', 'reported-derelict', 'ruin', 'awaiting-redevelopment', 'demolished', 'historical-record', 'repurposed'] },
    { rx: /\b(restor\w*|renovat\w*|refurbish\w*|conserv\w*)\b/, statuses: ['under-renovation', 'redevelopment', 'preserved'] },
    { rx: /\b(redevelop\w*|regenerat\w*|conversion|converted)\b/, statuses: ['awaiting-redevelopment', 'redevelopment', 'repurposed'] }
  ];
  T.parseQuery = (input) => {
    const raw = String(input || '').trim();
    const q = raw.toLowerCase();
    const res = { raw, place: raw, categories: [], statuses: [], publicOnly: false, wantsNews: false, documented: false, recognised: [] };
    let placeMatch = null;
    const m = raw.match(/^(.*?)\b(?:in|near|around|across|within|throughout)\s+(?:the\s+)?(.+)$/i);
    if (m && m[1].trim()) placeMatch = { subject: m[1].toLowerCase(), place: m[2].trim() };
    const subject = placeMatch ? placeMatch.subject : q;
    const cats = new Set();
    for (const c of T.CATEGORIES) for (const k of c.kw) if (wordRx(k).test(subject)) { cats.add(c.id); res.recognised.push(k); break; }
    if (/\barchitecture\b|\bbuildings?\b|\bheritage\b/.test(subject) && !cats.size) { /* generic: keep all defaults */ }
    for (const h of STATUS_HINTS) if (h.rx.test(subject)) { h.statuses.forEach((s) => res.statuses.push(s)); res.recognised.push(subject.match(h.rx)[0]); }
    if (/\b(open to (the )?(public|visitors)|visit\w*|tours?|attractions?|museums?)\b/.test(subject)) { res.publicOnly = true; res.recognised.push('public visiting'); }
    if (/\b(recent\w*|news|reported|announce\w*)\b/.test(subject)) { res.wantsNews = true; res.recognised.push('recent reports'); }
    if (/\bdocumented\b|\bhistory\b/.test(subject)) { res.documented = true; }
    res.categories = Array.from(cats);
    res.statuses = R.util ? R.util.uniq(res.statuses) : res.statuses;
    if (placeMatch) res.place = placeMatch.place.replace(/[?.!]+$/, '');
    else if (cats.size || res.statuses.length || res.publicOnly) res.place = '';
    res.isNatural = !!(placeMatch && (cats.size || res.statuses.length || res.publicOnly || res.wantsNews || /\b(architecture|buildings?|heritage|history|sites?|places?)\b/.test(subject)));
    return res;
  };

  /* Keywords per category for server-side name filtering (official registers). */
  T.registerKeywords = (cats) => {
    const words = [];
    for (const id of cats) {
      const c = T.byId[id]; if (!c || id === 'heritage' || id === 'land') continue;
      c.kw.forEach((k) => { if (!NAME_ONLY_WEAK.has(k) && k.length > 3 && !/s$/.test(k) || k === 'baths' || k === 'works') words.push(k); });
    }
    return R.util ? R.util.uniq(words) : words;
  };

  R.taxonomy = T;
})(globalThis.RELIC = globalThis.RELIC || {});
