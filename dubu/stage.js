// 무대. 부엌 배경, 밟는 곳, 방마다의 장치, 자국, 소리 글자를 차례로 찍는다.
'use strict';
const W = 320, H = 240;

// 부엌 네 곳. 흐리게 찍어 밟는 곳과 헷갈리지 않게 한다
const KITCHEN = [
  () => {                                           // 조리대: 창문, 양념 선반, 걸린 도마
    print(() => rr(196, 76, 62, 50, 3), K.t1, 1.4, K.t3, .8); seg(227, 77, 227, 126, 1.3, K.t3); seg(197, 101, 258, 101, 1.3, K.t3); g.beginPath(); g.moveTo(194, 74); g.quadraticCurveTo(206, 92, 194, 104); g.moveTo(260, 74); g.quadraticCurveTo(248, 92, 260, 104); line(1.4, K.t3);
    seg(120, 126, 180, 126, 3, K.t3); for (const [x, h, w] of [[124, 18, 10], [138, 24, 9], [151, 14, 12], [167, 20, 9]]) { rr(x, 125 - h, w, h, 2); fill(K.t1); line(1.3, K.t3); rr(x + 2, 122 - h, w - 4, 4, 1); fill(K.t3); }
    seg(20, 134, 60, 134, 2, K.t3); for (const [x, h] of [[28, 20], [42, 15], [54, 24]]) { seg(x, 134, x, 134 + 8, 1.3, K.t3); rr(x - 4, 141, 8, h * .5, 3); fill(K.t1); line(1.3, K.t3); }
  },
  () => {                                           // 가스레인지: 후드, 주전자, 냄비
    print(() => poly([[196, 40], [250, 40], [272, 84], [174, 84]]), K.t1, 1.4, K.t3, .8); seg(176, 78, 270, 78, 1.3, K.t3); for (let i = 0; i < 5; i++) seg(196 + i * 13, 60, 190 + i * 15, 76, 1.2, K.t2);
    seg(16, 120, 74, 120, 3, K.t3); rr(24, 100, 24, 19, 7); fill(K.t1); line(1.4, K.t3); arc(36, 100, 8, Math.PI, 0); line(1.6, K.t3); g.beginPath(); g.moveTo(48, 106); g.lineTo(55, 101); line(2, K.t3); rr(56, 106, 16, 13, 2); fill(K.t1); line(1.4, K.t3); seg(54, 106, 74, 106, 1.6, K.t3);
  },
  () => {                                           // 싱크대: 수도꼭지, 식기 건조대, 고무장갑
    g.beginPath(); g.moveTo(150, 122); g.lineTo(150, 92); g.quadraticCurveTo(150, 80, 162, 80); g.quadraticCurveTo(174, 80, 174, 92); line(6, K.t3); g.beginPath(); g.moveTo(150, 122); g.lineTo(150, 92); g.quadraticCurveTo(150, 80, 162, 80); g.quadraticCurveTo(174, 80, 174, 92); line(3.4, K.t1); seg(142, 124, 158, 124, 3, K.t3);
    seg(210, 128, 262, 128, 2.6, K.t3); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(216 + i * 9.6, 116, 3, 11, .16, 0, 7); fill(K.t1); line(1.3, K.t3); }
    for (const x of [40, 54]) { g.beginPath(); g.moveTo(x - 4, 84); g.lineTo(x - 4, 100); g.quadraticCurveTo(x - 6, 112, x, 112); g.quadraticCurveTo(x + 6, 112, x + 4, 100); g.lineTo(x + 4, 84); g.closePath(); fill(K.t1); line(1.3, K.t3); } seg(30, 83, 64, 83, 2, K.t3);
  },
  () => {                                           // 냉장고 앞: 벽시계, 달력, 화분
    oval(222, 102, 17); fill(K.t1); line(1.6, K.t3); seg(222, 102, 222, 91, 1.6, K.t3); seg(222, 102, 230, 105, 1.6, K.t3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; oval(222 + Math.cos(a) * 13, 102 + Math.sin(a) * 13, .8); fill(K.t3); }
    print(() => rr(40, 84, 34, 42, 2), K.t1, 1.4, K.t3, .8); g.fillStyle = K.t3; g.fillRect(40, 84, 34, 9); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.fillRect(44 + c * 5.6, 98 + r * 6.4, 3, 3);
    rr(118, 112, 16, 14, 2); fill(K.t1); line(1.3, K.t3); for (const [a, b] of [[-9, -15], [0, -20], [9, -14]]) { g.beginPath(); g.ellipse(126 + a * .6, 108 + b * .5, 3.4, 9, a * .05, 0, 7); fill(K.t1); line(1.3, K.t3); } seg(110, 127, 142, 127, 2.4, K.t3);
  },
];
function wallpaper(kind) {                          // 옛날 부엌 타일. 네 잎 무늬가 드문드문 있다
  g.fillStyle = K.paper; g.fillRect(-20, -20, W + 40, H + 40); g.strokeStyle = K.t1; g.lineWidth = 1.2; g.beginPath();
  for (let x = 0; x <= W; x += 32) { g.moveTo(x, -10); g.lineTo(x, 210); } for (let y = 8; y < 210; y += 32) { g.moveTo(-10, y); g.lineTo(W + 10, y); } g.stroke();
  for (let i = 0; i < 9; i++) { const cx = (i * 7 + kind * 3) % 10 * 32 + 16, cy = (i * 5 + kind) % 6 * 32 + 24; for (let a = 0; a < 4; a++) { g.beginPath(); g.ellipse(cx + Math.cos(a * Math.PI / 2 + .785) * 6.5, cy + Math.sin(a * Math.PI / 2 + .785) * 6.5, 6, 3, a * Math.PI / 2 + .785, 0, 7); fill(K.t1); } oval(cx, cy, 2); fill(K.t2); }
}

// 밟는 곳. 진하게 찍는다. 부엌마다 결이 다르다
function ground(rows, kind) {
  const on = (c, r) => c < 0 || c > 15 || r > 11 || (r >= 0 && rows[r] >> c & 1), cell = f => { for (let r = 0; r < 12; r++) for (let c = 0; c < 16; c++) if (rows[r] >> c & 1) f(c, r, c * T, r * T); };
  g.save(); g.translate(1.2, 1); g.beginPath(); cell((c, r, x, y) => g.rect(c ? x - .2 : -4, y - .2, c ? T + .4 : T + 4.2, T + .4)); fill(K.ground); g.restore();
  g.save(); g.beginPath(); cell((c, r, x, y) => g.rect(x, y, T + .1, T + .1)); g.clip(); g.strokeStyle = g.fillStyle = mix(K.ground, K.name === 'dark' ? K.paper : K.ink, .32);
  if (kind === 0) for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-5, 9 + i * 29); g.bezierCurveTo(90, 2 + i * 29, 170, 19 + i * 29, 330, 8 + i * 29); line(1.3, g.strokeStyle); }
  if (kind === 1) for (let x = 5; x < W; x += 10) { g.fillRect(x, -2, 1.6, H); }
  if (kind === 2) for (let y = 11; y < H; y += 10) for (let x = 5 + (y % 20 === 1 ? 5 : 0); x < W; x += 10) { oval(x, y, 1.5); g.fill(); }
  if (kind === 3) for (let y = 0; y < 12; y++) for (let x = y % 2; x < 16; x += 2) g.fillRect(x * T, y * T, T, T);
  g.restore();
  cell((c, r, x, y) => { if (!on(c, r - 1)) { g.fillStyle = K.groundTop; g.fillRect(x, y, T + .3, 4.6); } });
  g.beginPath(); cell((c, r, x, y) => { if (!on(c, r - 1)) { g.moveTo(x, y); g.lineTo(x + T, y); } if (!on(c, r + 1)) { g.moveTo(x, y + T); g.lineTo(x + T, y + T); } if (!on(c - 1, r)) { g.moveTo(x, y); g.lineTo(x, y + T); } if (!on(c + 1, r)) { g.moveTo(x + T, y); g.lineTo(x + T, y + T); } });
  g.lineCap = 'square'; line(2.2);
}
function pits(rows) {                               // 구멍. 아래로 갈수록 짙은 망점
  for (let c = 0; c < 16; c++) { if (rows[10] >> c & 1) continue; const x = c * T; g.fillStyle = K.t1; g.fillRect(x - .2, 201, T + .4, 40); for (const [y, h, d] of [[212, 10, 1], [222, 9, 2], [231, 12, 3]]) screenDots(() => { g.beginPath(); g.rect(x - .1, y, T + .2, h); }, d, K.t4); }
}

const base = {};                                    // 배경, 밟는 곳, 벽글은 바뀔 때만 다시 그린다. 바닥은 꺼지기 전과 뒤를 함께 둔다
function layer(key, draw, more = '', keep = 1, only = false) {
  const m = g.getTransform(), s = m.a, id = more + '|' + K.name + '|' + s.toFixed(3), list = base[key] ||= []; let c = list.find(q => q.id === id);
  if (!c) {
    c = list.length < keep ? document.createElement('canvas') : list.shift(); c.id = id; c.width = Math.ceil(W * s); c.height = Math.ceil(H * s); list.push(c);
    const was = g; g = c.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); draw(); g = was;
  }
  if (!only) g.drawImage(c, 0, 0, c.width / s, c.height / s);
}
const kindOf = room => room.kitchen === undefined ? Math.floor((room.n - 1) / 3) % 4 : room.kitchen;
const floorLayer = (rows, kind, only) => layer('ground', () => { pits(rows); ground(rows, kind); }, kind + ':' + rows.join(), 3, only);
const hole = (rows, [a, b], top) => rows.map((v, y) => { if (y >= top) for (let c = a; c <= b; c++) v &= ~(1 << c); return v; });
function warm(w) {                                  // 방에 들어올 때 꺼진 뒤의 바닥까지 미리 그려 둔다. 꺼지는 순간에 버벅이지 않는다
  const t = w.room.t, cut = t.crumble ? t.crumble.cells : t.wasabi ? t.wasabi.fall : null, rows = gridOf(w.room);
  const list = [rows]; if (cut) list.push(hole(rows, cut, 10)); if (w.trap && w.trap.k === 0) list.push(hole(rows, [w.trap.c, w.trap.c], w.trap.y + 1)); for (const r of list) floorLayer(r, kindOf(w.room), true);
}
function terrain(w) {                               // 지도에 있던 칸에서 꺼진 칸을 뺀다
  const rows = gridOf(w.room); for (let i = 0; i < w.gone.length; i += 4) { const [a, b, r0] = w.gone.slice(i, i + 3); for (let r = r0; r < 12; r++) for (let c = a; c <= b; c++) if (r0 >= 10 || r === r0) rows[r] &= ~(1 << c); }
  return rows;
}
function restY(rows, x, y) { const c = clamp(Math.floor((x + 8) / T), 0, 15); for (let r = clamp(Math.floor((y + 8) / T), 0, 11); r < 12; r++) if (rows[r] >> c & 1) return r * T; return 238; }

const sec = (w, t0) => t0 < 0 ? -1 : (w.n - t0) / 120;
const ease = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
let wonFor = 0; const missed = () => wonFor > .1;   // 한 번도 못 써먹은 함정은 두부가 들어간 뒤에 혼자 서운해한다
//                                     // 깬 뒤 지난 초. 두부가 들어가면 문이 닫힌다
const DOOR = (w, o) => fridge(w.dx, (w.dr + 1) * T, { face: 'calm', look: clamp((w.s.x - w.dx) / 120, -1, 1), tick: w.n, ...o, ...(w.end === 'win' && wonFor > .16 ? { door: 'shut', face: 'happy', jig: 0 } : null) });
// 냉장고 말고 다른 것은 장치마다 여기에 그린다. back은 두부 뒤, front는 두부 앞
const LOOK = {
  swing: {
    back(w) { const e = sec(w, w.touch), t = w.room.t.swing; g.beginPath(); g.ellipse(w.dx + 1, 203.4, 40, 7, 0, Math.PI, Math.PI * 1.5); g.setLineDash([]); line(1.6, K.t2); g.beginPath(); g.ellipse(w.dx + 1, 201.6, 41, 9, 0, Math.PI * .5, Math.PI); g.save(); g.beginPath(); g.rect(0, 201, W, 40); g.clip(); for (const k of [0, 3, 6]) { g.beginPath(); g.ellipse(w.dx + 1, 201, 41 - k, 13 - k * .7, 0, Math.PI * .5, Math.PI); line(k ? 1 : 1.8, K.groundTop); } g.restore();
      if (e < 0) DOOR(w, { door: 'shut' }); else if (e < t.wait) DOOR(w, { door: 'rattle', open: Math.abs(Math.sin(w.n * .42)) * (.35 + e), face: 'hold', jig: calm ? 0 : Math.sin(w.n * 1.7) * (.7 + e * 1.4) }); else if (e >= t.wait + t.sweep) DOOR(w, { door: 'swing', open: 2, face: w.end === 'win' ? 'happy' : 'whistle' }); },
    front(w) { const e = sec(w, w.touch), t = w.room.t.swing; if (e >= t.wait && e < t.wait + t.sweep) { const k = (e - t.wait) / t.sweep; DOOR(w, { door: 'swing', open: k < .25 ? k * 4 : 1 + (k - .25) / .75, face: 'whistle' }); } },
  },
  inward: { back(w) { const e = sec(w, w.touch), t = w.room.t.inward; DOOR(w, { door: e < t.wait ? 'shut' : 'in', open: ease((e - t.wait) / .14), face: w.end === 'win' ? 'happy' : e >= 0 && e < t.wait ? 'hold' : e >= t.wait ? 'calm' : 'calm', jig: !calm && e >= 0 && e < t.wait ? Math.sin(w.n * 1.7) * (1 + e * 1.6) : 0 }); } },
  ladle: {
    back(w, t, z) { const e = sec(w, z[0]), k = e >= 0 ? 1 : ease(sec(w, w.touch) / .4) * .7, x = (t.zone[0] + t.zone[1] + 1) * 10; g.save(); g.globalAlpha = .28 + k * .34; g.beginPath(); g.ellipse(x, 202.6, 34 + k * 5, 2.6, 0, 0, 7); fill(K.ink); g.restore(); if (w.touch >= 0 && e < 0 && !missed()) ladle(x, -8 + 28 * ease((sec(w, w.touch) - .1) / .3), 64, 'aim'); }, // 문에 닿으면 국자가 위에서 빼꼼 내려다본다
    front(w, t, z) { const miss = z[0] < 0 && missed(), e = miss ? wonFor - .1 : sec(w, z[0]); drop(w, e, t, (t.zone[0] + t.zone[1] + 1) * 10, 64 + 16 * clamp(e / t.delay, 0, 1), 200, miss ? -44 : 20, miss ? 'sad' : ''); },
  },
  shy: {
    back(w, t, z) { const s = w.s, moving = Math.abs(s.vx) > 1 || !s.ground, run = z[0] && (moving ? w.dx < t.far * T : z[1] > ticks(t.still)); const hx = w.room.door[0] * T + 26, tx = w.dx + 32, y0 = 118, y1 = 137;
      rr(hx - 5, y0 - 5, 10, 10, 2); fill(K.t1); line(1.3, K.soft); g.beginPath(); g.moveTo(hx, y0); g.bezierCurveTo(hx + 10, y0 + 12 + (tx - hx) * .1, tx - 18, y1 - 26 + (tx - hx) * .16, tx, y1); line(1.8); rr(hx - 2.6, y0 - 2.6, 5.2, 5.2, 1.4); fill(K.ink);
      const lean = !z[0] || calm ? 0 : moving ? (w.dx < t.far * T ? .11 : 0) : run ? -.07 : 0; g.save(); g.translate(w.dx + 20, 200); g.rotate(lean); g.translate(-w.dx - 20, -200 + (run && !moving && !calm ? -Math.abs(Math.sin(w.n * .13)) * 2.4 : 0));
      DOOR(w, { feet: 1, run, cord: '', face: w.end === 'win' ? 'happy' : !z[0] ? 'calm' : moving ? 'scared' : 'peek', look: moving && z[0] ? 1 : -1, jig: 0 }); g.restore();
      if (z[0] && moving && w.dx < t.far * T && !calm) for (let i = 0; i < 3; i++) seg(w.dx - 6 - i * 3, 160 + i * 13, w.dx - 16 - (w.n * 3 + i * 7) % 12, 160 + i * 13, 1.6, K.t5); },
  },
  signs: { back(w, t) {                             // 어디까지가 '여기'인지 국자가 바닥에 칠해 뒀다. 바닥이 꺼지면 표지판이 구멍에 걸린다
    const { slap, crumble } = w.room.t, c = w.z.crumble[0], e = (c < 0 ? (missed() ? wonFor - .1 : -1) : sec(w, c)) - (c < 0 ? 0 : crumble.crack), drop = e < 0 ? 0 : Math.min(31, 900 * e * e);
    zoneMark(slap.jump, true); if (e < 0) zoneMark(crumble.cells, false); sign(t.at[0] * T + 14, 200, ['여기서', '뛰세요!'], '국자 올림', 62);
    at(t.at[1] * T + 10, 170 + drop, () => { g.rotate(ease(e / .3) * .045 + (e > .18 && !calm ? Math.sin(e * 40) * .05 * Math.exp(-(e - .18) * 9) : 0)); sign(0, 30, ['여기는', '뛰지 마세요'], '국자 올림', 78); });
  } },
  slap: {
    back(w, t, z) {                                 // 두부가 뛰기를 기대하며 위에서 내려다본다. 안 뛰고 지나가면 서운해한다
      if (z[0] >= 0 || w.why === 'slap') return; const x = w.s.x, past = x > (t.hit[1] + 1) * T - 12, k = past ? 1 - ease((x - (t.hit[1] + 1) * T + 12) / 60) : ease((x - 30) / 26); if (k > .02) ladle((t.hit[0] + t.hit[1] + 1) * 10, -4 + 27 * k, 58, past ? 'sad' : 'aim');
    },
    front(w, t, z) { const e = sec(w, z[0]); if (e >= 0 || w.why === 'slap') drop(w, e, t, (t.hit[0] + t.hit[1] + 1) * 10, 100, 180, -48, w.why === 'slap' || e > t.delay ? 'proud' : 'aim'); },
  },
  crumble: { back(w, t, z) {
    const [a, b] = t.cells, x0 = a * T, x1 = (b + 1) * T, e = z[0] < 0 ? (missed() ? wonFor - .1 : -1) : sec(w, z[0]) - t.crack; if (!t.paper) { rubble(w, t.cells, z[0] < 0 && e >= 0 ? w.n - Math.round((e + t.crack) * 120) : z[0], t.crack); return; }
    if (e < 0) {                                    // 랩으로 덮은 바닥. 귀퉁이에 테이프가 있고 반짝거린다
      g.fillStyle = mix(K.ground, K.groundTop, .3); g.fillRect(x0 + 1.4, 204.6, x1 - x0 - 2.8, 36); g.lineCap = 'round'; for (const [dx, dy, n] of [[12, 216, 9], [20, 216, 6], [38, 226, 10]]) seg(x0 + dx, dy, x0 + dx + n, dy - n, 1.6, K.groundTop);
      for (const [x, r] of [[x0 + 1, -.6], [x1 - 1, .6]]) at(x, 203, () => { g.rotate(r); rr(-4.6, -2, 9.2, 4, .5); fill(K.t3); }); for (const [x, y, r] of [[x0 + 13, 189, 4.6], [x1 - 14, 192, 3.6]]) { const q = calm ? r : r * (.75 + Math.abs(Math.sin(w.n * .03 + x)) * .4); poly([[x, y - q], [x + q * .28, y - q * .28], [x + q, y], [x + q * .28, y + q * .28], [x, y + q], [x - q * .28, y + q * .28], [x - q, y], [x - q * .28, y - q * .28]]); fill(K.tofu); line(1.1, K.ink); }
    } else for (const [x, d] of [[x0, 1], [x1, -1]]) { const h = (x1 - x0) / 2, q = Math.min(1.45, ease(e / .22) * 1.45 + (calm ? 0 : Math.sin(e * 18) * .1 * Math.exp(-e * 5))); at(x, 201, () => { g.rotate(q * d); poly([[0, 0], [d * h, -1.4], [d * (h - 3), 1.6], [d * h, 4], [0, 4]]); fill(K.groundTop); line(1.5); }); }
  } },
  drawers: { back(w, t, z) {                        // 손잡이 없는 서랍이 쏙 들어가면 나머지도 일제히 모르는 척 콧노래를 부른다
    const sly = sec(w, z[t.fake]) - .14; t.list.forEach(([a, b, r, hold], i) => {
      const e = i === t.fake && z[i] < 0 && missed() ? wonFor : sec(w, z[i]), out = e < 0 ? 1 : e < hold ? 1 : 1 - clamp((e - hold) / .06, 0, 1), press = e >= 0 && e < hold;
      at(press && !calm ? Math.sin(w.n * 1.4) * .5 : 0, press ? .8 : 0, () => drawer(a * T, r * T, (b - a + 1) * T, { handle: i !== t.fake, out, away: sly > 0, look: press ? 0 : clamp((w.s.x + 8 - (a + b + 1) * 10) / 60, -1, 1) })); if (sly > 0) tune((a + b + 1) * 10 - 6, r * T - 8, (sly * 1.3 + i * .27) % 1, i % 2 ? -1 : 1, 1.75); }); } },
  key: {
    back(w, t, z) { DOOR(w, { door: z[0] < 0 ? 'ajar' : 'shut', face: w.end === 'win' ? 'happy' : z[0] < 0 ? 'calm' : 'whistle' }); if (z[0] < 0) { if (!missed()) glow(w.dx - 2, 200); keyMan(t.at * T + 10, 199, w.n, missed()); } },
    front(w, t, z) { const e = sec(w, z[0]) - t.delay; if (z[0] >= 0) { const x = w.dx + 9, k = ease(sec(w, z[0]) / .15); at(x + 5, 176, () => { g.scale(k, k); keyMan(0, 10, 0); }); if (e > -.15) flames(Math.max(-14, e * t.fire), 200, w.n); } },
  },
  water: {
    back(w, t) { const y = w.water === undefined ? 200 : Math.min(200, w.water), x = 252 + Math.sin(w.n * .02) * 2; at(x, y, () => { g.rotate(w.water < 200 && !calm ? Math.sin(w.n * .05) * .07 : 0); print(() => { g.beginPath(); g.moveTo(-15, -9); g.lineTo(15, -9); g.quadraticCurveTo(14, 1.6, 5, 1.6); g.lineTo(-5, 1.6); g.quadraticCurveTo(-14, 1.6, -15, -9); g.closePath(); }, K.tofu, 1.8); seg(-12, -5.6, 12, -5.6, 1.3, K.green); }); },
    front(w, t) {
      if (w.water === undefined || w.water > 238) return; const y = w.water, wave = x => y + (calm ? 0 : Math.sin(x * .06 + w.n * .045) * 1.5), p = () => { g.beginPath(); g.moveTo(-4, wave(0)); for (let x = 0; x <= W + 4; x += 8) g.lineTo(x, wave(x)); g.lineTo(W + 4, H + 4); g.lineTo(-4, H + 4); g.closePath(); };
      g.save(); g.globalAlpha = .42; p(); fill(K.t5); g.restore(); g.beginPath(); for (let x = -4; x <= W + 4; x += 8) x < 0 ? g.moveTo(x, wave(x)) : g.lineTo(x, wave(x)); line(2.2); g.lineCap = 'round';
      for (let i = 0; i < 16; i++) { const x = (i * 71 + 20) % 320, yy = y + 12 + (i * 37) % 110; if (yy < 232) { g.beginPath(); g.arc(x, yy, 5, Math.PI * .15, Math.PI * .85); line(1.3, K.t4); } }
      const s = w.s; if (pinned(w)) for (let i = 0; i < 4; i++) { const k = (w.n / 70 + i / 4) % 1; oval(s.x - 2 - k * 30, s.y + 4 - k * 4 - Math.max(0, k - .6) * 40, 1.6 + k * 1.6); fill(K.tofu); line(1.1, K.edge); }
    },
  },
  plate: { back(w, t) { for (let x = 13.4; x < W; x += 26.6) fork(x, -3, t.forks + 1, 19, 1, true, K.t2, .34); plateDish((t.at[0] + t.at[1] + 1) * 10, t.at[2] * T, clamp(1 - Math.abs(w.s.y - 78) / 20, 0, 1) * (w.s.vy < -300 ? 1 : 0) + (missed() ? Math.abs(Math.sin(wonFor * 14)) * Math.max(0, 1 - wonFor) : 0)); } },
  wasabi: { back(w, t, z) { t.at.forEach((c, i) => wasabi(c * T + 10, 200, w.n + i * 40, z[i] >= 0)); rubble(w, t.fall, z[0], t.crack); } },
  fakes: { back(w, t) { t.doors.forEach(([c, r], i) => { fridge(c * T, (r + 1) * T, { real: false, tick: w.n }); }); }, front(w, t) { const poke = ([c, r], len) => { g.save(); g.beginPath(); g.rect(0, 0, c * T + 13, H); g.clip(); fork(c * T + 12, r * T + 8, len, 16, 2); g.restore(); }; if (w.why === 'fake') poke(t.doors[w.hit || 0], 40); else if (missed() && !t.quiet) t.doors.forEach((q, i) => { const k = Math.sin(clamp((wonFor - .15 - i * .16) / .3, 0, 1) * Math.PI); if (k > .05) poke(q, 40 * k); }); } },
  picture: { back(w, t) { const [a, b] = t.cells, x = a * T, ww = (b - a + 1) * T; g.fillStyle = K.paper; g.fillRect(x + 1, 177, ww - 2, 22); for (let i = 0; i < 4; i++) fork(x + 9 + i * (ww - 18) / 3, 200, 18, 13, 0, false, K.steel); } }, // 뒤의 타일 줄이 비치지 않는다. 그림이라서다
  fork: { back(w, t) { fork(t.at * T + 10, 200, 15, 14, 0); } },
  flip: { back(w) {                                 // 천장에 놓인 냄비와 밥그릇, 두부가 지나간 네모 자국
    g.lineCap = 'round'; at(70, 60, () => { g.scale(1, -1); print(() => rr(-13, -14, 26, 14, 2.4), K.t2, 1.7); seg(-16, -9.6, -13, -9.6, 3); seg(13, -9.6, 16, -9.6, 3); seg(-14.6, -14.6, 14.6, -14.6, 2.4); oval(0, -17.4, 2); fill(K.ink); });
    at(217, 60, () => { g.scale(1, -1); print(() => { g.beginPath(); g.moveTo(-11, -11); g.bezierCurveTo(-11, -17, -6, -20.6, 0, -20.6); g.bezierCurveTo(6, -20.6, 11, -17, 11, -11); g.closePath(); }, K.tofu, 1.5, K.edge); for (const [a, b] of [[-5, -14], [0, -17], [5, -14.4], [-1, -13]]) { oval(a, b, 1, .7); fill(K.t4); } print(() => { g.beginPath(); g.moveTo(-13, -11); g.lineTo(13, -11); g.quadraticCurveTo(12, -1.6, 5, -1.6); g.lineTo(5, 0); g.lineTo(-5, 0); g.lineTo(-5, -1.6); g.quadraticCurveTo(-12, -1.6, -13, -11); g.closePath(); }, K.t2, 1.7); });
    for (let i = 0; i < 5; i++) at(103 + i * 21, 67.6, () => { g.rotate((i % 2 ? 1 : -1) * .07); g.globalAlpha = .9 - i * .06; rr(-5.6, -5, 11.2, 9.4, 1.8); line(1.4, K.t5); for (const e of [-2.1, 2.1]) { oval(e, .6, .95); fill(K.t5); } });
  } },
  lamp: { back(w, t) {
    const x = t.cells[0] * T, ww = (t.cells[1] - t.cells[0] + 1) * T, m = x + ww / 2; danger(() => { g.beginPath(); g.arc(m, 60 + t.tall - 5.4, 5.4, 0, Math.PI); g.closePath(); }, 1.6);
    danger(() => poly([[x + 11, 60], [x + ww - 11, 60], [x + ww - .5, 60 + t.tall - 5], [x + .5, 60 + t.tall - 5]]), 2); g.lineCap = 'round'; for (const d of [-13, 0, 13]) { const k = calm ? 0 : Math.sin(w.n * .07 + d) * 1.2; g.beginPath(); g.moveTo(m + d, 80); g.quadraticCurveTo(m + d + 3 + k, 83, m + d, 86); g.quadraticCurveTo(m + d - 3 - k, 89, m + d, 92); line(1.5, K.t5); }
  } },
  letters: {
    back(w, t, z) {
      const last = t.stacks.length - 1, e = sec(w, z[last]) - (t.stacks[last][1] - 1) * t.gap, up = ease(e / .3); if (e < .4) { g.save(); g.translate(0, -up * 110); print(() => { g.beginPath(); g.moveTo(251, -8); g.lineTo(324, -8); g.lineTo(324, 104); g.quadraticCurveTo(310, 98, 297, 103); g.quadraticCurveTo(282, 108, 268, 102); g.quadraticCurveTo(258, 99, 251, 103); g.closePath(); }, K.t3, 2); for (const x of [264, 279, 294, 309]) { g.beginPath(); g.moveTo(x, -6); g.quadraticCurveTo(x + 4, 50, x - 1, 100); line(1.3, K.t4); } g.restore(); }
      tiles(w, t, z, false); },
    front(w, t, z) { tiles(w, t, z, true); },
  },
};
function zoneMark([a, b], jump) { const x0 = a * T + 3, x1 = (b + 1) * T - 3, y = 212; g.lineCap = g.lineJoin = 'round'; seg(x0, y, x1, y, 1.9, K.on); for (const x of [x0, x1]) seg(x, y - 3.4, x, y + 3.4, 1.9, K.on); if (jump) for (let c = a; c <= b; c++) { const x = c * T + 10; g.beginPath(); g.moveTo(x - 3.6, y + 9.4); g.lineTo(x, y + 5.6); g.lineTo(x + 3.6, y + 9.4); line(1.9, K.on); } }
const TILE_X = [[100], [130, 160], [190, 220, 247]];
function tiles(w, t, z, moving) {                   // 현수막에 매달려 있다가 제 줄로 떨어지는 글자
  let n = 0; t.stacks.forEach(([c, many], i) => { for (let j = 0; j < many; j++) {
    const ch = '축하합니다!'[n++], e = z[i] < 0 ? -1 : w.n - z[i] - ticks(j * t.gap), soon = z[i] >= 0 && e < 40 && e > -ticks(t.gap) && !moving;
    if (soon) { const q = clamp((e + ticks(t.gap)) / 60, .25, 1), yy = 201.4 - 40 * j; g.save(); g.globalAlpha = .2 + q * .3; g.beginPath(); g.ellipse((c + 1) * T, yy, 20 * q, 2.6, 0, 0, 7); fill(K.name === 'dark' ? '#000000' : K.ink); g.restore(); }
    const y = letterY(t, j, e), land = 200 - 40 * (j + 1), fly = e >= 0 && y < land; if (moving !== fly) continue;
    const hx = TILE_X[i][j], hs = 27, k = e < 0 ? 0 : ease(e / 16), x = hx + ((c + 1) * T - hx) * k, s = hs + (40 - hs) * k, yy = e < 0 ? 30 : Math.min(y, land) + 20, sw = e < 0 && !calm ? Math.sin(w.n * .03 + n) * .05 : 0;
    if (e < 0) { seg(hx, -4, hx, 18, 1.3, K.soft); tile(ch, hx, yy, s, { tilt: sw }); } else tile(ch, x, yy, s, { mood: fly ? 'fall' : 'calm' });
  } });
}
function drop(w, e, t, x, wide, floor, up, mood) {  // 위에서 내려치고 올라가는 국자
  if (e < 0) return; const a = t.delay, b = t.delay + t.stay, y = e < a ? up + (floor - up) * (e / a) ** 2.2 : e < b ? floor : floor - (e - b) * 640; if (y > up - 10) ladle(x, y, wide, mood || (e < a ? 'aim' : 'proud'));
}
function glow(x, y, d = -1) {                        // 문틈으로 새는 빛
  g.save(); g.globalAlpha = K.name === 'dark' ? .1 : .5; for (const [a, b] of [[30, 6], [20, 4], [10, 2]]) { poly([[x, y - 39], [x + d * a, y - 39 - b], [x + d * (a + 5), y], [x, y]]); fill(K.lit); }
  g.globalAlpha = 1; g.lineCap = 'round'; for (const [a, b] of [[-36, -8], [-24, -1], [-11, 3]]) seg(x + d * 15, y + a - 1, x + d * 25, y + a + b * .5 - 1, 1.4, K.t4); g.restore();
}
function rubble(w, [a, b], t0, crack) {             // 금이 갔다가 덩어리째 떨어지는 바닥
  const e = sec(w, t0); if (e < 0 || e > .9) return; g.lineCap = 'round';
  if (e < crack) { for (let c = a; c <= b; c++) { g.beginPath(); g.moveTo(c * T + 4, 201); g.lineTo(c * T + 8, 210); g.lineTo(c * T + 5, 218); g.moveTo(c * T + 8, 210); g.lineTo(c * T + 15, 215); line(1.6, K.on); } return; }
  const q = e - crack; for (let c = a; c <= b; c++) at(c * T + 10, 212 + 620 * q * q, () => { g.rotate((c - (a + b) / 2) * q * 1.7); rr(-9, -10, 18, 20, 1.6); fill(K.ground); g.fillStyle = K.groundTop; g.fillRect(-9, -10, 18, 4); rr(-9, -10, 18, 20, 1.6); line(1.7); });
}
// 친구가 심은 함정. 움직이기 전에는 자세히 봐야 보이는 낌새만 그린다
const GIFT_LOOK = [
  { back(w, t, z) { const x = t.c * T, y = (t.y + 1) * T; if (z[0] < 0) { g.beginPath(); g.moveTo(x + 5, y + 1); g.lineTo(x + 9, y + 6); g.lineTo(x + 7, y + 10); g.moveTo(x + 9, y + 6); g.lineTo(x + 14, y + 8); line(1.2, K.name === 'dark' ? K.paper : K.ink); } else rubble2(w, t, z); } },
  { back(w, t, z) { g.save(); g.globalAlpha = z[0] < 0 ? .22 : .5; g.beginPath(); g.ellipse(t.c * T + 10, (t.y + 1) * T + 2.4, 8, 1.8, 0, 0, 7); fill(K.name === 'dark' ? '#000000' : K.ink); g.restore(); }, front(w, t, z) { const e = sec(w, z[0]); if (e >= 0) drop(w, e, { delay: .25, stay: .15 }, t.c * T + 10, 24, (t.y + 1) * T, -20); } },
  { back(w, t, z) { const e = sec(w, z[0]), x = t.c * T, y = t.y * T; if (e >= 0 && e < .5) return; rr(x + 2, y + 3, 16, 14, 1.6); line(1, K.t4); seg(x + 7, y + 11, x + 13, y + 11, 1.4, K.t4); }, front(w, t, z) { const e = sec(w, z[0]); if (e >= 0 && e < .5) drawer(t.c * T, t.y * T, T, { tick: w.n }); } },
  { back(w, t, z) { const e = sec(w, z[0]), x = t.c * T + 10, y = (t.y + 1) * T; for (const d of [-4, 0, 4]) { oval(x + d, y + 1.8, 1.1, .8); fill(K.name === 'dark' ? K.paper : K.ink); } if (e >= .12 && e < .66) { const k = e < .2 ? (e - .12) / .08 : e < .6 ? 1 : 1 - (e - .6) / .06; g.save(); g.beginPath(); g.rect(x - 14, y - 30, 28, 30); g.clip(); fork(x, y + 15 * (1 - k), 15, 14, 0); g.restore(); } } },
  { back(w, t, z) { const e = sec(w, z[0]), x = t.c * T, y = (t.y + 1) * T, k = e >= 0 && e < .25 ? Math.sin(e / .25 * Math.PI) : 0; at(x + 1, y - .4, () => { g.rotate(-k * 1.1); rr(0, -2.4, 15, 2.8, 1); fill(K.t3); line(1.1); seg(15, -1, 20, -1, 1.6); }); } },
  { back(w, t, z) { const e = sec(w, z[0]), x = t.c * T + 10, y = (t.y + 1) * T, k = e >= 0 && e < .3 ? Math.sin(e / .3 * Math.PI) : 0; g.lineCap = 'round'; for (const d of [-1, 1]) seg(x + d * (2.4 - k), y - 60 + k * 30, x + d * (5 - k * 3), y - 47 + k * 40, 2.2, k ? K.ink : K.t4); } },
  { back(w, t, z) { const x = t.c * T + 10, y = (t.y + 1) * T; g.beginPath(); g.ellipse(x, y - .6, z[0] < 0 ? 4.4 : 8, z[0] < 0 ? 1.7 : 1.4, 0, 0, 7); fill(K.green); line(1, K.ink); } },
  { back(w, t, z) { const y = (t.y + 1) * T; g.save(); if (z[0] < 0) { seg(t.c * T + 6, y + 2.2, t.c * T + 14, y + 2.2, 1.6, K.name === 'dark' ? K.paper : K.ink); g.beginPath(); g.rect(276, 0, 60, H); g.clip(); pin(281, y - 7, 0); } else if (z[1] > 0) pin(z[1], y - 7, z[1] / 7); g.restore(); } },
];
const pin = (x, y, a) => { at(x, y, () => { print(() => oval(0, 0, 7), K.t3, 1.8); g.rotate(-a); arc(0, 0, 3.6, 0, 4.2); line(1.3); oval(0, 0, 1.4); fill(K.ink); }); };
const rubble2 = (w, t, z) => { const e = sec(w, z[0]) - .1; if (e < 0 || e > .8) return; at(t.c * T + 10, (t.y + 1) * T + 10 + 620 * e * e, () => { g.rotate(e * 2); rr(-9, -10, 18, 20, 1.6); fill(K.ground); line(1.7); }); };

const POP = { touch: ['덜컹', -22, -66, 17], swing: ['벌컥!', -34, -78, 25], inward: ['스륵', -20, -70, 16], ladle: ['부웅', 0, 78, 20], shy: ['움찔', 18, -76, 16], come: ['살금살금', 18, -78, 14], slap: ['휙', 0, -24, 17], crack: ['빠직', 0, -20, 15], crumble: ['와르르', 0, -30, 17], tear: ['부욱', 0, -34, 20], press: ['꾹', 0, -30, 13], shut: ['쏙', 0, -14, 17], key: ['철컥', 0, -36, 21], fire: ['화륵', 26, -64, 22], water: ['졸졸', 0, -24, 16], plate: ['뎅!', 0, -22, 24], wasabi: ['찡', 0, -36, 23], wasabi2: ['찡', 0, -36, 19], flip: ['휙', 0, -20, 14], snip: null, land: ['쿵', 0, -52, 18], gift: null, poof: ['퐁', 0, -10, 13] };
const HIT = { pit: ['퐁', 20], swing: ['퍽!', 26], ladle: ['푸욱', 27], slap: ['철썩', 25], fire: ['앗 뜨', 22], ceiling: ['콕', 26], fake: ['콕!', 25], fork: ['콕', 22], lamp: ['지직', 21], letter: ['쿵!', 27], gift: ['푸욱', 25] };
function pops(list, now) {
  for (const p of list) { const a = (now - p.at) / (p.life || 620); if (a < 0 || a > 1) continue; const k = calm ? 1 : a < .12 ? .5 + a / .12 * .75 : a < .22 ? 1.25 - (a - .12) * 2.5 : 1; g.save(); g.globalAlpha = a > .72 ? (1 - a) / .28 : 1; g.translate(p.x, p.y - (calm ? 0 : ease(a) * 7)); g.rotate(p.tilt || 0); g.scale(k, k); if (p.burst && !calm) burst(p.size, a); letters(p.text, 0, 0, p.size, { color: p.color || K.tofu, rim: K.edge }); g.restore(); }
}
function burst(s, a) { g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 + .3, r = s * 1.25 + a * 14; seg(Math.cos(q) * r * 1.35, Math.sin(q) * r, Math.cos(q) * (r + 7 * (1 - a)) * 1.35, Math.sin(q) * (r + 7 * (1 - a)), 2.2, K.ink); } }

// 방 전체. v는 화면에서만 쓰는 것: now, dead(눌린 뒤 초), marks, pops, pose, skin, words, ghosts, gift(심은 함정의 낌새를 그릴지)
function paint(w, v = {}) {
  const kind = kindOf(w.room), t = w.room.t; let rows = terrain(w);
  const n0 = w.n; wonFor = v.won || 0; w.n += Math.round((v.dead || wonFor) * 120);                  // 끝난 뒤에도 함정은 하던 동작을 마저 한다
  if (t.crumble && w.z.crumble[0] < 0 && w.end === 'win' && missed()) rows = hole(rows, t.crumble.cells, 10);
  layer('wall' + kind, () => { wallpaper(kind); KITCHEN[kind](); });
  floorLayer(rows, kind);
  if (v.wall) v.wall();
  entry(T, 200, w.room.back && !(w.end === 'win' && wonFor > .16));
  if (!['swing', 'inward', 'shy', 'key'].some(k => t[k]) && !w.room.back) { if (!t.letters || w.z.letters[t.letters.stacks.length - 1] >= 0) DOOR(w, { door: 'open', face: w.end === 'win' ? 'happy' : 'calm', cord: t.plate ? 'side' : 'wall' }); }
  for (const k in t) if (LOOK[k] && LOOK[k].back) LOOK[k].back(w, t[k], w.z[k]);
  if (w.trap && v.gift !== false) GIFT_LOOK[w.trap.k].back(w, w.trap, w.z.gift);
  const old = v.marks || [], splat = v.dead > .05 && ['swing', 'fake', 'ladle', 'slap', 'letter', 'fire'].includes(w.why); (v.dead !== undefined && w.why !== 'pit' ? old.slice(0, -1) : old).forEach(m => flat(m.x, m.y, { alpha: .82, skin: m.skin })); // 방금 눌린 두부의 자국은 다시 시작할 때 남는다
  if (v.ghosts) v.ghosts();
  if (!v.hide && !splat) hero(w, v);
  for (const k in t) if (LOOK[k] && LOOK[k].front) LOOK[k].front(w, t[k], w.z[k]);
  if (w.trap && v.gift !== false && GIFT_LOOK[w.trap.k].front) GIFT_LOOK[w.trap.k].front(w, w.trap, w.z.gift);
  if (!v.hide && splat) hero(w, v);
  if (v.over) v.over();
  if (v.pops) pops(v.pops, v.now || 0);
  w.n = n0;
}
function hero(w, v) {                               // 지금 움직이는 두부
  const s = w.s, q = v.pose || {}, dead = v.dead, skin = dead > .05 && HOT(w) ? 'fried' : v.skin || 'plain';
  if (w.end === 'win') { if ((v.won || 0) < .16) { const k = (v.won || 0) / .16; g.save(); g.globalAlpha = 1 - k * .4; tofu(s.x + (w.dx + 2 - s.x) * k, s.y, { mood: 'happy', dir: 1, skin, sx: 1 - k * .3, sy: 1 - k * .3 }); g.restore(); } return; }
  if (w.end === 'lose' && dead !== undefined) {
    if (w.why === 'pit') return; if (dead > .05 && (w.why === 'swing' || w.why === 'fake')) { stuck(s, w.why === 'swing', dead - .05, skin); return; } const up = w.why === 'ceiling' || w.why === 'lamp', y = up ? s.y : restY(gridOf(w.room), s.x, s.y) - 16, k = clamp((dead - .05) / .07, 0, 1);
    if (dead < .05) tofu(s.x, s.y, { mood: 'wow', dir: w.face, skin, flip: w.flip }); else tofu(s.x, s.y + (y - s.y) * k, { mood: 'x', dir: 0, skin, sx: 1 + .32 * k, sy: 1 - .68 * k, flip: up }); return;
  }
  const air = !s.ground && !s.wet, run = Math.abs(s.vx) > 8 && s.ground, bob = run && !calm ? Math.abs(Math.sin(w.n * .17)) * 1.5 : 0, st = air ? Math.min(.2, Math.abs(s.vy) / 1500) : 0, sq = q.squish || 0;
  tofu(s.x, s.y + (w.flip ? bob : -bob) - (v.hop || 0), { dir: Math.abs(s.vx) > 8 ? Math.sign(s.vx) : w.face * .7, sx: 1 - st * .7 + sq, sy: 1 + st - sq, lean: (w.flip ? 1 : -1) * s.vx / 100 * .13, skin, flip: w.flip, upset: w.swap !== w.turn, mood: v.mood || (s.vy > 330 ? 'wow' : pinned(w) ? 'worry' : s.wet ? 'happy' : w.touch >= 0 && !w.open ? 'worry' : '') });
  if (w.swap !== w.turn) swapMark(s.x + 8, s.y - 17, w.n);
}
function stuck(s, door, e, skin) {                  // 문짝이나 포크에 납작하게 붙었다가 주르륵 미끄러진다
  const k = clamp(e / .05, 0, 1), d = clamp((e - .19) / .16, 0, 1), q = d * d, up = door ? 13 : 1, x = s.x - (door ? 3 : 15) * k, wob = calm ? 0 : Math.sin(e * 70) * .07 * Math.exp(-e * 16);
  tofu(x, s.y - up * k * (1 - q), { mood: 'x', dir: 0, skin, sx: door ? 1 + .34 * k - .02 * q + wob : 1 - .24 * k + .56 * q + wob, sy: door ? 1 + .22 * k - .9 * q - wob : 1 + .14 * k - .82 * q - wob });
  if (e < .19 && !calm) { g.lineCap = 'round'; for (const a of [-2.7, -2.2, -.95, -.45]) seg(x + 8 + Math.cos(a) * 19, s.y - up + 6 + Math.sin(a) * 17, x + 8 + Math.cos(a) * 25, s.y - up + 6 + Math.sin(a) * 23, 2, K.ink); }
}
const HOT = w => w.why === 'fire' || w.why === 'lamp'; // 불에 덴 두부는 부침 두부가 된다
const pinned = w => w.s.wet && w.s.vy > -4 && w.solid(clamp(Math.floor((w.s.x + 8) / T), 0, 15), Math.floor((w.s.y - 2) / T)); // 물속에서 선반에 머리가 닿아 있는지
const GIFT_POP = [['빠직', 0, -26, 16], ['휙', 0, -60, 17], ['쑥', 0, -26, 19], ['삐죽', 0, -34, 17], ['팅!', 0, -30, 22], ['덥석', 0, -46, 17], ['찡', 0, -30, 21], ['드르륵', 40, -34, 16]];
function poster(x, y) {                             // 1번 방 벽에 붙은 제목
  at(x, y, () => {
    g.rotate(-.03); print(() => rr(-47, -52, 94, 112, 1.6), K.tofu, 1.8, K.edge, 1.6); g.save(); rr(-43.5, -48.5, 87, 105, 1); g.clip();
    g.fillStyle = K.name === 'dark' ? '#DCE6D2' : K.t2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .13; poly([[0, 17], [Math.cos(a) * 100, 17 + Math.sin(a) * 100], [Math.cos(a + .26) * 100, 17 + Math.sin(a + .26) * 100]]); g.fill(); } g.restore();
    rr(-43.5, -48.5, 87, 105, 1); line(1.1, '#2B6E4F'); letters('두부', 0, -31, 21, { color: '#2B6E4F', rim: '#1E3A2A', out: .07 }); letters('살려', 0, -5, 21, { color: '#2B6E4F', rim: '#1E3A2A', out: .07 });
    at(0, 0, () => { g.scale(1.25, 1.25); tofu(-8, 13.4, { mood: 'worry', dir: .6, w: 1.6 }); }); g.fillStyle = '#2B6E4F'; g.fillRect(-43, 39, 86, 17); words('냉장고 직행', 0, 51.6, { size: 11.5, wide: 200, color: '#FFFDF6' });
    for (const [a, b] of [[-42, -47], [42, -47]]) { oval(a, b, 2); fill(K.edge); }
  });
}
function stampMark(x, y, k = 1) {                   // 한 번도 안 눌리고 깨면 찍히는 도장
  at(x, y, () => { g.rotate(-.2); const s = calm ? 1 : k < 1 ? 2.2 - 1.2 * k : 1; g.scale(s, s); g.globalAlpha *= clamp(k * 1.4, 0, 1); oval(0, 0, 22.5); line(2.8, K.green); oval(0, 0, 19); line(1.3, K.green); letters('멀쩡', 0, 0, 12.6, { color: K.green, rim: null, weight: .19, off: 0 }); });
}
// 처음 들어온 방의 장치와 두부만 그린다. 카드에 쓴다
function bare(w, { marks = [], skin = 'plain' } = {}) {
  const t = w.room.t; wonFor = 0; entry(T, 200, w.room.back); // 방금 깬 방이라도 함정은 움직이기 전 모습으로 그린다
  if (!['swing', 'inward', 'shy', 'key'].some(k => t[k]) && !w.room.back && !t.letters) DOOR(w, { door: 'open', cord: t.plate ? 'side' : 'wall' });
  for (const k in t) if (LOOK[k] && LOOK[k].back) LOOK[k].back(w, t[k], w.z[k]);
  for (const m of marks) flat(m.x, m.y, { alpha: .9, skin: m.skin });
  hero(w, { skin });
}
