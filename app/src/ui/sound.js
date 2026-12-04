/* RELIC optional interface sounds: short tones synthesised with Web Audio (no audio files).
   Off by default; volume and on/off in Settings → Sound. */
(function (R) {
  'use strict';
  const SND = {};
  let ctx = null;
  const TONES = {
    done: [[523.25, 0, 0.12], [783.99, 0.1, 0.18]],
    save: [[659.25, 0, 0.1]],
    alert: [[587.33, 0, 0.1], [739.99, 0.12, 0.1], [880, 0.24, 0.16]],
    error: [[220, 0, 0.18], [196, 0.16, 0.22]]
  };
  SND.play = (kind, force) => {
    const st = R.store ? R.store.data().settings : {};
    if (!force && !st.sound) return false;
    const notes = TONES[kind]; if (!notes) return false;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const vol = Math.max(0, Math.min(1, (st.soundVolume == null ? 40 : st.soundVolume) / 100)) * 0.25;
      const t0 = ctx.currentTime + 0.01;
      notes.forEach(([f, at, dur]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g).connect(ctx.destination); o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
      });
      return true;
    } catch (e) { return false; }
  };
  R.ui = R.ui || {};
  R.ui.sound = SND.play;
  R.sound = SND;
})(globalThis.RELIC = globalThis.RELIC || {});
