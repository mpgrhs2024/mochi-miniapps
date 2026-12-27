/* 단가 계산과 판정 */
const Price = (() => {
  // 물건 하나. n 이름, p 가격, a 하나 용량, u 단위, c 몇 개, d 행사, r 할인율, k 쿠폰, s 배송비
  const blank = (u = 'g') => ({ n: '', p: 0, a: 0, u, c: 1, d: '', r: 0, k: 0, s: 0 });
  // 저장해 둔 값이나 바깥에서 온 값을 쓸 수 있는 물건으로 고친다
  const LIMIT = { p: 99999999, a: 999999, c: 9999, r: 99, k: 9999999, s: 9999999 };
  function clean(raw) {
    const o = raw && typeof raw === 'object' ? raw : {}, it = blank(Units.UNIT[o.u] ? o.u : 'g');
    for (const f in LIMIT) {
      const n = Number(o[f]);
      if (Number.isFinite(n) && n > 0) it[f] = Math.min(LIMIT[f], f === 'a' ? Units.two(n) : Math.round(n));
    }
    if (it.d !== o.d && DEAL[o.d] && (o.d !== 'off' || it.r)) it.d = o.d;
    if (typeof o.n === 'string') it.n = o.n.replace(/\s+/g, ' ').trim().slice(0, 12);
    return it;
  }
  const DEAL = { '1+1': '1+1', '2+1': '2+1', half: '2개째 반값', off: '할인' };

  // 행사대로 한 번 살 때 내는 돈과 받는 양. 용량을 비우고 개수만 적으면 한 개 값으로 센다.
  // loose는 옆의 것이 그렇게 적혔다는 뜻이다. 그러면 1개짜리도 개수로 본다
  function buy(it, loose) {
    const bare = !it.a && (it.c > 1 || loose);
    const [dim, mul] = Units.UNIT[bare ? '개' : it.u], each = bare ? 1 : it.a;
    if (!(it.p > 0 && each > 0 && it.c > 0)) return null;
    let money = it.p, packs = 1;
    if (it.d === '1+1') packs = 2;
    else if (it.d === '2+1') { money = it.p * 2; packs = 3; }
    else if (it.d === 'half') { money = it.p * 1.5; packs = 2; }
    else if (it.d === 'off') money = it.p * (100 - it.r) / 100;
    if (it.k >= money) return null;
    money += it.s - it.k;
    const qty = Units.two(each * mul * it.c * packs);
    return { dim, money, packs, qty, unit: money / qty };
  }

  // 모두 견준다. rows는 items와 자리가 같고, 덜 적은 것은 null이다
  function judge(items) {
    const loose = items.some(it => it.p > 0 && !it.a && it.c > 1);
    const all = items.map((it, i) => { const b = buy(it, loose); return b && Object.assign(b, { i }); });
    const first = all.find(Boolean);
    const j = { rows: all, dim: first ? first.dim : Units.UNIT[items[0].u][0], n: 0, wins: [], second: null, mixed: false, state: 'empty' };
    if (!first) return j;
    // 무게와 부피처럼 서로 다른 것은 댈 수 없다. 먼저 적은 것과 같은 것만 견준다
    j.rows = all.map(r => r && r.dim === j.dim ? r : null);
    j.mixed = all.some(r => r && r.dim !== j.dim);
    const ok = j.rows.filter(Boolean).sort((a, b) => a.unit - b.unit || a.i - b.i);
    j.n = ok.length;
    j.best = ok[0].unit;
    j.top = ok[ok.length - 1].unit;
    for (const r of ok) r.gap = r.unit / j.best - 1;
    j.wins = ok.filter(r => r.gap <= Units.TIE).map(r => r.i);
    j.second = ok.find(r => r.gap > Units.TIE) || null;
    j.state = ok.length < 2 ? 'one' : !j.second ? 'tie' : 'win';
    return j;
  }

  // 진 쪽의 가격표가 얼마여야 이긴 쪽과 같아지는지
  function flip(it, row, best) {
    const need = best * row.qty + it.k - it.s;
    const p = it.d === '2+1' ? need / 2 : it.d === 'half' ? need / 1.5 : it.d === 'off' ? need * 100 / (100 - it.r) : need;
    if (!(p > 0)) return 0;
    const step = p >= 1000 ? 10 : 1;
    return Math.floor(p / step + 1e-9) * step;
  }

  // 따져 보면: 같은 양일 때 차이, 남겨도 되는 만큼, 뒤집히는 값
  function facts(items, j) {
    if (j.state !== 'win') return null;
    const w = j.rows[j.wins[0]], s = j.second;
    const small = j.rows.filter(r => r && r.gap > Units.TIE && r.qty < w.qty * 0.999).sort((a, b) => a.unit - b.unit)[0];
    return {
      win: w.i, second: s.i,
      same: (s.unit - w.unit) * w.qty,
      qty: w.qty,
      spare: small ? Math.floor((1 - w.unit / small.unit) * 100 + 1e-9) : 0,
      spareThan: small ? small.i : -1,
      flip: flip(items[s.i], s, j.best)
    };
  }

  // 판정 아래에 붙는 한마디. 뜻밖인 것부터 고른다. name을 주면 누가 그런지 함께 적는다
  function twist(items, j, name) {
    if (j.state !== 'win') return '';
    const w = items[j.wins[0]], row = j.rows[j.wins[0]], ok = j.rows.filter(Boolean), s = items[j.second.i];
    const who = i => name ? Units.josa(name(i), '은', '는') + ' ' : '';
    const lost = ok.filter(r => r.gap > Units.TIE).sort((a, b) => a.unit - b.unit);
    const without = (it, f) => { const b = buy({ ...it, [f]: 0 }); return b ? b.unit : Infinity; };
    if (!w.d) {
      for (const d of ['1+1', '2+1', 'half', 'off']) {
        const r = lost.filter(r => items[r.i].d === d && (d !== 'off' || items[r.i].r >= 10)).sort((a, b) => items[b.i].r - items[a.i].r)[0];
        if (r) return `${who(r.i)}${d === 'off' ? items[r.i].r + '% 할인' : DEAL[d]}인데도 졌어요`;
      }
    }
    if (w.k > 0 && without(w, 'k') > j.second.unit) return '쿠폰을 써야 이 값이에요';
    if (s.s > 0 && !w.s && without(s, 's') < j.best) return `${who(j.second.i)}배송비 때문에 졌어요`;
    if (j.second.gap < 0.03) return '차이가 3%도 안 돼요. 편한 걸로 사도 돼요';
    if (w.s > 0 && lost.every(r => !items[r.i].s)) return '배송비를 내도 더 싸요';
    const most = ok.reduce((a, b) => b.qty > a.qty * 1.001 ? b : a);
    if (most.gap > Units.TIE && most.qty > row.qty * 1.001) return '많이 사는 게 더 비싸요';
    if (j.second.gap >= 1) return '값이 반도 안 돼요';
    if (j.second.gap >= 0.8) return '거의 반값이에요';
    return '';
  }

  return { blank, clean, LIMIT, DEAL, buy, judge, flip, facts, twist };
})();
