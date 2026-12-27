/* 쇼핑몰 상품 이름, 가격표 글, 받아쓴 말에서 가격과 용량을 찾는다 */
const Read = (() => {
  // 글자 → [단위, 몇 배]
  const MASS = {
    kg: ['g', 1000], 킬로그램: ['g', 1000], 킬로: ['g', 1000], 키로: ['g', 1000], g: ['g', 1], 그램: ['g', 1], 그람: ['g', 1],
    ml: ['ml', 1], 밀리리터: ['ml', 1], 밀리: ['ml', 1], 미리: ['ml', 1], cc: ['ml', 1], 리터: ['ml', 1000], l: ['ml', 1000],
    미터: ['m', 1], m: ['m', 1]
  };
  // 낱개를 세는 말과, 그것을 담는 통을 세는 말
  const INNER = '개입 매입 입 구 매 장 정 캡슐 포기 포 티백 스틱 환 알 롤 t p ea pcs'.split(' ');
  const OUTER = '개 봉지 봉 팩 캔 병 박스 상자 곽 통 세트 묶음 줄 컵 족 켤레 권 자루 단 모 마리 송이 판 망 묶 타'.split(' ');
  // 숫자가 붙어 있어도 양이 아닌 말
  const SIZE = 'cm mm 센치 센티 인치'.split(' ');
  const NOISE = '개월 개국 개째 단계 번째 인용 인분 인 겹 중 호 등급 위 년산 년 월 일 시간 시 분 초 종 도 번 배 배농축 세대 세 mg mcg iu ppm kcal mah v w a % ℃ °'.split(' ');

  const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = [...Object.keys(MASS), ...INNER, ...OUTER, ...SIZE, ...NOISE].sort((a, b) => b.length - a.length);
  const TOKEN = () => new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${words.map(w => re(w) + (/[a-z]$/.test(w) ? '(?![a-z])' : '')).join('|')})?`, 'g');
  const COUNTWORD = [...INNER, ...OUTER].sort((a, b) => b.length - a.length).join('|');
  // 말로 적은 수: 두 팩, 서른 개, 이 리터, 만오천원
  const ONE = { 하나: 1, 한: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 };
  const TENS = { 열: 10, 스물: 20, 스무: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90 };
  const HAN = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 }, POW = { 십: 10, 백: 100, 천: 1000 };
  const H = '[일이삼사오육칠팔구]', keys = o => Object.keys(o).join('|');
  const AFTER = `(?=(?:${COUNTWORD})(?:에|은|는|이|가|을|를|짜리|들이|씩|인데|이고)?(?![가-힣a-z]))`;
  const SAY = new RegExp(`(^|[\\s,(x])(?:(${keys(TENS)}) ?(${keys(ONE)})?|(${keys(ONE)})) ?${AFTER}`, 'g');
  const SAYN = new RegExp(`(${H}?백(?:${H}?십)?${H}?|${H}?십${H}?) ?${AFTER}`, 'g');
  const SAYQ = /([일이삼사오육칠팔구십백천]{1,9}) ?(?=(?:킬로그램|킬로|키로|그램|그람|밀리리터|밀리|미리|리터|미터|kg|ml|cc|g)(?![a-z]))/g;
  const PIECE = `(?:\\d+(?:\\.\\d+)? ?|${H})?[십백천만]`;
  const SAYW = new RegExp(`(${PIECE}(?: ?${PIECE}){0,7}(?: ?\\d{1,4}|${H})?) ?원`, 'g');
  function said(t) {
    let all = 0, part = 0, n = null;
    for (const w of t.match(/\d+(?:\.\d+)?|[가-힣]/g)) {
      if (/\d/.test(w)) n = Number(w);
      else if (HAN[w]) n = HAN[w];
      else if (POW[w]) { part += (n === null ? 1 : n) * POW[w]; n = null; }
      else { all += (part + (n || 0) || 1) * 10000; part = 0; n = null; }
    }
    return Math.round(all + part + (n || 0));
  }
  const NOISY = new RegExp(`\\d+(?:\\.\\d+)?\\+*\\s*(?:${NOISE.filter(w => /^[가-힣]/.test(w)).sort((a, b) => b.length - a.length).join('|')})(?![가-힣])`, 'g');
  const near = (a, b, gap = 0.012) => a > 0 && b > 0 && Math.abs(a / b - 1) < gap;

  // '100g당 750원'
  const PER = /\(?\s*(\d+(?:\.\d+)?)?\s*(kg|g|그램|ml|l|리터|m|개|매|장|정|포|롤|입|캡슐|봉|병|캔|구|팩|티백|t|스틱)\s*당\s*:?\s*(?:약\s*)?₩?\s*(\d+(?:\.\d+)?)\s*원?\s*\)?/;

  // 글자 모양을 하나로 맞춘다
  function tidy(raw) {
    let s = String(raw).normalize('NFKC').toLowerCase().replace(/[^\S\n]+/g, ' ')
      .replace(/https?:\S+/g, ' ')
      .replace(/[×\u2715\u2716\u2a2f*]/g, ' x ').replace(/[₩￦]/g, '₩').replace(/[~∼〜]/g, '~')
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
      .replace(/(\d|\d\s*(?:kg|g|ml|l|cc|m|t|p)|[가-힣)])x(?=\s*\d)/g, '$1 x ');
    // 5천 9백원, 1만 2천원, 이천구백오십원. 한글로 시작하면 낱말의 끝이 아닌지 앞 글자를 본다
    const word = (m, at) => /^[가-힣]/.test(m) && /[가-힣]/.test(s[at - 1] || '');
    s = s.replace(SAYW, (m, t, at) => word(m, at) ? m : ` ${said(t)}원`);
    s = s.replace(SAYQ, (m, t, at) => word(m, at) ? m : ` ${said(t)}`);
    s = s.replace(SAYN, (m, t, at) => word(m, at) || (t === '백' && !/^[매장]/.test(s.slice(at + m.length))) ? m : ` ${said(t)}`);
    // 고기 등급의 1++, 선크림의 SPF50+, '용기1+리필3'은 더하기 행사가 아니다
    if (/한우|육우|등급|등심|안심|채끝|갈비|소고기|쇠고기/.test(s)) s = s.replace(/(^|\s)\d\+{1,2}(?=[\s(가-힣])/g, ' ');
    s = s.replace(/(spf|pa)\s*\d*\+*/g, ' ').replace(/(?:용기|본품)\s*(\d+)\s*\+\s*리필\s*(\d+)(?!\d|\s*[a-z.])/g, (m, a, b) => ` ${+a + +b}개 `);
    s = s.replace(SAY, (m, a, ten, one, solo) => a + ((TENS[ten] || 0) + (ONE[one || solo] || 0)));
    return s;
  }

  // 행사
  function deal(s) {
    if (/(2|두)\s*(개|번)?\s*째\s*(는|상품)?\s*(반값|50\s*%)/.test(s)) return ['half', s.replace(/(2|두)\s*(개|번)?\s*째\s*(는|상품)?\s*(반값|50\s*%)/, ' ')];
    s = s.replace(/원\s*플러스\s*원|원\s*플\s*원|1\s*플러스\s*1/g, ' 1+1 ').replace(/투\s*플러스\s*원|2\s*플러스\s*1/g, ' 2+1 ');
    return ['', s];
  }

  // 돈: 가격, 배송비, 쿠폰, 100g당 얼마
  function money(s) {
    const got = { p: 0, s: 0, k: 0, per: null };
    const cut = (r, fn) => { s = s.replace(r, (...m) => { fn && fn(m); return ' '; }); };
    cut(new RegExp(PER, 'g'), m => {
      const u = MASS[m[2]] || ['개', 1];
      got.per = got.per || { u: u[0], q: Number(m[1] || 1) * u[1], won: Number(m[3]) };
    });
    cut(/(\d+)\s*원\s*(이상|미만|부터|이하)[^\n]{0,14}(무료|배송)?/g);
    cut(/(^|[^가-힣])(월|할부)\s*\d+\s*원/g);
    cut(/(적립|포인트|캐시백|캐시|페이백)[^\d\n]{0,8}(\d+)\s*(원|p|포인트)/g);
    cut(/(\d+)\s*(원|p)\s*(적립|포인트|캐시|페이백)/g);
    cut(/무료\s*배송|배송비?\s*(무료|없음|포함)|(로켓|새벽|당일|무배)\s*배송/g);
    cut(/(배송비?|택배비?|배달비?)\s*[:은는이가]?\s*(?:별도|추가)?\s*\+?\s*(\d+)\s*원/g, m => { got.s = got.s || Number(m[2]); });
    cut(/\+?\s*(\d+)\s*원\s*(배송비|택배비|배송|택배)(?!비|\s*(별도|\d|:))/g, m => { got.s = got.s || Number(m[1]); });
    const final = /쿠폰\s*(적용|할인)?\s*가/.test(s);
    cut(/쿠폰\s*(할인)?\s*:?\s*-?\s*(\d+)\s*원(?!\s*가)/g, m => { if (!final) got.k += Number(m[2]); });
    cut(/-?\s*(\d+)\s*원\s*(즉시\s*)?(할인|쿠폰)(?!\s*가)/g, m => { if (!final) got.k += Number(m[1]); });
    const list = [];
    cut(/(\d{2,9})\s*원|₩\s*(\d{2,9})/g, m => list.push(Number(m[1] || m[2])));
    // 원이 없으면 줄 끝에 홀로 남은 큰 숫자를 가격으로 본다
    if (!list.length) {
      const bare = s.match(/(?:^|[\s,:/])(\d{3,8})(?=\s*$|\s*\n)/m);
      if (bare) { list.push(Number(bare[1])); s = s.replace(bare[0], ' '); }
    }
    if (list.length) got.p = Math.min(...list);
    return [got, s];
  }

  // 글에서 양을 나타내는 조각을 차례로 모은다
  function tokens(s) {
    const list = [];
    let m;
    const r = TOKEN();
    while ((m = r.exec(s))) {
      const w = m[2] || '', n = Number(m[1]);
      const next = s[m.index + m[0].length] || '';
      // '3m형'이나 '10p세트'는 받고, 'rx100g2' 같은 모델 이름은 버린다
      const prev = s[m.index - 1] || '';
      const code = /[a-z]/.test(prev) && !(prev === 'x' && !/[a-z]/.test(s[m.index - 2] || ''));
      const t = { n, w, at: m.index, end: m.index + m[0].length, kind: 'bare', paren: open(s, m.index), total: /총\s*$/.test(s.slice(0, m.index)) };
      if (MASS[w]) { t.kind = 'mass'; t.u = MASS[w][0]; t.q = n * MASS[w][1]; }
      else if (SIZE.includes(w)) t.kind = 'size';
      else if (NOISE.includes(w)) t.kind = 'noise';
      else if (w) t.kind = 'count';
      if (code && t.kind !== 'mass') t.kind = 'noise';
      if (w === '포' && next === '기') t.w = '포기';
      if (n === 0) t.kind = 'noise';
      list.push(t);
    }
    return list;
  }
  const open = (s, at) => { const a = s.lastIndexOf('(', at), b = s.lastIndexOf(')', at); return a > b; };

  // 1+1, 500g+50g, 10+2개를 하나로 합친다
  function plus(s, list) {
    const out = [];
    let d = '', packs = 1;
    for (let i = 0; i < list.length; i++) {
      let t = list[i], b = list[i + 1];
      const parts = [t.n];
      while (b && /^\s*\+\s*$/.test(s.slice(t.end, b.at))) {
        if (t.kind === 'mass' && b.kind === 'mass' && t.u === b.u) t = { ...t, q: t.q + b.q, end: b.end };
        else if (t.kind === 'bare' && b.kind === 'mass' && t.n >= 10) t = { ...b, q: b.q * (t.n + b.n) / b.n, at: t.at };
        else if (t.kind === 'count' && b.kind === 'count') t = { ...t, n: t.n + b.n, end: b.end };
        else if (t.kind === 'bare' && b.kind === 'count' && !(t.n === 1 && b.n === 1)) t = { ...b, n: t.n + b.n, at: t.at };
        else if (t.kind === 'bare' && (b.kind === 'bare' || b.kind === 'count')) t = { ...t, n: t.n + b.n, end: b.end, sum: true };
        else break;
        parts.push(b.n);
        b = list[++i + 1];
      }
      if (!t.sum) { out.push(t); continue; }
      if (parts.length === 2 && parts[0] === 1 && parts[1] === 1) d = '1+1';
      else packs = t.n;
      // '1+1 (2개)', '2+1 총 3개'의 뒤쪽은 같은 말을 한 번 더 한 것이다
      if (b && b.kind === 'count' && b.n === t.n && /^[\s(,총]*$/.test(s.slice(t.end, b.at)) && (b.paren || b.total)) i++;
    }
    return { list: out, d, packs };
  }

  // 한 덩이(더하기로 나뉜 한쪽)의 양
  function amount(s, list) {
    // x로 이어진 것끼리 묶는다
    const groups = [];
    list.forEach((t, i) => {
      const p = list[i - 1];
      const link = p && /^\s*\)?\s*x\s*\(?\s*$/.test(s.slice(p.end, t.at));
      if (link) groups[groups.length - 1].push(t); else groups.push([t]);
    });
    let a = null, counts = [], total = null;
    const product = () => counts.reduce((x, c) => x * c.n, 1);
    for (const g of groups) {
      const sized = g.some(t => t.kind === 'size');
      const lone = g.length === 1;
      const lead = /(^|[^a-z])x\s*$/.test(s.slice(0, g[0].at));
      const use = g.filter(t => t.kind === 'mass' || t.kind === 'count' ||
        (t.kind === 'bare' && !sized && (lone ? lead : g.some(o => o.kind === 'mass' || o.kind === 'count'))));
      if (!use.length) continue;
      const mass = use.find(t => t.kind === 'mass');
      const cs = use.filter(t => t !== mass && t.kind !== 'mass').map(t => ({ n: t.n, w: t.w || '개' }));
      const p = cs.reduce((x, c) => x * c.n, 1);
      if (use.some(t => t.total)) { total = total || { mass, p, cs }; if (a || counts.length) continue; }
      if (mass) {
        if (!a) {
          const last = counts[counts.length - 1];
          a = { u: mass.u, q: mass.q };
          // '5개입 600g'의 600g은 다섯 개를 모두 단 무게다
          if (last && lone && /입$|^구$/.test(last.w)) counts = [];
          counts.push(...cs);
        } else if (mass.u === a.u) {
          const was = a.q * product(), now = mass.q * p;
          if (near(was, now) && p > product()) { a = { u: mass.u, q: mass.q }; counts = cs; }
        }
        continue;
      }
      // 앞에서 이미 센 것을 괄호나 '60롤'처럼 다시 적은 경우
      const many = counts.filter(c => c.n > 1).length;
      const same = p > 1 && p === product();
      const last = counts[counts.length - 1];
      if (same && many >= 2) continue;
      if (same && g[0].paren && (g.length > 1 || cs[0].w === last.w || /^(개|ea|개입)$/.test(cs[0].w) || /^(개|ea|개입)$/.test(last.w))) continue;
      counts.push(...cs);
    }
    if (!a && !counts.length && total) { a = total.mass ? { u: total.mass.u, q: total.mass.q } : null; counts = total.cs; }
    return { a, counts };
  }

  function quantity(s) {
    const sum = plus(s, tokens(s));
    let list = sum.list;
    // 봉투나 가방의 L는 담는 크기이지 양이 아니다
    if (/봉투|비닐|지퍼백|가방|백팩|배낭|캐리어|텀블러|보틀|물병|밀폐용기|반찬통|정리함|수납|냄비|밥솥|프라이팬|용지|복사지/.test(s) && list.some(t => t.kind === 'count')) list = list.filter(t => t.kind !== 'mass' || t.u === 'm');
    // 'A 3L 1개 + B 2L 2개'처럼 다른 물건이 더해지면 양을 합치고, 사은품은 뺀다
    let cut = -1;
    list.forEach((t, i) => { if (i && cut < 0 && /\+/.test(s.slice(list[i - 1].end, t.at))) cut = i; });
    if (cut > 0) {
      const at = s.slice(list[cut - 1].end, list[cut].at).indexOf('+') + list[cut - 1].end;
      const l = list.filter(t => t.at < at), r = list.filter(t => t.at > at);
      const x = amount(s, l), y = amount(s, r);
      if (x.a && y.a && x.a.u === y.a.u && !/사은품|증정|증정품|증정용|덤|선물/.test(s.slice(at))) {
        const mul = o => o.a.q * o.counts.reduce((v, c) => v * c.n, 1);
        return { a: { u: x.a.u, q: mul(x) + mul(y) }, counts: [], d: sum.d, packs: sum.packs };
      }
      return { ...x, d: sum.d, packs: sum.packs };
    }
    return { ...amount(s, list), d: sum.d, packs: sum.packs };
  }

  // 이름: 첫 숫자 앞에 있는 마지막 두 낱말. 양이 적힌 줄에서 먼저 찾는다
  const STOP = /^(특가|행사|할인|할인가|정가|판매가|최저가|쿠폰가|혜택가|회원가|단위가격?|단가|가격|무료배송|정품|국내산|국산|대용량|추천|x|vs|총|약|각|하고|그리고|이랑|랑|이고|인데|다른|데는?|곳은?|(여기|저기|거기|이거|저거|그거|이건|저건|그건|여긴|저긴|거긴|이쪽|저쪽|그쪽|우리)(는|은|이|가|도)?)$/i;
  const UNITS = /\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|cc|킬로|키로|그램|그람|밀리|미리|리터|미터|m|매|개|입|구|정|롤|봉|팩|캔|병|포|송이|단|원|%|\+)|원\s*플러스|투\s*플러스/i;
  function word(line) {
    const said = /\d/.test(line) ? line : tidy(line);
    const s = said.replace(/^.*!(?=.*\d)/, ' ').replace(/^\s*(?:(?:상품명|품명|제품명)\s*[:：]?|상품\s*[:：])/, ' ').replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】|<[^>]*>/g, ' ').replace(/[\u2605\u2606\u2665\u2661\u25a0\u25a1\u25cf\u25c6\u25b6\u203b|_"'`]+/g, ' ').replace(/\s+/g, ' ')
      .replace(/[\d,.]*\s*[만천백]?\s*원에?(?=\s|$)/g, ' ').replace(NOISY, ' ');
    const cut = s.search(UNITS);
    const head = (cut > 0 ? s.slice(0, cut) : cut === 0 ? '' : s).replace(/[\d,.:/+\-~x×*]+\s*$/i, ' ');
    const w = head.split(/[\s,/]+/).filter(x => /[가-힣A-Za-z]/.test(x) && !STOP.test(x));
    if (w.length) w[w.length - 1] = w[w.length - 1].replace(/([가-힣]{2,})(은|는)$/, '$1');
    let n = w.slice(-2).join(' ');
    if (n.length > 12) n = w[w.length - 1] || '';
    return n.slice(0, 12);
  }
  function name(raw) {
    const lines = String(raw).normalize('NFKC').split('\n').filter(l => /[가-힣A-Za-z]{2}/.test(l.replace(/[\d,.\s]*원|배송비?|무료|쿠폰|적립/g, '')));
    return lines.filter(l => UNITS.test(/\d/.test(l) ? l.replace(/[\d,.]+\s*원/g, '') : tidy(l))).map(word).find(Boolean) || (lines.length ? word(lines[0]) : '');
  }

  // 상품 하나
  function one(raw) {
    let [d, s] = deal(tidy(raw));
    const [got, rest] = money(s);
    const q = quantity(rest);
    d = d || q.d;
    const it = { ...Price.blank(), n: name(raw), p: got.p, s: got.s, k: got.k, d };
    let a = q.a && q.a.q, u = q.a && q.a.u, counts = q.counts.filter(c => c.n > 0);
    if (!a && counts.length) { a = counts[0].n; u = '개'; counts = counts.slice(1); }
    let c = counts.reduce((x, o) => x * o.n, 1) * q.packs;
    const per = !!got.per && !got.p;
    // '100g당 750원'만 있으면 그 값으로 채우고, 가격도 있으면 그 값에 맞는 쪽으로 읽는다
    if (got.per && !got.p) {
      if (!a) { a = got.per.q; u = got.per.u; }
      if (u === got.per.u) { got.p = Math.round(got.per.won * a * c / got.per.q); it.p = got.p; }
    } else if (got.per) {
      const want = got.p / got.per.won * got.per.q;
      const dbl = d === '1+1' ? 2 : 1;
      if (!a || (u === '개' && got.per.u !== '개')) { a = Number(want.toPrecision(2)); if (!near(a, want, 0.02)) a = Number(want.toPrecision(3)); u = got.per.u; c = 1; }
      else if (u === got.per.u && !near(a * c * dbl, want, 0.03)) {
        const fit = [1, ...counts.map(o => o.n), q.packs].find(n => near(a * n * dbl, want, 0.03));
        if (fit) c = fit;
      }
    }
    if (a) {
      if (u === 'g' && a >= 1000 && a % 10 === 0) { it.u = 'kg'; it.a = a / 1000; }
      else if (u === 'ml' && a >= 1000 && a % 10 === 0) { it.u = 'L'; it.a = a / 1000; }
      else { it.u = u; it.a = Units.two(a); }
    }
    it.c = Math.min(9999, Math.max(1, Math.round(c)));
    return { it: Price.clean(it), price: got.p > 0, size: a > 0, full: !!q.a || q.counts.length > 0, per };
  }

  /* 통째로 붙인 글: 카톡, 문자, 영수증, 주문 내역에서 상품이 아닌 것을 걷어 낸다 */
  const CHAT = /^\s*(?:\[[^\]]{1,20}\]\s*\[(?:오전|오후)?\s*\d{1,2}:\d{2}\]|20\d{2}(?:년|\.)\s*\d{1,2}(?:월|\.)\s*\d{1,2}(?:일|\.)\s*(?:오전|오후)\s*\d{1,2}:\d{2},[^:]{1,20}:)\s*/;
  const GONE = [
    /\[web발신\]|\(광고\)/gi, /(?:https?:\/\/|www\.)\S+/gi, /(^|\s)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,8}\/\S*/gi,
    // 날짜, 시각, 전화번호, 카드 번호, 바코드
    /(^|[^\d.])(?:20\d{2}|\d{2})\s?[-./년]\s?\d{1,2}\s?[-./월]\s?\d{1,2}(?!\d)(?:\s?일|\.)?(?:\s?\([월화수목금토일]\))?/g, /(^|[^\d./])\d{1,2}\/\d{1,2}(?=\s*(?:\(|까지|도착|부터|~|\d{1,2}:\d{2}|$))/g, /(^|[^\d:])(?:오전|오후)?\s?\d{1,2}:\d{2}(?::\d{2})?(?!\d)/g,
    /(^|[^\d-])(?:0\d{1,2}[-.)]\s?\d{3,4}[-.]\d{4}|1[568]\d{2}-\d{4}|\d{3}-\d{2}-\d{5})(?!\d)/g, /\d{4}-[\d*]{2,4}[-\d*]+/g, /(^|[^\d,.])\d{8,14}(?![\d,.]|\s*원)/g
  ];
  const SKIP = /^[^가-힣a-z\d]*(?:합\s*계|소\s*계|총\s*(?:계|액|금액|합계|구매|매출|수량|할인|결제)|부\s*가\s*세|부가가치세|[과면]\s*세|물품가액|받[을은]|거스름|현금(?!가)|신용|카드(?!\s*할인)|승인|일시불|할부|잔액|누적|포인트|적립|최대\s*적립|영수증|사업자|대표\s*[자:전]|전화|tel|주소|계산원|교환|환불|고객|문의|무료\s*수신|수신\s*거부|주문\s*(?:번호|일|내역|자)|운송장|송장|별점|평점|리뷰|찜|영업\s*시간|(?:행사\s*)?기간)/i;
  const TOTAL = /합\s*계|총\s*(?:결제|주문|구매)?\s*(?:액|금액)|결제\s*(?:예정\s*)?금액|^\s*금액/;
  const BILL = /영\s*수\s*증|합\s*계|부\s*가\s*세|거스름|받[을은]\s*(?:돈|금액)|총\s*구매액|단가\s+수량/;
  const HEAVY = /\d\s*(?:kg|g|ml|l|cc|리터|미터|그램|킬로)(?![a-z])/i;
  const digits = t => Number(t.replace(/,/g, ''));

  // '단가 수량 금액'처럼 곱이 맞는 세 수를 '수량개 금액원'으로 고쳐 적는다
  function till(l, bill) {
    const m = l.match(/(\d[\d,]*)\s*(?:원|개)?\s*(?:[x×*@]|\s)\s*(\d[\d,]*)\s*(?:원|개)?\s*(?:=|\s)\s*(\d[\d,]*)\s*원?\s*$/i);
    if (m) {
      const [a, b, c] = m.slice(1).map(digits), n = Math.min(a, b);
      if (a * b === c && c >= 100 && n < 1000) return `${l.slice(0, m.index)} ${n}개 ${c}원`;
    }
    const two = bill && l.match(/\s(\d{1,2})\s+(\d[\d,]{2,})\s*$/);
    return two ? `${l.slice(0, two.index)} ${two[1]}개 ${digits(two[2])}원` : l;
  }

  // 한 줄에 상품이 여럿이면 값이 끝나는(값이 먼저 오면 시작하는) 자리에서 나눈다. 모두 가격과 양이 있을 때만 나눈다
  const whole = t => { const r = one(t); return r.price && r.size && (!r.per || !!r.it.n); };
  function inline(l) {
    const ends = [];
    for (let i = l.indexOf('원'); i >= 0; i = l.indexOf('원', i + 1)) if (/(?:\d|\d\s?[만천백십]|[일이삼사오육칠팔구십백천만]{2})\s?$/.test(l.slice(Math.max(0, i - 4), i)) && !/^\s*(?:이상|미만|부터|이하|플)/.test(l.slice(i + 1, i + 5))) ends.push(i + 1);
    if (ends.length < 2 || ends.length > 40) return [l];
    const cut = marks => marks.map((e, i) => l.slice(i ? marks[i - 1] : 0, e));
    let list = cut([...ends, l.length]);
    if (!whole(list[0])) list = cut([...ends.slice(1).map(e => e - l.slice(Math.max(0, e - 14), e).match(/[\d,.]*[\s만천백십]{0,2}원$/)[0].length), l.length]);
    const out = [];
    for (const t of list) { if (!out.length || whole(t)) out.push(t); else out[out.length - 1] += t; }
    if (out.length < 2 || !out.every(whole)) return [l];
    // '120g 5개 4,100원 / 40개 28,900원'의 뒤쪽은 같은 상품의 다른 묶음이다
    return out.map((t, i) => {
      if (!i || HEAVY.test(t) || one(t).it.n) return t;
      const was = one(out[i - 1]).it; return was.a && was.u !== '개' && HEAVY.test(out[i - 1]) ? `${was.a}${was.u} ${t}` : t;
    });
  }

  function lines(raw) {
    const bill = BILL.test(raw), list = [];
    let total = 0;
    for (let l of raw.split(/\n+/)) {
      l = l.replace(/\s+/g, ' ').replace(CHAT, ''); for (const r of GONE) l = l.replace(r, (m, a) => (typeof a === 'string' ? a : '') + ' ');
      l = l.replace(/^\s*(?:\d{3}\s+|\d{1,2}[.)]\s+)(?=\D)/, '').replace(/(수량\s*[:：]?\s*\d{1,3})(?!\s*[\d가-힣])/, '$1개').trim();
      if (!/[\d가-힣a-z]/i.test(l) || /^\d{1,2}[.)위]?$/.test(l) || (/한정|제한|선착순/.test(l) && !/원/.test(l))) continue;
      if (!HEAVY.test(l) && (SKIP.test(l) || TOTAL.test(l))) { const n = TOTAL.test(l) && l.match(/(\d[\d,]*)\D*$/); if (n) total = Math.max(total, digits(n[1])); continue; }
      if (bill && !HEAVY.test(l) && /할인|에누리|쿠폰/.test(l)) { const n = l.match(/(\d[\d,]{2,})\D*$/); if (n && list.length) list.push(`쿠폰 ${digits(n[1])}원`); continue; }
      list.push(...inline(till(l, bill)));
    }
    return { list, total, bill };
  }

  // 여러 줄이면 상품마다 나눈다. 가격이 먼저 오는 글과 이름이 먼저 오는 글을 가린다
  function split(raw) {
    const { list, total, bill } = lines(String(raw)), won = bill ? /원|₩|\d{4}|\d{3}\s*$/ : /원|₩|\d{4}/;
    const has = list.map(l => {
      const r = one(l), t = tidy(l), p = r.price && won.test(t);
      if (/^[^가-힣]*(?:주문|구매)?\s*수량/.test(l)) return { p: false, q: false };
      // '(100ml당 332원)'은 곁들인 말이고, '목살 100g당 1,780원'은 상품이다
      return PER.test(t) && !r.full ? { p: p && (!r.per || !!r.it.n), q: r.per && !!r.it.n } : { p, q: r.size };
    });
    // 낸 돈이 '결제금액'에만 적혀 있으면 그것을 가격으로 쓴다
    if (total && !bill && !has.some(h => h.p)) { list.push(`${total}원`); has.push({ p: true, q: false }); }
    const first = has.find(h => h.p !== h.q) || { q: true };
    const lead = has.some(h => h.p && h.q) || first.q ? 'q' : 'p';
    const out = [];
    let cur = null;
    list.forEach((l, i) => {
      const full = cur && cur.p && cur.q;
      if (!cur || (full && has[i][lead])) { cur = { text: [], p: false, q: false }; out.push(cur); }
      cur.text.push(l); cur.p = cur.p || has[i].p; cur.q = cur.q || has[i].q;
    });
    return { list: out.map(o => o.text.join('\n')), total };
  }

  // 글 전체. 가격이나 양이 하나라도 나온 상품만, 견줄 때는 네 개까지
  function all(raw, most = 4) {
    const text = String(raw).slice(0, 4000), { list, total } = split(text);
    const got = list.map(one).filter(r => r.price || r.size), n = text.match(/수량\s*[:：]?\s*(\d{1,3})/);
    // '판매가 4,500원, 수량 2개, 결제금액 9,000원'은 곱이 맞으면 두 개 값으로 고친다
    if (got.length === 1 && total && n && n[1] > 1) { const it = got[0].it, p = it.p * n[1]; if (p === total || p + it.s - it.k === total) it.p = p; }
    return got.slice(0, most);
  }

  // 글에 적힌 산 날. 행사 기간, 도착할 날, 소비기한은 아니다. 앞날이거나 한 해가 넘었으면 버린다
  function day(raw, today) {
    for (const l of String(raw).slice(0, 4000).split('\n')) {
      if (/까지|기간|기한|도착|예정|부터|~/.test(l)) continue;
      const m = l.match(/(?:^|[^\d-])(20\d{2}|\d{2})\s?[-./년]\s?(\d{1,2})\s?[-./월]\s?(\d{1,2})(?!\d)/) || l.match(/(?:^|[^\d./])()(\d{1,2})\s?(?:월\s?|\/)(\d{1,2})(?=\s?일|\s?\(|\s+\d{1,2}:)/);
      if (!m || !(m[2] > 0 && m[2] < 13 && m[3] > 0 && m[3] < 32)) continue;
      const end = String(m[2]).padStart(2, '0') + String(m[3]).padStart(2, '0'), year = Number(today.slice(0, 4));
      const key = (m[1] ? 2000 + Number(m[1]) % 100 : year - (end > today.slice(4) ? 1 : 0)) + end;
      if (key <= today && key > year - 1 + today.slice(4)) return key;
    }
    return '';
  }

  // 영수증이나 주문 내역인지. 여러 가지를 산 글이라 서로 견주기보다 적어 두는 일이 먼저다
  const bill = raw => BILL.test(raw) || /주문\s*(?:일|번호|상세|내역|완료)|구매\s*(?:일|내역)/.test(raw);

  return { all, one, day, bill };
})();
