/* 시킬거리: 이번 달 아낀 시간 영수증 (1080×1350 PNG)
   빨강은 인쇄, 파랑은 볼펜. 건수는 식당 주문서처럼 바를 정(正) 자로 긋는다. */
var RECEIPT = (function () {
  "use strict";
  var W = 1080, H = 1350, L = 150, R = 930;
  var RED = "#B51A29", PAPER = "#F6F4EF", INK = "#1D1B18", MUTE = "#5F5A51", PEN = "#1F3FA6";

  function font(weight, size) {
    return weight + " " + size + 'px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  }
  function text(g, s, x, y, weight, size, color, align) {
    g.font = font(weight, size);
    g.fillStyle = color;
    g.textAlign = align || "left";
    g.fillText(s, x, y);
    return g.measureText(s).width;
  }
  /* 글자 사이를 띄운 제목. 모든 브라우저에서 같게 보이도록 한 글자씩 놓는다 */
  function title(g, s, y, size, gap) {
    var chars = s.split(""), total = 0;
    g.font = font(800, size);
    chars.forEach(function (c) { total += g.measureText(c).width; });
    total += gap * (chars.length - 1);
    var x = (W - total) / 2;
    chars.forEach(function (c) { var w = g.measureText(c).width; text(g, c, x, y, 800, size, INK); x += w + gap; });
  }
  function line(g, x1, y1, x2, y2, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "butt";
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
  function double(g, y) { line(g, L, y, R, y, 5, RED); line(g, L, y + 11, R, y + 11, 5, RED); }

  /* 바를 정 자의 다섯 획 (0~1 칸 안의 좌표) */
  var STROKES = [[.06, .1, .95, .07], [.5, .1, .49, .93], [.52, .48, .88, .46], [.2, .45, .21, .92], [0, .95, 1, .91]];
  function tally(g, x, y, count, size) {
    var shown = Math.min(count, 15);
    g.strokeStyle = PEN;
    g.lineWidth = size * .12;
    g.lineCap = "round";
    for (var i = 0; i < shown; i++) {
      var s = STROKES[i % 5], ox = x + Math.floor(i / 5) * size * 1.32;
      g.beginPath();
      g.moveTo(ox + s[0] * size, y + s[1] * size);
      g.lineTo(ox + s[2] * size, y + s[3] * size);
      g.stroke();
    }
    /* 正 세 개를 넘으면 점 세 개로 더 있다고 알린다 */
    if (count > shown) for (i = 0; i < 3; i++) {
      g.fillStyle = PEN;
      g.beginPath();
      g.arc(x + size * (4.15 + i * .3), y + size * .52, size * .075, 0, 7);
      g.fill();
    }
  }
  function paper(g) {
    var top = 62, bottom = H - 62, left = 92, right = W - 92, n = 28, step = (right - left) / n, i;
    g.fillStyle = RED;
    g.fillRect(0, 0, W, H);
    g.fillStyle = PAPER;
    g.beginPath();
    g.moveTo(left, top + 18);
    for (i = 0; i < n; i++) { g.lineTo(left + step * (i + .5), top); g.lineTo(left + step * (i + 1), top + 18); }
    for (i = n; i > 0; i--) { g.lineTo(left + step * i, bottom - 18); g.lineTo(left + step * (i - .5), bottom); }
    g.lineTo(left, bottom - 18);
    g.closePath();
    g.fill();
  }
  function row(g, name, value, y) {
    text(g, name, L, y, 600, 44, INK);
    text(g, value, R, y, 800, 50, PEN, "right");
    line(g, L, y + 30, R, y + 30, 2, "#D5969B");
  }

  /* d: { year, month, until, count, done, time, top: [[이름, 건수]], sample } */
  function draw(canvas, d) {
    canvas.width = W;
    canvas.height = H;
    var g = canvas.getContext("2d");
    g.textBaseline = "alphabetic";
    paper(g);
    title(g, "시킬거리", 218, 92, 30);
    double(g, 262);
    text(g, d.year + "년 " + d.month + "월", L, 344, 600, 42, INK);
    if (d.until) text(g, d.until, R, 344, 600, 42, MUTE, "right");

    row(g, "맡긴 일", d.count + "건", 436);
    row(g, "된 일", d.done + "건", 530);

    text(g, "아낀 시간", L, 640, 700, 42, RED);
    text(g, "어림값", R, 640, 500, 36, MUTE, "right");
    var size = 128;
    g.font = font(800, size);
    while (g.measureText("약 " + d.time).width > R - L && size > 60) { size -= 4; g.font = font(800, size); }
    text(g, "약 " + d.time, L, 768, 800, size, PEN);
    line(g, L, 812, R, 812, 2, "#D5969B");

    text(g, "가장 많이 시킨 묶음", L, 892, 700, 42, RED);
    if (!d.top.length) text(g, "아직 없어요", L, 970, 500, 42, MUTE);
    d.top.forEach(function (t, i) {
      var y = 972 + i * 82;
      text(g, String(i + 1), L, y, 800, 44, RED);
      text(g, t[0], L + 54, y, 700, 46, INK);
      tally(g, 520, y - 42, t[1], 48);
      text(g, t[1] + "건", R, y, 700, 44, PEN, "right");
    });

    double(g, 1176);
    text(g, "피클에게 시킨 심부름 영수증", W / 2, 1244, 700, 42, INK, "center");

    if (d.sample) {
      g.save();
      g.translate(852, 174);
      g.rotate(-.16);
      g.strokeStyle = RED;
      g.lineWidth = 7;
      g.strokeRect(-84, -50, 168, 92);
      text(g, "예시", 0, 18, 800, 64, RED, "center");
      g.restore();
    }
  }

  /* 글꼴이 준비되기를 잠깐만 기다린다 */
  function ready() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fonts = Promise.all([500, 600, 700, 800].map(function (w) { return document.fonts.load(w + " 40px Pretendard", "시킬거리"); }));
    var wait = new Promise(function (done) { setTimeout(done, 1200); });
    return Promise.race([fonts, wait]).catch(function () {});
  }
  return { draw: draw, ready: ready };
})();
