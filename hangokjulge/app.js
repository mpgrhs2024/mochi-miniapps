/* 한곡줄게: 화면 동작
   규칙 1. prompt: 링크의 href는 바꾸지 않는다. 문장에 들어갈 내용은 저장값으로 넘긴다.
   규칙 2. 누르거나 적을 때만 저장한다. 열 때는 읽기만 한다.
   규칙 3. 사람이 적은 글은 textContent로만 화면에 넣는다. */
(function () {
  "use strict";
  var T = Tape, DRAFT = "hangok:draft", ME = "hangok:me";
  var pickedMonth = "";   /* 사용자가 고른 달. 비어 있으면 이번 달 */
  var drawnDay = "";      /* 마지막으로 그린 날짜. 자정이 지났는지 볼 때 쓴다 */
  var edit = null;        /* 적는 중인 줄 { side, date, base, old, day } */
  var opened = null;      /* 펼쳐 본 곡 */
  var after = null;       /* 별명을 적은 뒤 이어서 할 일 */
  var LINE = "이 화면에서는 저장되지 않아요. 피클 앱에서 열어 주세요.";

  function $(id) { return document.getElementById(id); }
  function set(id, text) { $(id).textContent = text; }
  function show(id, on) { $(id).hidden = !on; }
  function say(text) { set("told", ""); setTimeout(function () { set("told", text); }, 60); }
  function warn(id, text) { set(id, text); show(id, !!text); }
  function monthName(m) { return +m.slice(5) + "월"; }
  function fullMonth(m) { return +m.slice(0, 4) + "년 " + monthName(m); }

  /* 이 기기에서 곡을 놓은 면. 내 곡을 놓은 뒤 상대 버튼을 잘못 누르지 않게 테두리만 남길 때 쓴다.
     둘을 한 기기에서 적으면 구분하지 않는다. 이 기기에만 남긴다(sessionStorage) */
  function mine(side) {
    var v = "";
    try {
      v = sessionStorage.getItem(ME) || "";
      if (side && v.indexOf(side) < 0) sessionStorage.setItem(ME, v += side);
    } catch (e) { /* 저장이 막힌 화면에서는 구분하지 않는다 */ }
    return v.length === 1 ? v : "";
  }

  /* 예시와 진짜 기록을 같은 모양으로 돌려준다 */
  function state() {
    var day = T.today(), names = T.names(), s = names ? { names: names, songs: T.songs() } : T.sample(day);
    s.real = !!names; s.day = day;
    s.months = T.months(s.songs, day);
    s.month = s.real && s.months.indexOf(pickedMonth) > -1 ? pickedMonth : T.month(day);
    s.list = T.inMonth(s.songs, s.month);
    /* 카드와 편지는 보고 있는 달로 만든다. 새 달의 첫 곡이 아직 없으면 지난달 것을 만든다 */
    s.tool = s.list.length ? s.month : s.songs.map(function (x) { return T.month(x.date); }).filter(function (m) { return m < s.month; }).pop() || "";
    s.toolList = T.inMonth(s.songs, s.tool);
    return s;
  }

  /* ---------- 앞면 ---------- */
  function when(s, song) {
    if (song.date === s.day) return "오늘의 한 곡, ";
    if (song.date === T.add(s.day, -1)) return "어제의 한 곡, ";
    return T.label(song.date) + "의 한 곡, ";
  }
  function fill(prefix, song) {
    var n = T.chars(song.song).length, box = $(prefix + "Name") || $(prefix + "Song");
    box.textContent = song.song;
    box.setAttribute("data-long", n > 60 ? 3 : n > 26 ? 2 : n > 13 ? 1 : 0);
    set(prefix + "Artist", song.artist); show(prefix + "Artist", !!song.artist);
    set(prefix + "Note", song.note); show(prefix + "Note", !!song.note);
    box.parentNode.setAttribute("data-side", song.side);
  }
  function renderFront(s, fresh) {
    var t = T.turn(s.songs, s.day), last = t.last, n = s.names, hero = $("hero"), solo, theirs;
    set("tapeTitle", T.title(n, s.month)); $("tapeTitle").setAttribute("data-long", T.chars(T.title(n, s.month)).length > 14 ? 1 : 0);
    hero.classList.remove("is-new");
    show("stamp", !s.real); show("start", !s.real); show("turn", s.real);
    show("hero", !!last); show("heroOpen", s.real && !!last);
    if (last) {
      set("heroMeta", when(s, last) + T.josa(n[last.side], "이", "가") + " 놓았어요");
      fill("hero", last);
      if (fresh) { void hero.offsetWidth; hero.classList.add("is-new"); }
    } else set("heroMeta", "아직 빈 속지예요");
    if (!s.real) return;

    solo = last && !T.count(s.songs, T.other(last.side));
    set("turnWho", t.main ? (last ? n[t.main] + " 차례예요" : "첫 곡을 놓아 주세요") : "오늘은 둘 다 놓았어요");
    set("turnSub", !last ? "누가 먼저 놓아도 좋아요."
      : !t.main ? "내일은 " + n[t.next] + " 차례예요."
      : solo ? T.josa(n[t.main], "을", "를") + " 아직 초대하지 않았다면 지금 초대해 주세요."
      : t.rest === 1 ? "어제는 빈 줄로 남았어요. 이어서 놓으면 돼요."
      : t.rest > 1 ? t.rest + "일은 빈 줄로 남았어요. 이어서 놓으면 돼요."
      : "알림은 가지 않으니, 곡을 놓았다면 한마디 해 주세요.");
    show("put", !!t.main); show("early", !!t.early); show("invite", !!solo);
    theirs = !!t.main && !!mine() && mine() !== t.main;
    $("put").classList.toggle("line", theirs); $("invite").classList.toggle("line", !theirs);
    if (t.main) { set("put", n[t.main] + "의 한 곡 놓기"); $("put").setAttribute("data-side", t.main); }
    if (t.early) { set("early", T.josa(n[t.early], "이", "가") + " 먼저 놓기"); $("early").setAttribute("data-side", t.early); }
  }

  /* ---------- 곡 목록 ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function row(s, song) {
    var li = el("li"), b = el("button", "row"), day = el("span", "day"), what = el("span", "what");
    b.type = "button"; b.setAttribute("data-side", song.side); b.setAttribute("data-song", song.date + ":" + song.side);
    b.disabled = !s.real;
    day.appendChild(el("b", "", +song.date.slice(8))); day.appendChild(document.createTextNode(T.week(song.date)));
    what.appendChild(el("span", "hide", s.names[song.side] + ", "));
    what.appendChild(el("b", "", song.song));
    if (song.artist) what.appendChild(el("i", "", song.artist));
    b.appendChild(day); b.appendChild(el("span", "face", song.side)); b.appendChild(what);
    li.appendChild(b);
    return li;
  }
  function renderIndex(s) {
    var box = $("rows"), n = s.names, at = s.months.indexOf(s.month), prev = s.months[at - 1], next = s.months[at + 1];
    set("listTitle", (s.month.slice(0, 4) === s.day.slice(0, 4) ? monthName(s.month) : fullMonth(s.month)) + " 곡 목록");
    set("listCount", s.list.length ? n.A + " " + T.count(s.list, "A") + "곡, " + n.B + " " + T.count(s.list, "B") + "곡" : "");
    box.textContent = "";
    T.lines(s.songs, s.month, s.day).forEach(function (x) {
      box.appendChild(x.song ? row(s, x) : el("li", "blank", x.from === x.to ? x.from + "일은 빈 줄" : x.from + "일부터 " + x.to + "일까지 빈 줄"));
    });
    show("rows", s.list.length > 0); show("empty", !s.list.length);
    set("empty", s.month === T.month(s.day) ? "이달의 첫 곡을 놓으면 여기에 한 줄씩 적혀요." : "이달은 빈 속지로 남았어요.");
    show("prev", s.real && !!prev); show("next", s.real && !!next);
    if (prev) set("prev", monthName(prev) + " 보기");
    if (next) set("next", monthName(next) + " 보기");
  }
  function renderFlap(s) {
    var has = s.toolList.length > 0, m = has ? monthName(s.tool) : monthName(s.month);
    set("flapTitle", s.real ? m + " 테이프로 할 수 있는 것" : "한 달이 지나면 남는 것");
    set("albumName", s.real ? m + " 속지 카드 만들기" : "예시 속지 카드 보기");
    show("openAlbum", has); show("openLetter", s.real && has);
  }
  function render(fresh) {
    var s = state();
    drawnDay = s.day;
    renderFront(s, fresh); renderIndex(s); renderFlap(s);
    return s;
  }

  /* ---------- 창 ---------- */
  function openBox(id) { var d = $(id), b = d.querySelector(".sheet-body"); if (!d.open) d.showModal(); if (b) b.scrollTop = 0; }
  function closeBox(id) { if ($(id).open) $(id).close(); }
  function anyOpen() { return !!document.querySelector("dialog[open]"); }

  /* ---------- 별명 ---------- */
  function askNames(then) {
    var n = T.names();
    after = then || null;
    $("nameA").value = n ? n.A : ""; $("nameB").value = n ? n.B : "";
    warn("namesWarn", ""); show("namesTry", !n); set("namesSave", n ? "별명 바꾸기" : "이 별명으로 시작하기");
    openBox("names"); $("nameA").focus();
  }
  function saveNames() {
    var a = T.clean($("nameA").value, 40), b = T.clean($("nameB").value, 40), then = after;
    var long = T.chars(a).length > T.MAX.name ? "nameA" : T.chars(b).length > T.MAX.name ? "nameB" : "";
    if (!a || !b) { warn("namesWarn", "두 사람의 별명을 모두 적어 주세요."); $(a ? "nameB" : "nameA").focus(); return; }
    if (T.bad(a) || T.bad(b)) { warn("namesWarn", T.josa(T.bad(a) || T.bad(b), "은", "는") + " 별명으로 쓸 수 없어요."); $(T.bad(a) ? "nameA" : "nameB").focus(); return; }
    if (long) { warn("namesWarn", "별명은 여덟 글자까지 쓸 수 있어요."); $(long).focus(); return; }
    if (a === b) { warn("namesWarn", "두 별명이 같으면 구분할 수 없어요. 하나를 바꿔 주세요."); $("nameB").focus(); return; }
    if (!T.save("names", { "A면": a, "B면": b })) { warn("namesWarn", LINE); return; }
    after = null; closeBox("names"); render();
    if (then) then();
  }

  /* ---------- 적기. 쓰다 만 글은 이 기기에만 남긴다(sessionStorage). 함께 쓰는 저장소에 두면 상대가 미리 본다 ---------- */
  function draft(value) {
    try {
      if (value === undefined) return JSON.parse(sessionStorage.getItem(DRAFT) || "null");
      if (value) sessionStorage.setItem(DRAFT, JSON.stringify(value)); else sessionStorage.removeItem(DRAFT);
    } catch (e) { /* 저장이 막힌 화면에서는 남기지 않는다 */ }
    return null;
  }
  function drawWhen() {
    var n = T.names(), day = T.today(), late = !edit.old && edit.date !== day;
    set("writeTitle", edit.side + "면, " + (edit.old ? T.josa(n[edit.side], "이", "가") + " 놓은 곡 고치기" : n[edit.side] + "의 한 곡"));
    set("writeWhen", T.label(edit.date));
    show("midnight", late);
    if (late) {
      set("midnightText", "자정이 지났어요. 이대로 놓으면 " + T.label(edit.date) + " 줄에 적혀요.");
      set("toToday", "오늘(" + +day.slice(8) + "일) 줄에 적기");
      show("toToday", !T.read(day, edit.side));
    }
  }
  function write(side, date) {
    var old = date ? T.read(date, side) : null, d = old ? null : draft(), day = date || T.today();
    if (!old && T.read(day, side)) { render(); return; }
    edit = { side: side, date: day, base: T.raw(T.songName(day, side)), old: old };
    if (!d || d.side !== side) d = { song: "", artist: "", note: "" };
    if (old) d = old;
    $("fSong").value = d.song; $("fArtist").value = d.artist; $("fNote").value = d.note;
    $("writeBody").setAttribute("data-side", side); $("writeSave").setAttribute("data-side", side);
    set("writeSave", old ? "고친 대로 적기" : "이 곡 놓기");
    warn("writeWarn", ""); show("clash", false); drawWhen();
    openBox("write");
    if (!old) $("fSong").focus();
  }
  function saveSong(force) {
    var v = { song: T.clean($("fSong").value, T.MAX.song), artist: T.clean($("fArtist").value, T.MAX.artist), note: T.clean($("fNote").value, T.MAX.note) };
    var label = { song: "곡 제목", artist: "가수", note: "쪽지" }, field = { song: "fSong", artist: "fArtist", note: "fNote" };
    var side = edit.side, date = edit.date, old = edit.old, key = T.songName(date, side), now, k, s;
    warn("writeWarn", ""); show("clash", false);
    if (!v.song) { warn("writeWarn", "곡 제목을 적어 주세요."); $("fSong").focus(); return; }
    for (k in v) if (T.bad(v[k])) { warn("writeWarn", label[k] + " 칸에 " + T.josa(T.bad(v[k]), "은", "는") + " 적을 수 없어요."); $(field[k]).focus(); return; }
    now = T.read(date, side);
    if (!force && now && T.raw(key) !== edit.base) {
      set("clashText", "그사이 이 줄에 다른 곡이 적혔어요: " + now.song);
      show("clash", true); $("clash").scrollIntoView({ block: "nearest" });
      return;
    }
    s = { date: date, side: side, song: v.song, artist: v.artist, note: v.note, time: old ? old.time : date === T.today() ? T.clock() : "23:59" };
    if (!T.put(s)) { warn("writeWarn", LINE); return; }
    if (old) forget(); else { draft(null); mine(side); pickedMonth = ""; }
    edit = null; closeBox("write");
    s = render(!old);
    say(old ? "고쳤어요." : "적었어요. " + $("turnWho").textContent + ".");
    if (!old) window.scrollTo(0, 0);
  }

  /* ---------- 곡 펼쳐 보기 ---------- */
  function openSong(date, side) {
    var song = T.read(date, side), n = T.names();
    if (!song || !n) { render(); return; }
    opened = song;
    set("songMeta", T.label(date) + ", " + T.josa(n[side], "이", "가") + " 놓은 곡");
    fill("song", song); warn("songWarn", "");
    tellNow();
    openBox("song");
  }
  /* 지우거나 고친 글이 피클에게 넘기려고 만든 사본에 남지 않게 한다. 사본은 다시 누를 때 새로 만든다 */
  function forget() { T.drop("now"); T.drop("letter"); }
  function tellNow() {
    var n = T.names();
    return !!opened && !!n && T.save("now", { "날": opened.date, "누가": n[opened.side], "곡": opened.song, "가수": opened.artist });
  }

  /* ---------- 그림 ---------- */
  function picture(title, file, alt, paint) {
    set("pictureTitle", title); show("pictureImg", false); show("pictureSave", false); set("pictureWait", "그리는 중이에요."); show("pictureWait", true);
    openBox("picture");
    Draw.ready().then(function () {
      var c = document.createElement("canvas"), url;
      paint(c); url = c.toDataURL("image/png");
      $("pictureImg").src = url; $("pictureImg").alt = alt;
      $("pictureSave").href = url; $("pictureSave").download = file;
      show("pictureWait", false); show("pictureImg", true); show("pictureSave", true);
    }).catch(function () { set("pictureWait", "그림을 만들지 못했어요. 창을 닫고 다시 눌러 주세요."); });
  }
  function album() {
    var s = state(), m = s.tool, n = s.names, list = s.toolList;
    if (!list.length) return;
    picture((s.real ? monthName(m) : "예시") + " 속지 카드", "hangokjulge-" + m + ".png",
      T.title(n, m) + " 속지 카드. " + n.A + " " + T.count(list, "A") + "곡, " + n.B + " " + T.count(list, "B") + "곡",
      function (c) { Draw.album(c, { title: T.title(n, m), month: fullMonth(m), names: n, songs: list, sample: !s.real }); });
  }
  function songCard() {
    var s = state(), n = s.names, o = opened, last = s.songs[s.songs.length - 1];
    if (!o || !s.real) return;
    closeBox("song");
    picture("한 곡 카드", "hangokjulge-song-" + o.date + ".png", T.label(o.date) + ", " + T.josa(n[o.side], "이", "가") + " 놓은 곡. " + o.song + (o.artist ? ", " + o.artist : ""),
      function (c) {
        Draw.single(c, { title: T.title(n, T.month(o.date)), when: T.label(o.date), who: T.josa(n[o.side], "이", "가") + " 놓은 곡", side: o.side, song: o.song, artist: o.artist, note: o.note,
          next: last && last.date === o.date && last.side === o.side ? "다음은 " + n[T.other(o.side)] + " 차례" : "" });
      });
  }

  /* ---------- 편지: 고른 달의 기록을 피클이 읽을 값 하나로 모은다 ---------- */
  function letter() {
    var s = state(), n = s.names, kept;
    if (!s.real || !s.toolList.length) return;
    kept = T.save("letter", { "달": fullMonth(s.tool), "A면": n.A, "B면": n.B, "곡 목록": s.toolList.map(function (x) {
      return { "날": x.date, "누가": n[x.side], "곡": x.song, "가수": x.artist, "쪽지": x.note };
    }) });
    set("letterTitle", monthName(s.tool) + " 기록으로 편지 쓰기");
    set("letterWhat", "피클에게 두 사람의 별명과 곡 " + s.toolList.length + "개의 제목, 가수, 쪽지를 넘겨요.");
    warn("letterWarn", kept ? "" : LINE); show("askLetter", kept);
    openBox("letter");
  }

  /* ---------- 누르기 ---------- */
  function on(id, fn) { $(id).addEventListener("click", fn); }
  on("begin", function () { askNames(function () { write("A"); }); });
  on("put", function () { write(this.getAttribute("data-side")); });
  on("early", function () { write(this.getAttribute("data-side")); });
  on("invite", function () { help(); });
  on("reload", function () { location.reload(); });
  on("heroOpen", function () { var l = T.songs().pop(); if (l) openSong(l.date, l.side); });
  on("prev", function () { move(-1); });
  on("next", function () { move(1); });
  on("openAlbum", album);
  on("openLetter", letter);
  on("openHelp", function () { help(); });
  on("rename", function () { closeBox("help"); askNames(); });
  on("songCard", songCard);
  on("songEdit", function () { var o = opened; closeBox("song"); if (o) write(o.side, o.date); });
  on("songDrop", function () {
    set("sureText", "‘" + T.chars(opened.song).slice(0, 40).join("") + (T.chars(opened.song).length > 40 ? "…" : "") + "’을 속지에서 지워요. 되돌릴 수 없고, 함께 쓰는 상대 화면에서도 없어져요.");
    openBox("sure");
  });
  on("sureYes", function () {
    var ok = opened && T.drop(T.songName(opened.date, opened.side));
    closeBox("sure");
    if (!ok) { warn("songWarn", LINE); return; }
    forget(); closeBox("song"); opened = null; render(); say("지웠어요.");
  });
  on("askSong", function (e) { if (!tellNow()) { e.preventDefault(); warn("songWarn", LINE); } });
  on("toToday", function () {
    edit.date = T.today(); edit.base = T.raw(T.songName(edit.date, edit.side)); drawWhen(); $("fSong").focus();
  });
  on("clashMine", function () { saveSong(true); });
  on("clashKeep", function () { edit = null; closeBox("write"); render(); });
  function help() { show("helpFoot", !!T.names()); openBox("help"); }
  function move(step) {
    var s = state(), m = s.months[s.months.indexOf(s.month) + step];
    if (!m) return;
    pickedMonth = m === T.month(s.day) ? "" : m;
    render(); say($("listTitle").textContent);
    if ($(step < 0 ? "prev" : "next").hidden) $(step < 0 ? "next" : "prev").focus();
  }

  $("rows").addEventListener("click", function (e) {
    var b = e.target.closest(".row"), k = b && b.getAttribute("data-song").split(":");
    if (k) openSong(k[0], k[1]);
  });
  /* 저장은 버튼을 눌러야 한다. 한글을 조합하다 누른 Enter로 덜 적은 곡이 놓이지 않게 한다 */
  on("namesSave", saveNames);
  on("writeSave", function () { if (edit) saveSong(false); });
  ["namesForm", "writeForm"].forEach(function (id) { $(id).addEventListener("submit", function (e) { e.preventDefault(); }); });
  $("writeForm").addEventListener("input", function () {
    if (edit && !edit.old) draft({ side: edit.side, song: $("fSong").value, artist: $("fArtist").value, note: $("fNote").value });
  });
  /* Enter는 다음 칸으로. 한글을 조합하는 중이면 두고 본다 */
  document.addEventListener("keydown", function (e) {
    var next = { nameA: "nameB", fSong: "fArtist", fArtist: "fNote" }[e.target.id];
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    if (next) { e.preventDefault(); $(next).focus(); }
    else if (e.target.id === "nameB") { e.preventDefault(); saveNames(); }
    else if (e.target.id === "fNote") { e.preventDefault(); e.target.blur(); }
  });
  document.querySelectorAll("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) d.close();
      else if (e.target === d && !(d.id === "write" && edit && edit.old)) d.close();   /* 고치던 글은 바깥을 눌러 잃지 않게 */
    });
    d.addEventListener("close", function () { if (!anyOpen() && T.today() !== drawnDay) render(); });
  });

  /* 키보드가 올라와 화면이 낮아지면, 적던 칸이 저장 버튼 뒤에 가리지 않게 한다 */
  window.addEventListener("resize", function () {
    var box = document.activeElement && document.activeElement.closest("label.line");
    if (box) box.scrollIntoView({ block: "nearest" });
  });

  /* ---------- 날짜가 바뀌거나 상대가 적었을 때 ---------- */
  function tick() {
    if ($("write").open && edit) { if (T.today() !== drawnDay) drawWhen(); }
    else if (T.today() !== drawnDay && !anyOpen()) render();
  }
  setInterval(tick, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { if (anyOpen()) tick(); else render(); } });
  window.addEventListener("storage", function (e) { if ((!e.key || e.key.indexOf("hangok:") === 0) && !anyOpen()) render(); });

  /* 볼펜 글꼴이 없으면 글씨 크기를 맞춘다. 글꼴이 늦게 뜨는 기기도 있어서 뜰 때 한 번 더 본다 */
  function fitPen() {
    Draw.ready().then(function (pen) { document.documentElement.toggleAttribute("data-nopen", !pen); });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitPen);
  fitPen();
  render();
})();
