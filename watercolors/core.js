
/* ① 과일 11단계, 드롭 확률, 시드 난수 */

// 논리 좌표. 화면 크기와 상관없이 물리는 늘 이 좌표에서 계산한다. (단위 px)
const BOARD = { W: 360, H: 600, dangerY: 112, floorY: 592, spawnY: 56 };

// r 반지름, d 밀도, e 반발, mu 마찰, pts 이 과일 두 알이 합쳐질 때의 점수, season 제철 달(시작, 끝)
// color: hi 하이라이트, body 본체, low 그림자, mark 무늬, stem 꼭지, face 얼굴 선
const FRUITS = [
  { lv: 1,  id: 'mulberry',    name: '오디',   r: 14, d: 1.00, e: 0.18, mu: 0.42, pts: 1,  season: [5, 6],
    color: { hi: '#B48ABD', body: '#66346F', low: '#36183F', mark: '#8A5596', stem: '#7D9A4C', face: '#FFF3E0' } },
  { lv: 2,  id: 'cherry',      name: '앵두',   r: 18, d: 0.96, e: 0.20, mu: 0.30, pts: 3,  season: [6, 7],
    color: { hi: '#FBB3A6', body: '#DB3A34', low: '#8F1C24', mark: '#AF2830', stem: '#7A8F3A', face: '#FFF3E0' } },
  { lv: 3,  id: 'maesil',      name: '매실',   r: 23, d: 0.92, e: 0.18, mu: 0.34, pts: 6,  season: [5, 7],
    color: { hi: '#DDEAA6', body: '#93B548', low: '#557A2A', mark: '#6E9636', stem: '#7A6238', face: '#2A2D3A' } },
  { lv: 4,  id: 'apricot',     name: '살구',   r: 29, d: 0.88, e: 0.16, mu: 0.36, pts: 10, season: [6, 7],
    color: { hi: '#FDDDA6', body: '#F0A04B', low: '#C2662A', mark: '#E2683F', stem: '#7A5A34', face: '#2A2D3A' } },
  { lv: 5,  id: 'plum',        name: '자두',   r: 35, d: 0.84, e: 0.14, mu: 0.32, pts: 15, season: [7, 8],
    color: { hi: '#E193AF', body: '#A62F5B', low: '#5E1538', mark: '#D9AFC8', stem: '#5F7A35', face: '#FFF3E0' } },
  { lv: 6,  id: 'fig',         name: '무화과', r: 42, d: 0.80, e: 0.10, mu: 0.42, pts: 21, season: [9, 10],
    color: { hi: '#C4BEE0', body: '#6F5F9C', low: '#3E3465', mark: '#9A8DC2', stem: '#7C9A4A', face: '#FFF3E0' } },
  { lv: 7,  id: 'yuja',        name: '유자',   r: 50, d: 0.76, e: 0.10, mu: 0.44, pts: 28, season: [11, 12],
    color: { hi: '#FDF2A8', body: '#F0C62E', low: '#B7870F', mark: '#CF9C18', stem: '#4F7F3A', face: '#2A2D3A' } },
  { lv: 8,  id: 'pomegranate', name: '석류',   r: 58, d: 0.72, e: 0.08, mu: 0.40, pts: 36, season: [9, 12],
    color: { hi: '#F9AF9C', body: '#DC5548', low: '#8E2530', mark: '#B53C38', stem: '#6C8C3F', face: '#FFF3E0' } },
  { lv: 9,  id: 'pear',        name: '배',     r: 67, d: 0.68, e: 0.08, mu: 0.42, pts: 45, season: [8, 10],
    color: { hi: '#F6E2B0', body: '#D4A862', low: '#94682E', mark: '#A67A3B', stem: '#6A4B2A', face: '#2A2D3A' } },
  { lv: 10, id: 'melon',       name: '참외',   r: 75, d: 0.64, e: 0.06, mu: 0.38, pts: 55, season: [6, 8],
    color: { hi: '#FFF3B0', body: '#F6CB2F', low: '#BD8710', mark: '#FFFBEA', stem: '#7D9A45', face: '#2A2D3A' } },
  { lv: 11, id: 'watermelon',  name: '수박',   r: 85, d: 0.60, e: 0.05, mu: 0.40, pts: 66, season: [6, 8],
    color: { hi: '#B6D898', body: '#559F50', low: '#1F5A35', mark: '#1D4D33', stem: '#5D7A38', face: '#FFF3E0' } },
];
for (const f of FRUITS) f.mass = f.d * f.r * f.r / 196; // 오디 한 알 = 1
const MAX_LV = FRUITS.length;

// 드롭 확률. 주머니(bag)에 든 10알을 섞어 하나씩 꺼내므로 10수마다 비율이 정확히 맞는다.
const DROP_POOL = [
  { until: 25,       bag: [3, 3, 2, 1, 1] }, // 6~25수   1~5단계 30 30 20 10 10 %
  { until: Infinity, bag: [2, 2, 2, 2, 2] }, // 26수부터 모두 20 %
];
// 첫 5수는 세 묶음 가운데 하나. 어느 묶음이든 5수 안에 네 번 합칠 수 있다.
const OPENINGS = [[1, 1, 2, 3, 4], [1, 2, 1, 3, 4], [2, 1, 1, 3, 4]];

// 32비트 시드 난수. 같은 시드는 어느 기기에서나 같은 순서를 낸다.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 글자를 32비트 정수로 (FNV-1a)
function hash32(text) {
  let h = 0x811C9DC5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

// 오늘 날짜. 기기 시간대와 상관없이 한국 시각 자정에 바뀐다.
function todayKST(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
const dailySeed = (date) => hash32('wm-daily-v1:' + date);
const randomSeed = () => (Math.random() * 4294967296) >>> 0;

// n번째 수에 나올 과일은 시드와 순서로만 정해진다. 상자 상태를 보지 않으므로 모두에게 같다.
function createDropper(seed) {
  const rnd = mulberry32(seed);
  const queue = OPENINGS[Math.floor(rnd() * OPENINGS.length)].slice();
  let count = 0;
  function refill() {
    const phase = DROP_POOL.find((p) => count + 1 <= p.until);
    const bag = [];
    phase.bag.forEach((n, i) => { for (let k = 0; k < n; k++) bag.push(i + 1); });
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    queue.push(...bag);
  }
  return {
    next() { if (!queue.length) refill(); count++; return queue.shift(); },
    get count() { return count; },
  };
}
/* ② 물리와 규칙. 화면 코드는 world를 읽기만 하고, 바꿀 때는 이 함수들만 부른다. 단위는 px, 초. */

const PHYS = {
  dt: 1 / 120, substeps: 2, maxFrameDt: 0.05,  // 한 스텝 1/120초, 그 안에서 두 번 푼다
  velIters: 8, posIters: 3,                    // 속도와 위치를 나눠 반복 계산
  gravity: 2000, maxSpeed: 1500, maxRise: 240, // 위로 오르는 속도는 따로 막는다
  slop: 0.4, percent: 0.35, maxCorr: 2.5,      // 겹침 0.4px까지는 그대로 두어 떨림을 막는다
  bounceMin: 90,                               // 이보다 느리게 닿으면 튀지 않는다
  wallMu: 0.2, floorMu: 0.55,
  airLin: 0.1, airAng: 0.8, touchLin: 0.5, touchAng: 5, // 초당 감쇠
  mergeGap: 0.8, mergeLock: 0.1, growFrom: 0.6, growTime: 0.2,
  pushRange: 12, pushSpeed: 70,
  sleepSpeed: 6, sleepTime: 0.5,
};
const RULES = {
  cooldown: 0.5, comboGap: 1.2, comboMax: 5,
  settle: 1.0, grace: 3.0, recover: 4, mergeRelief: 1.0,
  swaps: 2, tilts: 1, tiltTime: 1.2, doubleBonus: 500,
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function createWorld({ mode = 'classic', seed = 1 } = {}) {
  const dropper = createDropper(seed);
  return {
    mode, seed, dropper, t: 0, acc: 0, bodies: [], cache: new Map(), nextId: 1,
    hold: dropper.next(), next: dropper.next(), readyAt: 0, drops: 0,
    score: 0, combo: 0, bestCombo: 0, merges: 0, topLv: 0, doubles: 0,
    made: Array(MAX_LV + 1).fill(0), closest: 9, // made[단계] 나온 수, closest 위기에서 빠져나온 순간 남은 초
    danger: 0, minLeft: RULES.grace, over: false, swaps: RULES.swaps, tilts: RULES.tilts, tiltUntil: 0,
    hitstop: 0, asleep: false, quiet: 0, events: [],
  };
}

function makeBody(world, lv, x, y) {
  const f = FRUITS[lv - 1];
  return {
    id: world.nextId++, lv, x, y, px: x, py: y, vx: 0, vy: 0, a: 0, pa: 0, w: 0,
    r: f.r, im: 1 / f.mass, ii: 2 / (f.mass * f.r * f.r), e: f.e, mu: f.mu,
    born: world.t, touchedAt: -1, lockUntil: 0, growFrom: 0, chain: 0, touching: false, removed: false,
  };
}

/* ---------- 매 프레임 ---------- */

// 화면 프레임 시간을 넣으면 고정 스텝으로 나눠 돌린다. 돌려주는 값은 그릴 때 쓰는 보간 비율(0~1).
function advance(world, frameDt) {
  let dt = Math.min(frameDt, PHYS.maxFrameDt);
  if (world.hitstop > 0) { const s = Math.min(world.hitstop, dt); world.hitstop -= s; dt -= s; }
  world.acc += dt;
  while (world.acc >= PHYS.dt && !world.over && world.hitstop <= 0) {
    stepPhysics(world);
    world.acc -= PHYS.dt;
  }
  return clamp(world.acc / PHYS.dt, 0, 1);
}

function stepPhysics(world) {
  world.t += PHYS.dt;
  for (const b of world.bodies) { b.px = b.x; b.py = b.y; b.pa = b.a; }
  if (!world.asleep) {
    const h = PHYS.dt / PHYS.substeps;
    for (let s = 0; s < PHYS.substeps; s++) solveSubstep(world, h);
    resolveMerge(world);
    updateSleep(world);
  }
  updateDanger(world);
}

/* ---------- 충돌 ---------- */

function solveSubstep(world, h) {
  const bodies = world.bodies, tilting = world.t < world.tiltUntil;
  const gx = tilting ? PHYS.gravity * 0.42 * Math.sin((world.tiltUntil - world.t) * Math.PI * 2 / 0.6) : 0;
  for (const b of bodies) {
    if (b.growFrom) { // 합쳐진 과일은 0.2초 동안 커진다. 한 번에 커지면 옆 과일이 튕겨 나간다
      const k = clamp((world.t - b.born) / PHYS.growTime, 0, 1), full = FRUITS[b.lv - 1].r;
      b.r = b.growFrom + (full - b.growFrom) * k * k * (3 - 2 * k);
      if (k === 1) b.growFrom = 0;
    }
    const lin = 1 - (b.touching ? PHYS.touchLin : PHYS.airLin) * h;
    const ang = 1 - (b.touching ? PHYS.touchAng : PHYS.airAng) * h;
    b.vx = (b.vx + gx * h) * lin;
    b.vy = (b.vy + PHYS.gravity * h) * lin;
    b.w *= ang;
    b.touching = false;
  }
  const contacts = findContacts(world);
  for (const c of contacts) warmStart(c);
  for (let i = 0; i < PHYS.velIters; i++) for (const c of contacts) resolveCircleCollision(c);
  world.cache.clear();
  for (const c of contacts) world.cache.set(c.key, c);
  for (const b of bodies) {
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > PHYS.maxSpeed) { b.vx *= PHYS.maxSpeed / sp; b.vy *= PHYS.maxSpeed / sp; }
    if (b.vy < -PHYS.maxRise) b.vy = -PHYS.maxRise;
    b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
  }
  for (let i = 0; i < PHYS.posIters; i++) correctPositions(contacts);
  for (const b of bodies) { // 마지막 안전망. 어떤 경우에도 상자 밖으로 나가지 않는다
    b.x = clamp(b.x, b.r, BOARD.W - b.r);
    if (b.y > BOARD.floorY - b.r) b.y = BOARD.floorY - b.r;
  }
}

function findContacts(world) {
  const list = [], bodies = world.bodies;
  const add = (a, b, nx, ny, mu, e, key) => {
    const old = world.cache.get(key), tx = -ny, ty = nx;
    const vn = ((b ? b.vx : 0) - a.vx) * nx + ((b ? b.vy : 0) - a.vy) * ny;
    const kn = a.im + (b ? b.im : 0);
    const kt = kn + a.r * a.r * a.ii + (b ? b.r * b.r * b.ii : 0);
    list.push({ a, b, nx, ny, tx, ty, mu, kn, kt, key, jn: old ? old.jn : 0, jt: old ? old.jt : 0,
      bounce: vn < -PHYS.bounceMin ? -e * vn : 0 });
    a.touching = true; if (b) b.touching = true;
    for (const o of b ? [a, b] : [a]) if (o.touchedAt < 0) o.touchedAt = world.t;
    if (!old && vn < -120) world.events.push({ type: 'land', id: a.id, other: b ? b.id : 0, speed: -vn, nx, ny });
  };
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2), nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1;
      add(a, b, nx, ny, Math.sqrt(a.mu * b.mu), Math.min(a.e, b.e), a.id * 1e6 + b.id);
    }
    if (a.x < a.r + 0.01) add(a, null, -1, 0, PHYS.wallMu, a.e, a.id * 1e6 + 1);
    if (a.x > BOARD.W - a.r - 0.01) add(a, null, 1, 0, PHYS.wallMu, a.e, a.id * 1e6 + 2);
    if (a.y > BOARD.floorY - a.r - 0.01) add(a, null, 0, 1, PHYS.floorMu, a.e, a.id * 1e6 + 3);
  }
  return list;
}

function applyImpulse(c, jn, jt) {
  const { a, b } = c, x = c.nx * jn + c.tx * jt, y = c.ny * jn + c.ty * jt;
  a.vx -= x * a.im; a.vy -= y * a.im; a.w -= a.r * jt * a.ii;
  if (b) { b.vx += x * b.im; b.vy += y * b.im; b.w -= b.r * jt * b.ii; }
}
// 직전 스텝의 힘에서 시작한다. 무거운 과일이 작은 과일 위에 있어도 떨지 않는다
function warmStart(c) { applyImpulse(c, c.jn, c.jt); }

// 접점 하나를 푼다: 법선 반발, 접선 마찰, 회전. b가 null이면 벽이나 바닥이다.
function resolveCircleCollision(c) {
  const { a, b } = c;
  let rvx = (b ? b.vx : 0) - a.vx, rvy = (b ? b.vy : 0) - a.vy;
  const vn = rvx * c.nx + rvy * c.ny;
  const jn0 = c.jn;
  c.jn = Math.max(0, jn0 - (vn - c.bounce) / c.kn); // 당기는 힘은 없다
  applyImpulse(c, c.jn - jn0, 0);
  rvx = (b ? b.vx : 0) - a.vx; rvy = (b ? b.vy : 0) - a.vy;
  const vt = rvx * c.tx + rvy * c.ty - a.w * a.r - (b ? b.w * b.r : 0);
  const jt0 = c.jt, cap = c.mu * c.jn;              // 마찰은 누르는 힘에 비례한 만큼만
  c.jt = clamp(jt0 - vt / c.kt, -cap, cap);
  applyImpulse(c, 0, c.jt - jt0);
}

// 겹침은 속도를 건드리지 않고 위치만 밀어 푼다. 밀린 과일이 튀어 오르지 않는다
function correctPositions(contacts) {
  for (const { a, b, nx, ny, kn } of contacts) {
    let pen, ux = nx, uy = ny;
    if (b) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 1e-6) { ux = dx / d; uy = dy / d; }
      pen = a.r + b.r - d;
    } else {
      pen = nx < 0 ? a.r - a.x : nx > 0 ? a.x + a.r - BOARD.W : a.y + a.r - BOARD.floorY;
    }
    const corr = Math.min(PHYS.maxCorr, PHYS.percent * (pen - PHYS.slop));
    if (corr <= 0) continue;
    a.x -= ux * corr * a.im / kn; a.y -= uy * corr * a.im / kn;
    if (b) { b.x += ux * corr * b.im / kn; b.y += uy * corr * b.im / kn; }
  }
}

/* ---------- 합체 ---------- */

function resolveMerge(world) {
  const pairs = [], bodies = world.bodies;
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j];
    if (a.lv !== b.lv || a.lockUntil > world.t || b.lockUntil > world.t) continue;
    const gap = Math.hypot(b.x - a.x, b.y - a.y) - a.r - b.r;
    if (gap <= PHYS.mergeGap) pairs.push({ a, b, gap });
  }
  if (!pairs.length) return 0;
  // 셋 이상이 한꺼번에 닿으면 가장 깊이 닿은 쌍부터. 한 번 쓴 과일은 removed라 다시 쓰이지 않는다
  pairs.sort((p, q) => p.gap - q.gap || p.a.id - q.a.id || p.b.id - q.b.id);
  let n = 0;
  for (const { a, b } of pairs) {
    if (a.removed || b.removed) continue;
    a.removed = b.removed = true;
    mergePair(world, a, b);
    n++;
  }
  world.bodies = world.bodies.filter((b) => !b.removed);
  return n;
}

function mergePair(world, a, b) {
  const lv = a.lv, last = lv === MAX_LV, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  // 연쇄: 합체로 태어난 과일이 1.2초 안에 다시 합쳐질 때만 이어진다. 빨리 떨어뜨린다고 늘지 않는다
  const live = (o) => (world.t - o.born <= RULES.comboGap ? o.chain : 0);
  world.combo = Math.max(live(a), live(b)) + 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const mult = Math.min(world.combo, RULES.comboMax);
  const pts = FRUITS[lv - 1].pts * mult + (last ? RULES.doubleBonus : 0);
  world.score += pts; world.merges++;
  world.danger = Math.max(0, world.danger - RULES.mergeRelief);
  let made = null;
  if (!last) {
    made = makeBody(world, lv + 1, x, y);
    made.chain = world.combo;
    made.growFrom = made.r = Math.min(a.r, b.r) * PHYS.growFrom; // 작게 시작해 자란다. 틈에 낀 과일이 천천히 밀려난다
    made.vx = (a.vx + b.vx) * 0.25; made.vy = (a.vy + b.vy) * 0.25;
    made.a = made.pa = Math.abs(a.a) < Math.abs(b.a) ? a.a : b.a;
    made.touchedAt = world.t; made.lockUntil = world.t + PHYS.mergeLock;
    made.x = made.px = clamp(x, made.r, BOARD.W - made.r);
    made.y = made.py = Math.min(y, BOARD.floorY - made.r);
    world.bodies.push(made);
    world.made[lv + 1]++;
    if (lv + 1 > world.topLv) { world.topLv = lv + 1; world.events.push({ type: 'top', lv: lv + 1 }); }
  } else world.doubles++;
  const reach = (made ? FRUITS[lv].r : a.r * 1.6) + PHYS.pushRange;
  for (const o of world.bodies) {                   // 옆 과일을 살짝 민다. 위로는 거의 밀지 않는다
    if (o === made || o.removed) continue;
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, gap = d - o.r - reach;
    if (gap >= 0) continue;
    const v = PHYS.pushSpeed * clamp(-gap / PHYS.pushRange, 0, 1);
    o.vx += dx / d * v; o.vy += dy / d * v * (dy < 0 ? 0.25 : 1);
  }
  const newLv = last ? MAX_LV + 1 : lv + 1;
  if (newLv >= 8) world.hitstop = [0.024, 0.032, 0.04, 0.05, 0.05][newLv - 8];
  world.asleep = false; world.quiet = 0;
  world.events.push({ type: last ? 'double' : 'merge', id: made ? made.id : 0, lv: newLv, x, y, pts, combo: world.combo, mult });
}

/* ---------- 멈춤과 게임오버 ---------- */

// 모두 느려진 채 0.5초가 지나면 물리를 쉰다. 떨림이 0이 되고 배터리도 아낀다
function updateSleep(world) {
  let moving = world.t < world.tiltUntil;
  for (const b of world.bodies) {
    if (b.growFrom || b.vx * b.vx + b.vy * b.vy > PHYS.sleepSpeed ** 2 || Math.abs(b.w) * b.r > PHYS.sleepSpeed) { moving = true; break; }
  }
  world.quiet = moving ? 0 : world.quiet + PHYS.dt;
  if (world.quiet < PHYS.sleepTime) return;
  world.asleep = true;
  for (const b of world.bodies) { b.vx = b.vy = b.w = 0; b.px = b.x; b.py = b.y; b.pa = b.a; }
}

// 무언가에 닿은 지 1초가 지난 과일이 위험선을 넘어 있을 때만 시간이 흐른다
function updateDanger(world) {
  const tilting = world.t < world.tiltUntil;
  const over = !tilting && world.bodies.some((b) => b.touchedAt >= 0 && world.t - b.touchedAt >= RULES.settle && b.y - b.r < BOARD.dangerY);
  const before = world.danger;
  world.danger = over ? before + PHYS.dt : Math.max(0, before - PHYS.dt * RULES.recover);
  if (over) world.minLeft = Math.min(world.minLeft, RULES.grace - world.danger);
  if (over && before === 0) world.events.push({ type: 'danger' });
  if (!over && before > 0 && world.danger === 0) {
    world.closest = Math.min(world.closest, world.minLeft);
    world.events.push({ type: 'escape', left: world.minLeft }); world.minLeft = RULES.grace;
  }
  if (world.danger >= RULES.grace) { world.over = true; world.events.push({ type: 'over' }); }
}

/* ---------- 조작 ---------- */

const holdX = (world, x) => { const r = FRUITS[world.hold - 1].r; return clamp(x, r + 1, BOARD.W - r - 1); };

function dropFruit(world, x) {
  if (world.over || world.t < world.readyAt) return null;
  const r = FRUITS[world.hold - 1].r, at = holdX(world, x);
  const body = makeBody(world, world.hold, at, Math.min(BOARD.spawnY, landingY(world, at, r) - 1));
  body.vy = 80;
  world.bodies.push(body); world.made[body.lv]++;
  world.topLv = Math.max(world.topLv, body.lv);
  world.hold = world.next; world.next = world.dropper.next(); world.drops++;
  world.readyAt = world.t + RULES.cooldown;
  world.asleep = false; world.quiet = 0;
  world.events.push({ type: 'drop', id: body.id, lv: body.lv });
  return body;
}

// 가이드선의 끝. 이 x에서 떨어뜨리면 처음 닿을 때의 중심 높이
function landingY(world, x, r) {
  let y = BOARD.floorY - r;
  for (const b of world.bodies) {
    const dx = Math.abs(b.x - x), rr = b.r + r;
    if (dx < rr) y = Math.min(y, b.y - Math.sqrt(rr * rr - dx * dx));
  }
  return y;
}

// 보조 1: 손에 든 과일과 다음 과일을 바꾼다
function swapNext(world) {
  if (world.over || world.swaps <= 0 || world.hold === world.next) return false;
  [world.hold, world.next] = [world.next, world.hold];
  world.swaps--; world.events.push({ type: 'swap' });
  return true;
}
// 보조 2: 종이를 좌우로 두 번 기울인다. 위로 미는 힘이 없어서 과일이 튀어 오르지 않는다
function tiltPaper(world) {
  if (world.over || world.tilts <= 0 || !world.bodies.length) return false;
  world.tilts--; world.tiltUntil = world.t + RULES.tiltTime;
  world.asleep = false; world.quiet = 0; world.events.push({ type: 'tilt' });
  return true;
}
/* ③ 저장. 키마다 따로 두고, 한 판이 끝났거나 설정을 바꿨을 때만 쓴다. 열기만 해서는 아무것도 쓰지 않는다. */
const KEY = { best: 'wm:best', set: 'wm:set', runs: 'wm:runs', dex: 'wm:dex', ach: 'wm:ach', daily: (date) => 'wm:daily:' + date };
const MAX_RUNS = 20, KEEP_DAYS = 40;
const DEFAULT_SET = { sound: false, haptic: true, guide: true, calm: false, theme: 'auto' };

/* ---------- 검사 ---------- */

// 저장하면 안 되는 모양: 13자리 이상 연속 숫자, 전화번호, 이메일, 주민등록번호
const BANNED = [/\d{13,}/, /(^|\D)0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}(\D|$)/, /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/, /(^|\D)\d{6}[- ]?[1-8]\d{6}(\D|$)/];
const isClean = (text) => !BANNED.some((re) => re.test(text));
const toInt = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
const isDate = (v) => typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// 읽은 값은 아래 틀에 맞는 칸만 남긴다. 깨진 기록이 있어도 앱은 열린다
const CHECK = {
  best: (v) => (isObj(v) ? { score: toInt(v.score, 0, 9999999), lv: toInt(v.lv, 0, 11), date: isDate(v.date) ? v.date : '' } : null),
  set: (v) => {
    const out = { ...DEFAULT_SET };
    if (isObj(v)) {
      for (const k of ['sound', 'haptic', 'guide', 'calm']) if (typeof v[k] === 'boolean') out[k] = v[k];
      if (['auto', 'light', 'dark'].includes(v.theme)) out.theme = v.theme;
    }
    return out;
  },
  runs: (v) => (Array.isArray(v) ? v.filter((r) => isObj(r) && isDate(r.date)).slice(0, MAX_RUNS).map((r) => ({
    date: r.date, mode: r.mode === 'daily' ? 'daily' : 'classic', score: toInt(r.score, 0, 9999999), lv: toInt(r.lv, 0, 11),
    chain: toInt(r.chain, 0, 99), drops: toInt(r.drops, 0, 99999), sec: toInt(r.sec, 0, 86400) })) : []),
  dex: (v) => {
    const out = {};
    if (isObj(v)) for (let lv = 1; lv <= 11; lv++) if (isObj(v[lv]) && isDate(v[lv].date)) out[lv] = { date: v[lv].date, n: toInt(v[lv].n, 1, 9999999) };
    return out;
  },
  ach: (v) => { const out = {}; if (isObj(v)) for (const a of ACHIEVEMENTS) if (isDate(v[a.id])) out[a.id] = v[a.id]; return out; },
  daily: (v) => (isObj(v) ? { score: toInt(v.score, 0, 9999999), lv: toInt(v.lv, 0, 11), chain: toInt(v.chain, 0, 99), tries: toInt(v.tries, 1, 9999) } : null),
};

/* ---------- 읽기와 쓰기 ---------- */

function readKey(key, check) {
  try { return check(JSON.parse(localStorage.getItem(key))); } catch { return check(null); }
}
function writeKey(key, value) { // 성공하면 true. 저장 공간이 없거나 금지 모양이 있으면 false
  const text = JSON.stringify(value);
  if (!key.startsWith('wm:') || !isClean(text)) return false;
  try { localStorage.setItem(key, text); return true; } catch { return false; }
}
const loadDaily = (date) => readKey(KEY.daily(date), CHECK.daily);
const loadSet = () => readKey(KEY.set, CHECK.set);
const saveSet = (patch) => { const next = CHECK.set({ ...loadSet(), ...patch }); writeKey(KEY.set, next); return next; };

// 다른 기기가 더 낮은 최고 점수로 덮었을 수 있다. 최근 기록에서 되살려 보여 준다
function loadAll() {
  const runs = readKey(KEY.runs, CHECK.runs);
  let best = readKey(KEY.best, CHECK.best) || { score: 0, lv: 0, date: '' };
  for (const r of runs) if (r.mode === 'classic' && r.score > best.score) best = { score: r.score, lv: r.lv, date: r.date };
  return { best, runs, dex: readKey(KEY.dex, CHECK.dex), ach: readKey(KEY.ach, CHECK.ach), set: loadSet() };
}

/* ---------- 업적 12개 ---------- */

// r = 이번 판, s = 저장된 기록(이번 판을 더한 뒤)
const ACHIEVEMENTS = [
  { id: 'first',   name: '첫 번짐', how: '과일을 처음 합쳐요', test: (r) => r.merges >= 1 },
  { id: 'lv7',     name: '유자 한 알', how: '7단계 유자를 만들어요', test: (r) => r.lv >= 7 },
  { id: 'lv9',     name: '배 한 알', how: '9단계 배를 만들어요', test: (r) => r.lv >= 9 },
  { id: 'lv10',    name: '참외 한 알', how: '10단계 참외를 만들어요', test: (r) => r.lv >= 10 },
  { id: 'lv11',    name: '수박 한 통', how: '11단계 수박을 만들어요', test: (r) => r.lv >= 11 },
  { id: 'double',  name: '수박 두 통', how: '수박 두 통을 맞닿게 해요', test: (r) => r.doubles >= 1 },
  { id: 'pts1',    name: '1,000점', how: '한 판에서 1,000점을 넘겨요', test: (r) => r.score >= 1000 },
  { id: 'pts2',    name: '5,000점', how: '한 판에서 5,000점을 넘겨요', test: (r) => r.score >= 5000 },
  { id: 'chain',   name: '연쇄 6번', how: '합체를 여섯 번 이어서 터뜨려요', test: (r) => r.chain >= 6 },
  { id: 'close',   name: '아슬아슬', how: '위험 시간이 0.5초도 안 남았을 때 벗어나요', test: (r) => r.closest <= 0.5 },
  { id: 'bare',    name: '맨손', how: '보조 기능 없이 10단계 참외를 만들어요', test: (r) => r.lv >= 10 && r.assists === 0 },
  { id: 'streak',  name: '사흘 연속', how: '오늘의 과일을 사흘 이어서 해요', test: (r) => r.streak >= 3 },
];

/* ---------- 한 판이 끝났을 때 ---------- */

function shiftDate(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
function dailyStreak(date) { let n = 0; while (loadDaily(shiftDate(date, -n))) n++; return n; }

// 저장은 여기 한 곳에서만 한다. date는 판을 시작한 날이다. 자정을 넘겨 끝나도 시작한 날의 기록이 된다
function finishRun(world, date) {
  const run = {
    date, mode: world.mode, score: world.score, lv: Math.max(1, world.topLv), chain: world.bestCombo, drops: world.drops, sec: Math.round(world.t),
    merges: world.merges, doubles: world.doubles, closest: world.closest, assists: RULES.swaps + RULES.tilts - world.swaps - world.tilts, streak: 0,
  };
  const before = loadAll(), prevDaily = loadDaily(date), result = { run, isBest: false, prev: 0, newAch: [], newDex: [], saved: true };
  const put = (key, value) => { if (!writeKey(key, value)) result.saved = false; };
  if (run.mode === 'daily') {
    result.prev = prevDaily ? prevDaily.score : 0;
    const top = prevDaily && prevDaily.score >= run.score ? prevDaily : run;
    put(KEY.daily(date), { score: top.score, lv: top.lv, chain: top.chain, tries: (prevDaily ? prevDaily.tries : 0) + 1 });
    run.streak = dailyStreak(date);
    pruneDaily(date);
  } else {
    result.prev = before.best.score;
    if (run.score > before.best.score) put(KEY.best, { score: run.score, lv: run.lv, date });
  }
  result.isBest = run.score > result.prev;
  put(KEY.runs, CHECK.runs([run, ...before.runs]));
  const dex = before.dex;
  for (let lv = 1; lv <= 11; lv++) if (world.made[lv]) {
    if (!dex[lv]) { dex[lv] = { date, n: 0 }; result.newDex.push(lv); }
    dex[lv].n += world.made[lv];
  }
  put(KEY.dex, dex);
  const ach = before.ach;
  for (const a of ACHIEVEMENTS) if (!ach[a.id] && a.test(run)) { ach[a.id] = date; result.newAch.push(a.id); }
  if (result.newAch.length) put(KEY.ach, ach);
  return result;
}

function pruneDaily(today) { // 40일이 지난 오늘의 과일 기록은 지운다
  const limit = shiftDate(today, -KEEP_DAYS), old = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('wm:daily:') && k.slice(9) < limit) old.push(k);
  }
  for (const k of old) localStorage.removeItem(k);
}
function resetAll() { // 설정은 남기고 기록만 지운다
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('wm:') && k !== KEY.set) keys.push(k); }
  for (const k of keys) localStorage.removeItem(k);
}

/* ---------- 하던 판 (이 기기에만) ---------- */

const r2 = (v) => Math.round(v * 100) / 100;
function saveSession(world, date) {
  const w = world, b = w.bodies.map((o) => [o.lv, r2(o.x), r2(o.y), r2(o.a % (Math.PI * 2))]);
  const pack = { v: 1, date, mode: w.mode, seed: w.seed, b, hold: w.hold, next: w.next, drops: w.drops, score: w.score, chain: w.bestCombo,
    merges: w.merges, top: w.topLv, dbl: w.doubles, made: w.made, sec: Math.round(w.t), swaps: w.swaps, tilts: w.tilts, closest: r2(w.closest) };
  try { sessionStorage.setItem('wm:now', JSON.stringify(pack)); } catch { /* 이어하기만 안 된다 */ }
}
function loadSession() {
  try {
    const p = JSON.parse(sessionStorage.getItem('wm:now'));
    if (!p || p.v !== 1 || !isDate(p.date) || !Array.isArray(p.b)) return null;
    const w = createWorld({ mode: p.mode === 'daily' ? 'daily' : 'classic', seed: p.seed >>> 0 });
    for (let i = 0; i < p.drops; i++) w.dropper.next(); // 시드에서 같은 자리까지 다시 뽑는다
    Object.assign(w, { hold: p.hold, next: p.next, drops: p.drops, score: p.score, bestCombo: p.chain, merges: p.merges, topLv: p.top,
      doubles: p.dbl, made: p.made, t: p.sec, readyAt: p.sec, swaps: p.swaps, tilts: p.tilts, closest: p.closest });
    for (const [lv, x, y, a] of p.b) { const o = makeBody(w, lv, x, y); o.a = o.pa = a; o.touchedAt = w.t; w.bodies.push(o); }
    return { world: w, date: p.date };
  } catch { return null; }
}
const clearSession = () => { try { sessionStorage.removeItem('wm:now'); } catch { /* 무시 */ } };

/* ---------- 나누기 ---------- */

const DOTS = ['🟣', '🔴', '🟢', '🟠', '🟤', '🔵', '🟡', '🔴', '🟠', '🟡', '🍉'];
function shareText(run, appName) {
  const [, m, d] = run.date.split('-').map(Number);
  return [`${appName} ${run.mode === 'daily' ? '오늘의 과일' : '클래식'} ${m}월 ${d}일`,
    `${run.score.toLocaleString('ko-KR')}점, ${run.lv}단계 ${FRUITS[run.lv - 1].name}, 연쇄 ${run.chain}`,
    DOTS.map((c, i) => (i < run.lv ? c : '⚪')).join('')].join('\n');
}
function copyText(text) { // 안 되면 false. 그때는 글을 고를 수 있는 시트를 연다
  const el = document.createElement('textarea');
  el.value = text; el.readOnly = true; el.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(el); el.select(); el.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  el.remove(); return ok;
}
const tipHref = (run) => 'prompt:' + encodeURIComponent(`과일 합치기 ${run.score}점 ${run.lv}단계. 전략 3개`); // 200자 이내
