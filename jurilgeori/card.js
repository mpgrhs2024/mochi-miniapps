/* 줄일거리: 공유 카드 그림(1080×1350)
   화면이 어두워도 카드는 늘 흰 고지서로 그린다. 회사 로고는 넣지 않는다. */
var CARD = (function () {
  "use strict";
  var W = 1080, H = 1350, L = 104, R = 976, TOP = 60, END = 1290, TEAR = 1032;
  var BLUE = "#1A549C", RULE = "#2A68B2", HAIR = "#A6C3E3", CELL = "#E4EEF9", PAPER = "#FDFEFF", INK = "#10213B", MUTE = "#43567A", STAMP = "#B4231C";

  function font(w, s) { return w + " " + s + "px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"; }
  function text(g, s, x, y, w, size, color, align) {
    g.font = font(w, size);
    g.fillStyle = color;
    g.textAlign = align || "left";
    g.fillText(s, x, y);
  }
  function line(g, x1, y1, x2, y2, w, color) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
  function fit(g, s, w, size, room, min) {
    g.font = font(w, size);
    while (g.measureText(s).width > room && size > min) { size -= 2; g.font = font(w, size); }
    return size;
  }
  function short(g, s, w, size, room) {
    g.font = font(w, size);
    if (g.measureText(s).width <= room) return s;
    while (s.length > 1 && g.measureText(s + "…").width > room) s = s.slice(0, -1);
    return s + "…";
  }

  /* 파란 바탕 위의 흰 고지서. 자르는 선 양쪽 끝은 동그랗게 파인다. */
  function paper(g) {
    g.fillStyle = BLUE;
    g.fillRect(0, 0, W, H);
    g.fillStyle = PAPER;
    g.fillRect(60, TOP, W - 120, END - TOP);
    g.fillStyle = BLUE;
    [60, W - 60].forEach(function (x) { g.beginPath(); g.arc(x, TEAR, 20, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = CELL;
    g.fillRect(60, TOP, W - 120, 104);
    line(g, 60, TOP + 104, W - 60, TOP + 104, 4, RULE);
    g.setLineDash([3, 15]);
    g.lineCap = "round";
    line(g, 96, TEAR, W - 96, TEAR, 6, RULE);
    g.setLineDash([]);
    g.lineCap = "butt";
  }

  /* d: { head, month, label, won, tri: [[이름, 값]×3], rows: [[이름, 값]], more, stub: [윗줄, 아랫줄], stamp: [윗줄, 아랫줄] } */
  function draw(canvas, d) {
    var g = canvas.getContext("2d"), size, y, w, x;
    canvas.width = W;
    canvas.height = H;
    g.textBaseline = "alphabetic";
    paper(g);
    text(g, d.head, L, TOP + 69, 800, 42, BLUE);
    text(g, d.month, R, TOP + 68, 600, 36, BLUE, "right");

    text(g, d.label, L, 240, 700, 40, BLUE);
    size = fit(g, d.won, 800, 196, R - L - 86, 90);
    text(g, d.won, L - 4, 254 + size * .84, 800, size, INK);
    w = g.measureText(d.won).width;
    text(g, "원", L + w + 10, 254 + size * .84, 800, 74, INK);

    y = 486;
    g.fillStyle = CELL;
    g.fillRect(L, y, R - L, 52);
    x = [L, L + 330, L + 610, R];
    d.tri.forEach(function (t, i) {
      text(g, t[0], x[i] + 18, y + 37, 600, 28, MUTE);
      text(g, t[1], x[i] + 18, y + 104, 700, fit(g, t[1], 700, 42, x[i + 1] - x[i] - 30, 24), INK);
      if (i) line(g, x[i], y, x[i], y + 128, 2, HAIR);
    });
    line(g, L, y + 52, R, y + 52, 2, HAIR);
    g.strokeStyle = RULE;
    g.lineWidth = 3;
    g.strokeRect(L, y, R - L, 128);

    y = 676;
    d.rows.forEach(function (r) {
      g.font = font(700, 38);
      w = g.measureText(r[1]).width;
      text(g, short(g, r[0], 600, 38, R - L - w - 40), L, y, 600, 38, INK);
      text(g, r[1], R, y, 700, 38, INK, "right");
      line(g, L, y + 22, R, y + 22, 2, HAIR);
      y += 64;
    });
    /* 남은 줄은 고지서처럼 빈 괘선으로 둔다 */
    for (; y < 676 + 64 * 5; y += 64) line(g, L, y + 22, R, y + 22, 2, HAIR);
    if (d.more) text(g, d.more, L, y - 4, 500, 32, MUTE);

    text(g, d.stub[0], L, 1112, 600, 36, MUTE);
    text(g, d.stub[1], L, 1172, 800, fit(g, d.stub[1], 800, 50, d.stamp ? 640 : R - L, 34), INK);
    text(g, "줄일거리", L, 1246, 800, 40, BLUE);
    g.font = font(800, 40);
    w = g.measureText("줄일거리").width;
    text(g, "피클 미니앱", L + w + 18, 1245, 500, 30, MUTE);

    if (d.stamp) {
      g.save();
      g.translate(874, 1158);
      g.rotate(-.19);
      g.strokeStyle = STAMP;
      g.lineWidth = 8;
      g.beginPath();
      g.arc(0, 0, 92, 0, Math.PI * 2);
      g.stroke();
      text(g, d.stamp[0], 0, -6, 700, 34, STAMP, "center");
      text(g, d.stamp[1], 0, 46, 800, 50, STAMP, "center");
      g.restore();
    }
  }

  /* 글꼴이 준비되기를 잠깐만 기다린다 */
  function ready() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fonts = Promise.all([500, 600, 700, 800].map(function (w) { return document.fonts.load(w + " 40px Pretendard", "줄일거리"); }));
    var wait = new Promise(function (done) { setTimeout(done, 1200); });
    return Promise.race([fonts, wait]).catch(function () {});
  }
  return { draw: draw, ready: ready };
})();
