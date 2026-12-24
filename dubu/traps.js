// 함정 장치. TRAPS는 방에 붙박이로 있는 것, GIFTS는 친구가 심는 것.
// init은 처음 상태(숫자 배열), run은 두부가 움직인 바로 뒤에 한 번 부른다. 상태의 때는 w.n(1/120초 칸)으로 적는다.
'use strict';
const since = (w, t0) => t0 < 0 ? -1 : w.n - t0;
const during = (e, a, b) => e >= ticks(a) && e < ticks(b);

const TRAPS = {
  swing: {                                          // 1번: 바깥으로 벌컥 열리는 문
    run(w, t) {
      const e = since(w, w.touch);
      if (e === ticks(t.wait)) { doorBits(w, false); call(w, 'swing', w.dx, w.dr * T); }
      if (during(e, t.wait, t.wait + t.sweep) && box(w, t.zone[0] * T, (w.dr + 1 - t.tall) * T, (t.zone[1] + 1) * T, (w.dr + 1) * T)) lose(w, 'swing');
    } },
  inward: {                                         // 2번: 안쪽으로 열리는 문
    run(w, t) { if (since(w, w.touch) === ticks(t.wait)) { doorBits(w, false); call(w, 'inward', w.dx, w.dr * T); } } },
  ladle: {                                          // 2번: 물러서면 떨어지는 국자
    init: () => [-1],
    run(w, t, z) {
      if (z[0] < 0 && w.touch >= 0 && w.s.x + S < t.back * T) { z[0] = w.n; call(w, 'ladle', (t.zone[0] + t.zone[1] + 1) * T / 2, 0); }
      if (during(since(w, z[0]), t.delay, t.delay + t.stay) && box(w, t.zone[0] * T, 0, (t.zone[1] + 1) * T, 10 * T)) lose(w, 'ladle');
    } },
  shy: {                                            // 3번: 다가가면 달아나는 냉장고. z는 [달아나기 시작했는지, 서 있은 칸 수]
    init: () => [0, 0],
    run(w, t, z) {
      const s = w.s, moving = Math.abs(s.vx) > 1 || !s.ground;
      if (!z[0] && moving && w.dx - (s.x + S) < t.near * T) { z[0] = 1; call(w, 'shy', w.dx, w.dr * T); }
      if (!z[0]) return;
      if (moving) { z[1] = 0; w.dx = Math.min(t.far * T, w.dx + t.flee * DT); }
      else if (++z[1] > ticks(t.still)) { if (z[1] === ticks(t.still) + 1) call(w, 'come', w.dx, w.dr * T); w.dx -= t.come * DT; }
    } },
  signs: {},
  slap: {                                           // 4번: 뛰면 공중을 치는 국자
    init: () => [-1],
    run(w, t, z) {
      const c = (w.s.x + S / 2) / T;
      if (since(w, z[0]) >= ticks(t.delay + t.stay)) z[0] = -1;
      if (z[0] < 0 && w.s.jumped && c >= t.jump[0] && c < t.jump[1] + 1) { z[0] = w.n; call(w, 'slap', w.s.x + 8, w.s.y); }
      if (during(since(w, z[0]), t.delay, t.delay + t.stay) && box(w, t.hit[0] * T, 0, (t.hit[1] + 1) * T, 9 * T)) lose(w, 'slap');
    } },
  crumble: {                                        // 4번, 10번: 밟으면 꺼지는 바닥
    init: () => [-1],
    run(w, t, z) {
      if (z[0] < 0 && onto(w, t.cells[0], t.cells[1], 10)) { z[0] = w.n; if (!t.paper) call(w, 'crack', (t.cells[0] + t.cells[1] + 1) * T / 2, 200); }
      if (since(w, z[0]) === ticks(t.crack)) { dropCols(w, t.cells[0], t.cells[1], 10, 11, 'floor'); call(w, t.paper ? 'tear' : 'crumble', (t.cells[0] + t.cells[1] + 1) * T / 2, 200); }
    } },
  drawers: {                                        // 5번: 밟으면 들어가는 서랍
    init(t, w) { for (const [a, b, r] of t.list) for (let c = a; c <= b; c++) w.grid[r] |= 1 << c; return t.list.map(() => -1); },
    run(w, t, z) {
      t.list.forEach(([a, b, r, hold], i) => {
        if (z[i] < 0 && onto(w, a, b, r)) { z[i] = w.n; call(w, 'press', (a + b + 1) * T / 2, r * T); }
        if (since(w, z[i]) === ticks(hold)) { dropCols(w, a, b, r, r, i === t.fake ? 'fake' : 'drawer'); call(w, 'shut', (a + b + 1) * T / 2, r * T); }
      });
    } },
  key: {                                            // 6번: 주우면 문이 잠기는 열쇠
    init: () => [-1],
    run(w, t, z) {
      const x = t.at * T;
      if (z[0] < 0 && w.s.x + S > x + 4 && w.s.x < x + 16 && w.s.y + S > 186) { z[0] = w.n; doorBits(w, true); call(w, 'key', x + 10, 190); }
      const e = since(w, z[0]) - ticks(t.delay);
      if (z[0] >= 0 && e === 0) call(w, 'fire', 0, 190);
      if (z[0] >= 0 && e >= 0 && e * DT * t.fire > w.s.x - PAD) lose(w, 'fire');
    } },
  water: {                                          // 7번: 차오르는 물
    init: () => [0],
    run(w, t) {
      const e = w.n * DT - t.from;
      if (e < 0) return;
      if (w.water === undefined) call(w, 'water', 160, 200);
      w.water = Math.max(t.top, t.y - t.speed * e);
    } },
  plate: {                                          // 7번: 튕겨 올리는 접시와 천장 포크
    init(t, w) { for (let c = t.at[0]; c <= t.at[1]; c++) w.grid[t.at[2]] |= 1 << c; return []; },
    run(w, t) {
      if (onto(w, t.at[0], t.at[1], t.at[2])) { w.s.vy = -t.toss; w.s.ground = false; w.s.rise = false; w.s.coy = 0; call(w, 'plate', w.s.x + 8, t.at[2] * T); }
      if (w.s.y < t.forks + PAD) lose(w, 'ceiling');
    } },
  wasabi: {                                         // 8번: 좌우를 바꾸는 와사비. z는 [첫 번째, 두 번째]를 밟은 때
    init: () => [-1, -1],
    run(w, t, z) {
      t.at.forEach((c, i) => {
        if (z[i] < 0 && w.s.x + S > c * T + 4 && w.s.x < c * T + 16 && w.s.y + S > 190) { z[i] = w.n; w.swap = !w.swap; call(w, i ? 'wasabi2' : 'wasabi', c * T + 10, 196); }
      });
      if (since(w, z[0]) === ticks(t.crack)) { dropCols(w, t.fall[0], t.fall[1], 10, 11, 'back'); call(w, 'crumble', (t.fall[0] + t.fall[1] + 1) * T / 2, 200); }
    } },
  fakes: {                                          // 9번, 12번: 가짜 냉장고
    run(w, t) { t.doors.forEach(([c, r], i) => { if (box(w, c * T + 2, (r - 1) * T, c * T + T - 2, (r + 1) * T)) { w.hit = i; lose(w, 'fake'); } }); } },
  picture: {},
  fork: { run(w, t) { if (box(w, t.at * T + 4, 188, t.at * T + 16, 200)) lose(w, 'fork'); } },
  flip: {},
  lamp: { run(w, t) { if (box(w, t.cells[0] * T, 60, (t.cells[1] + 1) * T, 60 + t.tall)) lose(w, 'lamp'); } },
  letters: {                                        // 12번: 떨어져 쌓이는 글자. z는 줄마다 떨어지기 시작한 때
    init: t => t.stacks.map(() => -1),
    run(w, t, z) {
      t.stacks.forEach(([c, many, from], i) => {
        if (z[i] < 0) { if (w.s.x + S > from) { z[i] = w.n; call(w, 'snip', (c + 1) * T, 20); } return; }
        for (let j = 0; j < many; j++) {
          const e = w.n - z[i] - ticks(j * t.gap);
          if (e < 0) continue;
          const y = letterY(t, j, e), land = 200 - 40 * (j + 1);
          if (y >= land) {
            if (letterY(t, j, e - 1) < land) {
              if (box(w, c * T, land, (c + 2) * T, land + 40)) lose(w, 'letter');
              for (const r of [land / T, land / T + 1]) w.grid[r] |= 3 << c;
              call(w, 'land', (c + 1) * T, land + 40);
            }
          } else if (box(w, c * T, y, (c + 2) * T, y + 40)) lose(w, 'letter');
        }
      });
    } },
};
const letterY = (t, j, e) => e < 0 ? 20 : 20 + t.acc / 2 * (e * DT) ** 2;

const near = (w, t, px) => Math.abs(w.s.x + S / 2 - t.c * T - 10) < px;
const level = (w, t) => Math.floor((w.s.y + S / 2) / T) === t.y;
const spring = (w, t, z) => { z[0] = w.n; w.sprung++; call(w, 'gift', t.c * T + 10, t.y * T + 10); };

const GIFTS = [
  { run(w, t, z) {                                  // 0 꺼지는 바닥
      if (z[0] < 0 && onto(w, t.c, t.c, t.y + 1)) spring(w, t, z);
      if (since(w, z[0]) === ticks(.1)) { dropCols(w, t.c, t.c, t.y + 1, 11, 'gift'); call(w, 'crumble', t.c * T + 10, t.y * T + 20); }
    } },
  { run(w, t, z) {                                  // 1 떨어지는 국자
      if (z[0] < 0 && near(w, t, 24)) spring(w, t, z);
      if (during(since(w, z[0]), .25, .4) && box(w, t.c * T, 0, (t.c + 1) * T, (t.y + 1) * T)) lose(w, 'gift');
    } },
  { run(w, t, z) {                                  // 2 튀어나오는 서랍
      if (z[0] < 0 && near(w, t, 30) && level(w, t)) {
        spring(w, t, z); w.grid[t.y] |= 1 << t.c;
        const x0 = t.c * T, s = w.s;
        if (s.x + S > x0 && s.x < x0 + T && s.y + S > t.y * T && s.y < (t.y + 1) * T) {
          s.x = s.x + S / 2 < x0 + 10 ? x0 - S - 1e-4 : x0 + T + 1e-4; s.vx = 0;
        }
      }
      if (since(w, z[0]) === ticks(.5)) w.grid[t.y] &= ~(1 << t.c);
    } },
  { run(w, t, z) {                                  // 3 솟는 포크
      if (z[0] < 0 && near(w, t, 24) && level(w, t)) spring(w, t, z);
      if (during(since(w, z[0]), .2, .6) && box(w, t.c * T + 4, (t.y + 1) * T - 12, t.c * T + 16, (t.y + 1) * T)) lose(w, 'gift');
    } },
  { run(w, t, z) {                                  // 4 튕기는 뒤집개
      if (onto(w, t.c, t.c, t.y + 1)) {
        spring(w, t, z);
        const s = w.s, d = Math.abs(s.vx) > 1 ? Math.sign(s.vx) : w.face;
        s.vy = -380; s.vx = -d * 100; s.ground = false; s.rise = false; s.coy = 0; w.stun = ticks(.35); w.fling = -d; w.trip = 'gift';
      }
    } },
  { run(w, t, z) {                                  // 5 제자리 젓가락
      if (near(w, t, 6) && onto(w, t.c, t.c, t.y + 1)) {
        spring(w, t, z);
        const s = w.s, b = start(w.room.at[0], w.room.at[1], s.held);
        s.x = b.x; s.y = b.y; s.vx = s.vy = 0; w.flip = false;
      }
    } },
  { run(w, t, z) { if (z[0] < 0 && onto(w, t.c, t.c, t.y + 1)) { spring(w, t, z); w.turn = true; } } }, // 6 와사비
  { init: () => [-1, 270],                          // 7 굴러오는 밀대. z는 [구르기 시작한 때, 가운데 x]
    run(w, t, z) {
      if (z[0] < 0) { if (near(w, t, 8) && level(w, t)) spring(w, t, z); return; }
      if (z[1] < 0) return;
      z[1] -= 140 * DT;
      const c = Math.floor(z[1] / T), under = t.y + 1;
      if (z[1] < 7 || !w.solid(c, under) || w.solid(Math.floor((z[1] - 7) / T), t.y)) { z[1] = -1; call(w, 'poof', c * T + 10, t.y * T + 10); return; }
      if (box(w, z[1] - 7, under * T - 14, z[1] + 7, under * T)) lose(w, 'gift');
    } },
];
