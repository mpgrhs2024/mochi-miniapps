// 붕어빵 16단계. 장면 칸으로 그린다: 틀 한가운데가 (0, 0)이고 그림 한 장은 가로 410칸, 세로 275칸
const BOX = [-205, -150, 410, 275];
const seat = (x = 0, y = 0, k = .64, r = 0, f = 1) => ({ x, y, k, r, f, cx: 206, cy: 148 }); // 400×300 칸의 붕어빵을 놓는 자리. f가 -1이면 뒤집는다
function sheet(px) { const v = makeCanvas(BOX[2] * px, BOX[3] * px), c = v.getContext('2d'); c.scale(px, px); c.translate(-BOX[0], -BOX[1]); c.px = px; c.eyes = []; return c; }
const onSeat = (at, x, y) => { const a = (x - at.cx) * at.k * (at.f || 1), b = (y - at.cy) * at.k, q = Math.cos(at.r), w = Math.sin(at.r); return [at.x + a * q - b * w, at.y + a * w + b * q]; };
const sit = (c, at, f) => { c.save(); c.translate(at.x, at.y); c.rotate(at.r); c.scale(at.k * (at.f || 1), at.k); c.translate(-at.cx, -at.cy); c.lineCap = c.lineJoin = 'round'; f(c); c.restore(); };
// 부위 하나를 구워서 붙인다. box는 장면 칸의 네모, at은 부위의 자리. 먼저 작게 그려 보고 부위가 있는 곳만 굽는다
function add(c, box, at, o) {
  const u = c.px, k = at.k, sight = (q, z, x, y) => { q.scale(z, z); q.translate(at.x - x, at.y - y); q.rotate(at.r); q.scale(k * (at.f || 1), k); q.translate(-at.cx, -at.cy); };
  const z = .25, w = Math.ceil(box[2] * z) + 1, h = Math.ceil(box[3] * z) + 1, q = makeCanvas(w, h).getContext('2d', { willReadFrequently: true }); q.save(); q.lineCap = q.lineJoin = 'round'; q.fillStyle = q.strokeStyle = '#fff'; sight(q, z, box[0], box[1]); o.shape(q); q.restore();
  const d = q.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i]) { const x = n % w, y = n / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return;
  const snap = v => Math.round(v * u) / u, X = snap(Math.max(0, (x0 - 1) / z - 2)), Y = snap(Math.max(0, (y0 - 1) / z - 2)), W = Math.round(Math.min(box[2] - X, (x1 + 2) / z + 2 - X) * u), H = Math.round(Math.min(box[3] - Y, (y1 + 2) / z + 2 - Y) * u);
  const img = relief(W, H, { ...o, ox: X / k, oy: Y / k, scale: u * k, night: c.night, moon: c.moon, view: q => sight(q, u, box[0] + X, box[1] + Y) });
  c.save(); if (o.drop) { c.shadowColor = `rgba(38,16,4,${o.drop})`; c.shadowBlur = 9 * u * k; c.shadowOffsetY = 3 * u * k; } c.drawImage(img, box[0] + X, box[1] + Y, img.width / u, img.height / u); c.restore();
}
const around = (at, r = 0) => { const p = [[0, 0], [400, 0], [0, 300], [400, 300]].map(q => onSeat(at, ...q)), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x = Math.min(...xs) - r, y = Math.min(...ys) - r; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + r - y]; };
const CRISP = { round: 3, puff: 5, brown: .6, blot: .16, edge: -.42, gloss: .08, pore: .9, drop: .45 };
const GOLD = { shape: k => k.fill(p2(BODY)), round: 10, puff: 27, dome: 26, emboss: 7.5, brown: .5, blot: .24, drop: .5 };
function fish(c, at, o = {}) {
  if (o.wing) add(c, around(at, o.wing), at, { ...CRISP, shape: k => wing(k, o.wing), ...(o.lace ? { lines: bubbles(o.wing), emboss: 5 } : 0) });
  add(c, around(at), at, { ...GOLD, lines: k => fishLines(k, o), ...o.body });
  if (o.open) openEye(c, at, o.open);
}
// 뜬 눈. 눈동자는 살아 있는 동안 따로 그린다
function openEye(c, at, r = 21, x = EYE[0], y = EYE[1]) {
  const [ex, ey] = onSeat(at, x, y), z = (r + 14) * at.k, w = [ex - z, ey - z, z * 2, z * 2]; add(c, w, at, { round: 2.6, puff: 8, brown: .62, blot: .1, gloss: .2, drop: 0, shape: k => { k.lineWidth = 8.5; k.beginPath(); k.arc(x, y, r + 2.5, 0, 7); k.stroke(); } });
  sit(c, at, k => { k.fillStyle = 'rgba(70,30,6,.55)'; k.beginPath(); k.arc(x, y, r + 1.4, 0, 7); k.fill(); const g = k.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r * 1.05); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.7, '#FFF8E6'); g.addColorStop(1, '#D9C39A'); k.fillStyle = g; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); });
  add(c, w, at, { round: 2.4, puff: 9, brown: .58, blot: .1, gloss: .3, drop: .5, shape: k => { k.lineWidth = 7; k.beginPath(); k.arc(x, y, r + .5, 3.75, 5.7); k.stroke(); } }); c.eyes.push([ex, ey, r * at.k, at.r]);
}
const roll = (c, box, at, d, w, o = {}) => add(c, box, at, { round: w * .24, puff: w * .5, brown: .46, blot: .18, drop: .45, ...o, shape: k => { k.lineWidth = w; [].concat(d).forEach(q => k.stroke(p2(q))); } });
// 끝으로 갈수록 가늘어지는 가닥들. [길, 처음 굵기, 끝 굵기]
function strands(c, box, at, list, o = {}) { const dots = list.flatMap(([d, a, b]) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const L = e.getTotalLength(), n = Math.ceil(L / 1.8); return Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength(L * i / n); return [q.x, q.y, (a + (b - a) * i / n) / 2]; }); }); add(c, box, at, { round: 2.6, puff: 7, brown: .7, blot: .14, drop: .4, gloss: .22, ...o, shape: k => dots.forEach(q => { k.beginPath(); k.arc(...q, 0, 7); k.fill(); }) }); }
// 몸에서 자라난 팔. 어깨 쪽은 굵고 흐려지면서 몸에 섞인다. fade는 흐려지는 구간 [x0, y0, x1, y1]
function limb(c, box, at, list, fade) { const k = sheet(c.px); k.night = c.night; strands(k, box, at, list, { round: 5, puff: 10, brown: .46, blot: .18, drop: .5, gloss: .16 }); k.globalCompositeOperation = 'destination-out'; sit(k, at, q => { const g = q.createLinearGradient(...fade); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(-400, -400, 1200, 1200); }); c.drawImage(k.canvas, ...BOX); }
// f가 그린 것을 통째로 줄여서 옮긴다. 눈의 자리도 함께
function shrink(c, s, x, y, f) { const from = c.eyes.length; c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore(); for (const e of c.eyes.slice(from)) { e[0] = e[0] * s + x; e[1] = e[1] * s + y; e[2] *= s; } }
const cloth = (c, box, at, d, col, o = {}) => add(c, box, at, { round: 3, puff: 7, gloss: .05, drop: .4, ...o, shape: k => k.fill(p2(d)), paint: k => { k.fillStyle = col; k.fillRect(-300, -300, 1000, 1000); o.print && o.print(k); } });

// 그림을 세로 줄마다 위아래로 옮겨 휘게 한다
function warp(c, f) { const v = c.canvas, u = c.px, b = bend(v, f, u, 1); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, v.width, v.height); c.drawImage(b, 0, 0); c.restore(); c.eyes.forEach(e => { e[1] += f(e[0]); }); }

// 구불구불한 긴 몸통. 점들을 부드럽게 잇고 결마다 비늘을 단다
function tube(pts, wide) {
  const P = [], at = (i, k) => pts[clamp(i, 0, pts.length - 1)][k];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 24; j++) { const t = j / 24, h = k => .5 * (2 * at(i, k) + (at(i + 1, k) - at(i - 1, k)) * t + (2 * at(i - 1, k) - 5 * at(i, k) + 4 * at(i + 1, k) - at(i + 2, k)) * t * t + (3 * at(i, k) - at(i - 1, k) - 3 * at(i + 1, k) + at(i + 2, k)) * t * t * t); P.push([h(0), h(1)]); }
  P.push(pts[pts.length - 1].slice()); let len = 0;
  P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; q[2] = Math.atan2(b[1] - a[1], b[0] - a[0]); if (i) len += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]); q[3] = len; });
  P.forEach(q => { q[4] = wide(q[3] / len) / 2; });
  return tube.make(P, len);
}
tube.make = (P, full) => {
  const first = P[0][3], len = P[P.length - 1][3];
  const edge = (q, v) => [q[0] - Math.sin(q[2]) * q[4] * v, q[1] + Math.cos(q[2]) * q[4] * v];
  const where = d => { let i = 0; while (i < P.length - 1 && P[i][3] < d) i++; return P[i]; };
  const outline = v => { const g = new Path2D(); P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...edge(q, -v))); for (let i = P.length - 1; i >= 0; i--) g.lineTo(...edge(P[i], v)); g.closePath(); return g; };
  return { P, len, where, edge, body: outline(1),
    // 등과 배에 붙은 바삭한 날개
    frill: (k, g) => { k.fill(outline(1.06)); for (let d = first; d < len; d += 1.3) { const q = where(d), far = Math.min(1, (d - first) / 30); for (const s of [-1, 1]) { const w = g * far * (.3 + .75 * noise(d * .06, s * 5 + 9)), r = 2.7 + 1.9 * noise(d * .4, 3 + s), [x, y] = edge(q, s * .9), [X, Y] = edge(q, s * (1 + w / Math.max(6, q[4]))); k.lineWidth = r * 2; k.beginPath(); k.moveTo(x, y); k.lineTo(X, Y); k.stroke(); } } },
    lines: k => { k.save(); k.clip(outline(.98)); let j = 0; for (let d = len; d >= first; j++) { const q = where(d), n = clamp(Math.round(q[4] / 7), 2, 5); d -= clamp(q[4] / n * 1.72, 7, 14); for (let i = -n; i <= n; i++) { const v = (i + (j % 2) * .5) / (n * .62); if (Math.abs(v) > 1.1) continue; const [x, y] = edge(q, v), r = q[4] / n * 1.75; k.save(); k.translate(x, y); k.rotate(q[2]); const g = k.createLinearGradient(-r, 0, r * 1.05, 0); g.addColorStop(0, '#5c5c5c'); g.addColorStop(.55, '#8c8c8c'); g.addColorStop(.92, '#d8d8d8'); g.addColorStop(1, '#949494'); k.fillStyle = g; k.beginPath(); k.ellipse(0, 0, r, r * .84, 0, 0, 7); k.fill(); k.strokeStyle = '#3e3e3e'; k.lineWidth = 1.1; k.beginPath(); k.ellipse(0, 0, r * 1.03, r * .87, 0, -1.4, 1.4); k.stroke(); k.restore(); } } k.restore(); } };
};
const FREE = { x: 0, y: 0, k: 1, r: 0, cx: 0, cy: 0 };
const HEAD = 'M30 158C28 116 70 74 128 60C142 58 152 64 160 76C184 118 184 184 158 226C150 238 142 242 130 240C70 226 34 196 30 158Z';
const HEADO = HEAD.replace('M30 158C28 116 70 74 ', JAW[0]).replace('C70 226 34 196 30 158Z', JAW[1]);
function headLines(k, mouth) { k.save(); k.beginPath(); k.rect(-50, 0, 170, 300); k.clip(); fishLines(k, { noEye: 1, mouth }); k.restore(); k.strokeStyle = '#4a4a4a'; k.lineWidth = 3.4; k.stroke(p2('M132 72C154 112 154 188 128 230')); k.strokeStyle = '#c4c4c4'; k.lineWidth = 6; k.stroke(p2('M150 80C170 118 170 184 148 222')); }
// 긴 몸을 꼬리지느러미까지 한 반죽으로 이어 굽는다. fin은 [x, y, 기울기, 크기], g는 바삭한 날개의 넓이
const FINEND = 'M278 131C308 120 346 73 379 58C386 62 376 98 372 122C369 142 370 164 374 186C378 208 388 234 380 239C349 227 308 182 278 171C274 158 274 144 278 131Z';
function long(c, box, q, g, fin, o = {}) {
  const tail = (k, f) => fin && sit(k, { x: fin[0], y: fin[1], r: fin[2], k: fin[3], cx: 304, cy: 151 }, f), flat = z => z.fill(p2(FINEND));
  add(c, box, FREE, { ...CRISP, round: 2, puff: 3, shape: k => { q.frill(k, g); tail(k, z => { z.lineWidth = 17; z.stroke(p2(FINEND)); flat(z); }); } });
  add(c, box, FREE, { ...GOLD, round: 8, puff: 22, dome: 8, emboss: 5, ...o, shape: k => { k.fill(q.body); tail(k, flat); }, lines: k => { q.lines(k); tail(k, z => { z.beginPath(); z.rect(312, 0, 100, 300); z.clip(); fishLines(z); }); } });
}
const whisker = (c, at, ds, w = 8) => strands(c, around(at, 44), at, ds.map(d => [d, w, 2]), { brown: .72, gloss: .3 });

const BURST = 'M150 196C168 186 184 198 202 192C220 184 240 196 258 192C282 194 290 210 282 226C286 246 270 252 262 256C262 280 254 300 242 300C230 300 232 282 226 270C216 262 210 272 206 284C202 312 178 314 176 290C174 276 168 268 158 264C130 262 122 244 132 230C126 210 136 200 150 196Z';
const TORN = 'M84 207C98 206 110 200 124 201C133 192 147 189 160 191C171 183 186 183 197 188C209 181 224 181 234 187C247 181 262 183 272 188C288 189 306 190 326 186C318 204 304 226 284 242C270 250 256 252 244 253L160 257C130 252 104 234 84 207Z';
const ORDER = '900 29px Pretendard, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif';
const DRAWS = [
  // 0 반죽: 걸쭉하고 반들반들하다. 가장자리가 조금 흘러내렸다
  c => { const at = seat(); add(c, around(at), at, { shape: k => { k.fill(p2(BODY)); k.lineWidth = 6; k.stroke(p2(BODY)); k.fill(p2('M70 206C84 236 112 244 136 246C168 262 214 256 246 240C276 236 294 214 306 192L200 150Z')); }, round: 12, puff: 16, dome: 8, emboss: 5, soft: 2, brown: .03, blot: .04, edge: .01, gloss: .95, pore: 0, toast: .1, drop: .4, lines: k => { for (const [x, y, r] of [[70, 126, 5], [86, 182, 8], [300, 170, 5], [152, 92, 7], [256, 90, 4], [350, 100, 4], [150, 214, 5], [112, 100, 3.6], [354, 200, 4], [118, 152, 4]]) { k.strokeStyle = '#d8d8d8'; k.lineWidth = 2.6; k.beginPath(); k.arc(x, y, r, 0, 7); k.stroke(); k.fillStyle = '#585858'; k.fill(); } } });
    if (FILLS[c.fi][3] !== 'wind') { const b = around({ ...at, k: .5 }); guestOr(c, at, 200, 150, () => filling(c, b, at, c.fi, 'M150 152C148 130 176 122 200 122C234 120 256 134 254 154C250 176 224 182 202 180C172 182 152 172 150 152Z', [202, 151, 46, 24], { keep: 1, puff: 12, drop: .35 }), .74); } },
  // 1 덜 익은
  c => { fish(c, seat(0, -6), { sad: 1, body: { round: 9, puff: 17, dome: 14, emboss: 4.5, brown: .14, blot: .17, edge: .05, gloss: .5, pore: .1 } }); warp(c, x => 36 * (x / 120) ** 2 - 11); },
  // 2 노릇한
  c => fish(c, seat()),
  // 3 바삭한
  c => fish(c, seat(-4, 0), { wing: 25, lace: 1, body: { brown: .54 } }),
  // 4 배 터진: 어두운 틈에서 속이 흘러내린다
  c => { const at = seat(-3, -12); fish(c, at, { wing: 18, lace: 1 }); const b = around(at, 20);
    add(c, b, at, { shape: k => { k.fill(p2(TORN)); k.lineWidth = 9; k.stroke(p2(TORN)); }, round: 4, puff: 11, brown: .56, blot: .2, edge: -.1, pore: 1, gloss: .1, drop: .6 });
    add(c, b, at, { shape: k => k.fill(p2(TORN)), round: 3, puff: 8, brown: .24, blot: .3, edge: -.24, pore: 1.2, gloss: .04, drop: 0, lines: k => { for (let i = 0; i < 80; i++) { k.fillStyle = i % 2 ? '#d4d4d4' : '#444'; k.beginPath(); k.arc(108 + pick(i) * 205, 156 + pick(i + 60) * 90, 2 + pick(i + 9) * 3.4, 0, 7); k.fill(); } } });
    sit(c, at, k => { k.save(); k.filter = 'none'; k.shadowColor = 'rgba(40,14,2,.9)'; k.shadowBlur = 9 * c.px; k.fillStyle = '#4A2008'; k.fill(p2('M136 212C164 196 254 194 280 208C277 230 266 244 248 248L160 250C146 242 138 228 136 212Z')); k.restore(); });
    guestOr(c, at, 208, 226, () => filling(c, b, at, c.fi, BURST, [208, 232, 70, 42], { big: 1.3, puff: 22, dome: 10, drop: .7 }), 1.5);
    if (FILLS[c.fi][3] === 'wind') sit(c, at, k => { k.fillStyle = '#7A4417'; k.fill(p2('M150 218C180 232 236 232 272 214C252 240 172 244 150 218Z')); for (const [col, w] of [[c.night ? '#4B5270' : '#A08A6C', 9], [c.night ? '#EEF2FF' : '#FFFFFF', 5]]) { k.strokeStyle = col; k.lineWidth = w; for (const d of ['M196 220C150 242 96 252 44 244C14 238 16 210 40 212C56 214 54 232 40 230', 'M214 226C176 268 120 284 66 274', 'M232 224C232 262 196 298 142 298C112 296 116 272 134 276C146 280 140 292 130 288']) k.stroke(p2(d)); } }); },
  // 5 쌍둥이: 등과 배가 한 반죽으로 붙었다
  c => { const a = seat(-10, -58, .5, -.03), b = seat(8, 23, .5, -.03, -1); for (const at of [a, b]) add(c, around(at, 26), at, { ...CRISP, shape: k => wing(k, 23), lines: bubbles(23), emboss: 5 }); add(c, [-120, -60, 240, 82], FREE, { ...CRISP, shape: k => { k.beginPath(); k.ellipse(0, -18, 92, 25, -.03, 0, 7); k.fill(); }, drop: 0, edge: -.05 });
    if (!guestKind(c)) for (const [x, y, k] of [[-92, -10, .4], [90, -18, .4]]) filling(c, [x - 60, y - 40, 120, 80], { x, y, k, r: 0, cx: 208, cy: 236 }, c.fi, BURST, [208, 236, 70, 42], { big: 1.5, puff: 26, drop: .6 });
    fish(c, a, { body: { brown: .52 } }); fish(c, b, { body: { brown: .48 } }); },
  // 6 눈 뜬
  c => fish(c, seat(), { wing: 9, noEye: 1, open: 27 }),
  // 7 헤엄치는: 김이 물결처럼 몸을 감는다
  c => { fish(c, seat(6, -32, .62, -.13), { wing: 9, noEye: 1, open: 23 }); warp(c, x => Math.sin(x / 44 + .5) * 8); if (c.burnt) return; const far = sheet(c.px); waves(far, 2, .55, 3); c.globalCompositeOperation = 'destination-over'; c.drawImage(far.canvas, ...BOX); c.globalCompositeOperation = 'source-over'; waves(c, 34, .96, 0); for (const [x, y, r] of [[-122, -38, 4], [-132, -56, 6], [-126, -78, 8.5], [-142, -104, 12]]) { const g = c.createRadialGradient(x - r * .4, y - r * .4, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(236,244,252,.62)'); g.addColorStop(.75, 'rgba(206,222,238,.5)'); g.addColorStop(1, 'rgba(255,255,255,.9)'); c.fillStyle = g; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); } },
  // 8 수염 난 잉어빵
  c => { const at = seat(10, -10, .68); whisker(c, at, ['M54 172C28 180 16 206 -6 216C-18 222 -26 236 -20 252'], 9); fish(c, at, { wing: 8, noEye: 1, open: 21, body: { brown: .55, gloss: .34, emboss: 9 } }); whisker(c, at, ['M46 160C22 146 -4 160 -22 150C-34 144 -46 150 -52 164', 'M58 174C44 190 24 196 14 216C8 228 -4 234 -14 230', 'M68 178C58 198 46 214 48 238C50 252 42 262 32 266'], 9); strands(c, around(at), at, [['M112 92C100 78 80 78 64 92', 11, 5]], { brown: .82 });
    sit(c, at, k => { k.translate(224, 158); k.rotate(-.07); k.shadowColor = 'rgba(40,16,4,.5)'; k.shadowBlur = 8 * c.px; k.shadowOffsetY = 3 * c.px; k.fillStyle = '#FFFDF4'; k.beginPath(); roundBox(k, -70, -29, 140, 58, 6); k.fill(); k.shadowColor = 'transparent'; k.strokeStyle = '#9F2B1C'; k.lineWidth = 4; k.beginPath(); roundBox(k, -64, -23, 128, 46, 3); k.stroke(); k.fillStyle = '#2B1E14'; k.font = ORDER; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('붕어 아님', 0, 2); k.fillStyle = '#B9BEC6'; k.beginPath(); roundBox(k, -14, -38, 28, 13, 3); k.fill(); k.fillStyle = '#7E858F'; k.beginPath(); roundBox(k, -14, -29, 28, 3, 1); k.fill(); }); },
  // 9 다리 난: 넥타이를 매고 가방을 들고 한 발을 내디뎠다
  c => { const at = seat(-10, -38, .6, -.05), b = around(at, 44), shoe = (x, y, r) => add(c, b, at, { round: 4, puff: 14, gloss: .9, drop: .4, shape: k => { k.save(); k.translate(x, y); k.rotate(r); k.fill(p2('M-40 12C-44 -4 -22 -8 -12 -12H14V12Z')); k.restore(); }, paint: k => { k.fillStyle = '#8A5230'; k.fillRect(0, 0, 500, 400); } });
    whisker(c, at, ['M62 180C48 192 40 206 42 224']); roll(c, b, at, 'M252 222C262 244 268 252 262 278', 22); shoe(264, 288, .12); roll(c, b, at, 'M186 226C176 246 160 252 158 270', 22); shoe(156, 280, -.16);
    fish(c, at, { wing: 7, noEye: 1, open: 21 }); whisker(c, at, ['M44 160C24 148 4 158 -12 150C-22 146 -32 152 -36 162', 'M56 174C42 190 26 194 18 210']); strands(c, around(at), at, [['M112 94C100 80 80 80 64 94', 11, 5]], { brown: .82 });
    add(c, b, at, { round: 5, puff: 12, gloss: .5, drop: .5, shape: k => { k.beginPath(); roundBox(k, 4, 246, 100, 64, 8); k.fill(); k.lineWidth = 7; k.stroke(p2('M36 246C36 228 72 228 72 246')); }, lines: k => { k.strokeStyle = '#4a4a4a'; k.lineWidth = 3; k.stroke(p2('M4 272H104')); }, paint: k => { k.fillStyle = '#74441F'; k.fillRect(-50, 0, 450, 400); k.fillStyle = '#E3B24A'; k.fillRect(47, 266, 14, 13); } });
    limb(c, b, at, [['M212 176C196 206 162 226 126 231C98 235 76 233 58 238', 27, 18], ['M58 238L53 240', 23, 22]], [214, 176, 186, 208]);
    cloth(c, b, at, 'M116 62C147 106 148 186 114 226L132 236C168 194 171 104 137 54Z', '#FFFDF6', { puff: 8, round: 3, lines: k => { k.strokeStyle = '#6e6e6e'; k.lineWidth = 2.6; k.stroke(p2('M127 58C158 106 158 188 124 230')); } });
    cloth(c, b, at, 'M116 210L132 206L138 222L122 228ZM122 228L137 222L152 262L138 282L118 266Z', '#B4321F', { puff: 6, lines: k => { k.strokeStyle = '#c8c8c8'; k.lineWidth = 4; for (const y of [238, 252, 266]) k.stroke(p2(`M112 ${y}L154 ${y - 13}`)); } }); for (const d of ['M150 176C160 188 164 200 164 214L132 219C134 204 140 190 150 176Z', 'M118 200C122 206 124 212 124 220L92 238C88 226 86 218 88 208C100 208 110 206 118 200Z']) cloth(c, b, at, d, '#FFFDF6', { puff: 7, round: 2.4, drop: .55 });
  },
  // 10 사장님: 앞치마를 두르고 집게로 작은 붕어빵을 집었다
  c => { const at = seat(28, -22, .55, .62), b = around(at, 50);
    for (const [x, y] of [[226, 236], [268, 214]]) { const [X, Y] = onSeat(at, x, y); roll(c, [X - 30, Y - 12, 60, 60], FREE, `M${X} ${Y}C${X + 1} ${Y + 12} ${X - 2} ${Y + 20} ${X - 2} ${Y + 30}`, 13); add(c, [X - 34, Y + 10, 60, 40], FREE, { round: 2.4, puff: 8, gloss: .5, drop: .4, shape: k => k.fill(p2(`M${X - 24} ${Y + 40}C${X - 25} ${Y + 31} ${X - 14} ${Y + 29} ${X - 9} ${Y + 26}H${X + 6}V${Y + 40}Z`)), paint: k => { k.fillStyle = '#F3EFE4'; k.fillRect(-300, -300, 900, 900); } }); }
    fish(c, at, { wing: 7, noEye: 1, open: 22, mouth: [78, 192, -.62] }); { const [x, y] = onSeat(at, 88, 170), w = [x - 50, y - 40, 100, 80]; strands(c, w, FREE, [[`M${x + 1} ${y}C${x - 7} ${y - 7} ${x - 17} ${y - 4} ${x - 23} ${y + 3}C${x - 27} ${y + 7} ${x - 32} ${y + 4} ${x - 31} ${y - 1}`, 8, 2], [`M${x - 1} ${y}C${x + 7} ${y - 7} ${x + 17} ${y - 4} ${x + 23} ${y + 3}C${x + 27} ${y + 7} ${x + 32} ${y + 4} ${x + 31} ${y - 1}`, 8, 2]], { brown: .84, puff: 6 }); }
    cloth(c, b, at, 'M128 228C126 192 130 158 146 138C170 128 192 140 208 150C238 154 266 160 284 176C280 212 258 246 222 260C186 268 150 256 128 228Z', '#2E6B56', { drop: .5, puff: 9, lines: k => { k.strokeStyle = '#4a4a4a'; k.lineWidth = 3.4; k.stroke(p2('M190 186C208 180 232 182 246 192L232 228C212 230 196 222 184 212Z')); k.setLineDash([5, 5]); k.strokeStyle = '#dadada'; k.lineWidth = 2.6; k.stroke(p2('M136 226C134 194 138 164 150 146C172 138 192 148 206 158C234 162 258 168 276 180C270 210 252 238 220 252C190 258 158 248 136 226Z')); k.setLineDash([]); k.strokeStyle = '#ababab'; k.lineWidth = 9; for (const d of ['M160 150C154 180 150 206 150 236', 'M268 184C258 208 244 228 226 244']) k.stroke(p2(d)); } });
    for (const d of ['M146 140C132 116 130 90 141 66', 'M283 178C296 152 300 130 297 108']) roll(c, b, at, d, 8, { round: 2, puff: 4, gloss: .05, paint: k => { k.fillStyle = '#2E6B56'; k.fillRect(-300, -300, 1000, 1000); } });
    cloth(c, b, at, 'M28 138C32 110 68 68 126 54L137 76C110 84 90 96 74 112C62 124 46 134 28 138Z', '#FFFBF0', { puff: 9, round: 5, lines: k => { k.strokeStyle = '#6a6a6a'; k.lineWidth = 3; k.stroke(p2('M42 124C56 100 92 76 130 65')); }, print: k => { k.strokeStyle = '#4C7FA6'; k.lineWidth = 3.4; for (const d of ['M34 125C44 100 82 68 128 57', 'M34 133C50 129 62 118 74 106C90 91 110 81 135 73']) k.stroke(p2(d)); } }); cloth(c, b, at, 'M126 54L160 34L166 54L136 68ZM128 62L160 70L152 90L130 78Z', '#FFFBF0', { puff: 6 }); cloth(c, b, at, 'M120 58C124 50 138 50 142 58C146 68 138 78 130 77C122 76 117 66 120 58Z', '#FFFBF0', { puff: 8, round: 4 });
    const [hx, hy] = onSeat(at, 176, 206), steel = { round: 1.7, puff: 5, gloss: 1.3, drop: .5, shadow: [.3, .33, .4], paint: k => { k.fillStyle = '#A9B1BD'; k.fillRect(-300, -300, 900, 900); } }, arm = d => roll(c, [hx - 140, hy - 40, 176, 110], FREE, d, 6.4, steel);
    fish(c, seat(hx - 121, hy + 31, .19, -.16), { wing: 9 }); arm(`M${hx + 4} ${hy + 1}C${hx - 30} ${hy + 22} ${hx - 66} ${hy + 44} ${hx - 103} ${hy + 37}`); arm(`M${hx + 6} ${hy - 6}C${hx - 34} ${hy - 8} ${hx - 72} ${hy} ${hx - 103} ${hy + 20}`);
    add(c, [hx - 16, hy - 18, 36, 34], FREE, { ...steel, shape: k => { k.beginPath(); k.arc(hx + 4, hy - 3, 7, 0, 7); k.fill(); } }); limb(c, [hx - 40, hy - 70, 120, 110], FREE, [[`M${hx + 50} ${hy - 34}C${hx + 32} ${hy - 28} ${hx + 14} ${hy - 14} ${hx - 3} ${hy - 2}`, 21, 13], [`M${hx - 4} ${hy - 2}L${hx - 7} ${hy}`, 17, 16]], [hx + 48, hy - 36, hx + 24, hy - 22]); },
  // 11 이무기빵. 몸이 오른쪽 끝으로 나가서 꼬리가 왼쪽 끝에서 들어온다
  c => { const W = BOX, tail = tube([[-236, 84], [-204, 68], [-166, 64], [-130, 76], [-98, 84]], t => 60 - 42 * t), body = tube([[-138, -22], [-100, -26], [-62, -35], [-20, -56], [28, -61], [74, -36], [114, -3], [156, -1], [198, -24], [240, -46]], t => 92 - 26 * t);
    long(c, W, tail, 7, [-98, 84, .2, .32]); long(c, W, body, 9);
    const at = { x: -112, y: -26, k: .6, r: .04, cx: 150, cy: 150 }, b = around(at, 40); add(c, b, at, { ...CRISP, shape: k => { k.lineWidth = 13; k.stroke(p2(HEAD)); k.clearRect(112, 72, 200, 156); } }); add(c, b, at, { ...GOLD, drop: .3, shape: k => k.fill(p2(HEAD)), lines: headLines }); openEye(c, at, 22); whisker(c, at, ['M46 160C28 150 8 156 -4 148', 'M56 174C42 186 34 200 36 218'], 8); },
  // 12 용빵. 오늘의 속으로 빚은 여의주를 물었다
  c => shrink(c, .86, 14, -11, () => { const W = [-228, -166, 456, 304], q = tube([[-104, -44], [-70, -56], [-26, -94], [40, -106], [104, -78], [112, -22], [58, 14], [-12, 26], [-62, 50], [-42, 84], [26, 92], [92, 84], [146, 60]], t => t < .12 ? 58 + 50 * t : 66 - 50 * (t - .1));
    const leg = (x, y, s) => { roll(c, W, FREE, `M${x} ${y}C${x + 4 * s} ${y + 14} ${x + 18 * s} ${y + 16} ${x + 16 * s} ${y + 30}`, 18, { round: 3, puff: 9, brown: .6 }); strands(c, W, FREE, [-13, -2, 10].map(d => [`M${x + 16 * s} ${y + 28}Q${x + 16 * s + d * .7} ${y + 36} ${x + 16 * s + d * 1.35} ${y + 41 + (d === -2 ? 4 : 0)}`, 9, 3]), { brown: .7 }); };
    leg(74, 22, 1); leg(-46, -52, 1);
    long(c, W, q, 9, [146, 60, -.4, .36], { round: 7, puff: 20, dome: 6, emboss: 4.8, brown: .56, gloss: .26 }); leg(-34, 58, -1); leg(96, -44, 1);
    const at = { x: -96, y: -50, k: .6, r: .02, cx: 150, cy: 150 }, b = around(at, 64);
    strands(c, b, at, [[-1.18, 74, 26], [-.86, 92, 26], [-.56, 82, 26], [-.26, 104, 28], [.04, 84, 26], [.34, 100, 28], [.64, 80, 26], [.94, 92, 24], [1.24, 66, 22]].map(([a, l, w]) => { const x = 146 + Math.cos(a) * 26, y = 150 + Math.sin(a) * 74, X = x + Math.cos(a * .55 - .1) * l, Y = y + Math.sin(a * .55 - .1) * l; return [`M${x} ${y}Q${(x + X) / 2 + 8} ${(y + Y) / 2 - 18} ${X} ${Y - 6}`, w, 2]; }), { brown: .76, blot: .16, gloss: .2, puff: 10, round: 4 });
    strands(c, b, at, [['M118 72C104 40 112 12 146 -20', 18, 4], ['M112 36C122 22 136 18 148 22', 11, 3], ['M150 74C150 44 172 20 206 6', 18, 4], ['M158 44C172 34 186 36 196 46', 11, 3]], { brown: .84, blot: .08, puff: 9, round: 3.4 });
    sit(c, at, k => { k.fillStyle = '#4A1E08'; k.beginPath(); k.ellipse(62, 164, 40, 36, 0, 0, 7); k.fill(); }); orb(c, onSeat(at, 14, 164), 22); add(c, b, at, { ...CRISP, shape: k => { k.lineWidth = 12; k.stroke(p2(HEADO)); gape(k); k.clearRect(116, 0, 200, 300); } }); add(c, b, at, { ...GOLD, brown: .55, shape: k => k.fill(p2(HEADO)), lines: k => { headLines(k, 0); jaws(k); } }); openEye(c, at, 21); strands(c, b, at, [['M118 100C102 80 78 78 58 94', 15, 5]], { brown: .86 }); whisker(c, at, ['M56 150C34 122 6 108 -18 120C-32 128 -34 146 -22 150', 'M70 186C54 210 46 234 56 262C64 282 82 284 86 270'], 9); }),
  // 13 달을 문 붕어빵
  c => { const mx = -118, my = -14, r = 58, nt = c.night, at = seat(48, -28, .68, -.1); { const g = c.createRadialGradient(mx, my, r * .8, mx, my, r * 1.5); g.addColorStop(0, 'rgba(255,240,196,.55)'); g.addColorStop(1, 'rgba(255,240,196,0)'); c.fillStyle = g; c.fillRect(mx - 100, my - 100, 200, 200); }
    sit(c, at, k => { k.fillStyle = '#4A1E08'; k.beginPath(); k.ellipse(62, 164, 40, 40, 0, 0, 7); k.fill(); }); c.night = 0;
    add(c, [mx - 74, my - 74, 148, 148], FREE, { round: 13, puff: 22, dome: 16, emboss: 7, soft: 1.8, brown: .12, blot: .15, edge: -.08, gloss: .2, drop: .35, shadow: [.78, .66, .5], shape: k => { k.beginPath(); k.arc(mx, my, r, 0, 7); k.fill(); }, lines: k => { k.lineWidth = 3; k.strokeStyle = '#6a6a6a'; for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.2832; k.beginPath(); k.moveTo(mx + Math.cos(a) * r * .84, my + Math.sin(a) * r * .84); k.lineTo(mx + Math.cos(a) * r * .97, my + Math.sin(a) * r * .97); k.stroke(); } for (const [x, y, q] of [[-24, -20, 13], [10, -30, 7], [-12, 12, 15], [-38, 14, 6], [6, 36, 6]]) { k.fillStyle = '#cfcfcf'; k.beginPath(); k.arc(mx + x, my + y, q + 3, 0, 7); k.fill(); k.fillStyle = '#3c3c3c'; k.beginPath(); k.arc(mx + x, my + y, q, 0, 7); k.fill(); } } });
    if (c.burnt) { const v = c.canvas, u = c.under = makeCanvas(v.width, v.height); u.getContext('2d').drawImage(v, 0, 0); c.clearRect(...BOX); }
    c.night = nt; c.moon = 1; add(c, around(at, 10), at, { ...CRISP, shape: k => { wing(k, 8); k.lineWidth = 15; k.stroke(p2(BITE)); gape(k); } }); fish(c, at, { noEye: 1, open: 22, mouth: 0, body: { shape: k => k.fill(p2(BITE)), lines: k => { fishLines(k, { noEye: 1, mouth: 0 }); jaws(k); } } }); c.moon = 0; for (const [x, y, q] of [[-72, 34, 3], [-80, 46, 2], [-62, 44, 2.2], [-70, -76, 2.2]]) { c.fillStyle = '#F6DFA6'; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } },
  // 14 별자리. 별을 이은 선 안에 노릇한 은하수가 비늘처럼 흐른다
  c => { if (c.burnt) { const at = seat(); fish(c, at, { wing: 6, mouth: 0, noEye: 1 }); c.top = k => sit(k, at, q => { q.strokeStyle = 'rgba(214,220,244,.5)'; q.lineWidth = 2; for (const l of STARS.lines) { q.beginPath(); l.forEach((i, j) => q[j ? 'lineTo' : 'moveTo'](...STARS.at[i])); q.stroke(); } STARS.at.forEach(([x, y], i) => { q.fillStyle = i % 3 ? 'rgba(220,226,248,.62)' : '#FFE9B8'; q.beginPath(); q.arc(x, y, i % 3 ? 3 : 4.6, 0, 7); q.fill(); }); q.strokeStyle = 'rgba(214,220,244,.8)'; q.lineWidth = 4; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(82, 128 - 10 * s); q.lineTo(102, 128 + 10 * s); q.stroke(); } }); return; }
    const at = seat(0, -12, .92), edge = new Path2D(); STARS.lines[0].forEach((i, j) => edge[j ? 'lineTo' : 'moveTo'](...STARS.at[i]));
    const s = (x, y, r, a = 1) => { const [X, Y] = onSeat(at, x, y), g = c.createRadialGradient(X, Y, 0, X, Y, r * 4.6); g.addColorStop(0, `rgba(255,232,178,${.8 * a})`); g.addColorStop(.3, `rgba(255,196,110,${.28 * a})`); g.addColorStop(1, 'rgba(255,196,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 4.6, 0, 7); c.fill(); c.fillStyle = `rgba(255,251,238,${a})`; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); if (r > 3.4) { c.strokeStyle = `rgba(255,246,220,${.75 * a})`; c.lineWidth = .9; c.beginPath(); c.moveTo(X - r * 3.4, Y); c.lineTo(X + r * 3.4, Y); c.moveTo(X, Y - r * 3.4); c.lineTo(X, Y + r * 3.4); c.stroke(); } };
    sit(c, at, k => { k.save(); k.clip(edge); const bg = k.createLinearGradient(30, 60, 380, 240); bg.addColorStop(0, 'rgba(255,196,104,.4)'); bg.addColorStop(.6, 'rgba(236,150,60,.34)'); bg.addColorStop(1, 'rgba(255,206,130,.4)'); k.fillStyle = bg; k.fillRect(0, 0, 400, 300); for (let i = 0; i < 70; i++) { const x = 30 + pick(i) * 350, y = 40 + pick(i + 200) * 210, r = 14 + pick(i + 400) * 34, g = k.createRadialGradient(x, y, 0, x, y, r), t = ['255,204,120', '236,150,70', '255,236,190', '150,150,220'][i % 4]; g.addColorStop(0, `rgba(${t},.2)`); g.addColorStop(1, `rgba(${t},0)`); k.fillStyle = g; k.fillRect(x - r, y - r, r * 2, r * 2); }
      k.strokeStyle = 'rgba(255,232,180,.3)'; k.lineWidth = 1.5; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = 146 + i * 18.5, y = 62 + j * 22 + (i % 2) * 11; if (x > 300) continue; k.beginPath(); k.ellipse(x, y, 16, 14, 0, -1.25, 1.25); k.stroke(); } for (let i = 0; i < 380; i++) { k.fillStyle = `rgba(255,246,222,${.25 + pick(i + 700) * .6})`; k.beginPath(); k.arc(30 + pick(i + 900) * 350, 34 + pick(i + 1500) * 220, .5 + pick(i) * .9, 0, 7); k.fill(); } k.restore(); k.strokeStyle = 'rgba(255,226,166,.34)'; k.lineWidth = 7; k.lineJoin = 'round'; k.stroke(edge); k.strokeStyle = 'rgba(255,240,206,.92)'; k.lineWidth = 1.5; for (const l of STARS.lines) { k.beginPath(); l.forEach((i, j) => k[j ? 'lineTo' : 'moveTo'](...STARS.at[i])); k.stroke(); } });
    STARS.at.forEach(([x, y], i) => s(x, y, [4, 1.7, 2.5, 1.9, 3.5][i % 5])); s(...EYE, 6); },
  // 15 겉은 +2와 똑같다
  c => fish(c, seat()),
];
const STARS = { at: [[32, 154], [66, 96], [126, 64], [164, 34], [214, 29], [246, 61], [309, 114], [344, 80], [379, 58], [371, 122], [371, 176], [380, 239], [342, 214], [309, 187], [272, 218], [241, 233], [218, 254], [196, 241], [142, 239], [122, 250], [106, 231], [60, 200], [150, 150], [172, 152], [214, 160], [204, 192], [68, 160], [322, 150]], lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 0], [2, 22, 20], [23, 24, 25, 23], [6, 27, 13], [0, 26]] };
// 벌린 입: 두 턱 사이를 비우고, 입가를 도톰하게 올린다
const gape = k => { k.globalCompositeOperation = 'destination-out'; k.fill(p2(GAPE)); k.globalCompositeOperation = 'source-over'; };
const jaws = k => { k.strokeStyle = '#d6d6d6'; k.lineWidth = 9; k.stroke(p2('M84 160C68 146 48 134 20 129')); k.stroke(p2('M84 173C70 184 52 192 28 197')); k.strokeStyle = '#4c4c4c'; k.lineWidth = 3; k.stroke(p2('M94 158C76 140 52 126 24 119')); k.stroke(p2('M94 175C78 192 56 200 34 205')); };
// 김이 만든 물결. y는 물마루의 높이, a는 진하기. 양 끝은 흐려진다
function waves(c, y, a, shift) { const crest = x => y + Math.sin(x / 25 + shift) * 7 + Math.sin(x / 61 + shift) * 4, side = x => clamp((203 - Math.abs(x)) / 42), z = 2 / c.px;
  for (let x = -205; x < 205; x += z) { const h = crest(x), g = c.createLinearGradient(0, h, 0, h + 74); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.16, `rgba(250,252,255,${a * .92})`); g.addColorStop(.5, `rgba(203,218,232,${a * .66})`); g.addColorStop(1, 'rgba(203,218,232,0)'); c.globalAlpha = side(x); c.fillStyle = g; c.fillRect(x, h, z, 74); }
  for (const [off, w, runs] of [[0, 4.4, [[-198, 198]]], [15, 2.8, [[-150, -84], [-52, 22], [60, 132]]], [29, 2.2, [[-112, -60], [4, 58], [112, 158]]]]) for (const [x0, x1] of runs) { const up = [], down = [], g = c.createLinearGradient(-205, 0, 205, 0); for (const [q, v] of [[0, 0], [.1, 1], [.9, 1], [1, 0]]) g.addColorStop(q, `rgba(255,255,255,${v})`); for (let x = x0; x <= x1; x += 2) { const e = Math.min(1, (x - x0) / 22, (x1 - x) / 22), h = w * e / 2 + .15, m = crest(x) + off; up.push([x, m - h]); down.unshift([x, m + h]); } c.globalAlpha = Math.min(1, a * 1.1); c.fillStyle = g; c.beginPath(); [...up, ...down].forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.fill(); } c.globalAlpha = 1; }
// 여의주: 오늘의 속을 동그랗게 빚었다
function orb(c, [x, y], r) { const kind = FILLS[c.fi][3], at = { x, y, k: r / 40, r: 0, cx: 0, cy: 0 }, b = [x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8], round = 'M-40 0A40 40 0 1 1 40 0A40 40 0 1 1 -40 0Z';
  const g = c.createRadialGradient(x, y, r * .6, x, y, r * 2.2); g.addColorStop(0, FILLS[c.fi][1] + 'aa'); g.addColorStop(1, FILLS[c.fi][1] + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, 7); c.fill();
  if (BITS[kind](0, 0, 1, 1, [0, 0, 0, []]).length && kind !== 'wind') filling(c, b, at, c.fi, round, [0, 0, 34, 34], { keep: 1, round: 12, puff: 26 }); else add(c, b, at, { round: 12, puff: 26, gloss: .8, drop: .4, shape: k => k.fill(p2(round)), paint: k => { k.fillStyle = FILLS[c.fi][1]; k.fillRect(-60, -60, 120, 120); } });
  if (kind === 'tofu') sit(c, at, k => { k.fillStyle = '#1E3A2A'; for (const e of [-12, 12]) { k.beginPath(); k.arc(e, -2, 5, 0, 7); k.fill(); } }); }
// 두부와 산삼은 덩이 대신 직접 나온다. 빈속은 아무것도 없다
const guestKind = c => ['tofu', 'ginseng', 'wind'].includes(FILLS[c.fi][3]);
function guestOr(c, at, x, y, f, k = 1) { const kind = FILLS[c.fi][3]; if (kind === 'tofu' || kind === 'ginseng') sit(c, at, q => { q.shadowColor = 'rgba(40,16,4,.5)'; q.shadowBlur = 8 * c.px; guest(q, kind, x, y - (kind === 'ginseng' ? 0 : 0), k); }); else f(); }

const bigForms = new Map(), smallForms = new Map();
// 단계 n의 그림 한 장. {img, eyes, px}. 한 번 구운 그림은 기억해 둔다
function form(n, fi, px, night, burnt) {
  const box = px > 1 ? bigForms : smallForms, key = [n, fi, px.toFixed(3), +!!night, +!!burnt].join(); let v = box.get(key); if (v) { box.delete(key); box.set(key, v); return v; }
  if (burnt) { const c = sheet(px); c.fi = fi; c.night = night; c.burnt = 1; if (n === 7 || n > 12) DRAWS[n](c); const a = n === 7 || n > 12 ? { img: c.canvas, eyes: c.eyes } : form(n, fi, px, night), img = char(a.img), k = img.getContext('2d'); if (c.under) { k.globalCompositeOperation = 'destination-over'; k.drawImage(c.under, 0, 0); k.globalCompositeOperation = 'source-over'; } if (c.top) { k.setTransform(px, 0, 0, px, -BOX[0] * px, -BOX[1] * px); c.top(k); k.setTransform(1, 0, 0, 1, 0, 0); } v = { img, eyes: a.eyes, px }; }
  else { const c = sheet(px); c.fi = fi; c.night = night; DRAWS[n](c); v = { img: c.canvas, eyes: c.eyes, px, n }; }
  if (box.size >= (px > 1 ? 14 : 110)) box.delete(box.keys().next().value); box.set(key, v); return v;
}
