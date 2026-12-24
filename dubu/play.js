// 한 판의 흐름. 입력을 받아 1/120초씩 굴리고, 눌리면 다시 시작하고, 깨면 두부 떼를 다시 보여 준다.
'use strict';
const BACK_MS = 440, SHOW = 40;                     // 눌린 뒤 다시 서기까지, 다시보기와 자국에 남기는 판 수
const Play = {
  kind: 'room', no: 1, trap: null, day: '', food: '', w: null, phase: 'play', paused: false, speed: 1, skin: 'plain', lefty: false,
  tries: [], marks: [], pops: [], squish: 0, sv: 0, shake: 0, visit: 0, spent: 0, enteredAt: 0,
  bits: 0, queue: [], k: 0, origin: 0, prev: 0, rec: null, lostAt: 0, wonAt: 0, party: false, show: null, result: null,
};
const LEFT = 1, RIGHT = 2, JUMP = 4;
const dirOf = b => b & LEFT ? -1 : b & RIGHT ? 1 : 0;

function enter(kind, more = {}) {                   // 방에 들어간다. kind는 room, day, gift, test
  Object.assign(Play, { trap: null, day: '', food: '', ...more, kind, tries: [], marks: [], pops: [], visit: 0, spent: 0, fooled: 0, show: null, result: null, party: false, paused: false });
  Play.enteredAt = performance.now(); Play.party = kind === 'room' && Play.no === 12 && !roomRec(12).깸;
  Play.cold = true; begin(!!(Play.bits & JUMP)); Screen.enter();
}
function begin(held) {
  const p = Play; p.w = newWorld(ROOMS[p.no - 1], p.trap, held); p.rec = { held, marks: [], n: 0 }; p.phase = 'play'; p.squish = 0; p.sv = 0; p.pin = 0; p.passed = false;
  p.w.say = (kind, x, y) => { const signs = p.w.room.t.signs, a = signs && kind === 'crack' ? null : kind === 'gift' ? GIFT_POP[p.trap.k] : POP[kind]; if (signs && kind === 'crumble') { x = 146; y = 216; } if (kind === 'shut') p.pops = p.pops.filter(q => q.text !== POP.press[0] || p.now - q.at > 120); if (a) pop(a[0], x + a[1], y + a[2], a[3], { burst: kind === 'swing' || kind === 'plate' }); if (kind === 'swing' || kind === 'land' || kind === 'crumble') p.shake = Math.max(p.shake, kind === 'swing' ? 1 : .5); };
}
const pop = (text, x, y, size, more = {}) => { const half = letterWidth(text, size) / 2 + 5; Play.pops.push({ text, x: clamp(x, half, W - half), y: clamp(y, size / 2 + 6, H - 16), size, at: Play.now, tilt: ((Play.pops.length * 7 + text.length) % 5 - 2) * .05, ...more }); if (Play.pops.length > 12) Play.pops.shift(); };

function advance(now) {                             // 화면이 몇 Hz든 1/120초 칸은 시계에서 정해진 때에 온다
  const p = Play, rate = 120 * p.speed / 1000;
  if (now - p.prev > 100) p.origin += now - p.prev - 100;        // 밀린 시간은 0.1초까지만 따라잡는다
  p.prev = now; const goal = Math.floor((now - p.origin) * rate + 1e-6);
  while (p.k < goal) { p.k++; p.now = p.origin + p.k / rate; while (p.queue.length && p.queue[0][0] <= p.now) p.bits = p.queue.shift()[1]; beat(); }
  p.now = now;
}
function retime(now) { const p = Play; p.prev = now; p.origin = now - p.k / (120 * p.speed / 1000); p.now = now; } // 멈췄다가 이어 갈 때, 빠르기를 바꿀 때
function beat() {
  const p = Play, w = p.w;
  if (p.phase === 'lost') { if (p.now - p.lostAt >= BACK_MS) begin(!!(p.bits & JUMP)); return; }
  if (p.phase !== 'play' || p.kind === 'plant') return;
  const m = p.rec.marks; if (!m.length ? p.bits : m[m.length - 1] !== p.bits) m.push(w.n, p.bits);
  const was = w.s.ground || w.s.wet, vy = Math.abs(w.s.vy); tick(w, dirOf(p.bits), !!(p.bits & JUMP)); p.spent += DT / p.speed;
  if (!was && w.s.ground) { p.squish = Math.min(.38, vy / 950); p.sv = 0; } if (w.s.jumped) { p.squish = -.24; p.sv = 0; }
  const t = w.room.t.key; if (t && w.z.key[0] < 0 && !p.passed && w.s.x > t.at * T + 38) { p.passed = true; pop('저기요!', t.at * T + 8, 162, 14, { life: 900 }); } // 안 주워 간 열쇠가 부른다
  if (w.room.why.pin) { p.pin = pinned(w) ? p.pin + 1 : 0; if (p.pin % 240 === 80) { Screen.say(w.room.why.pin, 3000); pop('꼬르륵', w.s.x - 18, w.s.y + 28, 15, { life: 900 }); } }
  if (w.end) { p.rec.n = w.n; p.rec.end = w.end; w.say = null; w.end === 'win' ? won() : lost(); }
}
function lost() {
  const p = Play, w = p.w, h = HIT[w.why] || HIT.gift; p.phase = 'lost'; p.lostAt = p.now; p.visit++; p.shake = 1.2;
  if (w.why === 'slap' || w.why === 'ladle') p.pops = []; p.tries.push(p.rec); if (p.tries.length > SHOW) p.tries.shift(); addMark(w); hitPop(w, h, 1); Screen.lost(cause(w));
}
function hitPop(w, h, big) {
  const s = w.s, up = { ladle: [-62, 26], slap: [-8, -44], swing: [-44, -10], fire: [20, -26], fake: [-34, -20], letter: [56, -34], pit: [0, 0], lamp: [-34, 46], ceiling: [0, 48] }[w.why] || [0, -26], x = s.x + 8 + up[0] * (big ? 1 : .4), y = Math.min(s.y, 214) + up[1];
  if (!big && Play.pops.some(q => q.text === h[0] && Play.now - q.at < 220 && Math.abs(q.x - x) < 36 && Math.abs(q.y - y) < 24)) return; // 다시보기에서 같은 글자가 겹쳐 뭉개지지 않게
  pop(h[0], x, y, h[1] * (big ? 1 : .62), { burst: big, color: K.tofu, life: big ? 640 : 420 });
}
function addMark(w, skin = Play.skin) {             // 납작한 자국. 구멍에 빠진 것은 바닥에 차곡차곡 쌓인다
  const s = w.s, list = Play.marks, pit = w.why === 'pit', up = w.why === 'ceiling' || w.why === 'lamp'; let y = up ? s.y + 8 : pit ? 238 : restY(gridOf(w.room), s.x, s.y); const x = clamp(s.x - (w.why === 'fake' ? 15 : w.why === 'swing' ? 3 : 0), -2, 306);
  if (pit) y -= list.filter(m => m.pit && Math.abs(m.x - x) < 20).length % 9 * 4; list.push({ x, y, pit, skin: HOT(w) ? 'fried' : skin }); if (list.length > SHOW) list.shift();
}
function cause(w) {                                 // 왜 눌렸는지 한 줄
  const y = w.room.why, t = w.room.t, z = w.z, x = w.s.x + 8;
  if (w.trap && w.sprung && (w.why === 'gift' || w.trip === 'gift' || w.trap.k === 6)) return GIFT[w.trap.k].why;
  if (w.why === 'fake' && y.both) { Play.fooled |= 1 << w.hit; return Play.fooled === 3 ? y.both : y.fake; }
  if (w.why !== 'pit') return y[w.why] || '';
  if (y[w.trip]) return y[w.trip];
  if (t.crumble && w.gone.length && x > t.crumble.cells[0] * T - 6 && x < (t.crumble.cells[1] + 1) * T + 6) return y.floor;
  if (t.wasabi) return z.wasabi[1] >= 0 ? y.done : x < 80 ? y.back : y.pit;
  return y.pit || '구멍은 뛰어넘어야 해요.';
}

// 두부 떼 다시보기. 적어 둔 입력을 같은 code로 다시 굴린다. 깨고 나서 출발하기까지 0.34초 동안 미리 굴려 두어 느린 휴대폰에서도 버벅이지 않는다
function won() {
  const p = Play; p.phase = 'won'; p.wonAt = p.now; p.tries.push(p.rec); if (p.tries.length > SHOW) p.tries.shift(); p.result = Screen.won(p.w); Screen.hush(); gather();
}
function gather() {
  const p = Play, last = p.tries[p.tries.length - 1], M = last.n / 120, len = clamp(M, 1.5, 3.05), wait = Math.max(0, len - M), rest = Math.max(1, len - .25), long = p.tries.filter(r => r !== last && r.n / 120 > rest * .62).sort((a, b) => a.n - b.n);
  const pace = r => { const i = long.indexOf(r); return r === last ? 120 * Math.max(1, M / len) : i < 0 ? 120 : Math.max(120, r.n / (rest * (.62 + .38 * (i + 1) / long.length))); }; // 긴 판은 빨리 감되, 한꺼번에 말고 하나씩 눌리게 한다
  p.cast = { len, list: p.tries.map((r, i) => ({ r, w: newWorld(ROOMS[p.no - 1], p.trap, r.held), i: 0, bits: 0, seen: [], main: r === last, wait: r === last ? wait : 0, rate: pace(r), dx: r === last ? 0 : (i * 37 % 13 - 6) * .95, dy: r === last ? 0 : i * 5 % 3 })) };
}
function roll(a, goal) { const m = a.r.marks, w = a.w; while (w.n < goal && !w.end) { while (a.i < m.length && m[a.i] <= w.n) { a.bits = m[a.i + 1]; a.i += 2; } tick(w, dirOf(a.bits), !!(a.bits & JUMP)); } }
const over = a => a.w.end || a.w.n >= a.r.n;
function upto(a, k) {                               // 1/60초마다 어디에 있었는지 적어 둔다
  while (a.seen.length <= k && !over(a)) { roll(a, Math.min(a.r.n, Math.floor(a.seen.length / 60 * a.rate))); const w = a.w, s = w.s; a.seen.push([s.x, s.y, s.vx, s.vy, s.ground || s.wet, w.flip, w.swap !== w.turn, w.face]); }
}
function rehearse() { const t = performance.now(); for (const a of Play.cast.list) if (!a.main) while (!over(a)) { upto(a, a.seen.length + 12); if (performance.now() - t > 4) return; } }
function parade() {
  const p = Play; p.phase = 'show'; p.marks = []; p.pops = []; p.show = { ...p.cast, at: p.now, left: p.tries.length };
  pop(`${p.tries.length}모 출발!`, 194, 66, 24, { burst: 1, life: 900 });
}
function march() {
  const p = Play, q = p.show, sec = (p.now - q.at) / 1000;
  for (const a of q.list) {
    if (a.main) { roll(a, Math.min(a.r.n, Math.floor((sec - a.wait) * a.rate))); if (a.w.end === 'win' && !q.won) q.won = p.now; continue; }
    if (a.done) continue; const k = sec * 60; upto(a, Math.ceil(k)); a.k = Math.min(k, a.seen.length - 1); if (!over(a) || k < a.seen.length - 1) continue;
    a.done = p.now; q.left--; addMark(a.w); if (q.list.length < 14 || a.i % 3 === 0) hitPop(a.w, HIT[a.w.why] || HIT.gift, 0); if (!calm) p.shake = Math.max(p.shake, .35);
  }
  if (q.won && p.now - q.won > 800) endShow();
}
function endShow() {                                // 끝났거나 건너뛰었을 때. 남은 자국을 마저 남긴다
  const p = Play, q = p.show; if (!q) return; for (const a of q.list) { roll(a, a.r.n); if (!a.main && !a.done) addMark(a.w); }
  p.w = q.list[q.list.length - 1].w; p.show = null; p.phase = 'done'; p.doneAt = p.now; p.pops = []; Screen.done(p.result);
}
function skipShow() { if (Play.phase === 'show' && Play.now - Play.show.at > 350) { endShow(); return true; } return false; }

// 그리기
function render(cv, now) {
  const p = Play, s = cv.width / W; g = cv.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); zoom = cv.clientWidth / W || 1.2;
  if (p.shake > .02 && !calm) { g.translate(Math.sin(now * .9) * 2.6 * p.shake, Math.cos(now * 1.1) * 2 * p.shake); } p.shake *= .86;
  p.sv += (-p.squish * 360 - p.sv * 15) / 60; p.squish += p.sv / 60; p.pops = p.pops.filter(q => now - q.at < (q.life || 620));
  const show = p.show, w = show ? show.list[show.list.length - 1].w : p.w, first = now - p.enteredAt;
  const v = { now, marks: p.marks, pops: p.pops, skin: p.skin, pose: p, dead: p.phase === 'lost' ? (now - p.lostAt) / 1000 : undefined, won: w.end === 'win' ? (now - (show ? show.won || now : p.wonAt)) / 1000 : 0, gift: p.kind !== 'plant', wall: () => Screen.wall(now) };
  if (show) { v.ghosts = () => { for (const a of show.list) if (!a.main && !a.done && a.seen.length) ghost(a); }; v.waiting = show.list[show.list.length - 1].wait; }
  if (p.party && first < 1000 && p.visit === 0) { v.over = () => confetti(first / 1000); if (!p.bits && !calm) v.hop = Math.abs(Math.sin(first * .012)) * 9; }
  if (p.kind === 'plant') { v.hide = true; v.over = () => Screen.plots(now); }
  if (p.cold) { p.cold = false; warm(p.w); }
  paint(w, v);
  if (show) { print(() => rr(12, 12, 66, 56, 2), K.tofu, 1.8, K.edge); words('남은 두부', 45, 28, { size: 12, color: K.edge }); letters(String(Math.max(1, show.left)), 45, 50, 21, { color: '#2B6E4F', rim: null, off: 0 }); }
  if (p.paused) { g.globalAlpha = .82; g.fillStyle = K.paper; g.fillRect(-9, -9, 340, 260); g.globalAlpha = 1; letters('멈춤', 160, 92, 34); words('아무 단추나 누르면 이어져요.', 160, 140, { size: 14 }); }
}
function ghost(a) {
  const i = Math.min(a.seen.length - 1, Math.floor(a.k || 0)), u = a.seen[i], v = a.seen[Math.min(a.seen.length - 1, i + 1)], f = Math.abs(v[0] - u[0]) + Math.abs(v[1] - u[1]) < 60 ? (a.k || 0) - i : 0, [, , vx, vy, down, flip, swap, face] = u, st = down ? 0 : Math.min(.18, Math.abs(vy) / 1600);
  at(a.dx, -a.dy, () => tofu(u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f, { dir: Math.abs(vx) > 8 ? Math.sign(vx) : face * .6, sx: 1 - st * .7, sy: 1 + st, lean: -vx / 100 * .13, skin: Play.skin, flip, upset: swap, mood: vy > 330 ? 'wow' : '' }));
}
function confetti(k) { if (calm) return; for (let i = 0; i < 46; i++) { const x = (i * 73 + 11) % 320, y = -12 + (k * 1.15 - (i % 9) * .035) * 190 + (i * 31) % 60, q = k * 9 + i; if (y < -8 || y > 200) continue; at(x + Math.sin(q) * 5, y, () => { g.rotate(q); g.globalAlpha = k > .8 ? (1 - k) * 5 : 1; rr(-3, -1.8, 6, 3.6 * Math.abs(Math.cos(q)) + .8, .6); fill([K.green, K.t4, K.tofu][i % 3]); line(1, K.edge); }); } }

// 조작. 손가락마다 따로 세고, 때를 함께 적어 화면 빠르기와 상관없이 같은 칸에 넣는다
const Pad = { fingers: new Map(), keys: new Set(), order: 0, side: 0 };
function send(t) {
  const now = performance.now(); let b = 0, best = -1;
  for (const f of Pad.fingers.values()) { if (f.jump) b |= JUMP; else if (f.order > best) { best = f.order; b = b & JUMP | (f.dir < 0 ? LEFT : RIGHT); } }
  if (Pad.keys.has('jump')) b |= JUMP; const l = Pad.keys.has('left'), r = Pad.keys.has('right'); if (l || r) b = b & JUMP | (l && r ? Pad.side : l ? LEFT : RIGHT);
  Pad.bits = b; Play.queue.push([Math.abs(now - t) < 400 ? t : now, b]); Screen.pressed(b);
}
function letGo() { Pad.fingers.clear(); Pad.keys.clear(); send(performance.now()); }
function pause() { if (Play.paused || !Play.w || Play.phase === 'done' || Play.kind === 'plant') { letGo(); return; } letGo(); Play.paused = true; }
function resume() { if (!Play.paused) return false; Play.paused = false; retime(performance.now()); return true; }
