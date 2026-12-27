'use strict';
// 물감 한 방울 (12/13) 그림일기 카드. 1080×1350 그림 한 장으로 만든다. 원래 색은 싣지 않는다.
// 도장을 찍는 자리(그림 칸 360×288 안의 가운데 점). 그림마다 칠한 곳을 가장 덜 가리는 데를 골라 두었다.
const SPOT = [[204, 48], [168, 48], [210, 240], [186, 48], [312, 240], [228, 48], [258, 48], [312, 126], [312, 234], [252, 48], [48, 240], [240, 48], [144, 48], [144, 48]];
MG.card = (page, mine, both) => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), L = 60, W = 960, H = 768, TOP = 150, GRID = 936, cell = W / MG.COLS, pic = MG.PICS[page.id], score = MG.score(page.rounds, mine), rank = MG.rank(score);
  const font = size => `${size}px Jua, Pretendard, sans-serif`; c.words = MG.signs(page.id);   // 카드에 쓴 글자를 모아 둔다. 글꼴이 다 왔는지 볼 때 쓴다
  const word = (text, x, y, size, align = 'left', color = '#3A3732') => { g.font = font(size); g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); c.words += text; };
  g.fillStyle = '#FFFEFA'; g.fillRect(0, 0, 1080, 1350);
  // 날짜와 제목
  word(page.pair ? '짝꿍이랑' : page.day ? `${page.day.slice(0, 4)}년 ${MG.dayText(page.day)}` : `연습장 ${page.no}쪽`, L, 54, 42);
  word(`제목: ${pic.day}`, L, 112, 42);
  if (page.day) { // 날씨 그림 다섯 개. 고른 것에 동그라미를 친다.
    const rec = MG.dayOf(page.day), at = rec ? rec.날씨 : -1;
    word('날씨', L + W - 408, 54, 34);
    MG.SKY.forEach((name, i) => { sky(g, i, L + W - 308 + i * 68, 54); if (i === at) { g.strokeStyle = '#C02B34'; g.lineWidth = 5; g.beginPath(); g.ellipse(L + W - 308 + i * 68, 54, 33, 31, 0.2, 0.4, 6.9); g.stroke(); } });
  }
  // 그림
  const art = document.createElement('canvas'); art.width = W; art.height = H;
  const a = art.getContext('2d'); a.fillStyle = MG.PAPER; a.fillRect(0, 0, W, H); MG.paint(a, page.id, { k: W / MG.W, x: 0, y: 0 }, { colors: MG.tint(page, mine), done: 1 });
  g.drawImage(art, L, TOP); g.strokeStyle = '#4E4A44'; g.lineWidth = 3; g.strokeRect(L, TOP, W, H);
  // 원고지
  g.strokeStyle = '#E3B3AC'; g.lineWidth = 2;
  for (let r = 0; r <= MG.ROWS; r++) { g.beginPath(); g.moveTo(L, GRID + r * cell); g.lineTo(L + W, GRID + r * cell); g.stroke(); }
  for (let i = 0; i <= MG.COLS; i++) { g.beginPath(); g.moveTo(L + i * cell, GRID); g.lineTo(L + i * cell, GRID + MG.ROWS * cell); g.stroke(); }
  MG.grid(MG.diary(page, mine)).forEach((row, r) => row.forEach((t, i) => word(t.trim(), L + (i + 0.5) * cell, GRID + (r + 0.54) * cell, t.length > 1 ? 40 : 45, 'center')));
  // 도장
  const two = both && both.map(v => MG.score(page.rounds, v)), top = two ? (two[0] === two[1] ? '비겼어요' : (two[0] > two[1] ? '토끼' : '거북이') + ' 승') : rank.stamp;
  g.save(); g.translate(L + SPOT[page.id][0] * W / MG.W, TOP + SPOT[page.id][1] * W / MG.W); g.rotate(-0.19); g.fillStyle = 'rgba(255,254,250,.9)'; g.strokeStyle = '#C02B34';
  g.beginPath(); g.arc(0, 0, 106, 0, 7); g.fill(); g.lineWidth = 7; g.stroke(); g.beginPath(); g.arc(0, 0, 92, 0, 7); g.lineWidth = 3; g.stroke();
  const rows = top.length > 5 ? top.split(' ') : [top], low = rows.length > 1;   // 긴 말은 두 줄로 써야 안쪽 테두리에 닿지 않는다
  rows.forEach((t, i) => word(t, 0, low ? -50 + i * 33 : -24, 32, 'center', '#C02B34')); word(two ? two.join(':') : `${score}/20`, 0, low ? 36 : 28, low ? 46 : 52, 'center', '#C02B34'); g.restore();
  // 맨 아래
  const boost = MG.boostText(MG.boost(page.rounds, mine));
  word(two ? '둘이 함께 그린 그림' : [rank.name, boost].filter(Boolean).join(' · '), L, 1314, 32);
  const name = '피클 미니앱 물감 한 방울'; word(name, L + W, 1314, 32, 'right'); MG.stage.bead(L + W - g.measureText(name).width - 24, 1319, 11, '#0A63C4', g);
  return c;
};
// 날씨 그림: 해, 구름, 우산, 눈사람, 바람
const sky = (g, kind, x, y) => {
  g.save(); g.translate(x, y); g.strokeStyle = '#3A3732'; g.lineWidth = 3.2; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (kind === 0) { g.arc(0, 0, 9, 0, 7); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; g.moveTo(14 * Math.cos(t), 14 * Math.sin(t)); g.lineTo(20 * Math.cos(t), 20 * Math.sin(t)); } }
  if (kind === 1) { g.moveTo(-14, 10); g.bezierCurveTo(-26, 8, -20, -8, -10, -5); g.bezierCurveTo(-8, -18, 9, -18, 10, -5); g.bezierCurveTo(24, -8, 25, 10, 13, 10); g.closePath(); }
  if (kind === 2) { g.moveTo(-19, 1); g.bezierCurveTo(-17, -23, 17, -23, 19, 1); g.closePath(); g.moveTo(0, 1); g.lineTo(0, 14); g.bezierCurveTo(0, 20, 8, 20, 8, 14); }
  if (kind === 3) { g.arc(0, -10, 8, 0, 7); g.moveTo(12, 9); g.arc(0, 9, 12, 0, 7); g.moveTo(-2, 6); g.lineTo(-2, 6.1); g.moveTo(-2, 12); g.lineTo(-2, 12.1); }
  if (kind === 4) { g.moveTo(-19, -6); g.lineTo(6, -6); g.bezierCurveTo(16, -6, 14, -19, 5, -16); g.moveTo(-19, 3); g.lineTo(12, 3); g.bezierCurveTo(24, 3, 21, 18, 10, 14); g.moveTo(-14, 11); g.lineTo(0, 11); }
  g.stroke(); g.restore();
};
