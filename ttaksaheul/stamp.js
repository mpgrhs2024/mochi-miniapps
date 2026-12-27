/* 딱사흘: 파낸 글자, 고무도장, 재생지
   글자는 글꼴을 쓰지 않고 자모를 네모로 파서 만든다. 화면(SVG)과 완주 카드(Canvas)가 같은 모양을 쓴다. */
var STAMP = (function () {
  "use strict";

  /* 자모. 모두 시계 방향으로 그려서 겹쳐도 구멍이 나지 않는다 */
  function box(x, y, w, h) { return "M" + x + " " + y + "h" + w + "v" + h + "h" + -w + "z"; }
  function ring(cx, cy, rx, ry, t) {
    var ix = rx - t, iy = ry - t * .82;
    return "M" + (cx - rx) + " " + cy + "a" + rx + " " + ry + " 0 1 1 " + 2 * rx + " 0a" + rx + " " + ry + " 0 1 1 " + -2 * rx + " 0z" +
      "M" + (cx - ix) + " " + cy + "a" + ix + " " + iy + " 0 1 0 " + 2 * ix + " 0a" + ix + " " + iy + " 0 1 0 " + -2 * ix + " 0z";
  }
  var J = {
    "ㄱ": function (x, y, w, h, t, v) { return box(x, y, w, t) + box(x + w - v, y, v, h); },
    "ㄴ": function (x, y, w, h, t, v) { return box(x, y, v, h) + box(x, y + h - t, w, t); },
    "ㄷ": function (x, y, w, h, t, v) { return box(x, y, w, t) + box(x, y, v, h) + box(x, y + h - t, w, t); },
    "ㄹ": function (x, y, w, h, t, v) {
      var m = y + (h - t) / 2;
      return box(x, y, w, t) + box(x + w - v, y, v, m - y + t) + box(x, m, w, t) + box(x, m, v, y + h - m) + box(x, y + h - t, w, t);
    },
    "ㅅ": function (x, y, w, h, t, v) {
      var c = x + w / 2, k = v * .56, n = y + h * .36, s = v * 1.2;
      return "M" + (c - k) + " " + y + "h" + 2 * k + "V" + n + "L" + (x + w) + " " + (y + h) + "h" + -s + "L" + c + " " + (n + h * .26) + "L" + (x + s) + " " + (y + h) + "h" + -s + "L" + (c - k) + " " + n + "z";
    },
    "ㅈ": function (x, y, w, h, t, v) { return box(x, y, w, t) + J["ㅅ"](x, y + t - 1, w, h - t + 1, t, v); },
    "ㅇ": function (x, y, w, h, t) { return ring(x + w / 2, y + h / 2, w / 2, h / 2, t); },
    "ㅎ": function (x, y, w, h, t) {
      var g = h * .07, r = (h - 2 * t * .86 - 2 * g) / 2;
      return box(x + w * .28, y, w * .44, t * .86) + box(x, y + t * .86 + g, w, t * .86) + ring(x + w / 2, y + h - r, Math.min(w * .36, r * 1.5), r, t * .86);
    }
  };
  function two(f, x, y, w, h, t, v, gap) { var one = (w - gap) / 2; return f(x, y, one, h, t, v) + f(x + one + gap, y, one, h, t, v); }
  function a(x, h, tick, t, v, y) { return box(x, y || 0, v, h) + box(x + v - 1, tick, 100 - x - v + 1, t); }

  /* 100×100 칸에 맞춘 글자 */
  var WORD = {
    "딱": two(J["ㄷ"], 0, 2, 58, 52, 13, 11, 5) + a(66, 57, 21, 13, 14) + J["ㄱ"](10, 64, 70, 36, 14, 14),
    "사": J["ㅅ"](0, 6, 63, 90, 14, 15) + a(70, 100, 41, 14, 15),
    "흘": J["ㅎ"](14, 0, 72, 50, 11, 13) + box(0, 54, 100, 11) + J["ㄹ"](13, 69, 74, 31, 7.6, 13),
    "시": J["ㅅ"](2, 6, 66, 90, 14, 15) + box(78, 0, 16, 100),
    "작": J["ㅈ"](0, 2, 61, 53, 12, 13) + a(67, 58, 22, 13, 14) + J["ㄱ"](11, 65, 70, 35, 14, 14),
    "했": J["ㅎ"](0, 0, 50, 57, 11, 12) + box(56, 0, 12, 59) + box(67, 23, 15, 12) + box(81, 0, 13, 59) + two(J["ㅅ"], 8, 64, 84, 36, 11, 11, 4),
    "다": J["ㄷ"](2, 10, 58, 80, 15, 15) + a(69, 100, 42, 14, 15),
    "완": J["ㅇ"](4, 0, 54, 40, 12) + box(25, 38, 12, 14) + box(0, 50, 63, 12) + a(69, 66, 26, 13, 14) + J["ㄴ"](11, 69, 76, 31, 13, 14),
    "주": J["ㅈ"](11, 2, 78, 50, 12, 14) + box(0, 57, 100, 13) + box(43, 69, 14, 31)
  };

  /* 같은 날에는 늘 같은 자국이 나오게 하는 난수 */
  function dice(seed) { var s = (seed % 9973) * 211 + 7; return function () { s = (s * 1103 + 12289) % 65521; return s / 65521; }; }
  function seedOf(text) { for (var i = 0, n = 7; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) % 99991; return n; }

  /* 고무가 덜 닿은 자리: [x, y, 반지름] */
  function gaps(seed, n) {
    var r = dice(seed), out = [];
    for (var i = 0; i < n; i++) {
      var far = Math.sqrt(r()) * 49, turn = r() * 6.283;
      out.push([50 + far * Math.cos(turn), 50 + far * Math.sin(turn), .25 + r() * r() * 1.5]);
    }
    return out;
  }
  function tilt(seed, wide) { return Math.round((dice(seed + 3)() * 2 - 1) * wide * 10) / 10; }

  /* 도장 하나의 설계도. big은 완주 도장이다
     d: { word: "했다", date: "12.24", note: "늦게", big } */
  function plan(d) {
    var s = seedOf(d.word + d.date), size = d.big ? 30.5 : 29, gap = 4, left = 50 - size - gap / 2;
    return {
      ring: d.big ? [[47, 4.2], [40.5, 1.3]] : [[47, 3.6], [41.5, 1.2]],
      letters: d.word.split("").map(function (c, i) { return { d: WORD[c], x: left + i * (size + gap), y: d.big ? 25 : d.note ? 17 : 20, k: size / 100 }; }),
      line: d.big ? 61 : d.note ? 51 : 55,
      date: { text: d.date, y: d.big ? 76.5 : d.note ? 67 : 72.5, size: d.big ? 13 : 16.5 },
      note: d.note ? { text: d.note, y: 79, size: 9.5 } : null,
      gaps: gaps(s, d.big ? 150 : 90),
      tilt: d.big ? -11 : tilt(s, 11)
    };
  }

  /* 화면용 SVG. 색은 CSS의 currentColor를 따른다
     고무가 덜 닿은 자리는 mask로 뚫지 않고 점을 덮는다. mask를 쓰면 아이폰 계열 엔진에서 도장 가장자리가 잘린다.
     밝은 화면에서는 곱하기로 겹치므로 흰 점이 종이처럼 보인다 */
  function svg(d, extra) {
    var p = plan(d), half = Math.sqrt(41 * 41 - (p.line - 50) * (p.line - 50));
    return '<svg class="mark' + (d.big ? " big" : "") + (extra ? " " + extra : "") + '" viewBox="0 0 100 100" aria-hidden="true" style="--tilt:' + p.tilt + 'deg"><g fill="currentColor">' +
      p.ring.map(function (r) { return '<circle cx="50" cy="50" r="' + r[0] + '" fill="none" stroke="currentColor" stroke-width="' + r[1] + '"/>'; }).join("") +
      p.letters.map(function (l) { return '<path transform="translate(' + l.x + " " + l.y + ") scale(" + l.k + ')" d="' + l.d + '"/>'; }).join("") +
      '<rect x="' + (50 - half) + '" y="' + p.line + '" width="' + 2 * half + '" height="1.5"/>' +
      '<text x="50" y="' + p.date.y + '" font-size="' + p.date.size + '" text-anchor="middle">' + p.date.text + "</text>" +
      (p.note ? '<text x="50" y="' + p.note.y + '" font-size="' + p.note.size + '" text-anchor="middle">' + p.note.text + "</text>" : "") + '</g><g class="gap">' +
      p.gaps.map(function (g) { return '<circle cx="' + g[0].toFixed(1) + '" cy="' + g[1].toFixed(1) + '" r="' + g[2].toFixed(2) + '"/>'; }).join("") + "</g></svg>";
  }
  /* 도장판에 인쇄된 글자. 속이 빈 글자는 같은 모양을 바탕색으로 덮어 겉선만 남긴다 */
  function word(c) {
    return '<svg class="word" viewBox="-4 -4 108 108" aria-hidden="true"><path class="edge" d="' + WORD[c] + '"/><path class="fill" d="' + WORD[c] + '"/></svg>';
  }

  /* 카드용: 같은 설계도를 Canvas에 찍는다 */
  function press(g, d, cx, cy, size, ink, font) {
    var p = plan(d), k = size / 100, c = document.createElement("canvas"), h;
    c.width = c.height = Math.ceil(size);
    h = c.getContext("2d");
    h.scale(k, k);
    h.fillStyle = h.strokeStyle = ink;
    p.ring.forEach(function (r) { h.lineWidth = r[1]; h.beginPath(); h.arc(50, 50, r[0], 0, 7); h.stroke(); });
    p.letters.forEach(function (l) { h.save(); h.translate(l.x, l.y); h.scale(l.k, l.k); h.fill(new Path2D(l.d)); h.restore(); });
    var half = Math.sqrt(41 * 41 - (p.line - 50) * (p.line - 50));
    h.fillRect(50 - half, p.line, 2 * half, 1.5);
    h.textAlign = "center";
    [p.date, p.note].forEach(function (t) { if (t) { h.font = font(800, t.size); h.fillText(t.text, 50, t.y); } });
    h.globalCompositeOperation = "destination-out";
    p.gaps.forEach(function (q) { h.beginPath(); h.arc(q[0], q[1], q[2], 0, 7); h.fill(); });
    g.save();
    g.globalCompositeOperation = "multiply";
    g.translate(cx, cy);
    g.rotate(p.tilt * Math.PI / 180);
    g.drawImage(c, -size / 2, -size / 2);
    g.restore();
  }
  function letter(g, c, x, y, size, color) {
    g.save();
    g.translate(x, y);
    g.scale(size / 100, size / 100);
    g.fillStyle = color;
    g.fill(new Path2D(WORD[c]));
    g.restore();
  }

  /* 재생지에 섞인 섬유와 옛 잉크 조각 */
  function flecks(g, w, h, n, colors, seed) {
    var r = dice(seed);
    for (var i = 0; i < n; i++) {
      var x = r() * w, y = r() * h, turn = r() * 3.1416, len = 1 + r() * r() * 11, bend = (r() - .5) * 5;
      g.globalAlpha = .2 + r() * .32;
      g.strokeStyle = colors[Math.floor(r() * colors.length)];
      g.lineWidth = .5 + r() * .8;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(turn) * len / 2 - Math.sin(turn) * bend, y + Math.sin(turn) * len / 2 + Math.cos(turn) * bend, x + Math.cos(turn) * len, y + Math.sin(turn) * len);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  return { svg: svg, word: word, press: press, letter: letter, flecks: flecks, words: WORD };
})();
