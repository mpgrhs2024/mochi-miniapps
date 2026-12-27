/* 한곡줄게: 날짜, 차례, 저장 규칙. 화면은 여기서 다루지 않는다.
   규칙 1. 열기만 해서는 아무것도 적지 않는다. 적는 함수는 save와 drop 둘뿐이다.
   규칙 2. 한 사람의 하루 한 곡이 저장 이름 하나다. 둘이 같은 날 적어도 서로 덮지 않는다.
   규칙 3. 밀리초 시각, 전화번호, 메일, 열세 자리가 넘는 번호는 적지 않는다. */
var Tape = (function () {
  "use strict";
  var PRE = "hangok:";
  var WEEK = ["일", "월", "화", "수", "목", "금", "토"];
  var SONG = /^hangok:song:(\d{4})-(\d{2})-(\d{2}):([AB])$/;
  var MAX = { song: 120, artist: 80, note: 80, name: 8 };

  /* ---------- 날짜: "2026-12-23" 꼴의 글자로만 다룬다 ---------- */
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }
  function today() { return iso(new Date()); }
  function clock() { var d = new Date(); return two(d.getHours()) + ":" + two(d.getMinutes()); }
  function parse(s) { return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12); }
  function add(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function gap(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }
  function month(s) { return s.slice(0, 7); }
  function week(s) { return WEEK[parse(s).getDay()]; }
  function label(s) { return +s.slice(5, 7) + "월 " + +s.slice(8, 10) + "일 " + week(s) + "요일"; }
  function lastDay(m) { return new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); }
  function nextMonth(m) { return iso(new Date(+m.slice(0, 4), +m.slice(5, 7), 1, 12)).slice(0, 7); }

  /* ---------- 저장소 ---------- */
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function raw(name) { var s = store(); try { return s ? s.getItem(PRE + name) : null; } catch (e) { return null; } }
  function load(name) {
    var t = raw(name), v;
    if (!t) return null;
    try { v = JSON.parse(t); } catch (e) { return null; }
    return v && typeof v === "object" ? v : null;
  }
  function save(name, value) {
    var s = store(), t = JSON.stringify(value);
    if (!s) return false;
    try { s.setItem(PRE + name, t); return s.getItem(PRE + name) === t; } catch (e) { return false; }
  }
  function drop(name) {
    var s = store();
    if (!s) return false;
    try { s.removeItem(PRE + name); return s.getItem(PRE + name) === null; } catch (e) { return false; }
  }

  /* ---------- 두 사람 ---------- */
  function text(v) { return typeof v === "string" ? v : ""; }
  function names() {
    var v = load("names");
    return v && text(v["A면"]).trim() && text(v["B면"]).trim() ? { A: v["A면"], B: v["B면"] } : null;
  }
  function other(side) { return side === "A" ? "B" : "A"; }

  /* ---------- 곡 ---------- */
  function songName(date, side) { return "song:" + date + ":" + side; }
  function toSong(date, side, v) {
    if (!v || !text(v["곡"]).trim() || iso(parse(date)) !== date) return null;
    return { date: date, side: side, time: /^\d\d:\d\d$/.test(v["시각"]) ? v["시각"] : "12:00",
      song: text(v["곡"]), artist: text(v["가수"]), note: text(v["쪽지"]) };
  }
  function read(date, side) { return toSong(date, side, load(songName(date, side))); }
  function put(s) {
    return save(songName(s.date, s.side), { "날": s.date, "면": s.side, "시각": s.time, "곡": s.song, "가수": s.artist, "쪽지": s.note });
  }
  function order(a, b) {
    var x = a.date + a.time + a.side, y = b.date + b.time + b.side;
    return x < y ? -1 : x > y ? 1 : 0;
  }
  function songs() {
    var s = store(), out = [], i, m, one;
    try {
      for (i = 0; s && i < s.length; i++) {
        m = SONG.exec(s.key(i) || "");
        one = m && read(m[1] + "-" + m[2] + "-" + m[3], m[4]);
        if (one) out.push(one);
      }
    } catch (e) { return []; }
    return out.sort(order);
  }
  function inMonth(list, m) { return list.filter(function (s) { return month(s.date) === m; }); }
  function count(list, side) { return list.filter(function (s) { return s.side === side; }).length; }

  /* 첫 곡이 있는 달부터 이번 달까지 */
  function months(list, day) {
    var m = list.length ? month(list[0].date) : month(day), end = month(day), out = [m];
    if (list.length && month(list[list.length - 1].date) > end) end = month(list[list.length - 1].date);
    while (m < end && out.length < 600) { m = nextMonth(m); out.push(m); }
    return out;
  }

  /* ---------- 차례 ----------
     마지막에 놓은 사람의 상대가 다음 차례다. 한 사람은 하루에 한 곡만 놓는다.
     상대가 쉬는 날에는 기다리지 않고 먼저 놓을 수 있다(early). */
  function turn(list, day) {
    var last = list.length ? list[list.length - 1] : null;
    var next = last ? other(last.side) : "A", rest = last ? Math.max(0, gap(last.date, day) - 1) : 0;
    function done(side) { return list.some(function (s) { return s.side === side && s.date === day; }); }
    return { last: last, next: next, rest: rest,
      main: done(next) ? "" : next, early: done(other(next)) ? "" : other(next) };
  }

  /* 목록에 적을 줄: 곡이 있는 날은 곡, 없는 날은 이어 붙인 빈 줄 하나 */
  function lines(all, m, day) {
    var list = inMonth(all, m), out = [], from = 1, to = lastDay(m), d, blank = 0, date, here;
    if (all.length && month(all[0].date) === m) from = +all[0].date.slice(8);
    if (m === month(day)) to = +day.slice(8);
    if (list.length) to = Math.max(to, +list[list.length - 1].date.slice(8));
    if (!list.length) return out;
    function flush(end) { if (blank) out.push({ from: blank, to: end }); blank = 0; }
    for (d = from; d <= to; d++) {
      date = m + "-" + two(d);
      here = list.filter(function (s) { return s.date === date; });
      if (here.length) { flush(d - 1); out.push.apply(out, here); }
      else if (date !== day) blank = blank || d;
      else flush(d - 1);
    }
    flush(m === month(day) && !inMonth(all, m).some(function (s) { return s.date >= day; }) ? to - 1 : to);
    return out;
  }

  /* ---------- 글 ---------- */
  function chars(v) { return Array.from(v); }
  function clean(v, max) {
    return chars(String(v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim()).slice(0, max).join("").trim();
  }
  function bad(v) {
    var runs = v.match(/\d[\d .\-]*\d/g) || [];
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(v)) return "메일 주소";
    if (/(^|\D)(\+?82[ .\-]?1[016789]|01[016789])[ .\-]?\d{3,4}[ .\-]?\d{4}(\D|$)/.test(v)) return "전화번호";
    if (/(^|\D)0\d{1,2}[ .\-]\d{3,4}[ .\-]\d{4}(\D|$)/.test(v)) return "전화번호";
    if (runs.some(function (r) { return /\d{3}/.test(r) && r.replace(/\D/g, "").length > 12; })) return "긴 번호";
    return "";
  }
  /* 받침에 맞는 조사. 한글과 숫자가 아니면 둘 다 적는다 */
  function josa(word, yes, no) {
    var c = word.charCodeAt(word.length - 1), end = word.slice(-1);
    if (c >= 0xAC00 && c <= 0xD7A3) return word + ((c - 0xAC00) % 28 ? yes : no);
    if (/[0-9]/.test(end)) return word + (/[013678]/.test(end) ? yes : no);
    return word + yes + "(" + no + ")";
  }
  function title(n, m) { return josa(n.A, "과", "와") + " " + n.B + "의 " + +m.slice(5) + "월"; }

  /* ---------- 처음 여는 사람에게 보이는 예시. 곡과 가수는 지어낸 이름이고 저장하지 않는다 ---------- */
  function sample(day) {
    var rows = [
      [6, "A", "귤 까는 저녁", "목요일 난로", "이불 속에서 듣기 좋아"],
      [5, "B", "답장은 천천히", "종이배 클럽", "읽씹 아니고 고르는 중이야"],
      [4, "A", "막차 말고 산책", "세 번째 골목", "오늘은 걸어서 갈래"],
      [2, "B", "김 서린 안경", "옥상 수족관", "버스 타자마자 이 노래"],
      [1, "A", "첫눈 오는 정류장", "서랍 속 라디오", "제목만 보고 네 생각"],
      [0, "B", "네 시의 하늘은 분홍", "옥상 수족관", "퇴근길에 창밖 보다가 틀었어. 너도 볼래"]
    ];
    return { names: { A: "보리", B: "호두" }, songs: rows.map(function (r) {
      return { date: add(day, -r[0]), side: r[1], time: "21:00", song: r[2], artist: r[3], note: r[4] };
    }).filter(function (s) { return month(s.date) === month(day); }) };
  }

  return { MAX: MAX, today: today, clock: clock, add: add, gap: gap, month: month, week: week, label: label,
    raw: raw, save: save, drop: drop, names: names, other: other, songName: songName, read: read, put: put,
    songs: songs, inMonth: inMonth, count: count, months: months, turn: turn, lines: lines,
    chars: chars, clean: clean, bad: bad, josa: josa, title: title, sample: sample };
})();
