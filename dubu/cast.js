// 등장인물. 두부, 냉장고, 국자, 서랍, 열쇠, 불, 접시, 와사비, 포크, 글자판.
'use strict';
const SKIN = ['plain', 'bean', 'fried', 'frozen', 'pouch'], SKIN_NAME = ['두부', '검은콩 두부', '부침 두부', '얼린 두부', '유부'];
const eye = (x, y, r = 1.7, c = K.edge) => { oval(x, y, r); fill(c); };
const lid = (x, y, r, up, w = 1.6, c = K.edge) => { g.beginPath(); g.arc(x, y + (up ? r * .6 : -r * .3), r, up ? Math.PI * 1.12 : Math.PI * .12, up ? Math.PI * 1.88 : Math.PI * .88); line(w, c); };

// 두부. x, y는 판정 네모(16×16)의 왼쪽 위. 그림은 20×20으로 조금 크다
function tofu(x, y, { sx = 1, sy = 1, lean = 0, dir = 1, mood = '', skin = 'plain', flip = false, upset = false, alpha = 1, w = 2 } = {}) {
  g.save(); g.globalAlpha *= alpha; g.translate(x + 8, flip ? y : y + 16); if (flip) g.scale(1, -1);
  g.transform(1, 0, lean, 1, 0, 0); g.scale(sx, sy);
  const body = () => skin === 'pouch' ? (g.beginPath(), g.moveTo(-9, 0), g.quadraticCurveTo(-12, -9, -7.5, -17), g.quadraticCurveTo(-3, -19, 0, -17.5), g.quadraticCurveTo(3, -19, 7.5, -17), g.quadraticCurveTo(12, -9, 9, 0), g.quadraticCurveTo(0, 1, -9, 0), g.closePath()) : rr(-10, -20, 20, 20, 3.4);
  body(); fill({ plain: K.tofu, bean: '#DCD9CC', fried: '#FFF6DC', frozen: '#E6F1EE', pouch: '#E6B95C' }[skin]);
  g.save(); body(); g.clip();
  if (skin === 'plain') { g.fillStyle = '#DDE7D3'; g.fillRect(-10, -4.6, 20, 5); g.fillStyle = '#EDF2E4'; g.fillRect(6.4, -20, 4, 16); }
  if (skin === 'bean') { g.fillStyle = '#C7C4B5'; g.fillRect(-10, -4.6, 20, 5); g.fillStyle = '#4A4744'; for (const [a, b, r] of [[-7, -17, 1.1], [1, -18, .8], [7, -15, 1.2], [-8, -8, .9], [-1, -5, 1.1], [6, -6, .8], [8, -10, .7], [-4, -2, .8], [3, -1.6, 1]]) { oval(a, b, r * 1.3, r); g.fill(); } }
  if (skin === 'fried') { g.fillStyle = '#E2A94A'; g.fillRect(-10, -20, 20, 4.4); g.fillRect(-10, -4.6, 20, 5); g.fillStyle = '#A9691F'; for (const a of [-7, -1.5, 4]) { g.fillRect(a, -19, 3, 1.5); g.fillRect(a + 1, -3.2, 3, 1.5); } }
  if (skin === 'frozen') { g.fillStyle = '#C3DAD5'; g.fillRect(-10, -4.6, 20, 5); g.fillStyle = '#9FBDB7'; for (const [a, b, r] of [[-7, -16, 1.3], [0, -17.4, 1], [6.6, -16, 1.5], [-7.6, -7, 1.5], [7.4, -7.5, 1.1], [-1, -5.4, 1.2]]) { oval(a, b, r * 1.2, r); g.fill(); } }
  if (skin === 'pouch') { g.fillStyle = '#C98F35'; g.fillRect(-12, -3.6, 24, 4); g.lineCap = 'round'; for (const a of [-4.5, 0, 4.5]) seg(a, -17, a * .7, -14.4, 1.2, '#A87222'); }
  g.restore(); body(); line(w, K.edge);
  if (skin === 'pouch') { g.lineCap = 'round'; seg(-6.6, -16.6, 6.6, -16.6, 2.6, K.edge); seg(-6, -16.6, 6, -16.6, 1.2, '#7CC49C'); }
  const q = upset ? -1 : 1, ey = upset ? -8 : -11.6, ex = dir * 2.1; g.lineCap = 'round';
  if (upset) { g.translate(0, ey * 2); g.scale(1, -1); }
  if (mood === 'x') for (const e of [-4.2, 4.2]) { seg(e - 1.9, ey - 1.9, e + 1.9, ey + 1.9, 1.7, K.edge); seg(e + 1.9, ey - 1.9, e - 1.9, ey + 1.9, 1.7, K.edge); }
  else if (mood === 'wow') { for (const e of [-4, 4]) { oval(e + ex * .5, ey - .6, 2.9); fill('#FFFFFF'); line(1.3, K.edge); eye(e + ex * .9, ey - .6, 1.1); } oval(ex * .7, ey + 5.4, 1.5, 1.9); fill(K.edge); }
  else if (mood === 'happy') { for (const e of [-4, 4]) lid(e + ex, ey, 2.3, true); g.beginPath(); g.arc(ex, ey + 2.4, 2, .3, 2.84); line(1.4, K.edge); }
  else if (mood === 'shut') for (const e of [-4, 4]) seg(e + ex - 2, ey, e + ex + 2, ey, 1.6, K.edge);
  else if (mood === 'worry') { for (const e of [-4, 4]) { eye(e + ex, ey, 1.7); seg(e + ex - 2 * Math.sign(e), ey - 4.4, e + ex + 1.6 * Math.sign(e), ey - 3.2, 1.3, K.edge); } }
  else for (const e of [-4, 4]) eye(e + ex, ey, 1.75);
  g.restore();
}
// 납작한 자국
function flat(x, y, { alpha = 1, skin = 'plain', w = 1.6, face = true } = {}) {
  g.save(); g.globalAlpha *= alpha; g.translate(x + 8, y);
  rr(-13, -6, 26, 6, 2.6); fill({ plain: K.tofu, bean: '#DCD9CC', fried: '#F1CB85', frozen: '#E6F1EE', pouch: '#E6B95C' }[skin]); line(w, K.edge);
  if (face) { g.lineCap = 'round'; for (const e of [-5, 5]) { seg(e - 1.5, -4.3, e + 1.5, -1.9, 1.2, K.edge); seg(e + 1.5, -4.3, e - 1.5, -1.9, 1.2, K.edge); } }
  g.restore();
}

// 냉장고. x, y는 문 칸의 왼쪽 아래. 몸통은 2×3칸이고 얼굴은 냉동실 문에 있다
function fridge(x, y, { door = 'open', open = 1, jig = 0, face = 'calm', look = 0, real = true, feet = 0, run = 0, cord = 'wall', tick = 0, shade = true } = {}) {
  const top = y - 60 + (feet ? -4 : 0); g.save();
  if (cord === 'wall') outlet(x + 27, top - 13, real, x + 32, top); if (cord === 'side') { rr(x - 26, top + 2, 10, 10, 2); fill(K.t1); line(1.3, K.soft); g.beginPath(); g.moveTo(x + 2, top + 14); g.bezierCurveTo(x - 6, top + 26, x - 18, top + 22, x - 21, top + 8); line(1.8); rr(x - 23.6, top + 4.4, 5.2, 5.2, 1.4); fill(K.ink); }
  g.translate(jig, 0);
  if (feet) { g.lineCap = 'round'; for (const [f, s] of [[8, 1], [31, -1]]) { const k = run ? Math.sin(tick * .55) * 5 * s : 0; g.beginPath(); g.moveTo(x + f, y - 6); g.quadraticCurveTo(x + f + k * .2, y - 2, x + f + k, y - Math.max(0, -k * s * .3)); line(3.2, K.ink); seg(x + f + k - 1, y - .6, x + f + k - 4.4, y - .6, 3.2, K.ink); } }
  else for (const f of [5, 29]) { rr(x + f, y - 3, 6, 4, 1); fill(K.ink); }
  const b = y - (feet ? 6 : 1.6), body = () => rr(x, top, 39.4, b - top, 6.5);
  print(body, K.t3, 2.2);
  if (shade) { g.save(); body(); g.clip(); g.fillStyle = K.t4; g.globalAlpha = .55; g.fillRect(x + 33.5, top, 8, 70); g.globalAlpha = 1; screenDots(() => { g.beginPath(); g.rect(x + 28, top, 12, 70); }, 1); g.restore(); body(); line(2.2); }
  seg(x + 1, top + 20, x + 38.6, top + 20, 2);
  // 안쪽
  const ix = x + 2.4, iy = top + 22, iw = 17.6, ih = b - iy - 2.2, lit = door !== 'shut';
  if (door !== 'shut') {
    g.beginPath(); g.rect(ix, iy, iw, ih); fill(K.lit); line(1.6);
    { seg(ix + 1, iy + ih * .34, ix + iw - 1, iy + ih * .34, 1.3, K.t4); seg(ix + 1, iy + ih * .66, ix + iw - 1, iy + ih * .66, 1.3, K.t4); rr(ix + 3, iy + 4, 4.4, ih * .34 - 5, 1); fill(K.t4); rr(ix + 9.6, iy + 6, 5, ih * .34 - 7, 1); fill(K.t3); oval(ix + iw / 2, b - 5.4, 6, 1.5); fill(K.t3); line(1, K.t5); }
  }
  // 오른쪽 문짝에 붙은 쪽지: 두부 자리 비어 있음
  at(x + 29, iy + 12, () => { g.rotate(.07); rr(-5.2, -6, 10.4, 12, .8); fill(K.tofu); line(1.2, K.edge); rr(-2.6, -2.2, 5.2, 5.2, 1); line(1, K.edge); eye(-1, 0, .55); eye(1, 0, .55); oval(0, -5.6, 1.3); fill(K.green); });
  // 문짝
  const leaf = (x0, x1, skew) => { const p = () => poly([[x0, iy - 1], [x1, iy - 1 - skew], [x1, b - 1 + skew], [x0, b - 1]]); p(); fill(K.paper); line(2); };
  const grip = (hx, hy, h) => { rr(hx, hy, 3, h, 1.4); fill(K.ink); };
  if (door === 'shut') { leaf(x + 1, x + 20.6, 0); grip(x + 14.6, iy + 9, 12); }
  if (door === 'ajar') { leaf(x + 1 - 3, x + 14.6, 1); grip(x + 9.6, iy + 9, 12); }
  if (door === 'open') { leaf(x + 1, x - 6, 1.6); }
  if (door === 'rattle') { const k = open * 5; leaf(x + 1, x + 20.6 - k, k * .5); grip(x + 14.6 - k, iy + 9, 12); }
  if (door === 'in') { const k = 18 * (1 - open) + 3; leaf(x + 20.4, x + 20.4 - k, -1.6 * open); }
  if (door === 'swing') { const a = Math.PI * Math.min(1, open), r = 20 * (1 + Math.sin(a) * .5) * (open > 1 ? 1 + (2 - open) * 1.05 : 1.5), x1 = x + 1 + Math.cos(a) * r, sk = Math.sin(a) * 9 + (open > 1 ? (2 - open) * 9 : 0); leaf(x + 1, x1, sk); if (open < .5) grip(x1 - 6, iy + 9, 12); }
  // 얼굴
  const cx = x + 19.5 + look * 2, cy = top + 9.6; g.lineCap = 'round';
  if (!real) { for (const e of [-7, 7]) { oval(x + 19.5 + e, cy, 3.9); fill(K.tofu); line(1.4, K.edge); eye(x + 19.5 + e, cy + .2, 1.7); } g.beginPath(); g.arc(x + 19.5, cy + 4.4, 3.2, .35, 2.8); line(1.6); g.restore(); return lit; }
  const ball = (px, py, half) => { for (const e of [-7, 7]) { oval(cx + e, cy, 3.9); fill(K.tofu); line(1.4, K.edge); g.save(); oval(cx + e, cy, 3.9); g.clip(); eye(cx + e + px, cy + py, 1.7); if (half) { g.fillStyle = K.t3; g.fillRect(cx + e - 5, cy - 5, 10, 5 + half); seg(cx + e - 5, cy + half, cx + e + 5, cy + half, 1.6); } g.restore(); oval(cx + e, cy, 3.9); line(1.4, K.edge); } };
  if (face === 'calm') { ball(look * 1.8, .8, -1.2); seg(cx - 2.6, cy + 6.8, cx + 2.6, cy + 6.8, 1.6); }
  if (face === 'hold') { ball(2, -1.2, 0); g.beginPath(); g.moveTo(cx - 4, cy + 7); g.quadraticCurveTo(cx - 2, cy + 4.8, cx, cy + 7); g.quadraticCurveTo(cx + 2, cy + 9, cx + 4, cy + 7); line(1.6); g.beginPath(); g.moveTo(cx + 15, cy - 5); g.quadraticCurveTo(cx + 18, cy, cx + 15, cy + .6); g.quadraticCurveTo(cx + 12, cy, cx + 15, cy - 5); fill(K.tofu); line(1.1, K.edge); }
  if (face === 'whistle') { ball(1.6, -1.8, 0); oval(cx - 1, cy + 6.8, 1.7, 1.5); line(1.5); tune(cx, cy, (tick % 90) / 90); }
  if (face === 'scared') { ball(look * .6, 0, 0); oval(cx, cy + 7, 2, 1.6); fill(K.ink); }
  if (face === 'peek') { ball(-2.2, .4, 0); g.beginPath(); g.moveTo(cx - 2, cy + 6.4); g.quadraticCurveTo(cx + 1, cy + 8.4, cx + 4, cy + 6); line(1.6); }
  if (face === 'happy') { for (const e of [-7, 7]) lid(cx + e, cy, 3.6, true, 1.8, K.ink); g.beginPath(); g.arc(cx, cy + 4, 3.6, .25, 2.9); line(1.7); }
  g.restore(); return lit;
}
// 시치미 떼는 콧노래
const tune = (x, y, k, d = -1, s = 1) => at(x + d * (14 + k * 5), y - 3 - k * 8 * s, () => { g.scale(s, s); g.globalAlpha = 1 - k * k; oval(0, 4, 1.9, 1.5); fill(K.ink); seg(1.6, 4, 1.6, -3, 1.2); seg(1.6, -3, 4.4, -1.6, 1.4); });
function outlet(x, y, on, cx, cy) {                 // 콘센트와 코드. 진짜 냉장고는 언제나 꽂혀 있다
  rr(x - 5, y - 5, 10, 10, 2); fill(K.t1); line(1.3, K.soft);
  if (on) { g.beginPath(); g.moveTo(cx, cy + 1); g.bezierCurveTo(cx + 4, cy - 6, x + 6, y + 8, x, y + 1); line(1.8); rr(x - 2.6, y - 2.6, 5.2, 5.2, 1.4); fill(K.ink); }
  else { eye(x - 1.7, y, .9, K.soft); eye(x + 1.7, y, .9, K.soft); g.beginPath(); g.moveTo(cx - 6, cy + 1); g.bezierCurveTo(cx - 14, cy - 13, cx - 28, cy - 12, cx - 31, cy + 1); g.quadraticCurveTo(cx - 33, cy + 8, cx - 36.5, cy + 12); line(1.8); at(cx - 37, cy + 13, () => { g.rotate(.4); rr(-2.6, -2, 5.2, 5, 1.3); fill(K.ink); seg(-1.3, 3, -1.3, 6, 1.1); seg(1.3, 3, 1.3, 6, 1.1); }); }
}
// 왼쪽 벽의 들어온 문. lit이면 조금 열려 빛이 샌다
function entry(x, y, lit) {
  if (lit) glow(x + 20, y, 1);
  print(() => rr(x - 2.6, y - 42.4, 25.2, 43, 3.4), K.t2, 1.8, lit ? K.ink : K.soft, .8);
  if (lit) { g.beginPath(); g.rect(x + 1, y - 39, 18, 38.6); fill(K.lit); }
  poly(lit ? [[x + .4, y - 39], [x + 12, y - 41], [x + 12, y + 1.6], [x + .4, y]] : [[x + .4, y - 39.4], [x + 19.6, y - 39.4], [x + 19.6, y], [x + .4, y]]); fill(lit ? K.paper : K.t1); line(1.6, lit ? K.ink : K.soft);
  rr(lit ? x + 8 : x + 14.4, y - 24, 2.4, 9, 1.2); fill(lit ? K.ink : K.soft);
}

// 국자. cx는 가운데, y는 바닥, w는 너비. mood는 aim(노려봄), proud(뿌듯), sad(서운)
function ladle(cx, y, w, mood = 'aim', tilt = 0) {
  const h = Math.max(15, w * .44), hw = Math.max(4.4, w * .085), k = Math.min(1, w / 60); g.save(); g.translate(cx, y); g.rotate(tilt);
  print(() => rr(-hw / 2, -h - 290, hw, 294, 2), K.t4, 2); seg(-hw / 2 + 1.6, -h - 280, -hw / 2 + 1.6, -h - 2, 1, K.t1);
  const bowl = () => { g.beginPath(); g.moveTo(-w / 2, -h); g.bezierCurveTo(-w / 2, -h * .3, -w * .3, 0, 0, 0); g.bezierCurveTo(w * .3, 0, w / 2, -h * .3, w / 2, -h); g.closePath(); };
  print(bowl, K.t3, 2.4); g.save(); bowl(); g.clip(); screenDots(() => { g.beginPath(); g.ellipse(w * .32, -h * .3, w * .26, h * .9, .3, 0, 7); }, 2); g.beginPath(); g.ellipse(-w * .27, -h * .62, w * .05, h * .2, .5, 0, 7); fill(K.tofu); g.restore(); bowl(); line(2.4);
  oval(0, -h, w / 2, Math.max(2.4, w * .055)); fill(K.t2); line(2);
  const e = w * .15, ey = -h * .55; g.lineCap = 'round';
  if (mood === 'proud') { for (const q of [-e, e]) lid(q, ey, 3.4 * k + 1, true, 2, K.ink); g.beginPath(); g.arc(0, ey + 4 * k, 5 * k, .2, 2.94); g.closePath(); fill(K.tofu); line(1.7); for (const q of [-e * 1.9, e * 1.9]) { oval(q, ey + 4 * k, 3 * k, 1.6 * k); fill(K.t5); } }
  else { for (const q of [-e, e]) { oval(q, ey, 4.4 * k + .6, 4.8 * k + .6); fill(K.tofu); line(1.5, K.edge); eye(q, ey + (mood === 'sad' ? 0 : 2 * k), 2 * k + .4); if (mood === 'aim') seg(q - 5 * k * Math.sign(q) * -1, ey - 7 * k, q - 4 * k * Math.sign(q), ey - 4.4 * k, 1.9); } if (mood === 'sad') { g.beginPath(); g.arc(0, ey + 10 * k, 3.6 * k, 3.5, 5.9); line(1.7); } else seg(-3 * k, ey + 8 * k, 3 * k, ey + 8 * k, 1.8); }
  g.restore();
}
// 서랍. 손잡이가 입이다. out은 나온 정도(1이면 밟을 수 있다)
function drawer(x, y, w, { handle = true, out = 1, look = 0, away = false } = {}) {
  const a = out < .5; g.save();
  if (a) { rr(x + 2, y + 1.5, w - 4, 17, 2); fill(K.t1); line(1.4, K.t5); } else {
    g.translate(0, (1 - out) * -2); print(() => rr(x + .6, y, w - 1.2, 19.4, 2.6), K.t4, 2.2); rr(x + 1.8, y + 1.2, w - 3.6, 4.2, 1.4); fill(K.groundTop); rr(x + 4.4, y + 7, w - 8.8, 10, 1.6); fill(K.t2); line(1.4); }
  const c = x + w / 2, ink = a ? K.t5 : K.ink, py = y + (a ? 8 : 10); g.lineCap = 'round';
  for (const e of [-6.4, 6.4]) { oval(c + e, py, 2.3); fill(a ? K.t1 : K.tofu); line(1.1, a ? ink : K.edge); eye(c + e + (a || away ? 1.1 : look), py + (a || away ? -.9 : .3), 1, a ? ink : K.edge); }
  if (handle) { if (a) { g.beginPath(); g.moveTo(c - 4.6, py + 3.2); g.lineTo(c - 4.6, py + 5.2); g.lineTo(c + 4.6, py + 5.2); g.lineTo(c + 4.6, py + 3.2); line(2, ink); } else { rr(c - 6.6, py + 3, 13.2, 4.6, 2.2); fill(K.tofu); line(1.7, K.ink); seg(c - 3.6, py + 5.3, c + 3.6, py + 5.3, 1, K.t4); } }
  g.restore();
}
function keyMan(x, y, tick, sad = false) {          // 친절한 열쇠. x는 가운데, y는 바닥. 안 주워 가면 시무룩하다
  const b = Math.sin(tick * .05) * 1.4; g.save(); g.translate(x, y - 2 + b * .6); g.rotate(-.18 + Math.sin(tick * .035) * .08);
  print(() => { g.beginPath(); g.rect(-1.8, -9, 3.6, 9.4); }, K.t2, 1.7); print(() => { g.beginPath(); g.rect(1.6, -3.4, 3.6, 3); }, K.t2, 1.4);
  print(() => oval(0, -14, 6.8), K.tofu, 2, K.edge); g.lineCap = 'round'; if (sad) { for (const e of [-2.4, 2.4]) eye(e, -14.6, 1); g.beginPath(); g.arc(0, -9.4, 2.2, 3.7, 5.7); line(1.3, K.edge); } else { for (const e of [-2.4, 2.4]) lid(e, -14.8, 1.6, true, 1.3); g.beginPath(); g.arc(0, -13, 2.5, .2, 2.94); line(1.3, K.edge); } g.restore(); if (sad) return;
  g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI * (.1 + i * .2), r = 12 + (tick >> 4 & 1) * 1.6; seg(x + Math.cos(a) * r, y - 14 + Math.sin(a) * r, x + Math.cos(a) * (r + 3.4), y - 14 + Math.sin(a) * (r + 3.4), 1.5, K.green); }
}
function flames(front, y, tick) {                   // 왼쪽에서 밀려오는 불. front가 앞 끝. 위로는 혀처럼 솟고 앞은 날름거린다
  const wob = i => calm ? 0 : Math.sin(tick * .23 + i * 2.1) * 4, p = (back, h) => {
    const f = front - back, n = Math.max(1, Math.round((f + 40) / 34)), q = (f + 40) / n; g.beginPath(); g.moveTo(-40, y + 2); g.lineTo(-40, y - h * .62);
    for (let i = 0; i < n; i++) { const x = -40 + i * q, tip = y - h * (i % 2 ? .86 : 1.08) + wob(i), last = i === n - 1; g.bezierCurveTo(x + q * .1, y - h * .8, x + q * .5, y - h * .76, x + q * .5 + 5, tip); g.bezierCurveTo(x + q * .5 + 7, y - h * .72, x + q * .84, y - h * .7, x + q - (last ? 9 : 0), y - h * (last ? .56 : .6)); }
    for (const [k, d, j] of [[.44, 0, 1], [.27, 11, 0], [.16, 1, 1], [.05, 10, 0]]) g.quadraticCurveTo(f - d - (j ? 12 : 2), y - h * k - 3, f - d - (j ? 0 : 5) + (j ? Math.min(0, wob(k * 40)) * .5 : 0), y - h * k + 3); g.lineTo(f - 8, y + 2); g.closePath(); };
  danger(() => p(0, 72), 2.4); g.lineCap = 'round';
  for (let i = 0, x = front - 58; x > -20; x -= 34, i++) { const h = 24 + wob(i + 5); g.beginPath(); g.moveTo(x - 7, y); g.bezierCurveTo(x - 12, y - h * .5, x - 1, y - h * .55, x + 2, y - h); g.bezierCurveTo(x + 5, y - h * .6, x + 13, y - h * .45, x + 8, y); g.closePath(); fill(K.lit); line(1.5, K.edge); }
  for (const e of [-33, -20]) { oval(front + e, y - 29, 4.4, 5.2); fill('#FFFFFF'); line(1.5, K.edge); eye(front + e + 1.6, y - 28, 2.1); } g.beginPath(); g.arc(front - 26.5, y - 20, 5.2, .1, 3.04); g.closePath(); fill(K.edge);
}
// 진짜 포크: 빨강에 빗금. dir은 0 위, 1 아래, 2 왼쪽
function fork(x, y, len = 14, wide = 12, dir = 0, real = true, body = K.t2, neck = .16) {
  g.save(); g.translate(x, y); g.rotate([0, Math.PI, -Math.PI / 2][dir]);
  const w = wide / 2, t = wide * .245, gapY = -len * (neck + .3), p = () => {
    g.beginPath(); g.moveTo(-t * .75, 0); g.lineTo(-t * .75, -len * neck); g.quadraticCurveTo(-w, -len * (neck + .04), -w, gapY);
    for (const [a, b] of [[-w, -w + t], [-t / 2, t / 2], [w - t, w]]) { g.lineTo(a, -len + t * .7); g.lineTo((a + b) / 2, -len); g.lineTo(b, -len + t * .7); g.lineTo(b, gapY + (b < w ? len * .08 : 0)); if (b < w) g.lineTo(b + (wide - t * 3) / 2, gapY + len * .08); }
    g.quadraticCurveTo(w, -len * (neck + .04), t * .75, -len * neck); g.lineTo(t * .75, 0); g.closePath(); };
  if (real) danger(p, 1.3); else { p(); fill(body); line(1.3); } g.restore();
}
function wasabi(x, y, tick, used) {
  if (used) { g.beginPath(); g.ellipse(x, y - 1, 9, 2.2, 0, 0, 7); fill(K.green); line(1.3); return; }
  g.lineCap = 'round'; g.lineJoin = 'round'; const k = Math.sin(tick * .05) * 1.6;     // 엇갈린 화살표 모양 김
  for (const [wide, color] of [[4.6, K.edge], [2, K.tofu]]) for (const [d, yy] of [[1, -25], [-1, -33]]) { const m = x + k * d, e = m + 9 * d; g.beginPath(); g.moveTo(m - 9 * d, y + yy); g.lineTo(e, y + yy); g.moveTo(e - 4 * d, y + yy - 3); g.lineTo(e, y + yy); g.lineTo(e - 4 * d, y + yy + 3); line(wide, color); }
  print(() => { g.beginPath(); g.moveTo(x - 8, y); g.bezierCurveTo(x - 9, y - 7, x - 4, y - 8, x - 3, y - 10); g.bezierCurveTo(x - 1, y - 15, x + 4, y - 13, x + 2.4, y - 10.4); g.bezierCurveTo(x + 7, y - 8, x + 9, y - 5, x + 8, y); g.closePath(); }, K.green, 1.8); eye(x - 2.6, y - 5, 1.2, K.on); eye(x + 2.6, y - 5, 1.2, K.on); g.beginPath(); g.arc(x, y - 3.6, 1.7, .2, 2.94); line(1.1, K.on);
}
// 좌우가 바뀐 동안 머리 위에 도는 화살표 두 개
function swapMark(x, y, tick) { g.lineCap = g.lineJoin = 'round'; const k = Math.sin(tick * .12) * 2; for (const [wide, color] of [[4.4, K.edge], [1.9, K.tofu]]) for (const [d, yy] of [[1, 0], [-1, 6.4]]) { const m = x + k * d, e = m + 7 * d; g.beginPath(); g.moveTo(m - 7 * d, y + yy); g.lineTo(e, y + yy); g.moveTo(e - 3 * d, y + yy - 2.4); g.lineTo(e, y + yy); g.lineTo(e - 3 * d, y + yy + 2.4); line(wide, color); } }
function plateDish(x, y, squash = 0) {              // 용수철 위의 접시. x는 가운데, y는 윗면
  g.beginPath(); for (let i = 0; i <= 5; i++) { const yy = y + 7 + i * (2.7 - squash * 1.7); i ? g.lineTo(x + (i % 2 ? 5 : -5), yy) : g.moveTo(x - 5, yy); } line(1.8, K.soft);
  print(() => { g.beginPath(); g.moveTo(x - 21, y); g.lineTo(x + 21, y); g.quadraticCurveTo(x + 14, y + 7.4, x + 7, y + 7.4); g.lineTo(x - 7, y + 7.4); g.quadraticCurveTo(x - 14, y + 7.4, x - 21, y); g.closePath(); }, K.tofu, 2, K.ink); seg(x - 14, y + 3, x + 14, y + 3, 1.2, K.green);
}
function tile(ch, x, y, s, { mood = '', tilt = 0 } = {}) { // 매달린 글자판. x, y는 가운데
  g.save(); g.translate(x, y); g.rotate(tilt); const h = s / 2; print(() => rr(-h + .8, -h + .8, s - 1.6, s - 1.6, s * .1), K.tofu, Math.max(1.5, s * .055), K.edge, 1.4);
  if (mood) { g.lineCap = 'round'; const e = s * .15, ey = s * .345; if (mood === 'fall') for (const q of [-e, e]) { oval(q, ey, 2.6); fill('#FFFFFF'); line(1.1, K.edge); eye(q, ey + .8, 1.1); } else for (const q of [-e, e]) lid(q, ey, 2.2, true, 1.4); }
  const color = K.name === 'dark' ? '#2B6E4F' : K.green; letters(ch, 0, mood ? -s * .1 : 0, s * (mood ? .5 : .62), { color, rim: null, weight: .19, off: 0 }); g.restore();
}
function sign(x, y, rows, sub, wide) {              // 표지판. x는 가운데, y는 바닥
  const s = Math.max(13.5, 14.4 / zoom), h = rows.length * s * 1.22 + 9 + (sub ? s * 1.24 : 0); const top = y - 30 - h;
  print(() => { g.beginPath(); g.rect(x - 2, y - 34, 4, 34); }, K.t4, 1.8); print(() => rr(x - wide / 2, top, wide, h, 3), K.tofu, 2, K.ink); const c = K.name === 'dark' ? K.edge : K.ink;
  rows.forEach((r, i) => words(r, x, top + 5 + s * .9 + i * s * 1.22, { size: s, wide: 200, color: c }));
  if (sub) words(sub, x, top + h - 6, { size: 11, wide: 200, bold: 600, color: K.name === 'dark' ? '#5A6B5C' : K.soft });
  for (const d of [-1, 1]) eye(x + d * (wide / 2 - 4), top + 4.4, .9, c);
}
