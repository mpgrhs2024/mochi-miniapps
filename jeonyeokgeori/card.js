/* 저녁거리: 오늘 저녁 카드 (1080×1350 PNG). 도마 한 장에 냄비를 올린 모양이다. */
var CARD = (function () {
  "use strict";
  var W = 1080, H = 1350, INK = "#14181B";
  var FACE = { green: ["#A5D6B0", "#6FAE80"], red: ["#F3A9A0", "#CE7469"], blue: ["#9CC8E8", "#6096BF"], yellow: ["#F4D368", "#C59F2C"] };

  function font(weight, size) { return weight + " " + size + 'px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif'; }
  function text(g, s, x, y, weight, size, align) {
    g.font = font(weight, size);
    g.textAlign = align || "left";
    g.fillStyle = INK;
    g.fillText(s, x, y);
  }
  function round(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  /* 화면에 그린 냄비 SVG를 그대로 그림으로 바꾼다 */
  function picture(svg) {
    return new Promise(function (done) {
      var copy = svg.cloneNode(true), img = new Image();
      copy.setAttribute("width", "800");
      copy.setAttribute("height", "800");
      img.onload = function () { done(img); };
      img.onerror = function () { done(null); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    });
  }
  /* 긴 이름은 띄어쓰기에서 두 줄로 나눈다 */
  function lines(g, name) {
    g.font = font(900, 132);
    if (g.measureText(name).width <= W - 160 || name.indexOf(" ") < 0) return [name];
    var words = name.split(" "), best = null, wide = Infinity;
    for (var i = 1; i < words.length; i++) {
      var pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      var w = Math.max(g.measureText(pair[0]).width, g.measureText(pair[1]).width);
      if (w < wide) { wide = w; best = pair; }
    }
    return best;
  }

  /* d: { name, color, when, date, svg } */
  function draw(canvas, d) {
    return picture(d.svg).then(function (img) {
      var g = canvas.getContext("2d"), face = FACE[d.color] || FACE.green;
      canvas.width = W;
      canvas.height = H;
      g.fillStyle = "#D6DBDE";
      g.fillRect(0, 0, W, H);
      round(g, 36, 54, W - 72, H - 90, 84);
      g.fillStyle = face[1];
      g.fill();
      round(g, 36, 36, W - 72, H - 90, 84);
      g.fillStyle = face[0];
      g.fill();
      round(g, W / 2 - 110, 78, 220, 44, 22);
      g.fillStyle = face[1];
      g.fill();
      round(g, W / 2 - 110, 86, 220, 36, 18);
      g.fillStyle = "#D6DBDE";
      g.fill();

      text(g, "오늘 저녁" + (d.when ? " " + d.when : ""), W / 2, 206, 800, 54, "center");
      var rows = lines(g, d.name), size = 132;
      g.font = font(900, size);
      while (Math.max.apply(null, rows.map(function (r) { return g.measureText(r).width; })) > W - 160 && size > 56) { size -= 4; g.font = font(900, size); }
      if (rows.length > 1) size = Math.min(size, 100);
      var y = 226 + size;
      rows.forEach(function (r, i) { text(g, r, W / 2, y + i * size * 1.12, 900, size, "center"); });
      var top = y + (rows.length - 1) * size * 1.12 + 50, room = H - 150 - top;
      var pot = Math.min(800, room);
      if (img) g.drawImage(img, (W - pot) / 2, top + (room - pot) / 2, pot, pot);
      text(g, "저녁거리", 104, H - 100, 900, 46);
      text(g, d.date, W - 104, H - 100, 700, 40, "right");
      return !!img;
    });
  }
  function ready() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fonts = Promise.all([700, 800, 900].map(function (w) { return document.fonts.load(w + " 40px Pretendard", "저녁거리"); }));
    var wait = new Promise(function (done) { setTimeout(done, 1200); });
    return Promise.race([fonts, wait]).catch(function () {});
  }
  return { draw: draw, ready: ready };
})();
