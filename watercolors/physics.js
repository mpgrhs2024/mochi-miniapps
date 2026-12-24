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
