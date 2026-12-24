'use strict';
// 열딱지 (4/7) 소리. 파일 없이 그때그때 만든다. 소리를 못 내는 기기에서는 조용히 넘어간다.
TP.sound = (() => {
  const Engine = window.AudioContext || window.webkitAudioContext;
  let ctx = null, on = true, late = null;
  // 콤보가 이어질수록 한 음씩 올라간다 (도레미솔라)
  const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  // 기기는 손이 닿은 뒤에야 소리를 허락한다. 그 전에는 만들지도 않는다.
  const wake = () => {
    const touched = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (!Engine || !on || !touched) return;
    try {
      ctx = ctx || new Engine();
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      if (late) { const { act, at } = late; late = null; if (performance.now() - at < 200) play(act); }
    } catch (e) { ctx = null; }
  };
  // 막 깨어나는 중이면 0.2초까지만 기다렸다가 낸다. 늦은 소리는 버린다.
  const play = act => {
    if (!Engine || !on) return;
    if (!ctx) { late = { act, at: performance.now() }; return; } // 아이폰은 손을 뗀 바로 다음에 깨어난다
    if (ctx.state === 'running') return act();
    const asked = performance.now(), waking = ctx.resume();
    if (waking && waking.then) waking.then(() => { if (performance.now() - asked < 200) act(); }).catch(() => {});
  };
  const note = (from, to, start, length, loud, shape) => {
    try {
      const t = ctx.currentTime + start, osc = ctx.createOscillator(), vol = ctx.createGain();
      osc.type = shape || 'triangle';
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + length);
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(loud, t + 0.008);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(vol).connect(ctx.destination);
      osc.start(t); osc.stop(t + length + 0.02);
    } catch (e) { /* 소리가 안 나도 게임은 이어진다 */ }
  };
  const tone = step => 440 * Math.pow(2, step / 12);

  return {
    wake,
    set(value) { on = value; if (on) wake(); },
    ready: () => play(() => note(1180, 1240, 0, 0.05, 0.05, 'sine')),
    pop: combo => play(() => {
      const f = tone(STEPS[Math.min(combo - 1, STEPS.length - 1)]);
      note(f * 0.7, f * 1.5, 0, 0.09, 0.22); note(f * 2, f * 2, 0.05, 0.16, 0.1, 'sine');
    }),
    miss: () => play(() => note(180, 90, 0, 0.12, 0.14, 'sine')),
    tick: () => play(() => note(900, 860, 0, 0.04, 0.08, 'square')),
    end: () => play(() => { note(tone(7), tone(7), 0, 0.16, 0.14); note(tone(0), tone(0), 0.15, 0.3, 0.14); }),
    best: () => play(() => [0, 4, 7, 12].forEach((s, i) => note(tone(s), tone(s), i * 0.09, 0.22, 0.14))),
    clear: () => play(() => [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => note(tone(s), tone(s), i * 0.08, 0.3, 0.15))),
  };
})();
