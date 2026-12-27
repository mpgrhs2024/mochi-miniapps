'use strict';
// 물감 한 방울 (5/13) 그리기: 도화지, 연필 선, 수채 물감. 그림 글자(pics1~3.js)를 읽어 캔버스에 옮긴다.
// 그림은 360×288 칸이다. 한 줄이 한 겹이고, 아래 줄이 위에 올라온다.
//   W 모양      종이로 가리고 연필 테두리를 두른다 (뒤에 있는 것을 덮는다)
//   R0~R4 모양  칠할 곳. 말 자료(words.js)의 다섯 곳과 차례가 같다
//   F색 모양    다섯 곳을 다 칠한 뒤에 스며드는 마무리 색
//   L 모양      연필 선만        D 모양  까맣게 칠한 연필        H 모양  빗금
//   T x y 크기 글자              @이름 x y 크기 기울기   따로 적어 둔 그림(MG.STAMPS)을 붙인다
// 모양: e 타원, r 둥근 네모, s 부드럽게 닫힌 선, o 부드러운 선, p 각진 도형, l 꺾은선. 여러 개는 ';'로 잇는다.
MG.W = 360; MG.H = 288; MG.PAPER = '#FFFEFA';
MG.DRAW = []; MG.STAMPS = {};
const LEAD = [78, 74, 68];

const curve = (v, closed) => { // 점들을 지나는 부드러운 선(캣멀롬)
  const p = [], out = [];
  for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
  const at = i => (closed ? p[(i + p.length) % p.length] : p[Math.min(p.length - 1, Math.max(0, i))]);
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], step = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3));
    for (let k = 0; k < step; k++) {
      const t = k / step, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (!closed) out.push(p[p.length - 1]);
  return out;
};
const straight = (v, closed) => {
  const out = [], n = v.length / 2;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = [v[2 * i], v[2 * i + 1]], j = (i + 1) % n, b = [v[2 * j], v[2 * j + 1]], step = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let k = 0; k < step; k++) out.push([a[0] + (b[0] - a[0]) * k / step, a[1] + (b[1] - a[1]) * k / step]);
  }
  if (!closed) out.push([v[2 * n - 2], v[2 * n - 1]]);
  return out;
};
const SHAPE = {
  s: v => ({ closed: true, pts: curve(v, true) }), o: v => ({ closed: false, pts: curve(v, false) }),
  p: v => ({ closed: true, pts: straight(v, true) }), l: v => ({ closed: false, pts: straight(v, false) }),
  e: ([x, y, rx, ry = rx, turn = 0]) => {
    const n = Math.max(16, Math.ceil((rx + ry) * 1.3)), c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
    return { closed: true, pts: Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI - 1.2, u = rx * Math.cos(a), w = ry * Math.sin(a); return [x + u * c - w * s, y + u * s + w * c]; }) };
  },
  r: ([x, y, w, h, q = 4]) => {
    const pts = [], corner = (cx, cy, from) => { for (let i = 0; i <= 4; i++) { const a = from + i / 4 * Math.PI / 2; pts.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } };
    corner(x + w - q, y + q, -Math.PI / 2); corner(x + w - q, y + h - q, 0); corner(x + q, y + h - q, Math.PI / 2); corner(x + q, y + q, Math.PI);
    return { closed: true, pts: straight(pts.flat(), true) };
  },
};
// 그림 글자를 겹의 목록으로 바꾼다
const read = (text, place, seed) => text.trim().split('\n').flatMap((line, i) => {
  line = line.trim(); if (!line || line[0] === '/') return [];
  const [head, ...rest] = line.split(' ');
  if (head[0] === '@') {
    const [x, y, size = 1, turn = 0] = rest.map(Number), c = Math.cos(turn * Math.PI / 180) * Math.abs(size), s = Math.sin(turn * Math.PI / 180) * Math.abs(size), flip = Math.sign(size);
    return read(MG.STAMPS[head.slice(1)], p => place([x + flip * p[0] * c - p[1] * s, y + flip * p[0] * s + p[1] * c]), seed + i * 31 + 7);
  }
  if (head === 'T') { const [x, y, size] = rest.map(Number); return [{ kind: 'T', at: place([x, y]), size, text: rest.slice(3).join(' ') }]; }
  const dice = MG.dice('line ' + (seed + i)), shapes = rest.join(' ').split(';').map(v => {
    const [type, ...nums] = v.trim().split(' '), shape = SHAPE[type](nums.map(Number)), a = dice() * 9, b = dice() * 9, c = dice() * 9;
    let far = 0, old;   // 선을 따라간 길이에 맞춰 손이 떨린 것처럼 흔든다
    shape.pts = shape.pts.map(place).map(p => {
      if (old) far += Math.hypot(p[0] - old[0], p[1] - old[1]); old = p;
      return [p[0] + 0.55 * Math.sin(far * 0.11 + a) + 0.32 * Math.sin(far * 0.31 + b), p[1] + 0.55 * Math.sin(far * 0.1 + c) + 0.32 * Math.sin(far * 0.27 + a)];
    });
    return shape;
  });
  return [{ kind: head[0], region: head[0] === 'R' ? Number(head[1]) : -1, color: head[0] === 'F' ? head.slice(1) : '', bold: head[0] === 'L' && head[1] ? Number(head.slice(1)) : 1, shapes, seed: seed + i }];
});
const cache = {};
MG.layers = id => (cache[id] ||= read(MG.DRAW[id], p => p, id * 1000));
// 칠할 곳을 가운데에 크게 담는 네모 [왼쪽, 위, 너비]
MG.frame = (id, region) => {
  const pts = MG.layers(id).filter(v => v.region === region).flatMap(v => v.shapes.flatMap(s => s.pts)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.min(MG.W, Math.max(120, (r - l) * 1.35, (b - t) * 1.35 * MG.W / MG.H)), h = w * MG.H / MG.W;
  return [Math.min(MG.W - w, Math.max(0, (l + r - w) / 2)), Math.min(MG.H - h, Math.max(0, (t + b - h) / 2)), w];
};
MG.box = (id, region) => {
  const pts = MG.layers(id).filter(v => v.region === region).flatMap(v => v.shapes.flatMap(s => s.pts)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

// 그림 속 글자(메뉴판의 '떡볶이'처럼)를 모두 이은 것
MG.signs = id => MG.layers(id).map(v => v.text || '').join('');
// 웹 글꼴은 글자 묶음별로 나뉘어 온다. 캔버스에 처음 쓰는 글자가 있으면 글꼴을 부르고, 온 뒤에 again으로 다시 그린다.
const came = new Set();
MG.font = (text, again) => {
  const f = document.fonts, more = [...new Set(text)].filter(c => !came.has(c)).join(''); if (!more || !f || !f.load) return;
  f.load('20px Jua', more).then(faces => { if (faces.length) { for (const c of more) came.add(c); again(); } }).catch(() => {});   // 글꼴 규칙이 아직 없으면 빈 목록이 온다
};

// ── 결 ── 연필과 물감의 얼룩을 작은 그림으로 한 번만 만들어 둔다
const tile = (size, dot) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), data = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = dot(x, y), i = (y * size + x) * 4; data.data[i] = v[0]; data.data[i + 1] = v[1]; data.data[i + 2] = v[2]; data.data[i + 3] = v[3]; }
  g.putImageData(data, 0, 0); return c;
};
const cloud = (size, cell, dice) => { // 이어 붙여도 티가 나지 않는 구름 무늬 0~1
  const n = size / cell, grid = Array.from({ length: n * n }, () => dice()), at = (x, y) => grid[(y % n) * n + (x % n)], ease = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell), u = ease(x / cell - gx), v = ease(y / cell - gy);
    return (at(gx, gy) * (1 - u) + at(gx + 1, gy) * u) * (1 - v) + (at(gx, gy + 1) * (1 - u) + at(gx + 1, gy + 1) * u) * v;
  };
};
let grain;
const texture = () => {
  if (grain) return grain;
  const dice = MG.dice('grain'), big = cloud(256, 64, dice), mid = cloud(256, 16, dice), fine = cloud(256, 4, dice);
  return (grain = {
    lead: tile(128, () => [...LEAD, 110 + dice() * 145]),
    wash: tile(256, (x, y) => { const v = (big(x, y) - 0.5) * 0.9 + (mid(x, y) - 0.5) * 0.45 + (fine(x, y) - 0.5) * 0.16; return v > 0 ? [255, 255, 255, v * 84] : [0, 0, 0, -v * 46]; }),
    paper: tile(128, () => { const v = dice(); return v > 0.5 ? [120, 105, 80, (v - 0.5) * 22] : [255, 255, 255, 0]; }),
  });
};

// ── 붓과 연필 ── view = { k: 한 칸이 몇 점인지, x, y: 왼쪽 위 }
const trace = (g, shape, view, dx = 0, dy = 0) => {
  const at = p => [(p[0] + dx - view.x) * view.k, (p[1] + dy - view.y) * view.k];
  shape.pts.forEach((p, i) => { const [x, y] = at(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
  if (shape.closed) g.closePath();
};
const pencil = (g, layer, view) => {
  g.strokeStyle = g.createPattern(texture().lead, 'repeat'); g.lineCap = g.lineJoin = 'round';
  const dice = MG.dice('pencil ' + layer.seed);
  for (let turn = 0; turn < 2; turn++) {
    g.lineWidth = (turn ? 0.7 : 1.15) * layer.bold * view.k; g.globalAlpha *= turn ? 0.6 : 1;
    g.beginPath();
    for (const shape of layer.shapes) trace(g, shape, view, turn ? dice() * 1.3 - 0.65 : 0, turn ? dice() * 1.3 - 0.65 : 0);
    g.stroke();
  }
  g.globalAlpha = 1;
};
// 물감 결: 가장자리가 진하고 군데군데 얼룩이 진다. 색은 바꾸지 않고 밝기만 살짝 흔든다.
MG.wash = (g, layer, view) => {
  g.save(); g.beginPath(); for (const shape of layer.shapes) trace(g, shape, view, 0.8, 0.6); g.clip();
  g.fillStyle = g.createPattern(texture().wash, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.lineJoin = 'round';
  const thin = (layer.thin ||= Math.min(1, Math.max(0.3, Math.min(...layer.shapes.map(s => { const x = s.pts.map(p => p[0]), y = s.pts.map(p => p[1]); return Math.min(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)); })) / 90)));   // 작은 조각은 가장자리도 얇게. 색이 어두워 보이지 않게 한다.
  for (const [width, dark] of [[9, 0.035], [4.5, 0.05], [1.8, 0.09]]) { g.strokeStyle = `rgba(0,0,0,${dark})`; g.lineWidth = width * thin * view.k; g.stroke(); }
  g.restore();
};
MG.fillArea = (g, layer, view, color) => { g.fillStyle = color; g.beginPath(); for (const shape of layer.shapes) trace(g, shape, view, 0.8, 0.6); g.fill(); };
const hatch = (g, layer, view) => {
  g.save(); g.beginPath(); for (const shape of layer.shapes) if (shape.closed) trace(g, shape, view); g.clip();
  g.strokeStyle = g.createPattern(texture().lead, 'repeat'); g.lineWidth = 0.7 * view.k; g.globalAlpha = 0.5; g.beginPath();
  const all = layer.shapes.flatMap(s => s.pts), l = Math.min(...all.map(p => p[0])), r = Math.max(...all.map(p => p[0])), t = Math.min(...all.map(p => p[1])), b = Math.max(...all.map(p => p[1]));
  for (let x = l - (b - t); x < r; x += 3.4) { g.moveTo((x - view.x) * view.k, (b - view.y) * view.k); g.lineTo((x + (b - t) - view.x) * view.k, (t - view.y) * view.k); }
  g.stroke(); g.restore();
};
// 도화지. 어두운 화면에서도 종이는 희다.
MG.paper = g => { g.globalAlpha = 1; g.fillStyle = MG.PAPER; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.fillStyle = g.createPattern(texture().paper, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height); };
// 겹을 차례로 그린다. colors[i]가 있으면 그 색으로 칠하고, done(0~1)만큼 마무리 색이 스민다.
MG.paint = (g, id, view, { colors = [], done = 0, from = 0, to = Infinity } = {}) => {
  MG.layers(id).forEach((layer, i) => {
    if (i < from || i >= to) return;
    g.globalAlpha = 1;
    if (layer.kind === 'T') {
      g.fillStyle = g.createPattern(texture().lead, 'repeat'); g.font = `${layer.size * view.k}px Jua, Pretendard, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const at = [layer.text, (layer.at[0] - view.x) * view.k, (layer.at[1] - view.y) * view.k];
      if (colors.length) { g.save(); g.strokeStyle = 'rgba(255,254,250,.6)'; g.lineWidth = 2.4 * view.k; g.lineJoin = 'round'; g.strokeText(...at); g.restore(); }   // 진한 색 위에서도 읽히게
      g.fillText(...at); return;
    }
    if (layer.kind === 'F') { if (done > 0) { g.globalAlpha = done; MG.fillArea(g, layer, view, layer.color); MG.wash(g, layer, view); g.globalAlpha = 1; } return; }
    if (layer.kind === 'H') { hatch(g, layer, view); return; }
    if (layer.kind === 'D') {
      g.beginPath(); for (const shape of layer.shapes) trace(g, shape, view);
      g.fillStyle = '#7B756D'; g.fill(); g.fillStyle = g.createPattern(texture().lead, 'repeat'); g.fill(); return;
    }
    if (layer.kind === 'W' || layer.kind === 'R') { g.fillStyle = MG.PAPER; g.beginPath(); for (const shape of layer.shapes) trace(g, shape, view); g.fill(); }
    if (layer.kind === 'R' && colors[layer.region]) { MG.fillArea(g, layer, view, colors[layer.region]); MG.wash(g, layer, view); }
    pencil(g, layer, view);
  });
};
