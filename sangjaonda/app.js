/* 상자온다: 화면 동작
   규칙 1. prompt: 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다.
   규칙 2. 피클에게 넘길 내용은 localStorage에 한글 이름으로 적고, 링크 문장이 그 값을 읽게 한다.
   규칙 3. 앱을 열기만 해서는 저장값을 바꾸지 않는다. */
(function () {
  "use strict";
  var MAX = 60;
  var NOSAVE = "이 화면에서는 저장할 수 없어요. 피클 앱에서 열어 주세요.";
  var SAMPLE = { name: "겨울 이불", who: "예시 택배", no: ["1234", "5678", "9012"], end: "" };
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 저장 */
  function load(key) { try { var v = localStorage.getItem("sangja:" + key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem("sangja:" + key);
      else localStorage.setItem("sangja:" + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* 저장값과 화면에서 쓰는 값을 서로 바꾼다. 읽지 못하는 값은 건너뛰고 나머지를 보여 준다 */
  function word(v) { return typeof v === "string" ? v : ""; }
  function unpack(o, id) {
    if (!o || typeof o !== "object") return null;
    var b = {
      id: id, name: word(o["물건"]), who: word(o["택배사"]), end: word(o["송장 끝자리"]),
      no: Array.isArray(o["송장"]) && o["송장"].every(function (x) { return /^[0-9A-Z]{1,5}$/.test(x); }) ? o["송장"] : [],
      day: DAY.valid(o["도착 예정일"]) ? o["도착 예정일"] : "", got: o["상태"] === "받음",
      gotDay: word(o["받은 날"]), limit: word(o["반품 기한"]), fixed: o["기한 고침"] === true
    };
    if (b.got && !DAY.valid(b.gotDay)) return null;
    if (b.got && !DAY.valid(b.limit)) { b.limit = DAY.limit(b.gotDay); b.fixed = false; }
    return b;
  }
  function pack(b) {
    var o = { "물건": b.name, "택배사": b.who };
    if (b.no.length) o["송장"] = b.no;
    if (b.end) o["송장 끝자리"] = b.end;
    o["도착 예정일"] = b.day || "모름";
    o["상태"] = b.got ? "받음" : "오는 중";
    if (b.got) {
      o["받은 날"] = b.gotDay;
      o["반품 기한"] = b.limit;
      if (b.fixed) o["기한 고침"] = true;
      else if (DAY.legal(b.limit) !== b.limit) o["법으로 세면"] = DAY.legal(b.limit);
    }
    return o;
  }
  function boxes() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var m = /^sangja:box:(\d{1,6})$/.exec(localStorage.key(i) || ""), b = m && unpack(load("box:" + m[1]), +m[1]);
        if (b) out.push(b);
      }
    } catch (e) { return []; }
    return out.sort(function (a, b) { return a.id - b.id; });
  }
  function find(id) { return unpack(load("box:" + id), +id); }
  function put(b) { return save("box:" + b.id, pack(b)); }
  function pick(b) {
    var o = pack(b), n = b.day ? -DAY.left(b.day) : 0;
    o["고른 날"] = DAY.today();
    if (!b.got && n > 0) o["며칠 늦음"] = n;
    return save("now", o);
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function tail(b) { return b.end || (b.no.length ? SONG.last(b.no) : ""); }
  function title(b) { return b.name || (tail(b) ? "끝자리 " + tail(b) + " 상자" : "이름 없는 상자"); }
  function from(b) {
    var who = b.who === "모름" ? "택배사 모름" : esc(b.who), end = tail(b);
    return who + (end ? (who ? " " : "") + '<b class="mono">' + end + "</b>" : "");
  }
  /* 이름 길이에 맞는 글자 크기 */
  function size(s) {
    var w = 0;
    for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x1100 ? 1 : s.charAt(i) === " " ? .3 : .62;
    return w <= 4.5 ? "n1" : w <= 6.4 ? "n2" : w <= 12 ? "n3" : "n4";
  }
  function due(b) {
    var legal = b.fixed ? b.limit : DAY.legal(b.limit), left = DAY.left(b.limit), law = DAY.left(legal);
    return { left: left, law: law, legal: legal, state: left > 0 ? "left" : left === 0 ? "today" : law >= 0 ? "extra" : "over" };
  }
  function dday(d) {
    if (d.state === "over") return "지남";
    var n = d.state === "extra" ? d.law : d.left;
    return n ? "D-" + n : "오늘까지";
  }

  /* 송장 한 장 */
  function face(b) {
    var end = tail(b), who = b.who === "모름" ? "택배사 모름" : b.who, html = "";
    if (who || end) {
      html = '<dl class="cells"><div><dt>택배사</dt><dd>' + esc(who || "적지 않음") + "</dd>" + (b.no.length ? '<dd class="full mono">' + b.no.join(" ") + "</dd>" : "") + "</div>" +
        (end ? '<div><dt>송장 끝자리</dt><dd class="last mono">' + end + "</dd></div>" : "") + "</dl>";
    }
    return html + (b.no.length ? '<div class="bars" role="img" aria-label="송장 바코드">' + BARS.svg(b.no.join("")) + "</div>" : "");
  }
  function big(b, sample, print) {
    return '<article class="label big' + (sample ? " faded" : "") + (print ? " print" : "") + '"><p class="band">' + (sample ? "예시 송장" : "오늘 문 앞") + "<span>" + DAY.say(DAY.today()) + "</span></p>" +
      '<strong class="name ' + size(title(b)) + '">' + esc(title(b)) + "</strong>" + face(b) +
      '<div class="tear">' + (sample ? "<p>송장번호를 넣으면 이 자리에 내 상자가 보여요. 받은 뒤에는 반품 기한을 세어 드려요.</p>"
        : '<div class="two"><button type="button" class="btn" data-got="' + b.id + '">받았어요</button><button type="button" class="btn thin" data-open="' + b.id + '">자세히</button></div>') + "</div></article>";
  }
  function row(b, print) {
    return '<li class="row' + (print ? " print" : "") + '"><button type="button" data-open="' + b.id + '"><strong>' + esc(title(b)) + "</strong><small>" + from(b) + '</small></button><button type="button" class="btn" data-got="' + b.id + '" aria-label="' + esc(title(b)) + ' 받았어요">받았어요</button></li>';
  }
  function slot(next) {
    var dated = next.filter(function (b) { return b.day; });
    if (dated.length) return "<p>다음에 올 상자</p><strong>" + esc(title(dated[0])) + "</strong><p>" + DAY.say(dated[0].day) + (dated.length > 1 && dated[1].day === dated[0].day ? "에 다른 상자도 와요" : "") + "</p>";
    if (next.length) return "<p>날짜를 모르는 상자가 " + next.length + "개 있어요</p><strong>피클에게 물어보고 날짜를 골라 두세요</strong>";
    return "<p>오는 중인 상자가 없어요</p><strong>송장을 넣어 두면 오는 날 여기에 크게 보여요</strong>";
  }
  function when(k) {
    if (!k) return "<em><small>날짜</small> 몰라요</em>";
    var p = k.split("-"), n = DAY.left(k);
    return "<em><small>" + (p[0] === DAY.today().slice(0, 4) ? "" : p[0].slice(2) + "년 ") + +p[1] + "월" + (n < 3 ? " " + +p[2] + "일" : "") + "</small> " + (n < 3 ? DAY.near(k) : +p[2] + "일") + "</em>";
  }
  function stub(b) {
    var d = due(b), hot = d.state !== "over" && (d.state === "extra" || d.left <= 1), text = DAY.say(b.limit) + "까지";
    if (d.state === "extra") text = "7일은 지났지만 마지막 날이 " + DAY.off(b.limit) + "이라 법으로는 " + DAY.say(d.legal) + "까지예요";
    else if (d.state === "over") text = DAY.say(d.legal) + "에 끝났어요";
    else if (d.legal !== b.limit) text += ", 법으로는 " + DAY.say(d.legal) + "까지";
    return '<li><button type="button" class="pick" data-back="' + b.id + '"><em' + (hot ? ' class="hot"' : "") + ">" + dday(d) + "</em><span><strong>" + esc(title(b)) + "</strong><span>" + text + "</span></span></button></li>";
  }

  /* 알림 줄. 되돌릴 수 있으면 다음 행동 전까지 단추를 남긴다 */
  var undo = null;
  function tell(text, back) {
    undo = back || null;
    $("#note").hidden = !text;
    $("#noteText").textContent = text || "";
    $("#undo").hidden = !undo;
    if (text && document.activeElement === document.body) $("#title").focus({ preventScroll: true });
  }

  var drawn = "";
  function render(print) {
    var all = boxes(), t = drawn = DAY.today();
    var way = all.filter(function (b) { return !b.got; });
    var now = way.filter(function (b) { return b.day === t; });
    var late = way.filter(function (b) { return b.day && b.day < t; }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.id - b.id; });
    var next = way.filter(function (b) { return !b.day || b.day > t; }).sort(function (a, b) { return (a.day || "9") < (b.day || "9") ? -1 : (a.day || "9") > (b.day || "9") ? 1 : a.id - b.id; });
    var back = all.filter(function (b) { return b.got; }).map(function (b) { return { b: b, d: due(b) }; });
    var live = back.filter(function (x) { return x.d.state !== "over"; }).sort(function (x, y) { return Math.max(x.d.left, -1) - Math.max(y.d.left, -1) || x.d.law - y.d.law || x.b.id - y.b.id; });
    var over = back.filter(function (x) { return x.d.state === "over"; }).sort(function (x, y) { return y.d.law - x.d.law; });

    $("#title").textContent = !all.length ? "오늘 올 상자가 이렇게 보여요" : now.length ? "오늘 상자 " + now.length + "개가 와요" : "오늘 올 상자는 없어요";
    $("#today").innerHTML = !all.length ? big(SAMPLE, true) : now.length === 1 ? big(now[0], false, print === now[0].id)
      : now.length ? '<section class="label big many"><p class="band">오늘 문 앞<span>' + DAY.say(t) + "</span></p><ul>" + now.map(function (b) { return row(b, print === b.id); }).join("") + "</ul></section>"
      : '<div class="slot">' + slot(next) + "</div>";

    var soon = live.filter(function (x) { return x.d.left <= 1; });
    $("#soon").hidden = !soon.length;
    if (soon.length) {
      $("#soonDay").textContent = "반품 " + dday(soon[0].d);
      $("#soonText").textContent = title(soon[0].b) + (soon.length > 1 ? " 외 " + (soon.length - 1) + "개" : "");
      $("#soon").setAttribute("data-back", soon[0].b.id);
    }

    $("#late").hidden = !late.length;
    $("#lateTitle").textContent = "늦는 상자 " + late.length + "개";
    $("#lateList").innerHTML = late.map(function (b) {
      return "<li><strong>" + esc(title(b)) + "</strong><p>" + promise(b) + '</p><div class="two"><button type="button" class="btn thin" data-when="' + b.id + '" aria-label="' + esc(title(b)) + ' 받았어요">받았어요</button><button type="button" class="btn" data-open="' + b.id + '" aria-label="' + esc(title(b)) + ' 안 왔어요">안 왔어요</button></div></li>';
    }).join("");
    $("#askWhere").hidden = !way.length;

    $("#next").hidden = !next.length;
    $("#nextTitle").innerHTML = "오는 중<span>" + next.length + "개</span>";
    $("#nextList").innerHTML = next.map(function (b) { return '<li><button type="button" class="pick" data-open="' + b.id + '">' + when(b.day) + "<span><strong>" + esc(title(b)) + "</strong><span>" + from(b) + "</span></span></button></li>"; }).join("");

    $("#returns").hidden = !back.length;
    $("#returnsTitle").innerHTML = "반품 기한<span>" + (live.length ? live.length + "개" : "남은 것 없음") + "</span>";
    $("#returnsList").innerHTML = live.map(function (x) { return stub(x.b); }).join("");
    $("#over").hidden = !over.length;
    $("#overTitle").textContent = "기한 지난 상자 " + over.length + "개";
    $("#overList").innerHTML = over.map(function (x) { return stub(x.b); }).join("");
    $("#remindBox").hidden = !live.some(function (x) { return x.d.left > 1; });
  }
  function promise(b) {
    if (!b.day) return "언제 오는지 아직 몰라요.";
    var n = -DAY.left(b.day), at = DAY.near(b.day);
    return at + (/일$/.test(at) ? "에" : "") + " 오기로 했어요." + (n > 0 ? " " + (n === 1 ? "하루" : n + "일") + " 늦었어요." : "");
  }

  /* 날짜 고르는 단추 */
  function days(el, list, value) {
    $(el).innerHTML = list.map(function (x) { return '<button type="button" data-day="' + x[0] + '" aria-pressed="' + (x[0] === value) + '">' + x[1] + "</button>"; }).join("");
  }
  function ahead() { var t = DAY.today(); return [[t, "오늘"], [DAY.plus(t, 1), "내일"], [DAY.plus(t, 2), "모레"], ["none", "아직 몰라요"]]; }

  /* 송장 넣기와 고치기 */
  var form = null;
  function spaced(no) { return SONG.cut(no).join(" ") || no; }
  function openAdd(id) {
    var b = id ? find(id) : null;
    tell("");
    form = { id: b ? b.id : 0, no: b ? b.no.join("") : "", end: b ? b.end : "", carrier: b ? b.who : "", own: !!b, more: false, etc: false, day: b ? b.day || "none" : "", wrong: "", found: "" };
    $("#addTitle").textContent = b ? "번호와 물건 고치기" : "송장 넣기";
    $("#addSave").textContent = b ? "고치기" : "넣기";
    $("#no").value = form.no ? spaced(form.no) : "";
    $("#no").placeholder = form.end ? "끝자리 " + form.end : "";
    $("#what").value = b ? b.name : "";
    $("#etc").value = "";
    keys(false);
    renderWho();
    renderDays();
    $("#add").showModal();
    $("#addForm").scrollTop = 0;
  }
  function keys(letters) {
    $("#no").setAttribute("inputmode", letters ? "text" : "numeric");
    $("#abc").setAttribute("aria-pressed", letters ? "true" : "false");
    $("#abc").textContent = letters ? "숫자 자판" : "영문 자판";
  }
  function renderDays() {
    var list = ahead(), chip = list.some(function (x) { return x[0] === form.day; });
    days("#addDays", list, form.day);
    if (document.activeElement !== $("#addDate")) $("#addDate").value = form.day && !chip ? form.day : "";
    $("#addDate").classList.toggle("on", !!form.day && !chip);
    calm();
  }
  function hint(list) {
    var n = form.no.length;
    if (form.wrong === "phone") return "전화번호 같아요. 송장번호만 넣어 주세요.";
    if (form.wrong === "none") return "글에서 송장번호를 찾지 못했어요. 번호만 넣어 주세요.";
    if (form.wrong === "intl") return "국제우편 번호는 영문 2자리, 숫자 9자리, 영문 2자리예요. 다시 봐 주세요.";
    if (!n) return "택배 문자를 통째로 붙여 넣어도 돼요. 번호만 남기고 지워요.";
    if (n < 8) return n + "자리까지 넣었어요.";
    if (n > 16) return n + "자리예요. 너무 길어요. 송장번호만 남겨 주세요.";
    if (list[0] === SONG.INTL) return "국제우편 번호예요. 검증 숫자도 맞아요.";
    if (form.found) return "글에서 " + form.found + " 찾았어요. 맞는지 봐 주세요.";
    return list.length > 1 ? n + "자리는 여러 택배사가 써요. 문자나 상자에 적힌 곳을 고르세요." : n + "자리는 " + list[0] + "가 써요. 맞으면 고르세요.";
  }
  function renderWho() {
    var list = form.wrong ? [] : SONG.who(form.no), show = form.more ? SONG.names() : list.slice();
    if (list[0] === SONG.INTL && !form.carrier) form.carrier = SONG.INTL;
    if (form.carrier && form.carrier !== "모름" && show.indexOf(form.carrier) < 0) show.unshift(form.carrier);
    $("#noHint").textContent = hint(list);
    $("#askFind").hidden = !!form.id || !!form.no;
    $("#whoBox").hidden = !list.length;
    $("#who").innerHTML = show.map(function (n) { return '<button type="button" data-who="' + esc(n) + '" aria-pressed="' + (!form.etc && form.carrier === n) + '">' + esc(n) + "</button>"; }).join("") +
      (form.more ? '<button type="button" class="soft" id="whoEtc" aria-pressed="' + form.etc + '">직접 쓰기</button>' : '<button type="button" class="soft" id="whoMore">다른 택배사</button>') +
      '<button type="button" class="soft" data-who="모름" aria-pressed="' + (!form.etc && form.carrier === "모름") + '">모르겠어요</button>';
    $("#etcBox").hidden = !form.etc;
    calm();
  }
  /* 치는 동안에도 네 자리씩 띄운다. 중간을 고칠 때는 건드리지 않는다 */
  function live() {
    var el = $("#no"), v = el.value;
    if (!/^[\d -]+$/.test(v) || el.selectionStart !== v.length) return;
    v = v.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");
    if (v !== el.value) el.value = v;
  }
  function onNumber(e) {
    if (!e.isComposing) live();
    var t = DAY.today(), r = SONG.read($("#no").value, +t.slice(0, 4), DAY.num(t));
    form.found = "";
    if (r.from === "text" && r.no) {
      $("#no").value = spaced(r.no);
      form.found = r.carrier ? "번호와 택배사를" : "번호를";
      if (r.carrier) { form.carrier = r.carrier; form.own = true; form.etc = false; }
      if (r.day !== null) { form.day = DAY.plus(t, r.day); renderDays(); }
      if (r.name && !$("#what").value && !SONG.personal(r.name)) $("#what").value = r.name;
    }
    form.no = r.no;
    form.wrong = r.wrong;
    /* 후보에서 고른 택배사는 자릿수가 바뀌어 후보에서 빠지면 다시 고르게 한다 */
    if (form.carrier && !form.own && form.carrier !== "모름" && SONG.who(r.no).indexOf(form.carrier) < 0) form.carrier = "";
    renderWho();
  }
  /* 안내는 틀린 칸 바로 아래에 보여 준다. 묶음이면 제목 아래다 */
  var UNDER = { "#who button": "#whoBox legend", "#addDays button": "#dayBox legend" };
  function warn(text, el) {
    var w = $("#addWarn");
    if (el) $(UNDER[el] || el).insertAdjacentElement("afterend", w); else $("#addForm").appendChild(w);
    w.textContent = text;
    w.hidden = false;
    $("#noHint").hidden = el === "#no";
    if (el) $(el).focus({ preventScroll: true });
    var f = $("#addForm");
    f.scrollTop += w.getBoundingClientRect().top - f.getBoundingClientRect().top - f.clientHeight / 3;
  }
  function calm() { $("#addWarn").hidden = true; $("#noHint").hidden = false; }
  function submit() {
    var no = form.no, name = $("#what").value.trim().replace(/\s+/g, " "), who = form.etc ? $("#etc").value.trim() : form.carrier;
    if (form.wrong || (no && !SONG.who(no).length)) return warn(form.wrong ? hint([]) : "송장번호는 8자리에서 16자리예요. 번호를 다시 봐 주세요.", "#no");
    if (!no && !name && !form.end) return warn("송장번호나 물건 이름 중 하나는 넣어 주세요.", "#no");
    if (no && !who) return warn("택배사를 고르세요. 모르면 ‘모르겠어요’를 누르세요.", form.etc ? "#etc" : "#who button");
    if (SONG.personal(name)) return warn("주소, 전화번호, 긴 번호는 적지 마세요. 물건 이름만 적어 주세요.", "#what");
    if (SONG.personal(who)) return warn("택배사 이름만 적어 주세요.", "#etc");
    if (!form.day) return warn("언제 오는지 고르세요. 모르면 ‘아직 몰라요’를 누르세요.", "#addDays button");
    var all = boxes(), old = form.id ? find(form.id) : null, parts = no ? SONG.cut(no) : [], end = no ? SONG.last(parts) : form.end;
    var same = all.filter(function (b) { return b.id !== form.id && no && tail(b) === end && (b.no.length && SONG.KEEP_ALL ? b.no.join("") === no : b.who === who); })[0];
    if (same) return warn("이미 넣은 송장이에요. ‘" + title(same) + "’ 상자를 봐 주세요.", "#no");
    if (!old && all.length >= MAX) return warn("상자가 " + MAX + "개예요. 기한 지난 상자를 빼고 넣어 주세요.");
    var b = old || { id: all.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1, got: false, gotDay: "", limit: "", fixed: false };
    b.name = name;
    b.who = no || form.end ? who : "";
    b.no = SONG.KEEP_ALL ? parts : [];
    b.end = SONG.KEEP_ALL && parts.length ? "" : end;
    b.day = form.day === "none" ? "" : form.day;
    if (!put(b)) return warn(NOSAVE);
    $("#add").close();
    render(old ? 0 : b.id);
    tell(old ? "고쳤어요." : !b.day ? "넣었어요. 도착 예정일을 알면 고쳐 주세요." : DAY.left(b.day) > 0 ? "넣었어요. " + DAY.say(b.day) + "에 크게 보여요." : "넣었어요.");
    window.scrollTo(0, 0);
  }

  /* 상자 하나 보기 */
  var open = 0;
  function openBox(id) {
    var b = find(id);
    if (!b) return render();
    var late = !!b.day && DAY.left(b.day) < 0;
    open = b.id;
    tell("");
    pick(b);
    $("#boxName").textContent = title(b);
    $("#boxWhen").textContent = promise(b);
    $("#boxLabel").innerHTML = face(b);
    days("#boxDays", ahead(), b.day || "none");
    $("#boxDate").value = "";
    $("#boxSave").hidden = true;
    $("#askLate").hidden = $("#boxNote").hidden = !late;
    $("#boxGot").classList.toggle("thin", late);
    $("#box").showModal();
    $("#boxBody").scrollTop = 0;
  }
  function moveDay(k) {
    var b = find(open), old = b && pack(b), day = k === "none" ? "" : k;
    if (!b || !DAY.valid(k) && k !== "none") return;
    if (b.day === day) return $("#box").close();
    b.day = day;
    if (!put(b)) { $("#boxWhen").textContent = NOSAVE; return; }
    $("#box").close();
    render();
    tell("‘" + title(b) + "’ 날짜를 " + (day ? DAY.say(day) + "로" : "모름으로") + " 고쳤어요.", function () { return save("box:" + b.id, old); });
  }

  /* 받았어요 */
  var busy = false;
  function openGot(id) {
    var t = DAY.today();
    open = +id;
    tell("");
    days("#gotDays", [[t, "오늘"], [DAY.plus(t, -1), "어제"], [DAY.plus(t, -2), "그제"]], "");
    $("#gotDate").value = "";
    $("#gotDate").max = t;
    $("#gotSave").hidden = true;
    $("#got").showModal();
  }
  function receive(id, day, el) {
    var b = find(id), old = b && pack(b);
    if (busy || !b || !DAY.valid(day) || DAY.left(day) > 0) return;
    b.got = true;
    b.gotDay = day;
    b.limit = DAY.limit(day);
    b.fixed = false;
    if (!put(b)) return tell(NOSAVE);
    var done = function () {
      var d = due(b);
      busy = false;
      render();
      tell("받았어요. " + (d.state === "over" ? "반품 기한은 " + DAY.say(d.legal) + "에 끝났어요." : "반품하려면 " + DAY.say(b.limit) + "까지 가게에 알리세요."), function () { return save("box:" + b.id, old); });
    };
    if (el && !matchMedia("(prefers-reduced-motion: reduce)").matches) { busy = true; el.classList.remove("print"); el.classList.add("torn"); setTimeout(done, 230); } else done();
  }

  /* 반품 기한 */
  function openBack(id) {
    if (!find(id)) return render();
    open = +id;
    tell("");
    renderBack();
    $$("#back details").forEach(function (d) { d.open = false; });
    $("#back").showModal();
    $("#backBody").scrollTop = 0;
  }
  function renderBack() {
    var b = find(open), d = due(b), off = DAY.off(b.limit);
    pick(b);
    $("#backName").textContent = title(b);
    $("#backDay").textContent = dday(d);
    $("#backDay").classList.toggle("word", !/^D/.test(dday(d)));
    $("#backSay").textContent = d.state === "over" ? DAY.say(d.legal) + "에 끝났어요. 광고와 다른 물건이면 아래 ‘기한이 더 긴 때’를 보세요."
      : (d.state === "extra" ? DAY.say(d.legal) : DAY.say(b.limit)) + "까지 가게에 반품하겠다고 알리세요.";
    $("#backLaw").hidden = d.legal === b.limit || d.state === "over";
    $("#backLaw").textContent = d.state === "extra" ? "7일째 날은 " + DAY.say(b.limit) + "이었어요. 쉬는 날이라 법으로는 그다음 평일까지예요. 가게가 안 된다고 하면 민법 제161조를 말하세요."
      : "이날이 " + off + "이라 법으로는 " + DAY.say(d.legal) + "까지예요. 가게와 다투지 않게 먼저 알리는 편이 좋아요.";
    $("#backGot").value = b.gotDay;
    $("#backGot").max = DAY.today();
    $("#backLimit").value = b.limit;
    $("#backLimit").min = b.gotDay;
    $("#backReset").hidden = !b.fixed;
    $("#backWarn").hidden = true;
  }
  function changeBack(key, k) {
    var b = find(open), bad = "";
    if (!b || !k) return renderBack();
    if (!DAY.valid(k)) bad = "날짜를 다시 골라 주세요.";
    else if (key === "gotDay" && DAY.left(k) > 0) bad = "받은 날은 오늘보다 뒤일 수 없어요.";
    else if (key === "limit" && k < b.gotDay) bad = "반품 기한은 받은 날보다 앞일 수 없어요.";
    if (!bad) {
      b[key] = k;
      if (key === "limit") b.fixed = k !== DAY.limit(b.gotDay);
      else if (!b.fixed) b.limit = DAY.limit(k);
      else if (b.limit < k) { b.limit = DAY.limit(k); b.fixed = false; }
      if (!put(b)) bad = NOSAVE;
    }
    if (!bad) { renderBack(); render(); return; }
    $("#backWarn").textContent = bad;
    $("#backWarn").hidden = false;
  }

  /* 빼기 전에 묻는 창 */
  var onYes = null;
  function sure(head, text, run) {
    $("#sureTitle").textContent = head;
    $("#sureText").textContent = text;
    onYes = run;
    $("#sure").showModal();
  }
  function drop(ids, text) {
    var old = ids.map(function (id) { return [id, load("box:" + id)]; });
    var ok = ids.every(function (id) { return save("box:" + id, null); });
    if (ok) save("now", null);
    $$("dialog[open]").forEach(function (d) { d.close(); });
    render();
    tell(ok ? text : NOSAVE, ok && function () { return old.every(function (x) { return save("box:" + x[0], x[1]); }); });
  }
  function dropOne() {
    var b = find(open);
    if (b) sure("보드에서 뺄까요?", "‘" + title(b) + "’ 상자가 목록에서 사라져요.", function () { drop([b.id], "‘" + title(b) + "’ 상자를 뺐어요."); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a");
    if (!b) return;
    var get = function (n) { return b.getAttribute(n); }, has = function (n) { return b.hasAttribute(n); };
    if (has("data-close")) return $("#" + get("data-close")).close();
    if (has("data-got")) return receive(get("data-got"), DAY.today(), b.closest(".row, .label"));
    if (has("data-when")) return openGot(get("data-when"));
    if (has("data-open")) return openBox(get("data-open"));
    if (has("data-back")) return openBack(get("data-back"));
    if (has("data-day")) {
      var k = get("data-day"), at = b.parentNode.id;
      if (at === "addDays") { form.day = k; renderDays(); $('#addDays [data-day="' + k + '"]').focus({ preventScroll: true }); }
      else if (at === "boxDays") moveDay(k);
      else { $("#got").close(); if ($("#box").open) $("#box").close(); receive(open, k); }
      return;
    }
    if (has("data-who")) {
      form.carrier = get("data-who");
      form.own = form.more;
      form.etc = false;
      renderWho();
      $$("#who button").forEach(function (x) { if (x.getAttribute("data-who") === form.carrier) x.focus({ preventScroll: true }); });
      return;
    }
    switch (b.id) {
      case "addOpen": openAdd(0); break;
      case "abc": keys(get("aria-pressed") !== "true"); $("#no").focus(); break;
      case "whoMore": form.more = true; renderWho(); $("#who button").focus({ preventScroll: true }); break;
      case "whoEtc": form.etc = true; form.own = true; renderWho(); $("#etc").focus(); break;
      case "undo": var run = undo; if (run && run()) { render(); tell("되돌렸어요."); } else tell(NOSAVE); break;
      case "boxGot": openGot(open); break;
      case "boxSave": moveDay($("#boxDate").value); break;
      case "boxEdit": $("#box").close(); openAdd(open); break;
      case "gotSave": var day = $("#gotDate").value; $("#got").close(); if ($("#box").open) $("#box").close(); receive(open, day); break;
      case "backReset": changeBack("limit", DAY.limit(find(open).gotDay)); $("#backLimit").focus({ preventScroll: true }); break;
      case "backUndo":
        var x = find(open);
        x.got = x.fixed = false;
        x.gotDay = x.limit = "";
        if (put(x)) { $("#back").close(); render(); tell("‘" + title(x) + "’ 상자를 오는 중으로 돌려놓았어요."); }
        else { $("#backWarn").textContent = NOSAVE; $("#backWarn").hidden = false; }
        break;
      case "boxDrop": case "backDrop": dropOne(); break;
      case "overDrop":
        var ids = boxes().filter(function (y) { return y.got && due(y).state === "over"; }).map(function (y) { return y.id; });
        sure("지난 상자를 모두 뺄까요?", "반품 기한이 끝난 상자 " + ids.length + "개가 사라져요.", function () { drop(ids, "지난 상자 " + ids.length + "개를 뺐어요."); });
        break;
      case "askLate": case "askBack": var y = find(open); if (y) pick(y); break;
      case "sureYes": var go = onYes; $("#sure").close(); if (go) go(); break;
      case "sureNo": $("#sure").close(); break;
    }
  });

  $("#no").addEventListener("input", onNumber);
  $("#what").addEventListener("input", calm);
  $("#etc").addEventListener("input", calm);
  $("#no").addEventListener("blur", function () { if (form && form.no && !form.wrong && SONG.who(form.no).length) $("#no").value = spaced(form.no); });
  $("#addForm").addEventListener("submit", function (e) { e.preventDefault(); submit(); });
  $("#addForm").addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    if (e.target.id === "no") ($("#whoBox").hidden ? $("#what") : $("#who button")).focus(); else e.target.blur();
  });
  $("#addDate").addEventListener("change", function () { if (DAY.valid(this.value)) { form.day = this.value; renderDays(); } });
  $("#addDate").addEventListener("blur", function () { if (form) renderDays(); });
  $("#boxDate").addEventListener("change", function () { $("#boxSave").hidden = !DAY.valid(this.value); });
  $("#gotDate").addEventListener("change", function () { $("#gotSave").hidden = !DAY.valid(this.value) || DAY.left(this.value) > 0; });
  $("#backGot").addEventListener("change", function () { changeBack("gotDay", this.value); });
  $("#backLimit").addEventListener("change", function () { changeBack("limit", this.value); });

  /* 창 바깥을 누르면 맨 위 창 하나만 닫는다. Escape는 브라우저가 같은 순서로 닫는다 */
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      var r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  });
  $("#sure").addEventListener("close", function () { onYes = null; });

  /* 피클 채팅에서 돌아오거나 날이 바뀌었을 때 다시 그린다.
     창을 열어 둔 채 날이 바뀌면 어제 날짜로 고칠 수 있으므로, 적던 송장만 남기고 창을 닫는다 */
  function again() {
    if (document.hidden || busy) return;
    if ($("dialog[open]")) {
      if (drawn === DAY.today()) return;
      if ($("#add").open) renderDays(); else $$("dialog[open]").forEach(function (d) { d.close(); });
    }
    render();
  }
  setInterval(function () { if (drawn !== DAY.today()) again(); }, 60000);
  document.addEventListener("visibilitychange", again);
  window.addEventListener("pageshow", again);
  window.addEventListener("focus", again);
  window.addEventListener("storage", again);

  render();
})();
