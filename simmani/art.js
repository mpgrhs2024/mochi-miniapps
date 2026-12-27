/* 심마니 퀴즈: 약초 다섯 가지. 모두 코드로 그린다.
 땅 높이가 y=0이고, 위쪽은 잎과 꽃, 아래쪽은 뿌리다. 드물수록 뿌리가 길다.
 같은 모양을 화면(SVG)과 카드(Canvas)에 함께 쓴다. */
const ART = (() => {
 "use strict";
 const LONG = { 토끼풀: 40, 냉이: 86, 도라지: 142, 더덕: 194, 산삼: 268, 빈손: 12, 싹: 6 };
 const TALL = { 토끼풀: 60, 냉이: 66, 도라지: 84, 더덕: 88, 산삼: 98, 빈손: 22, 싹: 20 };
 const SEED = { 토끼풀: 71, 냉이: 512, 도라지: 77, 더덕: 905, 산삼: 3003, 빈손: 5, 싹: 9 };
 const { sin, cos, pow, min, max, PI } = Math, f = v => Math.round(v * 10) / 10, at = (x, y) => f(x) + " " + f(y);
 let out, dice;
 const seed = n => { dice = () => (n = n * 16807 % 2147483647) / 2147483647; };
 /* 모양 하나: 길, 칠, 선, 선 굵기 */
 const put = (d, fill, line, w) => out.push([d, fill, line, w]);
 const line = (p, color, w) => put(curve(p), "", color, w);
 const seg = (...p) => "M" + p.map(q => at(...q)).join("L");

 /* 점들을 지나는 부드러운 선 */
 function curve(p, shut) {
  const n = p.length, g = i => p[shut ? (i + n) % n : max(0, min(i, n - 1))];
  let d = "M" + at(...p[0]);
  for (let i = 0; i < (shut ? n : n - 1); i++) {
   const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
   d += "C" + at(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + " " + at(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + " " + at(...c);
  }
  return d + (shut ? "Z" : "");
 }
 /* 굵기가 변하는 선: w는 0에서 1까지 갈 때의 반지름 */
 function thick(p, w, rough = 0) {
  const L = [], R = [], n = p.length;
  p.forEach(([x, y], i) => {
   const a = p[max(i - 1, 0)], b = p[min(i + 1, n - 1)], g = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2, r = () => w(i / (n - 1)) + rough * (dice() - .5);
   L.push([x + cos(g) * r(), y + sin(g) * r()]);
   R.unshift([x - cos(g) * r(), y - sin(g) * r()]);
  });
  return curve(L.concat(R), true);
 }
 /* 시작점에서 각도와 길이로 뻗는 휘어진 줄기 */
 function way(x, y, deg, len, bend, n = 8, shake = 0) {
  const p = [[x, y]]; let g = deg * PI / 180;
  for (let i = 0; i < n; i++) {
   g += bend / n + (shake && (dice() - .5) * shake);
   p.push([x += cos(g) * len / n, y += sin(g) * len / n]);
  }
  return p;
 }
 /* 곧게 내려가며 조금 흔들리는 뿌리 */
 const down = (x, y, len, n, sway, turn) => Array.from({ length: n + 1 }, (_, i) => [x + sin(i / n * turn) * sway + (i && i < n ? (dice() - .5) * 1.6 : 0), y + len * i / n]);
 /* 갈라진 뿌리를 한 몸으로: 바깥 선을 모두 긋고 나서 속을 칠한다 */
 function body(...list) { list.forEach(d => put(d, "", "soil", 2)); list.forEach(d => put(d, "root")); }
 /* 뿌리 주름 */
 function rings(p, w, from, to, gap = 1) {
  for (let i = from; i < to; i++) for (let k = 0; k < gap; k++) {
   const [q, n] = [p[i], p[i + 1]], u = k / gap, x = q[0] + (n[0] - q[0]) * u, y = q[1] + (n[1] - q[1]) * u, r = w((i + u) / (p.length - 1)) * .9;
   line([[x - r * (1 - dice() * .5), y - .6], [x - r * .1, y + 1.3], [x + r * (dice() * .9 + .1), y - .2]], "soil", .55);
  }
 }
 /* 잔뿌리 */
 function hair(p, count, len, from) {
  for (let i = 0; i < count; i++) {
   const q = p[min(p.length - 1, Math.floor((from + (1 - from) * dice()) * p.length))], s = i % 2 ? 1 : -1;
   line(way(...q, 90 - s * (35 + dice() * 40), len * (.5 + dice() * .8), s * (dice() * .9 + .2), 5, .5), "soil", .7);
  }
 }
 /* 잎 하나: shape는 0~1 위치에서의 반폭 비율. 잎맥까지 그린다 */
 function leaf(x, y, deg, len, wide, shape, veins) {
  const g = deg * PI / 180, c = cos(g), s = sin(g), L = [], R = [], n = 14, p = (t, h) => [x + c * len * t - s * wide * h, y + s * len * t + c * wide * h];
  for (let i = 0; i <= n; i++) { const h = shape(i / n, i); L.push(p(i / n, h)); if (i && i < n) R.unshift(p(i / n, -h)); }
  put(curve(L.concat(R), true), "leaf", "edge", .6);
  put(seg(p(0, 0), p(.93, 0)), "", "vein", .8);
  for (let i = 1; i <= veins; i++) { const t = i / (veins + 1), h = shape(min(1, t + .14), 0) * .74; put(seg(p(t, -h), p(t - .12, 0), p(t, h)), "", "vein", .5); }
 }
 const oval = t => pow(sin(PI * pow(t, .8)), .85), saw = (t, i) => oval(t) * (i % 2 ? 1 : .82);
 const ball = (x, y, r, ...c) => put(`M${at(x - r, y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, ...c);

 const DRAW = {
  토끼풀() {
   [[-104, 44, -.25], [-76, 38, .3], [-58, 25, .5]].forEach((v, i) => {
    const p = way(0, 0, ...v), [x, y] = p[8];
    line(p, "leaf", 1.5);
    if (i == 1) {
     for (let k = 0; k < 13; k++) line(way(x, y, -200 + k * 17, 6.5 + k % 2 * 2, 0, 3), "bud", 2.6);
     for (let k = 0; k < 9; k++) line(way(x, y, -190 + k * 25, 5.5, 0, 2), "bloom", 1.5);
     return ball(x, y + .5, 2.2, "leaf");
    }
    [-90, 28, 152].forEach(a => {
     leaf(x, y, a, 13 - i * 1.2, 8.4 - i * .8, t => t > .92 ? .42 * (1 - t) / .08 + .1 : sin(t * 1.9) * (t < .1 ? .7 : 1), 3);
     line([-.5, 0, .5].map(k => { const m = a * PI / 180 + k, r = k ? 7 : 8.6; return [x + cos(m) * r, y + sin(m) * r]; }), "pale", 1.3);
    });
   });
   for (let i = 0; i < 7; i++) line(way(0, -1, 40 + i * 17, 20 + dice() * 20, (dice() - .5) * .9, 6, .5), "soil", .9);
  },
  냉이() {
   const r = way(0, -2, 90, 86, .06, 12, .1);
   hair(r, 12, 17, .12);
   body(thick(r, t => 4.6 * pow(1 - t, .75) + .35, .5));
   rings(r, t => 4 * (1 - t), 1, 7);
   [-178, -2, -164, -16, -148, -32, -128, -52].forEach((a, i) => leaf(0, -2, a, 33 - i * 1.3, 6.6, (t, k) => (t < .12 ? .16 : .3 + t * .8) * (t > .84 ? (1 - t) / .16 : 1) * (k % 2 ? 1.12 : .42), 5));
   const s = way(0, -4, -88, 58, .14), petal = (x, y) => ball(x, y, 1.6, "bloom", "edge", .35);
   line(s, "leaf", 1.4);
   for (let i = 2; i < 8; i++) {
    const q = s[i], x = q[0] + (i % 2 ? 9 : -9), y = q[1] - 6;
    put(seg(q, [x, y]), "", "leaf", .8);
    if (i < 6) put("M" + at(x, y + 2.4) + "l-3 -5.4q1.8 -1 3 .8q1.2 -1.8 3 -.8Z", "leaf", "edge", .5);
    else for (let k = 0; k < 4; k++) petal(x + cos(k * 1.57) * 2, y + sin(k * 1.57) * 2);
   }
   for (let k = 0; k < 6; k++) petal(s[8][0] + cos(k) * 2.8, s[8][1] - 1 + sin(k) * 2.2);
  },
  도라지() {
   const w = t => (t < .07 ? 4 + t * 60 : 8.4) * pow(1 - t, .62) + .4, r = down(0, -3, 142, 14, 5, 4), k = way(r[5][0] + 3, r[5][1], 58, 54, .62, 8, .1);
   hair(r, 9, 20, .5); hair(k, 4, 12, .4);
   body(thick(r, w, 1), thick(k, t => 3.8 * (1 - t) + .3));
   rings(r, w, 1, 9);
   const s = way(0, -3, -93, 60, .14), x = s[8][0], y = s[8][1] - 7, p = (a, m) => at(x + cos(a) * m, y + sin(a) * m), five = [0, 1, 2, 3, 4].map(i => i * PI * .4 - PI / 2);
   line(s, "leaf", 1.8);
   [2, 3, 4, 5].forEach((k, i) => leaf(...s[k], i % 2 ? -24 : -156, 23 - i * 2, 6.6, saw, 4));
   put("M" + p(five[4] + .628, 11.4) + five.map(a => `Q${p(a - .34, 15)} ${p(a, 20.5)}Q${p(a + .34, 15)} ${p(a + .628, 11.4)}`).join("") + "Z", "bell", "bellEdge", .9);
   five.forEach(a => put(`M${p(a, 4)}L${p(a, 16)}M${p(a - .1, 6)}L${p(a - .22, 11.5)}M${p(a + .1, 6)}L${p(a + .22, 11.5)}`, "", "bellEdge", .55));
   ball(x, y, 2.6, "bloom", "bellEdge", .7);
  },
  더덕() {
   const w = t => t > .97 ? .4 : (4.4 + 8.6 * pow(sin(PI * min(1, t * 1.18 + .06)), .8)) * (t > .72 ? pow((1 - t) / .28, .8) : 1) * (1 + .13 * sin(t * 38));
   const r = down(0, -3, 196, 16, 5, 5.4), k = way(r[6][0] + 5, r[6][1], 52, 72, .8, 8, .2), m = way(r[8][0] - 5, r[8][1], 126, 54, -.7, 8, .2), limb = z => t => z * pow(1 - t, .8) + .3;
   hair(r, 8, 22, .55); hair(k, 5, 14, .4); hair(m, 4, 12, .4);
   body(thick(r, w, 2.2), thick(k, limb(4.6), 1.2), thick(m, limb(3.4), .8));
   rings(r, w, 1, 13, 2);
   put("M-1 0C2 -26 -3 -52 1 -84", "", "soil", 1.1);
   const s = Array.from({ length: 27 }, (_, i) => [sin(i * .62) * (6 + i * .16), -3 - i * 3]), [x, y] = s[24];
   line(s, "leaf", 1.6);
   [[6, -156], [6, -196], [10, -20], [10, 16], [15, -152], [15, -190], [20, -24], [20, 12]].forEach(([n, a], i) => leaf(...s[n], a, 21 - i * .8, 6.2, oval, 3));
   put(`M${at(x, y)}q9 -4 12 5`, "", "leaf", 1);
   put(`M${at(x + 6.5, y + 4)}q5.5 -4 11 0q-.5 7 2 10q-4 -1 -5 1.5q-2.5 -2.5 -5 0q-1 -2.5 -5 -1.5q2.5 -3 2 -10Z`, "pale", "edge", .8);
  },
  산삼() {
   const w = t => 5.6 + 4 * sin(PI * t * .95 + .1), limb = k => t => k * pow(1 - t, 1.02) + .35;
   const neck = way(0, -1, 98, 30, -.3, 7, .3), b = down(neck[7][0], neck[7][1] - 6, 78, 9, 2, 3), [x, y] = b[8];
   const L = way(x - 3, y - 14, 112, 166, -.42, 14, .16), R = way(x + 3, y - 14, 66, 148, .5, 14, .16), l = way(b[2][0] - 4, b[2][1], 142, 50, -.9, 8, .3), r = way(b[3][0] + 4, b[3][1], 34, 50, 1.1, 8, .3);
   hair(L, 12, 26, .3); hair(R, 11, 24, .3); hair(l, 5, 13, .4); hair(r, 5, 13, .4);
   body(thick(neck, t => 2.5 + 1.2 * Math.abs(sin(t * 9))), thick(l, limb(3.4), .4), thick(r, limb(3.6), .4), thick(L, limb(7), .7), thick(R, limb(6.8), .7), thick(b, w, .8));
   rings(b, w, 1, 7); rings(L, limb(6), 1, 6); rings(R, limb(6), 1, 6);
   const s = way(0, 0, -91, 56, .05), t = s[8];
   line(s, "leaf", 2);
   [[-176, 13], [-4, 13], [-128, 15], [-52, 15]].forEach((v, i) => {
    const p = way(...t, ...v, i % 2 ? .3 : -.3, 4);
    line(p, "leaf", 1.2);
    [-96, 96, -48, 48, 0].forEach(k => leaf(...p[4], v[0] + (i % 2 ? 16 : -16) + k, k ? (k * k > 4000 ? 11 : 17) : 22, k ? 3.7 : 4.8, saw, 3));
   });
   put(seg(t, [t[0], t[1] - 26]), "", "leaf", 1.2);
   for (let i = 0; i < 12; i++) {
    const m = Math.sqrt(i) * 2.9, x = t[0] + cos(i * 2.4) * m, y = t[1] - 32 + sin(i * 2.4) * m * .86;
    ball(x, y, 2.8, "berry", "berryEdge", .5); ball(x - .8, y - .9, .6, "shine");
   }
  },
  싹() {
   put("M0 2Q1 -5 0 -11", "", "leaf", 1.8);
   leaf(0, -10, -150, 13, 4.6, oval, 0); leaf(0, -10, -28, 14, 4.8, oval, 0);
  },
  빈손() {
   put("M-13 1q5 -9 13 -9t13 9q-6 4 -13 4t-13 -4ZM-17 4l3 1M15 5l4 -1M-3 9l2 1M7 9l3 1", "", "soil", 1);
   put("M-8 0q4 -5 8 -5t8 5", "", "soil", .7);
  }
 };
 const made = {};
 function parts(name) {
  if (!made[name]) { out = made[name] = []; seed(SEED[name]); DRAW[name](); }
  return made[name];
 }
 /* even가 참이면 다섯 뿌리의 땅 높이를 맞추려고 같은 크기의 칸에 그린다 */
 function svg(name, even) {
  const top = even ? 104 : TALL[name] + 6, h = even ? 380 : top + LONG[name] + 8;
  return `<svg class="herb" viewBox="-42 ${-top} 84 ${h}" width="84" height="${h}" aria-hidden="true">${parts(name).map(([d, fill, line, w]) => `<path d="${d}" fill="${fill ? `var(--h-${fill})` : "none"}"${line ? ` stroke="var(--h-${line})" stroke-width="${w}"` : ""}/>`).join("")}</svg>`;
 }
 /* 흙: 펜으로 콕콕 찍은 점과 짧은 선, 돌멩이 */
 function soil(n) {
  let d = "", s = ""; seed(n * 97 + 11);
  for (let i = 0; i < 150; i++) {
   const p = "M" + at(dice() * 200, 5 + dice() * 268), k = dice() * 5;
   if (dice() < .05) s += `${p}q${at(2 + k, -3 - k * .6)} ${f(6 + k)} 0q-1 ${f(3 + k * .4)} ${f(-6 - k)} 0Z`;
   else d += p + "l" + at(k * .5 + .2, (dice() - .5) * 1.6);
  }
  return `<svg viewBox="0 0 200 270" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="${d}" stroke="var(--h-soil)" stroke-width="1.1" stroke-linecap="round"/><path d="${s}" fill="var(--h-root)" stroke="var(--h-soil)" stroke-width=".8"/></svg>`;
 }
 /* 카드에 그릴 때 쓴다. color는 이름을 색으로 바꾸는 표 */
 function paint(g, name, x, y, k, color) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = "round";
  parts(name).forEach(([d, fill, line, w]) => {
   const s = new Path2D(d);
   if (fill) { g.fillStyle = color[fill]; g.fill(s); }
   if (line) { g.strokeStyle = color[line]; g.lineWidth = w; g.stroke(s); }
  });
  g.restore();
 }
 return { svg, paint, soil, LONG, TALL };
})();
