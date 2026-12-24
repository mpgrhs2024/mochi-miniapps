'use strict';
// 열딱지 (1/7) 판과 규칙. 화면을 모르는 계산만 둔다.
const TP = window.TP = { W: 9, H: 12, N: 108, GROUPS: 43 };

// 글자를 32비트 씨앗으로 바꾼다 (FNV-1a)
TP.hash = text => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
};

// 같은 씨앗이면 어느 기기에서나 같은 순서로 수를 낸다 (mulberry32, 정수 계산만 쓴다)
TP.dice = seed => {
  let a = seed >>> 0;
  return n => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) % n;
  };
};

// 판 하나를 만든다. 지우는 순서(plan)를 먼저 정하고 숫자를 채우므로 언제나 끝까지 지울 수 있다.
// 돌려주는 값: { seed, cells: 숫자 108개, plan: 지우는 순서대로 적은 네모 43개 }
TP.make = seed => {
  for (let turn = 0; ; turn++) {
    const made = attempt(TP.dice(seed + Math.imul(turn, 7919)));
    if (made) return { seed, ...made };
  }
};

function attempt(roll) {
  const { W, H, N, GROUPS } = TP, groups = [];

  // 구역을 네모로 쪼갠다. 한 칸짜리 구역은 만들지 않는다.
  const region = (x, y, w, h) => {
    const at = (i, j) => (y + j) * W + x + i;
    if (w === 1 || h === 1) return line(Array.from({ length: w * h }, (_, i) => w === 1 ? at(0, i) : at(i, 0)));
    if (w * h === 4 && roll(10) < 4) return void groups.push([at(0, 0), at(1, 0), at(0, 1), at(1, 1)]);
    const upright = w === h ? roll(2) : w > h ? roll(10) < 7 : roll(10) < 3;
    if (upright) { const cut = 1 + roll(w - 1); region(x, y, cut, h); region(x + cut, y, w - cut, h); }
    else { const cut = 1 + roll(h - 1); region(x, y, w, cut); region(x, y + cut, w, h - cut); }
  };

  // 한 줄을 묶음으로 나눈다. 묶음 사이의 틈은 0칸이거나 2칸 이상이고, 틈은 먼저 지울 줄이 된다.
  const line = cells => {
    const n = cells.length;
    if (n <= 3) return void groups.push(cells);
    const size = n > 4 && roll(10) < 3 ? 3 : 2, spots = [];
    const pick = (chosen, last) => {
      if (chosen.length === size) { if (n - 1 - last !== 1) spots.push(chosen); return; }
      for (let i = last + 1; i < n; i++) if (i - last !== 2) pick([...chosen, i], i);
    };
    pick([0], 0);
    const tight = spots.filter(s => s[size - 1] === size - 1), wide = spots.filter(s => s[size - 1] !== size - 1);
    const from = wide.length && (roll(10) < 4 || !tight.length) ? wide : tight, chosen = from[roll(from.length)];
    chosen.forEach((p, i) => { const next = chosen[i + 1]; if (next - p > 1) line(cells.slice(p + 1, next)); });
    groups.push(chosen.map(p => cells[p]));
    const rest = cells.slice(chosen[size - 1] + 1);
    if (rest.length) line(rest);
  };

  region(0, 0, W, H);
  if (groups.length !== GROUPS) return null;

  // 묶음마다 합이 10이 되게 1~9를 나눠 준다
  const cells = Array(N).fill(0);
  for (const g of groups) {
    const cuts = [0, 10];
    while (cuts.length < g.length + 1) { const c = 1 + roll(9); if (!cuts.includes(c)) cuts.push(c); }
    cuts.sort((a, b) => a - b);
    g.forEach((c, i) => { cells[c] = cuts[i + 1] - cuts[i]; });
  }
  const plan = groups.map(TP.box);
  return { cells, plan };
}

// 칸 번호들을 모두 품는 가장 작은 네모 [왼쪽, 위, 오른쪽, 아래]
TP.box = list => {
  const xs = list.map(c => c % TP.W), ys = list.map(c => Math.floor(c / TP.W));
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
// 네모 안에 남은 칸들
TP.inside = (cells, [l, t, r, b]) => {
  const list = [];
  for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (cells[y * TP.W + x]) list.push(y * TP.W + x);
  return list;
};
TP.sum = (cells, box) => TP.inside(cells, box).reduce((s, c) => s + cells[c], 0);

// 지금 지울 수 있는 네모를 모두 찾는다. 남은 칸에 꼭 맞는 네모만 세어 같은 묶음을 두 번 세지 않는다.
TP.moves = cells => {
  const { W, H } = TP, found = [];
  for (let t = 0; t < H; t++) for (let l = 0; l < W; l++) {
    const column = Array(W).fill(0);
    for (let b = t; b < H; b++) {
      let sum = 0;
      for (let x = l; x < W; x++) column[x] += cells[b * W + x];
      for (let r = l; r < W && sum <= 10; r++) {
        sum += column[r];
        if (sum === 10 && column[l] && column[r]) {
          const box = [l, t, r, b], list = TP.inside(cells, box), tight = TP.box(list);
          if (tight.every((v, i) => v === box[i])) found.push(box);
        }
      }
    }
  }
  return found;
};

// 첫 판에서 점선으로 알려 줄 묶음: 가운데에 가장 가까운, 옆으로 붙은 두 칸
TP.guide = board => {
  const far = ([l, t]) => Math.abs(t - 5) * 2 + Math.abs(l - 3.5);
  const pairs = board.plan.filter(([l, t, r, b]) => t === b && r - l === 1 && TP.sum(board.cells, [l, t, r, b]) === 10);
  return pairs.sort((a, b) => far(a) - far(b))[0] || TP.moves(board.cells)[0];
};
