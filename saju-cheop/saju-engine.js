/* saju-engine.js · 사주 계산만 하는 파일. 화면과 문구는 모른다.
   모든 천간은 0~9(갑~계), 지지는 0~11(자~해), 기둥은 0~59(갑자~계해) 번호로 다룬다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./calendar-data.js'));
  else root.Saju = factory(root.CalData);
})(typeof self !== 'undefined' ? self : this, function (Cal) {
  'use strict';
  const mod = Cal.mod;

  // ───────── 기본 표 ─────────
  const STEM = [...'갑을병정무기경신임계'], STEM_H = [...'甲乙丙丁戊己庚辛壬癸'];
  const BRANCH = [...'자축인묘진사오미신유술해'], BRANCH_H = [...'子丑寅卯辰巳午未申酉戌亥'];
  const EL = [...'목화토금수'], EL_H = [...'木火土金水'];
  const GOD = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const STAGE = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const POS = ['year', 'month', 'day', 'hour'];
  const stemEl = s => s >> 1;
  const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];          // 지지의 본기 천간
  // 지장간 [천간, 날수]: 여기, 중기, 정기 순서. 합은 언제나 30일
  const HIDDEN = [
    [[8, 10], [9, 20]], [[9, 9], [7, 3], [5, 18]], [[4, 7], [2, 7], [0, 16]], [[0, 10], [1, 20]],
    [[1, 9], [9, 3], [4, 18]], [[4, 7], [6, 7], [2, 16]], [[2, 10], [5, 9], [3, 11]], [[3, 9], [1, 3], [5, 18]],
    [[4, 7], [8, 7], [6, 16]], [[6, 10], [7, 20]], [[7, 9], [3, 3], [4, 18]], [[4, 7], [0, 7], [8, 16]]
  ];
  const pack = (s, b) => mod(6 * s - 5 * b, 60);              // 천간·지지 → 60갑자 번호
  const S = i => i % 10, B = i => i % 12;
  const name = i => STEM[S(i)] + BRANCH[B(i)];
  const hanja = i => STEM_H[S(i)] + BRANCH_H[B(i)];

  // ───────── 옛 표준시와 서머타임 ─────────
  // IANA tz 자료(Asia/Seoul). [연, 월, 일, 시, UTC와의 차이(분), 서머타임(분)]
  const LEGAL = [
    [1800, 1, 1, 0, 508, 0], [1908, 4, 1, 0, 510, 0], [1912, 1, 1, 0, 540, 0],
    [1948, 6, 1, 0, 600, 60], [1948, 9, 13, 0, 540, 0], [1949, 4, 3, 0, 600, 60], [1949, 9, 11, 0, 540, 0],
    [1950, 4, 1, 0, 600, 60], [1950, 9, 10, 0, 540, 0], [1951, 5, 6, 0, 600, 60], [1951, 9, 9, 0, 540, 0],
    [1954, 3, 21, 0, 510, 0], [1955, 5, 5, 0, 570, 60], [1955, 9, 9, 0, 510, 0], [1956, 5, 20, 0, 570, 60],
    [1956, 9, 30, 0, 510, 0], [1957, 5, 5, 0, 570, 60], [1957, 9, 22, 0, 510, 0], [1958, 5, 4, 0, 570, 60],
    [1958, 9, 21, 0, 510, 0], [1959, 5, 3, 0, 570, 60], [1959, 9, 20, 0, 510, 0], [1960, 5, 1, 0, 570, 60],
    [1960, 9, 18, 0, 510, 0], [1961, 8, 10, 0, 540, 0], [1987, 5, 10, 2, 600, 60], [1987, 10, 11, 3, 540, 0],
    [1988, 5, 8, 2, 600, 60], [1988, 10, 9, 3, 540, 0]
  ].map(([y, m, d, h, off, dst]) => ({ from: Cal.dayNo(y, m, d) * 1440 + h * 60, off, dst }));
  const legalClock = min => LEGAL.reduce((r, x) => min >= x.from ? x : r);

  // ───────── 관계표 ─────────
  // 십성: 나(me)와 상대 천간의 오행 관계 5가지 × 음양이 같은지
  const god = (me, s) => mod(stemEl(s) - stemEl(me), 5) * 2 + ((s - me) % 2 ? 1 : 0);
  // 12운성: 양간은 앞으로, 음간은 거꾸로 센다
  const BIRTH = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const stage = (s, b) => mod((b - BIRTH[s]) * (s % 2 ? -1 : 1), 12);

  function stemRel(a, b) {                                     // 천간: 합, 충
    const d = Math.abs(a - b);
    if (d === 5) return 'hap';
    return d === 6 && Math.min(a, b) < 4 ? 'chung' : null;     // 갑경, 을신, 병임, 정계
  }
  const HAP6 = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];         // 자축, 인해, 묘술, 진유, 사신, 오미
  const HAP6_EL = [2, 2, 0, 1, 3, 4, 1, 1, 4, 3, 1, 0];
  const HYUNG = ['2-5', '5-8', '1-10', '7-10', '0-3'];          // 인사, 사신, 축술, 술미, 자묘 (인신·축미는 충으로 본다)
  const SELF = [4, 6, 9, 11];                                  // 진진, 오오, 유유, 해해
  const trine = b => b % 4;                                    // 0 신자진, 1 사유축, 2 인오술, 3 해묘미
  const TRINE_EL = [4, 3, 1, 0], KING = [0, 9, 6, 3];
  function branchRel(a, b) {
    if (a === b) return 'same';
    if (mod(a - b, 12) === 6) return 'chung';
    if (HAP6[a] === b) return 'hap6';
    if (trine(a) === trine(b) && (a === KING[trine(a)] || b === KING[trine(b)])) return 'hap3';
    if (HYUNG.includes(Math.min(a, b) + '-' + Math.max(a, b))) return 'hyung';
    return null;
  }

  // ───────── 사주 세우기 ─────────
  // 태어난 순간(UTC+9 분 번호)이 들어 있는 절기 달을 찾는다
  function solarMonth(min) {
    const y = Cal.civil(Math.floor(min / 1440)).y;
    const all = [[y - 1, 22]];
    for (let k = 0; k < 24; k += 2) all.push([y, k]);
    all.push([y + 1, 0]);
    let i = all.length - 1;
    while (i > 0 && Cal.term(all[i][0], all[i][1]) > min) i--;
    const info = ([ty, k]) => ({ name: Cal.TERM_NAME[k], at: Cal.term(ty, k) });
    const [ty, k] = all[i], nxt = all[i + 1] || [y + 1, 2];
    const sy = k >= 2 ? ty : ty - 1, order = mod(k / 2 - 1, 12);   // 0 = 입춘에 시작하는 인월
    return { sy, order, year: mod(sy - 4, 60), month: monthPillar(sy, order), prev: info([ty, k]), next: info(nxt) };
  }
  const monthPillar = (sy, order) => pack(mod(S(mod(sy - 4, 60)) % 5 * 2 + 2 + order, 10), mod(order + 2, 12));
  const hourPillar = (dayStem, hb) => pack((dayStem % 5 * 2 + hb) % 10, hb);

  /* p: { cal:'solar'|'lunar', y, m, d, leap, h, mi, unknown, sex:'m'|'f', lon }
     o: { solar: 태양시 보정, zasi: 'split'(야자시·조자시 구분) | 'whole'(23시부터 다음 날), hist: 옛 표준시·서머타임 반영 } */
  function chart(p, o) {
    o = Object.assign({ solar: true, zasi: 'split', hist: true }, o);
    let dn;
    if (p.cal === 'lunar') dn = Cal.lunarToDay(p.y, p.m, p.d, !!p.leap);
    else dn = Cal.validSolar(p.y, p.m, p.d) ? Cal.dayNo(p.y, p.m, p.d) : null;
    if (dn === null) return { error: p.cal === 'lunar' ? 'lunar' : 'solar' };
    const solar = Cal.civil(dn);
    if (solar.y < 1900 || solar.y > 2100) return { error: 'range' };
    const known = !p.unknown && Number.isInteger(p.h);
    if (known && (p.h < 0 || p.h > 23 || !((p.mi || 0) >= 0 && (p.mi || 0) < 60))) return { error: 'time' };

    const civil = dn * 1440 + (known ? p.h * 60 + (p.mi || 0) : 720);      // 시간을 모르면 낮 12시로 본다
    const legal = o.hist ? legalClock(civil) : { off: 540, dst: 0 };
    const kst = civil - legal.off + 540;                                   // 절기표와 같은 UTC+9
    const local = !known ? civil
      : o.solar ? civil - legal.off + Math.round((p.lon || 127.5) * 4)     // 경도 1도 = 4분
        : civil - legal.dst;
    const sm = solarMonth(kst), notes = [];

    let day = Cal.dayGanji(Math.floor(local / 1440)), hour = null;
    const min = mod(local, 1440), late = known && min >= 1380;             // 23시 뒤(야자시)
    if (known) {
      const hb = Math.floor((min + 60) / 120) % 12;
      hour = hourPillar(S(day + (late ? 1 : 0)), hb);                      // 야자시도 시간의 천간은 다음 날 기준
      if (late && o.zasi === 'whole') day = (day + 1) % 60;
    }

    // 화면에서 알려 줄 것
    if (legal.off !== 540) notes.push({ k: legal.dst ? 'dst' : solar.y < 1912 ? 'old' : 'half', shift: 540 - legal.off });
    if (known && Math.floor(local / 1440) !== dn) notes.push({ k: 'prevday' });
    if (late) notes.push({ k: o.zasi === 'whole' ? 'whole' : 'late' });
    if (known) {
      const a = kst - sm.prev.at, b = sm.next.at - kst;
      if (Math.min(a, b) <= 60) notes.push({ k: 'near', name: a < b ? sm.prev.name : sm.next.name, min: Math.min(a, b), after: a < b });
    } else {
      const s0 = solarMonth(dn * 1440), s1 = solarMonth(dn * 1440 + 1439);
      if (s0.month !== s1.month) {
        const at = mod(s1.prev.at, 1440);
        notes.push({ k: 'split', name: s1.prev.name, h: Math.floor(at / 60), mi: at % 60, from: s0.month, to: s1.month, y0: s0.year, y1: s1.year });
      }
    }
    return {
      solar, lunar: Cal.toLunar(dn), dn, known, sex: p.sex, notes,
      year: sm.year, month: sm.month, day, hour, me: S(day), sy: sm.sy,
      kst, prev: sm.prev, next: sm.next, localMin: known ? min : null, shift: known ? local - civil : 0
    };
  }
  const pillars = c => POS.filter(k => c[k] !== null).map(k => ({ at: k, i: c[k], s: S(c[k]), b: B(c[k]) }));

  // ───────── 풀이에 쓰는 분석 ─────────
  function analyze(c) {
    const P = pillars(c), plain = [0, 0, 0, 0, 0], deep = [0, 0, 0, 0, 0];
    for (const x of P) {
      plain[stemEl(x.s)]++; plain[BRANCH_EL[x.b]]++;
      deep[stemEl(x.s)]++;
      for (const [s, d] of HIDDEN[x.b]) deep[stemEl(s)] += d / 30;
    }
    const n = P.length * 2, share = deep.map(v => v / n), mine = stemEl(c.me);

    // 나를 돕는 기운(나와 같은 오행 + 나를 낳는 오행)의 비율. 태어난 달을 가장 무겁게 본다
    const W = { year: 1, month: 3, day: 1.5, hour: 1 };
    let help = 0, all = 0;
    for (const x of P) {
      if (x.at !== 'day') { all += 1; if (supports(stemEl(x.s), mine)) help += 1; }
      for (const [s, d] of HIDDEN[x.b]) { const w = W[x.at] * d / 30; all += w; if (supports(stemEl(s), mine)) help += w; }
    }
    const ratio = help / all, power = ratio >= .52 ? 'strong' : ratio <= .36 ? 'weak' : 'even';

    // 오행별로 나에게 얼마나 반가운지(-1 ~ 1): 힘의 균형 + 부족함 + 계절
    const push = clamp((ratio - .44) / .3, -1, 1), mb = B(c.month);
    const cold = mb === 11 || mb <= 1, hot = mb >= 5 && mb <= 7;
    const favor = share.map((v, e) => {
      let f = (supports(e, mine) ? -push : push) * .55 + clamp((.2 - v) / .2, -1, 1) * .45;
      if (cold) f += e === 1 ? .35 : e === 4 ? -.2 : 0;
      if (hot) f += e === 4 ? .35 : e === 1 ? -.2 : 0;
      return clamp(f, -1, 1);
    });
    const order = [0, 1, 2, 3, 4].sort((a, b) => favor[b] - favor[a]);
    return { plain, deep, share, count: n, ratio, power, favor, good: order[0], good2: order[1] };
  }
  const supports = (e, mine) => e === mine || (e + 1) % 5 === mine;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // 신살 8종. 결과: { 이름: [있는 기둥] }
  const GWIIN = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [5, 3], [5, 3]];
  const MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3], YANGIN = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };
  const PEACH = [9, 6, 3, 0], HORSE = [2, 11, 8, 5], COVER = [4, 1, 10, 7];     // 삼합 묶음별 도화·역마·화개
  const GOEGANG = [pack(6, 4), pack(6, 10), pack(8, 4), pack(8, 10), pack(4, 10)];
  const empty = i => { const b = mod(10 - Math.floor(i / 10) * 2, 12); return [b, b + 1]; };
  function stars(c) {
    const P = pillars(c), base = [B(c.year), B(c.day)], out = {};
    const add = (k, f) => { const hit = P.filter(f).map(x => x.at); if (hit.length) out[k] = hit; };
    const by = T => x => base.some(b => T[trine(b)] === x.b);
    add('도화', by(PEACH)); add('역마', by(HORSE)); add('화개', by(COVER));
    add('천을귀인', x => GWIIN[c.me].includes(x.b));
    add('문창귀인', x => MUNCHANG[c.me] === x.b);
    add('양인', x => YANGIN[c.me] === x.b);
    add('괴강', x => x.at === 'day' && GOEGANG.includes(x.i));
    add('공망', x => x.at !== 'day' && empty(c.day).includes(x.b));
    return out;
  }

  // 원국 안의 합·충·형. 일주가 낀 것, 가까운 기둥끼리 만난 것을 앞에 둔다
  function relations(c) {
    const P = pillars(c), out = [];
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], far = j - i, w = (a.at === 'day' || b.at === 'day' ? 0 : 1) + far * .5;
      const sr = stemRel(a.s, b.s), br = branchRel(a.b, b.b);
      if (sr) out.push({ k: sr === 'hap' ? 'stemHap' : 'stemChung', a: a.at, b: b.at, t: STEM[a.s] + STEM[b.s] + (sr === 'hap' ? '합' : '충'), w });
      if (br && (br !== 'same' || SELF.includes(a.b))) {
        const T = { hap6: '합', hap3: '반합', chung: '충', hyung: '형', same: '자형' };
        out.push({ k: br === 'same' ? 'hyung' : br, a: a.at, b: b.at, t: BRANCH[a.b] + BRANCH[b.b] + T[br], w });
      }
    }
    // 세 글자가 모두 모인 삼합
    for (let t = 0; t < 4; t++) {
      const need = [KING[t], mod(KING[t] + 4, 12), mod(KING[t] + 8, 12)], has = need.map(b => P.find(x => x.b === b));
      if (has.every(Boolean)) out.push({ k: 'full', a: has[0].at, b: has[1].at, t: need.map(b => BRANCH[b]).join('') + ' 삼합', el: TRINE_EL[t], w: -1 });
    }
    return out.sort((x, y) => x.w - y.w);
  }

  // ───────── 운의 흐름 ─────────
  // 기둥 하나가 나에게 주는 느낌(-1 ~ 1)
  function pull(c, an, i) {
    const s = S(i), b = B(i), mb = B(c.day), rel = branchRel(mb, b), sr = stemRel(c.me, s), gw = GWIIN[c.me].includes(b);
    let v = .45 * an.favor[stemEl(s)] + .55 * an.favor[BRANCH_EL[b]];
    v += { hap6: .22, hap3: .18, chung: -.3, hyung: -.14 }[rel] || 0;
    v += sr === 'hap' ? .16 : sr === 'chung' ? -.14 : 0;
    if (gw) v += .2;
    return { v: clamp(v, -1, 1), rel, sr, gw, god: god(c.me, s), god2: god(c.me, MAIN[b]) };
  }
  const level = v => v >= .5 ? 5 : v >= .17 ? 4 : v > -.17 ? 3 : v > -.5 ? 2 : 1;

  // 대운: 양남음녀는 다음 절기까지, 음남양녀는 지난 절기까지의 날수 ÷ 3
  function daeun(c, today) {
    const forward = (S(c.year) % 2 === 0) === (c.sex === 'm');
    const gap = (forward ? c.next.at - c.kst : c.kst - c.prev.at) / 1440;
    const start = Math.max(1, Math.round(gap / 3));
    const age = today === undefined ? null : ageAt(c, today);
    const list = [];
    for (let from = start, k = 0; from <= 95; from += 10, k++) {
      list.push({ i: mod(c.month + (forward ? k + 1 : -k - 1), 60), from, to: from + 9, year: c.solar.y + from });
    }
    return { forward, start, gap, term: forward ? c.next.name : c.prev.name, list, age, now: age === null ? -1 : list.findIndex(x => age >= x.from && age <= x.to) };
  }
  function ageAt(c, dn) {                                      // 만 나이
    const t = Cal.civil(dn);
    return t.y - c.solar.y - (t.m < c.solar.m || (t.m === c.solar.m && t.d < c.solar.d) ? 1 : 0);
  }
  const yearFlow = (c, an, y) => {
    const i = mod(y - 4, 60);
    return Object.assign({ y, i, from: Cal.term(y, 2), to: y < 2101 ? Cal.term(y + 1, 2) : null }, pull(c, an, i));
  };
  function monthFlow(c, an, y) {                               // y년 입춘부터 열두 달
    return Array.from({ length: 12 }, (_, o) => {
      const i = monthPillar(y, o), t = n => n < 12 ? Cal.term(y, n * 2) : Cal.term(y + 1, (n - 12) * 2);
      return Object.assign({ i, from: t(o + 1), to: t(o + 2) }, pull(c, an, i));
    });
  }

  // ───────── 오늘 ─────────
  function daily(c, an, dn) {
    const i = Cal.dayGanji(dn), f = pull(c, an, i), s = S(i), b = B(i);
    const wave = ((i * 7 + c.day * 11) % 9 - 4) / 40;            // 같은 간지라도 사람마다 조금씩 다르게(±0.1)
    const v = clamp(f.v + wave, -1, 1);
    // 오늘 이미 많은 기운은 덜고, 나에게 반가운 기운을 고른다
    const want = an.favor.map((x, e) => x - (stemEl(s) === e ? .35 : 0) - (BRANCH_EL[b] === e ? .35 : 0));
    const el = want.indexOf(Math.max(...want));
    let best = 3, top = -9;
    for (let h = 3; h <= 10; h++) {                              // 묘시(아침)부터 술시(밤)까지
      const r = branchRel(B(c.day), h), q = an.favor[BRANCH_EL[h]] + (GWIIN[c.me].includes(h) ? .4 : 0) +
        ({ hap6: .4, hap3: .3, chung: -.5 }[r] || 0) + (HAP6[b] === h ? .35 : mod(b - h, 12) === 6 ? -.4 : 0);
      if (q > top) { top = q; best = h; }
    }
    return Object.assign(f, { i, dn, v, score: Math.round(71 + v * 24), level: level(v), el, num: [3, 7, 5, 9, 1][el] + (i % 2 ? 0 : [5, -5, 5, -5, 5][el]), hour: best });
  }

  // ───────── 궁합 ─────────
  const GOD_FIT = {                                            // 십성 다섯 묶음(비겁·식상·재성·관성·인성)이 관계에서 갖는 점수
    love: [68, 80, 92, 90, 82], friend: [90, 86, 76, 66, 82], work: [66, 82, 86, 84, 86]
  };
  const WEIGHT = { love: [.32, .33, .2, .15], friend: [.25, .25, .2, .3], work: [.2, .2, .35, .25] };
  function match(a, b, aa, ab, mode) {
    const sr = stemRel(a.me, b.me), d = mod(stemEl(b.me) - stemEl(a.me), 5);
    const stem = sr === 'hap' ? 'hap' : sr === 'chung' ? 'chung' : ['same', 'give', 'ctrl', 'ctrled', 'take'][d];
    const stemPt = { hap: 96, give: 82, take: 82, same: 74, ctrl: 62, ctrled: 62, chung: 54 }[stem];
    const PT = { hap6: 95, hap3: 88, same: 76, chung: 50, hyung: 58 };
    const home = branchRel(B(a.day), B(b.day)), root = branchRel(B(a.year), B(b.year));
    const branchPt = (PT[home] || 72) * .7 + (PT[root] || 72) * .3;
    const fill = (x, y) => x.favor.reduce((t, f, e) => t + f * (y.share[e] - .2), 0);      // y가 x에게 채워 주는 정도
    const fa = fill(aa, ab), fb = fill(ab, aa), elPt = clamp(72 + (fa + fb) * 60, 45, 97);
    const ga = god(a.me, b.me), gb = god(b.me, a.me);
    const rolePt = (GOD_FIT[mode][ga >> 1] + GOD_FIT[mode][gb >> 1]) / 2;
    const parts = [stemPt, branchPt, elPt, rolePt].map(Math.round);
    const w = WEIGHT[mode], score = Math.round(clamp(parts.reduce((t, v, k) => t + v * w[k], 0), 45, 97));
    // 서로에게 가장 채워 주는 오행
    const gift = (x, y) => [0, 1, 2, 3, 4].map(e => [x.favor[e] * y.share[e], e]).sort((p, q) => q[0] - p[0])[0][1];
    return { score, tier: score >= 83 ? 4 : score >= 75 ? 3 : score >= 66 ? 2 : 1, parts, stem, home, root, fill: (fa + fb) / 2, ga, gb, giftA: gift(aa, ab), giftB: gift(ab, aa) };
  }

  return {
    STEM, STEM_H, BRANCH, BRANCH_H, EL, EL_H, GOD, STAGE, POS, HIDDEN, MAIN, BRANCH_EL, stemEl, S, B, pack, name, hanja,
    god, stage, stemRel, branchRel, empty, legalClock, solarMonth, chart, pillars, analyze, stars, relations,
    pull, level, daeun, ageAt, yearFlow, monthFlow, daily, match
  };
});
