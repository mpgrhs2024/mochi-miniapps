/* 외울거리: 붙여 넣은 글을 카드로 바꾼다
   기본 형식은 세 줄짜리다. 문제: / 답: / 쪽: 처럼 이름을 붙이면 줄바꿈이 사라져도 다시 나눌 수 있다.
   표(| 문제 | 답 |), 탭으로 나눈 두 칸, "용어: 뜻" 줄, JSON도 읽는다.
   못 읽은 줄은 버리지 않고 까닭과 함께 돌려준다. */
var READ = (function () {
  "use strict";
  var MAX = { q: 200, a: 400, p: 40 };
  var NAME = {
    q: "문제|질문|앞면|앞|용어|단어|Question|Front|Q",
    a: "정답|답변|답|뒷면|뒤|뜻|설명|Answer|Back|A",
    p: "쪽수|쪽|페이지|출처|위치|Page|Source|P"
  };
  var LABEL = {}, WORD = {};
  ["q", "a", "p"].forEach(function (k) {
    LABEL[k] = new RegExp("^[*_]{0,3}(?:" + NAME[k] + ")(?:\\s?\\d{1,3})?[*_]{0,3}\\s*[:：][*_]{0,3}\\s*", "i");
    WORD[k] = new RegExp("^[*_]{0,3}(?:" + NAME[k] + ")[*_]{0,3}$", "i");
  });
  /* 한 줄로 붙어 버린 "문제: … 답: … 쪽: …"을 다시 나눌 자리 */
  var INNER = /\s+(?=[*_]{0,3}(?:문제|질문|정답|답|쪽수|쪽|페이지|출처)[*_]{0,3}\s*[:：])/g;
  var INNER_QA = /\s+(?=[*_]{0,3}[QA][*_]{0,3}\s*[:：])/g;

  function tidy(s) {
    return s.replace(/\r\n?|\u2028|\u2029/g, "\n").replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").replace(/[\u00A0\u3000]/g, " ").replace(/[｜│┃]/g, "|");
  }
  function clean(s) {
    s = s.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
    var m = /^(\*\*|__|`)([\s\S]+)\1$/.exec(s);
    return m && m[2].indexOf(m[1]) < 0 ? m[2].trim() : s;
  }
  /* 글머리표와 번호. "3.14"나 "1945. 8. 15."는 건드리지 않는다 */
  function bare(s) {
    return s.replace(/^\s*(?:>\s*)*(?:#{1,6}\s+)?(?:[-*•·▪‣]\s+)?(?:\[[ xX]\]\s+)?/, "").replace(/^(?:\(?\d{1,3}[.)]\s+|[①-⑳]\s*)/, "").trim();
  }
  /* 적으면 안 되는 값: 13자리 넘는 번호, 주민등록번호와 카드 번호 모양, 전화번호, 메일 주소.
     1592 1597 1636 1637처럼 연도 네 개가 이어진 것은 괜찮다 */
  function blocked(t) {
    var m = /(?:^|\D)(\d{4})([\s-])(\d{4})\2(\d{4})\2(\d{3,4})(?!\d)/.exec(t);
    return /\d{13,}/.test(t) || /(?:^|\D)\d{6}-\d{7}(?!\d)/.test(t) ||
      !!m && [m[1], m[3], m[4], m[5]].some(function (n) { return +n < 1000 || +n > 2100; }) ||
      /(?:^|\D)0(?:1[016789]|2|[3-6]\d|70|50\d)[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/.test(t) ||
      /[^\s@:]+@[^\s@]+\.[A-Za-z]{2,}/.test(t);
  }

  function read(text) {
    var out = { cards: [], bad: [], skip: [] }, src = tidy(String(text == null ? "" : text));
    if (!src.trim()) return out;

    function add(q, a, p, raw) {
      q = clean(q || "").replace(/\n/g, " "); a = clean(a || ""); p = clean(p || "").replace(/\n/g, " ");
      var why = !q && !a ? "" : !q ? "문제가 없어요" : !a ? "답이 없어요"
        : q.length > MAX.q || a.length > MAX.a || p.length > MAX.p ? "너무 길어요. 문제 " + MAX.q + "자, 답 " + MAX.a + "자, 쪽 " + MAX.p + "자까지 돼요"
        : blocked(q + "\n" + a + "\n" + p) ? "전화번호, 메일 주소, 긴 번호는 넣지 않아요" : "";
      if (why) out.bad.push({ line: (raw || q || a).replace(/\s+/g, " ").trim().slice(0, 120), why: why });
      else if (q && a) out.cards.push({ q: q, a: a, p: p });
    }

    if (json(src, add) && (out.cards.length || out.bad.length)) return out;

    var lines = src.split("\n"), cur = null, field = "", gap = false, head = null, left = [];
    function flush() { if (cur) add(cur.q, cur.a, cur.p, [cur.q, cur.a].join(" ")); cur = null; field = ""; gap = false; }

    lines.forEach(function (line) {
      var s = bare(line);
      if (!s) { gap = true; return; }
      if (/^```/.test(s) || /^[-=*_]{3,}$/.test(s)) { gap = true; return; }
      var labeled = LABEL.q.test(s) || LABEL.a.test(s) || (cur && LABEL.p.test(s));
      if (labeled) {
        var one = s.replace(INNER, "\n");
        if (/^[*_]{0,3}[QA][*_]{0,3}\s*[:：]/.test(s)) one = one.replace(INNER_QA, "\n");
        one.split("\n").forEach(function (t) {
          var k = LABEL.q.test(t) ? "q" : LABEL.a.test(t) ? "a" : LABEL.p.test(t) ? "p" : "", v = k ? t.replace(LABEL[k], "") : t;
          if (k === "q") { flush(); cur = { q: v, a: "", p: "" }; field = "q"; }
          else if (k === "a") { if (!cur) { add("", v, "", t); return; } cur.a = cur.a ? cur.a + "\n" + v : v; field = "a"; }
          else if (k === "p" && cur) { cur.p = cur.p ? cur.p + ", " + v : v; field = "p"; }
          else if (cur && field) cur[field] += " " + v;
          gap = false;
        });
        return;
      }
      var cells = split(line.trim());
      if (cells) {
        if (cells.every(function (c) { return !c || /^:?-+:?$/.test(c); })) return;
        var order = header(cells);
        if (order) { flush(); head = order; return; }
        if (cur && !gap) { cur[field || "q"] += "\n" + s; return; }
        flush();
        row(cells, head, add, line);
        return;
      }
      /* 답이 여러 줄이면 이어 붙인다. 빈 줄을 만났거나 쪽을 읽은 뒤라면 카드 밖의 글이다 */
      if (cur && !gap && field !== "p") { cur[field] += (cur[field] ? "\n" : "") + s; return; }
      if (cur && gap && field === "q" && !cur.q) { cur.q = s; gap = false; return; }
      if (cur && gap && field === "a" && !cur.a) { cur.a = s; gap = false; return; }
      flush();
      left.push(s);
    });
    flush();

    /* 아무 형식도 못 찾았을 때만 "용어: 뜻", "용어 - 뜻", "용어 → 뜻"으로 읽어 본다 */
    if (!out.cards.length && !out.bad.length && left.length) left = pairs(left, add);
    out.skip = left.map(function (s) { return s.slice(0, 120); });
    return out;
  }

  /* 표의 한 줄. P(A|B)처럼 붙여 쓴 세로줄은 나누지 않는다 */
  function split(s) {
    if (s.indexOf("\t") >= 0) return s.split(/\t+/).map(clean);
    if (s.indexOf("|") < 0) return null;
    var edge = /^\|/.test(s) || /\|$/.test(s), t = s.replace(/^\|\s*/, "").replace(/\s*\|$/, "").replace(/\\\|/g, "\u0001");
    var list = /\s\|\s|\s\||\|\s/.test(t) ? t.split(/\s+\|\s*|\s*\|\s+/) : edge || (t.match(/\|/g) || []).length === 1 && !/\([^)]*\|[^(]*\)/.test(t) ? t.split("|") : [t];
    return list.length > 1 || edge ? list.map(function (c) { return clean(c.replace(/\u0001/g, "|")); }) : null;
  }
  function header(cells) {
    var o = { q: -1, a: -1, p: -1 }, hit = 0;
    cells.forEach(function (c, i) {
      ["q", "a", "p"].some(function (k) { if (o[k] < 0 && WORD[k].test(c)) { o[k] = i; hit++; return true; } return false; });
    });
    return o.q >= 0 && o.a >= 0 && hit >= cells.length - 1 ? o : null;
  }
  function row(cells, head, add, line) {
    if (head) return add(cells[head.q], cells[head.a], head.p >= 0 ? cells[head.p] : "", line);
    if (cells.length > 2 && /^\d{1,3}\.?$/.test(cells[0])) cells = cells.slice(1);
    var last = cells.length > 2 && /쪽|페이지|^p+\.?\s*\d|^\d{1,4}(?:\s*[-~,]\s*\d{1,4})*$/i.test(cells[cells.length - 1]) ? cells.pop() : "";
    if (!last && cells.length === 3) last = cells.pop();
    add(cells[0].replace(/^(?:\d{1,3}[.)]\s+)/, ""), cells.slice(1).join(", "), last, line);
  }
  function pairs(list, add) {
    var marks = [/\s*(?:→|⇒|=>|->)\s*/, /\s*::\s*/, /\s+[-–—=]\s+/, /\s*[:：]\s+(?!\/\/)/], best = null;
    marks.forEach(function (rx) {
      var n = list.filter(function (s) { var m = rx.exec(s); return m && m.index > 0 && s.slice(m.index + m[0].length).trim(); }).length;
      if (n && n * 2 >= list.length && (!best || n > best.n)) best = { rx: rx, n: n };
    });
    if (!best) return list;
    return list.filter(function (s) {
      var m = best.rx.exec(s);
      if (!m || !m.index || !s.slice(m.index + m[0].length).trim()) return true;
      add(s.slice(0, m.index), s.slice(m.index + m[0].length), "", s);
      return false;
    });
  }
  function json(src, add) {
    var from = src.search(/[\[{]/), to = Math.max(src.lastIndexOf("]"), src.lastIndexOf("}")), data;
    if (from < 0 || to <= from || src.indexOf('"') < 0) return false;
    try { data = JSON.parse(src.slice(from, to + 1)); } catch (e) { return false; }
    if (!Array.isArray(data)) data = data && Array.isArray(data.cards) ? data.cards : data && Array.isArray(data["카드"]) ? data["카드"] : [data];
    data.forEach(function (x) {
      if (!x || typeof x !== "object") return;
      var get = function (k) {
        for (var n in x) if (WORD[k].test(n.trim()) && x[n] != null && typeof x[n] !== "object") return String(x[n]);
        return "";
      };
      if (Array.isArray(x)) add(String(x[0] == null ? "" : x[0]), String(x[1] == null ? "" : x[1]), String(x[2] == null ? "" : x[2]), "");
      else add(get("q"), get("a"), get("p"), "");
    });
    return true;
  }
  return { read: read, blocked: blocked, MAX: MAX };
})();
if (typeof module === "object" && module.exports) module.exports = READ;
