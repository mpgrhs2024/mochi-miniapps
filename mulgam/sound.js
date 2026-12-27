'use strict';
// 물감 한 방울 (9/13) 소리. 파일 없이 그때그때 만든다. 소리를 못 내는 기기에서는 조용히 넘어간다.
MG.sound = (() => {
  const Engine = window.AudioContext || window.webkitAudioContext;
  let ctx = null, on = true, late = null;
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
    if (!ctx) { late = { act, at: performance.now() }; return; }
    if (ctx.state === 'running') return act();
    const asked = performance.now(), waking = ctx.resume();
    if (waking && waking.then) waking.then(() => { if (performance.now() - asked < 200) act(); }).catch(() => {});
  };
  const note = (from, to, start, length, loud, shape = 'sine') => {
    try {
      const t = ctx.currentTime + start, osc = ctx.createOscillator(), vol = ctx.createGain();
      osc.type = shape; osc.frequency.setValueAtTime(from, t); osc.frequency.exponentialRampToValueAtTime(to, t + length);
      vol.gain.setValueAtTime(0.0001, t); vol.gain.exponentialRampToValueAtTime(loud, t + 0.006); vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(vol).connect(ctx.destination); osc.start(t); osc.stop(t + length + 0.02);
    } catch (e) { /* 소리가 안 나도 게임은 이어진다 */ }
  };
  const tone = step => 523.25 * Math.pow(2, step / 12), SCALE = [0, 2, 4, 7, 9, 12, 14];
  return {
    wake, set(value) { on = value; if (on) wake(); },
    drop: paint => play(() => { const f = [520, 640, 430, 760, 330][paint]; note(f * 0.8, f * 1.9, 0, 0.09, 0.2); note(f * 2.4, f * 2.8, 0.05, 0.05, 0.06); }),   // 물감마다 높이가 다른 "똑"
    lift: () => play(() => note(420, 260, 0, 0.09, 0.1)),
    look: () => play(() => note(tone(0), tone(0), 0, 0.12, 0.08, 'triangle')),
    wash: () => play(() => { for (let i = 0; i < 6; i++) note(900 - i * 90, 500 - i * 40, i * 0.06, 0.12, 0.035); }),
    score: hits => play(() => { if (!hits) note(tone(-5), tone(-9), 0, 0.3, 0.1, 'triangle'); for (let i = 0; i < hits; i++) { note(tone(SCALE[i]), tone(SCALE[i]), i * 0.11, 0.28, 0.13, 'triangle'); note(tone(SCALE[i]) * 4, tone(SCALE[i]) * 4, i * 0.11, 0.08, 0.02); } }),   // 맞힌 방울 수만큼 오르는 실로폰
    exact: n => play(() => { [0, 4, 7, 12].forEach((s, i) => note(tone(s), tone(s), n * 0.11 + i * 0.06, 0.4, 0.09, 'triangle')); }),
    stamp: () => play(() => { note(150, 55, 0, 0.16, 0.4); note(900, 300, 0, 0.03, 0.08, 'square'); }),
  };
})();
