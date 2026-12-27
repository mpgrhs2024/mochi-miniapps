/* rules.js: 판의 모양, 매달리는 각도, 무엇이 무엇을 가리는지, 가장 적은 봉투 수를 셈한다.
   화면을 모른다. 앱과 시험이 이 파일 하나를 같이 쓴다. */
(function (root) {
  'use strict';
  const BT = root.BT = root.BT || {};

  const W = 360, H = 400;      // 도면의 크기
  const HEAD = 15;             // 볼트 머리의 반지름
  const HIDE = 6;              // 판이 볼트 중심에 이만큼 가까우면 가린 것으로 본다
  const PIN = 0;               // 판 안에 볼트 중심이 들어오면 그 판도 물고 있다
  const FLAT = 3;              // 무게 중심이 볼트와 이만큼 가까우면 돌지 않는다

  const RAD = Math.PI / 180;

  function arc(x, y, r, a0, a1, step) {
    const out = [], n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * RAD;
      out.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
    }
    return out;
  }

  /* 모양 한 줄을 점의 목록으로 바꾼다. 첫 줄은 바깥 테두리, 나머지는 뚫린 구멍이다.
     r 왼쪽 위 너비 높이 [모서리], b 막대 두 끝과 굵기, c 원, o 고리, d 부채꼴, p 다각형 */
  function outline(code) {
    const kind = code[0], v = code.slice(1).trim().split(/[\s,]+/).map(Number);
    if (kind === 'r') {
      const [x, y, w, h] = v, r = Math.min(v[4] || 0, w / 2, h / 2);
      if (!r) return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];
      return [[].concat(
        arc(x + r, y + r, r, 180, 270, 15), arc(x + w - r, y + r, r, 270, 360, 15),
        arc(x + w - r, y + h - r, r, 0, 90, 15), arc(x + r, y + h - r, r, 90, 180, 15))];
    }
    if (kind === 'b') {
      const [x1, y1, x2, y2, w] = v, a = Math.atan2(y2 - y1, x2 - x1) / RAD;
      return [[].concat(arc(x1, y1, w / 2, a + 90, a + 270, 15), arc(x2, y2, w / 2, a - 90, a + 90, 15))];
    }
    if (kind === 'c') return [arc(v[0], v[1], v[2], 0, 352.5, 7.5)];
    if (kind === 'o') return [arc(v[0], v[1], v[2], 0, 352.5, 7.5), arc(v[0], v[1], v[3], 0, 352.5, 7.5)];
    if (kind === 'd') return [arc(v[0], v[1], v[2], v[3], v[4], 7.5)];
    const pts = [];
    for (let i = 0; i + 1 < v.length; i += 2) pts.push([v[i], v[i + 1]]);
    return [pts];
  }

  function areaOf(c) {
    let a = 0, x = 0, y = 0;
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const k = c[j][0] * c[i][1] - c[i][0] * c[j][1];
      a += k; x += (c[j][0] + c[i][0]) * k; y += (c[j][1] + c[i][1]) * k;
    }
    return a ? { a: Math.abs(a / 2), x: x / (3 * a), y: y / (3 * a) } : { a: 0, x: c[0][0], y: c[0][1] };
  }

  /* 무게 중심. 구멍은 뺀다. */
  function balance(lines) {
    let a = 0, x = 0, y = 0;
    lines.forEach((c, i) => {
      const g = areaOf(c), s = i ? -g.a : g.a;
      a += s; x += g.x * s; y += g.y * s;
    });
    return [x / a, y / a];
  }

  /* 점에서 판 테두리까지의 거리. 판 안이면 음수다. */
  function gap(lines, px, py) {
    let best = Infinity, inside = false;
    for (const c of lines) {
      for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
        const ax = c[j][0], ay = c[j][1], bx = c[i][0], by = c[i][1];
        const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
        let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + t * dx - px, ey = ay + t * dy - py, d = ex * ex + ey * ey;
        if (d < best) best = d;
        if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) inside = !inside;
      }
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
  }

  /* 볼트 하나에 매달렸을 때 돌아가는 각도(도). 무게 중심이 볼트 바로 아래로 간다. */
  function hang(pin, mass) {
    const dx = mass[0] - pin[0], dy = mass[1] - pin[1];
    if (dx * dx + dy * dy < FLAT * FLAT) return 0;
    let a = 90 - Math.atan2(dy, dx) / RAD;
    if (a > 180) a -= 360;
    return Math.abs(a) < 0.5 ? 0 : a;
  }

  /* 판을 돌린 자리에서 본 점은, 판을 그대로 두고 점을 거꾸로 돌린 것과 같다. */
  function unturn(x, y, pin, deg) {
    const a = -deg * RAD, c = Math.cos(a), s = Math.sin(a), dx = x - pin[0], dy = y - pin[1];
    return [pin[0] + dx * c - dy * s, pin[1] + dx * s + dy * c];
  }

  /* 도면 한 장을 읽는다. 판은 뒤에서 앞의 차례로 적혀 있다.
     'w r10 20 30 40 | 25 40 ...' : 나무 판, 모양, 이 판이 맨 위인 볼트들 */
  function read(plan, flip) {
    const plates = [], bolts = [];
    plan.plates.forEach((row, z) => {
      const [left, right] = row.split('|');
      const lines = outline(left.trim().slice(1).trim())
        .map(c => c.map(([x, y]) => [flip ? W - x : x, y]));
      plates.push({ z, stuff: left.trim()[0], lines, mass: balance(lines), pins: 0, pose: [], hides: [] });
      const v = (right || '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
      for (let i = 0; i + 1 < v.length; i += 2) bolts.push({ i: bolts.length, x: flip ? W - v[i] : v[i], y: v[i + 1], z });
    });
    for (const p of plates) {
      const mine = bolts.filter(b => b.z >= p.z && gap(p.lines, b.x, b.y) < PIN);
      p.pins = mine.reduce((m, b) => m | 1 << b.i, 0);
      const look = (pin, deg) => bolts.reduce((m, b) => {
        if (b.z >= p.z) return m;
        const q = deg ? unturn(b.x, b.y, pin, deg) : [b.x, b.y];
        return gap(p.lines, q[0], q[1]) < HIDE ? m | 1 << b.i : m;
      }, 0);
      p.hides[0] = look(null, 0);
      p.pose[0] = { deg: 0, pin: null };
      p.slot = {};
      for (const b of mine) {
        const pin = [b.x, b.y], deg = hang(pin, p.mass);
        p.slot[b.i] = p.pose.length;
        p.pose.push({ deg, pin, by: b.i });
        p.hides.push(look(pin, deg));
      }
    }
    return { name: plan.name, plates, bolts, n: bolts.length, full: (1 << bolts.length) - 1 };
  }

  /* 뺀 볼트의 묶음(gone)만 알면 판이 어떻게 놓였는지 정해진다. -1은 떨어진 판, 0은 그대로, 1부터는 매달린 자세다. */
  function poseOf(p, gone) {
    const left = p.pins & ~gone;
    if (!left) return -1;
    if (left & (left - 1)) return 0;
    return p.slot[31 - Math.clz32(left)];
  }

  function openAt(m, gone) {
    let hid = 0;
    for (const p of m.plates) {
      const k = poseOf(p, gone);
      if (k >= 0) hid |= p.hides[k];
    }
    return m.full & ~gone & ~hid;
  }

  /* 이 볼트를 가리고 있는 판 가운데 맨 앞의 것 */
  function lidOf(m, gone, i) {
    for (let z = m.plates.length - 1; z >= 0; z--) {
      const k = poseOf(m.plates[z], gone);
      if (k >= 0 && m.plates[z].hides[k] >> i & 1) return z;
    }
    return -1;
  }

  /* 지금부터 봉투를 가장 적게 쓰는 길. 같은 볼트를 이어 풀면 0, 다른 볼트로 바꾸면 새 봉투 하나.
     bag은 지금 열린 봉투의 종류(없으면 -1). 돌려주는 값: 더 써야 하는 봉투 수와 볼트의 차례 */
  function solve(m, kinds, gone, bag) {
    const K = Math.max(...kinds) + 1, size = (1 << m.n) * (K + 1);
    const dist = new Int8Array(size).fill(-1), from = new Int32Array(size).fill(-1);
    const at = (g, t) => g * (K + 1) + t;
    const start = at(gone || 0, bag == null || bag < 0 ? K : bag);
    dist[start] = 0;
    let now = [start], end = -1, runs = 0;
    while (now.length && end < 0) {
      const next = [];
      for (let h = 0; h < now.length && end < 0; h++) {
        const s = now[h];
        if (dist[s] !== runs) continue;
        const g = Math.floor(s / (K + 1)), t = s % (K + 1);
        if (g === m.full) { end = s; break; }
        let open = openAt(m, g);
        while (open) {
          const i = 31 - Math.clz32(open);
          open &= ~(1 << i);
          const k = kinds[i], q = at(g | 1 << i, k), d = k === t ? runs : runs + 1;
          if (dist[q] >= 0 && dist[q] <= d) continue;
          dist[q] = d; from[q] = s;
          (k === t ? now : next).push(q);
        }
      }
      if (end < 0) { now = next; runs++; }
    }
    if (end < 0) return null;
    const path = [];
    for (let s = end; from[s] >= 0; s = from[s]) {
      const g = Math.floor(s / (K + 1)), b = Math.floor(from[s] / (K + 1));
      path.unshift(31 - Math.clz32(g & ~b));
    }
    return { runs: dist[end], path };
  }

  BT.rules = { W, H, HEAD, HIDE, outline, balance, gap, hang, unturn, read, poseOf, openAt, lidOf, solve };
  if (typeof module !== 'undefined') module.exports = BT;
})(typeof window !== 'undefined' ? window : globalThis);
