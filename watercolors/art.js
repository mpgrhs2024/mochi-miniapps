/* ⑤ 수채화 그림. 과일 몸통은 처음 한 번만 그려 두고(sprite), 표정만 매 프레임 그린다. */
const TAU = Math.PI * 2;
const SPRITE_PAD = 1.36; // 꼭지와 잎이 들어갈 여백

// 붓 자국처럼 살짝 일그러진 원. 충돌 원보다 커지지 않는다
function blobPath(ctx, x, y, r, rnd, wob = 1) {
  const p = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * TAU;
    const k = 0.982 + wob * (0.009 * Math.sin(2 * a + p[0]) + 0.006 * Math.sin(3 * a + p[1]) + 0.004 * Math.sin(7 * a + p[2]));
    ctx.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
  }
  ctx.closePath();
}
function dab(ctx, x, y, rx, ry, rot, color, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
function brush(ctx, pts, width, color, alpha = 1) { // 가운데가 굵은 붓선
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const k of [1, 0.55]) {
    ctx.lineWidth = width * k; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function leaf(ctx, x, y, len, ang, color, low) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, low); g.addColorStop(1, color);
  ctx.fillStyle = g; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0); ctx.quadraticCurveTo(len * 0.45, len * 0.34, 0, 0); ctx.fill();
  ctx.globalAlpha = 0.5; ctx.strokeStyle = low; ctx.lineWidth = len * 0.05; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.8, 0); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}

const DECOR = { // R = 몸통 반지름, c = 색, rnd = 고정 시드 난수
  mulberry(ctx, R, c, rnd) {
    for (let row = -3; row <= 3; row++) for (let col = -3; col <= 3; col++) {
      const x = (col + (row & 1) * 0.5) * R * 0.38, y = row * R * 0.33;
      if (Math.hypot(x, y) > R * 0.84) continue;
      const g = ctx.createRadialGradient(x - R * 0.06, y - R * 0.07, 0, x, y, R * 0.22);
      g.addColorStop(0, c.hi); g.addColorStop(0.35, c.mark); g.addColorStop(1, c.low);
      dab(ctx, x, y, R * 0.205, R * 0.205, 0, g, 0.8);
    }
    dab(ctx, 0, R * 0.12, R * 0.66, R * 0.42, 0, c.body, 0.62); // 얼굴 자리는 매끈하게
  },
  cherry(ctx, R, c) { brush(ctx, [R * 0.1, -R * 0.92, -R * 0.12, -R * 0.55, -R * 0.02, -R * 0.3], R * 0.07, c.mark, 0.7); },
  maesil(ctx, R, c) {
    dab(ctx, R * 0.4, R * 0.35, R * 0.5, R * 0.42, 0.5, '#E8C95A', 0.25);
    brush(ctx, [R * 0.08, -R * 0.94, R * 0.42, -R * 0.3, R * 0.2, R * 0.72], R * 0.06, c.mark, 0.6);
  },
  apricot(ctx, R, c, rnd) {
    for (let i = 0; i < 5; i++) dab(ctx, R * (0.42 + rnd() * 0.16), R * (0.2 + rnd() * 0.25), R * (0.34 + rnd() * 0.2), R * (0.3 + rnd() * 0.18), rnd() * 3, c.mark, 0.12);
    brush(ctx, [-R * 0.04, -R * 0.94, -R * 0.44, -R * 0.35, -R * 0.3, R * 0.62], R * 0.055, c.low, 0.55);
  },
  plum(ctx, R, c, rnd) {
    for (let i = 0; i < 6; i++) dab(ctx, R * (-0.35 + rnd() * 0.5), R * (-0.6 + rnd() * 0.4), R * (0.2 + rnd() * 0.22), R * (0.12 + rnd() * 0.14), rnd() * 3, c.mark, 0.16);
    brush(ctx, [R * 0.02, -R * 0.94, R * 0.5, -R * 0.3, R * 0.34, R * 0.66], R * 0.06, c.low, 0.6);
  },
  fig(ctx, R, c) {
    for (let i = -4; i <= 4; i++) { const x = i * R * 0.24; brush(ctx, [x * 0.22, -R * 0.95, x * 1.35, R * 0.05, x * 0.5, R * 0.93], R * 0.05, i & 1 ? c.mark : c.low, i & 1 ? 0.5 : 0.28); }
    const g = ctx.createLinearGradient(0, -R, 0, -R * 0.35); g.addColorStop(0, '#A9C06A'); g.addColorStop(1, 'rgba(169,192,106,0)');
    dab(ctx, 0, -R * 0.66, R * 0.66, R * 0.42, 0, g, 0.7);
  },
  yuja(ctx, R, c, rnd) {
    for (let i = 0; i < 90; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * 0.92, x = Math.cos(a) * d, y = Math.sin(a) * d, s = R * (0.018 + rnd() * 0.02);
      dab(ctx, x, y, s, s, 0, c.mark, 0.5); dab(ctx, x - s * 0.5, y - s * 0.6, s * 0.55, s * 0.55, 0, c.hi, 0.6);
    }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42; brush(ctx, [0, -R * 0.9, Math.cos(a) * R * 0.14, -R * 0.9 - Math.sin(a) * R * 0.02, Math.cos(a) * R * 0.3, -R * 0.9 - Math.sin(a) * R * 0.24], R * 0.03, c.low, 0.4); }
  },
  pomegranate(ctx, R, c, rnd) {
    for (let i = 0; i < 9; i++) dab(ctx, R * (rnd() * 1.4 - 0.7), R * (rnd() * 1.3 - 0.5), R * (0.1 + rnd() * 0.22), R * (0.08 + rnd() * 0.16), rnd() * 3, i & 1 ? c.hi : c.mark, 0.14);
    dab(ctx, 0, -R * 0.84, R * 0.3, R * 0.1, 0, c.low, 0.35);
  },
  pear(ctx, R, c, rnd) {
    for (let i = 0; i < 130; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * 0.93; dab(ctx, Math.cos(a) * d, Math.sin(a) * d, R * (0.008 + rnd() * 0.014), R * 0.012, 0, c.mark, 0.65); }
    dab(ctx, 0, -R * 0.86, R * 0.32, R * 0.12, 0, c.low, 0.4);
  },
  melon(ctx, R, c) {
    for (let i = -3; i <= 3; i++) { const x = i * R * 0.31; brush(ctx, [x * 0.2, -R * 0.96, x * 1.42, 0, x * 0.2, R * 0.96], R * (0.115 - Math.abs(i) * 0.014), c.mark, 0.85); brush(ctx, [x * 0.2 + R * 0.05, -R * 0.94, x * 1.42 + R * 0.07, 0, x * 0.2 + R * 0.05, R * 0.94], R * 0.02, c.low, 0.3); }
  },
  watermelon(ctx, R, c, rnd) {
    for (let i = -3; i <= 3; i++) {
      const bx = i * R * 0.34;
      for (const [w, al] of [[0.15, 0.3], [0.085, 0.75]]) {
        ctx.globalAlpha = al; ctx.strokeStyle = c.mark; ctx.lineWidth = R * w; ctx.lineJoin = 'round'; ctx.beginPath();
        for (let k = 0; k <= 12; k++) { const t = k / 12 * 2 - 1, bow = Math.sqrt(Math.max(0, 1 - t * t)); ctx.lineTo(bx * bow * 1.12 + (k & 1 ? 1 : -1) * R * 0.045, t * R * 0.98); }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  },
};
const STEM = {
  mulberry: (x, R, c) => brush(x, [0, -R * 0.9, R * 0.05, -R * 1.1, R * 0.2, -R * 1.2], R * 0.13, c.stem),
  cherry: (x, R, c) => brush(x, [R * 0.08, -R * 0.9, R * 0.1, -R * 1.2, R * 0.5, -R * 1.26], R * 0.08, c.stem),
  maesil: (x, R, c) => brush(x, [R * 0.05, -R * 0.92, R * 0.05, -R * 1.04, R * 0.12, -R * 1.12], R * 0.12, c.stem),
  apricot: (x, R, c) => brush(x, [-R * 0.04, -R * 0.92, -R * 0.02, -R * 1.02, R * 0.04, -R * 1.12], R * 0.1, c.stem),
  plum: (x, R, c) => { brush(x, [0, -R * 0.92, R * 0.02, -R * 1.08, R * 0.1, -R * 1.2], R * 0.07, '#7A5A34'); leaf(x, R * 0.06, -R * 1.08, R * 0.5, -0.25, c.stem, '#3F5A24'); },
  fig: (x, R, c) => brush(x, [0, -R * 0.86, 0, -R * 1.06, R * 0.06, -R * 1.18], R * 0.2, c.stem),
  yuja: (x, R, c) => { brush(x, [0, -R * 0.92, 0, -R * 1.04, R * 0.03, -R * 1.1], R * 0.08, '#6B5A34'); leaf(x, R * 0.02, -R * 1.02, R * 0.52, -0.3, c.stem, '#2F5A2A'); leaf(x, -R * 0.02, -R * 1.02, R * 0.4, Math.PI + 0.35, c.stem, '#2F5A2A'); },
  pomegranate: (x, R, c) => { x.fillStyle = c.mark; x.globalAlpha = 0.95; x.beginPath(); x.moveTo(-R * 0.2, -R * 0.9); for (const [px, py] of [[-0.3, -1.2], [-0.13, -1.06], [0, -1.24], [0.13, -1.06], [0.3, -1.2], [0.2, -0.9]]) x.lineTo(px * R, py * R); x.closePath(); x.fill(); x.globalAlpha = 1; },
  pear: (x, R, c) => brush(x, [0, -R * 0.9, -R * 0.02, -R * 1.08, R * 0.14, -R * 1.24], R * 0.075, c.stem),
  melon: (x, R, c) => brush(x, [0, -R * 0.92, 0, -R * 1.04, R * 0.05, -R * 1.12], R * 0.12, c.stem),
  watermelon: (x, R, c) => { brush(x, [0, -R * 0.93, 0, -R * 1.05, -R * 0.08, -R * 1.12], R * 0.07, c.stem); brush(x, [R * 0.01, -R * 1.02, R * 0.32, -R * 1.22, R * 0.24, -R * 1.02], R * 0.03, c.stem); },
};

function paintFruit(lv, px) { // px = 논리 1px을 몇 화소로 그릴지. 반환값은 과일이 가운데 놓인 정사각 canvas
  const f = FRUITS[lv - 1], c = f.color, R = f.r * px, size = Math.ceil(R * 2 * SPRITE_PAD);
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), rnd = mulberry32(lv * 977);
  ctx.translate(size / 2, size / 2);
  STEM[f.id](ctx, R, c);
  ctx.save();
  blobPath(ctx, 0, 0, R, rnd); ctx.fillStyle = '#FFFDF6'; ctx.fill(); ctx.clip(); // 종이색을 먼저 깐다
  const g = ctx.createRadialGradient(-R * 0.34, -R * 0.4, R * 0.05, 0, 0, R * 1.04);
  g.addColorStop(0, c.hi); g.addColorStop(0.5, c.body); g.addColorStop(0.88, c.body); g.addColorStop(1, c.low);
  dab(ctx, 0, 0, R * 1.05, R * 1.05, 0, g, 0.88);
  ctx.globalCompositeOperation = 'multiply'; // 겹쳐 칠한 자국
  for (let i = 0; i < 7; i++) { const a = rnd() * TAU; dab(ctx, Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * (0.3 + rnd() * 0.4), R * (0.25 + rnd() * 0.3), rnd() * 3, c.body, 0.16); }
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 3; i++) { // 물이 되밀린 자국: 안은 옅고 테두리만 진하다
    const a = rnd() * TAU, bx = Math.cos(a) * R * 0.6, by = Math.sin(a) * R * 0.6, br = R * (0.22 + rnd() * 0.2);
    blobPath(ctx, bx, by, br, rnd, 6); ctx.globalAlpha = 0.2; ctx.fillStyle = c.hi; ctx.fill(); ctx.globalAlpha = 0.16; ctx.strokeStyle = c.low; ctx.lineWidth = R * 0.02; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  DECOR[f.id](ctx, R, c, rnd);
  ctx.strokeStyle = c.low; // 물감이 가장자리에 고여 진해진다
  for (const [w, al] of [[0.3, 0.07], [0.17, 0.1], [0.08, 0.2], [0.035, 0.5]]) { ctx.globalAlpha = al; ctx.lineWidth = R * w; blobPath(ctx, 0, 0, R, mulberry32(lv * 977), 1); ctx.stroke(); }
  for (let i = 0; i < 70; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R; dab(ctx, Math.cos(a) * d, Math.sin(a) * d, R * 0.012, R * 0.012, 0, c.low, 0.14); }
  ctx.save(); ctx.translate(-R * 0.44, -R * 0.5); ctx.rotate(-0.74); ctx.scale(1, 0.44); // 칠하지 않고 남긴 종이
  ctx.fillStyle = '#FFFDF6';
  for (const [k, al] of [[0.33, 0.22], [0.26, 0.4], [0.17, 0.35]]) { blobPath(ctx, 0, 0, R * k, rnd, 9); ctx.globalAlpha = al; ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.restore();
  return cv;
}

/* 표정: idle, fall, happy, worry, squint. look = 붓이 있는 쪽 (-1~1) */
function drawFace(ctx, f, r, mood, look, blink, t) {
  const ink = f.color.face, dark = ink !== '#2A2D3A', eyeX = r * 0.31, eyeY = r * 0.02, er = Math.max(r * 0.135, 2), pup = '#23252F';
  const lw = Math.max(r * 0.055, 1.1), stroke = (w) => { ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineCap = 'round'; };
  dab(ctx, -r * 0.5, r * 0.24, r * 0.13, r * 0.08, 0, '#FF7F73', dark ? 0.42 : 0.36); // 번진 물감 볼
  dab(ctx, r * 0.5, r * 0.24, r * 0.13, r * 0.08, 0, '#FF7F73', dark ? 0.42 : 0.36);
  for (const s of [-1, 1]) {
    const x = s * eyeX;
    if (mood === 'happy' || blink || mood === 'squint') {
      stroke(lw * 1.25); ctx.beginPath();
      if (mood === 'happy') ctx.arc(x, eyeY + er * 0.55, er * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      else if (mood === 'squint') { ctx.moveTo(x - er * 0.8 * s, eyeY - er * 0.6); ctx.lineTo(x + er * 0.6 * s, eyeY); ctx.lineTo(x - er * 0.8 * s, eyeY + er * 0.6); }
      else { ctx.moveTo(x - er * 0.8, eyeY); ctx.lineTo(x + er * 0.8, eyeY); }
      ctx.stroke(); continue;
    }
    const big = mood === 'fall' || mood === 'worry' ? 1.18 : 1;
    dab(ctx, x, eyeY, er * big, er * 1.12 * big, 0, '#FFFFFF', 0.96); // 흰 물감 점
    dab(ctx, x + look * er * 0.36, eyeY + (mood === 'fall' ? er * 0.3 : -er * 0.12), er * (mood === 'fall' ? 0.46 : 0.6), er * (mood === 'fall' ? 0.5 : 0.66), 0, pup, 1); // 먹 점
    if (mood === 'worry') { stroke(lw); ctx.beginPath(); ctx.moveTo(x - er * s * 1.0, eyeY - er * 2.0); ctx.lineTo(x + er * s * 1.0, eyeY - er * 1.45); ctx.stroke(); }
  }
  const my = r * 0.3; stroke(lw * 1.1); ctx.beginPath();
  if (mood === 'happy') { ctx.fillStyle = ink; ctx.moveTo(-r * 0.15, my - r * 0.03); ctx.quadraticCurveTo(0, my + r * 0.26, r * 0.15, my - r * 0.03); ctx.closePath(); ctx.fill(); }
  else if (mood === 'fall') { ctx.ellipse(0, my + r * 0.04, r * 0.06, r * 0.08, 0, 0, TAU); ctx.stroke(); }
  else if (mood === 'worry') { ctx.moveTo(-r * 0.14, my + r * 0.05); ctx.quadraticCurveTo(-r * 0.07, my - r * 0.05, 0, my + r * 0.04); ctx.quadraticCurveTo(r * 0.07, my + r * 0.12, r * 0.14, my + r * 0.02); ctx.stroke(); }
  else { ctx.moveTo(-r * 0.11, my); ctx.quadraticCurveTo(r * 0.01, my + r * 0.12, r * 0.12, my - r * 0.01); ctx.stroke(); }
  if (mood === 'worry') { const d = (t * 0.9) % 1; dab(ctx, r * 0.66, -r * 0.3 + d * r * 0.26, r * 0.06, r * 0.085, 0, '#8FC7E8', 0.9 * (1 - d * 0.6)); } // 식은땀
}

// 과일 하나. sq = 눌림 정도(-0.2~0.2), sa = 닿은 쪽(그 자리는 움직이지 않는다). 얼굴은 최대 24도까지만 기운다
function drawFruit(ctx, sprites, lv, x, y, r, a, { mood = 'idle', look = 0, blink = false, sq = 0, sa = Math.PI / 2, t = 0, pop = 1 } = {}) {
  const f = FRUITS[lv - 1], k = r / f.r * pop, d = f.r * 2 * SPRITE_PAD * k;
  ctx.save(); ctx.translate(x, y);
  if (sq) { ctx.rotate(sa); ctx.translate(sq * r, 0); ctx.scale(1 - sq, 1 + sq * 0.8); ctx.rotate(-sa); }
  ctx.save(); ctx.rotate(a); ctx.drawImage(sprites[lv], -d / 2, -d / 2, d, d); ctx.restore();
  ctx.rotate(0.42 * Math.sin(a)); drawFace(ctx, f, r * pop, mood, look, blink, t);
  ctx.restore();
}

// 아직 만들지 못한 과일의 옅은 실루엣. 도감, 진화 바, 목록이 같이 쓴다
function drawGhost(ctx, sprites, lv, x, y, r, paper) {
  const d = r * 2 * SPRITE_PAD; dab(ctx, x, y, r * 0.97, r * 0.97, 0, paper, 0.9);
  ctx.globalAlpha = 0.42; ctx.drawImage(sprites[lv], x - d / 2, y - d / 2, d, d); ctx.globalAlpha = 1;
}

// 종이에 번지는 물감. 종이에 찍을 때(cut)는 먼저 있던 물감을 밀어낸 뒤 칠한다. 그냥 겹치면 곧 흙빛이 된다.
// 번지는 도중에는 화면에만 q(0~1) 크기로 그린다
function bloom(g, x, y, r, color, rnd, strength = 1, q = 1, cut = true) {
  blobPath(g, x, y, r * q, rnd, 7);
  if (cut) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.45; g.fill(); g.globalCompositeOperation = 'source-over'; }
  g.fillStyle = color; g.globalAlpha = 0.17 * strength; g.fill();
  g.strokeStyle = color; g.lineWidth = Math.max(1, r * 0.035); g.globalAlpha = 0.2 * strength; g.stroke(); // 가장자리에 고인 물감
  for (const [k, al] of [[0.76, 0.1], [0.48, 0.08]]) { g.globalAlpha = al * strength; blobPath(g, x + (rnd() - 0.5) * r * 0.3, y + (rnd() - 0.5) * r * 0.3, r * k * q, rnd, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = r * (1.05 + rnd() * 0.75) * q, s = r * (0.02 + rnd() * 0.055); dab(g, x + Math.cos(a) * d, y + Math.sin(a) * d, s, s, 0, color, 0.3 * strength); }
  g.globalAlpha = 1;
}
const stampBloom = (layer, ...a) => bloom(layer.getContext('2d'), ...a); // layer는 상자와 같은 크기이고 한 판 내내 쌓인다
