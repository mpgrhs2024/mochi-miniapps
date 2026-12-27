/* 저녁거리: 화면 동작
   규칙 1. prompt: 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다.
   규칙 2. 링크 문장이 읽는 값은 localStorage에 한글 이름으로 적는다.
   규칙 3. 앱을 열기만 해서는 저장값을 바꾸지 않는다.

   저장값 (이름 앞에 모두 jeonyeok: 이 붙는다)
     now            저녁 후보 세 가지. 날, 있는 재료, 저녁 후보, 빼 달라고 한 것
     tonight        오늘 저녁으로 정한 것. 날, 요리, 시간, 고른 재료, 재료, 양념, 순서
     buy            장보기 목록. 살 것, 샀음
     skip           안 먹는 재료
     drop           오늘 빼 달라고 한 것. 날, 빼기
     eaten:연-월    저녁 기록. 일, 요리 */
(function () {
  "use strict";
  var MAX = 3;
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.6 4.700L19 7.4"/></svg>';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 저장 */
  function load(key, fallback) {
    try { var v = localStorage.getItem("jeonyeok:" + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem("jeonyeok:" + key);
      else localStorage.setItem("jeonyeok:" + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* 날짜: "2026-12-23" */
  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function day(back) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (back || 0));
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: "일월화수목금토".charAt(d.getDay()), key: d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) };
  }
  function seed() { var t = day(); return t.y * 372 + t.m * 31 + t.d; }

  /* 받침에 따라 조사 고르기 */
  function josa(word, open, closed, l) {
    var code = word.charCodeAt(word.length - 1) - 0xAC00;
    if (code < 0 || code > 11171) return open;
    var end = code % 28;
    return !end || (l && end === 8) ? open : closed;
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var KIND = { "국물": ["국물 요리", "얼큰한 국물 요리"], "면": ["면 요리", "매콤한 면 요리"], "밥": ["한 그릇 밥", "매콤한 한 그릇 밥"] };
  function meta(m) { var k = KIND[m.kind] || [m.kind, "매콤한 " + m.kind]; return m.min + "분, " + k[m.hot ? 1 : 0]; }
  function useText(m) {
    var u = MATCH.used(m, picks);
    if (u.length === picks.length) return picks.length > 1 ? "고른 재료 " + u.length + "개를 모두 써요" : "고른 재료를 써요";
    return "고른 재료 중 " + u.join(", ") + josa(u[u.length - 1], "를", "을") + " 써요";
  }
  function needText(m) {
    var n = MATCH.missing(m, picks).map(function (x) { return x.i; });
    return n.length ? n.join(", ") + josa(n[n.length - 1], "가", "이") + " 더 있어야 해요" : "꼭 필요한 재료가 다 있어요";
  }

  var picks = [], shown = [], trio = [], drops = [], view = "home";

  /* 최근 7일: 오늘 포함 */
  function eaten(back) {
    var t = day(back), log = load("eaten:" + t.key.slice(0, 7), []);
    return log.filter(function (r) { return r["일"] === t.d && MATCH.by[r["요리"]]; }).map(function (r) { return r["요리"]; });
  }
  function recent() { var all = []; for (var i = 0; i < 7; i++) all = all.concat(eaten(i)); return all; }

  /* 도마 */
  function drawBoards() {
    $("#boards").innerHTML = BOARDS.map(function (b) {
      return '<section class="board ' + b[1] + '"><div class="grip"><h2><span>' + b[0].replace(" ", "</span> <span>") + '</span></h2></div><div class="foods">' + b[2].map(function (n) {
        return '<button type="button" class="food" data-food="' + n + '" aria-pressed="false"><span class="spot"><svg viewBox="0 0 48 48" aria-hidden="true">' + FOOD[n] + "</svg></span><b>" + n + "</b></button>";
      }).join("") + "</div></section>";
    }).join("");
    $("#skips").innerHTML = MATCH.foods.map(function (n) {
      return '<button type="button" class="food" data-skip="' + n + '" aria-pressed="false"><span class="spot"><svg viewBox="0 0 48 48" aria-hidden="true">' + FOOD[n] + "</svg></span><b>" + n + "</b></button>";
    }).join("");
    $("#drops").innerHTML = MATCH.drops.map(function (d) { return '<button type="button" data-out="' + d + '" aria-pressed="false">' + (d === "밥" ? "한 그릇 밥" : d) + "</button>"; }).join("");
  }
  function renderPicks(say) {
    var skip = load("skip", []);
    $$("#boards .food").forEach(function (b) {
      var n = b.getAttribute("data-food");
      b.setAttribute("aria-pressed", picks.indexOf(n) >= 0 ? "true" : "false");
      b.classList.toggle("off", skip.indexOf(n) >= 0);
    });
    var html = "";
    for (var i = 0; i < MAX; i++) {
      html += picks[i] ? '<button type="button" class="pick full" data-unpick="' + picks[i] + '"><svg viewBox="0 0 48 48" aria-hidden="true">' + FOOD[picks[i]] + '</svg><span class="sr">' + picks[i] + " 빼기</span></button>"
        : '<span class="pick empty"></span>';
    }
    $("#picks").innerHTML = html;
    $("#go").disabled = !picks.length;
    $("#go").textContent = !picks.length ? "재료를 누르세요" : picks.length < MAX ? "이것만으로 보기" : "저녁 세 가지 보기";
    $("#traySay").textContent = say || (picks.length ? picks.join(", ") : "고른 재료가 여기에 놓여요.");
  }
  function toggle(n) {
    var at = picks.indexOf(n);
    if (at >= 0) picks.splice(at, 1);
    else if (load("skip", []).indexOf(n) >= 0) return renderPicks(n + josa(n, "는", "은") + " 안 먹는 재료로 골라 두셨어요.");
    else if (picks.length === MAX) return renderPicks("세 개까지예요. 쟁반에서 하나 빼세요.");
    else picks.push(n);
    renderPicks();
  }

  /* 저녁 세 가지 */
  function show(name) {
    view = name;
    $("#home").hidden = name !== "home";
    $("#results").hidden = name !== "results";
    window.scrollTo(0, 0);
  }
  function pickDishes(fresh) {
    var skip = load("skip", []), o = { seed: seed(), ate: recent(), drop: drops, skip: skip };
    var again = false;
    if (fresh) shown = [];
    o.shown = shown;
    trio = MATCH.choose(picks, o);
    if (!trio.length && shown.length) { shown = []; o.shown = []; trio = MATCH.choose(picks, o); again = true; }
    shown = shown.concat(trio.map(function (m) { return m.name; }));
    var last = picks[picks.length - 1];
    $("#resultsTitle").textContent = picks.join(", ") + josa(last, "로", "으로", true) + " 만드는 저녁";
    $("#dishes").innerHTML = trio.map(function (m) {
      var ready = !MATCH.missing(m, picks).length;
      return '<li><button type="button" class="dish" data-dish="' + m.name + '"><span class="art">' + MATCH.art(m, picks) + "</span><span><strong>" + m.name + "</strong><span>" + meta(m) + "</span><span>" + useText(m) + '</span><span class="need' + (ready ? " ready" : "") + '">' + needText(m) + "</span></span></button></li>";
    }).join("");
    $("#more").hidden = !trio.length;
    $("#askLunch").hidden = !trio.length;
    $("#none").hidden = trio.length === 3 && !again;
    $("#none").textContent = again ? "다 보여 드렸어요. 처음부터 다시 보여 드릴게요."
      : trio.length ? "조건에 맞는 저녁이 " + trio.length + "가지뿐이에요. 빼 달라고 한 것을 줄이면 더 나와요."
      : "조건에 맞는 저녁이 없어요. 아래에서 빼 달라고 한 것을 줄여 보세요.";
    $$("#drops button").forEach(function (b) { b.setAttribute("aria-pressed", drops.indexOf(b.getAttribute("data-out")) >= 0 ? "true" : "false"); });
    save("now", {
      "날": day().key, "있는 재료": picks, "빼 달라고 한 것": drops,
      "저녁 후보": trio.map(function (m) { var n = MATCH.missing(m, picks).map(function (x) { return x.t; }); return m.name + " (" + meta(m) + (n.length ? ", 더 필요한 것: " + n.join(" ") : "") + ")"; })
    });
  }

  /* 요리 창. plan: 고르는 중, cook: 오늘 저녁으로 정한 뒤 */
  var open = null;
  function tick(text, on, note, attr) {
    return '<button type="button" class="tick" ' + attr + ' aria-pressed="' + on + '"><span class="box">' + CHECK + "</span><span>" + esc(text) + "</span>" + (note ? "<i>" + note + "</i>" : "") + "</button>";
  }
  function openDish(name, cook) {
    var m = MATCH.by[name], skip = load("skip", []);
    if (!m) return;
    open = { m: m, cook: cook, buy: cook ? [] : MATCH.missing(m, picks).map(function (x) { return x.t; }) };
    var bad = m.opts.filter(function (i) { return skip.indexOf(i) >= 0; });
    $("#dishName").textContent = m.name;
    var t = cook && tonight();
    $("#dishArt").innerHTML = MATCH.art(m, t ? t["고른 재료"] || [] : picks);
    $("#dishMeta").textContent = meta(m) + ", 2인분";
    $("#dishUse").textContent = cook ? "" : useText(m);
    $("#dishSkip").hidden = !bad.length;
    $("#dishSkip").textContent = bad.length ? bad.join(", ") + josa(bad[bad.length - 1], "는", "은") + " 빼고 만드세요. 안 먹는 재료로 골라 두셨어요." : "";
    $("#needTitle").textContent = cook ? "재료" : "살 것을 고르세요";
    $("#needHint").textContent = cook ? "" : "표시한 것만 장보기에 들어가요. 집에 있으면 눌러서 빼세요.";
    $("#needHint").hidden = cook;
    renderNeeds();
    $("#steps").innerHTML = m.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("");
    var all = m.mains.concat(m.opts), any = function (list) { return list.some(function (i) { return all.indexOf(i) >= 0; }); };
    var safe = [];
    if (any(["돼지고기", "소고기", "닭고기", "달걀", "만두"])) safe.push("고기와 달걀은 속까지 75도에서 1분 이상");
    if (any(["오징어", "새우", "고등어", "바지락"])) safe.push("해산물은 85도에서 1분 이상");
    $("#safe").textContent = (safe.length ? safe.join(", ") + " 익히세요(식품의약품안전처 기준). " : "") + (all.indexOf("바지락") >= 0 ? "바지락은 소금물에 1시간쯤 담가 모래를 빼고 쓰세요. 이 시간은 따로 걸려요. " : "") + "칼과 도마는 채소, 고기, 해산물용을 나눠 쓰세요.";
    $("#decide").hidden = cook;
    $("#askCook").hidden = !cook;
    renderNote();
    if (!$("#dish").open) $("#dish").showModal();
    $("#dish").scrollTop = $("#dishBody").scrollTop = 0;
  }
  function renderNeeds() {
    var m = open.m, skip = load("skip", []);
    var row = function (x, main) {
      if (open.cook) return '<p class="row' + (skip.indexOf(x.i) >= 0 ? " gone" : "") + '"><span>' + x.t + "</span><i>" + (main ? "" : "없어도 돼요") + "</i></p>";
      var on = open.buy.indexOf(x.t) >= 0, have = picks.indexOf(x.i) >= 0;
      return tick(x.t, on, on ? "살 것" : have ? "고른 재료" : main ? "집에 있어요" : "없어도 돼요", 'data-need="' + x.t + '"');
    };
    $("#needs").innerHTML = m.main.map(function (x) { return row(x, true); }).join("") + m.opt.map(function (x) { return row(x, false); }).join("");
    $("#seasons").innerHTML = m.season.map(function (s) {
      return open.cook ? "<p>" + s + "</p>" : '<button type="button" data-need="' + s + '" aria-pressed="' + (open.buy.indexOf(s) >= 0) + '">' + s + "</button>";
    }).join(open.cook ? ", " : "");
    if (open.cook) $("#seasons").innerHTML = "<p>" + m.season.join(", ") + "</p>";
  }
  function renderNote() {
    $("#dishNote").textContent = open.cook ? "피클이 순서를 하나씩 알려 줘요."
      : open.buy.length ? "살 것 " + open.buy.length + "개가 장보기에 들어가요." : "고른 것이 없어요. 없는 양념이 있으면 눌러서 넣으세요.";
  }
  function decide() {
    var m = open.m, custom = load("buy", []).filter(function (x) { return x["직접"]; });
    var ok = save("tonight", { "날": day().key, "요리": m.name, "시간": m.min + "분", "고른 재료": picks, "재료": m.main.concat(m.opt).map(function (x) { return x.t; }), "양념": m.season, "순서": m.steps });
    save("buy", open.buy.map(function (t) { return { "살 것": t, "샀음": false }; }).concat(custom));
    if (!ok) { $("#dishNote").textContent = "이 화면에서는 저장할 수 없어요. 피클 앱에서 열어 주세요."; return; }
    $("#dish").close();
    picks = [];
    show("home");
    renderHome("");
    $("#tonightTitle").setAttribute("tabindex", "-1");
    $("#tonightTitle").focus({ preventScroll: true });
  }

  /* 오늘 저녁과 장보기 */
  function tonight() { var t = load("tonight", null); return t && MATCH.by[t["요리"]] ? t : null; }
  function renderBuy() {
    var list = load("buy", []), left = list.filter(function (x) { return !x["샀음"]; }).length;
    $("#buyTitle").textContent = left ? "장보기 " + left + "개" : "장보기";
    $("#buyList").innerHTML = list.length ? list.map(function (x, i) {
      return "<li>" + tick(x["살 것"], !!x["샀음"], "", 'data-buy="' + i + '"') + (x["직접"] ? '<button type="button" class="text" data-gone="' + i + '">지우기<span class="sr"> ' + esc(x["살 것"]) + "</span></button>" : "") + "</li>";
    }).join("") : '<li><span class="empty">살 것이 없어요.</span></li>';
    $("#askBuy").hidden = !left;
  }
  function renderHome(say) {
    var t = tonight(), late = t && t["날"] !== day().key;
    $("#late").hidden = !late;
    if (late) $("#lateText").textContent = (t["날"] === day(1).key ? "어제" : "지난번에") + " 고른 ‘" + t["요리"] + "’, 해 드셨어요?";
    $("#tonight").hidden = !t || late;
    if (t && !late) {
      var m = MATCH.by[t["요리"]];
      $("#tonightName").textContent = m.name;
      $("#tonightMeta").textContent = meta(m);
      $("#tonightArt").innerHTML = MATCH.art(m, t["고른 재료"] || []);
      renderBuy();
    }
    /* 정한 저녁이 있으면 도마와 쟁반은 접어 둔다 */
    ["#lead", "#boards", "#askOther", "#tray"].forEach(function (s) { $(s).hidden = !!t && !late; });
    $("#done").hidden = !say;
    $("#done").textContent = say || "";
    renderWeek();
    renderPicks();
  }
  function log(t) {
    var key = "eaten:" + t["날"].slice(0, 7), list = load(key, []);
    list.push({ "일": +t["날"].slice(8), "요리": t["요리"] });
    var ok = save(key, list.slice(-90));
    save("tonight", null);
    save("buy", null);
    renderHome(ok ? "‘" + t["요리"] + "’ 적어 두었어요. 일주일 동안은 빼고 골라 드려요." : "이 화면에서는 저장할 수 없어요.");
    window.scrollTo(0, 0);
  }
  function renderWeek() {
    var html = "", n = 0;
    for (var i = 6; i >= 0; i--) {
      var t = day(i), list = eaten(i), name = list[list.length - 1];
      if (name) n++;
      html += "<li>" + (name ? '<div class="art">' + MATCH.art(MATCH.by[name], []) + "</div>" : '<div class="art bare"></div>') + (i ? t.w : "오늘") + '<span class="sr"> ' + (name || "기록 없음") + "</span></li>";
    }
    $("#week").hidden = !n;
    $("#weekDays").innerHTML = html;
    var month = load("eaten:" + day().key.slice(0, 7), []).length;
    $("#weekText").textContent = day().m + "월에 집에서 해 먹은 저녁 " + month + "번";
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

  /* 오늘 저녁 카드 */
  var TIMES = ["시간 안 적기", "6시", "7시", "8시"], when = 0, turn = 0;
  function openCard(at) {
    var t = tonight(), m = t && MATCH.by[t["요리"]], d = day(), mine = ++turn;
    if (!m) return;
    when = at;
    var name = m.mains[0], board = BOARDS.filter(function (b) { return b[2].indexOf(name) >= 0; })[0];
    $("#times").innerHTML = TIMES.map(function (x, i) { return '<button type="button" data-time="' + i + '" aria-pressed="' + (i === when) + '">' + x + "</button>"; }).join("");
    $("#cardImg").alt = "오늘 저녁 " + (when ? TIMES[when] + " " : "") + m.name;
    $("#cardSave").hidden = true;
    if (!$("#card").open) $("#card").showModal();
    CARD.ready().then(function () {
      var canvas = document.createElement("canvas");
      return CARD.draw(canvas, { name: m.name, color: board[1], when: when ? TIMES[when] : "", date: d.m + "월 " + d.d + "일 " + d.w + "요일", svg: $("#tonightArt svg") }).then(function () {
        if (mine !== turn || !$("#card").open) return;
        var png = canvas.toDataURL("image/png");
        $("#cardImg").src = png;
        $("#cardSave").href = png;
        $("#cardSave").hidden = false;
      });
    });
  }

  function renderSkips() {
    var skip = load("skip", []);
    $$("#skips .food").forEach(function (b) { b.setAttribute("aria-pressed", skip.indexOf(b.getAttribute("data-skip")) >= 0 ? "true" : "false"); });
    $("#openSkip").textContent = skip.length ? "안 먹는 재료 " + skip.length : "안 먹는 재료";
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("a, button");
    if (!b) return;
    var has = function (n) { return b.hasAttribute(n); }, get = function (n) { return b.getAttribute(n); }, at, list;
    if (has("data-food")) return toggle(get("data-food"));
    if (has("data-unpick")) { toggle(get("data-unpick")); $("#go").focus({ preventScroll: true }); return; }
    if (has("data-dish")) return openDish(get("data-dish"), false);
    if (has("data-close")) return $("#" + get("data-close")).close();
    if (has("data-need")) {
      at = open.buy.indexOf(get("data-need"));
      if (at >= 0) open.buy.splice(at, 1); else open.buy.push(get("data-need"));
      var need = get("data-need");
      renderNeeds();
      renderNote();
      $$("#dish [data-need]").forEach(function (x) { if (x.getAttribute("data-need") === need) x.focus({ preventScroll: true }); });
      return;
    }
    if (has("data-out")) {
      at = drops.indexOf(get("data-out"));
      if (at >= 0) drops.splice(at, 1); else drops.push(get("data-out"));
      save("drop", { "날": day().key, "빼기": drops });
      return pickDishes(true);
    }
    if (has("data-buy")) {
      at = +get("data-buy");
      list = load("buy", []);
      if (list[at]) { list[at]["샀음"] = !list[at]["샀음"]; save("buy", list); }
      renderBuy();
      $('[data-buy="' + at + '"]').focus({ preventScroll: true });
      return;
    }
    if (has("data-gone")) { list = load("buy", []); list.splice(+get("data-gone"), 1); save("buy", list); renderBuy(); $("#addItem").focus({ preventScroll: true }); return; }
    if (has("data-time")) { openCard(+get("data-time")); $('[data-time="' + when + '"]').focus({ preventScroll: true }); return; }
    if (has("data-skip")) {
      list = load("skip", []);
      at = list.indexOf(get("data-skip"));
      if (at >= 0) list.splice(at, 1); else list.push(get("data-skip"));
      if (!save("skip", list.length ? list : null)) return;
      picks = picks.filter(function (n) { return list.indexOf(n) < 0; });
      renderSkips();
      renderPicks();
      return;
    }
    switch (b.id) {
      case "go": show("results"); pickDishes(true); $("#resultsTitle").focus({ preventScroll: true }); break;
      case "more": pickDishes(false); window.scrollTo(0, 0); $("#resultsTitle").focus({ preventScroll: true }); break;
      case "backHome": show("home"); renderHome(""); break;
      case "decide": decide(); break;
      case "openCook": openDish(tonight()["요리"], true); break;
      case "openSkip": renderSkips(); $("#skip").showModal(); break;
      case "openCard": openCard(when); break;
      case "ate": log(tonight()); break;
      case "lateYes": log(tonight()); break;
      case "lateNo": save("tonight", null); save("buy", null); renderHome(""); break;
      case "dropTonight": sure("다른 걸로 바꿀까요?", "‘" + tonight()["요리"] + "’와 장보기 목록이 지워져요.", "바꾸기", function () { save("tonight", null); save("buy", null); renderHome(""); }); break;
      case "sureYes": var run = onYes; $("#sure").close(); if (run) run(); break;
      case "sureNo": $("#sure").close(); break;
    }
  });

  /* 전화번호, 메일, 긴 번호는 장보기에 적지 않는다 */
  function blocked(t) { return /\d{13,}/.test(t.replace(/[\s.-]/g, "")) || /0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}/.test(t) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(t); }
  $("#addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var el = $("#addItem"), t = el.value.trim(), list = load("buy", []), say = "";
    if (!t) return;
    if (blocked(t)) say = "번호나 메일 주소는 적지 마세요. 살 것만 적어 주세요.";
    else { list.push({ "살 것": t, "샀음": false, "직접": true }); if (save("buy", list.slice(-60))) { el.value = ""; renderBuy(); } else say = "이 화면에서는 저장할 수 없어요."; }
    $("#addWarn").textContent = say;
    $("#addWarn").hidden = !say;
  });

  /* 창 바깥을 누르면 맨 위 창 하나만 닫는다. Escape는 브라우저가 같은 순서로 닫는다 */
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      var r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  });
  $("#sure").addEventListener("close", function () { onYes = null; });
  $("#skip").addEventListener("close", function () { if (view === "results") { if (picks.length) pickDishes(true); else { show("home"); renderHome(""); } } });
  $("#card").addEventListener("close", function () {
    turn++;
    $("#cardSave").removeAttribute("href");
    $("#cardImg").removeAttribute("src");
  });

  /* 피클 채팅에서 돌아왔을 때 다시 그린다. 고르던 것은 그대로 둔다 */
  function back() { if (!document.hidden && view === "home" && !$("dialog[open]") && document.activeElement !== $("#addItem")) renderHome($("#done").hidden ? "" : $("#done").textContent); }
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("focus", back);

  /* 시작: 오늘 고르던 재료가 있으면 이어서 */
  var last = load("now", null), out = load("drop", null), skipped = load("skip", []);
  if (out && out["날"] === day().key) drops = out["빼기"].filter(function (d) { return MATCH.drops.indexOf(d) >= 0; });
  if (last && last["날"] === day().key && !tonight()) picks = last["있는 재료"].filter(function (n) { return FOOD[n] && skipped.indexOf(n) < 0; }).slice(0, MAX);
  drawBoards();
  renderSkips();
  renderHome("");
})();
