'use strict';
// 한 탕 한 마리 (1/14) 규칙과 추론. 화면과 상관없는 계산만 있다.
// 판은 { n, map }이다. map[칸]은 그 칸이 들어 있는 탕의 번호(0 ~ n-1), 칸 번호는 줄 * n + 열이다.
const HT = window.HT = {};

// 한 자리에 앉으면 못 앉게 되는 칸인가: 같은 가로줄, 같은 세로줄, 같은 탕, 바로 옆(대각선까지)
HT.clash = (board, a, b) => {
  const n = board.n, r = Math.floor(a / n) - Math.floor(b / n), c = a % n - b % n;
  return a !== b && (r === 0 || c === 0 || board.map[a] === board.map[b] || Math.abs(r) === 1 && Math.abs(c) === 1);
};
// 두 자리가 왜 안 되는지 하나만. 같은 탕, 같은 줄이 아니면 대각선으로 맞닿은 것이다
HT.why = (board, a, b) => {
  const n = board.n;
  return board.map[a] === board.map[b] ? 'tub' : Math.floor(a / n) === Math.floor(b / n) ? 'row' : a % n === b % n ? 'col' : 'near';
};

// 가로줄 n개, 세로줄 n개, 탕 n개. 셋 다 수달이 꼭 한 마리씩 앉는 묶음이다.
HT.units = board => {
  if (board.units) return board.units;
  const n = board.n, all = board.map.map((_, i) => i), list = [];
  for (let i = 0; i < n; i++) list.push({ kind: 'tub', i, cells: all.filter(c => board.map[c] === i) });
  for (let i = 0; i < n; i++) list.push({ kind: 'row', i, cells: all.filter(c => Math.floor(c / n) === i) });
  for (let i = 0; i < n; i++) list.push({ kind: 'col', i, cells: all.filter(c => c % n === i) });
  return board.units = list;
};

// 앉은 수달(seats)과 막음돌(stones)을 보고, 아직 앉을 수 있는 칸을 1로 적는다
HT.open = (board, seats, stones) => {
  const open = board.map.map(() => 1);
  seats.forEach(s => open.forEach((_, c) => { if (c === s || HT.clash(board, s, c)) open[c] = 0; }));
  (stones || []).forEach(c => { open[c] = 0; });
  return open;
};

// 정답을 모두 찾는다. most개를 찾으면 멈춘다. 돌려주는 정답은 줄마다 수달이 앉는 열이다.
HT.solve = (board, most = 2) => {
  const { n, map } = board, found = [], cols = [];
  const go = (r, usedCol, usedTub) => {
    if (r === n) { found.push(cols.slice()); return; }
    for (let c = 0; c < n && found.length < most; c++) {
      if (usedCol >> c & 1 || usedTub >> map[r * n + c] & 1 || r && Math.abs(cols[r - 1] - c) < 2) continue;
      cols[r] = c;
      go(r + 1, usedCol | 1 << c, usedTub | 1 << map[r * n + c]);
    }
  };
  go(0, 0, 0);
  return found;
};

// 다음 한 수를 쉬운 것부터 찾는다. 찍지 않고 까닭이 있는 것만 돌려준다.
//   { how, units, seat }  이 자리에 앉힌다      { how, units, inside, out }  out 칸들을 막는다
//   how: one 한 자리만 남음, line 탕의 자리가 한 줄에 몰림, home 줄의 자리가 한 탕에 몰림,
//        press 여기 앉으면 그 묶음의 자리가 없어짐, pack 탕 k개가 k줄에 몰림, fence k줄의 자리가 탕 k개에 몰림
HT.next = (board, seats, open) => {
  const { n, map } = board, rowOf = c => Math.floor(c / n), colOf = c => c % n;
  const units = HT.units(board).map(u => ({ ...u, left: u.cells.filter(c => open[c]) }))
    .filter(u => !u.cells.some(c => seats.includes(c)));
  const dead = units.find(u => !u.left.length);
  if (dead) return { how: 'dead', units: [dead] };

  const one = units.find(u => u.left.length === 1);
  if (one) return { how: 'one', units: [one], seat: one.left[0] };

  const tubs = units.filter(u => u.kind === 'tub'), rows = units.filter(u => u.kind === 'row'), cols = units.filter(u => u.kind === 'col');
  const same = (cells, of) => cells.every(c => of(c) === of(cells[0]));
  for (const t of tubs) for (const [lines, of] of [[rows, rowOf], [cols, colOf]]) {
    if (!same(t.left, of)) continue;
    const line = lines.find(l => l.i === of(t.left[0])), out = line.left.filter(c => map[c] !== t.i);
    if (out.length) return { how: 'line', units: [t, line], inside: t.left, out };
  }
  for (const line of [...rows, ...cols]) {
    if (!same(line.left, c => map[c])) continue;
    const t = tubs.find(u => u.i === map[line.left[0]]), out = t.left.filter(c => !line.left.includes(c));
    if (out.length) return { how: 'home', units: [line, t], inside: line.left, out };
  }
  for (const size of [2, 3, 4, 5]) for (const u of units) {
    if (u.left.length !== size) continue;
    const out = open.map((_, c) => c).filter(c => open[c] && !u.cells.includes(c) && u.left.every(x => HT.clash(board, c, x)));
    if (out.length) return { how: 'press', units: [u], inside: u.left, out };
  }
  for (const k of [2, 3]) for (const [lines, of] of [[rows, rowOf], [cols, colOf]]) {
    const pack = HT.some(tubs, k, (list, set) => new Set(set.flatMap(t => t.left.map(of))).size <= k);
    for (const set of pack) {
      const inLines = new Set(set.flatMap(t => t.left.map(of))), ids = set.map(t => t.i);
      const out = open.map((_, c) => c).filter(c => open[c] && inLines.has(of(c)) && !ids.includes(map[c]));
      if (out.length) return { how: 'pack', units: [...set, ...lines.filter(l => inLines.has(l.i))], inside: set.flatMap(t => t.left), out };
    }
    const fence = HT.some(lines, k, (list, set) => new Set(set.flatMap(l => l.left.map(c => map[c]))).size <= k);
    for (const set of fence) {
      const ids = new Set(set.flatMap(l => l.left.map(c => map[c]))), at = set.map(l => l.i);
      const out = open.map((_, c) => c).filter(c => open[c] && ids.has(map[c]) && !at.includes(of(c)));
      if (out.length) return { how: 'fence', units: [...set, ...tubs.filter(t => ids.has(t.i))], inside: set.flatMap(l => l.left), out };
    }
  }
  return null;
};
// list에서 k개를 고르는 방법 가운데 ok인 것만
HT.some = (list, k, ok) => {
  const found = [], pick = (from, set) => {
    if (set.length === k) { if (ok(list, set)) found.push(set); return; }
    for (let i = from; i < list.length; i++) pick(i + 1, [...set, list[i]]);
  };
  pick(0, []);
  return found;
};

// 판을 처음부터 끝까지 추론만으로 풀어 본다. 다 풀리면 걸음 목록, 막히면 null
HT.walk = board => {
  const seats = [], stones = [], steps = [];
  while (seats.length < board.n) {
    const step = HT.next(board, seats, HT.open(board, seats, stones));
    if (!step || step.how === 'dead') return null;
    steps.push(step);
    if (step.how === 'one') seats.push(step.seat); else stones.push(...step.out);
  }
  return steps;
};
// 물 온도(난이도). 어려운 추론이 많을수록 뜨겁다. 36도에서 45도까지
HT.COST = { one: 1, line: 3, home: 4, press: 5, pack: 9, fence: 10 };
HT.heat = steps => steps.reduce((sum, s) => sum + (s.how === 'press' && s.units[0].kind !== 'tub' ? 7 : HT.COST[s.how]), 0);
