/* 상자온다: 날짜와 반품 기한
   날짜는 "2026-12-23" 모양의 글자로만 다룬다. 셈은 하루 단위 번호로 해서 시간대와 상관없다. */
var DAY = (function () {
  "use strict";
  var WEEK = "일월화수목금토";
  var RETURN_DAYS = 7;

  /* 평일에 드는 공휴일(대체공휴일 포함). 2027년 월력요항 기준이고 2028년부터는 주말만 본다 */
  var OFF = ["2026-12-25",
    "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-01", "2027-05-03", "2027-05-05", "2027-05-13", "2027-07-19",
    "2027-08-16", "2027-09-14", "2027-09-15", "2027-09-16", "2027-10-04", "2027-10-11", "2027-12-27"];

  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function num(key) { var p = key.split("-"); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); }
  function key(n) { var d = new Date(n * 864e5); return d.getUTCFullYear() + "-" + two(d.getUTCMonth() + 1) + "-" + two(d.getUTCDate()); }
  function valid(k) { return typeof k === "string" && /^20\d\d-\d\d-\d\d$/.test(k) && key(num(k)) === k; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }
  function plus(k, n) { return key(num(k) + n); }
  function left(k) { return num(k) - num(today()); }
  function week(k) { return WEEK.charAt(new Date(num(k) * 864e5).getUTCDay()); }

  /* "12월 23일 수요일". 해가 다르면 해도 적는다 */
  function say(k) {
    var p = k.split("-");
    return (p[0] === today().slice(0, 4) ? "" : p[0] + "년 ") + +p[1] + "월 " + +p[2] + "일 " + week(k) + "요일";
  }
  /* 오늘, 어제, 내일은 말로 */
  function near(k) {
    var n = left(k);
    return n === 0 ? "오늘" : n === -1 ? "어제" : n === 1 ? "내일" : n === 2 ? "모레" : say(k);
  }

  /* 쉬는 날이면 까닭을, 아니면 빈 글자를 준다 */
  function off(k) { var w = week(k); return w === "토" ? "토요일" : w === "일" ? "일요일" : OFF.indexOf(k) >= 0 ? "공휴일" : ""; }

  /* 받은 날은 빼고 다음 날부터 7일(전자상거래법 제17조, 민법 제157조) */
  function limit(got) { return plus(got, RETURN_DAYS); }
  /* 마지막 날이 토요일이나 공휴일이면 그다음 날까지(민법 제161조). 그날도 쉬면 또 다음 날 */
  function legal(k) { var n = 0; while (off(k) && n++ < 14) k = plus(k, 1); return k; }

  return { num: num, key: key, valid: valid, today: today, plus: plus, left: left, week: week, say: say, near: near, off: off, limit: limit, legal: legal };
})();
