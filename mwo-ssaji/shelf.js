/* 진열대 문제를 만든다. 같은 날짜면 누구에게나 같은 다섯 판이 나온다 */
const Shelf = (() => {
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function mix(r, a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // 마트 가격표처럼 끝자리를 맞춘다: 2,980  5,490  12,900  34,500
  function ending(x) {
    const step = x >= 10000 ? 1000 : x >= 1000 ? 100 : 10;
    const tails = x >= 10000 ? [0, 300, 500, 800, 900] : x >= 1000 ? [0, 50, 80, 90] : [0];
    const lo = Math.floor(x / step) * step;
    let best = 0;
    for (const t of [...tails.map(t => lo + t), lo + step]) if (Math.abs(t - x) < Math.abs(best - x)) best = t;
    return best;
  }

  // 1500ml는 1.5L로, 3000g은 3kg으로 적는다
  function big(it) {
    const to = { g: 'kg', ml: 'L' }[it.u];
    return to && it.a >= 1000 && it.a % 10 === 0 ? { ...it, a: it.a / 1000, u: to } : it;
  }

  const DEALS = ['1+1', '1+1', '1+1', 'off', 'off', '2+1', 'half'];
  const OFFS = [10, 20, 25, 30, 40, 50];

  /* 한 판. want = { n 개수, lo~hi 1등과 2등의 차이, deals 행사 개수, big 제일 큰 것이 이기는지, deal 행사 상품이 이기는지 }
     big과 deal은 true, false, null(아무래도 좋음) */
  function make(r, good, want, at) {
    const combos = [];
    for (const a of good.a) for (const c of good.c) combos.push([a, c]);
    for (let t = 0; t < 600; t++) {
      const offers = mix(r, combos).slice(0, want.n).map(([a, c]) => ({ ...Price.blank(good.u), n: good.n, a, c }));
      for (let i = 0; i < want.deals; i++) {
        offers[i].d = pick(r, DEALS);
        if (offers[i].d === 'off') offers[i].r = pick(r, OFFS);
      }
      const packs = it => it.d === '1+1' || it.d === 'half' ? 2 : it.d === '2+1' ? 3 : 1;
      const qty = offers.map(it => it.a * it.c * packs(it));
      const max = Math.max(...qty), min = Math.min(...qty);
      if (max / min > 7 || new Set(qty).size < want.n - 1) continue;
      const w = Math.floor(r() * want.n);
      if (want.big !== null && (qty[w] === max) !== want.big) continue;
      if (want.deal !== null && !!offers[w].d !== want.deal) continue;
      const base = good.w * (0.86 + 0.26 * r());
      const second = want.lo + (want.hi - want.lo) * r();
      const near = pick(r, offers.map((_, i) => i).filter(i => i !== w));
      offers.forEach((it, i) => {
        const gap = i === w ? 0 : i === near ? second : second + 0.03 + r() * 0.22;
        const money = base * (1 + gap) * qty[i];
        it.p = ending(it.d === '2+1' ? money / 2 : it.d === 'half' ? money / 1.5 : it.d === 'off' ? money * 100 / (100 - it.r) : money);
      });
      const j = Price.judge(offers);
      if (j.state !== 'win' || j.wins.length !== 1 || j.wins[0] !== w) continue;
      if (j.second.gap < want.lo * 0.9 || j.second.gap > want.hi * 1.1) continue;
      if (offers.some(it => it.p < 500 || it.p > 99000) || new Set(offers.map(it => it.p)).size < want.n) continue;
      // 이긴 가격표를 정해진 자리에 놓는다
      const rest = mix(r, offers.filter((_, i) => i !== w));
      const items = []; for (let i = 0; i < want.n; i++) items.push(big(i === at ? offers[w] : rest.pop()));
      return { good, items, win: at };
    }
    return null;
  }

  const DAY = 86400000;
  // 'YYYYMMDD' → 2026년 1월 1일부터 며칠째인지
  const dayNo = key => Math.round((Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8)) - Date.UTC(2026, 0, 1)) / DAY);

  const ROUNDS = [
    { n: 2, lo: 0.25, hi: 0.45, deals: 0 },
    { n: 2, lo: 0.15, hi: 0.25, deals: 0 },
    { n: 2, lo: 0.12, hi: 0.25, deals: 1 },
    { n: 3, lo: 0.10, hi: 0.20, deals: 0 },
    { n: 4, lo: 0.06, hi: 0.12, deals: 2 }
  ];

  // 오늘의 다섯 판. 물건은 16일 동안 겹치지 않는다
  function daily(key) {
    const no = dayNo(key), per = GOODS.length / ROUNDS.length, block = Math.floor(no / per);
    const order = mix(rng(block * 7919 + 17), GOODS);
    const r = rng(no * 104729 + 71);
    const start = (no - block * per) * ROUNDS.length;
    // 다섯 판 가운데 두 판은 제일 큰 것이 지고, 행사가 있는 두 판은 셋 중 한 번꼴로 행사가 진다
    const big = mix(r, [true, true, true, false, false]);
    const spots = mix(r, [0, 0, 1, 1, r() < 0.5 ? 0 : 1]);
    return ROUNDS.map((want, i) => {
      const at = want.n === 2 ? spots[i] : Math.floor(r() * want.n);
      const spec = { ...want, big: big[i], deal: want.deals ? r() < 0.62 : null };
      const good = order[start + i];
      return make(r, good, spec, at) || make(r, good, { ...spec, deal: null }, at) || make(r, good, { ...spec, deal: null, big: null }, at);
    });
  }

  // 끝없는 진열대의 n번째 판(0부터). 갈수록 차이가 줄고 가격표가 는다
  function endless(r, n) {
    const lo = Math.max(0.05, 0.28 - n * 0.02);
    const count = n < 4 ? 2 : n < 10 ? pick(r, [2, 3, 3]) : pick(r, [3, 4, 4]);
    const deals = n < 2 ? 0 : Math.min(count - 1, r() < 0.7 ? 1 : 2);
    const want = { n: count, lo, hi: lo + 0.1, deals, big: r() < 0.6, deal: deals ? r() < 0.62 : null };
    for (;;) {
      const q = make(r, pick(r, GOODS), want, Math.floor(r() * count));
      if (q) return q;
      want.deal = want.big = null;
    }
  }
  const seconds = n => Math.max(7, 12 - n * 0.25);

  // 고른 것 때문에 더 낸 돈. 10원 단위
  function waste(q, i) {
    const j = Price.judge(q.items), row = j.rows[i];
    return Math.round((row.unit - j.best) * row.qty / 10) * 10;
  }

  // 첫 화면의 예시: 솔깃한 쪽이 지는 두 가지
  function trap(key) {
    const no = dayNo(key), r = rng(no * 15485863 + 5);
    // 처음 보는 사람이 바로 알아보게, 묶음이 없는 무게와 부피만 쓴다
    const list = GOODS.filter(g => (g.u === 'g' || g.u === 'ml') && g.w < 40).map(g => ({ ...g, a: g.a.filter(a => a * g.w < 11000), c: [1] })).filter(g => g.a.length > 1);
    for (;;) {
      const g = list[((no * 7) % list.length + list.length) % list.length];
      const q = make(r, g, { n: 2, lo: 0.08, hi: 0.22, deals: 1, big: null, deal: false }, no % 2 ? 0 : 1)
        || make(r, pick(r, list), { n: 2, lo: 0.08, hi: 0.22, deals: 1, big: null, deal: false }, 1);
      if (q) return q;
    }
  }

  return { rng, mix, pick, ending, make, daily, endless, seconds, waste, trap, dayNo, ROUNDS };
})();
