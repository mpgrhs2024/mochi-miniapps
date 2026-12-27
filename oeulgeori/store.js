/* 외울거리: 저장. 피클이 읽을 수 있게 localStorage에 한글 이름으로 적는다
   oeul:exam:1 ~ 6          시험 하나
   oeul:cards:시험:묶음      그 시험의 카드. 한 묶음에 50장까지
   oeul:now                 지금 고른 시험의 정보. 링크 문장이 읽으라고 시키는 값
   oeul:inbox               피클이 직접 적을 수 있을 때만 쓰는 칸. 앱은 읽기만 하고, 카드로 넣으면 지운다
   여는 것만으로는 아무것도 적지 않는다. 날짜는 "2026-12-23"으로만 적는다. */
var STORE = (function () {
  "use strict";
  var PRE = "oeul:", BOX = 50, EXAMS = 6, BOXES = 24, last = "";
  var HOW = "카드마다 세 줄로 쓴다. 첫 줄은 문제: 묻는 말, 둘째 줄은 답: 짧은 답, 셋째 줄은 쪽: 자료의 쪽수나 사진 순서. 카드 사이는 한 줄 비운다. " +
    "표나 굵은 글씨를 쓰지 않는다. 카드 하나에는 외울 것 하나만 담는다. 문제는 200자, 답은 400자를 넘기지 않는다. " +
    "자료에 없는 내용은 카드로 만들지 않는다. 글자가 흐려 확실하지 않으면 답 끝에 (확인 필요)라고 쓴다. " +
    "50장이 넘으면 50장씩 나눠 보낸다. 앱의 저장값은 고치지 않고 채팅에 글로 보낸다.";
  var REMIND = "알리는 날에 이 정보를 다시 읽고, 날마다 볼 카드 수에서 그날 수를 알린다. 적은 날이 이틀 넘게 지났으면 수가 달라졌을 수 있으니 앱을 열어 보라고 함께 알린다.";
  var SAMPLE = "문제: 조건부확률 P(A|B)의 뜻은?\n답: B가 일어났을 때 A가 일어날 확률\n쪽: 12쪽";

  function get(k) { try { return localStorage.getItem(PRE + k); } catch (e) { return null; } }
  function load(k) { try { return JSON.parse(get(k)); } catch (e) { return null; } }
  /* 결과: "" 저장함, "full" 자리가 없음, "blocked" 저장이 막힌 화면 */
  function save(k, v) {
    try {
      if (v === null) localStorage.removeItem(PRE + k); else localStorage.setItem(PRE + k, JSON.stringify(v));
      last = shot();
      return "";
    } catch (e) { return e && /quota/i.test(e.name + e.message) ? "full" : "blocked"; }
  }
  /* 다른 곳에서 값이 바뀌었는지 보려고 통째로 이어 붙인 글 */
  function shot() {
    var all = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PRE) === 0) all.push(k + "=" + localStorage.getItem(k)); } } catch (e) { return ""; }
    return all.sort().join("\n");
  }
  function changed() { return shot() !== last; }

  function text(v, max) { return typeof v === "string" ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : ""; }
  function count(v) { v = Math.floor(+v); return v > 0 && v < 1e6 ? v : 0; }
  function day(v) {
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return 0;
    var n = PLAN.num(v);
    return PLAN.str(n) === v ? n : 0;
  }
  function pack(c) {
    var o = { "번호": c.no, "문제": c.q, "답": c.a };
    if (c.p) o["쪽"] = c.p;
    if (c.first) {
      o["처음 본 날"] = PLAN.str(c.first); o["마지막 본 날"] = PLAN.str(c.last); o["마지막 결과"] = c.ok ? "맞음" : "틀림";
      o["맞음"] = c.hit; o["틀림"] = c.miss; o["이어 맞은 날"] = c.run;
      if (c.again) o["마지막 주 다시 본 날"] = PLAN.str(c.again);
    }
    return o;
  }
  function unpack(o, box) {
    if (!o || typeof o !== "object") return null;
    var c = { no: count(o["번호"]), q: text(o["문제"], 200), a: text(o["답"], 400), p: text(o["쪽"], 40), box: box,
      first: day(o["처음 본 날"]), last: day(o["마지막 본 날"]), ok: o["마지막 결과"] === "맞음", hit: count(o["맞음"]), miss: count(o["틀림"]), run: count(o["이어 맞은 날"]), again: day(o["마지막 주 다시 본 날"]) };
    if (!c.q || !c.a) return null;
    if (!c.first || !c.last || c.last < c.first) { c.first = c.last = c.hit = c.miss = c.run = c.again = 0; c.ok = false; }
    return c;
  }
  function fresh(no, q, a, p) { return { no: no, q: q, a: a, p: p || "", box: 0, first: 0, last: 0, ok: false, hit: 0, miss: 0, run: 0, again: 0 }; }

  /* 읽기. 못 읽는 묶음은 건드리지 않고 번호만 기억한다 */
  function all() {
    var list = [];
    for (var id = 1; id <= EXAMS; id++) {
      var o = load("exam:" + id), d = o && day(o["시험 날"]);
      if (!d) continue;
      var e = { id: id, name: text(o["시험"], 20) || "내 시험", day: d, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(o["시험 시각"]) ? o["시험 시각"] : "", cards: [], torn: {} }, used = {};
      for (var k = 1; k <= BOXES; k++) {
        if (get("cards:" + id + ":" + k) === null) continue;
        var box = load("cards:" + id + ":" + k);
        if (!Array.isArray(box)) { e.torn[k] = true; continue; }
        box.forEach(function (x) { var c = unpack(x, k); if (c) e.cards.push(c); });
      }
      /* 번호가 없거나 겹치면 새로 붙인다 */
      var top = e.cards.reduce(function (m, c) { return Math.max(m, c.no); }, 0);
      e.cards.forEach(function (c) { if (!c.no || used[c.no]) c.no = ++top; used[c.no] = true; });
      e.cards.sort(function (a, b) { return a.no - b.no; });
      list.push(e);
    }
    last = shot();
    return list;
  }

  function saveExam(e) { return save("exam:" + e.id, { "시험": e.name, "시험 날": PLAN.str(e.day), "시험 시각": e.time, "카드 수": e.cards.length }); }
  function saveBox(e, k) {
    var list = e.cards.filter(function (c) { return c.box === k; });
    return save("cards:" + e.id + ":" + k, list.length ? list.map(pack) : null);
  }
  /* 새 카드 넣기. 하나라도 못 적으면 모두 되돌린다 */
  function add(e, list) {
    var size = {}, touched = [], before = e.cards.slice(), k = 1, err = "", no = e.cards.reduce(function (m, c) { return Math.max(m, c.no); }, 0);
    e.cards.forEach(function (c) { size[c.box] = (size[c.box] || 0) + 1; });
    list.forEach(function (x) {
      while (e.torn[k] || (size[k] || 0) >= BOX) k++;
      var c = fresh(++no, x.q, x.a, x.p);
      c.box = k; size[k] = (size[k] || 0) + 1;
      if (touched.indexOf(k) < 0) touched.push(k);
      e.cards.push(c);
    });
    touched.some(function (b) { err = saveBox(e, b); return err; });
    if (!err) err = saveExam(e);
    if (err === "full") { e.cards = before; touched.forEach(function (b) { saveBox(e, b); }); }
    return err;
  }
  function drop(e) {
    var err = save("exam:" + e.id, null);
    for (var k = 1; k <= BOXES; k++) if (get("cards:" + e.id + ":" + k) !== null) err = save("cards:" + e.id + ":" + k, null) || err;
    return err;
  }

  /* 새 시험에 쓸 번호. 쓰고 있는 번호와, 못 읽은 시험이나 카드가 남아 있는 번호는 피한다. 없으면 0 */
  function free(taken) {
    for (var id = 1; id <= EXAMS; id++) {
      var used = taken.indexOf(id) >= 0 || get("exam:" + id) !== null;
      for (var k = 1; k <= BOXES && !used; k++) used = get("cards:" + id + ":" + k) !== null;
      if (!used) return id;
    }
    return 0;
  }

  /* 피클에게 넘길 정보 */
  function now(e, t) {
    if (!e) return save("now", null);
    var plan = {}, boxes = [], left = e.day - t;
    PLAN.days(e.cards, t, e.day, 60).forEach(function (d) { plan[PLAN.str(d.day)] = d.n + (d.day === t ? e.cards.filter(function (c) { return c.last === t; }).length : 0); });
    e.cards.forEach(function (c) { var k = "oeul:cards:" + e.id + ":" + c.box; if (boxes.indexOf(k) < 0) boxes.push(k); });
    return save("now", {
      "이 값은": "외울거리 미니앱의 시험 정보", "시험 번호": e.id, "시험": e.name, "시험 날": PLAN.str(e.day), "시험 시각": e.time || "안 적음", "적은 날": PLAN.str(t), "적은 날 기준 남은 날": left,
      "카드": { "모두": e.cards.length, "아직 안 본 카드": e.cards.filter(function (c) { return !c.first; }).length, "한 번이라도 틀린 카드": e.cards.filter(function (c) { return c.miss > 0; }).length },
      "날마다 볼 카드 수": plan,
      "날마다 알릴 때": REMIND,
      "틀린 카드 목록": e.cards.filter(function (c) { return c.miss > 0; }).sort(function (a, b) { return b.miss - a.miss || a.no - b.no; }).slice(0, 30).map(function (c) {
        var o = { "번호": c.no, "문제": c.q, "답": c.a, "틀림": c.miss };
        if (c.p) o["쪽"] = c.p;
        return o;
      }),
      "모든 카드가 있는 곳": boxes, "카드 쓰는 법": HOW, "카드 보기": SAMPLE
    });
  }
  /* 피클이 적어 둔 글. 글이든 목록이든 글로 바꿔 돌려준다 */
  function inbox() {
    var raw = get("inbox"), v;
    if (!raw) return "";
    try { v = JSON.parse(raw); } catch (e) { return raw; }
    return typeof v === "string" ? v : v && typeof v === "object" ? JSON.stringify(v) : "";
  }

  return { all: all, load: load, save: save, changed: changed, saveExam: saveExam, saveBox: saveBox, add: add, drop: drop, free: free, now: now, inbox: inbox, HOW: HOW, REMIND: REMIND, SAMPLE: SAMPLE, EXAMS: EXAMS };
})();
