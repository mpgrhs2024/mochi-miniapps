/* 줄일거리: 화면 동작
   규칙 1. 피클 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다.
   규칙 2. 피클에게 넘길 내용은 localStorage에 한글 이름으로 적고, 링크 문장이 그 값을 읽게 한다.
   규칙 3. 앱을 열기만 해서는 저장하지 않는다. 누르거나 고칠 때만 적는다. */
(function () {
  "use strict";
  var MAX = 9999999, ME = "직접 적음";
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var list = [], done = [], bin = {}, edit = null, asking = "", lowering = "", fresh = -1, folded = false, canSave = true, file = null, kind = "sum";
  var alarmOn = false, stale = false, atRight = false, downOn = null;

  /* 저장 */
  function load(key) {
    try { var v = JSON.parse(localStorage.getItem("juril:" + key)); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function save(key, value) {
    try { localStorage.setItem("juril:" + key, JSON.stringify(value)); canSave = true; } catch (e) { canSave = false; }
    return canSave;
  }
  /* 알림을 한 번이라도 적었으면 목록이 바뀔 때 함께 고친다. 끊은 것을 다시 알리지 않게 하려는 것이다. */
  function saveList() { save("list", list); if (alarmOn) saveAlarm(); }
  function whole(n, a, b) { return typeof n === "number" && n % 1 === 0 && n >= a && n <= b; }
  function read() {
    list = load("list").filter(function (it) { return it && it.id && it["이름"] && whole(it["금액"], 1, MAX) && (it["주기"] === "월" || it["주기"] === "년"); });
    /* '이번 주'는 고른 날에만 맞는 말이다. 31일이 지나면 다시 묻는다. 여기서는 저장하지 않는다. */
    stale = false;
    list.forEach(function (it) {
      if (!whole(it["결제일"], 1, 31)) delete it["결제일"];
      if (!whole(it["결제월"], 1, 12)) delete it["결제월"];
      if (!it["쓴 때"] || (/^\d{4}-\d\d-\d\d$/.test(it["고른 날"]) && CALC.gap(it["고른 날"], today()) <= 31)) return;
      delete it["쓴 때"];
      delete it["고른 날"];
      stale = true;
    });
    try { alarmOn = localStorage.getItem("juril:alarm") !== null; } catch (e) { alarmOn = false; }
    done = load("done").filter(function (r) { return r && r["이름"] && whole(r["전 금액"], 1, MAX) && whole(r["새 금액"], 0, MAX) && /^\d{4}-\d\d-\d\d$/.test(r["끝낸 날"]); });
  }

  /* 날짜와 말 */
  function today() { var d = new Date(); return CALC.key(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원"; }
  function per(it) { return (it["주기"] === "년" ? "1년 " : "한 달 ") + won(it["금액"]); }
  function md(k) { var p = CALC.part(k); return p.m + "월 " + p.d + "일"; }
  function ymd(k) { return CALC.part(k).y + "년 " + md(k); }
  function md2(k) { return k.slice(0, 4) === today().slice(0, 4) ? md(k) : ymd(k); }
  function left(k) { var n = CALC.gap(today(), k); return n === 0 ? "오늘" : n === 1 ? "내일" : n + "일 남음"; }
  function safe(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function end(word) { var c = word.charCodeAt(word.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 > 0; }
  function eul(word) { return word + (end(word) ? "을" : "를"); }

  /* 항목 찾기 */
  function item(id) { return ITEMS.filter(function (c) { return c.id === id; })[0] || null; }
  function mine(id) { return list.filter(function (it) { return it.id === id; })[0] || null; }
  /* 요금제는 이름으로만 찾는다. 금액을 고쳐도 그 요금제에 든 것과 겹치는지는 그대로 본다. */
  function planOf(it) {
    var c = item(it.id);
    return ((c && c.p) || []).filter(function (p) { return p[0] === it["요금제"] && p[2] === it["주기"]; })[0] || null;
  }
  function info(it) {
    var c = item(it.id) || {}, p = planOf(it), m = (p && p[3]) || {};
    return { kind: c.kind || "", t: m.t || c.t || "", base: !!m.base, has: m.has || [], old: !!m.old };
  }
  function planText(it) { return it["요금제"] && it["요금제"] !== ME ? it["요금제"] : ""; }
  /* 칸에 적는 요금: "스탠다드 13,500원", "Personal 1년 125,000원", "한 달 55,000원" */
  function price(it) { var p = planText(it); return !p ? per(it) : p + (it["주기"] === "년" && !/1년/.test(p) ? " 1년 " : " ") + won(it["금액"]); }
  function make(c, p) { return { id: c.id, "이름": c.n, "요금제": p[0], "금액": p[1], "주기": p[2] }; }

  /* 넣고 빼기 */
  function put(it) {
    var at = list.map(function (x) { return x.id; }).indexOf(it.id);
    if (at < 0) {
      list.push(it);
      /* 끊었던 것을 다시 쓰면 되찾은 돈은 그날까지만 센다 */
      done.forEach(function (r) { if (r.id === it.id && r["결과"] === "해지" && !r["다시 쓴 날"]) r["다시 쓴 날"] = today(); });
      save("done", done);
    } else list[at] = it;
    saveList();
  }
  /* 껐다가 다시 켜면 조금 전 값을, 끊었던 것은 끊기 전 요금을 되살린다 */
  function again(c) {
    var r = done.filter(function (x) { return x.id === c.id && x["결과"] === "해지"; }).pop();
    return bin[c.id] || (r ? before(r) : c.p ? make(c, c.p[c.d]) : null);
  }
  function before(r) {
    var it = { id: r.id, "이름": r["이름"], "요금제": r["요금제"], "금액": r["전 금액"], "주기": r["주기"] };
    if (r["결제월"]) it["결제월"] = r["결제월"];
    if (r["결제일"]) it["결제일"] = r["결제일"];
    return it;
  }
  function drop(id) {
    if (item(id)) bin[id] = mine(id);
    list = list.filter(function (x) { return x.id !== id; });
    /* 오늘 다시 켰다가 도로 끈 것이면 마지막 기록만 되살린다. 모두 되살리면 두 번 세게 된다. */
    var r = done.filter(function (x) { return x.id === id && x["결과"] === "해지"; }).pop();
    if (r && r["다시 쓴 날"] === today()) delete r["다시 쓴 날"];
    save("done", done);
    saveList();
  }

  /* 합계 */
  function meter(n) {
    var s = won(n).slice(0, -1), box = $("#meter"), old = {}, html = "", place = s.replace(/\D/g, "").length, i;
    $$("#meter .s").forEach(function (e) { old[e.getAttribute("data-p")] = e.style.getPropertyValue("--n"); });
    for (i = 0; i < s.length; i++) {
      if (s[i] === ",") { html += "<span>,</span>"; continue; }
      place--;
      html += '<span class="d"><span class="s" data-p="' + place + '" data-to="' + s[i] + '" style="--n:' + (old[place] || 0) + '"><i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i></span></span>';
    }
    box.innerHTML = html + '<span class="u">원</span>';
    /* 숫자가 길어지면 글자를 줄여 한 줄에 담는다. 숫자 하나는 0.61, 쉼표는 0.28, 원은 0.56만큼 자리를 쓴다. */
    box.style.setProperty("--em", (s.replace(/,/g, "").length * .61 + (s.split(",").length - 1) * .28 + .56).toFixed(2));
    box.offsetWidth;
    $$("#meter .s").forEach(function (e) { e.style.setProperty("--n", e.getAttribute("data-to")); });
  }
  function renderSum() {
    var t = CALC.total(list);
    if ($("#meter").getAttribute("data-v") !== String(t.year)) { $("#meter").setAttribute("data-v", t.year); meter(t.year); }
    $("#sumText").textContent = "1년에 " + won(t.year) + ", 한 달에 " + won(t.month);
    $("#sumMonth").textContent = won(t.month);
    $("#sumDay").textContent = won(t.day);
    $("#sumCount").textContent = list.length + "개";
    $("#slimSum").textContent = won(t.year);
    $("#month").textContent = CALC.part(today()).y + "년 " + CALC.part(today()).m + "월분";
    $("#sumGo").hidden = !list.length && !done.length;
    $("#goOrder").hidden = !list.length;
    $("#sumHint").hidden = !$("#sumGo").hidden;
    $("#noSave").hidden = canSave;
    $("#slimGo").hidden = !list.length || atRight;
  }

  /* 항목 표 */
  function build() {
    $("#grid").innerHTML = GROUPS.map(function (g) {
      return '<div class="grp" role="group" aria-labelledby="g-' + g[0] + '"><h3 id="g-' + g[0] + '">' + g[1] + '</h3><ul class="cells">' +
        ITEMS.filter(function (c) { return c.g === g[0]; }).map(function (c) {
          return '<li class="cell" data-cell="' + c.id + '"><button type="button" class="pick" data-pick="' + c.id + '" aria-pressed="false"><b>' + safe(c.n) + '</b><span></span></button>' +
            '<button type="button" class="fix" data-fix="' + c.id + '" aria-label="' + safe(c.n) + ' 고치기" hidden>고치기</button></li>';
        }).join("") + "</ul></div>";
    }).join("") + '<div class="grp" id="ownGrp" role="group" aria-labelledby="g-own" hidden><h3 id="g-own">직접 넣음</h3><ul class="cells" id="ownCells"></ul></div>';
    $("#priceHint").textContent = "요금은 " + ymd(SEEN) + "에 공식 페이지에서 본 값이에요. ‘금액 적기’는 확인하지 못했거나 사람마다 달라서 비워 뒀어요.";
  }
  function renderGrid() {
    ITEMS.forEach(function (c) {
      var it = mine(c.id), cell = $('[data-cell="' + c.id + '"]'), say = cell.querySelector("span"), p = c.p && c.p[c.d];
      var cutDay = done.some(function (r) { return r.id === c.id && r["결과"] === "해지" && !r["다시 쓴 날"]; });
      cell.classList.toggle("on", !!it);
      cell.querySelector(".pick").setAttribute("aria-pressed", it ? "true" : "false");
      cell.querySelector(".fix").hidden = !it;
      say.className = !it && cutDay ? "cutmark" : "";
      say.textContent = it ? price(it) : cutDay ? "끊었어요" : p ? price(make(c, p)) : "금액 적기";
    });
    var own = list.filter(function (it) { return !item(it.id); });
    $("#ownGrp").hidden = !own.length;
    $("#ownCells").innerHTML = own.map(function (it) {
      return '<li class="cell on"><button type="button" class="pick" data-fix="' + safe(it.id) + '"><b>' + safe(it["이름"]) + "</b><span>" + per(it) + "</span></button></li>";
    }).join("");
    $("#fold").hidden = !folded && !list.length;
    $("#fold").textContent = folded ? "펼쳐서 고르기" : "접기";
    $("#fold").setAttribute("aria-expanded", folded ? "false" : "true");
    $("#pickBody").hidden = folded;
    $("#pickTitle").textContent = folded ? "쓰는 것 " + list.length + "개" : "쓰는 것만 누르세요";
  }

  /* 먼저 끊을 순서 */
  function why(r) {
    if (r.tier === 0) return "‘" + list[r.by]["이름"] + " " + list[r.by]["요금제"] + "’에 들어 있어요. 따로 내지 않아도 돼요.";
    if (r.tier === 1) return "한 달 넘게 안 썼어요.";
    if (r.tier === 2) return r.by >= 0 ? list[r.by]["이름"] + " " + list[r.by]["요금제"] + "에도 음악이 들어 있어요." : (info(r.it).t === "음악" ? "듣는 앱" : "저장 공간") + "이 " + r.n + "개예요. 하나만 남겨도 돼요.";
    if (r.tier === 3) return "이번 달에는 썼어요.";
    return "쓴 때를 아직 안 골랐어요.";
  }
  function care(it) {
    var m = info(it), out = [];
    if (m.old) out.push("해지했다가 다시 가입하면 오른 요금을 내요.");
    if (m.kind === "deal") out.push("약정이 있으면 위약금이 나올 수 있어요.");
    if (m.t === "저장 공간") out.push("해지하면 저장할 수 있는 양이 줄어요. 파일부터 옮기세요.");
    if (it["주기"] === "년") out.push("1년 치를 미리 낸 것이라 남은 기간과 환불부터 확인하세요.");
    return out;
  }
  function row(r, n, type) {
    var it = r.it, id = safe(it.id), extra = type === "cut" ? care(it) : [], pay = CALC.next(it, today());
    var plan = planText(it) ? ' <span class="plan">' + safe(planText(it)) + "</span>" : "", sent = type !== "keep" && it["부탁한 날"], low = type === "low";
    var lines = extra.map(function (t) { return '<p class="care">' + t + "</p>"; }).join("") + (sent ? '<p class="care">' + md2(sent) + "에 피클에게 부탁했어요.</p>" : "");
    if (type === "cut") lines = '<p class="' + (r.tier < 4 ? "why" : "care") + '">' + safe(why(r)) + "</p>" + lines;
    function btn(what, line, word) { return '<button type="button" class="btn' + (line ? " line" : "") + '" ' + what + '="' + id + '">' + word + "</button>"; }
    return "<li>" + (n ? '<span class="no">' + n + "</span>" : "") + "<p><b>" + safe(it["이름"]) + "</b>" + plan + "</p>" +
      '<p class="won">1년 ' + won(CALC.year(it)) + (pay && type !== "keep" ? "<small>" + md2(pay) + " 결제</small>" : "") + "</p>" + (lines ? '<div class="lines">' + lines + "</div>" : "") +
      '<div class="acts">' + (type === "keep" ? "" : sent ? btn("data-end", 0, low ? "낮아졌어요" : "해지됐어요") + btn("data-ask", 1, "다시 부탁") : btn("data-ask", n !== 1, low ? "요금 낮추기 부탁" : "해지 부탁")) +
      '<button type="button" class="text" data-fix="' + id + '" aria-label="' + safe(it["이름"]) + ' 고치기">고치기</button></div></li>';
  }
  function renderOrder() {
    var o = CALC.order(list, info), ask = list.filter(function (it) { return info(it).kind !== "low"; });
    var wait = ask.filter(function (it) { return !it["쓴 때"]; });
    $("#use").hidden = !wait.length;
    if (wait.length) {
      $("#useText").textContent = wait[0]["이름"] + ", 마지막으로 언제 썼어요?";
      $("#use").setAttribute("data-id", wait[0].id);
      $("#useCount").textContent = (stale ? "고른 지 한 달이 지나서 다시 물어요. " : "") + ask.length + "개 가운데 " + (ask.length - wait.length) + "개 골랐어요.";
    }
    $("#saveText").hidden = !o.save;
    $("#saveText").innerHTML = "안 쓰는 것과 겹치는 것만 끊어도 1년에 <b>" + won(o.save) + "</b>";
    $("#cutList").hidden = !o.cut.length;
    $("#cutList").innerHTML = o.cut.map(function (r, i) { return row(r, i + 1, "cut"); }).join("");
    $("#cutNone").hidden = o.cut.length > 0 || !o.keep.length;
    $("#lowBox").hidden = !o.low.length;
    $("#lowList").innerHTML = o.low.map(function (r) { return row(r, 0, "low"); }).join("");
    $("#keepBox").hidden = !o.keep.length;
    $("#keepList").innerHTML = o.keep.map(function (r) { return row(r, 0, "keep"); }).join("");
  }

  /* 결제일 */
  function days(sel, month) {
    var n = month ? CALC.last(2024, month) : 31, h = '<option value="">날</option>', i;
    for (i = 1; i <= n; i++) h += '<option value="' + i + '"' + (i === sel ? " selected" : "") + ">" + i + "일</option>";
    return h;
  }
  function months(sel) {
    var h = '<option value="">달</option>', i;
    for (i = 1; i <= 12; i++) h += '<option value="' + i + '"' + (i === sel ? " selected" : "") + ">" + i + "월</option>";
    return h;
  }
  function dayText(it) {
    var k = CALC.next(it, today());
    return k ? md2(k) + ", " + left(k) : it["주기"] === "년" ? "1년에 한 번" : "매달";
  }
  function renderDays() {
    $("#dayList").innerHTML = list.map(function (it) {
      var id = safe(it.id), n = safe(it["이름"]), y = it["주기"] === "년";
      return "<li><div><b>" + n + '</b><p data-next="' + id + '">' + dayText(it) + '</p></div><div class="when">' +
        (y ? '<select data-mon="' + id + '" aria-label="' + n + ' 결제하는 달">' + months(it["결제월"]) + "</select>" : "") +
        '<select data-day="' + id + '" aria-label="' + n + ' 결제하는 날">' + days(it["결제일"], y ? it["결제월"] : 0) + "</select></div></li>";
    }).join("");
    renderAlarm();
  }
  function alarms() {
    return list.map(function (it) { return { it: it, a: CALC.alarm(it, today()) }; }).filter(function (x) { return x.a; })
      .sort(function (a, b) { return a.a.tell < b.a.tell ? -1 : a.a.tell > b.a.tell ? 1 : 0; });
  }
  function renderAlarm() {
    var all = alarms(), soon = all.filter(function (x) { return x.a.soon; }), t = "";
    $("#alarmBox").hidden = !all.length;
    if (!all.length) return;
    if (soon.length) t = soon.map(function (x) { return eul(x.it["이름"]) + " " + md2(x.a.soon) + "에 결제해요."; }).join(" ") + " 3일 안이니 지금 정하고, 알림은 그다음 결제부터 부탁하세요. ";
    $("#alarmText").textContent = t + "첫 알림은 " + md2(all[0].a.tell) + ", " + all[0].it["이름"] + (end(all[0].it["이름"]) ? "이에요." : "예요.") + (all.length > 1 ? " 모두 " + all.length + "개를 부탁해요." : "");
  }
  function saveAlarm() {
    alarmOn = true;
    return save("alarm", {
      "적은 날": today(),
      "알림": alarms().map(function (x) { return { "이름": x.it["이름"], "요금": per(x.it), "결제일": x.a.pay, "알릴 날": x.a.tell }; }),
      "부탁": $("#alarmSay").textContent /* 화면에 보이는 글을 그대로 넘긴다 */
    });
  }

  /* 되찾은 돈 */
  function renderDone() {
    var b = CALC.backAll(done, today());
    $("#doneSec").hidden = !done.length;
    $("#doneLine").hidden = !b.year;
    $("#doneLine").textContent = "되찾은 돈 1년에 " + won(b.year);
    $("#doneSum").textContent = "1년에 " + won(b.year);
    $("#doneNow").textContent = "지금까지 안 나간 돈은 " + won(b.won) + "이에요." + (b.next ? " " + md2(b.next) + (b.won ? "에 또 쌓여요." : "부터 쌓여요.") : "");
    $("#doneList").innerHTML = done.map(function (r, i) {
      var cut = r["결과"] === "해지", y = r["주기"] === "년" ? "1년 " : "한 달 ";
      return "<li><div><b>" + safe(r["이름"]) + "</b><p>" + md2(r["끝낸 날"]) + (cut ? "에 끊음, " + y + won(r["전 금액"]) : "에 낮춤, " + y + won(r["전 금액"]) + "에서 " + won(r["새 금액"])) + "</p>" +
        (r["다시 쓴 날"] ? "<p>" + md2(r["다시 쓴 날"]) + "부터 다시 써요.</p>" : "") + "</div>" +
        '<span class="stamp' + (i === fresh ? " new" : "") + '" aria-hidden="true">' + (cut ? "끊음" : "낮춤") + "</span>" +
        '<button type="button" class="text" data-undo="' + i + '" aria-label="' + safe(r["이름"]) + ' 되돌리기">되돌리기</button></li>';
    }).reverse().join("");
  }
  function record(it, result, now) {
    var r = { id: it.id, "이름": it["이름"], "요금제": it["요금제"], "결과": result, "전 금액": it["금액"], "새 금액": now, "주기": it["주기"], "끝낸 날": today() };
    if (it["결제월"]) r["결제월"] = it["결제월"];
    if (it["결제일"]) r["결제일"] = it["결제일"];
    done.push(r);
    fresh = done.length - 1;
    if (result === "해지") {
      list = list.filter(function (x) { return x.id !== it.id; });
      delete bin[it.id];
    }
    else { it["금액"] = now; it["요금제"] = ME; delete it["부탁한 날"]; }
    save("done", done);
    saveList();
    render();
    fresh = -1;
    $("#doneTitle").focus({ preventScroll: true });
    go("#doneSec", "start");
  }
  function finish(it) { if (info(it).kind === "low") openLow(it.id); else record(it, "해지", 0); }
  function go(id, block) {
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $(id).scrollIntoView({ block: block, behavior: calm ? "auto" : "smooth" });
  }
  function undo(i) {
    var r = done[i], it = mine(r.id);
    done.splice(i, 1);
    if (r["결과"] === "해지" && !it) {
      list.push(before(r));
    } else if (r["결과"] === "낮춤" && it && it["금액"] === r["새 금액"]) { it["금액"] = r["전 금액"]; it["요금제"] = r["요금제"]; }
    save("done", done);
    saveList();
    render();
  }

  /* 부탁하고 돌아왔을 때 묻기 */
  function waiting() { return list.filter(function (it) { return it["부탁한 날"] && it["미룬 날"] !== today(); })[0] || null; }
  function renderAsked() {
    var it = waiting(), low = it && info(it).kind === "low", box = $("#asked");
    /* 아래를 보고 있을 때 위에 칸이 생기면 화면이 밀린다. 그때는 목록 줄의 ‘해지됐어요’가 대신한다. */
    box.hidden = !it || (box.hidden && window.pageYOffset > 80);
    if (box.hidden) return;
    $("#asked").setAttribute("data-id", it.id);
    $("#askedText").textContent = it["이름"] + (low ? ", 요금이 낮아졌나요?" : ", 해지됐나요?");
    $("#askedYes").textContent = low ? "낮아졌어요" : "해지됐어요";
  }

  function render() {
    renderSum();
    renderGrid();
    $("#right").classList.toggle("none", !list.length);
    if (list.length) { renderOrder(); renderDays(); }
    renderDone();
    renderAsked();
  }

  /* 창 */
  function show(id) { var d = $(id); if (!d.open) d.showModal(); d.querySelector("h2").focus(); var b = d.querySelector(".sheet-body"); if (b) b.scrollTop = 0; }
  function digits(s) { return +String(s).replace(/\D/g, "").slice(0, 7) || 0; }
  function warn(id, t) { $(id).textContent = t; $(id).hidden = !t; }
  function radio(name) { var e = $('input[name="' + name + '"]:checked'); return e ? e.value : ""; }
  function tick(name, v) { $$('input[name="' + name + '"]').forEach(function (e) { e.checked = e.value === v; }); }

  /* 고치기 창 */
  function openEdit(id) {
    var c = item(id), it = mine(id), p;
    edit = { id: id, isNew: !it };
    it = it || bin[id] || { id: id, "이름": c ? c.n : "", "요금제": ME, "금액": 0, "주기": "월" };
    p = planOf(it);
    $("#editTitle").textContent = c ? c.n : edit.isNew ? "목록에 없는 것 넣기" : it["이름"];
    $("#nameField").hidden = !!c;
    $("#editName").value = c ? "" : it["이름"];
    $("#planField").hidden = !(c && c.p);
    $("#plans").innerHTML = c && c.p ? c.p.map(function (x, i) {
      return '<label><input type="radio" name="plan" value="' + i + '"' + (p === x ? " checked" : "") + "><span>" + safe(x[0]) + "</span><em>" + (x[2] === "년" && !/1년/.test(x[0]) ? "1년 " : "") + won(x[1]) + "</em></label>";
    }).join("") + '<label><input type="radio" name="plan" value="-1"' + (p ? "" : " checked") + "><span>여기에 없는 요금제</span></label>" : "";
    $("#planFrom").textContent = c && c.p ? (c.say || "공식 페이지에서 " + ymd(c.on) + "에 본 요금") : "";
    $("#editNote").textContent = c ? c.note || (c.p || c.kind ? "" : "공식 요금을 확인하지 못했어요. 카드 명세서에 찍힌 금액을 적어 주세요.") : "보험이나 대출처럼 끊으면 손해가 큰 것은 넣지 마세요.";
    $("#editWon").value = it["금액"] || "";
    tick("cycle", it["주기"]);
    tick("used", it["쓴 때"] || "");
    $("#usedField").hidden = !!c && c.kind === "low";
    $("#editMon").innerHTML = months(it["결제월"]);
    $("#editDay").innerHTML = days(it["결제일"], it["주기"] === "년" ? it["결제월"] : 0);
    $("#editEnds").hidden = edit.isNew;
    $("#editAsk").textContent = c && c.kind === "low" ? "요금 낮추기 부탁" : "해지 부탁";
    $("#editSave").textContent = edit.isNew ? "넣기" : "저장하기";
    warn("#editWarn", "");
    planChange();
    show("#edit");
    if (edit.isNew) (c ? $("#editWon") : $("#editName")).focus();
  }
  function planNow() { var c = item(edit.id), v = radio("plan"); return c && c.p && v !== "" && +v >= 0 ? c.p[+v] : null; }
  /* 요금제를 고르면 그 금액을 채운다. 채운 금액은 고칠 수 있다. */
  function planChange(t) {
    var p = planNow(), y = (p ? p[2] : radio("cycle")) === "년";
    if (t && t.name === "plan") $("#editWon").value = p ? p[1] : "";
    $("#cycleField").hidden = !!p;
    $("#editMon").hidden = !y;
    var m = y ? +$("#editMon").value : 0, d = +$("#editDay").value, max = m ? CALC.last(2024, m) : 31;
    $("#editDay").innerHTML = days(Math.min(d, max), m);
  }
  function saveEdit() {
    var c = item(edit.id), p = planNow(), old = mine(edit.id) || bin[edit.id] || {}, name = c ? c.n : $("#editName").value.replace(/\s+/g, " ").trim();
    var cash = digits($("#editWon").value), cycle = p ? p[2] : radio("cycle") || "월", used = radio("used"), m = +$("#editMon").value, d = +$("#editDay").value;
    if (!name) { warn("#editWarn", "이름을 적어 주세요."); $("#editName").focus(); return; }
    if (!c && name.replace(/\D/g, "").length > 7) { warn("#editWarn", "카드번호, 계좌번호, 전화번호는 적을 수 없어요. 이름만 적어 주세요."); $("#editName").focus(); return; }
    if (!cash) { warn("#editWarn", "금액을 숫자로 적어 주세요."); $("#editWon").focus(); return; }
    if (cycle === "년" && !m !== !d) { warn("#editWarn", "매년 내는 것은 달과 날을 함께 골라 주세요."); $(m ? "#editDay" : "#editMon").focus(); return; }
    var it = { id: edit.id, "이름": name, "요금제": p ? p[0] : ME, "금액": cash, "주기": cycle };
    if (cycle === "년" && m) it["결제월"] = m;
    if (d) it["결제일"] = d;
    if (used) { it["쓴 때"] = used; it["고른 날"] = (used === old["쓴 때"] && old["고른 날"]) || today(); }
    if (mine(edit.id)) ["부탁한 날", "미룬 날"].forEach(function (k) { if (old[k]) it[k] = old[k]; });
    put(it);
    $("#edit").close();
    render();
    return true;
  }

  /* 부탁 창 */
  function askData(it) {
    var low = info(it).kind === "low", deal = info(it).kind === "deal", pay = CALC.next(it, today()), plan = planText(it), notes = low ? [] : care(it), name = it["이름"] + (plan ? "(" + plan + ")" : "");
    var o = low ? null : CALC.order(list, info).cut.filter(function (r) { return r.it === it; })[0], pays = it["주기"] === "년" ? "1년에 한 번 " : "매달 ";
    if (o && o.tier === 0) notes.unshift(why(o));
    if (!low && pay && CALC.gap(today(), pay) <= 3) notes.unshift("다음 결제가 " + md2(pay) + (left(pay) === "오늘" ? ", 바로 오늘이에요." : "이에요. 결제 전날까지 해지해야 하는 곳이 있으니 서두르세요."));
    var say = low
      ? eul(it["이름"]) + " 낮추고 싶어. 지금 " + pays + won(it["금액"]) + "을 내고 있어.\n1. 회사, 지금 요금제, 약정이 끝나는 날을 나에게 물어봐 줘. 휴대폰이면 한 달 데이터 사용량도 물어봐 줘.\n2. 더 싼 요금제 세 가지를 표로 보여 줘. 위약금과 없어지는 혜택도 적어 줘. 확인하지 못한 것은 그렇다고 적어 줘.\n3. 내가 하나를 고르고 바꾸라고 답한 뒤에만 바꿔 줘."
      : name + (!item(it.id) ? " 정기 결제를" : deal ? " 계약을" : " 구독을") + " 해지하고 싶어. " + pays + won(it["금액"]) + "을 내고 있어." + (pay ? " 다음 결제일은 " + ymd(pay) + "이야." : " 다음 결제일은 모르니 같이 찾아 줘.") + (deal ? " 어느 회사인지와 약정이 끝나는 날은 나에게 먼저 물어봐 줘." : "") +
        "\n1. 먼저 위약금, 남은 이용 기간, 돌려받을 돈을 알려 줘. 확인하지 못한 것은 그렇다고 말해 줘." + (info(it).old ? " 다시 가입하면 얼마인지도 알려 줘." : "") +
        "\n2. 해지하기 전에 나에게 확인받아 줘. 내가 해지하라고 답한 뒤에만 해지해 줘.\n3. 끝나면 해지된 화면과 마지막 이용일을 보여 줘.\n로그인과 본인인증은 내가 할게. 다른 요금제로 바꾸거나 새로 결제하지는 마.";
    return {
      low: low, pay: pay, notes: notes, say: say,
      store: { "할 일": low ? "요금 낮추기" : "해지", "이름": it["이름"], "요금제": plan, "요금": per(it), "1년 금액": won(CALC.year(it)), "다음 결제일": pay || "모름", "알아둘 것": notes, "부탁": say, "적은 날": today() }
    };
  }
  function openAsk(id) {
    var it = mine(id), a = askData(it);
    asking = id;
    $("#askTitle").textContent = a.low ? it["이름"].replace(/ 요금$/, "") + " 요금 낮추기" : it["이름"] + " 해지";
    $("#askFacts").innerHTML = [["요금", per(it)], ["1년이면", won(CALC.year(it))], ["다음 결제일", a.pay ? md2(a.pay) + ", " + left(a.pay) : "모름"]].map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("");
    $("#askNotes").innerHTML = a.notes.map(function (t) { return "<li>" + safe(t) + "</li>"; }).join("");
    $("#askSay").textContent = a.say;
    $("#askSelf").textContent = a.low ? "이미 낮췄어요" : "이미 해지했어요";
    $("#askCut").hidden = a.low;
    $("#askLow").hidden = !a.low;
    $("#askHint").textContent = save("ask", a.store) ? "안 눌리면 피클 앱에서 열어 주세요." : "이 화면에서는 저장할 수 없어서 피클이 내용을 못 읽어요. 피클 앱에서 열어 주세요.";
    show("#ask");
  }
  /* 링크를 누른 순간의 값으로 다시 적는다 */
  function sent() {
    var it = mine(asking);
    if (!it) return;
    save("ask", askData(it).store);
    it["부탁한 날"] = today();
    delete it["미룬 날"];
    saveList();
  }
  function openLow(id) {
    var it = mine(id);
    lowering = id;
    $("#lowTitle").textContent = it["이름"] + " 새 금액";
    $("#lowText").textContent = "지금 적힌 금액은 " + per(it) + "이에요. 낮아진 금액을 적으면 줄어든 만큼 되찾은 돈에 넣어요.";
    $("#lowWon").value = "";
    warn("#lowWarn", "");
    show("#low");
    $("#lowWon").focus();
  }

  /* 공유 카드 */
  function cardData(hide) {
    var t = CALC.total(list), k = today(), p = CALC.part(k), rows, more, o, b, open;
    if (kind === "back") {
      b = CALC.backAll(done, k);
      open = done.filter(function (r) { return !r["다시 쓴 날"]; });
      rows = open.map(function (r) { return [hide ? (r["결과"] === "해지" ? "끊은 것" : "낮춘 것") : r["이름"], CALC.back(r, k).year]; }).sort(function (a, c) { return c[1] - a[1]; });
      more = rows.length > 5 ? "그 밖에 " + (rows.length - 5) + "개" : "";
      var cuts = open.filter(function (r) { return r["결과"] === "해지"; }).length;
      return { head: "되찾은 돈 영수증", month: p.y + "년 " + p.m + "월", label: "1년에 되찾는 돈", won: won(b.year).slice(0, -1),
        tri: [["한 달", won(Math.round(b.year / 12))], ["지금까지", won(b.won)], ["줄인 것", open.length + "개"]],
        rows: rows.slice(0, 5).map(function (r) { return [r[0], "1년 " + won(r[1])]; }), more: more,
        stub: [cuts === open.length ? "정기 결제를 끊었더니" : cuts ? "끊고 낮췄더니" : "요금을 낮췄더니", "하루 " + won(Math.round(b.year / 365)) + "씩 아껴요"], stamp: ["이만큼", "되찾음"] };
    }
    o = CALC.order(list, info);
    var n = o.cut.filter(function (r) { return r.tier < 3; }).length;
    if (hide) rows = GROUPS.concat([["own", "직접 넣은 것"]]).map(function (g) {
      var in_ = list.filter(function (it) { var c = item(it.id); return (c ? c.g : "own") === g[0]; });
      return [g[1] + " " + in_.length + "개", CALC.total(in_).year];
    }).filter(function (r) { return r[1]; });
    else rows = list.map(function (it) { return [it["이름"] + (planText(it) ? " " + planText(it) : ""), CALC.year(it)]; });
    rows.sort(function (a, c) { return c[1] - a[1]; });
    more = rows.length > 5 ? "그 밖에 " + (rows.length - 5) + (hide ? "묶음" : "개") : "";
    return { head: "정기 결제 고지서", month: p.y + "년 " + p.m + "월분", label: "1년에 나가는 돈", won: won(t.year).slice(0, -1),
      tri: [["한 달", won(t.month)], ["하루", won(t.day)], ["쓰는 것", list.length + "개"]],
      rows: rows.slice(0, 5).map(function (r) { return [r[0], won(r[1])]; }), more: more,
      stub: n ? ["안 쓰거나 겹치는 것만 끊어도", "1년에 " + won(o.save) + " 아껴요"] : ["내 1년은 얼마일까요", "쓰는 것만 누르면 나와요"], stamp: n ? ["줄일 것", n + "개"] : null };
  }
  function makeCard() {
    var c = document.createElement("canvas"), d = cardData($("#cardHide").checked), img = $("#cardImg"), a = $("#cardSave");
    $$("#cardKind button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-kind") === kind ? "true" : "false"); });
    CARD.ready().then(function () {
      var url, raw, bytes, i;
      CARD.draw(c, d);
      url = c.toDataURL("image/png");
      img.src = url;
      img.alt = d.label + " " + d.won + "원이 적힌 고지서 그림";
      a.href = url;
      a.hidden = false;
      raw = atob(url.slice(url.indexOf(",") + 1));
      bytes = new Uint8Array(raw.length);
      for (i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      file = typeof File === "function" ? new File([bytes], "jurilgeori-card.png", { type: "image/png" }) : null;
      $("#cardShare").hidden = !(file && navigator.canShare && navigator.canShare({ files: [file] }));
      a.classList.toggle("line", !$("#cardShare").hidden);
    });
  }

  /* 피클 링크를 누르면 링크가 열리기 전에 값부터 적는다. 피클이 누르기를 가로채도 적히도록 가장 먼저 듣는다. */
  window.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.ask");
    if (!a) return;
    if (a.id === "askAlarm") saveAlarm();
    if (a.id !== "askCut" && a.id !== "askLow") return;
    sent();
    /* 링크가 열리는 동안 화면에서 사라지지 않게 조금 뒤에 닫는다 */
    setTimeout(function () { if ($("#ask").open) $("#ask").close(); render(); }, 500);
  }, true);

  /* 누르기 */
  document.addEventListener("pointerdown", function (e) { downOn = e.target; });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a"), c, it, id;
    if (e.target.tagName === "DIALOG") { if (downOn === e.target) e.target.close(); return; }
    if (!b) return;
    if (b.hasAttribute("data-close")) { b.closest("dialog").close(); return; }
    if ((id = b.getAttribute("data-pick"))) {
      c = again(item(id));
      if (mine(id)) drop(id);
      else if (c) put(c);
      else { openEdit(id); return; }
      render();
    } else if ((id = b.getAttribute("data-fix"))) openEdit(id);
    else if ((id = b.getAttribute("data-ask"))) openAsk(id);
    else if ((id = b.getAttribute("data-end"))) finish(mine(id));
    else if ((id = b.getAttribute("data-go"))) go("#" + id, "start");
    else if (b.hasAttribute("data-undo")) undo(+b.getAttribute("data-undo"));
    else if (b.hasAttribute("data-use")) {
      it = mine($("#use").getAttribute("data-id"));
      if (it) { it["쓴 때"] = b.getAttribute("data-use"); it["고른 날"] = today(); saveList(); renderOrder(); }
    } else if (b.hasAttribute("data-kind")) { kind = b.getAttribute("data-kind"); makeCard(); }
    else switch (b.id) {
      case "fold": folded = !folded; renderGrid(); break;
      case "addOwn":
        for (c = 1; mine("own-" + c) || done.some(function (r) { return r.id === "own-" + c; }); c++);
        openEdit("own-" + c);
        break;
      case "editDrop": id = edit.id; $("#edit").close(); drop(id); render(); break;
      case "editAsk": id = edit.id; if (saveEdit()) openAsk(id); break;
      case "askSelf": $("#ask").close(); finish(mine(asking)); break;
      case "askedYes": finish(mine($("#asked").getAttribute("data-id"))); break;
      case "askedNot": case "askedNo":
        it = mine($("#asked").getAttribute("data-id"));
        if (b.id === "askedNot") it["미룬 날"] = today(); else delete it["부탁한 날"];
        saveList();
        render();
        break;
      case "cardShare":
        navigator.share({ files: [file] }).catch(function (x) {
          if (!x || x.name !== "AbortError") $("#cardHint").textContent = "이 화면에서는 바로 공유할 수 없어요. 그림을 저장하거나 길게 눌러 보세요.";
        });
        break;
      case "openCard":
        kind = list.length ? "sum" : "back";
        $("#cardKind").hidden = !list.length || !CALC.backAll(done, today()).year;
        makeCard();
        show("#card");
        break;
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target, id = t.getAttribute("data-day") || t.getAttribute("data-mon"), it, li, m, d;
    if (t.id === "cardHide") { makeCard(); return; }
    if (t.closest("#edit")) { planChange(t); warn("#editWarn", ""); return; }
    if (!id || !(it = mine(id))) return;
    li = t.closest("li");
    d = +li.querySelector("[data-day]").value;
    if (it["주기"] === "년") {
      m = +li.querySelector("[data-mon]").value;
      if (m && d) d = Math.min(d, CALC.last(2024, m));
      if (m) it["결제월"] = m; else delete it["결제월"];
      if (t.hasAttribute("data-mon")) li.querySelector("[data-day]").innerHTML = days(d, m);
    }
    if (d) it["결제일"] = d; else delete it["결제일"];
    alarmOn = true;
    saveList();
    li.querySelector("[data-next]").textContent = dayText(it);
    renderAlarm();
    renderOrder();
  });

  ["#editWon", "#lowWon"].forEach(function (s) {
    $(s).addEventListener("input", function () { var v = this.value.replace(/\D/g, "").slice(0, 7); if (v !== this.value) this.value = v; });
  });
  $("#editForm").addEventListener("submit", function (e) { e.preventDefault(); saveEdit(); });
  $("#lowForm").addEventListener("submit", function (e) {
    var it = mine(lowering), v = $("#lowWon").value === "" ? -1 : digits($("#lowWon").value);
    e.preventDefault();
    if (!it) { $("#low").close(); return; }
    if (v < 1) { warn("#lowWarn", "금액을 숫자로 적어 주세요."); $("#lowWon").focus(); return; }
    if (v >= it["금액"]) { warn("#lowWarn", "지금 금액 " + won(it["금액"]) + "보다 작게 적어 주세요."); $("#lowWon").focus(); return; }
    $("#low").close();
    record(it, "낮춤", v);
  });

  /* 피클 채팅에 다녀오면 다시 읽고 그린다 */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if ($("#ask").open && mine(asking) && mine(asking)["부탁한 날"] === today()) $("#ask").close();
    if ($("dialog[open]")) return;
    if (canSave) read();
    render();
  });
  /* 자판이 올라오면 창을 그 위로 올려 저장 단추가 가려지지 않게 한다. 두 손가락으로 키운 것은 자판이 아니라서 뺀다. */
  function lift(e) {
    var v = window.visualViewport, big = v.scale > 1.05, up = big ? 0 : Math.round(window.innerHeight - v.height - v.offsetTop), root = document.documentElement, a = document.activeElement;
    root.classList.toggle("typing", up > 80);
    root.style.setProperty("--up", up + "px");
    if (e.type === "resize" && !big && a && a.closest(".sheet-body")) a.scrollIntoView({ block: "nearest" }); /* 적던 칸이 보이게 */
  }
  if (window.visualViewport) ["resize", "scroll"].forEach(function (n) { window.visualViewport.addEventListener(n, lift); });

  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    $("#slim").hidden = e.isIntersecting || e.boundingClientRect.top > 0;
  }).observe($("#meter"));
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    atRight = e.isIntersecting || e.boundingClientRect.top < 0;
    $("#slimGo").hidden = !list.length || atRight;
  }, { rootMargin: "0px 0px -35% 0px" }).observe($("#right"));

  read();
  folded = list.length > 0 && !window.matchMedia("(min-width: 1040px)").matches;
  build();
  render();
})();
