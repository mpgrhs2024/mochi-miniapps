/* sound.js: 소리를 파일 없이 그 자리에서 만든다. 손이 닿은 뒤에만 켜지고, 소리를 낼 수 없는 기기에서는 조용히 지나간다. */
(function (root) {
  'use strict';
  const BT = root.BT;
  let ctx = null, out = null, noise = null, muted = false;

  function wake() {
    if (muted) return false;
    const Make = root.AudioContext || root.webkitAudioContext;
    if (!Make) return false;
    try {
      if (!ctx) {
        ctx = new Make();
        out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .5), ctx.sampleRate);
        const d = noise.getChannelData(0);
        let a = 7; for (let i = 0; i < d.length; i++) { a = Math.imul(a, 48271) & 0x7fffffff; d[i] = a / 0x3fffffff - 1; }
      }
      if (ctx.state !== 'running') power(true); // 전화를 받고 오면 suspended가 아니라 interrupted일 때도 있다
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function power(on) {
    if (!ctx) return;
    try { const p = on ? ctx.resume() : ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 소리는 없어도 된다 */ }
  }

  /* 음 하나: 높이 f, 시작 at초 뒤, 길이 len초, 크기 vol, 끝 높이 to */
  function tone(type, f, at, len, vol, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
  }
  /* 쇳소리나 나뭇소리의 거친 부분 */
  function hiss(f, q, at, len, vol) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + len + .02);
  }

  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  const play = {
    /* 볼트를 돌려 뺀다. 한 봉투에 이어 담을수록 음이 오른다. */
    turn(chain) {
      const f = 523 * Math.pow(2, SCALE[Math.min(chain, SCALE.length) - 1] / 12);
      for (let i = 0; i < 4; i++) hiss(2600 + i * 260, 6, i * .028, .022, .5);
      tone('triangle', f, .1, .16, .34); tone('sine', f * 2, .1, .1, .1);
    },
    /* 앞 봉투를 지퍼로 봉한다 */
    seal() { for (let i = 0; i < 6; i++) hiss(1700 + i * 420, 5, i * .016, .02, .42); tone('square', 240, .1, .03, .07, 170); },
    /* 판이 한 볼트에 매달려 흔들린다 */
    sway() { hiss(420, 2.5, .1, .24, .28); tone('sine', 180, .1, .26, .12, 120); },
    fall(steel) {
      const t = .46;
      if (steel) { tone('sine', 1240, t, .5, .1); tone('sine', 1873, t, .36, .07); tone('sine', 2710, t, .22, .05); hiss(3400, 4, t, .05, .3); }
      else { tone('sine', 210, t, .13, .42, 130); tone('triangle', 420, t, .06, .16); hiss(700, 2, t, .06, .4); }
    },
    no() { tone('square', 150, 0, .07, .1); tone('square', 120, .09, .09, .1); },
    stuck() { tone('triangle', 330, 0, .14, .22, 260); tone('triangle', 247, .15, .24, .22, 196); },
    done(grade) {
      const a = grade === 3 ? [523, 659, 784, 1047] : grade === 2 ? [523, 659, 784] : [523, 659];
      a.forEach((f, i) => { tone('triangle', f, i * .1, .42, .26); tone('sine', f * 2, i * .1, .2, .06); });
      const t = a.length * .1 + .12; tone('sine', 150, t, .16, .5, 80); hiss(300, 1.5, t, .07, .5);
    },
    back() { hiss(1900, 5, 0, .03, .35); tone('triangle', 392, .02, .07, .14, 294); }
  };

  BT.sound = {
    play(name, arg) { if (wake()) try { play[name](arg); } catch (e) { /* 소리는 없어도 된다 */ } },
    mute(v) { muted = !!v; power(!muted); },
    rest(v) { power(!v && !muted); },
    get state() { return ctx ? ctx.state : 'none'; }
  };
  document.addEventListener('visibilitychange', () => BT.sound.rest(document.hidden));
})(window);
