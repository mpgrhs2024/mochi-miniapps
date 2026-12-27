/* 챙길거리: 짐을 고르는 규칙
   화면과 저장은 다루지 않는다. 같은 여행이면 늘 같은 목록이 나온다.
   낮은 하루 최고기온의 달 평균, 아침은 하루 최저기온의 달 평균이다. */
var RULES = (function () {
  "use strict";
  var LAST = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var SETS = 7; /* 옷은 7벌까지만 넣고, 그다음은 빨래한다 */
  var GROUPS = ["날씨", "옷", "몸에 지닐 것", "전자기기", "씻는 것과 약", "같이 쓰는 것", "내가 넣은 것"];
  /* 목록에 없는 도시: 이용자가 고르는 날씨. 낮, 아침 */
  var FEELS = { "아주 더움": [32, 25], "따뜻함": [25, 16], "선선함": [18, 9], "쌀쌀함": [10, 3], "추움": [2, -6] };
  var RAINS = ["거의 안 와요", "가끔 와요", "자주 와요"];

  /* 받침에 따라 조사 고르기 */
  function josa(word, open, closed) {
    var code = word.charCodeAt(word.length - 1) - 0xAC00;
    return code < 0 || code > 11171 || code % 28 === 0 ? open : closed;
  }
  function cap(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function byName(name) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].k === name) return CITIES[i]; return null; }
  function month(city, m) {
    var g = function (q) { return city[q].split(" ")[m - 1]; };
    return { m: m, hiS: g("hi"), loS: g("lo"), wdS: g("wd"), mmS: g("mm"), hi: +g("hi"), lo: +g("lo"), wd: g("wd") === "-" ? null : +g("wd"), mm: +g("mm") };
  }

  /* 비: 0 거의 안 옴, 1 가끔, 2 자주. 한 달 10mm가 안 되면 안 오는 것으로, 비 오는 날 수가 없는 도시는 강수량으로 본다 */
  function wetness(row, days) {
    if (row.mm < 10) return 0;
    if (row.wd === null) return row.mm >= 150 ? 2 : row.mm >= 40 ? 1 : 0;
    var p = row.wd / LAST[row.m - 1];
    return p >= 0.4 ? 2 : p >= 0.15 || p * days >= 1 ? 1 : 0;
  }

  /* 여행이 걸친 달마다 한 줄. months: [{m: 12, days: 2}, {m: 1, days: 2}] */
  function air(city, months, feel) {
    var rows, a;
    if (feel) {
      var f = FEELS[feel.air];
      rows = [{ m: 0, days: 0, hiS: "" + f[0], loS: "" + f[1], wdS: "-", mmS: "-", hi: f[0], lo: f[1], wd: null, mm: 0, wet: RAINS.indexOf(feel.rain) }];
    } else {
      rows = months.map(function (x) { var r = month(city, x.m); r.days = x.days; r.wet = wetness(r, x.days); return r; });
    }
    a = { rows: rows, hi: rows[0], lo: rows[0], cool: rows[0], wet: rows[0] };
    rows.forEach(function (r) {
      if (r.hi > a.hi.hi) a.hi = r;
      if (r.lo < a.lo.lo) a.lo = r;
      if (r.hi < a.cool.hi) a.cool = r;
      if (r.wet > a.wet.wet || (r.wet === a.wet.wet && (r.wd || 0) > (a.wet.wd || 0))) a.wet = r;
    });
    var mid = (a.hi.hi + a.lo.lo) / 2;
    a.tone = mid >= 23 ? "hot" : mid >= 14 ? "warm" : mid >= 5 ? "cool" : "cold";
    a.say = {
      hi: feel ? "고른 날씨: " + feel.air : a.hi.m + "월 낮 평균 " + a.hi.hiS + "도",
      lo: feel ? "고른 날씨: " + feel.air : a.lo.m + "월 아침 평균 " + a.lo.loS + "도",
      cool: feel ? "고른 날씨: " + feel.air : a.cool.m + "월 낮 평균 " + a.cool.hiS + "도",
      wet: feel ? "비가 " + feel.rain : a.wet.m + "월 " + (a.wet.wd === null || a.wet.mm < 10 ? "강수량 " + a.wet.mmS + "mm" : (a.wet.hi <= 3 ? "비나 눈" : "비") + " 오는 날 " + a.wet.wdS + "일")
    };
    return a;
  }

  /* 맨 위 한 줄. 아래 목록에 있는 것만 말한다 */
  function wear(a) {
    var lo = a.lo.lo;
    return lo < 0 ? "패딩에 장갑과 목도리까지 챙겨요" : lo <= 5 ? "두꺼운 겉옷에 목도리까지 챙겨요" : lo < 7 ? "두꺼운 겉옷을 챙겨요" : lo < 14 ? "긴팔에 재킷 하나 챙겨요"
      : lo < 22 ? "낮에는 가볍게, 아침저녁에는 얇은 겉옷" : a.hi.hi >= 28 ? "반팔이면 돼요. 얇은 겉옷만 하나" : "반팔이면 돼요";
  }

  /* 따뜻한 곳에 가지만 떠나거나 돌아오는 달의 서울이 추울 때. 오가는 길에 입을 겉옷이 있어야 한다 */
  function chilly(c) { return c.over && c.air.lo.lo >= 12 && Math.min(c.home.lo, c.homeBack.lo) <= 5; }

  /* 짐. c: {nights, days, over, pals, air, home과 homeBack: 떠나는 달과 돌아오는 달의 서울} */
  function pack(c) {
    var out = [], a = c.air, hi = a.hi.hi, lo = a.lo.lo, cool = a.cool.hi, wet = a.wet.wet;
    var T = Math.min(c.days, SETS), stay = c.nights > 0, group = "";
    function add(name, n, unit, why, o) {
      if (!n) return;
      o = o || {};
      out.push({ name: name, group: o.share ? "같이 쓰는 것" : group, n: n, unit: unit || "", why: why || "", kind: o.kind || "", must: !!o.must, share: !!o.share, mark: o.mark || "", back: !!o.back, buy: !!o.buy });
    }
    var LO = { kind: "cold" }, HI = { kind: "hot" }, WET = { kind: "wet" };

    group = "몸에 지닐 것";
    if (c.over) {
      add("여권", 1, "", "유효기간은 7일 전 목록에서 봐요", { must: true });
      add("해외 결제 카드와 현지 돈", 1, "", "", { must: true });
      add("항공권과 숙소 예약 화면", 1, "", "인터넷이 안 될 때 보게 저장해요", { must: true });
      add("여행자보험 증서", 1, "", "", { must: true });
    } else {
      add("신분증", 1, "", "비행기와 배를 탈 때 필요해요", { must: true });
      add("카드와 현금", 1, "", "", { must: true });
      if (stay) add("교통과 숙소 예약 화면", 1, "", "", { must: true });
    }

    group = "날씨";
    /* 서울은 더운데 추운 곳으로 갈 때 */
    var carry = c.over && c.home.lo >= 15 && lo < 14 ? ". 서울은 " + c.home.loS + "도라 손에 들고 타요" : "";
    if (lo < 0) add("패딩", 1, "벌", a.say.lo + carry, LO);
    else if (lo < 7) add("코트나 두꺼운 재킷", 1, "벌", a.say.lo + carry, LO);
    else if (lo < 14) add("재킷", 1, "벌", a.say.lo + carry, LO);
    else if (lo < 22) add("얇은 겉옷", 1, "벌", a.say.lo, LO);
    else if (hi >= 28) add("얇은 겉옷", 1, "벌", "실내 냉방이 셀 때 입어요");
    if (lo <= 3 && stay) add("발열 내의", lo <= -5 ? Math.min(T, 4) : Math.min(T, 2), "벌", a.say.lo, LO);
    if (lo <= 5) add("목도리", 1, "", a.say.lo, LO);
    if (lo <= 3) add("장갑", 1, "켤레", a.say.lo, LO);
    if (lo <= -3) add("귀를 덮는 모자", 1, "", a.say.lo, LO);
    if (lo <= 0) add("핫팩", Math.min(c.days, 10), "개", c.days > 10 ? "10개까지만. 모자라면 가서 사요" : "하루에 하나", { kind: "cold", buy: true });
    if (lo <= -5) add("덜 미끄러운 방한 신발", 1, "켤레", a.say.lo + ". 길이 얼 수 있어요", LO);
    if (lo <= 5) add("립밤과 핸드크림", 1, "", "추우면 잘 터요", LO);
    if (hi >= 22) add("선크림", 1, "", a.say.hi, { kind: "hot", buy: true });
    if (hi >= 26) add("모자나 양산", 1, "", a.say.hi, HI);
    if (hi >= 24) add("선글라스", 1, "", a.say.hi, HI);
    if (hi >= 30) add("땀 닦을 작은 수건", 2, "장", a.say.hi, HI);
    if (hi >= 26) add("샌들이나 슬리퍼", 1, "켤레", a.say.hi, HI);
    if (hi >= 28 && wet) add("모기 기피제", 1, "", "덥고 비가 오는 달이에요", { kind: "hot", buy: true });
    if (wet) add("접는 우산", 1, "", a.say.wet, { kind: "wet", back: true });
    if (wet === 2 && hi > 8) add("우비나 신발 커버", 1, "", a.say.wet, { kind: "wet", buy: true });
    if (wet === 2 && hi >= 25) add("휴대폰 방수 주머니", 1, "", a.say.wet, WET);

    if (stay) {
      group = "옷";
      var more = c.days > SETS ? SETS + "벌까지만. 그다음은 빨래해서 입어요" : "";
      var hot = hi >= 26 && cool >= 26 && lo >= 14;
      var shorts = hot ? T + (hi >= 30 && T < SETS ? 1 : 0) : hi >= 20 ? Math.ceil(T / 2) : 0;
      var longs = hot ? 0 : Math.max(1, T - shorts);
      var pants = cap(Math.ceil(T / 2), 1, 4), thin = hi >= 24 ? Math.max(1, Math.floor(pants / 2)) : 0;
      add("속옷", T, "벌", more || "하루 한 벌");
      add("양말", T + (wet === 2 ? 1 : 0), "켤레", wet === 2 ? "젖을 때를 대비해 한 켤레 더" : "");
      add("반팔 티", shorts, "벌", hot && hi >= 30 && T < SETS ? a.say.hi + josa(a.say.hi, "라", "이라") + " 한 벌 더" : shorts ? a.say.hi : "", HI);
      add("긴팔 티", longs, "벌", longs ? a.say.cool : "");
      if (cool < 17) add("니트나 맨투맨", cool < 10 ? cap(Math.ceil(T / 2), 1, 3) : cap(Math.ceil(T / 3), 1, 2), "벌", a.say.cool, LO);
      add("반바지", thin, "벌", thin ? a.say.hi : "", HI);
      add("긴바지", Math.max(1, pants - thin), "벌", "이틀에 한 벌");
      add("잠옷", 1, "벌", "", { back: true });
    }
    if (chilly(c)) {
      group = "옷";
      if (c.home.lo <= 5) add("공항까지 입을 겉옷", 1, "벌", "떠나는 달 서울 아침 평균 " + c.home.loS + "도");
      else add("도착해서 입을 겉옷", 1, "벌", "돌아오는 달 서울 아침 평균 " + c.homeBack.loS + "도");
    }

    group = "전자기기";
    add("휴대폰 충전기", 1, "", "", { must: true, back: true });
    add("보조배터리", 1, "", "160Wh 이하로 한 사람 2개까지", { mark: "기내로만", back: true });
    if (stay) add("이어폰", 1, "", "", { back: true });

    group = "씻는 것과 약";
    if (stay) {
      add("칫솔", 1, "", "", { back: true });
      add("세안제와 화장품", 1, "", c.over ? "기내에 들고 타면 용기마다 100ml 이하" : "", { back: true });
      add("평소 먹는 약", c.days + 1, "일치", "하루치 더", { must: true, back: true });
    }

    add("상비약", stay ? 1 : 0, "", "두통, 소화, 설사, 밴드", { share: true, back: true });
    if (c.over) add("여행용 어댑터", 1, "", "콘센트 모양이 나라마다 달라요", { share: true, back: true, must: true });
    if (c.pals > 1 && stay) add("멀티탭", 1, "", "콘센트 하나로 같이 충전해요", { share: true, back: true });
    if (stay) add("치약과 샴푸", 1, "", c.over ? "기내에 들고 타면 용기마다 100ml 이하" : "", { share: true, back: true });
    add("물티슈와 휴지", 1, "", "", { share: true });
    add("지퍼백과 비닐봉투", stay ? 5 : 2, "장", stay ? "액체류, 젖은 옷, 빨래" : "젖은 것과 쓰레기", { share: true });
    if (c.pals > 1) add("삼각대나 셀카봉", 1, "", "", { share: true, back: true });
    if (c.pals > 1) add("같이 쓸 돈 지갑", 1, "", "", { share: true });
    if (!stay) add("물과 간식", c.pals, "명분", "", { share: true });
    if (c.nights >= 6) add("여행용 세제와 빨랫줄", 1, "", c.nights + "박이라 중간에 빨래해요", { share: true, buy: true });
    if (c.nights >= 6) add("손톱깎이", 1, "", "", { share: true });
    /* 화면에 나오는 순서대로 */
    return GROUPS.reduce(function (all, g) { return all.concat(out.filter(function (x) { return x.group === g; })); }, []);
  }

  /* 두고 가도 되는 것 */
  function leave(c) {
    var a = c.air, out = [];
    if (!a.wet.wet) out.push("우산(" + a.say.wet + ")");
    if (a.lo.lo >= 14 && !chilly(c)) out.push("두꺼운 겉옷(" + a.say.lo + ")");
    if (a.hi.hi < 18) out.push("반팔과 샌들(" + a.say.hi + ")");
    return out;
  }

  /* 더 넣을까요: 사람마다 달라서 처음에는 넣지 않는 것 */
  function extras(c) {
    var list = ["안경이나 렌즈", "면도기", "생리용품", "카메라", "노트북"];
    if (c.nights) list.push("드라이기", "수건");
    if (c.air.hi.hi >= 24) list.push("수영복");
    list.push(c.over ? "목베개" : "텀블러", "장바구니");
    return list;
  }

  /* 날짜별 할 일. [할 일, 덧붙이는 말] */
  function todo(c, list) {
    var over = c.over, stay = c.nights > 0, a = c.air, week = [], eve = [], last = [];
    var buy = list.filter(function (x) { return x.buy && !x.off; }).map(function (x) { return x.name; });
    if (over) {
      week.push(["여권 유효기간 보기", "나라마다 기준이 달라요. 6개월 넘게 남은 편이 안전해요"]);
      week.push(["입국에 필요한 것 확인하기", "비자, 입국 신고, 전자 여행 허가"]);
      week.push(["여행자보험 들기", ""], ["환전하고 해외 결제 카드 확인하기", ""], ["로밍이나 eSIM 고르기", ""]);
    }
    week.push([stay ? "교통과 숙소 예약 다시 보기" : "교통 예약과 가는 곳 쉬는 날 보기", ""]);
    week.push(["입을 옷 꺼내 보기", a.say.lo + ". 세탁과 수선은 지금 맡겨요"]);
    if (buy.length) week.push(["없으면 사 두기", buy.join(", ")]);
    if (stay) week.push(["먹는 약 넉넉히 받아 두기", c.days + 1 + "일치"]);
    if (c.pals > 1) week.push(["같이 쓰는 것 담당 정하기", "짐 목록 아래에서 이름표를 달아요"]);
    if (c.nights >= 7) week.push(["집 비우는 동안 부탁하기", "우편물, 화분, 반려동물"]);

    eve.push(["실제 예보 보기", "목록은 달 평균으로 골랐어요. 그날 날씨는 다를 수 있어요"]);
    eve.push(["휴대폰과 보조배터리 충전하기", ""]);
    eve.push(["보조배터리를 기내 가방에 옮기기", (over ? "" : "비행기를 타면 ") + "부치는 가방에는 못 넣어요"]);
    if (over) eve.push(["액체류를 1L 지퍼백 하나에 모으기", "기내에 들고 타는 것만. 용기마다 100ml 이하"]);
    eve.push([over ? "여권과 지갑을 한자리에 두기" : "신분증과 지갑을 한자리에 두기", ""], ["집에서 나갈 시각 정하기", ""]);
    if (c.nights > 1) eve.push(["냉장고와 쓰레기통 비우기", ""]);
    eve.push(["가스, 창문, 난방 보기", ""]);

    if (stay) last.push(["콘센트에 꽂힌 충전기 뽑기", ""], ["욕실과 빨래 넌 곳 보기", ""], ["냉장고, 금고, 옷장, 침대 밑 보기", ""]);
    if (over) last.push(["여권이 어디 있는지 보기", ""], ["산 액체류는 부치는 가방에 넣기", "화장품, 술, 젤 같은 음식도 기내에는 용기마다 100ml까지예요"]);
    last.push(["보조배터리는 기내 가방에 넣기", (over ? "" : "비행기를 타면 ") + "부치는 가방에는 못 넣어요"]);
    if (over) last.push(["부칠 가방 무게 재기", "무게 제한은 항공사마다 달라요"], ["남은 교통카드와 현금 보기", ""]);
    if (over && a.lo.lo >= 12 && c.homeBack.lo <= 5) last.push(["도착해서 입을 겉옷을 맨 위에 두기", "돌아오는 달 서울 아침 평균 " + c.homeBack.loS + "도"]);
    last.push([stay ? "내일 나갈 시각 정하기" : "돌아가는 차 시각 보기", ""]);
    return { week: week, eve: eve, last: last };
  }

  /* 지난 여행에서 안 쓴 것인지. 가장 최근에 챙긴 여행의 결과를 따른다 */
  function verdict(name, past) {
    for (var i = past.length - 1; i >= 0; i--) {
      if ((past[i]["안 쓴 것"] || []).indexOf(name) >= 0) return past[i];
      if ((past[i]["짐"] || []).indexOf(name) >= 0) return null;
    }
    return null;
  }
  /* 안 썼던 것은 뺀다. 이번이 더 춥거나, 더 덥거나, 비가 더 잦으면 그 날씨 물건은 남긴다 */
  function learn(list, past, a) {
    var res = { out: [], kept: [] };
    list.forEach(function (x) {
      var p = x.must ? null : verdict(x.name, past);
      if (!p) return;
      var keep = x.kind === "cold" ? a.lo.lo < p["아침"] : x.kind === "hot" ? a.hi.hi > p["낮"] : x.kind === "wet" ? a.wet.wet > p["비"] : false;
      if (keep) { res.kept.push(x.name); return; }
      x.off = true;
      x.note = "지난 " + p["도시"] + " 여행에서 안 썼어요";
      res.out.push(x.name);
    });
    return res;
  }

  return { GROUPS: GROUPS, FEELS: FEELS, RAINS: RAINS, SETS: SETS, city: byName, month: month, air: air, wear: wear, pack: pack, leave: leave, extras: extras, todo: todo, learn: learn, josa: josa };
})();
