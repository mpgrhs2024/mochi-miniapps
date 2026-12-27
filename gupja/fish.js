// 붕어빵의 뼈대. 좌표는 400×300 칸이고 머리가 왼쪽이다
const BODY = 'M32 154C32 118 72 78 126 64C146 34 214 26 246 61C276 74 296 92 309 114C322 95 348 70 379 58C386 62 376 98 372 122C369 142 370 164 374 186C378 208 388 234 380 239C350 229 324 206 309 187C292 207 270 223 241 233C230 254 204 256 196 241C176 244 156 243 142 239C131 254 110 250 106 231C64 215 32 190 32 154Z';
const FIN = 'M162 150C178 138 206 146 222 166C228 178 224 190 212 194C192 198 172 188 162 172C158 164 158 156 162 150Z';
const EYE = [92, 128];
// 무엇을 문 머리: 벌린 입의 앞쪽 윤곽과, 두 턱 사이의 빈 곳
const JAW = ['M88 166C70 150 52 138 22 134C10 132 8 118 18 110C44 90 84 74 ', 'C92 234 50 225 28 213C15 206 18 194 30 192C54 188 74 180 88 166Z'], GAPE = 'M88 166C70 150 52 138 22 134L-60 124L-60 202L30 192C54 188 74 180 88 166Z';
const BITE = BODY.replace('M32 154C32 118 72 78 ', JAW[0]).replace('C64 215 32 190 32 154Z', JAW[1]);
function fishLines(c, o = {}) {
  const line = (v, w, d) => { c.strokeStyle = `rgb(${v},${v},${v})`; c.lineWidth = w; c.stroke(typeof d === 'string' ? p2(d) : d); };
  // 비늘: 머리 쪽이 꼬리 쪽을 덮는 기와처럼, 꼬리부터 그린다
  c.save(); c.clip(p2('M134 80C190 58 262 76 304 116C311 140 311 162 304 186C264 222 192 236 128 224C148 180 150 124 134 80Z'));
  for (let i = 9; i >= 0; i--) for (let j = 0; j < 9; j++) {
    const x = 128 + i * 18.5, y = 62 + j * 22 + (i % 2) * 11, g = c.createLinearGradient(x - 14, 0, x + 15, 0);
    g.addColorStop(0, '#5c5c5c'); g.addColorStop(.55, '#8c8c8c'); g.addColorStop(.92, '#dedede'); g.addColorStop(1, '#969696');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 16, 14, 0, 0, 7); c.fill(); c.strokeStyle = '#3c3c3c'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 16.4, 14.4, 0, -1.4, 1.4); c.stroke();
  }
  c.restore();
  // 아가미 덮개
  line(200, 9, 'M126 82C146 118 146 186 121 224'); line(58, 4, 'M135 80C156 118 156 186 130 226');
  // 등지느러미, 꼬리, 배지느러미의 결
  line(72, 3.4, 'M136 76C172 60 214 59 250 76');
  for (let i = 0; i < 7; i++) line(214, 5, `M${148 + i * 15.5} ${68 - Math.sin(i / 6 * 3.14) * 6}L${155 + i * 14.5} ${50 - Math.sin(i / 6 * 3.14) * 10}`);
  line(64, 4.5, 'M311 116C321 138 321 164 311 188');
  for (let i = -3; i <= 3; i++) { line(212, 6.5, `M${326 - Math.abs(i) * 1.5} ${151 + i * 8}Q348 ${151 + i * 15} ${368 - Math.abs(i)} ${149 + i * 24}`); }
  for (const [x, y] of [[113, 229], [123, 233], [206, 234], [217, 234], [228, 230]]) line(206, 4, `M${x} ${y}L${x + 4} ${y + 13}`);
  // 옆지느러미
  c.fillStyle = '#9a9a9a'; c.fill(p2(FIN)); line(222, 4.5, FIN); for (let i = 0; i < 4; i++) line(i % 2 ? 90 : 90, 3, `M${172 + i * 3} ${158 + i * 8}Q192 ${156 + i * 10} ${212 - i * 2} ${166 + i * 8}`);
  // 볼과 입. 덜 익었으면 시무룩하고, 무엇을 물었으면 따로 그린다
  if (o.mouth !== 0) { const [mx, my, mr] = o.mouth || [51, 162, 0], z = o.sad ? -1 : 1; c.save(); c.translate(mx, my); c.rotate(mr); line(54, 5.4, `M-16 ${z * 2}Q0 ${z * 13} 16 ${z * 3}`); line(208, 5, `M-15 ${z * -8}Q0 ${z * 2} 17 ${z * -6}`); c.restore(); }
  line(96, 3, 'M58 124L58 125');
  if (o.sad) { line(44, 6.5, 'M76 124Q92 138 108 124'); line(216, 5, 'M78 114Q92 124 106 114'); }
  else if (!o.noEye) { line(218, 7, 'M108 128A16 16 0 1 1 107.9 127'); c.fillStyle = '#4c4c4c'; c.beginPath(); c.arc(...EYE, 11, 0, 7); c.fill(); c.fillStyle = '#d8d8d8'; c.beginPath(); c.arc(EYE[0], EYE[1], 5.4, 0, 7); c.fill(); }
}
// 가장자리의 바삭한 날개. grow는 넓이
let rim = null;
function rimOf() { if (!rim) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', BODY); const L = e.getTotalLength(); rim = Array.from({ length: 260 }, (_, i) => { const q = e.getPointAtLength(L * i / 260), r = e.getPointAtLength((L * i / 260 + 3) % L), a = Math.atan2(r.y - q.y, r.x - q.x); return [q.x, q.y, Math.sin(a), -Math.cos(a)]; }); } return rim; }
function wing(c, grow) {
  c.lineWidth = grow; c.stroke(p2(BODY));
  rimOf().forEach(([x, y, nx, ny], i) => { const k = grow * (.34 + .62 * noise(i * .12, 4) + .2 * noise(i * .5, 8)), r = grow * .2 + 2 + 2.4 * noise(i * 1.3, 11); c.beginPath(); c.arc(x + nx * k, y + ny * k, r, 0, 7); c.fill(); if (!(i % 2)) { c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + nx * k, y + ny * k); c.stroke(); } });
}
// 넓은 날개에 보글보글 올라온 거품 자국
const bubbles = grow => c => rimOf().forEach(([x, y, nx, ny], i) => { const k = noise(i * .9, 2), d = grow * (.42 + .6 * noise(i * .6, 6)), r = 2 + (k - .4) * 7; if (k < .5) return; c.fillStyle = '#d2d2d2'; c.beginPath(); c.arc(x + nx * d, y + ny * d, r + 1.6, 0, 7); c.fill(); c.fillStyle = '#585858'; c.beginPath(); c.arc(x + nx * d, y + ny * d, r, 0, 7); c.fill(); });
