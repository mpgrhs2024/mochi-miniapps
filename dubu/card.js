// 공유 카드 두 장. 1080×1350 PNG. 함정 이름과 깨는 법은 적지 않고, 도전장에는 심은 자리를 그리지 않는다.
'use strict';
const CARD_W = 1080, CARD_H = 1350;
function cardCanvas(draw) {                         // 카드는 언제나 밝은 종이에 찍는다
  const c = document.createElement('canvas'), was = [g, K, zoom, calm]; c.width = CARD_W; c.height = CARD_H;
  g = c.getContext('2d'); K = INKS.light; zoom = 3; calm = true;
  try {
    g.fillStyle = K.paper; g.fillRect(0, 0, CARD_W, CARD_H);
    g.fillStyle = K.green; g.fillRect(0, 0, CARD_W, 104); g.beginPath(); for (let x = 0; x < CARD_W; x += 36) { g.moveTo(x, 103); g.lineTo(x + 18, 124); g.lineTo(x + 36, 103); } g.fill();
    letters('두부 살려', 206, 54, 54, { color: K.tofu, rim: null }); plain('피클 미니앱', CARD_W - 60, 68, 36, K.tofu, 'right');
    draw();
  } finally { [g, K, zoom, calm] = was; }
  return c;
}
const plain = (text, x, y, size, color = K.ink, align = 'left', bold = 800) => { g.font = `${bold} ${size}px ${FACE}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(text, x, y); };
function cardRoom(room, marks, y, skin) {           // 방 그림. 처음 들어온 모습 그대로라 함정이 드러나지 않는다
  const w = newWorld(room), s = 3; g.save(); g.translate(60 + 9, y + 8); g.fillStyle = K.t3; g.fillRect(0, 0, 960, 720); g.restore();
  g.save(); g.beginPath(); g.rect(60, y, 960, 720); g.clip(); g.translate(60, y); g.scale(s, s);
  const kind = kindOf(room); wallpaper(kind); KITCHEN[kind](); const rows = gridOf(room); pits(rows); ground(rows, kind);
  bare(w, { marks, skin }); g.restore(); g.lineWidth = 6; g.strokeStyle = K.ink; g.strokeRect(60, y, 960, 720);
}
function fitLetters(text, x, y, size, wide, more = {}) { const w = letterWidth(text, size), s = Math.min(size, size * wide / w); letters(text, x + Math.min(w, wide) / 2, y, s, more); return Math.min(w, wide); }
// 방 카드. head는 '3번 방에서', count는 눌린 횟수
const roomCard = ({ room, head, count, marks, slow, stamp, skin }) => cardCanvas(() => {
  fitLetters(head, 64, 180, 62, 700, { color: K.tofu }); const w = fitLetters(`${count}번`, 70, 354, 142, 760, { color: K.green, out: .07 });
  if (slow) { rr(66 + w + 36, 366, 178, 62, 10); line(5); plain('천천히', 66 + w + 125, 411, 42, K.ink, 'center'); }
  if (stamp) at(900, 300, () => { g.scale(4.7, 4.7); stampMark(0, 0); }); else at(850, 226, () => { g.scale(6.6, 6.6); flat(0, 26, {}); flat(3, 20, {}); flat(-2, 14, {}); });
  cardRoom(room, marks, 470, skin); plain('나보다 덜 눌릴 수 있어?', 60, 1284, 52);
});
// 도전장 카드
const dareCard = ({ room, foods, skin }) => cardCanvas(() => {
  fitLetters('이 방에 뭔가를 심었다', 64, 196, 70, 952, { color: K.tofu }); cardRoom(room, [], 262, skin);
  plain('비밀 재료', 60, 1056, 40, K.soft);
  foods.forEach((f, i) => { const x = 60 + i * 326, h = 146; print(() => rr(x, 1078, 308, h, 12), K.tofu, 6, K.ink, 7); const s = Math.min(74, 258 / letterWidth(f, 1)); letters(f, x + 154, 1078 + h / 2, s, { color: K.green, rim: null, off: 0 }); });
  plain('두부 살려의 친구 함정에 차례로 넣어 봐', 60, 1300, 44);
});
