/* 딱사흘: 화면 동작과 저장
   규칙 1. prompt: 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다.
   규칙 2. 앱을 열기만 해서는 저장하지 않는다. 무언가를 눌렀을 때만 적는다.
   규칙 3. 누를 때마다 날짜와 저장값을 다시 읽는다. 자정이 지났으면 도장을 찍기 전에 화면부터 새로 그린다. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var NTH = ["", "첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  var HAN = ["빈칸 셋", "한 칸", "두 칸", "세 칸"];
  var NO_SAVE = "이 화면에서는 저장할 수 없어요. 피클 앱에서 열어 주세요.";

  /* 저장. 저장이 막힌 화면에서는 닫을 때까지만 기억한다 */
  var memory = {};
  function raw(key) {
    if (key in memory) return memory[key];
    try { return localStorage.getItem("ttak:" + key); } catch (e) { return null; }
  }
  function load(key) { try { return JSON.parse(raw(key)); } catch (e) { return null; } }
  function save(key, value) {
    var text = value === null ? null : JSON.stringify(value);
    try {
      if (text === null) localStorage.removeItem("ttak:" + key);
      else localStorage.setItem("ttak:" + key, text);
      delete memory[key];
      return true;
    } catch (e) { memory[key] = text; return false; }
  }
  function doneKeys() {
    var found = {}, i, k;
    try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf("ttak:done:") === 0) found[k.slice(5)] = 1; } } catch (e) { found = {}; }
    for (k in memory) if (k.indexOf("done:") === 0) found[k] = 1;
    return Object.keys(found).sort().reverse();
  }
  function current() { var b = load("now"); return DAYS.valid(b) ? b : null; }
  function past() { return doneKeys().map(function (k) { return { key: k, b: load(k) }; }).filter(function (x) { return DAYS.valid(x.b); }); }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dayText(key) { return DAYS.month(key) + "월 " + DAYS.date(key) + "일"; }
  function nth(n) { return (NTH[n] || n) + (n > 10 ? "번째" : " 번째"); }
  function pledge(id) { return PLEDGES.filter(function (p) { return p.id === id; })[0]; }
  function smaller(id, step) { var p = pledge(id); return p ? p.steps.slice(step + 1) : []; }

  /* 저장하지 않는 화면 상태 */
  var early = false, swapping = false, fresh = -1, redo = -1, shown = "", sign = "", rows = 6;
  var last = null; /* 방금 바꾸기 전과 후의 저장값. 잘못 눌렀을 때 되돌린다 */

  function mark() { return DAYS.today() + "|" + raw("now") + "|" + doneKeys().join(); }
  function hide(id, off) { $(id).hidden = !!off; }

  /* 도장판 */
  var STATE = { done: "찍음", late: "늦게 찍음", blank: "빈칸", today: "아직 안 찍음", wait: "아직 오지 않음" };
  function drawBoard(b, s, day, live, fix) {
    $("#board").innerHTML = DAYS.names.map(function (name, i) {
      var c = b && b["칸"][i], st = b ? s.cells[i] : "wait", on = st === "done" || st === "late";
      var when = !b ? ["오늘", "내일", "모레"][i] : c["날"] === day ? "오늘" : dayText(c["날"]);
      var face = STAMP.word("딱사흘".charAt(i)) + (on ? STAMP.svg({ word: i ? "했다" : "시작", date: DAYS.short(c["날"]), note: st === "late" ? "늦게" : "" }, i === fresh ? "fresh" : "") : "");
      return '<li class="cell ' + st + '">' +
        (st === "today" && live ? '<button type="button" class="spot" data-stamp><i class="sr">오늘 칸에 도장 찍기</i>' + face + "</button>" :
          st === "blank" && fix ? '<button type="button" class="spot" data-blank="' + i + '"><i class="sr">' + when + " 빈칸 고치기</i>" + face + "</button>" : '<div class="spot">' + face + "</div>") +
        '<p class="when"><b>' + name + "</b><span>" + when + "</span>" + (b ? '<i class="sr">, ' + STATE[st] + "</i>" : "") + "</p></li>";
    }).join("");
    $("#seal").innerHTML = s && s.full ? STAMP.svg({ word: "완주", date: DAYS.short(b["끝나는 날"]), big: true }, fresh >= 0 ? "fresh later" : "") : "";
    $("#board").classList.remove("thud");
    if (fresh >= 0) { void $("#board").offsetWidth; $("#board").classList.add("thud"); }
    fresh = -1;
  }

  function render(say, saved) {
    var day = DAYS.today(), b = current(), s = b && DAYS.look(b, day), old = past();
    if (!b) early = swapping = false;
    var idle = "", ending = !!b && (early || s.phase === "end"), picking = !b || swapping, going = !!b && !ending;
    if (!ending) swapping = false;
    shown = day;
    drawBoard(b, s, day, going, !swapping);

    hide("#lead", b);
    hide("#run", !going);
    if (going) {
      var open = s.open, wait = b["칸"][s.cells.indexOf("wait")];
      $("#runTitle").textContent = b["결심"];
      $("#runMeta").textContent = DAYS.range(b) + (b["몇 번째 사흘"] > 1 ? ", " + nth(b["몇 번째 사흘"]) + " 사흘" : "");
      hide("#stamp", open < 0);
      $("#stamp").textContent = open === 0 ? "첫 도장 찍기" : "오늘 도장 찍기";
      idle = open >= 0 || !wait ? "" : (s.todayDone ? "오늘 도장은 찍었어요. 다음 칸은 " : s.stamps ? "다음 칸은 " : "첫 칸은 ") + (wait["날"] === DAYS.add(day, 1) ? "내일" : dayText(wait["날"]) + "에") + " 열려요.";
    }

    hide("#end", !ending || swapping);
    if (ending) {
      $("#endTitle").textContent = s.full ? "완주했어요" : s.phase !== "end" ? "지금 다시 정하기" : s.stamps ? HAN[s.stamps] + " 찍었어요" : "사흘이 지나갔어요";
      $("#endWhat").textContent = b["결심"];
      $("#endMeta").textContent = DAYS.range(b);
      hide("#openCard", !s.full);
    }

    /* 이유를 아직 안 적은 빈칸. 다 적었으면 고치려고 누른 빈칸 */
    var ask = !b || swapping ? [] : s.ask.length ? s.ask : s.cells[redo] === "blank" ? [redo] : [];
    hide("#slip", !ask.length);
    if (ask.length) {
      $("#slipTitle").textContent = ask.map(function (i) { return dayText(b["칸"][i]["날"]); }).join(", ") + " 칸이 비었어요";
      $("#lates").innerHTML = ask.map(function (i) { return '<button type="button" class="btn line" data-late="' + i + '">' + DAYS.date(b["칸"][i]["날"]) + "일에 했어요. 도장만 늦었어요</button>"; }).join("");
    }

    hide("#next", !ending || swapping);
    if (ending) {
      var tip = DAYS.advise(b, day), less = smaller(b["id"], b["단계"])[0];
      $("#nextSay").textContent = tip.say;
      $("#keepText").textContent = b["결심"] + " 그대로";
      $("#lessText").textContent = less || "더 작게 직접 고쳐 쓰기";
      $("#keep").classList.toggle("good", tip.pick === "keep");
      $("#less").classList.toggle("good", tip.pick === "less");
      $("#nextWhen").textContent = DAYS.next(b, day) === day ? "고르면 바로 첫 도장이 찍혀요." : "오늘은 이미 찍었으니 새 사흘은 내일 시작해요.";
    }
    hide("#askEasier", !b || swapping || !s.blanks);
    hide("#askNext", !ending || swapping || !s.full);
    hide("#early", !going || !s.blanks);
    hide("#night", !going);
    if (going) $$("#hours button").forEach(function (h) { h.setAttribute("aria-pressed", h.textContent === b["물어볼 시각"] ? "true" : "false"); });

    hide("#pick", !picking);
    $("#pickTitle").className = swapping ? "" : "sr";
    $("#pickTitle").textContent = swapping ? "무엇으로 바꿀까요?" : "결심 고르기";
    hide("#revert", !last || swapping || raw("now") !== last.after);
    hide("#undo", !b || swapping || !s.todayDone || day <= b["시작한 날"]);
    hide("#again", !going || day > b["시작한 날"]);
    hide("#quit", !going || day <= b["시작한 날"]);
    hide("#back", !swapping && !early);
    drawPast(old);
    hide("#past", !old.length || swapping);

    /* 방금 한 일이 있으면 그 말을, 없으면 다음 칸이 언제 열리는지 보여 준다 */
    $("#say").textContent = saved === false ? (say ? say + " " : "") + NO_SAVE : say || idle;
    sign = mark();
    arm();
  }

  /* 지난 사흘 */
  function drawPast(old) {
    var won = 0, stamps = 0;
    old.forEach(function (x) { var s = DAYS.look(x.b, "9999-01-01"); x.s = s; stamps += s.stamps; if (s.full) won++; });
    $("#pastSum").textContent = "사흘 " + old.length + "번, 완주 " + won + "번, 도장 " + stamps + "개";
    $("#pastList").innerHTML = old.slice(0, rows).map(function (x) {
      var whys = x.b["칸"].map(function (c) { return c["이유"]; }).filter(function (w, i, all) { return typeof w === "string" && w && all.indexOf(w) === i; });
      return '<li><span class="trio" aria-hidden="true">' + "딱사흘".split("").map(function (c, i) { return '<span class="' + x.s.cells[i] + '">' + STAMP.word(c) + "</span>"; }).join("") +
        "</span><div><b>" + esc(x.b["결심"]) + "</b><span>" + DAYS.range(x.b) + "</span> <span" + (x.s.full ? ' class="won">완주' : ">" + HAN[x.s.stamps] + esc(whys.length ? ", " + whys.join(", ") : "")) + "</span></div>" +
        (x.s.full ? '<button type="button" class="btn line" data-card="' + x.key + '">카드<i class="sr"> 만들기, ' + esc(x.b["결심"]) + "</i></button>" : "") + "</li>";
    }).join("");
    hide("#pastMore", old.length <= rows);
    hide("#askLook", old.length < 2);
  }

  /* 화면 위로 올리고 제목에 초점을 둔다 */
  function top(id) {
    window.scrollTo(0, 0);
    var t = $(id || ($("#end").hidden ? "#runTitle" : "#endTitle"));
    if (t && !t.closest("[hidden]")) t.focus({ preventScroll: true });
  }

  /* 화면을 그린 뒤 자정이 지났으면 새로 그리고 누른 것은 하지 않는다. 어제 칸을 누르려던 것일 수 있다 */
  function stale() {
    if (DAYS.today() === shown) return false;
    var b = current(), blank = b && DAYS.look(b, DAYS.today()).ask.length;
    render(blank ? "자정이 지났어요. 어제 한 일은 아래에서 늦게 찍을 수 있어요." : "자정이 지나서 날짜를 새로 맞췄어요. 다시 눌러 주세요.");
    return true;
  }

  /* 새 사흘 시작. 하던 것이 있으면 기록으로 옮긴 다음 시작한다 */
  function begin(p, how) {
    var day = DAYS.today(), old = current(), from = day, count = 1, hour = HOURS[1], ok = true;
    if (old) {
      from = DAYS.next(old, day);
      hour = old["물어볼 시각"] || hour;
      if (how !== "바꾸기") count = (+old["몇 번째 사흘"] || 1) + 1;
      ok = finish(old, how, day);
    }
    var b = DAYS.make({ text: p.text, id: p.id, step: p.step, start: from, count: count, hour: hour, smaller: smaller(p.id, p.step) });
    if (from === day) { DAYS.stamp(b, day); fresh = 0; }
    ok = save("now", b) && ok;
    early = swapping = false;
    render(from === day ? "첫 도장을 찍었어요. 이제 오늘 안에 한 번 해 보세요." : "새 사흘은 내일부터예요. 내일 첫 도장을 찍어 주세요.", ok);
    top();
  }
  function finish(b, how, day) {
    var d = JSON.parse(JSON.stringify(DAYS.settle(b, day))), s = DAYS.look(b, day), key = "done:" + b["시작한 날"], n = 2;
    delete d["더 작은 결심"];
    delete d["물어볼 시각"];
    d["도장 수"] = s.stamps;
    d["완주"] = s.full;
    d["다음에 고른 것"] = how;
    while (raw(key)) key = "done:" + b["시작한 날"] + "-" + n++;
    return save(key, d);
  }

  function press() {
    if (stale()) return;
    var b = current(), day = DAYS.today(), i = b ? DAYS.stamp(b, day) : -1;
    if (i < 0) return render();
    var ok = save("now", b), full = DAYS.look(b, day).full;
    fresh = i;
    render(i === 0 ? "첫 도장을 찍었어요." : i === 1 ? "이틀째 도장을 찍었어요. 한 칸 남았어요." : full ? "세 칸을 다 찍었어요." : "사흘째 도장을 찍었어요.", ok);
    top();
  }
  function change(run, say) {
    if (stale()) return;
    var b = current(), day = DAYS.today(), before = raw("now");
    if (!b) return render();
    var hit = run(b, day), ok = save("now", b), s = DAYS.look(b, day);
    if (hit) last = { before: before, after: raw("now") };
    render(hit ? say(s) : "", ok);
    top();
  }

  /* 고르는 화면을 띄워 둔 사이 다른 기기에서 시작한 사흘이 있으면 덮어쓰지 않는다 */
  function taken() {
    if (swapping || !current()) return false;
    render("이미 하고 있는 사흘이 있어요.");
    return true;
  }

  /* 직접 쓰기. 전화번호, 메일, 긴 번호는 받지 않는다 */
  var mode = "", first = "";
  function openWrite(how) {
    var b = current();
    mode = how;
    $("#writeTitle").textContent = how === "줄이기" ? "더 작게 고쳐 쓰기" : "직접 쓰기";
    $("#writeGo").textContent = how === "줄이기" ? "이걸로 줄이기" : how === "바꾸기" ? "이 결심으로 바꾸기" : "이 결심으로 첫 도장 찍기";
    $("#writeText").value = first = how === "줄이기" && b ? b["결심"].slice(0, 24) : "";
    $("#writeWarn").textContent = "";
    $("#write").showModal();
    $("#writeText").focus();
  }
  function banned(t) { return /\d{13,}/.test(t.replace(/[\s.-]/g, "")) || /0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}/.test(t) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(t); }
  $("#writeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("#writeText").value.replace(/\s+/g, " ").trim().slice(0, 24), b = current(), warn = "";
    if (!t) warn = "사흘 동안 할 일을 적어 주세요.";
    else if (banned(t)) warn = "번호나 메일 주소는 적지 마세요. 할 일만 적어 주세요.";
    else if (mode === "줄이기" && b && t === b["결심"]) warn = "지금 결심과 같아요. 조금 더 작게 고쳐 주세요.";
    $("#writeWarn").textContent = warn;
    if (warn) return $("#writeText").focus();
    $("#write").close();
    if (mode === "줄이기" || !taken()) begin({ id: "mine", step: 0, text: t }, b ? mode || "바꾸기" : "");
  });

  /* 완주 카드 */
  var turn = 0;
  function openCard(key) {
    var b = key ? load(key) : current(), mine = ++turn;
    if (!DAYS.valid(b)) return;
    var before = past().filter(function (x) { return x.b["완주"] && x.b["시작한 날"] < b["시작한 날"]; }).length;
    $("#cardImg").alt = "완주 카드. " + b["결심"] + ", " + DAYS.range(b);
    hide("#cardSave", true);
    $("#card").showModal();
    CARD.ready().then(function () {
      if (mine !== turn) return;
      var canvas = document.createElement("canvas"), url;
      CARD.draw(canvas, {
        text: b["결심"], range: DAYS.range(b), count: nth(before + 1), end: DAYS.short(b["끝나는 날"]),
        cells: b["칸"].map(function (c) { return { date: DAYS.short(c["날"]), late: c["도장"] === "늦게 찍음" }; })
      });
      url = canvas.toDataURL("image/png");
      $("#cardImg").src = url;
      $("#cardSave").href = url;
      hide("#cardSave", false);
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("a, button"), b, p;
    if (!t) return;
    if (t.id !== "revert") last = null;
    if (!t.hasAttribute("data-why") && !t.hasAttribute("data-late")) redo = -1;
    /* 피클에게 가기 직전에 지나간 날을 빈칸으로 적어 둔다. 링크는 그대로 열린다 */
    if (t.classList.contains("ask") && t.tagName === "A") { b = current(); if (b) save("now", DAYS.settle(b, DAYS.today())); sign = mark(); return; }
    if (t.hasAttribute("data-stamp")) return press();
    if (t.hasAttribute("data-pick")) { if (taken()) return; p = pledge(t.getAttribute("data-pick")); return begin({ id: p.id, step: 0, text: p.steps[0] }, current() ? "바꾸기" : ""); }
    if (t.hasAttribute("data-blank")) { if (stale()) return; redo = +t.getAttribute("data-blank"); render(); $("#slipTitle").focus(); return; }
    if (t.hasAttribute("data-late")) {
      p = +t.getAttribute("data-late");
      return change(function (b, day) { var ok = DAYS.late(b, p, day); if (ok) fresh = p; redo = -1; return ok; }, function (s) { return s.full ? "늦게 찍었어요. 세 칸이 다 찼어요." : "늦게 찍었어요."; });
    }
    if (t.hasAttribute("data-why")) {
      return change(function (b, day) {
        if (redo >= 0) delete b["칸"][redo]["이유"];
        redo = -1;
        return DAYS.why(b, t.textContent, day);
      }, function (s) { return s.open >= 0 ? "적어 두었어요. 오늘 칸은 그대로 찍을 수 있어요." : "적어 두었어요. 빈칸을 누르면 고칠 수 있어요."; });
    }
    if (t.hasAttribute("data-hour")) {
      b = current();
      if (!b) return render();
      b["물어볼 시각"] = t.textContent;
      return render("", save("now", b)), $('[data-hour="' + t.getAttribute("data-hour") + '"]').focus({ preventScroll: true });
    }
    if (t.hasAttribute("data-card")) return openCard(t.getAttribute("data-card"));
    if (t.hasAttribute("data-close")) return $("#" + t.getAttribute("data-close")).close();
    b = current();
    switch (t.id) {
      case "stamp": press(); break;
      case "keep": if (!stale() && b) begin({ id: b["id"], step: b["단계"], text: b["결심"] }, "이어가기"); break;
      case "less":
        if (stale() || !b) break;
        p = smaller(b["id"], b["단계"])[0];
        if (p) begin({ id: b["id"], step: b["단계"] + 1, text: p }, "줄이기"); else openWrite("줄이기");
        break;
      case "swap": if (!stale()) { swapping = true; render(); top("#pickTitle"); } break;
      case "early": if (!stale()) { early = true; render(); top(); } break;
      case "back": if (swapping) swapping = false; else early = false; render(); top(); break;
      case "revert": if (last && raw("now") === last.after) { p = JSON.parse(last.before); last = null; render("되돌렸어요.", save("now", p)); top(); } break;
      case "undo": change(DAYS.unstamp, function () { return "오늘 도장을 지웠어요."; }); break;
      case "again": if (!stale()) { render("", save("now", null)); window.scrollTo(0, 0); } break;
      case "quit": if (!b) { render(); break; } $("#sureText").textContent = "‘" + b["결심"] + "’ 도장판이 지워지고 지난 사흘에도 남지 않아요."; $("#sure").showModal(); break;
      case "sureYes": $("#sure").close(); render("", save("now", null)); window.scrollTo(0, 0); break;
      case "sureNo": $("#sure").close(); break;
      case "openWrite": openWrite(b ? "바꾸기" : ""); break;
      case "openCard": openCard(); break;
      case "pastMore": rows += 12; render(); break;
    }
  });

  /* 창 바깥을 누르면 닫는다. 쓰던 글이 있으면 닫지 않고 자판만 내린다. Escape는 브라우저가 닫아 준다 */
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      var r = d.getBoundingClientRect();
      if (e.target !== d || (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) return;
      if (d.id === "write" && $("#writeText").value !== first) $("#writeText").blur(); else d.close();
    });
  });
  /* Safari 계열은 손으로 창을 열고 닫아도 버튼에 초점 테두리를 그린다. 키보드를 쓸 때만 보이게 한다 */
  var root = document.documentElement;
  document.addEventListener("pointerdown", function () { root.classList.add("tap"); }, true);
  document.addEventListener("keydown", function () { root.classList.remove("tap"); }, true);
  $("#card").addEventListener("close", function () { turn++; $("#cardImg").removeAttribute("src"); $("#cardSave").removeAttribute("href"); });

  /* 피클 채팅에서 돌아왔을 때, 자정이 지났을 때 다시 그린다. 바뀐 것이 없으면 화면을 건드리지 않는다 */
  function back() { if (!document.hidden && mark() !== sign) render(); }
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("focus", back);
  window.addEventListener("storage", back);
  var timer = 0;
  function arm() { clearTimeout(timer); timer = setTimeout(back, DAYS.untilMidnight() + 500); }

  /* 재생지 섬유. 바깥 그림 없이 Canvas로 한 번 그려 바탕에 깐다 */
  function fiber() {
    var dark = matchMedia("(prefers-color-scheme: dark)").matches, c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = c.height = 640;
    g.scale(2, 2);
    STAMP.flecks(g, 320, 320, 150, dark ? ["#8E8D81", "#5B5C53", "#7F8FD0", "#B9776B", "#1D1E1B"] : ["#7C7B70", "#9A998E", "#3F4C8A", "#A8483B", "#F4F3EC"], 11);
    try { document.documentElement.style.setProperty("--fleck", "url(" + c.toDataURL() + ")"); } catch (e) { /* 무늬 없이도 쓸 수 있다 */ }
  }
  var scheme = matchMedia("(prefers-color-scheme: dark)");
  if (scheme.addEventListener) scheme.addEventListener("change", fiber);

  $("#list").innerHTML = PLEDGES.map(function (p) { return '<button type="button" data-pick="' + p.id + '">' + p.steps[0] + "</button>"; }).join("");
  $("#whys").innerHTML = REASONS.map(function (r) { return '<button type="button" data-why>' + r + "</button>"; }).join("");
  $("#hours").innerHTML = HOURS.map(function (h, i) { return '<button type="button" data-hour="' + i + '" aria-pressed="false">' + h + "</button>"; }).join("");
  fiber();
  render();
})();
