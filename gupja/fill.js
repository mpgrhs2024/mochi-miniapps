// 속 30가지가 옆구리로 삐져나오는 모습. 알갱이, 가닥, 조각을 같은 방법으로 쌓는다
const pick = i => GRAIN[(i * 131 + 17) & 4095];
// 동그란 자리(cx, cy, rx, ry) 안에 n개를 해바라기씨처럼 흩는다
const scatter = (n, cx, cy, rx, ry, f, seed = 0) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + seed, r = Math.sqrt((i + .6) / n); return f(cx + Math.cos(a) * rx * r + (pick(i + seed * 9) - .5) * rx * .12, cy + Math.sin(a) * ry * r + (pick(i * 3 + seed) - .5) * ry * .12, i, pick(i * 7 + seed * 5 + 1)); });
const dot = (x, y, r, c, o = {}) => ({ e: [x, y, r, r * (o.q || 1), o.a || 0], c, h: o.h ?? .8, g: o.g });
const strand = (pts, w, c, h = .8) => ({ l: pts, w, c, h });
const box = (x, y, w, h, a, c, o = {}) => ({ b: [x, y, w, h, a, o.r ?? 3], c, h: o.h ?? .8 });
const curl = (x, y, r, k, turn = 1) => Array.from({ length: 9 }, (_, i) => { const a = k + i * .42 * turn; return [x + Math.cos(a) * r * (1 - i * .035), y + Math.sin(a) * r * .8 * (1 - i * .035)]; });

// kind마다 [매끈한 바탕의 윤기, 조각들]
const BITS = {
  bean: (x, y, a, b, f) => scatter(17, x, y, a * .92, b * .9, (u, v, i, k) => dot(u, v, 8 + k * 3, i % 4 ? f[1] : '#8A3A30', { q: .72, a: k * 3, h: .9 })),
  cream: (x, y, a, b, f) => [strand(curl(x, y, a * .62, 2.6), b * .34, f[1], .5), ...scatter(9, x, y, a * .8, b * .8, (u, v) => dot(u, v, 1.3, f[2], { h: .1 }))],
  mash: (x, y, a, b, f) => scatter(15, x, y, a * .88, b * .86, (u, v, i, k) => i % 5 === 2 ? strand([[u - 8, v], [u, v - 4], [u + 8, v + 1]], 5, f[3], .7) : dot(u, v, 9 + k * 6, f[1], { q: .8, a: k * 6, h: .6 })),
  string: (x, y, a, b, f) => [...[-.62, -.3, .02, .34, .66].map((q, i) => strand([[x + q * a, y - b * .2], [x + q * a * .94 + 3, y + b * (.7 + .2 * pick(i))], [x + q * a * .9, y + b * (1.25 + .5 * pick(i + 4))]], 11 - i % 2 * 4, f[1], .9)), ...[-.3, .34].map((q, i) => dot(x + q * a * .9, y + b * (1.3 + .5 * pick(i + 5)), 7, f[1], { h: .9 }))],
  leaf: (x, y, a, b, f) => scatter(12, x, y, a * .82, b * .82, (u, v, i, k) => strand(curl(u, v, 11 + k * 5, k * 6, i % 2 ? 1 : -1), 9 - i % 3 * 2, ['#D8432B', '#C23420', '#F2D9A8', '#E8694A'][i % 4], .85)),
  drip: (x, y, a, b, f) => [...[-.55, -.08, .42].map((q, i) => strand([[x + q * a, y], [x + q * a, y + b * (1.1 + .55 * pick(i + 2))]], 17 - i * 3, f[1], .8)), strand(curl(x, y - 2, a * .6, 2.4), b * .3, '#74452E', .6)],
  dots: (x, y, a, b, f) => [strand(curl(x, y, a * .6, 2.6), b * .32, f[1], .5), ...scatter(46, x, y, a * .95, b * .92, (u, v, i, k) => dot(u, v, 2 + k * 1.4, i % 3 ? '#171514' : '#8D8783', { q: .6, a: k * 6, h: .6 }))],
  pizza: (x, y, a, b, f) => [...BITS.string(x, y, a, b, [0, '#F7C64B']), ...[[-.5, -.2], [.1, .28], [.56, -.26]].map(([p, q], i) => dot(x + p * a, y + q * b, 14, '#B8321F', { q: .82, a: i, h: .7 })), ...[[-.1, -.38], [.4, .36], [-.62, .42]].map(([p, q]) => ({ ring: [x + p * a, y + q * b, 6.5, 3], c: '#2E2B33', h: .8 })), strand(curl(x - a * .2, y + b * .5, 9, 1), 4, '#4E8B3A')],
  chip: (x, y, a, b, f) => [strand(curl(x, y, a * .6, 2.6), b * .32, f[1], .5), ...scatter(15, x, y, a * .86, b * .82, (u, v, i, k) => box(u, v, 9 + k * 5, 7 + k * 3, k * 6, f[2], { h: .9 }))],
  kernel: (x, y, a, b, f) => scatter(26, x, y, a * .94, b * .94, (u, v, i, k) => dot(u, v, 7.6 + k * 1.6, i % 5 ? f[1] : '#FFE98A', { q: .82, a: k * 6, h: 1 })),
  cube: (x, y, a, b, f) => scatter(12, x, y, a * .84, b * .82, (u, v, i, k) => box(u, v, 13 + k * 4, 12 + k * 3, k * 6, f[3][i % f[3].length], { h: .95 })),
  jam: (x, y, a, b, f) => [...[-.4, .3].map((q, i) => strand([[x + q * a, y], [x + q * a, y + b * (1.2 + .3 * i)]], 15, f[1], .8)), ...scatter(6, x, y, a * .74, b * .66, (u, v, i, k) => dot(u, v, 13 + k * 3, '#E23A4C', { q: .8, a: k * 6, h: .9 })), ...scatter(24, x, y, a * .88, b * .84, (u, v, i, k) => dot(u, v, 1.5, '#F7D77A', { q: .6, h: .6 }))],
  noodle: (x, y, a, b, f) => [...scatter(15, x, y, a * .66, b * .62, (u, v, i, k) => strand(curl(u, v, 17 + k * 10, k * 6, i % 2 ? 1 : -1), 4.6, ['#C49A5C', '#A9783F', '#D9B476'][i % 3], .9)), ...scatter(4, x, y, a * .6, b * .5, (u, v, i, k) => strand([[u - 10, v - 3], [u + 3, v + 2], [u + 11, v - 2]], 5, i % 2 ? '#E8762B' : '#3F7A35', .9), 2)],
  nut: (x, y, a, b, f) => [strand(curl(x, y, a * .6, 2.6), b * .32, '#D79A55', .5), ...scatter(9, x, y, a * .82, b * .78, (u, v, i, k) => dot(u, v, 9 + k * 2, '#E9C48A', { q: .68, a: k * 6, h: 1 }))],
  meat: (x, y, a, b, f) => [...scatter(11, x, y, a * .78, b * .76, (u, v, i, k) => strand([[u - 15, v - 4 + k * 8], [u - 4, v + 4 - k * 6], [u + 7, v + 1], [u + 15, v - 5 + k * 5]], 10 + k * 4, ['#8A4E2C', '#6E3A1E', '#9C5E36'][i % 3], .9)), ...scatter(5, x, y, a * .7, b * .6, (u, v, i, k) => ({ ring: [u, v, 4.6, 2.4], c: '#7DB04B', h: .9 }), 3), ...scatter(9, x, y, a * .8, b * .7, (u, v, i, k) => dot(u, v, 1.9, '#F6E7BE', { q: .6, a: k * 6 }), 5)],
  powder: (x, y, a, b, f) => [...scatter(9, x, y, a * .7, b * .6, (u, v, i, k) => dot(u, v, 12 + k * 8, f[1], { h: .16 })), ...scatter(170, x, y + b * .16, a * 1.2, b * 1.3, (u, v, i, k) => dot(u, v, .8 + k * 1.3, i % 3 ? '#F4DFA8' : f[2], { h: .5 }), 4)],
  peel: (x, y, a, b, f) => [strand([[x - a * .3, y], [x - a * .3, y + b * 1.35]], 13, f[1], .8), ...scatter(13, x, y, a * .8, b * .76, (u, v, i, k) => strand(curl(u, v, 11 + k * 6, k * 6), 4.6, i % 3 ? '#F2A413' : '#FFE07A', .95))],
  tteok: (x, y, a, b, f) => [...[[-.52, -.22, .5], [-.06, .26, -.35], [.46, -.18, .2], [.12, -.52, -.1], [-.4, .5, .1], [.56, .44, -.5]].map(([p, q, r]) => ({ b: [x + p * a, y + q * b, 38, 15, r, 7.5], c: '#F47A50', h: 1 })), { p: `M${x - 6} ${y + 6}l26 -4l-12 20Z`, c: '#E9B56A', h: .8 }, ...scatter(8, x, y, a * .7, b * .7, (u, v, i) => ({ ring: [u, v, 3.6, 2], c: '#7DB04B', h: .8 }), 3)],
  rice: (x, y, a, b, f) => scatter(48, x, y, a * .97, b * .95, (u, v, i, k) => dot(u, v, 6.2, ['#E0B36C', '#C98D42', '#EBC98C', '#8F5520'][(k * 4) | 0], { q: .5, a: k * 6, h: 1 })),
  berry: (x, y, a, b, f) => [...scatter(12, x, y, a * .86, b * .82, (u, v, i, k) => dot(u, v, 11 + k * 2.5, i % 3 ? '#4B3B86' : '#5E4FA3', { h: 1, g: 1 })), ...scatter(5, x, y, a * .76, b * .7, (u, v, i, k) => ({ ring: [u, v, 3.4, 1.6], c: '#2B2058', h: .4 }), 1)],
  egg: (x, y, a, b, f) => [{ e: [x - 3, y, a * .98, b * .98, 0], c: '#FFF9EC', h: .5 }, { e: [x - 6, y + 1, a * .46, b * .58, 0], c: '#FFB02A', h: 1, g: 1 }],
  dried: (x, y, a, b, f) => [...[[-.46, -.1, -.2], [.12, .2, .15], [.56, -.18, .5]].map(([p, q, r], i) => ({ e: [x + p * a, y + q * b, 25, 18, r], c: i % 2 ? '#B0480F' : '#C95C1C', h: 1, g: 1 })), ...scatter(34, x, y, a * .84, b * .74, (u, v, i, k) => dot(u, v, 1 + k * 1.6, '#FBEFDC', { h: .2 }))],
  mala: (x, y, a, b, f) => [...[-.5, .1, .5].map((q, i) => strand([[x + q * a, y], [x + q * a, y + b * (1.05 + .4 * pick(i))]], 12, '#B32410', .8)), ...scatter(15, x, y, a * .82, b * .76, (u, v, i, k) => dot(u, v, 4.4, '#5B2A1C', { h: 1 })), strand([[x - a * .5, y - 8], [x - a * .1, y + 4], [x + 6, y - 2]], 9, '#E03A1E', 1), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => strand([[x + a * .4, y + 6], [x + a * .4 + Math.cos(i * .785) * 14, y + 6 + Math.sin(i * .785) * 12]], 5, '#7A4A22', 1))],
  tofu: () => [], ginseng: () => [], wind: () => [],
};
// 손님: 두부는 모서리가 둥근 네모에 점 눈 두 개, 산삼은 뿌리와 붉은 열매
function guest(c, kind, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  if (kind === 'tofu') { c.rotate(-.07); c.fillStyle = '#E9E2CB'; c.strokeStyle = '#1E3A2A'; c.lineWidth = 3; c.beginPath(); c.moveTo(-27, -20); c.lineTo(-18, -30); c.lineTo(36, -30); c.lineTo(28, -20); c.lineTo(28, 25); c.lineTo(36, 14); c.lineTo(36, -30); c.fill(); c.stroke(); c.fillStyle = '#FFFDF6'; c.beginPath(); roundBox(c, -28, -20, 56, 46, 7); c.fill(); c.stroke(); c.fillStyle = '#1E3A2A'; for (const e of [-11, 9]) { c.beginPath(); c.arc(e, 0, 4.2, 0, 7); c.fill(); } c.beginPath(); c.lineWidth = 2.4; c.arc(-1, 5, 4, .3, 2.8); c.stroke(); }
  else {
    const root = (d, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(p2(d)); };
    root('M0 -14C2 0 -6 10 -4 26M0 -8C10 6 16 10 24 28M-2 -4C-12 6 -22 12 -26 28M-4 26C-6 34 -12 36 -14 42M24 28C28 34 26 38 32 42', 15, '#A97F46'); root('M0 -14C2 0 -6 10 -4 26M0 -8C10 6 16 10 24 28M-2 -4C-12 6 -22 12 -26 28', 11.5, '#E7CB95'); root('M-4 26C-6 34 -12 36 -14 42M24 28C28 34 26 38 32 42M-26 28C-30 34 -36 34 -38 40', 3.4, '#D5B279');
    for (const [a, b] of [[-7, 2], [5, 8], [-3, 15], [12, 12]]) root(`M${a} ${b}l7 1`, 1.6, '#A97F46'); root('M0 -14C-2 -24 2 -32 0 -42', 4, '#5E7A35');
    for (const a of [-2.5, -1.9, -1.25, -.62]) { c.save(); c.translate(0, -40); c.rotate(a + 1.57); c.fillStyle = '#5C8A3C'; c.beginPath(); c.ellipse(0, -17, 8, 17, 0, 0, 7); c.fill(); c.strokeStyle = '#39602A'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -30); c.stroke(); c.restore(); }
    for (const [a, b] of [[-5, -46], [5, -47], [0, -53], [-1, -42]]) { c.fillStyle = '#C8281E'; c.beginPath(); c.arc(a, b, 5, 0, 7); c.fill(); c.fillStyle = '#FFC9B8'; c.beginPath(); c.arc(a - 1.5, b - 1.6, 1.4, 0, 7); c.fill(); }
  }
  c.restore();
}
const roundBox = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
// 조각 하나를 그린다. how는 윤곽, 색, 높이 가운데 하나
function bit(c, b, how) {
  const gray = v => { const g = Math.round(128 + v * 118); return `rgb(${g},${g},${g})`; }, flat = how === 'shape' ? '#fff' : how === 'paint' ? b.c : null;
  if (b.l) { c.beginPath(); b.l.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); if (flat) { c.strokeStyle = flat; c.lineWidth = b.w; c.stroke(); } else for (const [w, v] of [[1.2, -.7], [.8, .2], [.4, 1]]) { c.strokeStyle = gray(v * b.h); c.lineWidth = b.w * w; c.stroke(); } return; }
  if (b.ring) { const [x, y, r, w] = b.ring; c.beginPath(); c.arc(x, y, r, 0, 7); if (flat) { c.strokeStyle = flat; c.lineWidth = w; c.stroke(); } else for (const [k, v] of [[1.5, -.5], [.7, .9]]) { c.strokeStyle = gray(v * b.h); c.lineWidth = w * k; c.stroke(); } return; }
  c.save(); let r = 9; if (b.p) c.beginPath(); else { const v = b.e || b.b; c.translate(v[0], v[1]); c.rotate(v[4]); r = Math.max(v[2], v[3]); }
  const path = k => { if (b.p) return p2(b.p); const q = new Path2D(); if (b.e) q.ellipse(0, 0, b.e[2] * k, b.e[3] * k, 0, 0, 7); else roundBox(q, -b.b[2] / 2 * k, -b.b[3] / 2 * k, b.b[2] * k, b.b[3] * k, Math.min(b.b[5], b.b[3] / 2) * k); return q; };
  if (flat) { c.fillStyle = flat; c.fill(path(1)); } else for (const [k, v] of [[1.13, -.7], [.96, 0], [.78, .45], [.52, .8], [.28, 1]]) { c.fillStyle = gray(v * b.h); c.fill(path(k)); }
  c.restore();
}
// 속 한 덩이. at은 자리, path는 덩이의 윤곽, spot은 조각을 흩을 자리
function filling(c, box, at, fi, path, spot, o = {}) {
  const f = FILLS[fi], kind = f[3], z = o.big || 1, [X, Y, A, B] = spot, bits = BITS[kind](0, 0, A / z, B / z, [0, f[1], f[2], f[4]]);
  const grow = (k, how) => { k.save(); k.translate(X, Y); k.scale(z, z); bits.forEach(b => bit(k, b, how)); k.restore(); };
  if (kind === 'wind') return;
  add(c, box, at, { round: 7, puff: 15, emboss: 9, soft: 1, gloss: ({ mash: .12, powder: 0, tofu: .1, rice: .15 })[kind] ?? .5, drop: .5, ...o,
    shape: k => { k.fill(p2(path)); if (!o.keep) grow(k, 'shape'); },
    lines: k => grow(k, 'lines'),
    paint: k => { k.fillStyle = f[1]; k.fillRect(-300, -300, 1000, 1000); k.fillStyle = f[2]; k.globalAlpha = .38; for (let i = 0; i < 12; i++) { k.beginPath(); k.ellipse(spot[0] + (pick(i) - .5) * spot[2] * 2.2, spot[1] + (pick(i + 30) - .5) * spot[3] * 2.2, 12, 7, i, 0, 7); k.fill(); } k.globalAlpha = 1; grow(k, 'paint'); } });
}
