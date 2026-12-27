/* 저녁거리: 메뉴 읽기와 고르기 규칙
   고른 재료가 꼭 필요한 재료에 있으면 10점, 있으면 좋은 재료에 있으면 6점.
   꼭 필요한데 고르지 않은 재료는 하나에 5점을 뺀다(집에 흔한 것은 2점).
   반찬에 가까운 메뉴는 4점을 빼서, 비슷하면 한 끼가 되는 메뉴가 먼저 나온다.
   날짜와 이름으로 0~3점을 더해 날마다 순서가 조금 달라진다. 같은 종류가 겹치면 7점을 뺀다. */
var MATCH = (function () {
  "use strict";
  var ALL = [];
  BOARDS.forEach(function (b) { ALL = ALL.concat(b[2]); });
  var COMMON = { "양파": 1, "대파": 1, "달걀": 1, "찬밥": 1 };
  var MEAT = { "돼지고기": 1, "소고기": 1, "닭고기": 1, "햄": 1 };
  var SIDE = {};
  ["어묵볶음", "감자채볶음", "감자조림", "콩나물전", "당근전", "버섯전", "가지전", "애호박전", "버섯볶음", "가지볶음", "애호박참치볶음", "애호박새우볶음", "김치어묵볶음", "당근달걀볶음", "시금치달걀볶음", "오이달걀볶음",
    "달걀말이", "달걀찜", "두부달걀부침", "어묵무조림", "시금치두부무침", "미역오이초무침", "토마토오이샐러드", "달걀국", "콩나물국", "햄채소볶음"].forEach(function (n) { SIDE[n] = 1; });
  var BASE = { "찬밥": 1, "라면": 1, "소면": 1, "파스타면": 1 };

  /* "돼지고기 150g" → { i: "돼지고기", q: "150g", t: "돼지고기 150g" } */
  function read(text) {
    if (!text) return [];
    return text.split(", ").map(function (t) {
      var i = ALL.filter(function (n) { return t.indexOf(n + " ") === 0; })[0];
      return { i: i, q: t.slice(i.length + 1), t: t };
    });
  }
  var LIST = MENU.map(function (m) {
    var o = { name: m[0], kind: m[1], min: m[2], hot: !!m[3], main: read(m[4]), opt: read(m[5]), season: m[6].split(", "), steps: m[7].split("|") };
    o.mains = o.main.map(function (x) { return x.i; });
    o.opts = o.opt.map(function (x) { return x.i; });
    o.meat = o.mains.some(function (i) { return MEAT[i]; });
    return o;
  });
  var BY = {};
  LIST.forEach(function (m) { BY[m.name] = m; });

  function used(m, picks) { return picks.filter(function (p) { return m.mains.indexOf(p) >= 0 || m.opts.indexOf(p) >= 0; }); }
  function missing(m, picks) { return m.main.filter(function (x) { return picks.indexOf(x.i) < 0; }); }

  function jitter(seed, name) {
    var h = seed * 7919 + 17;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 1000003;
    return (h % 301) / 100;
  }
  function score(m, picks, seed) {
    var s = jitter(seed, m.name) - (SIDE[m.name] ? 4 : 0);
    picks.forEach(function (p) { if (m.mains.indexOf(p) >= 0) s += 10; else if (m.opts.indexOf(p) >= 0) s += 6; });
    m.mains.forEach(function (i) { if (picks.indexOf(i) < 0) s -= COMMON[i] ? 2 : 5; });
    return s;
  }

  var DROP = {
    "국물": function (m) { return m.kind === "국물"; },
    "면": function (m) { return m.kind === "면"; },
    "밥": function (m) { return m.kind === "밥"; },
    "고기": function (m) { return m.meat; },
    "매운 것": function (m) { return m.hot; },
    "30분 넘는 것": function (m) { return m.min > 30; }
  };

  /* 조건에 맞는 메뉴를 점수 순서로 count개. shown은 이미 보여 준 이름, ate는 최근 먹은 이름 */
  function choose(picks, o) {
    var pool = LIST.filter(function (m) {
      return used(m, picks).length && !(o.shown || []).some(function (n) { return n === m.name; }) &&
        !(o.ate || []).some(function (n) { return n === m.name; }) &&
        !(o.drop || []).some(function (d) { return DROP[d](m); }) &&
        !(o.skip || []).some(function (i) { return m.mains.indexOf(i) >= 0; });
    }).map(function (m) { return { m: m, s: score(m, picks, o.seed || 0) }; });
    var out = [], kinds = {};
    while (out.length < (o.count || 3) && pool.length) {
      pool.forEach(function (x) { x.now = x.s - (kinds[x.m.kind] || 0) * 7; });
      pool.sort(function (a, b) { return b.now - a.now || (a.m.name < b.m.name ? -1 : 1); });
      var top = pool.shift().m;
      kinds[top.kind] = (kinds[top.kind] || 0) + 1;
      out.push(top);
    }
    return out;
  }
  function art(m, picks) {
    var names = m.mains.concat(m.opts.filter(function (i) { return picks.indexOf(i) >= 0; }));
    return POT({
      kind: m.kind, hot: m.hot, season: m.season.join(" "),
      base: m.mains.filter(function (i) { return BASE[i]; })[0] || "",
      names: names.filter(function (i) { return !BASE[i] || (i === "라면" && m.kind !== "면"); }),
      green: m.mains.concat(m.opts).indexOf("대파") >= 0
    });
  }
  return { list: LIST, by: BY, foods: ALL, drops: Object.keys(DROP), choose: choose, used: used, missing: missing, art: art };
})();
