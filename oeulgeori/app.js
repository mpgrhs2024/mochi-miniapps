/* 외울거리: 화면
   시험이 없으면 맞춤법 다섯 문제를 바로 풀고, 시험이 있으면 오늘 볼 카드를 시험지로 내놓는다. */
(function () {
  "use strict";
  var SET = 5, LIMIT = 500, FAR = 400;
  var exams = STORE.all(), cur = null, today = 0, minute = 0;   /* cur가 없으면 맞춤법 맛보기 */
  var sheet = [], page = 0, late = false;                       /* 오늘의 시험지. late: 푸는 중에 자정이 지남 */
  var set = 0, picks = [];
  var ready = [], fromMail = false, editing = null, fixing = null, shown = 40, act = null;
  var queue = [], round = [], kind = "", shownAt = 0;
  var stuck = "", gone = 0;

  function $(s) { return document.querySelector(s); }
  function each(s, f) { Array.prototype.forEach.call(document.querySelectorAll(s), f); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function some(list, f) { return list.filter(f).length; }
  function range(list) { var a = Math.min.apply(0, list), b = Math.max.apply(0, list); return (a < b ? a + "~" : "") + b + "장"; }
  function missed(c) { return c.miss > 0; }
  function button(name, id, cls) { return '<button type="button" class="btn ' + (cls || "") + '" data-do="' + id + '">' + name + "</button>"; }

  /* 날짜와 시각. 기기의 날짜를 쓰고, 하루는 자정에 바뀐다 */
  function clock() {
    var d = new Date();
    minute = d.getHours() * 60 + d.getMinutes();
    return PLAN.num(d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()));
  }
  function week(n) { return "일월화수목금토".charAt(PLAN.parts(n).w); }
  function date(n) {
    var p = PLAN.parts(n);
    return (p.y === PLAN.parts(today).y ? "" : p.y + "년 ") + p.m + "월 " + p.d + "일 " + week(n) + "요일";
  }
  function left(e) { return e.day - today; }
  function dday(e) { return over(e) ? "끝남" : left(e) ? "D-" + left(e) : "D-DAY"; }
  function when(e) { return over(e) ? "끝난 시험" : left(e) === 0 ? "오늘" : left(e) === 1 ? "내일" : date(e.day); }
  /* 시험까지 남은 분. 시각을 안 적었으면 null */
  function togo(e) { return e.time ? left(e) * 1440 + e.time.slice(0, 2) * 60 + +e.time.slice(3) - minute : null; }
  function over(e) { var m = togo(e); return left(e) < 0 || (left(e) === 0 && m !== null && m <= 0); }
  function length(m) { return m < 60 ? m + "분" : Math.floor(m / 60) + "시간" + (m % 60 ? " " + m % 60 + "분" : ""); }
  function rest(e) { return over(e) ? 0 : PLAN.today(e.cards, today, e.day).all.length; }

  /* 저장 결과를 알린다 */
  function keep(err) { stuck = err || ""; note(); return !err; }
  function say(text) {
    clearTimeout(gone);
    $("#toast").textContent = text || "";
    if (text) gone = setTimeout(say, 5000);
  }
  function note() {
    $("#note").textContent = stuck === "blocked" ? "이 화면에서는 저장이 안 돼요. 창을 닫으면 사라지니 피클 앱에서 열어 주세요."
      : stuck === "full" ? "저장할 자리가 없어서 마지막에 한 것을 적지 못했어요. 끝난 시험을 지우고 다시 해 주세요." : "";
  }

  /* 고를 시험: 오늘 고른 시험 → 오늘 볼 카드가 남은 가까운 시험 → 가까운 시험 → 가장 나중에 끝난 시험 */
  function ids() { return exams.map(function (e) { return e.id; }); }
  function find(id) { return exams.filter(function (e) { return e.id === id; })[0] || null; }
  function choose() {
    var now = STORE.load("now"), e = now && now["적은 날"] === PLAN.str(today) ? find(now["시험 번호"]) : null;
    if (e && !over(e)) return e;
    var live = exams.filter(function (x) { return !over(x); }).sort(function (a, b) { return a.day - b.day || a.id - b.id; });
    return live.filter(rest)[0] || live[0] || exams.slice().sort(function (a, b) { return b.day - a.day; })[0] || null;
  }

  /* 오늘의 시험지: 오늘 이미 본 카드 + 아직 볼 카드 */
  function build() {
    sheet = []; page = 0; late = false;
    if (!cur || over(cur)) return;
    cur.cards.filter(function (c) { return c.last === today; })
      .sort(function (a, b) { return (a.first === today) - (b.first === today) || a.no - b.no; })
      .forEach(function (c) { sheet.push({ c: c, kind: "", done: true, ok: c.ok, back: null }); });
    var r = PLAN.today(cur.cards, today, cur.day);
    r.all.forEach(function (c) { sheet.push({ c: c, kind: r.again.indexOf(c) >= 0 ? "again" : "", done: false }); });
    page = Math.max(0, Math.floor(first() / per()));
  }
  function first() { for (var i = 0; i < sheet.length; i++) if (!sheet[i].done) return i; return -1; }

  function render() {
    var v = !cur ? "trial" : over(cur) ? "over" : !cur.cards.length ? "blank" : !sheet.length ? "rest" : first() < 0 ? "done" : "sheet";
    $("#main").setAttribute("data-view", v);
    $("#bar").hidden = !cur;
    $("#openAdd").hidden = v === "over";
    $("#openList").hidden = v === "blank";
    $("#openList").textContent = cur ? "카드 " + cur.cards.length + "장" : "";
    $("#mail").hidden = !cur || v === "over" || !STORE.inbox();
    $("#guide").textContent = v === "trial" ? "빈칸에 맞는 말을 고르세요." : v === "sheet" ? "답을 떠올린 다음 눌러서 맞춰 보세요." : "";
    head(); lists(); plan(); side(); note();
  }
  function head() {
    var n = some(sheet, function (x) { return !x.done; }), name = cur ? cur.name : "맞춤법";
    $("#date").textContent = date(today);
    $("#dday").textContent = cur ? dday(cur) : "맛보기";
    var el = $("#subject"), k = name.length > 9 ? 3 : name.length > 5 ? 2 : 1;
    el.textContent = name;
    do el.className = "subject s" + k; while (el.scrollWidth > el.clientWidth && ++k < 5);
    $("#form").textContent = !cur ? SET + "문제" : over(cur) || !sheet.length ? cur.cards.length + "장" : !n ? "오늘 끝" : (n < sheet.length ? "남은 " : "오늘 ") + n + "장";
  }

  /* 문제. 한 쪽에 열 문제쯤. 마지막 쪽에 한두 문제만 남지 않게 고르게 나눈다 */
  function pages() { return Math.max(1, Math.round(sheet.length / 10)); }
  function per() { return Math.max(1, Math.ceil(sheet.length / pages())); }
  function lists() {
    var from = cur ? page * per() : 0, to = cur ? Math.min(sheet.length, from + per()) : SET, mid = from + Math.ceil((to - from) / 2), a = "", b = "";
    for (var i = from; i < to; i++) { var h = cur ? item(i) : quiz(i); if (i < mid) a += h; else b += h; }
    $("#colA").innerHTML = a; $("#colB").innerHTML = b;
    $(".deck").className = "deck" + ((cur ? to : (set + 1) * SET) > 9 ? " tens" : "");
    pager();
  }
  function pager() {
    var n = pages(), more = page < n - 1 && sheet.slice(page * per(), (page + 1) * per()).every(function (x) { return x.done; });
    $("#pager").hidden = !cur || n < 2;
    $("#pageNo").textContent = (page + 1) + " / " + n;
    $("#prev").disabled = page < 1;
    $("#next").disabled = page >= n - 1;
    $("#next").className = more ? "btn" : "btn line";
  }
  function line(i, n, cls, stem, body) {
    return '<li class="q ' + cls + '" data-i="' + i + '"><span class="n' + (n > 99 ? " n3" : n > 9 ? " n2" : "") + '">' + n + '</span><div><p class="stem">' + stem + "</p>" + body + "</div></li>";
  }
  function from(p) { return p ? ' <span class="src">[' + esc(p) + "]</span>" : ""; }
  function item(i, fresh) {
    var x = sheet[i], c = x.c, body;
    if (!x.done && !x.open) body = '<button type="button" class="peek" data-open="' + i + '">답 보기<span class="sr">, ' + (i + 1) + "번</span></button>";
    else {
      var cls = x.done && x.ok ? "off" + (fresh ? " wipe" : "") : fresh && x.open ? "draw" : "";
      body = '<p class="ans" tabindex="-1"><span class="sr">답 </span><mark class="' + cls + '">' + esc(c.a) + "</mark></p>";
      if (x.open) body += '<div class="grade"><button type="button" data-no="' + i + '">틀렸어요</button><button type="button" data-yes="' + i + '">맞았어요</button></div>';
      else body += '<div class="res"><span>' + (x.ok ? "맞았어요" : "틀렸어요") + "</span>" + (x.back ? '<button type="button" class="text" data-swap="' + i + '">' + (x.ok ? "틀렸어요로" : "맞았어요로") + " 바꾸기</button>" : "") + "</div>";
    }
    return line(i, i + 1, x.done ? (x.ok ? "o" : "x") : "", esc(c.q) + from(c.p), body);
  }
  function quiz(i, fresh) {
    var s = SPELL[set * SET + i], p = picks[i], ok = p === s[3], part = s[0].split("_"), cls = ok ? "off" + (fresh ? " flash" : "") : fresh ? "draw" : "";
    var stem = esc(part[0]) + (p ? '<mark class="' + cls + '">' + s[s[3]] + "</mark>" : '<span class="blank"><span class="sr">빈칸</span></span>') + esc(part[1]);
    var body = p ? '<div class="back' + (fresh ? " turn" : "") + '" tabindex="-1"><p><b>정답</b> ' + "①②".charAt(s[3] - 1) + ", " + (ok ? "맞았어요" : "고른 답 " + "①②".charAt(p - 1) + " " + s[p]) + "</p><p>" + s[4] + from(s[5]) + "</p></div>"
      : '<div class="opts"><button type="button" data-pick="' + i + '" data-n="1">① ' + s[1] + '</button><button type="button" data-pick="' + i + '" data-n="2">② ' + s[2] + "</button></div>";
    return line(i, set * SET + i + 1, p ? (ok ? "o" : "x") : "", stem, body);
  }
  /* 한 문제만 다시 그린다 */
  function redraw(i) { $('.q[data-i="' + i + '"]').outerHTML = cur ? item(i, true) : quiz(i, true); }
  function focus(s) { var el = $(s); if (el) el.focus({ preventScroll: true }); }

  function pick(i, n) {
    picks[i] = n;
    redraw(i);
    if (some(picks, Boolean) < SET) { focus('.q[data-i="' + i + '"] .back'); return; }
    side();
    reach("#score");
  }
  function open(i) {
    say("");
    sheet[i].open = true;
    redraw(i);
    focus('.q[data-i="' + i + '"] .ans');
  }
  function save(c) { return keep(STORE.saveBox(cur, c.box) || STORE.now(cur, today)); }
  function mark(i, ok) {
    var x = sheet[i], c = x.c, again = !!x.back;
    /* 채점을 바꿀 때는 채점하기 전의 기록으로 되돌린 다음 다시 매긴다 */
    if (!again) { x.back = {}; x.day = today; }
    ["first", "last", "ok", "hit", "miss", "run", "again"].forEach(function (k) { if (again) c[k] = x.back[k]; else x.back[k] = c[k]; });
    PLAN.grade(c, ok, x.day, x.kind);
    x.done = true; x.open = false; x.ok = ok;
    save(c);
    if (late) { newday(); return; }
    redraw(i); head(); pager(); plan(); side();
    var next = $("[data-open]");
    if (first() < 0) reach("#score");
    else if (next) next.focus({ preventScroll: true });
    else focus("#next");
  }
  /* 다 풀면 채점이 보이는 자리까지 내려간다 */
  function reach(s) {
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    focus("#scoreBig");
    $(s).scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }

  /* 분량: 날마다 볼 카드 수 */
  function cell(tag, kind, top, n) { return "<" + tag + ' class="' + kind + '"><i>' + top + "</i><b>" + (kind === "exam" ? "시험" : n) + "</b></" + tag + ">"; }
  function plan() {
    if (!cur) return;
    var e = cur, on = !over(e) && e.cards.length;
    $("#plan").hidden = !on;
    if (!on) return;
    var list = PLAN.days(e.cards, today, e.day, FAR), n = list.length, seen = some(e.cards, function (c) { return c.last === today; });
    list[0].n += seen;
    /* 여덟 칸: 오늘부터 시험 날까지. 길면 가운데를 줄인다 */
    $("#days").innerHTML = (n <= 8 ? list.slice(0, Math.max(1, n - 1)) : list.slice(0, 6)).map(function (d) { return cell("span", d.day === today ? "now" : "", d.day === today ? "오늘" : week(d.day), d.n); }).join("") +
      (n > 8 ? cell("span", "", n - 7 + "일", "…") : "") + cell("span", "exam", left(e) ? week(e.day) : e.time || "오늘", 0);

    var pool = some(e.cards, function (c) { return !c.first; }), days = list.filter(function (d) { return d.fresh; }), again = list.filter(function (d) { return d.again; }).map(function (d) { return d.again; });
    $("#planText").textContent = (!pool ? "새 카드는 다 봤어요."
      : left(e) <= 1 ? "시험이 " + (left(e) ? "내일" : "오늘") + "이라 못 본 카드 " + pool + "장을 오늘 모두 내놓았어요."
      : days.length === 1 ? "못 본 카드 " + pool + "장을 " + (days[0].day === today ? "오늘" : "내일") + " 다 보고, 시험 전날은 틀린 카드만 봐요."
      : "못 본 카드 " + pool + "장을 " + date(days[days.length - 1].day) + "까지 하루 " + range(days.map(function (d) { return d.fresh; })) + "씩 나눴어요. 시험 전날은 틀린 카드만 봐요.") +
      (again.length ? " 마지막 주에는 앞서 본 카드를 하루 " + range(again) + "씩 한 번 더 봐요." : "");

    $("#planTable").hidden = $("#planHint").hidden = left(e) === 0;
    var start = today - PLAN.parts(today).w, end = e.day + 6 - PLAN.parts(e.day).w, weeks = (end - start + 1) / 7, html = "";
    for (var w = 0; w < weeks; w++) {
      if (weeks > 6 && w === 3) {
        var a = start + 21, b = end - 21, mid = list.filter(function (d) { return d.day >= a && d.day <= b; }).map(function (d) { return d.n; });
        html += '<tr><td class="fold" colspan="7">' + (weeks - 6) + "주 동안 하루 " + range(mid) + "</td></tr>";
        w = weeks - 3;
      }
      html += "<tr>";
      for (var k = 0; k < 7; k++) {
        var d = list[start + w * 7 + k - today], p = d && PLAN.parts(d.day);
        html += d ? cell("td", d.day === e.day ? "exam" : d.day === today ? "now" : "", p.d === 1 || !k || d.day === today ? p.m + "/" + p.d : p.d, d.n) : '<td class="off"></td>';
      }
      html += "</tr>";
    }
    $("#planBody").innerHTML = html;
  }

  /* 채점, 안내, 피클에게 맡기기 */
  function took(n) { var m = Math.ceil(n * 20 / 60); return m < 60 ? m + "분쯤" : Math.round(m / 60) + "시간쯤"; }
  function side() {
    var v = $("#main").getAttribute("data-view"), e = cur, all = e ? sheet.length : SET, ok = e ? some(sheet, function (x) { return x.done && x.ok; }) : some(picks, function (p, i) { return p === SPELL[set * SET + i][3]; });
    var ended = e ? all && first() < 0 : some(picks, Boolean) === SET, bad = all - ok, acts = "", big = "", text = "";

    $("#score").hidden = !ended;
    if (ended) {
      $("#scoreBig").textContent = all + (e ? "장" : "문제") + " 가운데 " + (bad ? ok + (e ? "장" : "문제") : "모두") + " 맞았어요";
      if (!e) {
        text = bad ? "형광펜이 남은 답이 다시 외울 것이에요." : "형광펜으로 칠할 것이 없어요.";
        acts = (set + 1) * SET < SPELL.length ? button("다섯 문제 더 풀기", "more", "line") : button("처음부터 다시 풀기", "restart", "line");
        if (exams.length) acts += button("내 시험으로 돌아가기", "home", "line");
      } else {
        var again = bad ? PLAN.next({ last: today }, today, e.day) : 0, pull = ahead(), other = exams.filter(function (x) { return x !== e && rest(x); }).sort(function (a, b) { return a.day - b.day; })[0];
        text = again ? "형광펜이 남은 " + bad + "장은 " + (again === today + 1 ? "내일" : date(again)) + " 다시 나와요."
          : bad ? "시험 직전에 틀린 카드만 한 번 더 보세요." : left(e) === 1 ? "내일이 시험이에요." : left(e) ? "내일은 " + count(today + 1) + "장 볼 차례예요." : "시험 전에 볼 것은 다 봤어요.";
        acts = (bad ? button("틀린 " + bad + "장 바로 다시 보기", "again") : "") + (pull ? button("내일 볼 새 카드 " + pull + "장 당겨 보기", "pull", "line") : "") +
          (left(e) === 1 ? button("모두 한 번 훑어보기", "skim", "line") : "") +
          (other ? button("다음 시험, " + esc(other.name) + " " + rest(other) + "장", "other", "line") : "");
      }
      $("#scoreText").textContent = text;
      $("#scoreActs").innerHTML = acts;
    }

    acts = text = "";
    if (v === "blank") {
      big = "아직 카드가 없어요";
      text = "카드를 넣으면 " + (left(e) > 1 ? "시험까지 남은 " + left(e) + "일로 나눠서 오늘 볼 것만 내놓아요." : "시험이 " + when(e) + "이라 바로 모두 내놓아요.");
      acts = button("카드 넣기", "add") + button("맞춤법 30장으로 먼저 해 보기", "sample", "line");
    } else if (v === "rest") {
      var next = PLAN.days(e.cards, today, e.day, FAR).filter(function (d) { return d.n && d.day > today; })[0];
      big = "오늘은 볼 카드가 없어요";
      text = next ? "다음 카드는 " + (next.day === today + 1 ? "내일" : date(next.day)) + " " + next.n + "장 나와요." : "틀린 카드 없이 모두 봤어요." + (left(e) === 1 ? " 내일이 시험이니 한 번 훑어봐도 좋아요." : "");
      if (left(e) === 1) acts = button("모두 한 번 훑어보기", "skim");
    } else if (v === "over") {
      big = left(e) < 0 ? "끝난 시험이에요" : "시험 시각이 지났어요";
      text = e.cards.length ? "카드 " + e.cards.length + "장 가운데 " + some(e.cards, function (c) { return c.first; }) + "장을 봤고, 마지막에 맞힌 카드는 " + some(e.cards, function (c) { return c.first && c.ok; }) + "장이에요." : "카드를 넣지 않은 시험이에요.";
      acts = button("다음 시험 만들기", "new") + button("시험 날 고치기", "edit", "line");
    }
    $("#empty").hidden = !big;
    $("#emptyBig").textContent = big;
    $("#emptyText").textContent = text;
    $("#emptyActs").innerHTML = acts;

    call();
    var miss = e && v !== "over" && some(e.cards, missed), remind = e && e.cards.length && left(e) > 1;
    $("#openHour").hidden = !miss || !$("#call").hidden || (ended && bad > 0);
    $("#askQuiz").hidden = !miss;
    $("#askRemind").hidden = $("#remindHint").hidden = !remind;
    $("#more").hidden = $("#openHour").hidden && !miss && !remind;
    $("#intro").hidden = !!e || exams.length > 0;
    $("#footSource").hidden = !!e; $("#footCheck").hidden = !e;
  }
  function count(d) { var r = PLAN.days(cur.cards, today, cur.day, d - today); return r[d - today] ? r[d - today].n : 0; }
  /* 내일 나올 새 카드 수 */
  function ahead() { return left(cur) > 2 ? PLAN.today(cur.cards, today + 1, cur.day).fresh.length : 0; }

  /* 시험 날과 마지막 1시간 */
  function call() {
    var e = cur, m = e ? togo(e) : null, on = e && !over(e) && e.cards.length && (left(e) === 0 || (m !== null && m <= 60));
    $("#call").hidden = !on;
    if (!on) return;
    var h = PLAN.hour(e.cards, today), n = h.list.length, was = some(e.cards, missed) ? "틀린 카드는 다 맞혔어요. " : "";
    $("#callTitle").textContent = m !== null ? "시험까지 " + length(m) : "오늘이 시험이에요";
    $("#callText").textContent = (h.kind === "miss" ? "틀린 카드 " + n + "장을 다 맞힐 때까지 보여 드려요." : was + (h.kind === "fresh" ? "못 본 카드 " + n + "장을 먼저 봐요." : "모두 " + n + "장을 한 번씩 훑어봐요.")) + " 한 바퀴에 " + took(n) + " 걸려요.";
    $("#callGo").textContent = h.kind === "miss" ? "틀린 카드만 보기" : h.kind === "fresh" ? "못 본 카드 보기" : "모두 훑어보기";
  }
  function openHour(list, all) {
    var h = list ? { kind: all ? "all" : "miss", list: list } : PLAN.hour(cur.cards, today);
    if (!list && h.kind !== "miss" && $("#call").hidden) h = PLAN.hour(cur.cards, today, true);
    kind = h.kind; round = h.list.slice(); queue = h.list.slice();
    turn(false);
    $("#hour").showModal();
  }
  function turn(flip) {
    var c = queue[0];
    remain();
    $("#hourBody").className = "hour-body" + (c && c.q.length + c.a.length > 90 ? " long" : "");
    $("#hourQ").innerHTML = c ? esc(c.q) + from(c.p) : "다 맞혔어요";
    $("#hourA").innerHTML = c && flip ? '<mark class="draw">' + esc(c.a) + "</mark>" : "";
    $("#hourOpen").hidden = !c || flip;
    $("#hourGrade").hidden = !c || !flip;
    $("#hourAgain").hidden = !!c;
    $("#hourX").innerHTML = "틀렸어요<small>" + (queue.length > 1 ? "조금 뒤에 다시" : "바로 다시") + "</small>";
    $("#hourO").innerHTML = "맞았어요<small>빼기</small>";
    $("#hourBody").scrollTop = 0;
  }
  function remain() {
    var m = togo(cur);
    $("#hourLeft").textContent = (kind === "miss" ? "틀린 카드 " : kind === "fresh" ? "못 본 카드 " : "카드 ") + queue.length + "장 남음";
    $("#hourTime").textContent = m !== null && m > 0 && m <= 1440 ? "시험까지 " + length(m) : queue.length ? took(queue.length) + " 걸려요" : "";
  }
  function answer(ok) {
    var c = queue.shift();
    PLAN.grade(c, ok, today, "");
    if (!ok) queue.splice(Math.min(3, queue.length), 0, c);
    save(c);
    turn(false);
    focus(queue.length ? "#hourOpen" : "#hourAgain");
  }

  /* 잘못을 알리는 글. 있으면 보이는 자리로 옮긴다 */
  function warn(id, text) {
    var el = $("#" + id);
    el.textContent = text; el.hidden = !text;
    if (text) el.scrollIntoView({ block: "nearest" });
    return !text;
  }
  /* 창 */
  function show(id) { var d = $("#" + id); if (!d.open) d.showModal(); var b = d.querySelector(".sheet-body"); if (b) b.scrollTop = 0; }
  function shut(id) { if ($("#" + id).open) $("#" + id).close(); }
  function fresh() { build(); render(); }
  function newday() { fresh(); if (!over(cur)) say(date(today) + "이 됐어요. 오늘 볼 카드를 새로 정했어요."); }
  function go(e) { if (e !== cur) $("#paste").value = ""; cur = e; set = 0; picks = []; say(""); build(); render(); window.scrollTo(0, 0); focus("#subject"); }
  function sure(title, text, yes, f) {
    $("#sureTitle").textContent = title; $("#sureText").textContent = text; $("#sureYes").textContent = yes;
    act = f;
    $("#sure").showModal();
  }

  function openExams() {
    if (!exams.length) { openEdit(null); return; }
    var list = exams.slice().sort(function (a, b) { return over(a) - over(b) || (over(a) ? b.day - a.day : a.day - b.day); });
    $("#examRows").innerHTML = list.map(function (e) {
      var n = rest(e);
      return '<li><button type="button" class="row exam" data-exam="' + e.id + '"' + (e === cur ? ' aria-current="true"' : "") + '><span class="dday">' + dday(e) + "</span><span><strong>" + esc(e.name) + '</strong><span class="s">' +
        (over(e) ? date(e.day) + "에 끝남" : date(e.day)) + ", 카드 " + e.cards.length + "장" + (over(e) || !e.cards.length ? "" : n ? ", 오늘 볼 것 " + n + "장" : ", 오늘 볼 것 없음") + "</span></span></button></li>";
    }).join("") + '<li><button type="button" class="row exam" data-exam="0"' + (cur ? "" : ' aria-current="true"') + '><span class="dday">맛보기</span><span><strong>맞춤법</strong><span class="s">앱에 든 서른 문제</span></span></button></li>';
    var full = !STORE.free(ids());
    $("#examsFull").hidden = !full;
    $("#newExam").parentNode.hidden = full;
    show("exams");
  }

  function openEdit(e) {
    editing = e;
    $("#editTitle").textContent = e ? "시험 고치기" : "시험 만들기";
    $("#exSave").textContent = e ? "고친 대로 저장하기" : "시험 만들기";
    $("#exName").value = e ? e.name : "";
    $("#exDay").min = PLAN.str(today); $("#exDay").max = PLAN.str(today + FAR);
    $("#exDay").value = PLAN.str(e ? e.day : today + 7);
    $("#exTime").value = e ? e.time : "";
    $("#exDanger").hidden = !e;
    $("#exWarn").hidden = true;
    daySay();
    show("edit");
  }
  function exDay() { var v = $("#exDay").value; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? PLAN.num(v) : 0; }
  function daySay() {
    var d = exDay(), n = d - today;
    $("#exSay").textContent = !d ? "" : date(d) + (n < 0 ? ", 지난 날이에요" : n === 0 ? ", 오늘이에요" : n === 1 ? ", 내일이에요" : ", " + n + "일 남았어요");
  }
  function saveExam() {
    var name = $("#exName").value.trim().slice(0, 20), d = exDay(), e = editing, moved = e && e.day !== d;
    if (!warn("exWarn", READ.blocked(name) ? "시험 이름에 전화번호나 긴 번호는 적지 마세요." : !d ? "시험 날을 골라 주세요."
      : d < today && !(e && !moved) ? "지난 날이에요. 오늘이나 그 뒤로 골라 주세요." : d > today + FAR ? "시험 날은 오늘부터 " + FAR + "일 안으로 골라 주세요." : "")) return;
    if (!e) {
      var id = STORE.free(ids());
      if (!id) { shut("edit"); openExams(); return; }
      e = { id: id, name: "", day: d, time: "", cards: [], torn: {} };
      exams.push(e);
    }
    e.name = name || "내 시험"; e.day = d; e.time = $("#exTime").value;
    keep(STORE.saveExam(e));
    STORE.now(e, today);
    shut("edit"); shut("exams");
    go(e);
    if (!editing) openAdd("");
    else say(moved && e.cards.length && !over(e) ? "남은 카드를 " + (left(e) > 1 ? left(e) + "일" : when(e)) + "에 맞춰 다시 나눴어요." : "고친 대로 저장했어요.");
  }

  /* 카드 넣기 */
  function way(w) {
    each("[data-way]", function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-way") === w)); });
    $("#wayPaste").hidden = $("#addGo").hidden = w !== "paste";
    $("#wayWrite").hidden = $("#writeGo").hidden = w !== "write";
  }
  function openAdd(text) {
    $("#addTitle").textContent = cur.name + "에 카드 넣기";
    fromMail = !!text;
    if (text) $("#paste").value = text;
    $("#wSay").textContent = ""; $("#wWarn").hidden = true;
    way("paste"); parse(); show("add");
  }
  function key(c) { return (c.q + "\n" + c.a).replace(/\s+/g, " "); }
  function rows(list, f) { return '<ul class="rows">' + list.slice(0, 50).map(function (x) { return "<li><p>" + f(x) + "</p></li>"; }).join("") + "</ul>" + (list.length > 50 ? '<p class="hint">이런 것이 ' + (list.length - 50) + "개 더 있어요.</p>" : ""); }
  function parse() {
    var r = READ.read($("#paste").value), have = {}, same = 0, room = LIMIT - cur.cards.length, html = "";
    cur.cards.forEach(function (c) { have[key(c)] = 1; });
    ready = r.cards.filter(function (c) { var k = key(c); if (have[k]) { same++; return false; } have[k] = 1; return true; });
    var cut = Math.max(0, ready.length - room), doubt = some(ready, function (c) { return /확인\s*필요/.test(c.q + c.a); });
    ready = ready.slice(0, Math.max(0, room));
    if (r.cards.length) html += '<p class="say">' + r.cards.length + "장을 읽었어요.</p>";
    if (same) html += "<p>이미 있는 카드 " + same + "장은 빼고 넣어요.</p>";
    if (doubt) html += "<p>확인이 필요하다고 적힌 카드가 " + doubt + "장 있어요. 넣은 다음 자료를 보고 고쳐 주세요.</p>";
    if (cut) html += "<p>한 시험에 " + LIMIT + "장까지 넣을 수 있어서 뒤의 " + cut + "장은 빼요.</p>";
    if (ready.length) html += '<ul class="rows">' + ready.slice(0, 3).map(function (c) { return "<li><p><strong>" + esc(c.q) + from(c.p) + '</strong><span class="a">' + esc(c.a) + "</span></p></li>"; }).join("") + "</ul>" + (ready.length > 3 ? '<p class="hint">이런 카드가 ' + (ready.length - 3) + "장 더 있어요.</p>" : "");
    if (r.bad.length) html += "<h3>못 넣는 카드 " + r.bad.length + '장</h3><p class="hint">위 칸의 글을 고치면 바로 다시 읽어요.</p>' + rows(r.bad, function (b) { return esc(b.line) + '<span class="s">' + esc(b.why) + "</span>"; });
    if (!r.cards.length && !r.bad.length && r.skip.length) html += '<p class="say">카드로 읽을 글을 못 찾았어요. 줄이 문제: 와 답: 으로 시작하는지 봐 주세요.</p>';
    else if (r.skip.length) html += "<details><summary>카드가 아니라서 뺀 글 " + r.skip.length + "줄</summary>" + rows(r.skip, esc) + "</details>";
    $("#found").innerHTML = html;
    $("#addGo").disabled = !ready.length;
    $("#addGo").textContent = ready.length ? ready.length + "장 넣기" : "위 칸에 글을 붙여 넣으세요";
  }
  function put(list) {
    var err = STORE.add(cur, list);
    if (err === "full") return false;
    keep(err);
    STORE.now(cur, today);
    build(); render();
    return true;
  }
  function putPaste() {
    var n = ready.length;
    if (!put(ready)) { $("#found").innerHTML = '<p class="warn" aria-live="assertive">저장할 자리가 모자라서 넣지 못했어요. 끝난 시험을 지우고 다시 넣어 주세요.</p>'; return; }
    if (fromMail) STORE.save("inbox", null);
    $("#paste").value = "";
    shut("add");
    added(n);
    render();
  }
  function added(n) {
    var m = some(sheet, function (x) { return !x.done; });
    say(n + "장을 넣었어요. " + (m ? "오늘 볼 것은 " + m + "장이에요." : "오늘 볼 것은 다 봤어요."));
    window.scrollTo(0, 0);
    focus("#subject");
  }
  /* 직접 쓴 카드의 잘못. 없으면 "" */
  function wrong(q, a, p) { return !q ? "문제를 써 주세요." : !a ? "답을 써 주세요." : READ.blocked(q + "\n" + a + "\n" + p) ? "전화번호, 메일 주소, 긴 번호는 카드에 넣지 마세요." : ""; }
  function putWrite() {
    var q = $("#wq").value.trim().replace(/\s*\n\s*/g, " "), a = $("#wa").value.trim(), p = $("#wp").value.trim();
    var bad = wrong(q, a, p) || (cur.cards.length >= LIMIT ? "한 시험에 " + LIMIT + "장까지 넣을 수 있어요." : "") || (put([{ q: q, a: a, p: p }]) ? "" : "저장할 자리가 모자라요. 끝난 시험을 지워 주세요.");
    $("#wSay").textContent = bad ? "" : "넣었어요. 이제 모두 " + cur.cards.length + "장이에요.";
    if (!warn("wWarn", bad)) return;
    $("#wq").value = $("#wa").value = "";
    $("#wq").focus();
  }
  /* 앱에 든 맞춤법 30장을 일주일 뒤 시험으로 만든다. 내 시험과 섞지 않는다 */
  function sample() {
    var e = { id: STORE.free(ids()), name: "맞춤법", day: today + 7, time: "", cards: [], torn: {} };
    if (!e.id) { openExams(); return; }
    exams.push(e);
    go(e);
    if (put(SPELL.map(function (s) { return { q: s[0].replace("_", "(\u2003\u2003)") + " ① " + s[1] + " ② " + s[2], a: "①②".charAt(s[3] - 1) + " " + s[s[3]] + "\n" + s[4], p: s[5] }; }))) say("맞춤법 시험을 따로 만들었어요. 오늘 볼 것은 " + sheet.length + "장이에요.");
    else { exams.pop(); go(choose()); keep("full"); }
  }

  /* 카드 보기 */
  function openList() { shown = 40; $("#find").value = ""; renderList(); show("list"); }
  function renderList() {
    var f = $("#find").value.trim().toLowerCase(), torn = Object.keys(cur.torn).length, no = /^\d+번?$/.test(f) ? parseInt(f, 10) : 0;
    var list = cur.cards.filter(function (c) { return !f || c.no === no || (c.q + " " + c.a + " " + c.p).toLowerCase().indexOf(f) >= 0; });
    if (no) list.sort(function (a, b) { return (b.no === no) - (a.no === no) || a.no - b.no; });
    $("#listTitle").textContent = "카드 " + cur.cards.length + "장";
    $("#find").hidden = $("#askCheck").hidden = !cur.cards.length;
    $("#cardRows").innerHTML = list.slice(0, shown).map(function (c) {
      return '<li><button type="button" class="row" data-card="' + c.no + '"><span class="no">' + c.no + "</span><span><strong>" + esc(c.q) + from(c.p) + '</strong><span class="a">' + esc(c.a) + '</span><span class="s">' + (c.first ? "맞음 " + c.hit + ", 틀림 " + c.miss : "아직 안 봄") + "</span></span></button></li>";
    }).join("");
    $("#listNone").hidden = list.length > 0 && !torn;
    $("#listNone").textContent = torn ? "카드 묶음 " + torn + "개를 읽지 못했어요. 지우지 않고 그대로 두었어요." : cur.cards.length ? "찾는 말이 든 카드가 없어요." : "아직 카드가 없어요.";
    $("#listMore").hidden = list.length <= shown;
    $("#listMore").textContent = Math.min(40, list.length - shown) + "장 더 보기";
  }
  function openFix(no) {
    var c = fixing = cur.cards.filter(function (x) { return x.no === no; })[0];
    if (!c) return;
    $("#fixTitle").textContent = no + "번 카드 고치기";
    $("#fq").value = c.q; $("#fa").value = c.a; $("#fp").value = c.p;
    $("#fixState").textContent = c.first ? "처음 본 날 " + date(c.first) + ", 마지막 본 날 " + date(c.last) + ". 고쳐도 본 기록은 남아요." : "아직 안 본 카드예요.";
    $("#fWarn").hidden = true;
    show("fix");
  }
  function saveFix() {
    var q = $("#fq").value.trim().replace(/\s*\n\s*/g, " "), a = $("#fa").value.trim(), p = $("#fp").value.trim();
    if (!warn("fWarn", wrong(q, a, p))) return;
    fixing.q = q; fixing.a = a; fixing.p = p;
    save(fixing); shut("fix"); renderList(); lists();
  }
  function dropCard() {
    var c = fixing;
    cur.cards.splice(cur.cards.indexOf(c), 1);
    keep(STORE.saveBox(cur, c.box) || STORE.saveExam(cur));
    STORE.now(cur, today);
    shut("fix"); fresh(); renderList();
  }
  function reset(e) {
    var boxes = {}, err = "";
    e.cards.forEach(function (c) { c.first = c.last = c.hit = c.miss = c.run = c.again = 0; c.ok = false; boxes[c.box] = 1; });
    Object.keys(boxes).forEach(function (k) { err = STORE.saveBox(e, +k) || err; });
    keep(err);
    STORE.now(e, today);
    shut("edit"); go(e); say("본 기록을 지웠어요. 카드는 그대로예요.");
  }
  function dropExam(e) {
    keep(STORE.drop(e));
    exams.splice(exams.indexOf(e), 1);
    shut("edit");
    go(choose());
    STORE.now(cur, today);
    say("시험을 지웠어요.");
  }

  /* 누르기 */
  var DO = {
    more: function () { set++; picks = []; render(); window.scrollTo(0, 0); focus("#subject"); },
    restart: function () { set = 0; picks = []; render(); window.scrollTo(0, 0); focus("#subject"); },
    home: function () { go(choose()); },
    again: function () { openHour(sheet.filter(function (x) { return !x.ok; }).map(function (x) { return x.c; })); },
    skim: function () { openHour(cur.cards.slice().sort(function (a, b) { return b.miss - a.miss || a.last - b.last || a.no - b.no; }), true); },
    pull: function () {
      PLAN.today(cur.cards, today, cur.day, ahead()).fresh.forEach(function (c) { sheet.push({ c: c, kind: "", done: false }); });
      page = Math.floor(first() / per()); render();
      $('.q[data-i="' + first() + '"]').scrollIntoView({ block: "center" });
      focus("[data-open]");
    },
    other: function () { var e = exams.filter(function (x) { return x !== cur && rest(x); }).sort(function (a, b) { return a.day - b.day; })[0]; STORE.now(e, today); go(e); },
    add: function () { openAdd(""); }, sample: sample, "new": function () { openEdit(null); }, edit: function () { openEdit(cur); }
  };
  var ON = {
    openExams: openExams, introGo: function () { openEdit(null); }, introSample: sample, newExam: function () { openEdit(null); },
    openAdd: function () { openAdd(""); }, openMail: function () { openAdd(STORE.inbox()); }, openList: openList, openEdit: function () { openEdit(cur); },
    prev: function () { move(-1); }, next: function () { move(1); },
    openHour: function () { openHour(); }, callGo: function () { openHour(); },
    hourOpen: function () { turn(true); focus("#hourBody"); }, hourX: function () { answer(false); }, hourO: function () { answer(true); },
    hourAgain: function () { queue = round.slice(); turn(false); focus("#hourOpen"); },
    addGo: putPaste, listMore: function () { shown += 40; renderList(); },
    dropCard: function () { sure("이 카드를 지울까요?", "본 기록도 함께 지워지고 되돌릴 수 없어요.", "카드 지우기", dropCard); },
    resetExam: function () { sure("본 기록을 지울까요?", "카드는 남고, 맞고 틀린 기록만 지워져요. 되돌릴 수 없어요.", "기록 지우기", function () { reset(editing); }); },
    dropExam: function () { sure("이 시험을 지울까요?", "카드 " + editing.cards.length + "장과 본 기록이 모두 지워지고 되돌릴 수 없어요.", "시험 지우기", function () { dropExam(editing); }); },
    sureYes: function () { var f = act; act = null; shut("sure"); f(); }, sureNo: function () { shut("sure"); }
  };
  function move(n) {
    page += n; lists();
    $(".deck").scrollIntoView({ block: "start" });
    focus($("[data-open]") ? "[data-open]" : "#subject");
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target, a = t.closest('a[href^="prompt:"]'), b = t.closest("button");
    /* 피클에게 가기 바로 전에 읽을 정보를 적는다 */
    if (a) { if (cur) keep(STORE.now(cur, today)); return; }
    if (!b) {
      if (t.nodeName === "DIALOG" && t.id !== "hour") {
        var r = t.getBoundingClientRect();
        if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) t.close();
      } else if (t.closest(".stem")) { b = t.closest(".q").querySelector(".peek"); if (b) { shownAt = ev.timeStamp; open(+b.getAttribute("data-open")); } }
      else if (t.closest("#hourBody") && !$("#hourOpen").hidden) { shownAt = ev.timeStamp; turn(true); }
      return;
    }
    var g = function (n) { return b.getAttribute("data-" + n); }, grading = g("yes") || g("no") || b.id === "hourX" || b.id === "hourO";
    /* 답을 연 자리에 채점 버튼이 나온다. 두 번 눌린 것은 채점으로 치지 않는다 */
    if (grading && ev.timeStamp - shownAt < 350) return;
    if (g("open") || b.id === "hourOpen") shownAt = ev.timeStamp;
    if (ON[b.id]) ON[b.id]();
    else if (g("do")) DO[g("do")]();
    else if (g("pick")) pick(+g("pick"), +g("n"));
    else if (g("open")) open(+g("open"));
    else if (g("yes")) mark(+g("yes"), true);
    else if (g("no")) mark(+g("no"), false);
    else if (g("swap")) mark(+g("swap"), !sheet[+g("swap")].ok);
    else if (g("close")) shut(g("close"));
    else if (g("way")) way(g("way"));
    else if (g("card")) openFix(+g("card"));
    else if (g("exam")) { var e = find(+g("exam")); shut("exams"); if (e) STORE.now(e, today); go(e); }
    else if (g("in") || g("step")) { $("#exDay").value = PLAN.str(g("in") ? today + +g("in") : Math.max(today, (exDay() || today) + +g("step"))); daySay(); }
  });
  $("#exDay").addEventListener("input", daySay);
  $("#exDay").addEventListener("change", daySay);
  var wait = 0;
  $("#paste").addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(parse, 120); });
  $("#find").addEventListener("input", function () { shown = 40; renderList(); });
  $("#editForm").addEventListener("submit", function (ev) { ev.preventDefault(); saveExam(); });
  $("#wayWrite").addEventListener("submit", function (ev) { ev.preventDefault(); putWrite(); });
  $("#fixForm").addEventListener("submit", function (ev) { ev.preventDefault(); saveFix(); });
  $("#hour").addEventListener("close", function () { if (cur) { var p = page; if (late) newday(); else fresh(); if (first() < 0) page = Math.min(p, pages() - 1); lists(); } });

  /* 20초마다, 그리고 돌아올 때마다(came) 날짜와 저장값이 바뀌었는지 본다.
     보는 중에 자정이 지나면 열어 둔 답을 채점한 다음에 시험지를 바꾼다 */
  function tick(came) {
    var ended = cur && over(cur), t = clock(), moved = t !== today;
    today = t;
    if (!cur) { if (moved) head(); return; }
    if (moved && !came && ($("#hour").open || some(sheet, function (x) { return x.open; }))) { late = true; head(); plan(); }
    else if (moved || (came && late)) newday();
    else if (over(cur) !== ended) { shut("hour"); fresh(); }
    else call();
    if ($("#hour").open) remain();
  }
  function back() {
    if (document.visibilityState === "hidden") return;
    if (STORE.changed()) {
      var id = cur ? cur.id : 0, no = function (c) { return cur.cards.filter(function (x) { return x.no === c.no; })[0]; };
      exams = STORE.all();
      cur = find(id) || (id || !picks.length ? choose() : null);
      if (cur && $("#hour").open) { queue = queue.map(no).filter(Boolean); round = round.map(no).filter(Boolean); turn(false); }
      fresh();
    }
    tick(true);
  }
  /* 아이폰은 이것이 있어야 누르는 동안의 모양(:active)이 보인다 */
  document.addEventListener("touchstart", function () {}, { passive: true });
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("focus", back);
  window.addEventListener("storage", back);
  window.addEventListener("resize", head);
  setInterval(function () { tick(false); }, 20000);

  /* 피클에게 넘기는 부탁은 화면에도 그대로 보여 준다 */
  $("#howText").textContent = STORE.HOW;
  $("#remindText").textContent = STORE.REMIND;
  today = clock();
  cur = choose();
  build();
  render();
})();
