/* 딱사흘: 날짜와 도장판 규칙. 화면과 저장은 모른다.
   날짜는 "2026-12-23" 같은 글자로만 다루고, 계산할 때는 낮 12시를 쓴다. 자정과 서머타임에 흔들리지 않는다. */
var DAYS = (function () {
  "use strict";
  var NAMES = ["하루", "이틀", "사흘"], WEEK = "일월화수목금토";
  var DONE = "찍음", LATE = "늦게 찍음", BLANK = "빈칸", WAIT = "아직";

  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function keyOf(d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }
  function noon(key) { var p = key.split("-"); return new Date(+p[0], p[1] - 1, +p[2], 12, 0, 0, 0); }
  function today() { return keyOf(new Date()); }
  function add(key, n) { var d = noon(key); d.setDate(d.getDate() + n); return keyOf(d); }
  function real(key) { return typeof key === "string" && /^\d{4}-\d\d-\d\d$/.test(key) && keyOf(noon(key)) === key; }

  /* 읽는 말 */
  function month(key) { return +key.slice(5, 7); }
  function date(key) { return +key.slice(8); }
  function week(key) { return WEEK.charAt(noon(key).getDay()); }
  function short(key) { return month(key) + "." + date(key); }
  function range(b) {
    var from = b["시작한 날"], to = b["끝나는 날"];
    return month(from) + "월 " + date(from) + "일부터 " + (month(from) === month(to) ? "" : month(to) + "월 ") + date(to) + "일까지";
  }

  /* 새 도장판. o: { text, start, count, hour, smaller, id, step } */
  function make(o) {
    return {
      "결심": o.text,
      "시작한 날": o.start,
      "끝나는 날": add(o.start, 2),
      "칸": NAMES.map(function (n, i) { var k = add(o.start, i); return { "날": k, "요일": week(k), "이름": n, "도장": WAIT }; }),
      "몇 번째 사흘": o.count,
      "물어볼 시각": o.hour,
      "더 작은 결심": o.smaller,
      "id": o.id,
      "단계": o.step
    };
  }
  /* 저장값이 깨졌거나 모르는 모양이면 쓰지 않는다. 지우지도 않는다 */
  function valid(b) {
    return !!b && typeof b["결심"] === "string" && !!b["결심"] && real(b["시작한 날"]) && b["끝나는 날"] === add(b["시작한 날"], 2) &&
      Array.isArray(b["칸"]) && b["칸"].length === 3 && b["칸"].every(function (c, i) { return c && c["날"] === add(b["시작한 날"], i) && typeof c["도장"] === "string"; });
  }

  function stamped(c) { return c["도장"] === DONE || c["도장"] === LATE; }

  /* 오늘 기준으로 도장판 읽기. 저장값은 바꾸지 않는다
     phase: before(내일부터), run(하는 중), end(고를 차례)
     사흘째 칸을 찍었으면 더 기다릴 칸이 없으므로 바로 end다 */
  function look(b, now) {
    var cells = b["칸"].map(function (c) {
      return stamped(c) ? (c["도장"] === LATE ? "late" : "done") : c["날"] < now ? "blank" : c["날"] === now ? "today" : "wait";
    });
    var n = cells.filter(function (s) { return s === "done" || s === "late"; }).length;
    return {
      cells: cells,
      stamps: n,
      full: n === 3,
      open: cells.indexOf("today"),
      blanks: cells.filter(function (s) { return s === "blank"; }).length,
      ask: [0, 1, 2].filter(function (i) { return cells[i] === "blank" && !b["칸"][i]["이유"]; }),
      todayDone: b["칸"].some(function (c) { return c["날"] === now && stamped(c); }),
      phase: now < b["시작한 날"] ? "before" : stamped(b["칸"][2]) || now > b["끝나는 날"] ? "end" : "run"
    };
  }
  /* 지나간 빈칸을 '빈칸'으로 적는다. 피클이 날짜를 따지지 않고 읽게 하려는 것이다. 무언가를 누를 때만 부른다 */
  function settle(b, now) {
    b["칸"].forEach(function (c) { if (!stamped(c)) c["도장"] = c["날"] < now ? BLANK : WAIT; });
    return b;
  }
  function stamp(b, now) {
    var i = look(b, now).open;
    if (i >= 0) b["칸"][i]["도장"] = DONE;
    settle(b, now);
    return i;
  }
  function unstamp(b, now) {
    var hit = false;
    b["칸"].forEach(function (c) { if (c["날"] === now && c["도장"] === DONE) { c["도장"] = WAIT; hit = true; } });
    settle(b, now);
    return hit;
  }
  function late(b, i, now) {
    var c = b["칸"][i];
    if (!c || stamped(c) || c["날"] >= now) return false;
    c["도장"] = LATE;
    delete c["이유"];
    settle(b, now);
    return true;
  }
  /* 이유를 안 적은 빈칸 모두에 같은 이유를 적는다 */
  function why(b, reason, now) {
    var list = look(b, now).ask;
    list.forEach(function (i) { b["칸"][i]["이유"] = reason; });
    settle(b, now);
    return list.length;
  }
  /* 다음 사흘이 시작하는 날. 오늘 도장을 이미 찍었으면 내일부터다 */
  function next(b, now) { return look(b, now).todayDone ? add(now, 1) : now; }

  /* 다음 사흘을 고를 때 권하는 것과 이유 */
  function advise(b, now) {
    var s = look(b, now), last = "";
    b["칸"].forEach(function (c, i) { if (s.cells[i] === "blank" && c["이유"]) last = c["이유"]; });
    if (s.full) return { pick: "", say: "그대로 이어가도 좋고, 다른 결심으로 바꿔도 좋아요." };
    if (last === "깜빡함") return { pick: "keep", say: "잊은 거라면 결심 크기는 괜찮아요. 이어가면서 밤에 물어봐 달라고 해 보세요." };
    if (last === "몸이 안 좋았음") return { pick: "", say: "몸이 먼저예요. 나은 뒤에 골라도 이 도장판은 그대로 있어요." };
    if (last) return { pick: "less", say: "이번에는 조금 버거웠나 봐요. 줄여서 다시 해 보세요." };
    if (s.stamps < 2) return { pick: "less", say: "더 작게 줄이면 다음 사흘이 쉬워져요." };
    return { pick: "", say: "두 칸이면 거의 다 왔어요. 이어가거나 조금 줄여 보세요." };
  }
  /* 다음 자정까지 남은 밀리초 */
  function untilMidnight() { var n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0, 0); return m - n; }

  return {
    names: NAMES, today: today, add: add, month: month, date: date, week: week, short: short, range: range, make: make, valid: valid, look: look,
    settle: settle, stamp: stamp, unstamp: unstamp, late: late, why: why, next: next, advise: advise, untilMidnight: untilMidnight
  };
})();
