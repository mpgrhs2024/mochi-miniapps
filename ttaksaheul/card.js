/* 딱사흘: 완주 카드 (1080×1350 PNG). 재생지에 찍은 도장판 한 장이다.
   휴대폰이 어두운 화면이어도 카드는 밝은 종이로 만든다. */
var CARD = (function () {
  "use strict";
  var W = 1080, H = 1350, M = 72, IN = W - M * 2;
  var C = { paper: "#D2D1C8", sheet: "#E4E3DB", ink: "#22221E", mute: "#55554D", pale: "#CBCABF", blue: "#1B36A3", red: "#A32018" };
  var FIBER = ["#7C7B70", "#9A998E", "#3F4C8A", "#A8483B", "#F4F3EC"];

  function font(weight, size) { return weight + " " + size + 'px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif'; }
  function text(g, s, x, y, weight, size, color, align) {
    g.font = font(weight, size);
    g.textAlign = align || "left";
    g.fillStyle = color;
    g.fillText(s, x, y);
  }
  function wide(g, s) { return g.measureText(s).width; }

  /* 결심을 n줄로 나누는 방법 가운데 가장 고르게 나뉘는 것 */
  function split(g, words, n) {
    if (n === 1) return [words.join(" ")];
    var best = null, least = Infinity;
    for (var i = 1; i <= words.length - n + 1; i++) {
      var rows = [words.slice(0, i).join(" ")].concat(split(g, words.slice(i), n - 1));
      var w = Math.max.apply(null, rows.map(function (r) { return wide(g, r); }));
      if (w < least) { least = w; best = rows; }
    }
    return best;
  }
  /* 띄어쓰기 없는 긴 말은 여섯 글자마다 끊는다 */
  function pieces(s) {
    return s.split(/\s+/).reduce(function (out, w) {
      while (w.length > 8) { out.push(w.slice(0, 6)); w = w.slice(6); }
      return out.concat(w || []);
    }, []);
  }
  function fit(g, s, room) {
    var words = pieces(s), best = { size: 0 };
    g.font = font(900, 100);
    for (var n = 1; n <= Math.min(4, words.length); n++) {
      var rows = split(g, words, n), w = Math.max.apply(null, rows.map(function (r) { return wide(g, r); }));
      var size = Math.floor(Math.min(172, IN / w * 100, room / (n * 1.16)));
      if (size > best.size * 1.1) best = { size: size, rows: rows };
    }
    return best;
  }

  /* d: { text, range, count, cells: [{ date, late }], end } */
  function draw(canvas, d) {
    canvas.width = W;
    canvas.height = H;
    var g = canvas.getContext("2d");
    g.fillStyle = C.paper;
    g.fillRect(0, 0, W, H);
    STAMP.flecks(g, W, H, 1500, FIBER, 29);
    g.textBaseline = "alphabetic";

    "딱사흘".split("").forEach(function (c, i) { STAMP.letter(g, c, M + i * 74, 70, 62, C.ink); });
    text(g, d.count + " 완주", W - M, 122, 800, 46, C.ink, "right");
    g.fillStyle = C.ink;
    g.fillRect(M, 164, IN, 8);

    var top = 196, room = 430, t = fit(g, d.text, room), step = t.size * 1.16;
    var y = top + (room - t.rows.length * step) / 2 + t.size * .98;
    t.rows.forEach(function (r, i) { text(g, r, M - t.size * .04, y + i * step, 900, t.size, C.ink); });

    var side = IN / 3, by = 650, foot = 84;
    g.fillStyle = C.sheet;
    g.fillRect(M, by, IN, side + foot);
    g.save();
    g.beginPath();
    g.rect(M, by, IN, side + foot);
    g.clip();
    STAMP.flecks(g, W, H, 700, FIBER, 53);
    g.restore();
    d.cells.forEach(function (c, i) {
      var x = M + i * side;
      STAMP.letter(g, "딱사흘".charAt(i), x + side * .15, by + side * .15, side * .7, C.pale);
      STAMP.press(g, { word: i ? "했다" : "시작", date: c.date, note: c.late ? "늦게" : "" }, x + side / 2, by + side / 2, side * .93, C.blue, font);
      text(g, DAYS.names[i], x + side / 2, by + side + 56, 900, 44, C.ink, "center");
    });
    g.fillStyle = C.ink;
    g.fillRect(M + side - 2, by, 4, side + foot);
    g.fillRect(M + side * 2 - 2, by, 4, side + foot);
    g.fillRect(M, by + side - 2, IN, 4);
    g.strokeStyle = C.ink;
    g.lineWidth = 9;
    g.strokeRect(M + 4.5, by + 4.5, IN - 9, side + foot - 9);

    text(g, "작심삼일이면 완주.", M - 3, 1184, 900, 66, C.ink);
    text(g, d.range, M, 1248, 600, 38, C.mute);
    STAMP.press(g, { word: "완주", date: d.end, big: true }, W - M - 150, 1184, 306, C.red, font);
  }

  /* 글꼴이 준비되기를 잠깐만 기다린다 */
  function ready() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fonts = Promise.all([600, 800, 900].map(function (w) { return document.fonts.load(w + " 40px Pretendard", "딱사흘 완주"); }));
    var wait = new Promise(function (done) { setTimeout(done, 1200); });
    return Promise.race([fonts, wait]).catch(function () {});
  }
  return { draw: draw, ready: ready };
})();
