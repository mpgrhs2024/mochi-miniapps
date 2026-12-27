'use strict';
// 셔터 열어 (3/14) 붓과 어디서나 나오는 물건. 그림은 모두 선과 면으로 그리고, 파일이나 글꼴을 불러오지 않는다.
// 물건 하나는 가로 -50~50, 세로 -100~0(큰 것은 -150~0) 상자 안에 그린다. (0,0)은 바닥에 닿는 가운데다.
const Pen = {
  c: null, lw: 2.6, mask: null, t: 0,
  ink: '#1B2430',
  put(path, fill, w, ink) {
    const c = this.c;
    if (this.mask) { c.fillStyle = c.strokeStyle = this.mask.색; c.lineWidth = this.mask.굵기; if (fill) c.fill(path); c.stroke(path); return; }
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (w) { c.lineWidth = this.lw * w; c.strokeStyle = ink || this.ink; c.stroke(path); }
  },
};
const INK = Pen.ink, HUE = {
  red: '#D9472B', wine: '#A93220', yel: '#F2B705', sun: '#FFD75A', grn: '#5E9B5A', moss: '#3F7A4A', blu: '#3E7CB1', sky: '#9CC7E0', navy: '#2A3A55', teal: '#2E8C86',
  gry: '#9AA5AD', sil: '#CDD5D8', lead: '#5D6871', coal: '#2C3640', wood: '#B5793F', oak: '#D9A066', bark: '#7A4A26', cream: '#F4E8C8', paper: '#FBF6E8', gold: '#DDAE3C', pink: '#F0A6A0', skin: '#F2C9A0', kraft: '#C99A5B',
};
const p = (d, fill, w = 1, ink) => Pen.put(new Path2D(d), fill, w, ink); // 길
const o = (x, y, r, fill, w = 1, ry = r, turn = 0, ink) => { const q = new Path2D(); q.ellipse(x, y, r, ry, turn, 0, 7); Pen.put(q, fill, w, ink); }; // 동그라미
const r = (x, y, w, h, k, fill, lw = 1, ink) => { // 모서리가 둥근 네모
  k = Math.min(k, w / 2, h / 2); const q = new Path2D();
  q.moveTo(x + k, y); q.arcTo(x + w, y, x + w, y + h, k); q.arcTo(x + w, y + h, x, y + h, k); q.arcTo(x, y + h, x, y, k); q.arcTo(x, y, x + w, y, k); q.closePath(); Pen.put(q, fill, lw, ink);
};
const l = (d, w = 1, ink) => Pen.put(new Path2D(d), null, w, ink); // 선
const soft = (d, color) => { if (Pen.mask) return; Pen.c.fillStyle = color; Pen.c.fill(new Path2D(d)); };
const sh = (d, a = .15) => soft(d, `rgba(20,26,40,${a})`), hi = (d, a = .45) => soft(d, `rgba(255,255,255,${a})`); // 그늘과 빛
const at = (x, y, turn, s, draw) => { const c = Pen.c, was = Pen.lw; c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (s !== 1) { c.scale(s, s); Pen.lw = was / s; } draw(); c.restore(); Pen.lw = was; };
const within = (d, draw) => { if (Pen.mask) return; const c = Pen.c; c.save(); c.clip(new Path2D(d)); draw(); c.restore(); };
const t = (text, x, y, size, color = INK, turn = 0, weight = 800, font = 'Pretendard, sans-serif') => {
  if (Pen.mask) return; const c = Pen.c; c.save(); c.translate(x, y); if (turn) c.rotate(turn);
  c.font = `${weight} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 0, 0); c.restore();
};
const ring = (cx, cy, r1) => `M${cx - r1} ${cy}a${r1} ${r1} 0 1 0 ${2 * r1} 0a${r1} ${r1} 0 1 0 ${-2 * r1} 0`;
const C = HUE;

SH.ART = {
  // 동전: 한가운데의 연도가 단서다. 실제 도안은 쓰지 않는다
  coin(real, it) {
    o(3, -41, 42, '#8E989D'); o(0, -44, 42, C.sil); o(0, -44, 35, '#DDE4E6', .7);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; l(`M${Math.cos(a) * 37} ${Math.sin(a) * 37 - 44}L${Math.cos(a) * 40} ${Math.sin(a) * 40 - 44}`, .5, '#7D888E'); }
    t('500', 0, -56, 26, C.lead); r(-24, -39, 48, 20, 5, C.paper, .7); t(String(it && it.year || (real ? 1998 : 2003)), 0, -28.5, 17, INK, 0, 800, "'JetBrains Mono', monospace");
    hi('M-30 -66Q-18 -80 -2 -80Q-20 -74 -26 -60Z', .8);
  },
  stamp(real) { // 우표책: 오른쪽 큰 우표가 거꾸로면 귀하다
    p('M-48 -4L-46 -74Q-24 -82 0 -72Q24 -82 46 -74L48 -4Q24 -12 0 -3Q-24 -12 -48 -4Z', C.wine); p('M-43 -10L-41 -73Q-22 -78 0 -69L0 -7Q-22 -15 -43 -10Z', C.paper, .8); p('M43 -10L41 -73Q22 -78 0 -69L0 -7Q22 -15 43 -10Z', C.paper, .8);
    const hue = [C.sky, '#F3D9A4', C.pink, '#CFE3C0', '#FFE3A0'], spot = [[-30, -55, 1], [-11, -53, 1], [-30, -28, 1], [-11, -26, 1], [21.5, -40, 2.15]];
    spot.forEach(([x, y, k], i) => at(x, y, 0, k, () => { r(-8, -10, 16, 20, 1, '#fff', .6); if (real && i === 4) Pen.c.rotate(Math.PI); r(-6, -8, 12, 16, 0, hue[i], 0); if (!Pen.mask) { if (i === 4) o(3.4, -5.2, 1.7, C.red, 0); soft('M-6 8L-6 3Q0 -1 6 3L6 8Z', C.moss); soft('M-1 3L-1 -1L1 -1L1 3Z', C.bark); soft('M0 -7L4 0L-4 0Z', C.moss); } }));
    l('M0 -70L0 -5', .7);
  },
  board(real) { // 바둑판: 접히는 판과 다리 달린 통나무 판
    if (!real) {
      p('M-48 -10L48 -10L48 -4L-48 -4Z', C.wood); p('M-48 -10L-37 -38L37 -38L48 -10Z', '#E8C27C');
      for (let i = 1; i < 8; i++) { const k = i / 8; l(`M${-37 + 74 * k} -38L${-48 + 96 * k} -10`, .4); l(`M${-37 - 11 * k} ${-38 + 28 * k}L${37 + 11 * k} ${-38 + 28 * k}`, .4); }
      p('M-2 -38L2 -38L3 -4L-3 -4Z', C.coal, .5); r(-9, -31, 18, 6, 2, C.gold, .7); r(-11, -16, 22, 7, 2, C.gold, .7); return;
    }
    for (const x of [-32, 32]) { o(x, -9, 11, C.bark, 1, 9); r(x - 8, -24, 16, 12, 3, C.bark); }
    r(-46, -64, 92, 44, 3, C.oak); p('M-46 -64L-36 -92L36 -92L46 -64Z', '#EBC886');
    for (let i = 1; i < 8; i++) { const k = i / 8; l(`M${-36 + 72 * k} -92L${-46 + 92 * k} -64`, .4); l(`M${-36 - 10 * k} ${-92 + 28 * k}L${36 + 10 * k} ${-92 + 28 * k}`, .4); }
    for (const [a, b] of [[8, 5], [17, 10], [27, 16]]) l(`M${-a} -22Q${-a} ${-28 - b * 1.6} 0 ${-30 - b * 1.6}Q${a} ${-28 - b * 1.6} ${a} -22`, .6, C.wood);
    l('M-44 -34Q-36 -50 -32 -62M44 -34Q36 -50 32 -62', .6, C.wood); o(-8, -80, 4, INK, .4, 2.4); o(8, -76, 4, '#fff', .5, 2.4); o(18, -84, 3.6, INK, .4, 2.2);
  },
  paper() {
    for (let i = 0; i < 5; i++) at(i % 2 * 3 - 1, -i * 9, (i % 3 - 1) * .025, 1, () => { r(-40, -10, 80, 10, 2, i % 2 ? '#E9E3D2' : '#D9D2BE'); l('M-34 -5L30 -5', .4, C.gry); });
    p('M-39 -46L-28 -62L44 -62L38 -46Z', C.paper); t('신문', -5, -54, 11.5); p('M17 -46L25 -62L30 -62L23 -46L23 -1L17 -1Z', '#C9542F', .7); l('M26 -62Q8 -80 18 -72Q24 -68 27 -62Q36 -82 40 -72Q38 -66 28 -62', 1.2, '#C9542F');
  },
  empty() { // 상자만 이사 왔다
    p('M-36 -48L-22 -62L48 -62L36 -48Z', '#5B4022'); p('M-36 -48L-54 -58L-40 -72L-22 -62Z', C.kraft); p('M36 -48L48 -62L58 -76L50 -54Z', C.oak); r(-36, -48, 72, 47, 2, C.kraft); sh('M12 -48L36 -48L36 -1L12 -1Z');
    l('M8 -62L8 -84', .5); o(8, -88, 4.5, INK, 0); l('M3 -90l-5 -4M13 -90l5 -4M3 -86l-6 1M13 -86l6 1', .6); o(6.4, -88.5, 1.1, '#fff', 0); o(9.8, -88.5, 1.1, '#fff', 0); t('텅', -8, -24, 21, 'rgba(27,36,48,.86)', -.1, 900);
  },
  cat() { // 상자에서 고양이가 나왔다
    p('M-36 -34L-24 -44L46 -44L36 -34Z', '#5B4022');
    p('M-24 -34Q-32 -62 -24 -78L-26 -98L-10 -88Q0 -91 10 -88L26 -98L24 -78Q32 -62 24 -34Z', '#F6EBD3'); if (!Pen.mask) within('M-24 -34Q-32 -62 -24 -78L-26 -98L-10 -88Q0 -91 10 -88L26 -98L24 -78Q32 -62 24 -34Z', () => { soft('M-40 -100L-2 -100L-6 -74L-30 -66Z', '#E09A4E'); soft('M12 -100L40 -100L34 -70L18 -76Z', '#4A4038'); });
    l('M-26 -98L-10 -88M26 -98L10 -88', 1); o(-10, -70, 3.4, INK, 0, 4.4); o(10, -70, 3.4, INK, 0, 4.4); o(-9, -71.6, 1.2, '#fff', 0); o(11, -71.6, 1.2, '#fff', 0); p('M-3 -62L3 -62L0 -58.6Z', C.pink, .6); l('M0 -58Q-4 -53 -8 -56M0 -58Q4 -53 8 -56', .7); l('M-18 -62l-14 -3M-18 -58l-14 2M18 -62l14 -3M18 -58l14 2', .5);
    r(-36, -36, 72, 35, 2, C.kraft); sh('M12 -36L36 -36L36 -1L12 -1Z'); o(-16, -36, 8, '#F6EBD3', 1, 6); o(16, -36, 8, '#F6EBD3', 1, 6); l('M-19 -34l0 3M-14 -34l0 3M14 -34l0 3M19 -34l0 3', .5);
  },
};

// 상자와 보자기
SH.boxArt = label => {
  r(-43, -60, 86, 60, 2, C.kraft); sh('M14 -60L43 -60L43 0L14 0Z', .12); p('M-43 -60L-36 -70L50 -70L43 -60Z', C.oak); r(-7, -60, 14, 60, 0, '#E6CB98', .6); p('M-7 -60L-1 -70L13 -70L7 -60Z', '#F0DBB0', .6); l('M-43 -60L43 -60', 1);
  at(0, -31, -.05, 1, () => { r(-38, -12, 76, 24, 2, C.paper, .8); t(label || '?', 0, .5, (label || '').length > 7 ? 9.8 : (label || '').length > 5 ? 12 : 14); }); l('M-34 -8l0 -8M-34 -16l-3 3M-34 -16l3 3M-27 -8l0 -8M-27 -16l-3 3M-27 -16l3 3', .6);
};
// 보자기: 물건의 윤곽을 부풀려 천을 만들고, 맨 위는 천 밖으로 삐죽 나온다. 그 틈으로 무엇인지, 때로는 어느 쪽인지도 보인다
SH.TOPS = { ddakji: 89, marble: 101, top: 81, crayon: 78, bag: 98, ball: 95, brick: 100, comics: 84, kit: [100, 80], robot: 95, slush: 99, gum: 99, arcade: 149, fishpan: 99, cooker: 96, fan: 99, pager: 67, phone: 81, radio: 80, bike: 117, guitar: 149, camera: 99, turntable: 95, plant: 111, shoes: [58, 86], ring: 85, pig: [69, 86], safe: 119, lunch: 94, lamp: 100, iron: 81, brass: 87, pot: 68, mill: [69, 94], dolls: 83, sewing: 95, tv: 107, clock: 149, gram: 107, najeon: 59, scroll: 151, moon: 105, coin: 86, stamp: 78, board: [39, 93], paper: 63 }; // 물건마다 가장 높은 곳 [보통, 진짜]
SH.RIM = { turntable: .5, slush: .57, lunch: .5, fishpan: .57, tv: .66, bike: .56, guitar: .8, fan: .8, scroll: .86, clock: .84, moon: .8, ball: .7, coin: .74, ring: .62, crayon: .72, mill: .62, board: .7, camera: .74, stamp: .76, gram: .66, plant: .66, pager: .74, phone: .72, brass: .8, pot: .72, ddakji: .66, najeon: .6 }; // 천이 끝나는 높이
SH.clothArt = (id, it, hue = 0) => {
  const tops = SH.TOPS[id], top = Array.isArray(tops) ? tops[it.real ? 1 : 0] : tops, rim = -top * (SH.RIM[id] || .76), tone = [['#C65A7C', '#E48BA5'], ['#5C6FB3', '#8E9EDB'], ['#3E8F7C', '#74BBA8']][hue % 3], c = Pen.c, lw = Pen.lw, z = c.getTransform().a, cv = document.createElement('canvas');
  c.save(); const peep = new Path2D(); peep.rect(-90, -200, 180, 206 + rim); c.clip(peep); SH.ART[id](it.real, it); c.restore();
  cv.width = Math.ceil(180 * z); cv.height = Math.ceil(202 * z); const q = cv.getContext('2d'); q.setTransform(z, 0, 0, z, 90 * z, 200 * z); q.lineJoin = q.lineCap = 'round'; Pen.c = q;
  let edge = `M-90 ${rim}`; for (let i = 0; i < 12; i++) edge += `q7.5 ${i % 2 ? 5 : -5} 15 0`; q.save(); q.clip(new Path2D(edge + 'L90 1.5L-90 1.5Z')); const lay = (color, fat) => { Pen.mask = { 색: color, 굵기: fat }; for (let k = 0; k <= 8; k += .5) { q.save(); q.translate(0, -3); q.scale(1 + k * .011, 1 - k * k * .011); SH.ART[id](it.real, it); q.restore(); } }; lay(INK, 11 + lw * 2); lay(tone[0], 11); Pen.mask = null; q.restore();
  q.globalCompositeOperation = 'source-atop'; l(edge, 2, INK); const w = Math.min(34, 15 + top * .17); l(`M${-w} ${rim + 9}Q${-w - 5} ${rim * .4} ${-w - 9} -4M${w} ${rim + 9}Q${w + 5} ${rim * .4} ${w + 8} -4M-8 ${rim + 20}Q-10 ${rim * .4} -8 -5M9 ${rim + 20}Q13 ${rim * .4} 12 -5`, .8, 'rgba(20,20,45,.45)');
  for (const [x, y] of [[-21, .66], [19, .56], [2, .32], [-25, .2], [27, .18], [-3, .7], [38, .4], [-40, .44]]) o(x, rim * y, 3, tone[1], 0); q.globalCompositeOperation = 'source-over'; Pen.c = c; c.drawImage(cv, -90, -200, cv.width / z, cv.height / z);
  at(0, rim + 5, 0, .84, () => { p('M0 0Q-26 -14 -31 0Q-24 13 0 3Z', tone[1]); p('M0 0Q26 -16 32 -2Q26 12 0 3Z', tone[1]); p('M-3 4Q-14 14 -10 22L-2 14ZM3 4Q14 14 11 23L2 14Z', tone[1], .9); o(0, 1, 6.6, tone[0]); });
};

// 물건 하나를 그린다. (x, y)는 바닥 가운데, s는 배율, 굵기는 화면에서 보이는 선 굵기다
SH.paint = (c, it, x, y, s, { thick = 2, open = true, hue = 0, time = 0 } = {}) => {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  Pen.c = c; Pen.lw = thick / s; Pen.t = time; Pen.mask = null;
  if (!open && it.cover === 'box') SH.boxArt(it.label); else if (!open && it.cover) SH.clothArt(it.id, it, hue); else SH.ART[it.id](it.real, it);
  c.restore();
};
SH.SCALE = { S: .5, M: .74, L: .94 };
