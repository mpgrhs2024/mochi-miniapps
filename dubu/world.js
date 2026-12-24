// 방 하나를 굴린다. 같은 입력이면 언제나 같은 결과가 나온다. 우연과 시계는 쓰지 않는다.
'use strict';
const COLS = 16, LINES = 12, DEEP = 236;
let PAD = 0;                                        // 위험을 이만큼 크게 본다. 앱에서는 언제나 0
const ticks = sec => Math.round(sec / DT);          // 초를 1/120초 칸으로

const grids = new Map();
function gridOf(room) {                             // 막힌 칸을 줄마다 16bit 숫자 하나로. 돌려주는 것은 언제나 사본
  if (grids.has(room)) return grids.get(room).slice();
  const out = [];
  for (let r = 0; r < LINES; r++) {
    let row = r > 9 ? '################' : '................';
    for (const k in room.map || {}) {
      const [a, b = a] = k.split('-').map(Number);
      if (r >= a && r <= b) row = room.map[k];
    }
    let bits = 0;
    for (let c = 0; c < COLS; c++) if (row[c] === '#') bits |= 1 << c;
    out.push(bits);
  }
  grids.set(room, out); return out.slice();
}

function newWorld(room, trap, held) {               // trap은 친구가 심은 함정 { k, c, y } 또는 없음
  const w = { room, trap: trap || null, n: 0, s: start(room.at[0], room.at[1], held), grid: gridOf(room), z: {},
    dx: room.door[0] * T, dr: room.door[1], open: !room.shut, touch: -1, flip: false, swap: false, turn: false,
    water: undefined, stun: 0, fling: 0, face: room.face || 1, sprung: 0, end: null, why: '', trip: '', gone: [], lost: [], say: null };
  if (room.body) {
    const c = room.door[0], r = room.door[1];
    for (let i = r - 2; i <= r; i++) w.grid[i] |= 3 << c;
    if (w.open) doorBits(w, false);
  }
  for (const k in room.t) if (TRAPS[k].init) w.z[k] = TRAPS[k].init(room.t[k], w);
  if (trap) w.z.gift = GIFTS[trap.k].init ? GIFTS[trap.k].init(trap, w) : [-1];
  w.solid = (c, r) => r >= 0 && r < LINES && (w.grid[r] >> c & 1) === 1;
  return w;
}
function copyWorld(w) {
  const v = { ...w, s: { ...w.s }, grid: w.grid.slice(), z: {}, gone: w.gone.slice(), lost: w.lost.slice(), say: null };
  for (const k in w.z) v.z[k] = w.z[k].slice();
  v.solid = (c, r) => r >= 0 && r < LINES && (v.grid[r] >> c & 1) === 1;
  return v;
}

const doorBits = (w, shut) => {
  const c = w.room.door[0], r = w.room.door[1];
  for (const i of [r - 1, r]) w.grid[i] = shut ? w.grid[i] | 1 << c : w.grid[i] & ~(1 << c);
  w.open = !shut;
};
const dropCols = (w, a, b, r0, r1, why) => {        // a~b칸, r0~r1줄을 없앤다. why는 거기로 떨어졌을 때의 까닭
  for (let r = r0; r <= r1; r++) for (let c = a; c <= b; c++) w.grid[r] &= ~(1 << c);
  w.gone.push(a, b, r0, w.n); w.lost.push(why);
};
function lostUnder(w) {                             // 방금 발밑이 비었다면, 원래 있던 바닥이 사라진 자리인지
  const r = Math.round((w.s.y + S) / T), c0 = Math.floor(w.s.x / T), c1 = Math.floor((w.s.x + S - 1e-6) / T);
  return w.lost.find((why, i) => { const [a, b, r0] = w.gone.slice(i * 4, i * 4 + 3); return (r === r0 || (r0 >= 10 && r >= 10)) && c1 >= a && c0 <= b; }) || '';
}
const box = (w, x0, y0, x1, y1) => {                // 위험에 닿았는지
  const s = w.s;
  return s.x + S > x0 - PAD && s.x < x1 + PAD && s.y + S > y0 - PAD && s.y < y1 + PAD;
};
const onto = (w, a, b, r) => {                      // a~b칸, r줄 위를 밟고 있는지
  const s = w.s;
  return s.ground && !w.flip && Math.abs(s.y + S - r * T) < 1 && s.x + S - 1e-3 > a * T && s.x < (b + 1) * T;
};
const lose = (w, why) => { if (!w.end) { w.end = 'lose'; w.why = why; } };
const call = (w, kind, x, y) => { if (w.say) w.say(kind, x, y); };

function tick(w, dir, jump) {                       // 1/120초를 보낸다
  if (w.end) return;
  const s = w.s, t = w.room.t;
  let d = w.swap !== w.turn ? -dir : dir, j = jump;
  if (w.stun > 0) { w.stun--; d = w.fling; j = s.held && jump; }
  if (d) w.face = d;
  const was = s.ground; if (was) w.trip = '';       // 떨어지게 된 까닭. 다시 바닥을 밟으면 잊는다
  const o = { flip: w.flip, water: w.water };
  if (t.flip) o.onJump = () => { w.flip = !w.flip; o.flip = w.flip; s.vy = (w.flip ? -1 : 1) * t.flip.push; call(w, 'flip', s.x + 8, s.y + 8); };
  step(s, d, j, w.solid, o);
  w.n++;
  if (was && !s.ground && !s.jumped) w.trip = lostUnder(w);
  if (s.jumped) call(w, 'jump', s.x + 8, s.y + 16);
  if (!w.open && w.touch < 0 && w.room.shut && s.x + S >= w.dx - .5 && s.y + S > (w.dr - 1) * T) { w.touch = w.n; call(w, 'touch', w.dx, w.dr * T); }
  for (const k in t) if (TRAPS[k].run) TRAPS[k].run(w, t[k], w.z[k]);
  if (w.trap) GIFTS[w.trap.k].run(w, w.trap, w.z.gift);
  if (s.y > DEEP) lose(w, 'pit');
  const cx = s.x + S / 2, cy = s.y + S / 2;
  if (!w.end && w.open && cx >= w.dx && cx < w.dx + T && cy >= (w.dr - 1) * T && cy < (w.dr + 1) * T) w.end = 'win';
}
