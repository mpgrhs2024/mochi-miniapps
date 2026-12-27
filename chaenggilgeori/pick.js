/* 챙길거리: 도시, 날짜, 사람 수를 고르는 창 */
var PICK = (function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var LANDS = [["국내", "대한민국"], ["해외", "해외"]];
  var MOST = 30, st = null, done = null;

  function chip(kind, v, text, on) { return '<button type="button" data-' + kind + '="' + v + '" aria-pressed="' + on + '">' + text + "</button>"; }

  function cities() {
    var html = "", last = "";
    CITIES.forEach(function (c) {
      if (c.g !== last) { html += (last ? "</div>" : "") + "<h3>" + c.g + '</h3><div class="chips">'; last = c.g; }
      html += chip("city", c.k, c.k, st.city === c.k);
    });
    $("#cityStep").innerHTML = html + '</div><h3>목록에 없나요?</h3><div class="chips">' + chip("city", "", "다른 도시 적기", false) + "</div>";
  }
  function other() {
    var o = st.other;
    $("#otherLand").innerHTML = LANDS.map(function (x) { return chip("land", x[1], x[0], o.land === x[1]); }).join("");
    $("#otherAir").innerHTML = Object.keys(RULES.FEELS).map(function (k) { return chip("air", k, k + "<small>낮 " + RULES.FEELS[k][0] + "도쯤</small>", o.air === k); }).join("");
    $("#otherRain").innerHTML = RULES.RAINS.map(function (k) { return chip("rain", k, k, o.rain === k); }).join("");
  }

  function calendar() {
    var y = st.y, m = st.m, now = TRIP.today(), end = TRIP.add(now, 365), first = new Date(y, m - 1, 1, 12), n = new Date(y, m, 0, 12).getDate(), html = "";
    for (var i = 0; i < first.getDay(); i++) html += "<i></i>";
    for (var d = 1; d <= n; d++) {
      var s = TRIP.iso(new Date(y, m - 1, d, 12)), edge = s === st.from || s === st.to, mid = st.from && st.to && s > st.from && s < st.to;
      html += '<button type="button" data-day="' + s + '" class="' + (edge ? "edge" : mid ? "mid" : "") + '" aria-pressed="' + (edge || !!mid) + '"' + (s < now || s > end ? " disabled" : "") + '><span class="sr">' + m + "월 </span>" + d + '<span class="sr">일 ' + TRIP.week(s) + "요일</span></button>";
    }
    $("#cal").innerHTML = html;
    $("#calTitle").textContent = y + "년 " + m + "월";
    $("#calPrev").disabled = TRIP.iso(first).slice(0, 7) <= now.slice(0, 7);
    $("#calNext").disabled = TRIP.iso(first).slice(0, 7) >= end.slice(0, 7);
    var long = st.from && st.to ? TRIP.gap(st.from, st.to) : 0;
    $("#calSay").textContent = st.say || (!st.from ? "떠나는 날을 누르세요."
      : !st.to ? TRIP.md(st.from) + "에 떠나요. 돌아오는 날을 누르세요. 당일치기면 같은 날을 한 번 더 누르세요."
      : TRIP.md(st.from) + " " + TRIP.week(st.from) + (long ? " → " + TRIP.md(st.to) + " " + TRIP.week(st.to) + ", " + long + "박 " + (long + 1) + "일" : ", 당일치기"));
    $("#palsNum").textContent = st.pals.length + "명";
    $("#palsLess").disabled = st.pals.length < 2;
    $("#palsMore").disabled = st.pals.length > 5;
    $("#make").disabled = !(st.from && st.to);
    $("#make").textContent = st.keep ? "이대로 바꾸기" : "짐 목록 만들기";
  }

  function step(name) {
    st.step = name;
    $("#cityStep").hidden = name !== "city";
    $("#otherStep").hidden = name !== "other";
    $("#dateStep").hidden = name !== "date";
    $("#pickFoot").hidden = name === "city";
    $("#pickTitle").textContent = name === "city" ? "도시 고르기" : name === "other" ? "다른 도시" : "날짜 고르기";
    if (name === "city") cities();
    if (name === "other") {
      other();
      $("#otherName").value = st.other.name;
      $("#otherWarn").hidden = true;
      $("#make").disabled = false;
      $("#make").textContent = "날짜 고르기";
    }
    if (name === "date") {
      $("#chosen").textContent = st.city || st.other.name;
      calendar();
    }
    $("#pickBody").scrollTop = 0;
    $("#pickBody").focus({ preventScroll: true });
  }

  /* seed: {city, feel, land, from, to, pals, keep, base} */
  function open(seed, run) {
    var f = seed.feel;
    done = run;
    st = { step: "city", city: f ? "" : seed.city || "", other: { name: f ? seed.city : "", land: seed.land === "대한민국" ? seed.land : "해외", air: f ? f.air : "따뜻함", rain: f ? f.rain : RULES.RAINS[1] }, from: seed.from || "", to: seed.to || "", pals: (seed.pals || ["나"]).slice(), keep: !!seed.keep, base: seed.base || null, say: "" };
    var see = st.from || TRIP.today();
    st.y = +see.slice(0, 4);
    st.m = +see.slice(5, 7);
    if (!$("#pick").open) $("#pick").showModal();
    step(seed.city ? "date" : "city");
  }

  function tapDay(s) {
    st.say = "";
    if (!st.from || st.to || s < st.from) { st.from = s; st.to = ""; }
    else if (TRIP.gap(st.from, s) > MOST) st.say = MOST + "박까지 고를 수 있어요. 돌아오는 날을 다시 누르세요.";
    else st.to = s;
    calendar();
    $('[data-day="' + s + '"]').focus({ preventScroll: true });
  }
  function turn(n) {
    var d = new Date(st.y, st.m - 1 + n, 1, 12);
    st.y = d.getFullYear();
    st.m = d.getMonth() + 1;
    calendar();
  }
  function people(n) {
    if (n > 0) { var i = st.pals.length, name = "일행 " + i; while (st.pals.indexOf(name) >= 0) name = "일행 " + ++i; st.pals.push(name); }
    else st.pals.pop();
    calendar();
  }
  function nameOther() {
    var t = $("#otherName").value.trim(), bad = !t ? "도시 이름을 적어 주세요." : TRIP.blocked(t) ? "번호나 메일 주소는 적지 마세요. 도시 이름만 적어 주세요." : "";
    $("#otherWarn").textContent = bad;
    $("#otherWarn").hidden = !bad;
    if (bad) { $("#otherName").focus(); return; }
    if (RULES.city(t)) st.city = t; else { st.city = ""; st.other.name = t; }
    step("date");
  }

  $("#pick").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var get = function (n) { return b.getAttribute("data-" + n); };
    if (b.hasAttribute("data-city")) { st.city = get("city"); return step(st.city ? "date" : "other"); }
    if (get("day")) return tapDay(get("day"));
    var kind = ["land", "air", "rain"].filter(function (k) { return b.hasAttribute("data-" + k); })[0];
    if (kind) { st.other[kind] = get(kind); other(); $('[data-' + kind + '="' + st.other[kind] + '"]').focus({ preventScroll: true }); return; }
    if (b.id === "cityAgain") return step(st.city || !st.other.name ? "city" : "other");
    if (b.id === "calPrev") return turn(-1);
    if (b.id === "calNext") return turn(1);
    if (b.id === "palsLess") return people(-1);
    if (b.id === "palsMore") return people(1);
    if (b.id !== "make") return;
    if (st.step === "other") return nameOther();
    $("#pick").close();
    done({ city: st.city || st.other.name, land: st.other.land, feel: st.city ? null : { air: st.other.air, rain: st.other.rain }, from: st.from, to: st.to, pals: st.pals, keep: st.keep, base: st.base });
  });
  $("#otherForm").addEventListener("submit", function (e) { e.preventDefault(); nameOther(); });

  return { open: open };
})();
