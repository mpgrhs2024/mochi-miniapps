/* motion.js: 움직임을 한 곳에서 돌린다. 화면을 떠났다 오거나 움직임을 줄인 기기에서는 바로 끝난 모습이 된다. */
(function (root) {
  'use strict';
  const BT = root.BT, live = new Set();
  const calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let on = 0;

  function tick(now) {
    on = 0;
    for (const a of [...live]) {
      if (a.t0 == null) a.t0 = now;
      const p = (now - a.t0 - a.wait) / a.ms;
      if (p < 0) continue;
      if (p >= 1) { live.delete(a); a.step(1); a.done(); } else a.step(p);
    }
    if (live.size) on = requestAnimationFrame(tick);
  }

  /* ms 동안 step(0에서 1)을 부르고 끝나면 done을 부른다. 돌려주는 stop으로 그만둔다. */
  function run(ms, step, done, wait) {
    const a = { ms, step, done: done || (() => {}), wait: wait || 0, t0: null };
    if (calm.matches) { step(1); a.done(); return { stop() {} }; }
    live.add(a);
    if (!on) on = requestAnimationFrame(tick);
    return { stop() { live.delete(a); } };
  }

  function later(ms, done) {
    const id = setTimeout(done, calm.matches ? Math.min(ms, 60) : ms);
    return { stop() { clearTimeout(id); } };
  }

  /* 한 볼트에 매달려 흔들리다 멈춘다. from도에서 to도로. */
  function swing(from, to, step, done, wait) {
    const k = 4.4, w = 9.5;
    return run(1150, p => {
      const t = p * 1.15, e = Math.exp(-k * t) * (Math.cos(w * t) + k / w * Math.sin(w * t));
      step(p >= 1 ? to : to + (from - to) * e);
    }, done, wait);
  }

  const ease = p => 1 - Math.pow(1 - p, 3);
  const glide = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

  BT.motion = { run, later, swing, ease, glide, get calm() { return calm.matches; }, busy: () => live.size };
})(window);
