'use strict';
// 물감 한 방울 (10/13) 도화지 무대: 다가가기, 방울 떨어뜨리기, 번지기, 씻기, 반반 맞춰 보기
// 장면은 통째로 그려 두고, 두 장면을 가리거나 늘이면서 움직임을 만든다. 움직일 때만 화면을 고쳐 그린다.
MG.stage = (() => {
  let canvas, g, dots = 1, id = 0, area = null, colors = [], done = 0, now = null, moves = [], ticking = false, spare = [], cut = null;
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const long = ms => (calm() ? Math.min(ms, 120) : ms);
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const sheet = () => { const c = spare.pop() || document.createElement('canvas'); if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; } return c; };
  const free = c => { if (c && spare.length < 4) spare.push(c); };

  const attach = el => {
    const f = document.fonts, late = () => f.ready.then(letters);   // 글꼴 규칙이 앱보다 늦게 들어와도 알아챈다. WebKit은 loadingdone을 보내지 않아 loading도 듣는다
    if (f && f.addEventListener) { f.addEventListener('loading', late); f.addEventListener('loadingdone', late); }
    canvas = el; g = canvas.getContext('2d'); fit(); let wait; if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (fit()) redraw(); }, 120); }).observe(canvas);
  };
  const fit = () => {
    const w = canvas.clientWidth || 358; dots = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.round(Math.min(w * dots, 1400)), H = Math.round(W * MG.H / MG.W);
    if (canvas.width === W && canvas.height === H) return false;
    canvas.width = W; canvas.height = H; spare = []; return true;
  };
  const cam = where => (where === null ? [0, 0, MG.W] : MG.frame(id, where));
  const lens = c => ({ k: canvas.width / c[2], x: c[0], y: c[1] });
  // 장면 하나를 통째로 그린다
  const scene = (paints, where = area, wet = done) => { const c = sheet(), s = c.getContext('2d'); MG.paper(s); MG.paint(s, id, lens(cam(where)), { colors: paints, done: wet }); return c; };
  const redraw = () => { if (!canvas) return; finish(); free(now); now = cut ? halves(cut) : scene(colors); g.globalAlpha = 1; g.drawImage(now, 0, 0); };
  const finish = () => { const left = moves; moves = []; for (const m of left) { if (m.to) { free(now); now = m.to; } if (m.then) m.then(); } };

  const tick = () => {
    const t = performance.now();
    g.globalAlpha = 1; g.drawImage(now, 0, 0);
    for (const m of moves) { const p = Math.max(0, Math.min(1, (t - m.at) / m.long)); if (t >= m.at) m.draw(p); m.over = t >= m.at + m.long; }
    while (moves.length && moves[0].over) { const m = moves.shift(); if (m.to) { free(now); now = m.to; g.globalAlpha = 1; } if (m.then) m.then(); }
    if (moves.length) requestAnimationFrame(tick); else { ticking = false; g.globalAlpha = 1; g.drawImage(now, 0, 0); }
  };
  const move = (ms, draw, to, then, wait = 0) => {
    moves.push({ at: performance.now() + wait, long: Math.max(1, long(ms)), draw, to, then });
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  };

  // 그림 속 글자의 글꼴이 늦게 오면, 움직임이 끝난 뒤에 다시 그린다
  const letters = () => { const page = id; MG.font(MG.signs(page), function again() { if (moves.length) setTimeout(again, 300); else if (id === page) redraw(); }); };
  // 곧바로 보여 주기
  const show = (page, options = {}) => { moves = []; cut = null; id = page; area = options.area === undefined ? null : options.area; colors = options.colors || []; done = options.done || 0; free(now); now = scene(colors); g.globalAlpha = 1; g.drawImage(now, 0, 0); letters(); };

  // 다가가거나 물러난다. 두 장면을 카메라에 맞춰 늘이면서 바꾼다.
  const go = (where, then, options = {}) => {
    finish(); cut = null; const from = cam(area), to = cam(where); area = where; if (options.colors) colors = options.colors;
    const next = scene(colors), old = now;
    move(650, p => {
      const e = ease(p), w = from[2] * Math.pow(to[2] / from[2], e), q = Math.abs(to[2] - from[2]) < 1 ? e : (w - from[2]) / (to[2] - from[2]), x = from[0] + (to[0] - from[0]) * q, y = from[1] + (to[1] - from[1]) * q, k = canvas.width / w;
      const put = (img, c, alpha) => { g.globalAlpha = alpha; g.drawImage(img, (c[0] - x) * k, (c[1] - y) * k, c[2] * k, c[2] * k * MG.H / MG.W); };
      g.globalAlpha = 1; MG.paper(g); put(old, from, 1); put(next, to, Math.max(0, Math.min(1, (e - 0.25) / 0.5)));
    }, next, then);
  };

  // 칠할 곳 안의 아무 자리(0~1 화면 좌표)
  const spot = () => {
    const path = new Path2D(), v = lens(cam(area)), at = p => [(p[0] - v.x) * v.k, (p[1] - v.y) * v.k];
    let l = canvas.width, r = 0, t = canvas.height, b = 0;
    for (const layer of MG.layers(id)) if (layer.region === area) for (const s of layer.shapes) s.pts.forEach((p, i) => { const [x, y] = at(p); if (i) path.lineTo(x, y); else path.moveTo(x, y); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); });
    const w = canvas.width * 0.08; l = Math.max(l, w); r = Math.min(r, canvas.width - w); t = Math.max(t, w); b = Math.min(b, canvas.height - w);
    for (let i = 0; i < 60; i++) { const x = l + Math.random() * (r - l), y = t + Math.random() * (b - t); if (g.isPointInPath(path, x, y)) return [x, y]; }
    return [(l + r) / 2, (t + b) / 2];
  };
  const blob = (x, y, r, seed) => { // 삐뚤빼뚤한 물감 자국
    g.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, q = r * (1 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2)); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
    g.closePath();
  };
  const bead = (x, y, r, color, on = g) => { // 떨어지는 방울
    const g = on; g.beginPath(); g.moveTo(x, y - r * 2.1); g.bezierCurveTo(x + r * 0.35, y - r * 1.2, x + r, y - r * 0.55, x + r, y + r * 0.1); g.arc(x, y + r * 0.1, r, 0, Math.PI); g.bezierCurveTo(x - r, y - r * 0.55, x - r * 0.35, y - r * 1.2, x, y - r * 2.1); g.closePath();
    g.fillStyle = color; g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.15, r * 0.18, r * 0.32, 0.5, 0, 7); g.fill();
  };
  // 물감 한 방울이 떨어져 새 색으로 번진다. paint는 떨어지는 방울의 색, css는 섞인 뒤의 색(없으면 빈 종이).
  const drip = (css, paint, then) => {
    if (moves.length > 2) finish();
    const paints = colors.slice(); paints[area] = css; colors = paints;
    const next = scene(paints), [x, y] = spot(), far = Math.hypot(canvas.width, canvas.height), seed = Math.random() * 6, r = canvas.width * 0.021, wait = paint ? long(170) : 0;
    const dots = Array.from({ length: 6 }, (_, i) => [i / 6 * 6.28 + seed, 1.6 + Math.random() * 2]);
    if (paint) move(wait, p => { g.globalAlpha = 1; bead(x, y * p * p - r * (1 - p), r, paint); });
    move(430, p => {
      const e = 1 - Math.pow(1 - p, 2.2);
      g.save(); g.globalAlpha = 1; blob(x, y, e * far * 0.75 + r, seed); g.clip(); g.drawImage(next, 0, 0); g.restore();
      if (paint && p < 0.6) { g.globalAlpha = 1 - p / 0.6; g.fillStyle = paint; for (const [a, d] of dots) { g.beginPath(); g.arc(x + Math.cos(a) * r * d * (1 + p * 4), y + Math.sin(a) * r * d * (1 + p * 4) + p * p * r * 8, r * 0.28, 0, 7); g.fill(); } g.globalAlpha = 1; }
    }, next, then, wait);
  };
  // 물에 씻겨 내려간다
  const wipe = then => {
    const paints = colors.slice(); paints[area] = null; colors = paints;
    const next = scene(paints), h = canvas.height, w = canvas.width;
    move(620, p => {
      const y = -0.15 * h + ease(p) * 1.35 * h, wave = x => y + Math.sin(x / w * 9 + p * 6) * h * 0.035 + Math.sin(x / w * 23) * h * 0.02;
      g.save(); g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 40; i++) g.lineTo(w * i / 40, wave(w * i / 40)); g.lineTo(w, 0); g.closePath(); g.clip(); g.globalAlpha = 1; g.drawImage(next, 0, 0); g.restore();
      g.strokeStyle = 'rgba(120,170,205,.35)'; g.lineWidth = h * 0.02; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(w * i / 40, wave(w * i / 40)); g.stroke();
    }, next, then);
  };
  // 맞춰 보기: 왼쪽은 원래 색, 오른쪽은 내 색. list가 셋이면 세 칸으로 나눈다(왼쪽, 가운데, 오른쪽). 모두 같으면(whole) 나누지 않는다.
  const make = css => { const paints = colors.slice(); paints[area] = css; return scene(paints); };
  const sides = () => { const box = MG.box(id, area), v = lens(cam(area)); return [Math.max(0, (box[0] - v.x) * v.k), Math.min(canvas.width, (box[2] - v.x) * v.k)]; };
  const strip = (s, img, from, to) => { // 물결치는 두 금 사이에만 img를 그린다
    const h = canvas.height; s.save(); s.beginPath(); for (let k = 0; k <= 20; k++) s.lineTo(from(h * k / 20), h * k / 20); for (let k = 20; k >= 0; k--) s.lineTo(to(h * k / 20), h * k / 20); s.closePath(); s.clip(); s.drawImage(img, 0, 0); s.restore();
  };
  const edge = (i, n) => { const [l, r] = sides(); return y => (i ? l + (r - l) * i / n + Math.sin(y / canvas.height * 14 + i) * canvas.width * 0.006 : 0); };
  const halves = ({ list, whole }) => {
    if (whole) return make(list[0]);
    const n = list.length, out = make(list[n - 1]), s = out.getContext('2d'); s.globalAlpha = 1;
    for (let i = n - 2; i >= 0; i--) { const img = make(list[i]); strip(s, img, edge(0, n), edge(i + 1, n)); free(img); }   // 오른쪽 칸부터 덮어 그려야 색이 같은 두 칸 사이에 금이 비치지 않는다
    return out;
  };
  const split = (list, whole, then) => {
    const [l, r] = sides(), n = list.length, last = make(list[n - 1]), out = halves({ list, whole }), w = canvas.width; cut = { list, whole };
    move(700, p => { // 왼쪽부터 금이 밀려 온다
      const e = ease(p), far = whole ? w : l + (r - l) * (n - 1) / n + w * 0.03; g.globalAlpha = 1; g.drawImage(last, 0, 0);
      strip(g, out, () => 0, y => far * e + Math.sin(y / canvas.height * 14) * w * 0.006);
    }, out, () => { free(last); if (then) then(); });
    return { left: l / w, right: r / w };
  };
  // 두 장면을 서서히 바꾼다
  const fade = (options, then, ms = 500) => {
    finish(); cut = null; if (options.colors) colors = options.colors; if (options.done !== undefined) done = options.done;
    const next = scene(colors); move(ms, p => { g.globalAlpha = p; g.drawImage(next, 0, 0); g.globalAlpha = 1; }, next, then);
  };
  const set = css => { colors = colors.slice(); colors[area] = css; };
  return { attach, redraw, sides, show, go, drip, wipe, split, fade, set, finish, bead, blob, busy: () => moves.length > 0, get id() { return id; }, get colors() { return colors; } };
})();
// 작은 그림. 일기장과 첫 화면에 쓴다.
MG.thumb = (canvas, id, colors, width, done = 1) => {
  const k = Math.min(window.devicePixelRatio || 1, 2.5); canvas.width = Math.round(width * k); canvas.height = Math.round(width * k * MG.H / MG.W);
  const g = canvas.getContext('2d'); MG.paper(g); MG.paint(g, id, { k: canvas.width / MG.W, x: 0, y: 0 }, { colors, done });
};
