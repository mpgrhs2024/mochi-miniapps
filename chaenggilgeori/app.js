/* 챙길거리: 화면 동작
   규칙 1. prompt: 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다. 120자를 넘으면 등록할 때 지워지므로, 고칠 때는 115자 이하로 쓴다.
   규칙 2. 링크에 넣지 못하는 내용은 trip.js가 localStorage에 한글 이름으로 적고, 링크 문장이 그 값을 읽게 한다.
   규칙 3. 앱을 열기만 해서는 저장값을 바꾸지 않는다. */
(function () {
  "use strict";
  var S = TRIP.S, NOSAVE = "이 화면에서는 저장할 수 없어요. 피클 앱에서 열어 주세요.";
  var tab = "pack", fixing = false, pen = null, unused = [], missed = [], seenDay = "";
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function text(id, t) { $(id).textContent = t; $(id).hidden = !t; }
  function tone(t) { document.documentElement.setAttribute("data-tone", t); }
  function long(t) { return t["박"] ? t["박"] + "박 " + (t["박"] + 1) + "일" : "당일치기"; }

  /* 처음 화면 */
  function later() { return TRIP.add(TRIP.today(), 14); }
  function home(say) {
    var from = later(), m = +from.slice(5, 7);
    seenDay = TRIP.today();
    $("#home").hidden = false;
    $("#trip").hidden = true;
    document.body.className = "";
    tone("cool");
    text("#done", say || "");
    $$("[data-say]").forEach(function (el) {
      var r = RULES.month(RULES.city(el.getAttribute("data-say")), m);
      el.textContent = el.parentNode.className === "first" ? m + "월 평균 낮 " + r.hiS + "도, 아침 " + r.loS + "도" : m + "월 낮 " + r.hiS + "도";
    });
    var last = S.past[S.past.length - 1];
    $("#again").hidden = !last;
    if (last) $("#againOne").innerHTML = "<b>" + esc(last["도시"]) + " " + (last["박"] ? last["박"] + "박" : "당일치기") + "</b><span>" + pastSay(last) + "</span>";
    $("#openPast").hidden = !last;
  }
  function pastSay(p) { return p["출발"].slice(0, 4) + "년 " + +p["출발"].slice(5, 7) + "월, 짐 " + p["짐"].length + "개" + (p["안 쓴 것"].length ? ", 안 쓴 것 " + p["안 쓴 것"].length + "개" : ""); }

  /* 여행 화면 */
  function trip(first) {
    var t = S.trip, now = TRIP.today(), ph = TRIP.phase(t, now), c = TRIP.context(t);
    if (first) { tab = { week: "week", eve: "eve", last: "last" }[ph] || "pack"; fixing = false; pen = null; }
    seenDay = now;
    $("#home").hidden = true;
    $("#trip").hidden = false;
    document.body.className = "on-trip";
    tone(c.air.tone);
    var left = TRIP.gap(now, t["출발"]), back = TRIP.gap(now, t["귀국"]);
    $("#when").textContent = ph === "after" ? "다녀온 여행" : left > 1 ? "출발 " + left + "일 전" : left === 1 ? "내일 출발" : left === 0 ? "오늘 출발" : back === 1 ? "내일 돌아와요" : back === 0 ? "오늘 돌아와요" : "여행 " + (1 - left) + "일째";
    $("#city").textContent = t["도시"];
    $("#city").className = t["도시"].length > 5 ? "long" : t["도시"].length > 3 ? "mid" : "";
    var city = RULES.city(t["도시"]);
    $("#en").textContent = city && !t["고른 날씨"] ? city.e + ", " + city.n : t["나라"] === "대한민국" ? "국내" : "해외";
    $("#dates").innerHTML = "<span>" + TRIP.md(t["출발"]) + " " + TRIP.week(t["출발"]) + (t["박"] ? " → " + TRIP.md(t["귀국"]) + " " + TRIP.week(t["귀국"]) : "") + "</span><b>" + long(t) + "</b>";
    $("#guess").hidden = !t["날짜를 앱이 잡음"];
    $("#after").hidden = ph !== "after";
    $("#openPast").hidden = !S.past.length;
    sky(c);
    tabs(t, ph);
    body(c);
    share(c);
  }

  function sky(c) {
    var a = c.air;
    var none = a.rows[0].wd === null, snow = a.rows.some(function (r) { return r.hi <= 3; }), own = !a.rows[0].m;
    $("#sky").innerHTML = '<p class="wear">' + RULES.wear(a) + (a.wet.wet === 2 ? (snow ? ". 눈비가 잦아요" : ". 비가 잦아요") : "") + "</p><table><thead><tr><th><span class=\"sr\">달</span></th><th>낮 평균</th><th>아침 평균</th>" + (own ? "" : "<th>" + (none ? "강수량" : snow ? "비나 눈" : "비 오는 날") + "</th>") + "</tr></thead><tbody>" + a.rows.map(function (r) {
      return "<tr><th>" + (own ? "고른 날씨" : r.m + "월") + "</th><td><i>" + r.hiS + "</i>도</td><td><i>" + r.loS + "</i>도</td>" + (own ? "" : "<td><i>" + (none ? r.mmS + "</i>mm" : r.wdS + "</i>일") + "</td>") + "</tr>";
    }).join("") + "</tbody></table>";
  }

  function tabs(t, ph) {
    var d = TRIP.days(t), list = [["pack", "짐 목록", ""], ["week", "7일 전", d.week], ["eve", "전날", d.eve], ["last", t["박"] ? TRIP.label(t, "last") : "돌아올 때", d.last]];
    $("#tabs").innerHTML = list.map(function (x) {
      return '<button type="button" data-tab="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '"><b>' + x[1] + "</b><small>" + (x[0] === ph ? "지금" : x[2] ? TRIP.md(x[2]) : "전체") + "</small></button>";
    }).join("");
  }

  /* 짐 한 줄 */
  function row(x) {
    var what = '<span class="what"><b>' + esc(x.name) + "</b>" + (x.mark ? "<em>" + x.mark + "</em>" : "") + (x.why ? "<small>" + esc(x.why) + "</small>" : "") + "</span>";
    if (fixing) return '<li class="still"><i class="hole' + (x.done ? " on" : "") + '"></i>' + what + '<button type="button" class="btn line" data-off="' + esc(x.name) + '">빼기<span class="sr"> ' + esc(x.name) + "</span></button></li>";
    return '<li><button type="button" class="tick" data-pack="' + esc(x.name) + '" aria-pressed="' + !!x.done + '"><i class="hole"></i>' + what + (x.n > 1 ? '<span class="num">' + x.n + x.unit + "</span>" : "") + "</button></li>";
  }
  function code() {
    var my = S.list.filter(TRIP.mine), n = my.filter(function (x) { return x.done; }).length;
    $("#code").innerHTML = my.map(function (x) { return '<i class="w' + (x.name.charCodeAt(0) + x.name.length * 3) % 4 + (x.done ? " on" : "") + '"></i>'; }).join("");
    $("#count").innerHTML = "<span>" + my.length + "개 " + (n === my.length ? "모두" : "중") + "</span> <span>" + (n === my.length ? "챙겼어요" : n + "개 챙김") + "</span>";
  }
  function body(c) {
    $("#packBox").hidden = tab !== "pack";
    $("#todoBox").hidden = tab === "pack";
    $(".more").hidden = TRIP.phase(S.trip, TRIP.today()) === "after";
    code();
    if (tab !== "pack") return todo(c);
    text("#learned", S.trip["지난 짐 반영"] || "");
    $("#fix").setAttribute("aria-pressed", fixing);
    $("#fix").textContent = fixing ? "다 고쳤어요" : "목록 고치기";
    var my = S.list.filter(TRIP.mine), off = S.list.filter(function (x) { return x.off; });
    $("#groups").innerHTML = RULES.GROUPS.map(function (g) {
      var in_ = my.filter(function (x) { return x.group === g; });
      if (!in_.length) return "";
      return "<h4>" + (g === "날씨" ? "날씨에 맞춰" : g === "같이 쓰는 것" ? (TRIP.solo() ? "그 밖에" : "내가 맡은 것") : g) + '</h4><ul class="rows">' + in_.map(row).join("") + "</ul>";
    }).join("") + (off.length ? '<h4>뺀 것</h4><ul class="rows">' + off.map(function (x) {
      return '<li class="still"><span class="what"><b>' + esc(x.name) + "</b>" + (x.note ? "<small>" + esc(x.note) + "</small>" : "") + '</span><button type="button" class="btn line" data-on="' + esc(x.name) + '">다시 넣기<span class="sr"> ' + esc(x.name) + "</span></button></li>";
    }).join("") + "</ul>" : "");
    var leave = RULES.leave(c);
    text("#leave", leave.length ? "두고 가도 돼요: " + leave.join(", ") : "");
    var last = S.past[S.past.length - 1], more = (last ? last["직접 넣은 것"] || [] : []).concat(RULES.extras(c)).filter(function (n, i, all) { return !TRIP.find(n) && all.indexOf(n) === i; });
    $("#extras").innerHTML = more.map(function (n) { return '<button type="button" data-more="' + esc(n) + '">' + esc(n) + "</button>"; }).join("");
  }

  /* 날짜별 할 일 */
  function todo(c) {
    var t = S.trip, d = TRIP.days(t)[tab], work = TRIP.tasks()[tab], done = S.done[tab], left = TRIP.gap(TRIP.today(), d);
    $("#todoTitle").textContent = { week: "출발 7일 전에 할 일", eve: "출발 전날에 할 일", last: t["박"] ? TRIP.label(t, "last") + "에 할 일" : "돌아올 때 할 일" }[tab];
    $("#todoWhen").textContent = TRIP.md(d) + " " + TRIP.week(d) + "요일" + (left > 0 ? ", " + left + "일 남았어요" : left === 0 ? ", 오늘이에요" : tab === "week" && TRIP.today() < t["출발"] ? ", 지났으니 지금 하면 돼요" : "");
    var line = function (name, why) { return '<li><button type="button" class="tick" data-do="' + esc(name) + '" aria-pressed="' + (done.indexOf(name) >= 0) + '"><i class="hole"></i><span class="what"><b>' + esc(name) + "</b>" + (why ? "<small>" + esc(why) + "</small>" : "") + "</span></button></li>"; };
    $("#todoList").innerHTML = work.map(function (x) { return line(x[0], x[1]); }).join("");
    var html = "", rest = S.list.filter(function (x) { return TRIP.mine(x) && !x.done; });
    if (tab === "eve") html = rest.length ? "<h4>아직 안 넣은 짐 " + rest.length + '개</h4><ul class="rows">' + rest.map(row).join("") + "</ul>" : '<p class="note">짐을 다 넣었어요.</p>';
    if (tab === "last") {
      var back = S.list.filter(function (x) { return TRIP.mine(x) && x.back; }), put = back.filter(function (x) { return x.done; });
      if (put.length) back = put;
      html = "<h4>가져온 것 다시 넣기</h4>" + '<ul class="rows">' + back.map(function (x) { return line(x.name, ""); }).join("") + "</ul>";
    }
    var was = fixing;
    fixing = false;
    $("#todoMore").innerHTML = html;
    fixing = was;
  }

  /* 같이 쓰는 것: 이름표를 고르고 물건을 누르면 그 사람이 맡는다 */
  function share(c) {
    var on = !TRIP.solo(), names = S.trip["일행"], list = S.list.filter(function (x) { return x.share && !x.off; }), free = list.filter(function (x) { return !x.who; }).length;
    $("#shareBox").hidden = tab === "last" || (tab === "eve" && !on);
    ["#names", "#shares", "#deal", "#askShare", "#askSplit"].forEach(function (id) { $(id).hidden = !on; });
    $("#openPals").textContent = on ? "일행과 별명" : "일행 넣기";
    $("#shareTitle").textContent = on ? "같이 쓰는 것, 누가 챙길까요?" : "같이 가는 사람이 있나요?";
    if (!on) { $("#shareHint").textContent = "일행을 넣으면 멀티탭이나 상비약처럼 하나만 있어도 되는 짐을 나눠 맡을 수 있어요."; return; }
    if (pen === null || (pen && names.indexOf(pen) < 0)) pen = names[0];
    $("#shareHint").textContent = "이름표를 고르고 물건을 누르세요. " + (free ? free + "개가 아직 비어 있어요." : "모두 정했어요.");
    $("#names").innerHTML = names.map(function (n) {
      return '<button type="button" data-pen="' + esc(n) + '" aria-pressed="' + (pen === n) + '">' + esc(n) + "<small>" + list.filter(function (x) { return x.who === n; }).length + "개</small></button>";
    }).join("");
    $("#shares").innerHTML = list.map(function (x) {
      return '<li><button type="button" data-hang="' + esc(x.name) + '"><span class="what"><b>' + esc(x.name) + "</b>" + (x.why ? "<small>" + esc(x.why) + "</small>" : "") + '</span><em class="' + (x.who ? "tied" : "") + '">' + (x.who ? esc(x.who) : "비어 있음") + "</em></button></li>";
    }).join("");
    $("#deal").disabled = !free;
  }
  function source() {
    var t = S.trip, c = RULES.city(t["도시"]), own = t["고른 날씨"], cwa = c && !c.id, rows;
    rows = own ? [["자료", "직접 고른 날씨예요. 앱에는 이 도시의 평균값이 없어요."]] : [
      ["자료", cwa ? "대만 중앙기상서(CWA) 월평균 통계" : "세계기상기구(WMO) World Weather Information Service"],
      ["값을 낸 곳", c.o], ["평균을 낸 기간", c.p ? c.p + "년" : "원본에 적혀 있지 않아요"],
      ["낮과 아침", "하루 최고기온과 최저기온을 달마다 평균한 값이에요. 실제 날씨는 이보다 덥거나 추울 수 있어요."],
      ["비 오는 날", c.wd.charAt(0) === "-" ? "원본에 날 수가 없어서 강수량으로 봤어요." : c.r ? "하루에 " + c.r + "mm 이상 온 날이에요. 기준은 나라마다 달라요." : "기준이 원본에 적혀 있지 않아요. 나라마다 달라요."],
      ["주소", cwa ? "cwa.gov.tw" : "worldweather.wmo.int, 도시 번호 " + c.id], ["확인한 날", "2026년 12월 23일"],
      ["이용 조건", cwa ? "대만 정부 자료 공개 이용 허락 1.0에 따라 출처를 밝혔어요." : "출처를 밝히고 숫자를 그대로 옮겼어요. WMO는 정확성과 완전성을 보증하지 않아요."]];
    $("#sourceList").innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
    $("#source").showModal();
  }

  /* 고른 것으로 여행 만들기 */
  function make(o) {
    var ok = TRIP.make(o);
    trip(!o.keep || tab !== "pack");
    window.scrollTo(0, 0);
    $("#city").focus({ preventScroll: true });
    if (!ok) $("#guess").textContent = NOSAVE, $("#guess").hidden = false;
  }
  function refresh() { var c = TRIP.context(S.trip); tabs(S.trip, TRIP.phase(S.trip, TRIP.today())); body(c); share(c); }
  function again(i, yes) {
    var p = S.past[i];
    if (S.trip && !yes) return sure("새 여행을 시작할까요?", "지금 만든 " + S.trip["도시"] + " 짐 목록이 새 목록으로 바뀌어요. 남기려면 먼저 여행 마치기를 누르세요.", "새로 시작", function () { again(i, true); });
    $("#past").close();
    PICK.open({ city: p["도시"], land: p["나라"], feel: p["고른 날씨"] ? { air: p["고른 날씨"]["기온"], rain: p["고른 날씨"]["비"] } : null, pals: p["일행"], base: p }, make);
  }
  function pasts() {
    $("#pastList").innerHTML = S.past.map(function (p, i) {
      return "<li><b>" + esc(p["도시"]) + " " + (p["박"] ? p["박"] + "박" : "당일치기") + "</b><p>" + pastSay(p) + "</p>" + (p["안 쓴 것"].length ? "<p>안 쓴 것: " + esc(p["안 쓴 것"].join(", ")) + "</p>" : "") + (p["아쉬웠던 것"].length ? "<p>아쉬웠던 것: " + esc(p["아쉬웠던 것"].join(", ")) + "</p>" : "") +
        '<div class="pair"><button type="button" class="btn" data-again="' + i + '">이 짐으로 시작</button><button type="button" class="btn line" data-forget="' + i + '">지우기</button></div></li>';
    }).reverse().join("");
  }

  /* 되묻는 창 */
  var onYes = null;
  function sure(title, body, yes, run) {
    $("#sureTitle").textContent = title;
    $("#sureText").textContent = body;
    $("#sureYes").textContent = yes;
    onYes = run;
    $("#sure").showModal();
  }

  /* 일행과 별명 */
  function palRows(names) {
    var html = "";
    for (var i = 0; i < 6; i++) html += '<label for="pal' + i + '">' + (i ? i + 1 + "번째" : "나") + '</label><input type="text" id="pal' + i + '" maxlength="8" autocomplete="off" enterkeyhint="done" value="' + esc(names[i] || "") + '" placeholder="' + (i ? "비워 두면 없어요" : "나") + '">';
    $("#palRows").innerHTML = html;
    text("#palsWarn", "");
  }
  $("#palsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var was = S.trip["일행"], names = [], slots = [], bad = "";
    for (var i = 0; i < 6; i++) {
      var v = $("#pal" + i).value.trim() || (i ? "" : "나");
      if (!v) continue;
      if (TRIP.blocked(v)) bad = "번호나 메일 주소는 적지 마세요. 별명만 적어 주세요.";
      else if (v === "아직 안 정함") bad = "이 이름은 앱이 쓰고 있어요. 다른 별명을 적어 주세요.";
      else if (names.indexOf(v) >= 0) bad = "같은 별명이 있어요. 서로 다르게 적어 주세요.";
      names.push(v);
      slots.push(was[i]);
    }
    if (bad) return text("#palsWarn", bad);
    /* 이름표가 새 별명을 따라가게 */
    S.list.forEach(function (x) { if (x.who) { var k = slots.indexOf(x.who); x.who = k < 0 ? "" : names[k]; } });
    S.trip["일행"] = names;
    if (pen) pen = names[0];
    if (!TRIP.rename(names)) return text("#palsWarn", NOSAVE);
    $("#pals").close();
    refresh();
  });

  /* 직접 넣기 */
  function wrong(t, list) { return TRIP.blocked(t) ? "번호나 메일 주소는 적지 마세요. 물건 이름만 적어 주세요." : list ? "이미 있어요." : ""; }
  $("#addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var el = $("#addItem"), t = el.value.trim(), x = TRIP.find(t);
    if (!t) return;
    var bad = wrong(t, x && !x.off);
    if (!bad) { if (x) { x.off = false; x.hand = true; x.note = ""; } else S.list.push(TRIP.own(t)); if (!TRIP.persist()) bad = NOSAVE; }
    if (!bad) { el.value = ""; body(TRIP.context(S.trip)); share(TRIP.context(S.trip)); }
    text("#addWarn", bad);
  });

  /* 여행 마치기 */
  function finish() {
    var live = S.list.filter(function (x) { return !x.off && TRIP.mine(x) && !x.must; }), packed = live.filter(function (x) { return x.done; });
    unused = [];
    missed = [];
    $("#unused").innerHTML = (packed.length ? packed : live).map(function (x) { return '<button type="button" data-unused="' + esc(x.name) + '" aria-pressed="false">' + esc(x.name) + "</button>"; }).join("");
    $("#missed").innerHTML = "";
    text("#missWarn", "");
    $("#finish").showModal();
  }
  $("#missForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var el = $("#missItem"), t = el.value.trim();
    if (!t) return;
    var bad = missed.length > 9 ? "열 개까지 적을 수 있어요." : wrong(t, missed.indexOf(t) >= 0);
    if (!bad) { missed.push(t); el.value = ""; drawMissed(); }
    text("#missWarn", bad);
  });
  function drawMissed() { $("#missed").innerHTML = missed.map(function (n, i) { return '<button type="button" data-miss="' + i + '">' + esc(n) + '<span class="sr"> 지우기</span></button>'; }).join(""); }

  function flip(list, v) { var i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); }
  function focus(attr, v) { $$("[" + attr + "]").some(function (b) { if (b.getAttribute(attr) !== v || !b.offsetParent) return false; b.focus({ preventScroll: true }); return true; }); }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || b.closest("#pick")) { if (b && b.getAttribute("data-close")) $("#pick").close(); return; }
    var has = function (n) { return b.hasAttribute("data-" + n); }, get = function (n) { return b.getAttribute("data-" + n); }, x, v;
    if (has("quick")) { v = get("quick").split(","); return make({ city: v[0], from: later(), to: TRIP.add(later(), +v[1]), pals: ["나"], guess: true }); }
    if (has("close")) return $("#" + get("close")).close();
    if (has("tab")) { tab = get("tab"); fixing = false; refresh(); return focus("data-tab", tab); }
    if (has("pack")) {
      v = get("pack");
      x = TRIP.find(v);
      x.done = !x.done;
      TRIP.persist();
      if (tab === "pack") { b.setAttribute("aria-pressed", x.done); code(); } else {
        var at = $$("#todoMore [data-pack]").indexOf(b), next;
        body(TRIP.context(S.trip));
        next = $$("#todoMore [data-pack]");
        (next[Math.min(at, next.length - 1)] || $("#todoTitle")).focus({ preventScroll: true });
      }
      return;
    }
    if (has("do")) { flip(S.done[tab], get("do")); TRIP.persist(); return b.setAttribute("aria-pressed", S.done[tab].indexOf(get("do")) >= 0); }
    if (has("off") || has("on")) {
      v = get("off") || get("on");
      x = TRIP.find(v);
      x.off = has("off");
      x.hand = true;
      x.note = "";
      TRIP.persist();
      refresh();
      return focus(has("off") ? "data-on" : "data-off", v);
    }
    if (has("more")) { S.list.push(TRIP.own(get("more"))); TRIP.persist(); refresh(); return $("#addItem").blur(); }
    if (has("pen")) { pen = get("pen"); share(TRIP.context(S.trip)); return focus("data-pen", pen); }
    if (has("hang")) {
      x = TRIP.find(get("hang"));
      x.who = x.who === pen ? "" : pen;
      TRIP.persist();
      refresh();
      return focus("data-hang", x.name);
    }
    if (has("finish")) return finish();
    if (has("unused")) { flip(unused, get("unused")); return b.setAttribute("aria-pressed", unused.indexOf(get("unused")) >= 0); }
    if (has("miss")) { missed.splice(+get("miss"), 1); drawMissed(); return $("#missItem").focus(); }
    if (has("again")) return again(+get("again"));
    if (has("forget")) {
      v = +get("forget");
      return sure("이 기록을 지울까요?", S.past[v]["도시"] + " 여행에서 안 쓴 것 기록도 함께 지워져요.", "지우기", function () { TRIP.forget(v); if (S.past.length) pasts(); else $("#past").close(); if (!S.trip) home(""); else trip(false); });
    }
    var t = S.trip;
    switch (b.id) {
      case "openPick": PICK.open({}, make); break;
      case "edit": PICK.open({ city: t["도시"], land: t["나라"], feel: t["고른 날씨"] ? { air: t["고른 날씨"]["기온"], rain: t["고른 날씨"]["비"] } : null, from: t["출발"] >= TRIP.today() ? t["출발"] : "", to: t["출발"] >= TRIP.today() ? t["귀국"] : "", pals: t["일행"], keep: true }, make); break;
      case "againOne": again(S.past.length - 1); break;
      case "openPast": pasts(); $("#past").showModal(); break;
      case "openPals": palRows(t["일행"]); $("#pals").showModal(); break;
      case "openRules": $("#rules").showModal(); break;
      case "openSource": source(); break;
      case "fix": fixing = !fixing; body(TRIP.context(t)); break;
      case "deal": TRIP.deal(); refresh(); break;
      case "finishGo": v = t["도시"]; if (!TRIP.finish(unused, missed)) { text("#missWarn", NOSAVE); break; } $("#finish").close(); home(v + " 여행을 적어 두었어요. 다음 짐을 고를 때 살펴볼게요."); window.scrollTo(0, 0); break;
      case "dropTrip": sure("이 여행을 지울까요?", t["도시"] + " 짐 목록과 담당표가 지워져요. 지난 여행에도 남지 않아요.", "지우기", function () { TRIP.clear(); home(""); window.scrollTo(0, 0); }); break;
      case "sureYes": v = onYes; $("#sure").close(); if (v) v(); break;
      case "sureNo": $("#sure").close(); break;
    }
  });

  /* 창 바깥을 누르면 맨 위 창 하나만 닫는다. Escape는 브라우저가 같은 순서로 닫는다.
     긴 창의 아래쪽(탭 자리)은 닫지 않는다. 맨 아래 버튼을 누르려다 빗나가면 고른 날짜가 사라지기 때문이다 */
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      var r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || (e.clientY > r.bottom && d.className !== "sheet"))) d.close();
    });
  });
  $("#sure").addEventListener("close", function () { onYes = null; });

  /* 날이 바뀌면 그날 목록으로 바꾼다. 앱으로 돌아왔을 때와 켜 둔 채 자정을 넘겼을 때(20초 안에)는 그날 할 일을 열고,
     자정 직후에 무엇을 눌렀으면 누른 화면에 머문다. 읽기만 하고 저장하지 않는다 */
  function newDay(stay) {
    if (document.hidden || seenDay === TRIP.today() || $("dialog[open]")) return;
    if (S.trip) trip(!stay); else home($("#done").textContent);
  }
  function back() { newDay(false); }
  document.addEventListener("click", function () { newDay(true); });
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("focus", back);
  setInterval(back, 20000);

  /* 초점 테두리는 키보드로 옮겨 다닐 때만 보인다 */
  document.addEventListener("pointerdown", function () { document.documentElement.classList.add("tap"); }, true);
  document.addEventListener("keydown", function () { document.documentElement.classList.remove("tap"); }, true);

  TRIP.restore();
  if (S.trip) trip(true); else home("");
})();
