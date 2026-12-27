/* 심마니 퀴즈: 공유 카드 두 장 (1080×1350 PNG). 화면과 같은 약초를 Canvas에 다시 그린다.
 오늘의 표본지에는 문제와 답을 적지 않는다. */
const CARD = (() => {
 "use strict";
 const W = 1080, H = 1350, INK = "#26301F", MUTE = "#5F6652", LINE = "#BDB192", PAPER = "#F3EFE2", SHEET = "#FBF8EE", BERRY = "#A8231B";
 const HERB = { leaf: "#3B6536", edge: "#26401F", vein: "#A9BC93", soil: "#73522F", root: "#E9DDC0", pale: "#C9D3AE", bloom: SHEET, bud: "#B9C599", bell: "#8E97BD", bellEdge: "#4C5580", berry: BERRY, berryEdge: "#6E120D", shine: "#F3C9C2" };
 const font = (size, weight) => `${weight} ${size}px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;

 function text(g, s, x, y, size, weight, color = INK, align = "left") {
  g.font = font(size, weight); g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
 }
 const fill = (g, color, ...box) => { g.fillStyle = color; g.fillRect(...box); };
 const line = (g, color, w, ...box) => { g.strokeStyle = color; g.lineWidth = w; g.strokeRect(...box); };
 /* 폭에 맞춰 띄어쓰기에서 줄을 나눈다. 한 낱말이 너무 길면 글자에서 나눈다 */
 function wrap(g, s, width, size, weight) {
  g.font = font(size, weight);
  const rows = [""], fits = t => g.measureText(t).width <= width;
  s.split(" ").forEach(w => {
   const t = rows[rows.length - 1], a = t ? t + " " + w : w;
   if (fits(a)) { rows[rows.length - 1] = a; return; }
   if (t) rows.push("");
   [...w].forEach(c => { if (!fits(rows[rows.length - 1] + c)) rows.push(""); rows[rows.length - 1] += c; });
  });
  return rows;
 }
 function paper(day) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = W; c.height = H;
  fill(g, PAPER, 0, 0, W, H); fill(g, SHEET, 36, 36, W - 72, H - 72);
  line(g, INK, 3, 36, 36, W - 72, H - 72); line(g, LINE, 2, 48, 48, W - 96, H - 96);
  LETTER.paint(g, "심마니 퀴즈", 88, 152, 74, INK);
  text(g, day, W - 90, 148, 38, 600, MUTE, "right");
  return [c, g];
 }
 /* 약초 하나와, 대지에 붙이는 종이띠 */
 const WAIST = { 도라지: [.3, 21], 더덕: [.33, 27], 산삼: [.24, 23] };
 function herb(g, name, x, y, k) {
  ART.paint(g, name, x, y, k, HERB);
  [[-.045, 13], WAIST[name]].forEach((v, i) => {
   if (!v || name == "빈손" || (!i && name == "토끼풀")) return;
   const w = (v[1] + 12) * k, h = 6 * k;
   g.save(); g.translate(x + (i && name == "산삼" ? 5 * k : 0), y + v[0] * ART.LONG[i ? name : "산삼"] * k); g.rotate(i ? .04 : -.05);
   fill(g, PAPER, -w / 2, -h / 2, w, h); line(g, LINE, k, -w / 2, -h / 2, w, h); g.restore();
  });
 }
 function ready() {
  const f = document.fonts;
  if (!f || !f.load) return Promise.resolve();
  return Promise.race([Promise.all([600, 700, 800].map(w => f.load(w + " 40px Pretendard", "심마니"))), new Promise(done => setTimeout(done, 1200))]).catch(() => {});
 }

 /* d: { 날, 등급: [다섯], 점수, 이름, 알림 } */
 const today = d => ready().then(() => {
  const [c, g] = paper(d.날 + "의 산"), y = 424, col = (W - 176) / 5, sum = d.점수 + "점";
  fill(g, HERB.soil, 88, y - 1.5, W - 176, 3);
  d.등급.forEach((t, i) => {
   const x = 88 + col * (i + .5);
   herb(g, t, x, y, 2.12); LETTER.paint(g, t, x, 1072, 50, t == "산삼" ? BERRY : INK, "center");
  });
  fill(g, LINE, 88, 1100, W - 176, 2);
  text(g, sum, 84, 1220, 128, 800);
  LETTER.paint(g, d.이름, 118 + g.measureText(sum).width, 1220, 112, INK);
  text(g, d.알림 || "", W - 90, 1154, 34, 700, MUTE, "right");
  text(g, "맞는 답 중에서 남들이 안 쓸 답을 캐는 하루 5문제 퀴즈", 90, 1286, 31, 600, MUTE);
  return c.toDataURL("image/png");
 });
 /* d: { 제목, 답, 문제, 등급, 점수, 날 } */
 const past = d => ready().then(() => {
  const [c, g] = paper(d.날), y = 500, L = 528, R = W - 90 - L, win = d.등급 == "산삼", color = win ? BERRY : INK;
  fill(g, HERB.soil, 88, y - 1.5, 408, 3); herb(g, d.등급, 292, y, 2.7);
  text(g, d.제목, L, 290, 44, 700, MUTE);
  let size = 136, rows;
  do { size -= 8; rows = wrap(g, d.답, R, size, 800); } while (rows.length > (size > 88 ? 1 : 2) && size > 48);
  let v = 300 + size;
  rows.forEach(s => { text(g, s, L - size * .04, v, size, 800); v += size * 1.12; });
  v += 14; fill(g, LINE, L, v - size * .5, R, 2);
  wrap(g, d.문제, R, 42, 600).forEach(s => { text(g, s, L, v + 34, 42, 600); v += 56; });
  LETTER.paint(g, d.등급, L, v + 150, 112, color);
  text(g, d.점수 + "점", L, v + 226, 62, 800, color);
  if (win) { g.save(); g.translate(L + R / 2, v + 400); g.rotate(-.09); LETTER.paint(g, "심봤다!", 0, 40, 150, BERRY, "center"); g.restore(); }
  text(g, "맞는 답 중에서 남들이 안 쓸 답을", L, 1240, 31, 600, MUTE); text(g, "캐는 하루 5문제 퀴즈", L, 1284, 31, 600, MUTE);
  return c.toDataURL("image/png");
 });
 return { today, past };
})();
