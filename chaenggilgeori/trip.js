/* 챙길거리: 여행 하나의 날짜, 목록, 저장
   규칙 1. 앱을 열기만 해서는 저장값을 바꾸지 않는다.
   규칙 2. 피클이 읽을 수 있게 한글 이름으로 적는다.
   저장값(localStorage)
     chaeng:trip    여행 정보       {"도시", "나라", "출발", "귀국", "박", "일행": [], "평균 날씨": []}
     chaeng:list    짐 목록         [{"짐", "개수", "묶음", "이유", "챙김"}]. "뺌"은 안 가져가는 것, "담당"은 같이 쓰는 것을 맡은 사람
     chaeng:share   담당표          {"두부": ["상비약"], "아직 안 정함": []}. 일행이 2명 이상일 때만
     chaeng:todo    날짜별 할 일    {"7일 전": {"날짜", "할 일": [], "끝낸 일": []}, "전날": {}, "귀국 전날": {}}
     chaeng:past    지난 여행       [{"도시", "출발", "박", "짐": [], "안 쓴 것": [], "아쉬웠던 것": []}]
   일행은 별명만 받는다. 여권번호와 연락처는 받지 않는다. */
var TRIP = (function () {
  "use strict";
  var S = { trip: null, list: [], done: { week: [], eve: [], last: [] }, past: [] };
  var LABEL = { week: "7일 전", eve: "전날", last: "귀국 전날" };

  /* 저장 */
  function load(key, fallback) {
    try { var v = localStorage.getItem("chaeng:" + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem("chaeng:" + key);
      else localStorage.setItem("chaeng:" + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* 날짜는 "2027-01-06" 모양의 글자로만 다룬다 */
  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function iso(d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }
  function at(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2], 12); }
  function add(s, n) { var d = at(s); d.setDate(d.getDate() + n); return iso(d); }
  function gap(a, b) { return Math.round((at(b) - at(a)) / 864e5); }
  function today() { return iso(new Date()); }
  function week(s) { return "일월화수목금토".charAt(at(s).getDay()); }
  function md(s) { return +s.slice(5, 7) + "월 " + +s.slice(8) + "일"; }
  function months(a, b) {
    var out = [], n = gap(a, b);
    for (var i = 0; i <= n; i++) {
      var m = +add(a, i).slice(5, 7), last = out[out.length - 1];
      if (last && last.m === m) last.days++; else out.push({ m: m, days: 1 });
    }
    return out;
  }

  function feel(t) { var f = t["고른 날씨"]; return f ? { air: f["기온"], rain: f["비"] } : null; }
  function context(t) {
    var ms = months(t["출발"], t["귀국"]), seoul = RULES.city("서울");
    return {
      nights: t["박"], days: t["박"] + 1, over: t["나라"] !== "대한민국", pals: t["일행"].length,
      air: RULES.air(RULES.city(t["도시"]), ms, feel(t)),
      home: RULES.month(seoul, ms[0].m), homeBack: RULES.month(seoul, ms[ms.length - 1].m)
    };
  }

  /* 지금이 어느 때인지 */
  function phase(t, now) {
    var left = gap(now, t["출발"]), back = gap(now, t["귀국"]);
    if (back < 0) return "after";
    if (left > 7) return "early";
    if (left >= 2) return "week";
    if (left >= 0) return "eve";
    return back <= 1 ? "last" : "stay";
  }
  function days(t) { return { week: add(t["출발"], -7), eve: add(t["출발"], -1), last: t["박"] ? add(t["귀국"], -1) : t["귀국"] }; }
  function label(t, key) { return key === "last" && t["나라"] === "대한민국" ? "귀가 전날" : LABEL[key]; }

  function me() { return S.trip["일행"][0]; }
  function solo() { return S.trip["일행"].length < 2; }
  /* 내가 챙길 것: 같이 쓰는 것은 내가 맡은 것만 */
  function mine(x) { return !x.off && (!x.share || solo() || x.who === me()); }
  function own(name, why) { return { name: name, group: "내가 넣은 것", n: 1, unit: "", why: why || "", kind: "", must: false, share: false, mark: "", back: true, buy: false, own: true }; }
  function find(name) { for (var i = 0; i < S.list.length; i++) if (S.list[i].name === name) return S.list[i]; return null; }

  /* 저장하기: 여행, 목록, 담당표, 날짜별 할 일을 한 번에 */
  function persist() {
    var t = S.trip, share = {}, todo = {};
    if (!t) return ["trip", "list", "share", "todo"].map(function (k) { return save(k, null); }).every(Boolean);
    var ok = save("trip", t);
    ok = save("list", S.list.map(function (x) {
      var o = { "짐": x.name, "개수": x.n + (x.unit || "개"), "묶음": x.group, "이유": x.why, "챙김": !!x.done };
      if (x.mark) o["주의"] = x.mark;
      if (x.share && !solo()) o["담당"] = x.who || "";
      if (x.own) o["직접 넣음"] = true;
      if (x.off) { o["뺌"] = true; o["뺀 이유"] = x.note || ""; }
      if (x.hand) o["손으로 고침"] = true;
      return o;
    })) && ok;
    if (!solo()) {
      t["일행"].forEach(function (n) { share[n] = []; });
      share["아직 안 정함"] = [];
      S.list.forEach(function (x) { if (x.share && !x.off) share[x.who || "아직 안 정함"].push(x.name); });
    }
    ok = save("share", solo() ? null : share) && ok;
    var work = tasks(), when = days(t);
    ["week", "eve", "last"].forEach(function (k) {
      todo[label(t, k)] = {
        "날짜": gap(today(), when[k]) >= 0 ? when[k] : "지난 날짜",
        "할 일": work[k].map(function (x) { return x[0] + (x[1] ? " (" + x[1] + ")" : ""); }), "끝낸 일": S.done[k]
      };
    });
    return save("todo", todo) && ok;
  }
  function tasks() { return RULES.todo(context(S.trip), S.list); }

  function restore() {
    S.past = load("past", []);
    if (!Array.isArray(S.past)) S.past = [];
    var t = load("trip", null), good = t && Array.isArray(t["일행"]) && t["일행"].length && /^\d{4}-\d\d-\d\d$/.test(t["출발"]) && /^\d{4}-\d\d-\d\d$/.test(t["귀국"]) && (t["고른 날씨"] || RULES.city(t["도시"]));
    if (!good) { S.trip = null; S.list = []; return; }
    S.trip = t;
    S.list = RULES.pack(context(t));
    load("list", []).forEach(function (o) {
      var x = find(o["짐"]);
      if (!x) { if (!o["직접 넣음"]) return; x = own(o["짐"], o["이유"]); S.list.push(x); }
      x.done = !!o["챙김"];
      x.off = !!o["뺌"];
      x.hand = !!o["손으로 고침"];
      x.note = o["뺀 이유"] || "";
      if (x.share && t["일행"].indexOf(o["담당"]) >= 0) x.who = o["담당"];
    });
    var td = load("todo", {});
    ["week", "eve", "last"].forEach(function (k) { S.done[k] = (td[label(t, k)] || {})["끝낸 일"] || []; });
  }

  /* 새 여행을 만들거나, 지금 여행의 도시와 날짜를 바꾼다
     o: {city, land, feel, from, to, pals: [], guess, base: 지난 여행, keep: 지금 여행을 고치는 중} */
  function make(o) {
    var old = o.keep ? S.list : [], c = RULES.city(o.city);
    var t = { "도시": o.city, "나라": c ? c.n : o.land, "출발": o.from, "귀국": o.to, "박": gap(o.from, o.to), "일행": o.pals };
    if (o.feel) t["고른 날씨"] = { "기온": o.feel.air, "비": o.feel.rain };
    if (o.guess) t["날짜를 앱이 잡음"] = true;
    var ctx = context(t);
    t["평균 날씨"] = ctx.air.rows.map(function (r) {
      return r.m ? { "달": r.m, "낮": r.hiS + "도", "아침": r.loS + "도", "비 오는 날": r.wd === null ? "자료 없음" : r.wdS + "일", "강수량": r.mmS + "mm" } : { "이용자가 고름": o.feel.air + ", 비 " + o.feel.rain };
    });
    S.trip = t;
    S.list = RULES.pack(ctx);
    /* 지난번에 안 쓴 것은 새 날씨로 다시 판단하고, 손으로 빼거나 넣은 것은 그대로 둔다 */
    var got = RULES.learn(S.list, S.past, ctx.air), base = o.base || S.past[S.past.length - 1];
    if (o.keep) old.forEach(function (x) {
      var y = find(x.name);
      if (!y) { if (x.own) S.list.push(x); return; }
      y.done = x.done;
      if (x.hand) { y.hand = true; y.off = x.off; y.note = ""; }
      if (y.share && t["일행"].indexOf(x.who) >= 0) y.who = x.who;
    });
    else {
      S.done = { week: [], eve: [], last: [] };
      if (o.base) (base["직접 넣은 것"] || []).forEach(function (n) { if (!find(n) && (base["안 쓴 것"] || []).indexOf(n) < 0) S.list.push(own(n, "지난번에 직접 넣었어요")); });
      if (base) (base["아쉬웠던 것"] || []).forEach(function (n) { if (!find(n)) S.list.push(own(n, "지난번에 없어서 아쉬웠어요")); });
    }
    var name = function (x) { return x.name; }, say = [];
    var out = S.list.filter(function (x) { return x.off && x.note; }).map(name), kept = got.kept.filter(function (n) { return !find(n).off; });
    var added = S.list.filter(function (x) { return x.own && !x.off && x.why; }).map(name);
    if (out.length) say.push("지난번에 안 쓴 " + out.join(", ") + RULES.josa(out[out.length - 1], "를", "을") + " 뺐어요.");
    if (kept.length) say.push("안 썼지만 이번 날씨에는 필요해서 남긴 것: " + kept.join(", ") + ".");
    if (added.length) say.push("지난번을 보고 넣은 것: " + added.join(", ") + ".");
    if (say.length) t["지난 짐 반영"] = say.join(" ");
    return persist();
  }

  /* 별명을 바꾸면 이름표도 따라간다 */
  function rename(names) {
    var was = S.trip["일행"];
    S.list.forEach(function (x) { if (x.who) x.who = names[was.indexOf(x.who)] || ""; });
    S.trip["일행"] = names;
    var state = S.list, c = context(S.trip);
    S.list = RULES.pack(c);
    state.forEach(function (x) {
      var y = find(x.name);
      if (!y) { if (!x.own) return; S.list.push(x); return; }
      y.done = x.done; y.off = x.off; y.note = x.note; y.hand = x.hand; y.who = y.share ? x.who : "";
    });
    return persist();
  }

  /* 아직 이름표가 없는 것을 가장 적게 맡은 사람부터 하나씩 */
  function deal() {
    var load = S.trip["일행"].map(function (n) { return S.list.filter(function (x) { return x.share && !x.off && x.who === n; }).length; });
    S.list.forEach(function (x) {
      if (!x.share || x.off || x.who) return;
      var i = load.indexOf(Math.min.apply(null, load));
      x.who = S.trip["일행"][i];
      load[i]++;
    });
    return persist();
  }

  /* 여행 마치기: 지난 여행에 적고 지금 여행을 비운다 */
  function finish(unused, missed) {
    var t = S.trip, a = context(t).air, live = S.list.filter(function (x) { return !x.off; }), packed = live.filter(function (x) { return x.done; });
    var rec = {
      "도시": t["도시"], "나라": t["나라"], "출발": t["출발"], "박": t["박"], "일행": t["일행"], "낮": a.hi.hi, "아침": a.lo.lo, "비": a.wet.wet,
      "짐": (packed.length ? packed : live).map(function (x) { return x.name; }).filter(function (n) { return unused.indexOf(n) < 0; }),
      "안 쓴 것": unused, "직접 넣은 것": live.filter(function (x) { return x.own; }).map(function (x) { return x.name; }), "아쉬웠던 것": missed
    };
    if (t["고른 날씨"]) rec["고른 날씨"] = t["고른 날씨"];
    S.past = S.past.concat([rec]).slice(-10);
    if (!save("past", S.past)) { S.past.pop(); return false; }
    clear();
    return true;
  }
  function clear() { S.trip = null; S.list = []; S.done = { week: [], eve: [], last: [] }; return persist(); }
  function forget(i) { S.past.splice(i, 1); return save("past", S.past.length ? S.past : null); }

  /* 별명과 직접 넣는 짐에 적으면 안 되는 것: 번호, 메일 주소, 여권번호 모양 */
  function blocked(s) {
    return /\d{7,}/.test(s.replace(/[\s.-]/g, "")) || /[^\s@]+@[^\s@]+/.test(s) || /[A-Za-z]{1,2}\s?\d{3}\s?[A-Za-z]?\s?\d{4}/.test(s);
  }

  return { S: S, add: add, gap: gap, at: at, iso: iso, today: today, week: week, md: md, context: context, phase: phase, days: days, label: label, me: me, solo: solo, mine: mine, own: own, find: find, tasks: tasks, persist: persist, restore: restore, make: make, rename: rename, deal: deal, finish: finish, clear: clear, forget: forget, blocked: blocked };
})();
