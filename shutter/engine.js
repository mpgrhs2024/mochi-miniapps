'use strict';
// 셔터 열어 (2/14) 셈. 화면을 모르는 계산만 모았다.
// 정수 셈만 쓰므로 같은 번호의 창고는 어느 휴대폰에서도 똑같이 나온다.
SH.hash = (a, b = 0) => {
  let h = (a ^ Math.imul(b + 0x9E3779B9 | 0, 0x85EBCA6B)) | 0;
  h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39);
  return (h ^ h >>> 15) >>> 0;
};
SH.Dice = class {
  constructor(seed) { this.s = seed >>> 0; }
  n(k) { // 0부터 k-1까지
    this.s = this.s + 0x6D2B79F5 | 0;
    let t = Math.imul(this.s ^ this.s >>> 15, this.s | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) % k;
  }
  hit(percent) { return this.n(100) < percent; }
  of(list) { return list[this.n(list.length)]; }
  by(weights) { // {이름: 무게}에서 하나
    let sum = 0; for (const k in weights) sum += weights[k];
    let x = this.n(sum); for (const k in weights) if ((x -= weights[k]) < 0) return k;
  }
  mix(list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.n(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
};

// ── 돈 ── 게임 안에서만 쓰는 가짜 돈이다
const comma = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
SH.won = n => {
  if (n < 0) return '−' + SH.won(-n);
  const man = Math.floor(n / 10000), rest = n % 10000;
  if (!rest) return man ? comma(man) + '만 원' : '0원';
  const tail = rest % 1000 ? comma(rest) + '원' : rest / 1000 + '천 원';
  return man ? comma(man) + '만 ' + tail : tail;
};
SH.about = v => { const u = 10 ** Math.max(3, String(Math.round(v)).length - 2); return Math.round(v / u) * u; }; // 어림한 값. 앞 두 자리만 남긴다
const nice = v => v >= 100000 ? Math.round(v / 10000) * 10000 : v >= 10000 ? Math.round(v / 1000) * 1000 : Math.round(v / 500) * 500;

// 부르는 값의 계단. 한 자리 오를 때마다 열두 칸이다
const LADDER = [];
for (let unit = 100; unit <= 10000000; unit *= 10) for (const k of [10, 13, 16, 20, 25, 30, 35, 40, 50, 60, 70, 85]) LADDER.push(k * unit);
SH.step = (price, up = 1) => { const i = LADDER.findIndex(v => v > price); return LADDER[Math.min(i + up - 1, LADDER.length - 1)]; };
SH.floorStep = v => { let best = 0; for (const x of LADDER) if (x <= v) best = x; return best; };

// ── 창고 ── 물건 일곱 개
// 자리: 0·1 뒤쪽 바닥(큰 것), 2·3 가운데 바닥, 4·5·6 왼쪽 선반, 7·8 오른쪽 선반, 9·10 앞쪽 바닥
const ROOM = { L: [0, 1], M: [2, 3, 0, 1, 4], S: [5, 6, 7, 8, 4, 9, 10, 3, 2] };
const heroes = {}, fillers = {};
for (const p of 'mih') {
  const near = SH.IDS.filter(id => SH.GOODS[id].곳 === p || SH.GOODS[id].곳 === 'x');
  heroes[p] = near.filter(id => SH.GOODS[id].갈림); fillers[p] = near.filter(id => !SH.GOODS[id].갈림);
}
const tops = list => list.slice().sort((a, b) => SH.GOODS[b].값[1] - SH.GOODS[a].값[1]);

const draft = (seed, place) => {
  const d = new SH.Dice(seed), items = [], used = new Set(), room = { L: 2, LM: 5 };
  const fits = id => { const s = SH.GOODS[id].크기; return !used.has(id) && !(s === 'L' && !room.L) && !(s !== 'S' && !room.LM); };
  const add = (id, real, cover) => {
    const o = SH.GOODS[id], s = o.크기; used.add(id); if (s === 'L') room.L--; if (s !== 'S') room.LM--;
    const base = o.값[real ? 1 : 0], v = base <= 500 ? base : nice(base * (80 + d.n(46)) / 100);
    items.push({ id, real: !!real, v, cover: cover || '' }); return items[items.length - 1];
  };
  const find = (list, ok = () => true) => { const can = list.filter(id => fits(id) && ok(id)); return can.length ? d.of(can) : null; };
  const small = id => SH.GOODS[id].크기 !== 'L';

  // 1) 이야기의 뼈대: 보이는 보물, 보자기 속 보물, 상자 속 보물, 가짜뿐인 창고, 고만고만한 창고
  const kind = d.by({ seen: 28, cloth: 5, box: 3, trap: 38, plain: 26 });
  const stuff = fillers[place], cheap = stuff.filter(id => SH.GOODS[id].값[0] <= SH.PLACES[place].허름), fill = kind === 'trap' ? cheap : stuff; // 가짜뿐인 창고는 살림도 허름하다
  const list = heroes[place], gem = kind === 'seen' || kind === 'cloth' || kind === 'box';
  if (gem) add(find(list, kind === 'box' ? small : undefined), true, kind === 'seen' ? '' : kind);
  const fakes = kind === 'plain' ? 1 : gem ? 2 : 3;
  for (let i = 0; i < fakes; i++) { const id = find(list); if (id) add(id, kind === 'seen' && i === 0 && d.hit(18), ''); }

  // 2) 상자 하나와 보자기 하나. 가끔은 하나만 있다
  if (kind !== 'box' && d.hit(kind === 'cloth' ? 75 : 85)) {
    const what = d.by({ cat: 9, empty: 14, filler: 77 });
    add(what === 'filler' ? find(fill, small) || find(stuff, small) : what, false, 'box');
  }
  if (kind !== 'cloth' && d.hit(kind === 'box' ? 60 : 70)) add(find(fill) || find(stuff), false, 'cloth');
  // 3) 나머지는 그곳의 살림으로 채운다
  while (items.length < 7) { const id = find(fill, x => x !== 'paper' || d.hit(50)) || find(fill) || find(stuff) || find(list); add(id, false, ''); }

  // 4) 상자 글씨와 동전 연도
  for (const it of items) {
    if (it.cover === 'box') {
      const names = Object.keys(SH.LABELS), right = names.filter(k => SH.LABELS[k].includes(it.id));
      it.label = right.length && d.hit(75) ? d.of(right) : d.of(names);
    }
    if (it.id === 'coin') it.year = it.real ? 1998 : d.of(SH.COIN_YEARS);
  }
  // 5) 자리. 큰 것부터 놓고, 같은 크기끼리는 섞는다
  const free = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const rank = { L: 0, M: 1, S: 2 };
  for (const it of d.mix(items).sort((a, b) => rank[SH.GOODS[a.id].크기] - rank[SH.GOODS[b.id].크기])) {
    const size = it.cover === 'box' ? 'M' : SH.GOODS[it.id].크기, can = ROOM[size].filter(k => free.has(k));
    const first = can.slice(0, size === 'S' ? 7 : 2), slot = d.of(first.length ? first : [...free]);
    it.slot = slot; free.delete(slot);
  }
  const total = items.reduce((s, it) => s + it.v, 0), order = items.map((_, i) => i).sort((a, b) => items[a].v - items[b].v || a - b);
  return { place, kind, items, total, order };
};
// 마지막 하나가 뒤집는 맛이 약한 창고는 건너뛴다
const lively = st => { const top = st.items[st.order[6]].v; return st.kind === 'plain' ? top * 100 >= st.total * 30 : st.kind === 'trap' ? top * 100 >= st.total * 30 : top * 100 >= st.total * 45; };
SH.makeStorage = (seed, place) => {
  const root = SH.hash(seed, place.charCodeAt(0));
  for (let k = 0; ; k++) { const st = draft(SH.hash(root, k), place); if (lively(st) || k > 40) { st.seed = seed; seat(st, SH.hash(root, 9001)); return st; } }
};

// ── 상대 ── 아는 갈래의 물건은 진짜인지 안다. 그래도 싸게 사려고 제값의 65%까지만 친다. 모르는 물건은 어림한다
SH.RIVALS = {
  go: { 이름: '고 사장', 앎: ['old'], 좋아함: { old: 100, resell: 65, retro: 60, home: 60, toy: 40 }, 배짱: [61, 78] },
  cool: { 이름: '쿨거래', 앎: ['resell'], 좋아함: { resell: 100, retro: 80, toy: 70, old: 55, home: 50 }, 배짱: [54, 85], 성큼: 28 },
  kid: { 이름: '민수', 앎: [], 좋아함: { toy: 105, retro: 30, home: 10, old: 15, resell: 20 }, 배짱: [64, 90], 기죽음: true },
  gran: { 이름: '왕년 할머니', 앎: ['old', 'home'], 좋아함: { old: 95, home: 100, retro: 70, toy: 40, resell: 45 }, 배짱: [58, 82] },
  cafe: { 이름: '카페 사장', 앎: [], 좋아함: { retro: 105, old: 75, resell: 50, toy: 45, home: 40 }, 배짱: [66, 90], 기죽음: true },
};
// 모르는 사람이 진짜일 거라고 믿는 정도(%). 적을수록 남들이 놓치는 물건이다
const HOPE = { coin: 3, stamp: 18, plant: 16, board: 28, ball: 24, robot: 44, camera: 60, shoes: 48, ring: 72, pig: 60, comics: 68, kit: 60, arcade: 60, guitar: 90, safe: 48, mill: 60, dolls: 64, clock: 64, gram: 68, najeon: 80, scroll: 40, moon: 40 };
SH.guess = id => { const v = SH.GOODS[id].값, h = HOPE[id] || 0; return v.length > 1 ? (v[0] * (100 - h) + v[1] * h) / 100 : v[0]; };

const seat = (st, seed) => {
  const d = new SH.Dice(seed), place = SH.PLACES[st.place], near = { m: 'kid cafe cool kid', i: 'cool cafe go cool', h: 'gran go gran cafe' }[st.place].split(' ');
  const first = d.of(near), rest = d.mix(Object.keys(SH.RIVALS).filter(k => k !== first)).slice(0, 2);
  st.rivals = d.mix([first, ...rest]).map(who => {
    const r = SH.RIVALS[who]; let sum = 0, spark = 0, love = '', top = 0;
    for (const it of st.items) {
      if (!d.hit(88)) continue; // 못 보고 지나친 물건
      const o = SH.GOODS[it.id], like = o.갈래.reduce((m, t) => Math.max(m, r.좋아함[t] || 0), 0) || 20;
      let v;
      if (it.cover === 'box') { v = place.상자값 * (it.label === '건드리지 마시오' ? 2 : it.label === '버릴 것' ? .3 : 1); if (who === 'kid' && it.label === '민수 장난감') v += place.시작 * 14; }
      else {
        const knows = o.갈림 && o.갈래.some(t => r.앎.includes(t)) && d.hit(92);
        v = knows ? (it.real ? it.v * .65 : it.v) : o.갈림 ? SH.guess(it.id) : it.v;
        if (it.cover) v = (o.갈림 ? SH.guess(it.id) : it.v) * .7;
        else if (knows && it.real) spark = 1;
        v = v * like / 100;
        if (who === 'kid' && it.id === 'ball' && !it.real) v += place.시작 * 12; // 제 이름이 적힌 공이다
        if (v > top) { top = v; love = it.id; }
      }
      sum += v;
    }
    const nerve = r.배짱[0] + d.n(r.배짱[1] - r.배짱[0] + 1);
    return { who, limit: SH.floorStep(sum * nerve / 100), spark, love };
  });
  st.cat = d.hit(15) ? [2 + d.n(4), 7 + d.n(5), d.hit(40) ? 99 : 0] : null; // 고양이가 앞발을 드는 차례. 99는 막판
};

// ── 입찰 ── 시간을 밖에서 흘려 준다. 그래서 자동 플레이어도 같은 규칙으로 겨룬다
SH.CALL = [1.3, 2.4, 3.5]; // 한 번, 두 번, 낙찰
SH.Auction = class {
  constructor(st) {
    this.st = st; this.start = SH.PLACES[st.place].시작; this.price = 0; this.lead = ''; this.count = 0; this.wait = 0; this.call = 0; this.over = false;
    this.rivals = st.rivals.map(r => ({ ...r, out: false })); this.cat = st.cat; this.plan();
  }
  next(up = 1) { return this.price ? SH.step(this.price, up) : up > 1 ? SH.step(this.start, up - 1) : this.start; }
  plan() { // 다음에 누가 언제 부를지 정한다. 창고와 차례가 같으면 언제나 같다
    const d = new SH.Dice(SH.hash(this.st.seed ^ 0x5A17, this.count)), next = this.next(); this.move = null;
    for (const r of this.rivals) {
      if (r.who === this.lead) continue;
      if (r.limit < next) { r.out = true; continue; }
      const tight = next * 100 >= r.limit * 80, at = (70 + d.n(80) + (tight ? 40 + d.n(70) : 0)) / 100;
      let up = 1; if ((SH.RIVALS[r.who].성큼 || 0) > d.n(100) && this.next(2) * 100 <= r.limit * 85) up = 2;
      if (!this.move || at < this.move.at) this.move = { who: r.who, at, up };
    }
    if (this.cat && this.lead !== 'cat') {
      if (this.cat.includes(this.count)) this.move = { who: 'cat', at: .8 + d.n(60) / 100, up: 1 };
      else if (!this.move && this.cat.includes(99) && this.count > 3) { this.move = { who: 'cat', at: 2.9, up: 1 }; this.cat = this.cat.filter(k => k !== 99); }
    }
  }
  bid(who, up = 1) {
    if (this.over || who === this.lead) return false;
    this.price = this.next(up); this.lead = who; this.count++; this.wait = 0; this.call = 0;
    if (who === 'me' && up > 1) for (const r of this.rivals) if (SH.RIVALS[r.who].기죽음 && !r.out) r.limit = SH.floorStep(r.limit * .9);
    this.plan(); return true;
  }
  tick(dt) { // 일어난 일을 돌려준다
    if (this.over) return null;
    this.wait += dt;
    if (this.move && this.wait >= this.move.at) { const { who, up } = this.move; this.bid(who, up); return { kind: 'bid', who, up }; }
    if (!this.price) { if (!this.move && this.wait > 6) { this.over = true; return { kind: 'none' }; } return null; }
    if (this.call < 3 && this.wait >= SH.CALL[this.call]) { this.call++; if (this.call === 3) { this.over = true; return { kind: 'sold', who: this.lead }; } return { kind: 'call', n: this.call }; }
    return null;
  }
  // 나갔다 와도 하던 데서 잇는다. 처음부터 다시 부를 수 없게 하려는 것이다
  keep() { return [this.price, this.lead, this.count, Math.round(this.wait * 100) / 100, this.call, this.rivals.map(r => [r.limit, r.out ? 1 : 0]), this.cat, this.move && [this.move.who, this.move.at, this.move.up]]; }
  again([price, lead, count, wait, call, rivals, cat, move]) { Object.assign(this, { price, lead, count, wait, call, cat, move: move && { who: move[0], at: move[1], up: move[2] } }); this.rivals.forEach((r, i) => { r.limit = rivals[i][0]; r.out = !!rivals[i][1]; }); return this; }
  // 상대가 한도에 얼마나 가까운지. 0 느긋함, 1 솔깃함, 2 고민, 3 포기
  mood(r) { if (r.out && r.who !== this.lead) return 3; const p = this.price * 100 / Math.max(1, r.limit); return p >= 80 ? 2 : p >= 45 ? 1 : 0; }
};

// ── 날짜 ── 한국 날짜로 센다. 해외에 있어도 같은 날에는 같은 창고가 열린다
SH.today = () => {
  const t = new Date(new Date().getTime() + 9 * 60 * 60000), two = n => String(n).padStart(2, '0');
  return t.getUTCFullYear() + '-' + two(t.getUTCMonth() + 1) + '-' + two(t.getUTCDate());
};
SH.dayNo = date => { const [y, m, d] = date.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2027, 0, 1)) / 86400000); };
SH.dayText = date => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
SH.addDay = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
SH.dayPlace = date => 'mih'[(SH.dayNo(date) % 3 + 3) % 3];
SH.dayStorage = date => { // 날마다 이야기가 있는 창고가 나오게 종류를 먼저 정한다
  const seed = SH.hash(SH.dayNo(date) + 100000, 20270101), kind = new SH.Dice(seed).by({ gem: 62, trap: 23, plain: 15 }), place = SH.dayPlace(date);
  for (let k = 0; ; k++) { const st = SH.makeStorage(SH.hash(seed, k), place); if (k > 60 || (kind === 'gem' ? st.kind !== 'trap' && st.kind !== 'plain' : st.kind === kind)) return st; }
};
SH.signOf = st => { const names = SH.PLACES[st.place].간판; return names[SH.hash(st.seed, 11) % names.length]; };
SH.toneOf = st => SH.hash(st.seed, 5) % 3; // 벽 색

// 결과를 물건 이름 없이 보여 주는 막대 일곱 개. 싼 것부터 비싼 것까지
SH.bars = st => { const top = st.items[st.order[6]].v || 1; return st.order.map(i => { const v = st.items[i].v; let h = 1; while (h < 8 && h * h * top < v * 64) h++; return h; }); };
SH.barText = st => SH.bars(st).map(h => '▁▂▃▄▅▆▇█'[h - 1]).join('');

// 한 바퀴: 창고 다섯 개를 50만 원으로 돈다. 첫 바퀴는 규칙을 하나씩 익히도록 고른 창고다
SH.SEED_MONEY = 500000; SH.FLOOR_MONEY = 50000; SH.DAY_MONEY = 2000000;
SH.ROUTE = ['m', 'i', 'm', 'i', 'h'];
SH.FIRST_LAP = [679, 628, 826, 181, 263];
SH.lapStorage = (lapSeed, k) => SH.makeStorage(lapSeed ? SH.hash(lapSeed, k) : SH.FIRST_LAP[k], SH.ROUTE[k]);
SH.RANKS = [[200000, '빈손 구경꾼'], [500001, '골목 구경꾼'], [800000, '단골손님'], [1300000, '눈썰미 좋은 이웃'], [2000000, '골목 큰손'], [Infinity, '전설의 손전등']];
SH.rank = money => SH.RANKS.find(([top]) => money < top)[1];
