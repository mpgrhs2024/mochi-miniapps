// 두부가 걷고 뛰는 계산. 여기 숫자를 바꾸면 방이 모두 틀어진다. 바꾼 뒤에는 방을 처음부터 다시 시험한다.
'use strict';
// 한 칸 20px, 방 16×12칸, 두부 16×16px. 1/120초마다 한 번 부른다
const T = 20, DT = 1 / 120, S = 16;
const P = { run: 100, acc: 1200, g: 1000, jump: 300, cut: .45, fall: 420, coyote: .08, buf: .1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const start = (c, r, held = false) => ({ x: c * T + 2, y: (r + 1) * T - S - 1e-4, vx: 0, vy: 0, t: 0,
  buf: 0, coy: 0, held, rise: false, jumped: false, ground: true, wet: false });

// dir는 -1·0·1, solid(칸, 줄)은 막힌 칸인지, o는 방마다 다른 규칙: flip(중력 뒤집힘), water(물 높이 px), onJump
function step(s, dir, jump, solid, o = {}) {
  const press = jump && !s.held, dv = P.acc * DT;
  s.vx += clamp(dir * P.run - s.vx, -dv, dv);
  if (press) s.buf = P.buf;                                    // 착지 직전에 누른 점프도 받아 준다
  s.jumped = (press || s.buf > 0) && (s.ground || s.wet || s.coy > 0);
  if (s.jumped) {
    s.buf = s.coy = 0;
    if (o.onJump) o.onJump(s); else { s.vy = -P.jump; s.rise = true; }
  }
  if (!jump && s.rise && s.vy < -P.jump * P.cut) s.vy = -P.jump * P.cut; // 일찍 떼면 낮게 뛴다
  s.held = jump; s.buf -= DT; s.coy -= DT;
  const deep = o.water === undefined ? 0 : s.y + S * .6 - o.water;       // 물에 잠긴 깊이
  s.wet = deep > 0 && s.vy > -120;
  s.vy = s.wet ? Math.max(-90, -6 * deep) : clamp(s.vy + P.g * (o.flip ? -1 : 1) * DT, -700, P.fall);
  s.ground = false;
  move(s, 'x', s.vx * DT, solid);
  if (move(s, 'y', s.vy * DT, solid) === (o.flip ? -1 : 1)) s.ground = true;
  if (s.ground || s.wet) { s.coy = P.coyote; s.rise = false; }
  s.t += DT;
}
function move(s, k, d, solid) { // 부딪히면 칸에 딱 붙이고, 부딪힌 방향(1 또는 -1)을 돌려준다
  const hit = v => {
    const x = k === 'x' ? v : s.x, y = k === 'y' ? v : s.y;
    for (const c of [Math.floor(x / T), Math.floor((x + S - 1e-6) / T)])
      for (const r of [Math.floor(y / T), Math.floor((y + S - 1e-6) / T)])
        if (c < 0 || c > 15 || solid(c, r)) return true;
    return false;
  };
  let v = s[k] + d, side = 0;
  if (hit(v)) {
    side = d > 0 ? 1 : -1;
    v = d > 0 ? Math.floor((v + S) / T) * T - S - 1e-4 : Math.ceil(v / T) * T + 1e-4;
    if (hit(v)) v = s[k];
    s['v' + k] = 0;
  }
  s[k] = v;
  return side;
}
