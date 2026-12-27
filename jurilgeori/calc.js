/* 줄일거리: 계산만 하는 파일. 화면을 건드리지 않아서 따로 시험할 수 있다.
   날짜는 모두 "2026-12-23" 모양의 글자다. */
var CALC = (function () {
  "use strict";
  var DAY = 86400000;
  var RANK = { "이번 주": 3, "이번 달": 2, "한 달 넘음": 0 };

  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function key(y, m, d) { return y + "-" + two(m) + "-" + two(d); }
  function part(k) { var a = k.split("-"); return { y: +a[0], m: +a[1], d: +a[2] }; }
  function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function last(y, m) { return m === 2 ? (leap(y) ? 29 : 28) : m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31; }
  function utc(k) { var p = part(k); return Date.UTC(p.y, p.m - 1, p.d); }
  function add(k, n) { var t = new Date(utc(k) + n * DAY); return key(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function gap(a, b) { return Math.round((utc(b) - utc(a)) / DAY); }

  /* 그 달의 결제일. 같은 날짜가 없는 달은 말일에 결제된다. */
  function payIn(y, m, d) { return key(y, m, Math.min(d, last(y, m))); }

  /* from을 포함해서 처음 오는 결제일. 결제일을 모르면 빈 글자 */
  function next(it, from) {
    var p = part(from), d = it["결제일"], m = it["결제월"], k;
    if (!d || (it["주기"] === "년" && !m)) return "";
    if (it["주기"] === "년") {
      k = payIn(p.y, m, d);
      return k >= from ? k : payIn(p.y + 1, m, d);
    }
    k = payIn(p.y, p.m, d);
    if (k >= from) return k;
    return p.m === 12 ? payIn(p.y + 1, 1, d) : payIn(p.y, p.m + 1, d);
  }

  /* 결제 3일 전에 알릴 날. 3일이 안 남은 결제는 soon에 적고, 알림은 그다음 결제부터 센다. */
  function alarm(it, today) {
    var pay = next(it, today), soon = "";
    if (!pay) return null;
    if (add(pay, -3) <= today) { soon = pay; pay = next(it, add(pay, 1)); }
    return { soon: soon, pay: pay, tell: add(pay, -3) };
  }

  function year(it) { return it["주기"] === "년" ? it["금액"] : it["금액"] * 12; }
  function total(list) {
    var y = list.reduce(function (s, it) { return s + year(it); }, 0);
    return { year: y, month: Math.round(y / 12), day: Math.round(y / 365) };
  }

  /* 먼저 끊을 순서
     0 다른 요금제에 들어 있음, 1 한 달 넘게 안 씀, 2 같은 종류가 겹침, 3 이번 달에 씀, 4 아직 안 고름
     이번 주에 쓴 것은 남긴다. 같은 단계에서는 1년 금액이 큰 것이 먼저다.
     한 달 넘게 안 쓴 요금제는 그것부터 끊을 것이라, 그 안에 든 것이나 같은 종류를 겹친다고 하지 않는다. */
  function order(list, info) {
    var meta = list.map(info), kinds = {}, cut = [], low = [], keep = [];
    function rank(i) { var r = RANK[list[i]["쓴 때"]]; return r === undefined ? 1 : r; }
    function idle(i) { return list[i]["쓴 때"] === "한 달 넘음"; }
    meta.forEach(function (m, i) { if (m.t && !(m.base && idle(i))) (kinds[m.t] = kinds[m.t] || []).push(i); });
    Object.keys(kinds).forEach(function (t) {
      var all = kinds[t], base = all.filter(function (i) { return meta[i].base; });
      kinds[t] = { n: all.length, base: base.length ? base[0] : -1, stay: base.length ? base : [all.slice().sort(function (a, b) {
        return rank(b) - rank(a) || year(list[a]) - year(list[b]) || a - b;
      })[0]] };
    });
    list.forEach(function (it, i) {
      var m = meta[i], k = m.t && kinds[m.t], used = it["쓴 때"], row = { it: it, i: i, tier: 4, by: -1, n: 0 };
      if (m.kind === "low") { low.push(row); return; }
      list.forEach(function (o, j) { if (row.by < 0 && j !== i && !idle(j) && meta[j].has.indexOf(it.id) >= 0) row.by = j; });
      if (row.by >= 0) row.tier = 0;
      else if (used === "한 달 넘음") row.tier = 1;
      else if (k && k.n > 1 && k.stay.indexOf(i) < 0) { row.tier = 2; row.n = k.n; row.by = k.base; }
      else if (used === "이번 달") row.tier = 3;
      else if (used === "이번 주") { keep.push(row); return; }
      cut.push(row);
    });
    cut.sort(function (a, b) { return a.tier - b.tier || year(b.it) - year(a.it) || a.i - b.i; });
    return { cut: cut, low: low, keep: keep, save: cut.reduce(function (s, r) { return s + (r.tier < 3 ? year(r.it) : 0); }, 0) };
  }

  /* 끊거나 낮춘 뒤 실제로 지나간 결제 횟수만큼만 되찾은 돈으로 센다.
     결제일을 모르면 끊은 날짜를 결제일로 본다. 다시 가입했으면 그날까지만 센다. */
  function back(rec, today) {
    var yearly = rec["주기"] === "년", p = part(rec["끝낸 날"]), again = rec["다시 쓴 날"], end = again && again < today ? again : today;
    var known = rec["결제일"] && (!yearly || rec["결제월"]);
    var it = { "주기": rec["주기"], "결제일": known ? rec["결제일"] : p.d, "결제월": known ? rec["결제월"] : p.m };
    var one = rec["전 금액"] - rec["새 금액"], n = 0, k = next(it, add(rec["끝낸 날"], 1));
    while (k <= end && n < 1200) { n++; k = next(it, add(k, 1)); }
    return { times: n, won: n * one, next: again ? "" : k, year: again ? 0 : yearly ? one : one * 12 };
  }
  function backAll(done, today) {
    return done.reduce(function (s, r) {
      var b = back(r, today);
      return { won: s.won + b.won, year: s.year + b.year, next: b.next && (!s.next || b.next < s.next) ? b.next : s.next };
    }, { won: 0, year: 0, next: "" });
  }
  return { key: key, part: part, last: last, add: add, gap: gap, next: next, alarm: alarm, year: year, total: total, order: order, back: back, backAll: backAll };
})();
