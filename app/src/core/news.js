/* RELIC closure and event analysis.
   Classifies headlines and short descriptions into event types with tense,
   so "closed for the evening" never becomes an abandoned building, "to close"
   is a future announcement, and administration is a business event only. */
(function (R) {
  'use strict';
  const N = {};

  N.TYPES = {
    transient: { label: 'Short-term closure', note: 'A same-day or weather/incident closure. Not a change of status.' },
    temporary: { label: 'Temporary closure', note: 'Closed for a period, expected to reopen.' },
    closure: { label: 'Closure', note: 'A business, use or facility closing.' },
    administration: { label: 'Administration / insolvency', note: 'A company event. It does not show that premises are empty.' },
    relocation: { label: 'Relocation', note: 'The business or service moved. The building may be re-let or reused.' },
    reopening: { label: 'Reopening', note: '' },
    demolition: { label: 'Demolition', note: '' },
    conversion: { label: 'Conversion / change of use', note: '' },
    renovation: { label: 'Restoration / renovation', note: '' },
    'planning-submitted': { label: 'Planning application', note: 'An application is not a decision.' },
    'planning-approved': { label: 'Planning approved', note: 'Approval is not evidence that work has started.' },
    'planning-refused': { label: 'Planning refused', note: '' },
    fire: { label: 'Fire or incident', note: '' },
    sale: { label: 'Sale / new ownership', note: '' },
    campaign: { label: 'Preservation campaign', note: '' },
    listing: { label: 'Heritage designation', note: '' },
    tour: { label: 'Public tour or open day', note: 'Access only within the stated event.' },
    discovery: { label: 'Heritage discovery', note: '' },
    anniversary: { label: 'Anniversary', note: '' },
    derelict: { label: 'Reported empty or derelict', note: 'A description in reporting, not a survey.' }
  };

  const RULES = [
    ['transient', /\bclos(?:ed|es|ing|ure)\b[^.]{0,45}?\b(?:tonight|today|this (?:evening|weekend|morning|afternoon)|for the (?:evening|day|night|weekend|afternoon)|due to (?:the )?(?:weather|snow|storms?|flood\w*|ice|heat\w*|power cut|staff shortages?|illness|police incident|an? incident|burst pipe)|over (?:christmas|easter|the bank holiday)|for (?:christmas|easter|the bank holiday))\b/i],
    ['temporary', /\b(?:temporar(?:il)?y (?:clos\w*|shut\w*)|clos\w* temporarily|shut temporarily|until further notice|clos\w* for (?:refurbishment|repairs|renovation|works|maintenance|essential works)|reopen(?:s|ing)? (?:next|in|after|later|on))\b/i],
    ['administration', /\b(?:administration|administrators|liquidation|liquidators|insolven\w*|bankrupt\w*|receivership|winding[- ]up|ceased trading|collapsed? into)\b/i],
    ['relocation', /\b(?:relocat\w*|moves? to (?:a )?new|moving to (?:a )?new|new (?:home|premises|site) for|moved (?:premises|to))\b/i],
    ['reopening', /\b(?:re-?open\w*|back open|opens? (?:its doors )?again|welcom\w* (?:visitors|customers|the public) back|returns? to (?:its )?former glory)\b/i],
    ['demolition', /\b(?:demoli\w*|bulldoz\w*|razed|raze|pulled down|knocked down|torn down|flattened|wrecking ball)\b/i],
    ['conversion', /\b(?:convert\w*|conversion|turned into|transformed into|change of use|repurpos\w*|into (?:flats|apartments|homes|housing|offices|a hotel|student accommodation))\b/i],
    ['renovation', /\b(?:restor\w*|renovat\w*|refurbish\w*|revamp\w*|facelift|repair works?|conservation works?)\b/i],
    ['planning-refused', /\b(?:planning|plans?|application|scheme|proposals?)\b[^.]{0,50}?\b(?:refused|rejected|thrown out|turned down|blocked|dismissed)\b/i],
    ['planning-approved', /\b(?:planning permission|plans?|application|scheme|proposals?)\b[^.]{0,50}?\b(?:approved|granted|given the go-ahead|green[- ]lit|backed)\b|\bgo-ahead\b/i],
    ['planning-submitted', /\b(?:planning application|plans? (?:submitted|lodged|unveiled|revealed|drawn up|put forward)|applied for planning|seeks? permission)\b/i],
    ['fire', /\b(?:fire|blaze|arson|gutted|inferno|partial collapse|collapsed)\b/i],
    ['sale', /\b(?:sold|for sale|up for sale|new owners?|acquired by|auction\w*|buyer found|bought by)\b/i],
    ['campaign', /\b(?:campaign\w*|petition|save (?:the|our)|fight to save|bid to save)\b/i],
    ['listing', /\b(?:listed status|grade (?:i|ii\*?|2\*?|a|b|c)[- ]listed|granted listing|scheduled monument|heritage at risk|buildings at risk)\b/i],
    ['tour', /\b(?:open days?|heritage open days|doors open|guided tours?|tours? of|guided walk)\b/i],
    ['discovery', /\b(?:discover\w*|unearth\w*|uncover\w*|found during|archaeolog\w*)\b/i],
    ['anniversary', /\b(?:anniversary|centenary|bicentenary|years since)\b/i],
    ['derelict', /\b(?:derelict|eyesore|lying empty|stood empty|standing empty|empty for \w+|boarded[- ]up|left to rot)\b/i],
    ['closure', /\b(?:to|will|set to|could|may|plans? to|would|is to|are to|threatened to|due to)\s+(?:be\s+)?(?:close|shut)\b/i, 'future'],
    ['closure', /\b(?:clos(?:ed|es|ing|ure)|shut(?:s|ting)? (?:down|for good|its doors)|final (?:curtain|day|performance|service|showing)|calls? time|last orders|doors for the (?:last|final) time)\b/i]
  ];

  const FUTURE = /\b(?:to be|will|would|set to|plans? to|planning to|could|may|might|bid to|hopes? to|is to|are to|proposed|proposals? (?:to|for)|propos\w+|facing|faces|threat(?:ened)?(?: of| with)?|earmarked for|scheme to|due to be|announc\w*|consult\w*|considering|under threat)\s+(?:\w+\s+){0,2}$/i;
  const ONGOING = /\b(?:is being|are being|being|under way|underway|begins?|began|starts?|started|continues?|work (?:on|to)|works? to|in progress)\s+(?:\w+\s+){0,2}$/i;
  const PAST_AUX = /\b(?:has|have|had|was|were|been|after|following|since|finally)\s+(?:\w+\s+){0,2}$/i;

  const tenseAt = (text, idx, word) => {
    const before = text.slice(Math.max(0, idx - 40), idx);
    const after = text.slice(idx + word.length, idx + word.length + 30);
    if (FUTURE.test(before) || /^\s*(?:plans?|proposals?|bid|threat)\b/i.test(after)) return 'future';
    if (/^to\s/i.test(before.slice(-3)) || /\bto\s+$/i.test(before)) return 'future';
    if (ONGOING.test(before) || /^\s*(?:under way|underway|begins|work begins|starts|in progress)/i.test(after) || /ing$/i.test(word) && /\b(?:is|are)\s+$/i.test(before)) return 'ongoing';
    if (PAST_AUX.test(before)) return 'past';
    if (/(?:ed|es|ses|s)$/i.test(word) && !/(?:ure|ion|ment|ings?)$/i.test(word)) return 'past';
    if (/(?:ure|ion|ment)$/i.test(word)) {
      if (/^\s*(?:announced|confirmed|planned|proposed|threat|fears)/i.test(after)) return 'future';
      return 'ambiguous';
    }
    return 'ambiguous';
  };

  const STATUS_OF = {
    closure: { past: 'reported-closed' },
    temporary: { past: 'temporarily-closed', ongoing: 'temporarily-closed', ambiguous: 'temporarily-closed' },
    reopening: { past: 'reopened' },
    demolition: { past: 'demolished', ongoing: 'redevelopment' },
    conversion: { past: 'repurposed', ongoing: 'redevelopment' },
    renovation: { ongoing: 'under-renovation' },
    derelict: { past: 'reported-derelict', ongoing: 'reported-derelict', ambiguous: 'reported-derelict' }
  };
  // Which status wins when one text implies several (most decisive first).
  const STATUS_PRIORITY = ['demolished', 'repurposed', 'reopened', 'redevelopment', 'under-renovation', 'reported-closed', 'temporarily-closed', 'reported-derelict'];
  const BUSINESS_WORDS = /\b(?:firm|company|retailer|chain|branch|business|brand|restaurant|pub|bar|caf[eé]|shop|store|supermarket|takeaway|bank|club|operator|owner)\b/i;

  N.classify = (text, publishedDate) => {
    const s = String(text || '');
    const hits = [];
    let transient = false;
    for (const [type, rx, forced] of RULES) {
      if (hits.some((h) => h.type === type)) continue;
      const m = s.match(rx);
      if (!m) continue;
      if (forced) { if (!transient) hits.push({ type, tense: forced, word: m[0] }); continue; }
      if (type === 'transient') { transient = true; hits.push({ type, tense: 'past', word: m[0] }); continue; }
      if (type === 'closure' && (transient || hits.some((h) => h.type === 'temporary'))) continue;
      const word = (m[0].match(/[a-z\-]+/i) || [m[0]])[0];
      const idx = s.toLowerCase().indexOf(word.toLowerCase(), m.index);
      hits.push({ type, tense: tenseAt(s, idx < 0 ? m.index : idx, word), word: m[0] });
    }
    let status = null, statusFrom = null;
    for (const h of hits) {
      const st = STATUS_OF[h.type] && STATUS_OF[h.type][h.tense];
      if (!st) continue;
      if (!status || STATUS_PRIORITY.indexOf(st) < STATUS_PRIORITY.indexOf(status)) { status = st; statusFrom = h; }
    }
    const primary = statusFrom || hits.find((h) => h.type !== 'derelict') || hits[0] || null;
    const subject = primary && /closure|temporary|administration|relocation/.test(primary.type) && BUSINESS_WORDS.test(s) ? 'business' : 'structure';
    return {
      types: hits,
      primary: primary ? primary.type : null,
      label: primary ? N.TYPES[primary.type].label + (primary.tense === 'future' ? ' (planned or announced)' : primary.tense === 'ongoing' ? ' (in progress)' : '') : 'Unclassified',
      tense: primary ? primary.tense : null,
      status: transient ? null : status,
      subject,
      date: R.util ? R.util.partialDate(publishedDate) : publishedDate,
      note: primary ? N.TYPES[primary.type].note : ''
    };
  };

  /* Syndicated copies of one story are a single source of evidence. */
  N.storyKey = (title) => String(title || '').toLowerCase()
    .replace(/\s[-|–—]\s[^-|–—]{2,40}$/, '')
    .replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !/^(the|and|for|with|from|after|into|over)$/.test(w)).slice(0, 10).sort().join(' ');

  N.sameStory = (a, b) => {
    const A = new Set(N.storyKey(a).split(' ')), B = new Set(N.storyKey(b).split(' '));
    if (!A.size || !B.size) return false;
    let i = 0; A.forEach((w) => { if (B.has(w)) i++; });
    return i / Math.min(A.size, B.size) >= 0.8;
  };

  /* Group articles into independent stories. */
  N.groupStories = (articles) => {
    const groups = [];
    for (const a of articles) {
      const g = groups.find((x) => N.sameStory(x[0].title, a.title));
      if (g) g.push(a); else groups.push([a]);
    }
    return groups;
  };

  R.news = N;
})(globalThis.RELIC = globalThis.RELIC || {});
