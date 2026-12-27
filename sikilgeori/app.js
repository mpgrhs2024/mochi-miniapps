/* 시킬거리 v2: 화면 동작
   규칙 1. prompt: 링크의 href는 절대 바꾸지 않는다. 보이기와 숨기기만 한다.
   규칙 2. 빈칸 내용은 localStorage에 적고, 피클이 그 값을 읽게 한다.
   규칙 3. 저장 이름(sikil:now, sikil:slot:1~6, sikil:log:연-월)은 v1과 같다. */
(function () {
  "use strict";

  var CALL_LINE = "밤 9시부터 아침 9시 사이에는 전화하지 말고 아침에 걸어 줘.";
  var SAFE_LINE = "전화, 예약, 결제, 발송은 하기 전에 나에게 먼저 확인해 줘.";
  var SLOT_COUNT = 6;
  var CHECK = '<svg viewBox="0 0 26 24" aria-hidden="true"><path d="M3 12.6C5.2 14.4 7.2 17 8.8 20.4 12.2 12 17 6.2 23.4 2.6"/></svg>';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 저장 */
  function load(key, fallback) {
    try {
      var v = localStorage.getItem("sikil:" + key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem("sikil:" + key);
      else localStorage.setItem("sikil:" + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* 날짜: 저장은 연-월과 일 숫자만 */
  function now() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: "일월화수목금토".charAt(d.getDay()) };
  }
  function month(back) {
    var t = now(), y = t.y, m = t.m;
    if (back) { m -= 1; if (!m) { m = 12; y -= 1; } }
    return { y: y, m: m, key: "log:" + y + "-" + (m < 10 ? "0" + m : m) };
  }

  function card(id) { return CARDS.filter(function (c) { return c.id === id; })[0]; }
  function group(id) { return GROUPS.filter(function (g) { return g[0] === id.charAt(0); })[0]; }
  function shown(c) { return !ONLY_CHECKED || !!CHECKED[c.id]; }
  function slot(n) { var s = load("slot:" + n, null); return s && card(s.id) ? s : null; }
  function slotTitle(s) { return s["이름"] || card(s.id).t; }

  /* 적으면 안 되는 값: 13자리 이상 번호, 전화번호, 메일 주소 */
  function blocked(text) {
    if (/\d{13,}/.test(text.replace(/[\s.-]/g, ""))) return "긴 번호는 여기에 적지 마세요.";
    if (/0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}/.test(text)) return "전화번호 대신 가게 이름과 동네를 적어 주세요.";
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text)) return "메일 주소는 채팅에서 알려 주세요.";
    return "";
  }

  /* 부탁 문장 만들기. [글, 내가 쓴 것] 줄 목록을 돌려준다 */
  function compose(c, values) {
    var lines = [[c.ask, ""]], empty = [];
    c.f.forEach(function (f, i) {
      var v = (values[i] || "").trim();
      if (v) lines.push([f[0] + ": ", v]); else empty.push(f[0]);
    });
    if (empty.length) lines.push(["시작하기 전에 나에게 물어봐 줘: " + empty.join(", "), ""]);
    if (c.tail) lines.push([c.tail, ""]);
    if (c.call) lines.push([CALL_LINE, ""]);
    lines.push([SAFE_LINE, ""]);
    return lines;
  }
  function plain(lines) { return lines.map(function (l) { return l[0] + l[1]; }).join("\n"); }

  /* 찾기: 자모로 풀어 견주면 '환부'까지만 쳐도 '환불'이 나온다 */
  function jamo(s) { return s.toLowerCase().replace(/[\sㄱ-ㅎㅏ-ㅣ]/g, "").normalize("NFD"); }
  var hay = {};
  CARDS.forEach(function (c) { hay[c.id] = [c.t, group(c.id)[1]].concat(c.k.split(" ")).map(jamo).join("|"); });
  var gid = "", need = "";

  function renderList() {
    var used = {}, count = 0;
    load(month().key, []).forEach(function (r) { used[r.c] = 1; });
    $("#list").innerHTML = GROUPS.map(function (g) {
      if (gid && gid !== g[0]) return "";
      var rows = CARDS.filter(function (c) { return c.id.charAt(0) === g[0] && shown(c) && (!need || hay[c.id].indexOf(need) >= 0); });
      if (!rows.length) return "";
      count += rows.length;
      return '<section class="g"><h2 class="g-name' + (rows.length < 3 && g[1].length > 2 ? " tight" : "") + '">' + g[1] + '</h2><div class="rows">' + rows.map(function (c) {
        return '<button type="button" class="row' + (used[c.id] ? " used" : "") + '" data-open="' + c.id + '">' +
          '<span class="box">' + CHECK + '</span><span class="row-t">' + c.t +
          (used[c.id] ? '<span class="sr">, 이번 달에 맡겼어요</span>' : "") + "</span>" +
          (CHECKED[c.id] ? '<span class="stamp">확인</span>' : "") +
          '<span class="row-m">' + c.min + "분</span></button>";
      }).join("") + "</div></section>";
    }).join("");
    $("#cols").hidden = !count;
    $("#none").hidden = !!count;
    $("#none").textContent = count ? "" : "‘" + $("#q").value.trim() + "’에 맞는 심부름이 없어요. 다른 말로 찾거나 ‘전체’를 눌러 보세요.";
    $$("#chips button").forEach(function (b) {
      var id = b.getAttribute("data-g");
      b.setAttribute("aria-pressed", id === gid && !need ? "true" : "false");
      b.hidden = !!id && !CARDS.some(function (c) { return c.id.charAt(0) === id && shown(c); });
    });
    $("#qClear").hidden = !$("#q").value;
  }

  /* 단골 여섯 칸 */
  var editing = false;
  function renderSlots() {
    var filled = 0;
    for (var n = 1; n <= SLOT_COUNT; n++) {
      var s = slot(n), a = $("#slot" + n), fix = !!s && (editing || !READS_STATE);
      if (s) filled++;
      a.classList.toggle("empty", !s);
      a.setAttribute("tabindex", s && !fix ? "0" : "-1");
      a.setAttribute("aria-hidden", s && !fix ? "false" : "true");
      a.querySelector(".slot-t").textContent = s ? slotTitle(s) : "";
      a.querySelector(".slot-v").textContent = s ? (s["이름"] ? card(s.id).t : (s.v || []).filter(Boolean)[0] || "") : "";
      a.parentNode.classList.toggle("fix", fix);
      a.parentNode.querySelectorAll(".tools .sr").forEach(function (x) { x.textContent = s ? n + "번 " + slotTitle(s) + " " : ""; });
    }
    if (!filled) editing = false;
    $("#regular").hidden = !filled;
    $("#editSlots").textContent = editing ? "다 고쳤어요" : "고치기";
    $("#regularHint").textContent = editing ? "칸마다 고치거나 비울 수 있어요."
      : READS_STATE ? "누르면 적어 둔 그대로 피클에게 가요." : "고치기를 누르면 적어 둔 문장이 열려요.";
  }

  /* 이번 달 기록 */
  function hours(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h ? h + "시간" : "") + (h && m ? " " : "") + (m || !h ? m + "분" : "");
  }
  function sums(at) {
    var log = load(at.key, []).filter(function (r) { return card(r.c); });
    var done = log.filter(function (r) { return r.r === "o"; });
    var top = GROUPS.map(function (g) { return [g[1], log.filter(function (r) { return r.c.charAt(0) === g[0]; }).length]; })
      .filter(function (t) { return t[1]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
    return {
      year: at.y, month: at.m, log: log, count: log.length, done: done.length, top: top,
      time: hours(done.reduce(function (sum, r) { return sum + card(r.c).min; }, 0))
    };
  }
  function renderMonth() {
    var t = now(), s = sums(month());
    $("#date").textContent = t.m + "월 " + t.d + "일 " + t.w;
    $("#month").hidden = !s.count;
    if (!s.count) return;
    $("#monthTitle").textContent = t.m + "월에 맡긴 일 " + s.count;
    $("#monthSum").textContent = s.done ? "된 일 " + s.done + "개, 아낀 시간 약 " + s.time : "된 일은 여기에 쌓여요.";
    $("#monthRows").innerHTML = s.log.slice(-30).reverse().map(function (r) {
      var word = r.r === "o" ? "됨" : r.r === "x" ? "안 됨" : "진행 중";
      return "<li><span>" + r.d + "일</span><span>" + card(r.c).t + '</span><span class="' + (r.r === "o" ? "ok" : "") + '">' + word + "</span></li>";
    }).join("");
  }

  /* 맡긴 뒤 묻기 */
  function pending() {
    var keys = [month().key, month(1).key];
    for (var i = 0; i < keys.length; i++) {
      var log = load(keys[i], []);
      for (var j = log.length - 1; j >= 0; j--) if (!log[j].r && card(log[j].c)) return { key: keys[i], at: j, c: card(log[j].c) };
    }
    return null;
  }
  function renderAsked() {
    var p = pending();
    $("#asked").hidden = !p;
    if (p) $("#askedText").textContent = "‘" + p.c.t + "’ 잘 됐나요?";
  }
  function answer(result) {
    var p = pending();
    if (!p) return;
    var log = load(p.key, []);
    if (result === "-") log.splice(p.at, 1); else log[p.at].r = result;
    save(p.key, log.length ? log : null);
    renderAll();
  }
  function record(id) {
    var key = month().key, log = load(key, []);
    log.push({ c: id, d: now().d, r: "" });
    save(key, log.slice(-200));
  }

  function renderAll() {
    renderList(); renderSlots(); renderMonth(); renderAsked();
    $("#lead").hidden = !$("#regular").hidden || !$("#month").hidden;
  }

  /* 되묻는 창 */
  var ask = $("#ask"), onYes = null;
  function confirmFirst(title, body, yes, run) {
    $("#askTitle").textContent = title;
    $("#askBody").textContent = body;
    $("#askYes").textContent = yes;
    onYes = run;
    ask.showModal();
  }

  /* 주문서 창 */
  var sheet = $("#sheet"), open = null;

  function values() { return $$("#fields input").map(function (i) { return i.value; }); }

  function openCard(id, n) {
    var c = card(id), s = n ? slot(n) : null;
    if (!c) return;
    open = { c: c, slot: s ? n : 0 };
    $("#sheetTitle").textContent = c.t;
    $("#fields").innerHTML = c.f.map(function (f) {
      return '<label class="f"><span class="f-k">' + f[0] + '</span><input type="text" maxlength="60" autocomplete="off" enterkeyhint="next" placeholder="예: ' + f[1] + '"></label>';
    }).join("");
    $$("#fields input").forEach(function (el, i) { el.value = (s && s.v && s.v[i]) || ""; });
    $("#slotName").value = (s && s["이름"]) || "";
    $("#me").textContent = c.me;
    var k = CHECKED[c.id];
    $("#checked").hidden = !k;
    $("#checked").textContent = k ? "만든 사람이 " + k.d + "에 직접 시켜 봤어요. " + k.m + "분 걸렸어요." : "";
    $("#told").textContent = "";
    refresh();
    if (!sheet.open) sheet.showModal();
    $("#sheetBody").scrollTop = 0;
  }

  /* 빈칸이 바뀔 때마다 문장, 저장값, 보이는 버튼을 맞춘다 */
  function refresh() {
    if (!open) return;
    var c = open.c, v = values(), stop = "";
    v.concat($("#slotName").value).forEach(function (t) { stop = stop || blocked(t); });
    var typed = v.some(function (t) { return t.trim(); });
    var lines = compose(c, v), say = $("#say");
    say.textContent = typed ? "" : c.go;
    if (typed) lines.forEach(function (l, i) {
      if (i) say.appendChild(document.createTextNode("\n"));
      say.appendChild(document.createTextNode(l[0]));
      if (l[1]) {
        var pen = document.createElement("span");
        pen.className = "pen";
        pen.textContent = l[1];
        say.appendChild(pen);
      }
    });
    $("#warn").textContent = stop;
    $("#warn").hidden = !stop;
    var kept = !stop && save("now", { "심부름": c.t, "부탁": plain(lines) });

    /* 한 칸이라도 적었으면 저장값을 읽는 링크, 아니면 카드에 딸린 고정 링크.
       저장이 막힌 화면에서는 옛 저장값을 읽지 않도록 고정 링크를 쓴다 */
    var useNow = READS_STATE && typed && kept;
    $("#goNow").hidden = !useNow || !!stop;
    $$(".go[data-card]").forEach(function (a) {
      a.hidden = !!stop || useNow || a.getAttribute("data-card") !== c.id;
    });
    $("#goNote").textContent = !c.f.length || useNow ? "안 눌리면 피클 앱에서 열어 주세요."
      : typed ? "적은 내용은 문장을 골라 채팅에 붙여 넣어 주세요."
      : "빈칸은 피클이 채팅에서 물어봐요.";
    renderPick(!!stop);
  }

  /* 단골 칸 고르기: 어느 칸에 무엇이 있는지 이름까지 보여 준다 */
  function renderPick(off) {
    var full = 0;
    $$("#pick button").forEach(function (b, i) {
      var s = slot(i + 1);
      if (s) full++;
      b.classList.toggle("full", !!s);
      b.classList.toggle("here", open.slot === i + 1);
      b.disabled = off;
      b.lastChild.textContent = s ? slotTitle(s) : "비어 있음";
    });
    $("#pickTitle").textContent = open.slot ? "단골 " + open.slot + "번 칸 고치기" : "단골 칸에 넣기";
    $("#saveSlot").hidden = !open.slot;
    $("#saveSlot").disabled = off;
    $("#saveSlot").textContent = open.slot + "번 칸에 저장하기";
    $("#pickNote").textContent = open.slot ? "다른 칸을 누르면 그 칸에도 넣어요."
      : full === SLOT_COUNT ? "여섯 칸이 다 찼어요. 바꿀 칸을 고르세요."
      : "칸을 누르면 들어가요. 찬 칸은 바꿀지 먼저 물어봐요.";
  }
  function putSlot(n) {
    var v = values().map(function (t) { return t.trim(); }), name = $("#slotName").value.trim();
    var data = { "심부름": open.c.t, "부탁": plain(compose(open.c, v)), id: open.c.id, v: v };
    if (name) data["이름"] = name;
    if (!save("slot:" + n, data)) {
      $("#told").textContent = "이 화면에서는 저장할 수 없어요. 피클 앱에서 열어 주세요.";
      return;
    }
    $("#told").textContent = open.slot === n ? n + "번 칸을 고쳤어요." : "단골 " + n + "번 칸에 넣었어요.";
    open.slot = n;
    renderSlots();
    renderPick(false);
  }
  function choose(n) {
    var old = slot(n);
    if (!old || n === open.slot) return putSlot(n);
    confirmFirst(n + "번 칸을 바꿀까요?", "‘" + slotTitle(old) + "’ 자리에 ‘" + ($("#slotName").value.trim() || open.c.t) + "’ 심부름이 들어가요.", "바꾸기", function () { putSlot(n); });
  }
  function drop(n) {
    var s = slot(n);
    if (!s) return;
    confirmFirst(n + "번 칸을 비울까요?", "‘" + slotTitle(s) + "’ 심부름과 적어 둔 내용이 지워져요.", "비우기", function () {
      save("slot:" + n, null);
      renderAll();
      if (editing) $("#regularHint").textContent = n + "번 칸을 비웠어요.";
    });
  }

  /* 영수증 */
  var receipt = $("#receipt"), blobUrl = "", turn = 0;
  function openReceipt(back) {
    var at = month(back), other = month(back ? 0 : 1), d = sums(at), mine = ++turn;
    d.sample = !d.count;
    d.until = back ? "한 달 동안" : now().d + "일까지";
    if (d.sample) { d.count = 9; d.done = 8; d.time = "1시간 55분"; d.top = [["서류", 4], ["예약", 3], ["전화", 2]]; }
    $("#receiptTitle").textContent = at.m + "월 영수증";
    $("#receiptNote").textContent = d.sample ? "아직 맡긴 일이 없어서 예시를 보여 드려요. 심부름을 맡기면 내 기록으로 바뀌어요."
      : "됐다고 답한 심부름의 시간을 더한 어림값이에요.";
    $("#receiptImg").alt = (d.sample ? "예시 영수증. " : "") + at.y + "년 " + at.m + "월, 맡긴 일 " + d.count + "건, 된 일 " + d.done + "건, 아낀 시간 약 " + d.time;
    $("#receiptOther").hidden = !(back || load(other.key, []).length);
    $("#receiptOther").textContent = other.m + "월 영수증 보기";
    $("#receiptOther").setAttribute("data-back", back ? "0" : "1");
    $("#receiptSave").hidden = true;
    $("#receiptHelp").hidden = d.sample;
    if (!receipt.open) receipt.showModal();
    RECEIPT.ready().then(function () {
      if (mine !== turn || !receipt.open) return;
      var canvas = document.createElement("canvas");
      RECEIPT.draw(canvas, d);
      $("#receiptImg").src = canvas.toDataURL("image/png");
      if (d.sample) return;
      canvas.toBlob(function (blob) {
        if (!blob || mine !== turn) return;
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        blobUrl = URL.createObjectURL(blob);
        $("#receiptSave").href = blobUrl;
        $("#receiptSave").hidden = false;
      }, "image/png");
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("a, button");
    if (!b) return;
    var num = function (name) { return +b.getAttribute(name); };

    if (b.hasAttribute("data-open")) return openCard(b.getAttribute("data-open"));
    if (b.hasAttribute("data-res")) return answer(b.getAttribute("data-res"));
    if (b.hasAttribute("data-g")) { gid = b.getAttribute("data-g"); need = ""; $("#q").value = ""; return renderList(); }

    /* 링크는 막지 않는다. 피클이 여는 것과 별개로 기록만 남긴다 */
    if (b.classList.contains("slot")) { var s = slot(+b.id.slice(4)); if (s) record(s.id); return; }
    if (b.classList.contains("go")) { record(open.c.id); return; }

    if (b.hasAttribute("data-fix")) { var f = slot(num("data-fix")); if (f) openCard(f.id, num("data-fix")); return; }
    if (b.hasAttribute("data-drop")) return drop(num("data-drop"));
    if (b.hasAttribute("data-pick")) return choose(num("data-pick"));

    switch (b.id) {
      case "saveSlot": putSlot(open.slot); break;
      case "askYes": var run = onYes; ask.close(); if (run) run(); break;
      case "askNo": ask.close(); break;
      case "editSlots": editing = !editing; renderSlots(); break;
      case "closeSheet": sheet.close(); break;
      case "closeReceipt": receipt.close(); break;
      case "openReceipt": case "openReceipt2": openReceipt(0); break;
      case "receiptOther": openReceipt(num("data-back")); break;
      case "qClear": $("#q").value = ""; need = ""; renderList(); $("#q").focus(); break;
      case "pickText":
        var range = document.createRange(), sel = getSelection();
        range.selectNodeContents($("#say"));
        sel.removeAllRanges();
        sel.addRange(range);
        break;
    }
  });

  $("#q").addEventListener("input", function () { need = jamo(this.value); if (need) gid = ""; renderList(); });
  $("#fields").addEventListener("input", refresh);
  $("#slotName").addEventListener("input", refresh);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT") return;
    var all = $$("#fields input"), next = all[all.indexOf(e.target) + 1];
    e.preventDefault();
    if (all.indexOf(e.target) >= 0 && next) next.focus(); else e.target.blur();
  });

  /* 창 바깥을 누르면 맨 위 창 하나만 닫는다. Escape는 브라우저가 같은 순서로 닫는다 */
  [sheet, receipt, ask].forEach(function (d) {
    d.addEventListener("click", function (e) {
      var r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  });
  ask.addEventListener("close", function () { onYes = null; });
  sheet.addEventListener("close", function () {
    var id = open && !editing ? open.c.id : "";
    open = null;
    renderAll();
    var row = id && $('[data-open="' + id + '"]');
    if (row) row.focus({ preventScroll: true });
  });
  receipt.addEventListener("close", function () {
    turn++;
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = "";
    $("#receiptSave").removeAttribute("href");
    $("#receiptImg").removeAttribute("src");
  });

  /* 피클 채팅에서 돌아왔을 때 다시 그린다 */
  function back() { if (!document.hidden && !sheet.open && !receipt.open && !editing && document.activeElement !== $("#q")) renderAll(); }
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("focus", back);

  renderAll();
})();
