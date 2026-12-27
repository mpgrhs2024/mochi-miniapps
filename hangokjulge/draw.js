/* 한곡줄게: 그림 두 장. 한 달 속지(album)와 한 곡 카드(single). 둘 다 1080 × 1350이다.
   바깥 그림과 글꼴 파일은 쓰지 않는다. 화면이 어두워도 카드는 늘 흰 종이로 그린다. */
var Draw = (function () {
  "use strict";
  var W = 1080, H = 1350, SPINE = 156, L = 204, R = 1036;
  var PAPER = "#FFFFFF", PRINT = "#000000", TAPE = "#FFD500", RULE = "#BFC6CE", MUTE = "#545A61";
  var PEN = { A: "#1A3DC1", B: "#C4122F" };
  var pen = true;   /* 볼펜 글꼴(Nanum Pen)이 있는 기기인지 */

  function hand(size) {
    return pen ? "400 " + size + "px \"Nanum Pen\", Pretendard, \"Apple SD Gothic Neo\", \"Noto Sans KR\", sans-serif" : "500 " + Math.round(size * .7) + "px Pretendard, \"Apple SD Gothic Neo\", \"Noto Sans KR\", sans-serif";
  }
  function print(weight, size) { return weight + " " + size + "px Pretendard, \"Apple SD Gothic Neo\", \"Noto Sans KR\", sans-serif"; }
  function num(size) { return "600 " + size + "px \"Barlow Condensed\", Pretendard, \"Apple SD Gothic Neo\", \"Noto Sans KR\", sans-serif"; }

  /* 이어 붙인 그림 문자가 반으로 갈라지지 않게 글자 단위로 나눈다 */
  function split(s) {
    if (window.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter("ko").segment(s), function (x) { return x.segment; });
    return Array.from(s);
  }
  function cut(g, s, max) {
    var c, lo = 0, hi, mid;
    if (g.measureText(s).width <= max) return s;
    c = split(s); hi = c.length;
    while (lo < hi) {
      mid = (lo + hi + 1) >> 1;
      if (g.measureText(c.slice(0, mid).join("").trim() + "…").width <= max) lo = mid; else hi = mid - 1;
    }
    return c.slice(0, lo).join("").trim() + "…";
  }
  function wrap(g, s, max) {
    var out = [], line = "";
    s.split(" ").forEach(function (word) {
      var t = line ? line + " " + word : word;
      if (g.measureText(t).width <= max) { line = t; return; }
      if (line) out.push(line);
      line = "";
      split(word).forEach(function (ch) {
        if (line && g.measureText(line + ch).width > max) { out.push(line); line = ch; } else line += ch;
      });
    });
    if (line) out.push(line);
    return out;
  }
  function put(g, s, x, y, font, color, align) {
    g.font = font; g.fillStyle = color; g.textAlign = align || "left"; g.fillText(s, x, y);
  }
  function line(g, x1, y, x2, w, color) { g.fillStyle = color; g.fillRect(x1, Math.round(y - w / 2), x2 - x1, w); }
  /* 날짜 숫자: 숫자 글꼴이 없는 기기에서도 제목 칸에 붙지 않게 40px 안에 넣는다 */
  function dayNum(g, s, x, y, size) {
    g.font = num(size);
    while (size > 16 && g.measureText(s).width > 40) { size -= 1; g.font = num(size); }
    put(g, s, x, y, num(size), PRINT);
  }
  /* 폭에 맞을 때까지 줄이고, 그래도 넘치면 말줄임표 */
  function shrink(g, s, max, size, min) {
    for (; size > min; size -= 2) { g.font = hand(size); if (g.measureText(s).width <= max) return { s: s, size: size }; }
    g.font = hand(min);
    return { s: cut(g, s, max), size: min };
  }

  function start(canvas) {
    canvas.width = W; canvas.height = H;
    var g = canvas.getContext("2d");
    g.textBaseline = "alphabetic";
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    return g;
  }
  /* 테이프 등: 옆으로 돌려 적은 이름과 앱 이름, 접는 선 */
  function spine(g, title) {
    var f;
    g.fillStyle = TAPE; g.fillRect(0, 0, SPINE, H);
    g.fillStyle = PRINT; g.fillRect(SPINE - 3, 0, 3, H);
    g.fillRect(28, 0, 2, H);
    g.save();
    g.translate(28 + (SPINE - 31) / 2, 0); g.rotate(Math.PI / 2);
    put(g, "한곡줄게", H - 52, 13, print(800, 36), PRINT, "right");
    f = shrink(g, title, H - 330, 112, 60);
    put(g, f.s, 52, f.size * .27, hand(f.size), PRINT);
    g.restore();
  }
  function stamp(g, x, y) {
    g.save(); g.translate(x, y); g.rotate(-.14);
    g.fillStyle = PAPER; g.fillRect(-92, -52, 184, 104);
    g.strokeStyle = PRINT; g.lineWidth = 7; g.strokeRect(-92, -52, 184, 104);
    put(g, "예시", 0, 23, print(800, 66), PRINT, "center");
    g.restore();
  }

  /* d: { title, month, names: {A, B}, songs: [{date, side, song, artist}], sample } */
  function album(canvas, d) {
    var g = start(canvas), TOP = 160, END = 1258, GAP = 44, col = (R - L - GAP) / 2;
    var by = { A: [], B: [] }, n, h;
    d.songs.forEach(function (s) { by[s.side].push(s); });
    n = Math.max(by.A.length, by.B.length, 1);
    h = n <= 10 ? 109 : (END - TOP - 4) / n;
    spine(g, d.title);
    ["A", "B"].forEach(function (side, k) {
      var x = L + k * (col + GAP), end = x + col, y, i, f;
      put(g, side + "면", x, 128, print(800, 38), PRINT);
      f = shrink(g, d.names[side], col - 96, 76, 44);
      put(g, f.s, x + 88, 130, hand(f.size), PEN[side]);
      line(g, x, TOP, end, 5, PRINT);
      for (y = TOP + 4 + h; y < END + 1; y += h) line(g, x, y, end, 2, RULE);
      by[side].forEach(function (s, i) { row(g, s, x, TOP + 4 + i * h, end, h); });
    });
    line(g, L, 1282, R, 2, PRINT);
    put(g, d.month, L, 1318, print(700, 28), PRINT);
    put(g, "모두 " + d.songs.length + "곡", R, 1318, print(700, 28), PRINT, "right");
    if (d.sample) stamp(g, 900, 1120);
  }
  function row(g, s, x, y, end, h) {
    var ink = PEN[s.side], left = x + 52, w = end - left, f, used, size, base;
    if (h >= 62) {   /* 두 줄: 제목 아래 가수. 키 큰 글자와 받침이 줄에 닿지 않게 글씨 높이로 자리를 잡는다 */
      size = Math.min(60, (h - 8) / 1.6);
      base = y + (h - size * 1.6) / 2 + size * .8;
      dayNum(g, String(+s.date.slice(8)), x + 2, base, Math.min(38, h * .46));
      f = shrink(g, s.song, w, size, 27);
      put(g, f.s, left, base, hand(f.size), ink);
      base += size * .19 + size * .62 * .8;
      g.font = hand(Math.min(size * .62, f.size * .9));
      if (s.artist) put(g, cut(g, s.artist, w), left, base, g.font, MUTE);
      return;
    }
    size = Math.min(42, h * .91); base = y + h * .785;
    dayNum(g, String(+s.date.slice(8)), x + 2, base, Math.min(30, h * .74));
    f = shrink(g, s.song, w, size, Math.min(size, 28));
    put(g, f.s, left, base, hand(f.size), ink);
    used = g.measureText(f.s).width + 14;
    if (s.artist && w - used > 70) {
      g.font = hand(size * .74);
      put(g, cut(g, s.artist, w - used), left + used, base, hand(size * .74), MUTE);
    }
  }

  /* d: { title, when, who, side, song, artist, note, next } */
  function single(canvas, d) {
    var g = start(canvas), ink = PEN[d.side], w = R - L, size = 210, rows, y, i, notes;
    spine(g, d.title);
    put(g, d.when, L, 112, print(700, 38), PRINT);
    put(g, d.who, L, 164, print(500, 38), PRINT);
    line(g, L, 204, R, 5, PRINT);
    for (; size > 76; size -= 6) {
      g.font = hand(size); rows = wrap(g, d.song, w);
      if (rows.length * size * .98 <= 520 && rows.length <= 5) break;
    }
    g.font = hand(size); rows = wrap(g, d.song, w);
    if (rows.length > 6) { rows = rows.slice(0, 6); rows[5] = cut(g, rows[5] + "…", w); if (rows[5].slice(-1) !== "…") rows[5] += "…"; }
    y = 236;
    for (i = 0; i < rows.length; i++) { y += size * .96; put(g, rows[i], L, y - size * .12, hand(size), ink); }
    if (d.artist) { y += 84 + size * .2; g.font = hand(84); put(g, cut(g, d.artist, w), L, y, hand(84), ink); }
    g.font = hand(66); notes = d.note ? wrap(g, d.note, w) : [];
    if (notes.length > 3) { notes = notes.slice(0, 3); notes[2] = cut(g, notes[2] + " …", w); }
    y = 1204 - 96 * 2;
    for (i = 0; i < 3; i++) {
      line(g, L, y + 96 * i, R, 2, RULE);
      if (notes[i]) put(g, notes[i], L, y + 96 * i - 18, hand(66), ink);
    }
    line(g, L, 1282, R, 2, PRINT);
    if (d.next) put(g, d.next, L, 1318, print(700, 28), PRINT);
    put(g, "둘이 채우는 한 달 테이프", R, 1318, print(700, 28), PRINT, "right");
  }

  /* 볼펜 글꼴이 있는지 본다. 이름만 같은 다른 글꼴과 폭을 견준다 */
  function look() {
    var g = document.createElement("canvas").getContext("2d"), t = "한곡줄게 번갈아 Aa";
    function w(f) { g.font = "40px " + f; return g.measureText(t).width; }
    pen = w("\"Nanum Pen\", monospace") !== w("monospace") || w("\"Nanum Pen\", serif") !== w("serif");
    return pen;
  }
  function ready() {
    var f = document.fonts, wait = new Promise(function (done) { setTimeout(done, 1500); });
    if (!f || !f.load) return Promise.resolve(look());
    return Promise.race([Promise.all(["40px \"Nanum Pen\"", "600 40px \"Barlow Condensed\"", "500 40px Pretendard", "700 40px Pretendard", "800 40px Pretendard"]
      .map(function (n) { return f.load(n, "한곡 12"); })), wait]).then(look, look);
  }
  return { album: album, single: single, ready: ready };
})();
