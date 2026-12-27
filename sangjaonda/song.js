/* 상자온다: 송장번호 읽기와 택배사 판별
   번호만으로 택배사가 하나로 정해지는 일은 거의 없다. 그래서 후보만 추리고 고르는 일은 이용자에게 맡긴다.
   자릿수 규칙의 출처와 확인한 날짜는 sangjaonda-spec.md 4장에 있다. */
var SONG = (function () {
  "use strict";

  /* true: 송장번호를 토막으로 나눠 모두 저장한다.
     false: 끝 4자리만 저장한다. 저장 검사에 걸릴 때만 바꾼다. */
  var KEEP_ALL = true;

  /* 이름, 쓰는 자릿수, 문자에서 이름을 찾는 식 */
  var EXACT = [
    ["CJ대한통운", [10, 12], /대한통운|CJ\s*(택배|로지스틱스|logistics)/i],
    ["우체국택배", [13], /우체국|우정사업/],
    ["한진택배", [10, 12, 14], /한진/],
    ["롯데택배", [10, 12, 13], /롯데\s*(택배|글로벌\s*로지스)/],
    ["로젠택배", [10, 11], /로젠|logen/i],
    ["대신택배", [13], /대신\s*(택배|화물|정기화물)/],
    ["천일택배", [11], /천일\s*(택배|특송|정기화물)/],
    ["건영택배", [10], /건영/]
  ];
  /* 8~16자리를 두루 쓰는 곳 */
  var WIDE = [
    ["경동택배", /경동/],
    ["합동택배", /합동\s*택배/],
    ["일양로지스", /일양/]
  ];
  /* 자릿수의 공식 근거를 찾지 못해 후보에 올리지 않는 곳 */
  var REST = [
    ["CU 편의점택배", /CU\s*(편의점\s*)?택배|CU\s*끼리/i],
    ["GS25 편의점택배", /GS\s*(25)?\s*(편의점\s*)?(택배|반값|postbox)/i],
    ["쿠팡 배송", /쿠팡\s*(친구|로지스틱스)|로켓\s*배송/]
  ];
  var INTL = "우체국 국제우편";

  /* 저장하고 보여 줄 때 나누는 방법. 한 토막은 다섯 자리를 넘지 않고 마지막은 늘 네 자리다 */
  var CUT = { 8: [4, 4], 9: [5, 4], 10: [3, 3, 4], 11: [3, 4, 4], 12: [4, 4, 4], 13: [5, 4, 4], 14: [2, 4, 4, 4], 15: [3, 4, 4, 4], 16: [4, 4, 4, 4] };

  function clean(s) {
    return String(s == null ? "" : s).normalize("NFKC")
      .replace(/[\u2010-\u2015\u2212\u00AD]/g, "-").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
  }
  function cut(no) {
    if (/^[A-Z]/.test(no)) return [no.slice(0, 2), no.slice(2, 5), no.slice(5, 8), no.slice(8, 11), no.slice(11)];
    var at = 0;
    return (CUT[no.length] || []).map(function (n) { at += n; return no.slice(at - n, at); });
  }
  function last(parts) {
    var d = parts.join("").replace(/\D/g, "");
    return d.slice(-4);
  }

  /* 국제우편 번호(UPU S10)의 검증 숫자: 8 6 4 2 3 5 9 7을 곱해 더하고 11로 나눈다 */
  function intlOk(no) {
    var w = [8, 6, 4, 2, 3, 5, 9, 7], sum = 0;
    for (var i = 0; i < 8; i++) sum += w[i] * +no.charAt(i + 2);
    var c = 11 - sum % 11;
    return (c === 10 ? 0 : c === 11 ? 5 : c) === +no.charAt(10);
  }

  function phone(d) { return /^01[016789]\d{7,8}$/.test(d); }
  function named(s) {
    var all = EXACT.map(function (c) { return [c[0], c[2]]; }).concat(WIDE, REST), hit = all.filter(function (c) { return c[1].test(s); });
    return hit.length === 1 ? hit[0][0] : "";
  }

  /* 번호에 맞는 택배사 후보 */
  function who(no) {
    if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(no)) return intlOk(no) ? [INTL] : [];
    var n = no.length;
    if (!/^\d+$/.test(no) || n < 8 || n > 16) return [];
    var hit = EXACT.filter(function (c) { return c[1].indexOf(n) >= 0; }).map(function (c) { return c[0]; });
    return hit.length ? hit : WIDE.map(function (c) { return c[0]; });
  }
  function names() { return EXACT.concat(WIDE, REST).map(function (c) { return c[0]; }).concat([INTL]); }

  /* 글 속에서 송장번호 고르기: '송장'이나 '등기' 뒤에 나온 번호가 먼저다. 전화번호와 날짜는 뺀다 */
  function pickNumber(s) {
    var re = /\d{3,6}(?:[ -]\d{3,6}){1,4}|\d{8,16}/g, m, best = "", score = -1;
    while ((m = re.exec(s))) {
      var d = m[0].replace(/\D/g, ""), before = s.slice(Math.max(0, m.index - 14), m.index);
      if (d.length < 8 || d.length > 16 || /^0\d{8,10}$/.test(d) || /^1[568]\d{6}$/.test(d) || /^20\d\d(0[1-9]|1[0-2])[0-3]\d$/.test(d)) continue;
      var p = (/송장|등기/.test(before) ? 10 : 0) + (/주문/.test(before) ? -5 : 0) + (d.length >= 10 && d.length <= 14 ? 3 : 0);
      if (p > score) { score = p; best = d; }
    }
    return best;
  }

  /* 도착 날짜: 글에 날짜가 하나만 있을 때만 쓴다. 돌려주는 값은 오늘부터 며칠 뒤인지 */
  function pickDay(s, year, today) {
    if (!/도착|배송|배달|예정/.test(s)) return null;
    var seen = [], add = function (n) { if (n >= 0 && n < 60 && seen.indexOf(n) < 0) seen.push(n); };
    if (/오늘|금일/.test(s)) add(0);
    if (/내일|명일|익일/.test(s)) add(1);
    if (/모레/.test(s)) add(2);
    var re = /(\d{1,2})\s?월\s?(\d{1,2})\s?일|(?:^|[^\d\/])(\d{1,2})\/(\d{1,2})(?![\d\/])/g, m;
    while ((m = re.exec(s))) {
      var mo = +(m[1] || m[3]), d = +(m[2] || m[4]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      for (var y = year; y <= year + 1; y++) add(Math.round(Date.UTC(y, mo - 1, d) / 864e5) - today);
    }
    return seen.length === 1 ? seen[0] : null;
  }

  /* 칸에 적힌 것을 읽는다
     { no: "숫자만", from: "typed" 또는 "text", carrier: "", day: 오늘부터 며칠 뒤, name: "" , wrong: "" } */
  function read(raw, year, today) {
    var s = clean(raw), r = { no: "", from: "typed", carrier: "", day: null, name: "", wrong: "" };
    if (!s) return r;
    if (/^[\d .-]+$/.test(s)) {
      r.no = s.replace(/\D/g, "");
      if (phone(r.no)) r.wrong = "phone";
      return r;
    }
    var intl = s.match(/(?:^|[^A-Za-z])([A-Za-z]{2}) ?((?:\d[ -]?){9}) ?([A-Za-z]{2})(?![A-Za-z])/);
    if (intl) {
      r.no = (intl[1] + intl[2].replace(/\D/g, "") + intl[3]).toUpperCase();
      if (!intlOk(r.no)) r.wrong = "intl";
      if (s.replace(/[ -]/g, "").length > 13) r.from = "text";
      return r;
    }
    if (/^[A-Za-z]{1,2}[\d -]*[A-Za-z]?$/.test(s)) { r.no = s.replace(/[ -]/g, "").toUpperCase(); r.wrong = "intl"; return r; }
    r.from = "text";
    r.no = pickNumber(s);
    r.carrier = named(s);
    r.day = pickDay(s, year, today);
    var item = s.match(/(?:상품명|품목|물품명|물건)\s?:?\s?([^,|:]{1,20}?)(?=[ .]?(?:$|[,|]|운송장|송장|등기|택배|배송|도착|주문|문의|고객|기사|연락))/);
    if (item) r.name = item[1].trim();
    if (!r.no) r.wrong = "none";
    return r;
  }

  /* 물건 이름 칸에 적으면 안 되는 것: 전화번호, 메일, 긴 번호, 주소 */
  function personal(t) {
    var s = clean(t);
    return /0\d{1,2}[ .-]?\d{3,4}[ .-]?\d{4}/.test(s) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d{8,}/.test(s.replace(/[ .-]/g, "")) ||
      /[가-힣]{1,6}(시|군|구) [가-힣0-9]{1,10}(읍|면|동|로|길) ?\d/.test(s) || /\d+ ?동 ?\d+ ?호/.test(s) || /\d+ ?(번길|번지)/.test(s);
  }

  return { KEEP_ALL: KEEP_ALL, INTL: INTL, read: read, who: who, names: names, cut: cut, last: last, personal: personal };
})();
