/* RELIC "Ask RELIC" panel: grounded answers with numbered citations.
   Optional: rephrase through a local model (Ollama on this computer), clearly marked unverified.
   No cloud AI is used. */
(function (R) {
  'use strict';
  const AU = {};
  const D = () => R.dom, esc = (s) => R.util.esc(s), St = () => R.store;
  const OLLAMA = 'http://127.0.0.1:11434';

  AU.ctx = (focus) => {
    const S = R.app.state;
    const ents = (S.entities || []).slice();
    Object.values(St().data().library).forEach((i) => { if (!ents.some((e) => e.id === i.id)) ents.push(i.snapshot); });
    return { entities: ents, focus: focus || null, job: S.job || null, events: St().list('events') };
  };

  AU.render = (a) => {
    const cite = (ns) => (ns || []).map((n) => '<a href="#c' + n + '" class="cite" data-cite="' + n + '">[' + n + ']</a>').join('');
    let h = '';
    if (a.refused) h += '<div class="callout restrict"><strong>RELIC can’t help with that.</strong> ' + esc(a.unknowns[0]) + ' It can help you find legitimate ways to see places:</div>';
    else if (a.entityName) h += '<p class="small muted">Answering about <b>' + esc(a.entityName) + '</b> from the records RELIC retrieved.</p>';
    if (a.facts.length) h += '<div class="sec">From the sources</div><ul class="ans">' + a.facts.map((f) => '<li>' + esc(f.text) + ' ' + cite(f.cites) + '</li>').join('') + '</ul>';
    if (a.inferences.length) h += '<div class="sec">Inference (not a sourced fact)</div><ul class="ans inf">' + a.inferences.map((f) => '<li>' + esc(f.text) + '</li>').join('') + '</ul>';
    if (!a.refused && a.unknowns.length) h += '<div class="sec">Not known from these sources</div><ul class="ans unk">' + a.unknowns.map((u) => '<li>' + esc(u) + '</li>').join('') + '</ul>';
    if (a.suggestions.length) h += '<div class="sec">Further legitimate research</div><ul class="ans">' + a.suggestions.map((s) => '<li>' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>' : esc(s.label)) + '</li>').join('') + '</ul>';
    if (a.citations.length) h += '<div class="sec">Citations</div><ol class="cites">' + a.citations.map((c) => '<li id="c' + c.n + '">' + esc(c.sourceName) + (c.label ? ': ' + esc(c.label) : '') + (c.date ? ' <span class="muted">(' + esc(R.util.fmtDate(c.date)) + ')</span>' : '') + (c.url ? ' · <a href="' + esc(c.url) + '" target="_blank" rel="noopener">open</a>' : ' · <span class="muted">no link</span>') + '</li>').join('') + '</ol>';
    return h;
  };

  AU.open = (focus) => {
    const st = St().data().settings;
    const body = '<p class="small muted">Answers come only from the records RELIC has retrieved for your current results and library. Every fact is numbered to its source; inference is labelled; gaps are stated. No cloud AI is used.</p>' +
      '<form id="askForm" class="askrow"><input type="text" id="askQ" placeholder="Ask about ' + esc(focus ? focus.name : 'a place in your results') + '" aria-label="Your question" autocomplete="off"><button class="btn primary" type="submit">Ask</button></form>' +
      '<div class="examples">' + R.assistant.SUGGESTED.map((q) => '<button class="chip" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div><div id="askOut" aria-live="polite"></div>';
    const dlg = D().dialog('Ask RELIC', body, '<button class="btn" data-x="copy" disabled>' + D().ICON.copy + ' Copy answer</button>' + (st.localModel ? '<button class="btn" data-x="llm" disabled>Rephrase with local model</button>' : '') + '<button class="btn ghost" data-close-btn>Close</button>');
    const root = dlg.el; root.querySelector('.dialog').classList.add('wide');
    let last = null;
    const ask = (q) => {
      root.querySelector('#askQ').value = q;
      last = R.assistant.answer(q, AU.ctx(focus));
      root.querySelector('#askOut').innerHTML = AU.render(last);
      root.querySelector('[data-x="copy"]').disabled = false;
      const l = root.querySelector('[data-x="llm"]'); if (l) l.disabled = last.refused || !last.facts.length;
      root.querySelectorAll('[data-cite]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); const t = root.querySelector('#c' + a.dataset.cite); if (t) { t.scrollIntoView({ block: 'nearest' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1200); } }));
    };
    root.querySelector('#askForm').addEventListener('submit', (ev) => { ev.preventDefault(); const q = root.querySelector('#askQ').value.trim(); if (q) ask(q); });
    root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.q)));
    root.querySelector('[data-close-btn]').addEventListener('click', () => dlg.close());
    root.querySelector('[data-x="copy"]').addEventListener('click', () => last && D().copy(R.assistant.toText(last)));
    const llm = root.querySelector('[data-x="llm"]');
    if (llm) llm.addEventListener('click', async () => {
      llm.disabled = true; llm.textContent = 'Asking your local model…';
      try {
        const text = await AU.localModel(last);
        root.querySelector('#askOut').insertAdjacentHTML('afterbegin', '<div class="callout warn llm"><strong>Unverified wording from your local model (' + esc(st.localModelName || '') + ').</strong> It was given only the cited notes below and told not to add anything, but language models can still make mistakes. The sourced facts and citations below are authoritative.<div class="llmtext">' + esc(text).replace(/\n/g, '<br>') + '</div></div>');
      } catch (e) { D().toast('Local model unavailable: ' + e.message, 'warn', 7000); }
      llm.textContent = 'Rephrase with local model'; llm.disabled = false;
    });
    root.querySelector('#askQ').focus();
  };

  /* Ollama chat API on this computer only. Nothing is sent to the internet. */
  AU.localModel = async (answer) => {
    const st = St().data().settings;
    if (!st.localModel || !st.localModelName) throw new Error('turn it on and name a model in Settings');
    const body = JSON.stringify({ model: st.localModelName, stream: false, options: { temperature: 0.1 }, messages: R.assistant.localModelMessages(answer) });
    const j = await R.http.json(OLLAMA + '/api/chat', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, timeoutMs: 120000, retries: 0, cache: false });
    const text = j && j.message && j.message.content;
    if (!text) throw new Error('the model returned no text');
    return String(text).slice(0, 4000);
  };
  AU.testLocalModel = async () => {
    const j = await R.http.json(OLLAMA + '/api/tags', { timeoutMs: 5000, retries: 0, cache: false });
    return ((j && j.models) || []).map((m) => m.name);
  };

  R.assistantUI = AU;
})(globalThis.RELIC = globalThis.RELIC || {});
