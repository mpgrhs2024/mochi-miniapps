/* 상자온다: 송장 바코드 (Code 128)
   송장번호를 그대로 담은 진짜 바코드다. 무늬표의 a, b, c, d는 막대와 빈칸의 너비 1, 2, 3, 4칸이다. */
var BARS = (function () {
  "use strict";
  var T = ("babbbb bbbabb bbbbba ababbc abacbb acabbb abbbac abbcab acbbab bbabac bbacab bcabab aabbcb abbacb abbbca aacbbb abcabb abcbba " +
    "bbcbaa bbaacb bbabca bacbab bbcaab cabaca caabbb cbaabb cbabba cabbab cbbaab cbbbaa bababc babcba bcbaba aaacbc acaabc acacba " +
    "aabcac acbaac acbcaa baacac bcaaac bcacaa aabacc aabcca acbaca aacabc aaccba accaba cacaba baacca bcaaca bacaac baccaa bacaca " +
    "caaabc caacba ccaaba cabaac cabcaa ccbaaa cadaaa bbadaa dcaaaa aaabbd aaadbb abaabd abadba adaabb adabba aabbad aabdab abbaad " +
    "abbdaa adbaab adbbaa bdabaa bbaaad dacaaa bdaaab acdaaa aaabdb abaadb ababda aadbab abdaab abdbaa daabab dbaaab dbabaa babada " +
    "badaba dababa aaaadc aaacda acaada aadaac aadcaa daaaac daacaa aacada aadaca caaada daaaca baadab baabad baabcb").split(" ");
  var STOP = "bccaaab";

  /* 숫자는 두 개씩 묶는 C형, 영문이 섞이거나 홀수로 남는 글자는 B형 */
  function codes(no) {
    var out, i = 0;
    if (/^\d+$/.test(no)) {
      if (no.length % 2) { out = [104, no.charCodeAt(0) - 32, 99]; i = 1; } else out = [105];
      for (; i < no.length; i += 2) out.push(+no.substr(i, 2));
    } else {
      out = [104];
      for (; i < no.length; i++) out.push(no.charCodeAt(i) - 32);
    }
    var sum = out[0];
    for (i = 1; i < out.length; i++) sum += i * out[i];
    out.push(sum % 103);
    return out;
  }
  function svg(no) {
    var x = 0, d = "", line = codes(no).map(function (c) { return T[c]; }).join("") + STOP;
    for (var i = 0; i < line.length; i++) {
      var w = line.charCodeAt(i) - 96;
      if (i % 2 === 0) d += "M" + x + " 0h" + w + "v10h-" + w + "z";
      x += w;
    }
    return '<svg viewBox="0 0 ' + x + ' 10" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  return { svg: svg };
})();
