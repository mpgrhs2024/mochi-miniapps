'use strict';
// 셔터 열어 (7/14) 창고, 셔터, 골목. 장면은 모두 가로 360, 세로 300이다.
SH.W = 360; SH.H = 300;
// 자리마다 물건이 놓이는 바닥 가운데 좌표. 0·1 뒤쪽 바닥, 2·3 가운데, 4·5·6 왼쪽 선반, 7·8 오른쪽 선반, 9·10 앞쪽
SH.SPOT = [[62, 250], [298, 250], [140, 264], [216, 260], [56, 116], [116, 116], [172, 116], [268, 98], [323, 98], [104, 291], [258, 291]];
const NEAR = [4, 5, 6, 7, 8, 0, 1, 2, 3, 9, 10]; // 뒤에서 앞으로
SH.scaleOf = it => it.cover === 'box' ? SH.SCALE.M : SH.SCALE[SH.GOODS[it.id].크기];
SH.middle = it => { const [x, y] = SH.SPOT[it.slot], s = SH.scaleOf(it), L = SH.GOODS[it.id].크기 === 'L' && it.cover !== 'box'; return [x, y - (L ? 70 : it.cover === 'box' ? 34 : 46) * s]; };

const rect = (x, y, w, h, color) => { Pen.c.fillStyle = color; Pen.c.fillRect(x, y, w, h); };
const begin = (c, thick = 2) => { Pen.c = c; Pen.lw = thick; Pen.mask = null; c.lineJoin = c.lineCap = 'round'; };
SH.TONES = { m: [['#A9C9B8', '#7FA893', '#54806C'], ['#E6CDAA', '#C39F78', '#8A6848'], ['#AFC8D8', '#7F9FB6', '#4F7288']], i: [['#E6D3AE', '#DBC496'], ['#E2CBC5', '#D3B6AF'], ['#CFDABF', '#BCCAA8']], h: [['#C2A277'], ['#BBB08F'], ['#B39F8C']] };
const WALLS = {
  m(a) { // 문방구: 민트색 벽과 안내 쪽지
    rect(0, 0, 360, 226, a[0]); rect(0, 150, 360, 76, a[1]); l('M0 150L360 150', 1.4, a[2]); for (let x = 30; x < 360; x += 60) l(`M${x} 151L${x} 226`, .4, a[2]);
    at(214, 78, -.05, 1, () => { r(-24, -18, 48, 34, 1, C.paper, .7); t('실내화', 0, -8, 9); t('준비물 있음', 0, 5, 7.5, C.wine); }); at(150, 178, .04, 1, () => { r(-28, -12, 56, 24, 1, C.sun, .7); t('외상 사절', 0, .5, 11, C.wine); }); at(332, 150, .06, 1, () => { r(-15, -22, 30, 40, 1, C.paper, .7); p('M-9 8L-3 -8L3 2L8 -4L11 8Z', C.sky, .5); o(6, -14, 3, C.red, .5); });
  },
  i(a) { // 이사 가는 집: 줄무늬 벽지와 액자 자국
    rect(0, 0, 360, 226, a[0]); for (let x = 0; x < 360; x += 24) rect(x, 0, 10, 226, a[1]); r(196, 60, 34, 44, 1, '#F0E2C4', .5, '#C9AE7C'); r(190, 134, 60, 46, 3, '#28405C', 1.2); l('M220 134L220 180M190 157L250 157', 1.4, '#F7EFDB'); o(236, 146, 5, '#F9E9A8', 0);
    rect(0, 212, 360, 14, '#A9825A'); l('M0 212L360 212', 1, '#7A5B3A'); at(334, 164, 0, 1, () => { r(-8, -12, 16, 24, 2, C.paper, .7); r(-3, -5, 6, 10, 1, C.sil, .6); });
  },
  h(a) { // 할머니 창고: 흙벽과 대들보, 마늘과 메주
    rect(0, 0, 360, 226, a[0]); for (const [x, y, w] of [[20, 60, 60], [140, 30, 50], [230, 120, 70], [90, 160, 60], [280, 190, 50]]) o(x + w / 2, y, w, 'rgba(120,84,48,.16)', 0, 12); rect(0, 0, 360, 18, '#6A4526'); l('M0 18L360 18', 1.2); for (const x of [6, 348]) { rect(x - 9, 0, 18, 226, '#7A5230'); l(`M${x + (x < 99 ? 9 : -9)} 18L${x + (x < 99 ? 9 : -9)} 226`, 1); }
    l('M206 18L206 34M240 18L240 30', .9); for (let i = 0; i < 7; i++) o(206 + (i % 2 ? 4 : -4), 38 + i * 6, 5, C.paper, .7, 5.4); r(230, 30, 20, 24, 3, C.bark, .9); l('M230 38L250 38M240 30L240 54', .8, C.oak); at(186, 170, -.05, 1, () => { r(-17, -20, 34, 40, 1, C.paper, .7); t('立春', 0, -8, 12); t('大吉', 0, 8, 12); });
  },
};
SH.roomArt = (c, st) => {
  const place = st.place;
  c.save(); c.beginPath(); c.rect(0, 0, 360, 300); c.clip(); begin(c, 1.8); WALLS[place](SH.TONES[place][SH.toneOf(st)]);
  const wood = place === 'h', a = { m: '#C9BFA6', i: '#C79A62', h: '#9A6E42' }[place], b = { m: '#B3A88D', i: '#B2854F', h: '#855B34' }[place]; rect(0, 226, 360, 74, a);
  if (place === 'm') for (let y = 0; y < 4; y++) for (let x = -5; x < 6; x++) { if ((x + y) % 2) continue; const k = i => 226 + [0, 12, 28, 48, 76][i], w = i => 34 + [0, 5, 12, 20, 31][i]; Pen.put(new Path2D(`M${180 + x * w(y)} ${k(y)}L${180 + (x + 1) * w(y)} ${k(y)}L${180 + (x + 1) * w(y + 1)} ${k(y + 1)}L${180 + x * w(y + 1)} ${k(y + 1)}Z`), b, 0); }
  else for (const y of [237, 252, 272]) l(`M0 ${y}L360 ${y}`, .8, b); if (place !== 'm') for (const [x, y, h] of [[60, 226, 11], [190, 226, 11], [310, 226, 11], [120, 237, 15], [260, 237, 15], [40, 252, 20], [200, 252, 20], [330, 252, 20], [90, 272, 28], [250, 272, 28]]) l(`M${x} ${y}L${x + (x - 180) * .06} ${y + h}`, .8, b);
  l('M0 226L360 226', 1.5);
  for (const [x, w, y] of [[8, 196, 116], [236, 120, 98]]) { p(`M${x + 14} ${y + 7}L${x + 14} ${y + 22}L${x + 26} ${y + 7}ZM${x + w - 14} ${y + 7}L${x + w - 14} ${y + 22}L${x + w - 26} ${y + 7}Z`, C.bark, .9); r(x, y, w, 8, 2, wood ? C.bark : C.wood); sh(`M${x} ${y + 8}h${w}v5h${-w}z`, .2); }
  l('M222 0L222 22', 1.2); p('M210 30Q212 20 222 20Q232 20 234 30Z', C.moss, .9); o(222, 34, 5.6, '#FFF3B8', .9);
  c.restore();
};

// 물건이 놓인 창고 전체를 그린다
SH.stockArt = (c, st, { open = -1, time = 0, only = null, pop = -1, grow = 1 } = {}) => { // open: 공개된 물건 차례 수. -1이면 덮인 그대로
  const shown = new Set(open < 0 ? [] : st.order.slice(0, open)); begin(c); const list = st.items.map((it, i) => [it, i]).sort((a, b) => NEAR.indexOf(a[0].slot) - NEAR.indexOf(b[0].slot));
  for (const [it, i] of list) { if (only && !only.has(i)) continue; const [x, y] = SH.SPOT[it.slot], s = (shown.has(i) ? SH.SCALE[SH.GOODS[it.id].크기] : SH.scaleOf(it)) * (i === pop ? grow : 1), wide = it.cover === 'box' ? 34 : 40 * s / .74; c.fillStyle = 'rgba(15,20,30,.28)'; c.beginPath(); c.ellipse(x, y, wide, 4.5, 0, 0, 7); c.fill(); SH.paint(c, it, x, y, s, { open: shown.has(i), hue: i, time }); }
};

// ── 셔터가 달린 가게 앞 ── 가게 문은 x 30~330, y 62~300. up은 셔터가 올라간 정도(0~1)다
SH.frontBack = (c, place, title) => { // 벽과 간판
  begin(c, 2); rect(0, 0, 360, 300, place === 'home' ? '#33475A' : { m: '#4A5D6B', i: '#5B5560', h: '#5A4A40' }[place]); for (let y = 0; y < 300; y += 14) { l(`M0 ${y}L360 ${y}`, .4, 'rgba(10,16,24,.5)'); for (let x = y % 28 ? 0 : 15; x < 360; x += 30) l(`M${x} ${y}L${x} ${y + 14}`, .4, 'rgba(10,16,24,.5)'); }
  if (title) { r(36, 8, 288, 46, 4, { m: '#2E8C86', i: '#D9A93A', h: '#7A4A26' }[place]); r(41, 13, 278, 36, 2, null, .7, 'rgba(255,255,255,.55)'); t(title, 180, 32, 25, place === 'i' ? INK : C.paper, 0, 900); for (const x of [70, 290]) { l(`M${x} 0L${x} 6`, 1.2); p(`M${x - 9} 9Q${x} -2 ${x + 9} 9Z`, C.coal, .9); } }
  rect(24, 58, 312, 242, INK);
};
SH.shutterFront = (c, up, { note = '', dents = true } = {}) => {
  const bottom = 300 - up * 238; c.save(); c.beginPath(); c.rect(30, 62, 300, 238); c.clip(); begin(c, 1.6);
  for (let y = bottom - 252; y < bottom - 2; y += 14) { if (y < 44) continue; rect(30, y, 300, 14, '#8D9AA3'); rect(30, y, 300, 5, '#B9C4CA'); rect(30, y + 11, 300, 3, '#5D6A74'); }
  if (dents) { c.save(); c.translate(0, bottom - 300); p('M52 206q10 8 24 2M262 124q-10 10 -20 3', null, 1, 'rgba(20,28,38,.45)'); t('주차 금지', 268, 250, 17, 'rgba(169,50,32,.75)', -.06, 900); if (note) at(110, 158, -.05, 1, () => { r(-54, -24, 108, 46, 2, C.paper, .9); t(note, 0, -2.5, note.length > 6 ? 15 : 19, INK, 0, 900); for (const x of [-46, 46]) rect(x - 8, -28, 16, 8, 'rgba(242,197,90,.85)'); }); c.restore(); }
  r(28, bottom - 9, 304, 9, 2, '#46525C'); r(166, bottom - 13, 28, 8, 3, C.coal, .9); c.restore(); begin(c, 2); l('M30 300L30 62L330 62L330 300', 1.6);
};

// 간판 글자 「셔터 열어」는 손으로 그린 획이다
const SIGN = ['M19 6L5 44M16 18L31 44M48 2L48 56M33 17L48 17M33 32L48 32', 'M8 8L32 8M8 26L30 26M8 8L8 45L35 45M51 2L51 56M38 26L51 26', 'M27 15a11.5 11.5 0 1 0 -23 0a11.5 11.5 0 1 0 23 0M47 1L47 31M33 9L47 9M33 21L47 21M11 37L47 37L47 46L11 46L11 56L49 56', 'M33 29a14 14 0 1 0 -28 0a14 14 0 1 0 28 0M50 2L50 56M36 29L50 29'];
SH.signArt = (c, x, y, s, color = C.paper, edge = INK) => { c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; for (const [w, k] of [[15, edge], [8.4, color]]) { if (!k) continue; let X = 0; for (let i = 0; i < 4; i++) { const q = new Path2D(SIGN[i]); c.save(); c.translate(X, [0, 2, -1, 1][i]); c.rotate([-.03, .02, -.02, .03][i]); c.lineWidth = w; c.strokeStyle = k; c.stroke(q); c.restore(); X += i === 1 ? 74 : 60; } } c.restore(); };
SH.SIGN_W = 250;

// 골목(홈)
SH.alleyArt = (c, time = 0) => {
  begin(c, 2); const sky = c.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, '#16263A'); sky.addColorStop(1, '#3C5568'); c.fillStyle = sky; c.fillRect(0, 0, 360, 300); o(318, 26, 13, '#F9E9A8', 0); o(312, 22, 12, '#1A2B40', 0); for (const [x, y] of [[30, 16], [92, 30], [140, 10], [212, 18], [266, 34], [344, 58]]) o(x, y, 1.2, '#F9E9A8', 0);
  p('M-4 74L-4 44L30 44L30 30L58 30L58 52L74 52L74 74Z', '#22354A', 1); p('M286 74L286 48L306 48L306 38L334 38L334 56L364 56L364 74Z', '#22354A', 1); for (const [x, y] of [[8, 54], [40, 40], [314, 48], [344, 64]]) rect(x, y, 7, 8, '#F4C95A');
  rect(0, 70, 360, 206, '#6B5148'); for (let y = 70; y < 276; y += 13) { l(`M0 ${y}L360 ${y}`, .4, 'rgba(20,12,12,.45)'); for (let x = (y / 13 | 0) % 2 ? 0 : 14; x < 360; x += 28) l(`M${x} ${y}L${x} ${y + 13}`, .4, 'rgba(20,12,12,.45)'); } rect(0, 276, 360, 24, '#46525C'); l('M0 276L360 276', 1.4); l('M40 288L110 288M170 291L260 291M300 287L350 287', .8, '#33404A');
  l('M0 60Q90 84 180 58T360 62M0 66Q100 92 190 62T360 70', .8, '#101A24');
  rect(66, 116, 228, 160, INK); c.save(); c.beginPath(); c.rect(72, 120, 216, 156); c.clip(); const g = c.createLinearGradient(0, 196, 0, 276); g.addColorStop(0, '#E8A93A'); g.addColorStop(1, '#FFE6A0'); c.fillStyle = g; c.fillRect(72, 120, 216, 156); // 셔터 아래로 새는 빛과 물건 윤곽
  for (const [id, x, s, real] of [['arcade', 112, .58, 1], ['moon', 160, .5, 1], ['gram', 206, .56, 1], ['clock', 252, .62, 1]]) SH.paint(c, { id, real: !!real }, x, 275, s, { thick: 1.6, time }); c.fillStyle = 'rgba(40,24,10,.34)'; c.fillRect(72, 120, 216, 156); c.restore(); begin(c, 1.5);
  c.save(); c.beginPath(); c.rect(72, 120, 216, 156); c.clip(); for (let y = 120; y < 212; y += 12) { rect(72, y, 216, 12, '#8D9AA3'); rect(72, y, 216, 4, '#B9C4CA'); rect(72, y + 9.6, 216, 2.4, '#5D6A74'); } r(70, 208, 220, 8, 2, '#46525C'); r(168, 204, 24, 7, 3, C.coal, .9); c.restore(); r(66, 116, 228, 162, 0, null, 1.6);
  const pool = c.createRadialGradient(180, 280, 8, 180, 280, 150); pool.addColorStop(0, 'rgba(255,214,120,.75)'); pool.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = pool; c.fillRect(0, 276, 360, 24);
  r(50, 62, 260, 52, 5, C.wine); r(55, 67, 250, 42, 3, null, .8, 'rgba(255,240,200,.6)'); SH.signArt(c, 90, 71, .72, '#FFF3CF'); for (const x of [78, 180, 282]) { l(`M${x} 50L${x} 58`, 1.6); p(`M${x - 10} 64Q${x} 50 ${x + 10} 64Z`, C.coal, .9); }
  // 가로등, 상자, 고양이
  l('M26 276L26 92Q26 78 42 78', 3.4, '#1B2430'); p('M34 78L56 78L50 70L40 70Z', C.coal, .9); const cone = c.createLinearGradient(0, 80, 0, 276); cone.addColorStop(0, 'rgba(255,226,140,.42)'); cone.addColorStop(1, 'rgba(255,226,140,.03)'); c.fillStyle = cone; c.beginPath(); c.moveTo(38, 80); c.lineTo(54, 80); c.lineTo(92, 276); c.lineTo(-4, 276); c.fill();
  r(304, 244, 48, 34, 2, C.kraft); r(322, 244, 12, 34, 0, '#E6CB98', .6); const w = Math.sin(time * 1.6) * 4, tail = `M344 240Q${353 + w} 236 ${348 + w} 219`; l(tail, 4.6); l(tail, 2.6, '#E9D9B8'); p('M314 244Q310 222 324 214Q342 212 348 244Z', '#F6EBD3'); p('M308 214L306 198L315 204Q321 202 327 204L336 198L334 214Q334 226 321 226Q308 226 308 214Z', '#F6EBD3'); soft('M307 199L315 204L318 212L308 212Z', '#E09A4E'); const wink = time % 5 > 4.8; if (wink) l('M313 214l4 0M325 214l4 0', 1); else { o(315, 214, 1.7, INK, 0, 2.4); o(327, 214, 1.7, INK, 0, 2.4); } p('M319.6 218L322.4 218L321 219.6Z', C.pink, .4);
};
