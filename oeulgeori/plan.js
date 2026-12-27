/* 외울거리: 카드 배분 규칙
   화면과 저장은 모르고, 카드와 날짜만 받아서 오늘 볼 카드를 정한다.
   날짜는 1970-01-01부터 센 날 번호(다섯 자리 정수)로 다룬다. 시각은 쓰지 않는다.

   카드 c: no 번호, first 처음 본 날, last 마지막으로 본 날, ok 마지막 결과,
           hit 맞은 수, miss 틀린 수, run 서로 다른 날에 이어서 맞힌 수, again 마지막 주에 다시 본 날

   1. 새 카드는 시험 이틀 전까지 똑같이 나눈다. 전날은 틀린 카드만 보게 비워 둔다.
      시험이 내일이거나 오늘이면 남은 새 카드를 오늘 모두 본다.
   2. 틀린 카드는 며칠 뒤 다시 나온다. 2주 넘게 남으면 3일, 1주 넘게 남으면 2일, 그 안이면 1일 뒤.
   3. 서로 다른 날에 두 번 이어서 맞히면 틀린 카드에서 빠진다.
   4. 시험 전날과 당일에는 한 번이라도 틀린 카드를 모두 본다.
   5. 마지막 주에는 그 전에 보고 맞힌 카드를 똑같이 나눠 한 번 더 본다. */
var PLAN = (function () {
  "use strict";
  var WEEK = 7, DAY = 864e5;

  function two(n) { return n < 10 ? "0" + n : "" + n; }
  /* UTC로만 셈해서 시간대와 서머타임의 영향을 받지 않는다 */
  function num(s) { var p = s.split("-"); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / DAY); }
  function parts(n) { var d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; }
  function str(n) { var p = parts(n); return p.y + "-" + two(p.m) + "-" + two(p.d); }

  function gap(left) { return left > 14 ? 3 : left > WEEK ? 2 : 1; }
  function span(left) { return Math.max(1, left - 1); }
  function weak(c) { return c.miss > 0 && c.run < 2; }
  function byNo(a, b) { return a.no - b.no; }

  /* 오늘 몫 = 올림((남은 것 + 오늘 이미 본 것) ÷ 남은 날) - 오늘 이미 본 것 */
  function share(pool, done, left) { return Math.max(0, Math.ceil((pool + done) / span(left)) - done); }

  /* 오늘 볼 카드. more는 더 당겨 볼 새 카드 수 */
  function today(cards, t, exam, more) {
    var left = exam - t, out = { miss: [], again: [], fresh: [], all: [] };
    if (left < 0) return out;
    var fresh = [], again = [], freshDone = 0, againDone = 0;
    cards.forEach(function (c) {
      if (!c.first) { fresh.push(c); return; }
      if (c.first === t) freshDone++;
      if (c.again === t) againDone++;
      if (c.last === t) return;
      if (c.miss > 0 && left <= 1) out.miss.push(c);
      else if (weak(c)) { if (t - c.last >= gap(left)) out.miss.push(c); }
      else if (left <= WEEK && c.last < exam - WEEK) again.push(c);
    });
    out.miss.sort(function (a, b) { return b.miss - a.miss || a.last - b.last || a.no - b.no; });
    again.sort(function (a, b) { return a.last - b.last || a.no - b.no; });
    fresh.sort(byNo);
    out.again = again.slice(0, share(again.length, againDone, left));
    out.fresh = fresh.slice(0, share(fresh.length, freshDone, left) + (more || 0));
    out.all = out.miss.concat(out.again, out.fresh);
    return out;
  }

  /* 채점. kind가 again이면 마지막 주 다시 보기를 마친 것으로 적는다 */
  function grade(c, ok, t, kind) {
    if (!c.first) c.first = t;
    if (kind === "again") c.again = t;
    if (ok) { c.hit++; if (c.last !== t) c.run++; }
    else { c.miss++; c.run = 0; }
    c.last = t;
    c.ok = ok;
  }

  /* 오늘 틀린 카드가 다시 나오는 날. 시험날까지 없으면 0 */
  function next(c, t, exam) {
    for (var d = t + 1; d <= exam; d++) if (exam - d <= 1 || d - c.last >= gap(exam - d)) return d;
    return 0;
  }

  /* 앞으로 날마다 볼 카드 수. 앞으로는 모두 맞힌다고 치고 센다 */
  function days(cards, t, exam, limit) {
    var copy = cards.map(function (c) { return { no: c.no, first: c.first, last: c.last, ok: c.ok, hit: c.hit, miss: c.miss, run: c.run, again: c.again }; });
    var out = [], end = Math.min(exam, t + (limit || 400));
    for (var d = t; d <= end; d++) {
      var r = today(copy, d, exam), kind = r.again;
      out.push({ day: d, miss: r.miss.length, again: r.again.length, fresh: r.fresh.length, n: r.all.length });
      r.all.forEach(function (c) { grade(c, true, d, kind.indexOf(c) >= 0 ? "again" : ""); });
    }
    return out;
  }

  /* 마지막 1시간: 오늘 아직 못 맞힌 틀린 카드 → 없으면 못 본 카드 → 없으면 모두 */
  function hour(cards, t, all) {
    var wrong = cards.filter(function (c) { return c.miss > 0 && (all || !(c.last === t && c.ok)); });
    var fresh = cards.filter(function (c) { return !c.first; });
    var kind = wrong.length ? "miss" : fresh.length ? "fresh" : "all";
    var list = kind === "miss" ? wrong : kind === "fresh" ? fresh : cards.slice();
    list.sort(function (a, b) { return b.miss - a.miss || a.last - b.last || a.no - b.no; });
    return { kind: kind, list: list };
  }

  return { num: num, str: str, parts: parts, gap: gap, span: span, weak: weak, today: today, grade: grade, next: next, days: days, hour: hour };
})();
if (typeof module === "object" && module.exports) module.exports = PLAN;
