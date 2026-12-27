// 무쇠 틀, 불, 김, 붕어빵을 한 장의 canvas에 그린다. 시각을 넣으면 언제나 같은 그림이 나오고, 결과가 나오기 전의 그림은 결과를 모른다
const PW = 304, PH = 176, OPEN = 1.9; // 틀 한 짝의 크기와 뚜껑이 열린 각도
const S = { n: 0, burnt: null, strong: 0, night: 0, calm: 0, fi: 0, px: 2, H: 264, t: 0, bake: 0, seed: 1, after: null, look: [0, 0], sky: 0, split: 0, seen: null };
const wait = n => n >= 8 ? 900 : 600; // 누르고 결과가 나올 때까지
const ease = t => 1 - (1 - t) ** 3, easeIn = t => t * t * t, bump = t => Math.sin(Math.PI * t);
const lerp = (a, b, t) => a + (b - a) * t, rnd = (i, k = 0) => GRAIN[(i * 97 + k * 31 + S.seed * 13) & 4095];
// 단계마다 쉬는 동안의 틀: [크기, 아래로, 진하기], 밤하늘의 진하기
const REST = n => n === 13 ? [.34, 76, 1, 1] : n === 14 ? [.4, 150, 0, 1] : n === 12 ? [.86, 16, 1, 0] : [1, 0, 1, 0];

let iron = null;
RAMP.stone = ramp([[0, '#D9D6CE'], [.5, '#A9A59B'], [1, '#6F6B63']]); RAMP.dish = ramp([[0, '#FFFFFF'], [.5, '#F3EFE6'], [1, '#D6CFC0']]); RAMP.dishN = ramp([[0, '#E9E5DC'], [.5, '#D3CEC3'], [1, '#A8A296']]);
// 무쇠 판. 안쪽에는 붕어빵 자리가 파여 있고 바깥쪽은 밋밋하다
function plate(inside, px) {
  const ramp = S.night ? 'ironN' : 'iron', at = { x: PW / 2, y: PH / 2, k: .64, r: 0, cx: 206, cy: 148 }, rect = (k, d, r) => { k.beginPath(); roundBox(k, d, d, PW - d * 2, PH - d * 2, r); };
  const v = makeCanvas(PW * px, PH * px), c = v.getContext('2d'); c.scale(px, px); c.px = px; c.night = S.night;
  add(c, [0, 0, PW, PH], FREE, { ramp, round: 4, puff: 9, emboss: 5, brown: .46, blot: .16, edge: -.1, gloss: .3, toast: .25, pore: .25, shape: k => { rect(k, 2, 17); k.fill(); }, lines: k => {
    k.strokeStyle = '#c0c0c0'; k.lineWidth = 6; rect(k, 9, 12); k.stroke();
    if (!inside) { sit(k, at, q => { q.strokeStyle = '#cccccc'; q.lineWidth = 11; q.stroke(p2(BODY)); }); k.strokeStyle = '#ababab'; k.lineWidth = 7; for (const x of [34, PW - 34]) { k.beginPath(); k.moveTo(x, 28); k.lineTo(x, PH - 28); k.stroke(); } }
  } });
  if (inside) add(c, [0, 0, PW, PH], at, { ramp, sink: 1, round: 8, puff: 24, emboss: -6, brown: .8, blot: .12, edge: .1, gloss: .2, toast: .2, shape: k => { k.fill(p2(BODY)); k.lineWidth = 11; k.stroke(p2(BODY)); }, lines: fishLines });
  return v;
}
// 손잡이. 앱 이름을 새긴다
function handle(px) {
  const v = makeCanvas(150 * px, 38 * px), c = v.getContext('2d'), name = (k, dy) => { k.font = '900 16px Pretendard, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('스무 번만 굽자', 75, 20 + dy); }; c.scale(px, px); c.px = px; c.night = S.night;
  add(c, [0, 0, 150, 38], FREE, { ramp: S.night ? 'ironN' : 'iron', round: 4, puff: 9, emboss: 4, soft: .4, brown: .3, blot: .1, edge: -.1, gloss: .4, pore: .2, shape: k => { k.beginPath(); roundBox(k, 4, -12, 142, 47, 13); k.fill(); }, lines: k => { k.fillStyle = '#202020'; name(k, 0); } });
  c.fillStyle = S.night ? '#F6EBD6' : '#F4E8D0'; name(c, .8); return v;
}
function prepare(px) {
  const u = Math.min(1.8, px), key = [u.toFixed(3), +!!S.night].join(); if (!iron || iron.key !== key) { const a = plate(1, u), half = (v, h) => { const o = makeCanvas(v.width, h), k = o.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(v, 0, 0, v.width, h); return o; }; iron = { key, px: u, in: a, low: half(half(a, a.height * .62), a.height * .36), out: null }; }
  if (iron.grip !== px) { iron.grip = px; iron.handle = handle(px); } return iron;
}
const back = () => iron.out = iron.out || plate(0, iron.px); // 뚜껑의 바깥쪽은 처음 닫을 때 쓴다
// 김 한 뭉치: 가장자리가 흐트러진 구름. 색 셋에 모양 셋
function puffs() { return [[255, 253, 247], [226, 230, 244], [44, 38, 35]].map(([r, g, b], j) => [0, 1, 2, 3].map(m => { const v = makeCanvas(112, 112), k = v.getContext('2d'), d = k.createImageData(112, 112), z = j * 9 + m * 21; for (let y = 0; y < 112; y++) for (let x = 0; x < 112; x++) { const u = (x - 56) / 56, w = (y - 56) / 56, q = Math.hypot(u, w), n = m === 3 ? (noise(x / 26 + z, y / 26) - .5) * .5 : (noise(x / 17 + z, y / 17 + m) - .5) * .8 + (noise(x / 7 + z, y / 7 + 7) - .5) * .4, a = clamp(1.12 - q * 1.25 + n * (.35 + q)) * clamp((1 - q) * 2.6), i = (y * 112 + x) * 4; d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = a * a * (3 - 2 * a) * 225; } k.putImageData(d, 0, 0); return v; })); }
let clouds = null;
const puff = (c, x, y, r, a, dark, i = 0, soft) => { if (a <= 0) return; clouds = clouds || puffs(); c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.rotate(i * 1.7); c.drawImage(clouds[dark ? 2 : S.night || S.sky > .5 ? 1 : 0][soft ? 3 : i % 3], -r, -r, r * 2, r * 2); c.restore(); };
// 가늘게 꼬이며 피어오르는 김 한 줄기
function wisp(c, x, y, h, i, a) { const t = S.calm ? 0 : S.t; for (let j = 0; j < 22; j++) { const u = j / 21, fade = Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)) * (1 - u * .35); puff(c, x + Math.sin(u * 6.2 - t / 620 + i * 2.2) * (3 + 13 * u), y - u * h, 5 + 9 * u, a * fade, 0, j, 1); } }
// 화면을 덮는 김. a가 1이면 틀이 거의 가려진다
function fog(c, cx, my, a, up, wide) { const g = c.createRadialGradient(cx, my, 30, cx, my, 215 + wide * 40), v = S.night || S.sky > .5 ? '222,226,240' : '255,252,245'; g.addColorStop(0, `rgba(${v},${.9 * a})`); g.addColorStop(.6, `rgba(${v},${.72 * a})`); g.addColorStop(1, `rgba(${v},0)`); c.fillStyle = g; c.fillRect(0, 0, cx * 2, my + 130); for (let i = 0; i < 22; i++) { const k = pick(i + 3), z = pick(i + 33); puff(c, cx + (k - .5) * (300 + wide * 130), my - 6 + (z - .5) * (190 + wide * 60) - up * 46, 46 + 34 * pick(i + 63) + 24 * wide, a * .9, 0, i); } }

// 경첩을 축으로 도는 뚜껑. a가 0이면 닫힘. 점 한 줄마다 너비를 달리해 먼 쪽이 넓어 보이게 한다
let leaf = null;
function lid(c, x, y, a) {
  const k = Math.cos(a), lift = Math.sin(a), u = iron.px, h = Math.max(1, Math.round(PH * Math.abs(k) * u / (a === OPEN ? 1 : 2))), key = [iron.key, a.toFixed(3)].join(), W = PW * 1.2, wide = t => PW * (1 + .19 * lift * t), end = y + PH * k, X = x + PW / 2;
  if (!leaf || leaf.key !== key) { const img = k > 0 ? back() : k > -.6 ? iron.low : iron.in, m = 2.6 * u, sh = img.height / h, v = leaf ? leaf.v : makeCanvas(1, 1); v.width = Math.round(W * u); v.height = h; const q = v.getContext('2d'); for (let r = 0; r < h; r++) { const t = k > 0 ? (r + .5) / h : 1 - (r + .5) / h, w = (wide(t) + 1.5) * u; q.drawImage(img, m, clamp(t * img.height - sh / 2, 0, img.height - sh), img.width - m * 2, sh, (v.width - w) / 2, r, w, 1); } leaf = { key, v }; }
  const shape = () => { const w = wide(1) / 2 - 2, r = 17 * Math.min(1, Math.abs(k) + .1); c.beginPath(); c.moveTo(X, y); c.arcTo(x + PW - 2, y, X + w, end, r); c.arcTo(X + w, end, X, end, r); c.arcTo(X - w, end, x + 2, y, r); c.arcTo(x + 2, y, X, y, r); c.closePath(); };
  c.save(); shape(); c.clip(); c.drawImage(leaf.v, X - W / 2, Math.min(y, end), W, Math.abs(PH * k)); c.restore();
  if (k < .98) { const g = c.createLinearGradient(0, y, 0, end); g.addColorStop(0, `rgba(8,4,2,${.5 * lift})`); g.addColorStop(1, `rgba(8,4,2,${k < 0 ? .12 : 0})`); c.fillStyle = g; shape(); c.fill(); }
}
// 불꽃 하나. 약불은 작고 센불은 크다
function flame(c, x, y, h, i, a = 1) {
  const t = S.calm ? 0 : S.t, k = .5 + .5 * Math.sin(t / 83 + i * 2.1), m = .5 + .5 * Math.sin(t / 131 + i * 3.7), H = h * (.76 + .34 * k), w = h * .23, dx = (m - .5) * h * .34;
  const body = (s, z) => { c.beginPath(); c.moveTo(x - w * s, y); c.bezierCurveTo(x - w * 1.35 * s, y - H * z * .42, x - w * .15 * s + dx * .5, y - H * z * .5, x + dx, y - H * z); c.bezierCurveTo(x + w * .35 * s + dx * .6, y - H * z * .62, x + w * 1.4 * s, y - H * z * .4, x + w * s, y); c.quadraticCurveTo(x, y + w * .5 * s, x - w * s, y); c.fill(); };
  c.globalAlpha = a; const g = c.createLinearGradient(0, y, 0, y - H); g.addColorStop(0, '#F9A02B'); g.addColorStop(.45, '#F06A1C'); g.addColorStop(1, '#D23C12'); c.fillStyle = g; body(1, 1); c.fillStyle = '#FFB93C'; body(.58, .66); c.fillStyle = '#FFE9A0'; body(.28, .36); c.globalAlpha = 1;
}
// 소리 글자. 획을 직접 그린다
const STROKES = { 철: 'M30 5L45 10M13 21L57 18M36 20C36 32 28 42 11 51M35 28C40 38 48 45 59 49M62 31H79M81 5V54M21 63H80V77H24V94H85', 컥: 'M13 13L52 10C52 28 47 42 36 54M17 32L50 30M59 29H79M81 5V57M21 67H81L78 97', 지: 'M11 20L59 17M37 20C36 44 27 62 7 77M34 43C42 58 51 67 63 73M83 5L81 95', 글: 'M23 9H77L74 33M6 46H94M23 58H79V73H26V92H84', 치: 'M33 3L46 9M11 23L61 20M38 22C37 46 27 64 7 79M35 45C42 60 51 69 63 75M83 5L81 95', 익: 'M34 13A20 21 0 1 0 34.1 13M81 4V58M21 69H81L78 98', 톡: 'M25 8H78M25 8V38H80M25 23H74M50 40V55M8 56H92M23 69H79L76 98' };
function sound(c, word, x, y, size, rot, a = 1, shake = 0) {
  if (a <= 0) return; const light = S.night || S.sky > .5, k = size / 100, n = word.length; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
  for (const [w, col] of [[38, light ? '#171A2B' : '#FFF9EA'], [17, light ? '#FFE3A6' : '#2B1E14']]) [...word].forEach((s, i) => { c.save(); c.translate((i - n / 2) * 104 + 2, -50 + (i % 2 ? 9 : -7) + (shake ? Math.sin(S.t / 21 + i * 2) * 5 : 0)); c.rotate((i % 2 ? 1 : -1) * .05); c.lineWidth = w; c.strokeStyle = col; c.stroke(p2(STROKES[s])); c.restore(); });
  c.restore();
}

// 살아 있는 동안의 작은 움직임. wave는 그림을 세로로 잘라 물결치게 한다
function motion(n) {
  const t = S.calm || S.burnt ? 0 : S.t, q = Math.sin(t / 520), still = { dx: 0, dy: 0, r: 0 };
  if (n === 1) return { ...still, r: q * .01, dy: q };
  if (n === 5) return { ...still, r: q * .012 };
  if (n === 7) return { dx: Math.sin(t / 900) * 9, dy: q * 5, r: Math.sin(t / 700) * .03, wave: x => Math.sin(x / 46 - t / 190) * (3.5 + (x + 110) * .055) };
  if (n === 9) { const w = (t / 230) % 6.283; return { dx: -10 + Math.sin(t / 1500) * 14, dy: -Math.abs(Math.sin(w)) * 4, r: Math.sin(w) * .045 }; }
  if (n === 10) return { ...still, dy: -Math.abs(Math.sin(t / 330)) * 2.2, r: Math.sin(t / 660) * .02 };
  if (n === 11) return { ...still, wave: x => Math.sin(x / 70 - t / 480) * 4 };
  if (n === 12) return { dx: Math.sin(t / 1100) * 4, dy: q * 3, r: Math.sin(t / 1300) * .012, wave: x => Math.sin(x / 64 - t / 420) * 2.2 };
  if (n === 13) return { ...still, dy: q * 3, r: Math.sin(t / 1400) * .015 };
  return still;
}
// 단계 n을 (x, y)에 놓는다. s는 크기, 검은 윤곽(shade)도 같은 길로 그린다
const hidden = n => S.seen && !S.seen.has(n);
function putForm(c, n, x, y, s = 1, o = {}) {
  if (hidden(n) && !o.shade) { if (n === 15) return question(c, x, y, s); o = { ...o, burnt: 0, shade: '#120C09', halo: 1 }; }
  const f = form(n, S.fi, o.px || S.px, S.night || n >= 13 && n < 15, o.burnt), m = o.stiff ? { ...motion(n), dx: 0, dy: 0, r: 0 } : motion(n), img = o.shade ? shade(f, o.shade) : f.img;
  c.save(); c.translate(x + m.dx, y + m.dy); c.rotate(m.r + (o.r || 0)); c.scale(s, o.sy ? s * o.sy : s);
  if (o.burnt || o.halo) { c.shadowColor = S.night ? 'rgba(176,184,214,.7)' : 'rgba(242,230,208,.9)'; c.shadowBlur = 7 * S.px; } c.drawImage(m.wave ? bend(img, m.wave, f.px) : img, ...BOX); c.shadowBlur = 0;
  if (!o.shade) for (const [ex, ey, r, a] of f.eyes) pupil(c, ex, ey + (m.wave ? m.wave(ex) : 0), r, a, o);
  c.restore();
}
// 그림을 세로 줄로 잘라 위아래로 옮긴다
let bent = null;
function bend(img, wave, u, z = 2) {
  if (!bent || bent.width !== img.width || bent.height !== img.height) bent = makeCanvas(img.width, img.height); const k = bent.getContext('2d'); k.clearRect(0, 0, bent.width, bent.height);
  for (let x = 0; x < img.width; x += z) { const w = Math.min(z, img.width - x); k.drawImage(img, x, 0, w, img.height, x, wave(x / u + BOX[0]) * u, w, img.height); } return bent;
}
function pupil(c, x, y, r, rot, o) {
  c.save(); c.translate(x, y); if (o.burnt) { c.fillStyle = '#8E8780'; c.beginPath(); c.arc(0, 0, r * .92, 0, 7); c.fill(); c.strokeStyle = '#1B1412'; c.lineWidth = r * .24; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-r * .42, -r * .42 * s); c.lineTo(r * .42, r * .42 * s); c.stroke(); } c.restore(); return; }
  const [lx, ly] = o.stiff ? [-.25, .1] : S.look; c.fillStyle = '#1B100B'; c.beginPath(); c.arc(lx * r * .3, ly * r * .3, r * .56, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(lx * r * .3 - r * .2, ly * r * .3 - r * .22, r * .18, 0, 7); c.fill(); c.beginPath(); c.arc(lx * r * .3 + r * .2, ly * r * .3 + r * .2, r * .08, 0, 7); c.fill();
  const b = S.t % 3700, shut = o.lid ?? (S.calm || o.stiff ? 0 : b < 150 ? bump(b / 150) : 0); if (shut > .02) { c.beginPath(); c.arc(0, 0, r * 1.06, 0, 7); c.clip(); const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.15), n2 = S.night || S.sky > .5; g.addColorStop(0, n2 ? '#D9883C' : '#F0B45A'); g.addColorStop(1, n2 ? '#8E4A1A' : '#B8701F'); c.fillStyle = g; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4 * shut); c.fillStyle = '#7A4315'; c.fillRect(-r * 1.2, r * (2.4 * shut - 1.2) - r * .14, r * 2.4, r * .14); }
  c.restore();
}
function question(c, x, y, s) { c.font = `900 ${150 * s}px Pretendard, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12 * s; c.strokeStyle = '#F4E8D0'; c.strokeText('?', x, y + 6 * s); c.fillStyle = '#2B1E14'; c.fillText('?', x, y + 6 * s); }
const shades = new WeakMap();
function shade(f, col) { let v = shades.get(f); if (v) return v; v = makeCanvas(f.img.width, f.img.height); const k = v.getContext('2d'); k.drawImage(f.img, 0, 0); const d = k.getImageData(0, 0, v.width, v.height), p = d.data, rgb = hex(col); for (let i = 0; i < p.length; i += 4) { p[i] = rgb[0]; p[i + 1] = rgb[1]; p[i + 2] = rgb[2]; p[i + 3] = clamp((p[i + 3] - 150) * 4, 0, 255); } k.putImageData(d, 0, 0); if (f.n === 14) { k.scale(f.px, f.px); k.translate(-BOX[0], -BOX[1]); sit(k, seat(0, -12, .92), q => { q.fillStyle = col; q.fill(p2(BODY)); }); } shades.set(f, v); return v; }

// 밤하늘과 눈
function sky(c, W, H, a, rich) {
  if (a <= 0) return; c.save(); c.globalAlpha = a; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#171A2B'); g.addColorStop(.22, '#0E1124'); g.addColorStop(.7, '#12162C'); g.addColorStop(1, '#171A2B'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (rich) for (let i = 0; i < 46; i++) { const u = i / 46, x = W * (u * 1.2 - .1), y = H * (.86 - u * .8) + (pick(i) - .5) * 50, r = 26 + pick(i + 9) * 46, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${i % 3 ? '136,142,214' : '236,196,150'},.075)`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < (rich ? 190 : 80); i++) { const x = pick(i + 50) * W, y = pick(i + 300) * H * (rich ? 1 : .86), k = S.calm ? .7 : .55 + .45 * Math.sin(S.t / (500 + i * 13) + i); c.globalAlpha = a * k * (.35 + pick(i + 77) * .6) * (y > H - 40 ? (H - y) / 40 : 1); c.fillStyle = i % 7 ? '#FFFFFF' : '#FFE3B0'; const r = .5 + pick(i + 500) * (rich ? 1.15 : .8); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.restore();
}
function snow(c, W, H, n = 20) { if (S.calm) return; const dark = S.night || S.sky > .5; c.fillStyle = dark ? '#E8ECFA' : '#FFFFFF'; for (let i = 0; i < n; i++) { const v = .012 + pick(i + 20) * .016, y = (pick(i) * H * 1.3 + S.t * v) % (H + 20) - 10, x = (pick(i + 40) * W + Math.sin(S.t / 1300 + i * 2) * 12 + W) % W, r = (dark ? .9 : 1.5) + pick(i + 60) * (dark ? 1.5 : 2.1), a = (dark ? .35 : .6) + pick(i + 8) * .4, z = clamp((H - 24 - y) / 40); c.globalAlpha = a * z * .45; c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.fill(); c.globalAlpha = a * z; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.globalAlpha = 1; }

// 작은 묘비. 단계, 고른 불, 탈 확률만 새긴다
const stones = new Map();
function stone(b, px) {
  const key = [b.n, b.strong, b.pct, px, +!!S.night].join(); if (stones.has(key)) return stones.get(key); const v = makeCanvas(112 * px, 124 * px), c = v.getContext('2d'); c.scale(px, px); c.px = px; c.night = S.night;
  add(c, [0, 0, 112, 124], FREE, { ramp: 'stone', round: 4, puff: 10, emboss: 5, soft: .5, brown: S.night ? .62 : .5, blot: .24, edge: .06, gloss: .06, pore: .7, shadow: [.5, .5, .54], shape: k => k.fill(p2('M9 124V54C9 16 32 5 56 5C80 5 103 16 103 54V124Z')), lines: k => { k.strokeStyle = '#4c4c4c'; k.lineWidth = 2.6; k.stroke(p2('M17 124V56C17 24 36 13 56 13C76 13 95 24 95 56V124')); } });
  c.fillStyle = '#26211E'; c.textAlign = 'center'; c.textBaseline = 'middle'; const T = (s, y, w, z) => { c.font = `${w} ${z}px Pretendard, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif`; c.fillText(s, 56, y); };
  T('+' + b.n, 40, 900, 32); T(b.strong ? '센불' : '약불', 67, 800, 15); T(`탈 확률 ${b.pct}%`, 87, 700, 13); stones.set(key, v); return v;
}
function tomb(c, x, y, up, b) { if (up <= 0) return; c.save(); c.beginPath(); c.rect(x - 70, y - 130, 140, 134); c.clip(); c.drawImage(stone(b, S.px), x - 53, y - 117 * up + 3, 106, 117); c.restore(); c.fillStyle = S.night ? '#C9D0E6' : '#FFFFFF'; c.globalAlpha = up; c.beginPath(); c.moveTo(x - 62, y + 5); c.bezierCurveTo(x - 50, y - 8, x - 34, y - 9, x - 20, y - 3); c.bezierCurveTo(x - 6, y - 11, x + 16, y - 11, x + 30, y - 4); c.bezierCurveTo(x + 44, y - 9, x + 56, y - 4, x + 62, y + 5); c.closePath(); c.fill(); c.globalAlpha = 1; }

// +15: 겉은 +2와 똑같다. 반으로 갈라진 두 쪽과 그 안의 작은 붕어
const CUT = 'M206 -20L198 30L214 62L200 96L212 128L198 160L213 194L200 226L210 262L206 320';
const TAILFIN = 'M306 114C322 95 348 70 379 58C386 62 376 98 372 122C369 142 370 164 374 186C378 208 388 234 380 239C350 229 324 206 306 187C296 164 296 138 306 114Z'; // 작은 붕어의 꼬리
let halves = null;
function split(px) {
  const key = [px, S.fi, +!!S.night].join(); if (halves && halves.key === key) return halves; const at = seat(), part = left => { const c = sheet(px); c.night = S.night; c.fi = S.fi; fish(c, at); sit(c, at, k => { k.globalCompositeOperation = 'destination-out'; k.fill(p2(CUT + (left ? 'L460 320L460 -20Z' : 'L-60 320L-60 -20Z'))); });
    const x = left ? 203 : 209, e = (rx, ry) => { const q = new Path2D(); q.ellipse(x, 139, rx, ry, 0, 0, 7); return q; }; add(c, around(at), at, { round: 3, puff: 8, brown: .17, blot: .3, edge: -.24, pore: 1.4, gloss: .04, drop: .3, shape: k => k.fill(e(21, 97)), lines: k => { for (let i = 0; i < 70; i++) { k.fillStyle = i % 2 ? '#cacaca' : '#444'; k.beginPath(); k.arc(x - 20 + pick(i) * 40, 44 + pick(i + 60) * 190, 1.6 + pick(i + 9) * 3, 0, 7); k.fill(); } } });
    if (FILLS[S.fi][3] !== 'wind') add(c, around(at), at, { round: 5, puff: 10, gloss: .4, drop: .3, shape: k => k.fill(e(12, 62)), paint: k => { k.fillStyle = FILLS[S.fi][1]; k.fillRect(100, 0, 220, 300); k.fillStyle = FILLS[S.fi][2]; for (let i = 0; i < 12; i++) { k.beginPath(); k.arc(x - 12 + pick(i) * 24, 82 + pick(i + 5) * 110, 4, 0, 7); k.fill(); } } }); return c.canvas; };
  const b = sheet(px); b.night = 0; const bs = { x: 0, y: 0, k: .2, r: -.06, cx: 206, cy: 148 }; add(b, [-60, -50, 120, 100], bs, { ...GOLD, emboss: 9, puff: 30, gloss: 1, drop: .6, shadow: [.4, .42, .4], lines: k => fishLines(k, { noEye: 1 }), paint: k => { const g = k.createLinearGradient(0, 30, 0, 250); g.addColorStop(0, '#4F5B34'); g.addColorStop(.4, '#A08F4C'); g.addColorStop(.72, '#E9D9A6'); g.addColorStop(1, '#F6EED6'); k.fillStyle = g; k.fillRect(0, 0, 400, 300); k.fillStyle = 'rgba(122,82,40,.7)'; k.fill(p2(TAILFIN)); k.fill(p2(FIN)); } });
  return halves = { key, px, L: part(1), R: part(0), baby: b.canvas };
}
function putSplit(c, x, y, s, q, px = S.px) {
  if (q <= 0) return putForm(c, 15, x, y, s, { px }); const h = split(px), g = ease(q); c.save(); c.translate(x, y); c.scale(s, s);
  for (const d of [-1, 1]) { c.save(); c.translate(d * 38 * g, 5 * g); c.rotate(d * .07 * g); c.drawImage(d < 0 ? h.L : h.R, ...BOX); c.restore(); }
  const up = ease(seg(q, .45, 1)), by = 10 - 6 * up; if (up > 0) { c.globalAlpha = up; c.save(); c.translate(2, by); c.scale(.7 + .3 * up, .7 + .3 * up); c.drawImage(h.baby, ...BOX); const [ex, ey] = onSeat({ x: 0, y: 0, k: .2, r: -.06, cx: 206, cy: 148 }, ...EYE); c.fillStyle = '#D9A640'; c.beginPath(); c.arc(ex, ey, 4.6, 0, 7); c.fill(); c.fillStyle = '#120D0A'; c.beginPath(); c.arc(ex, ey, 3, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 1, ey - 1.1, 1, 0, 7); c.fill(); const b = S.t % 2600; if (!S.calm && b < 260) { c.fillStyle = '#6F6A3C'; c.beginPath(); c.arc(ex, ey, 5, 0, 7); c.fill(); c.strokeStyle = '#2A2714'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex - 4, ey); c.quadraticCurveTo(ex, ey + 2, ex + 4, ey); c.stroke(); } c.restore(); c.globalAlpha = 1; }
  c.restore();
}

const FLOATS = n => n >= 7 && n !== 8 && n < 15;
// 굽는 화면 한 장면. W×H는 장면 칸이다
function drawScene(c, W, H) {
  const A = S.after, p = S.bake ? clamp(S.bake / wait(S.n)) : 0, q = A ? clamp(A.t / A.len) : 1, cx = W / 2, my = H - 118, now = S.burnt ? 0 : S.n, t = S.calm ? 0 : S.t;
  const R = REST(now), F = A && A.kind === 'up' ? REST(A.from) : R, in1 = p ? ease(seg(p, 0, .15)) : A && A.kind !== 'burn' ? 1 - ease(q) : 0, mold = [lerp(R[0], 1, in1), lerp(R[1], 0, in1), Math.max(lerp(R[2], 1, in1), 0)];
  S.sky = p ? R[3] : A && A.kind === 'up' ? lerp(F[3], R[3], ease(q)) : A && A.kind === 'burn' ? lerp(REST(S.burnt.n)[3], 0, ease(seg(q, 0, .4))) : R[3];
  const big = S.strong && p > 0 ? ease(seg(p, 0, .3)) : 0, hit = p > .18 && p < .32 ? 1 - seg(p, .18, .32) : 0, siz = !S.calm && p > .44 && p < .88 ? 1.1 : 0;
  c.clearRect(0, 0, W, H); sky(c, W, H, S.sky, now === 14); snow(c, W, H);
  c.save(); c.translate(Math.sin(t / 8.3) * siz, Math.cos(t / 10.7) * siz + (S.calm ? 0 : hit * 5 * Math.cos(p * 150)));
  // 틀과 불
  if (mold[2] > 0) {
    c.save(); c.globalAlpha = mold[2]; c.translate(cx, my + mold[1]); c.scale(mold[0], mold[0]);
    const gl = c.createRadialGradient(0, 74, 10, 0, 70, 210 + 50 * big); gl.addColorStop(0, `rgba(250,140,40,${(S.night || S.sky > .5 ? .5 : .3) + .22 * big})`); gl.addColorStop(1, 'rgba(250,140,40,0)'); c.fillStyle = gl; c.fillRect(-cx - 40, -170, W + 80, 330);
    const fh = 34 + 42 * big; for (let i = 0; i < 21; i++) flame(c, -PW / 2 - 2 + i * (PW + 4) / 20, PH / 2 + 17 - (i % 2) * 4, fh * (.7 + .6 * pick(i + 3)) * (i < 1 || i > 19 ? 1.25 : 1), i, mold[2]);
    c.globalAlpha = mold[2]; c.fillStyle = S.night ? '#1C1D28' : '#2B2522'; c.beginPath(); roundBox(c, -PW / 2 - 12, PH / 2 + 15, PW + 24, 8, 4); c.fill(); c.fillStyle = S.night ? '#4A4D61' : '#5D534E'; c.beginPath(); roundBox(c, -PW / 2 - 10, PH / 2 + 15, PW + 20, 2.4, 1.2); c.fill();
    c.globalAlpha = mold[2]; c.drawImage(iron.handle, -75, PH / 2 - 7, 150, 38);
    const f = seg(p, .26, .44), flip = f > 0 && f < 1 ? Math.max(.05, Math.abs(Math.cos(f * Math.PI))) : 1; c.scale(1, flip);
    c.drawImage(iron.in, -PW / 2, -PH / 2, PW, PH);
    const a = p ? p < .18 ? OPEN * (1 - easeIn(seg(p, .02, .18))) : OPEN * ease(seg(p, .87, 1)) : OPEN;
    if (!p && now !== 13) lid(c, -PW / 2, -PH / 2 + 1, a); if (p < .18) inMold(c, now, p, q, A); if (p) lid(c, -PW / 2, -PH / 2 + 1, a); c.restore();
    if (big > .2) { c.save(); c.translate(cx, my); for (let i = 0; i < 6; i++) flame(c, (i < 3 ? -1 : 1) * (96 + (i % 3) * 25), PH / 2 + 17, 34 * big * (.8 + .5 * pick(i + 40)), i + 30, .85); c.restore(); }
  }
  // 틀 밖으로 나온 붕어빵
  if (!S.burnt && !p && FLOATS(now)) shown(c, now, cx, my, q, A);
  // 김. 자리와 양은 단계와 차례에만 달려 있어서 결과를 알려 주지 않는다
  if (!S.calm) {
    if (p > .36) for (let i = 0; i < 12; i++) { const u = (seg(p, .36, 1) * 1.5 + i / 12) % 1; puff(c, cx - 140 + rnd(i, 5) * 280, my - 60 + rnd(i, 6) * 130 - u * 80, 18 + u * 42, .8 * (1 - u), 0, i); }
    if (p > .78) { const u = seg(p, .78, .97); fog(c, cx, my, ease(u), 0, 0); }
    if (A && !p && q < 1) { const u = A.kind === 'burn' ? seg(q, 0, .3) : seg(A.t, 0, 240); if (u < 1 && A.kind !== 'pour') fog(c, cx, my, (1 - u) ** 1.7, u, u); }
    if (!p && !A && !S.burnt && now < 13) for (let i = 0; i < 3; i++) wisp(c, cx - 74 + i * 72, my - 46 - (i % 2) * 14, 86 + (i % 2) * 14, i, .3 + .1 * Math.sin(t / 900 + i * 2));
  }
  c.restore();
  if (p > .17 && p < .42) sound(c, '철컥', cx + 84, my - 74, 50, .1, S.calm ? 1 : 1 - seg(p, .36, .42));
  if (p > .45 && p < .93) sound(c, '지글지글', cx - 4, my - 6, 46, -.05, 1 - seg(p, .87, .93), 1);
  if (A && A.kind === 'pour' && !S.calm && q < .8) sound(c, '톡', cx + 118, my + 34, 46, .12, 1 - seg(q, .6, .8));
  if (S.burnt) burned(c, cx, my, H, q, A);
}
function inMold(c, now, p, q, A) {
  const drop = p ? 1 - .45 * ease(seg(p, 0, .15)) : 1;
  if (S.burnt) { if (!p) return; const u = seg(p, 0, .1); if (u < 1) { c.globalAlpha = 1 - u; putForm(c, S.burnt.n, -30, u * 40, 1 - u * .3, { burnt: 1 }); c.globalAlpha = 1; } c.save(); c.beginPath(); c.arc(-60, 0, 240 * ease(seg(p, .02, .12)), 0, 7); c.clip(); putForm(c, 0, 0, 0); c.restore(); return; }
  if (A && A.kind === 'pour') { const u = seg(q, 0, .45); if (u < 1 && A.from) { c.globalAlpha = 1 - easeIn(u); putForm(c, A.from, 120 * ease(u), 20 + 60 * u - 50 * bump(u), 1 - .72 * ease(u)); c.globalAlpha = 1; } c.save(); c.beginPath(); c.arc(-50, 0, 240 * ease(seg(q, .35, 1)), 0, 7); c.clip(); putForm(c, 0, 0, 0); c.restore(); return; }
  if (FLOATS(now)) { if (p) { c.globalAlpha *= 1 - .9 * seg(p, .07, .16); putForm(c, now, 0, 0, drop); } return; }
  shown(c, now, 0, 0, q, A);
}
// 결과가 막 나왔을 때의 튀어 오름. 센불로 두 단계를 오르면 가운데 모습이 0.25초 스친다
function shown(c, n, x, y, q, A) {
  if (!A || A.kind !== 'up') { if (n === 15 && !hidden(15)) return putSplit(c, x, y, 1, S.calm ? 1 : seg(S.t - S.split, 1100, 1800)); return putForm(c, n, x, y); }
  const mid = A.mid != null && A.t < 250, u = mid ? A.t / 250 : A.mid != null ? seg(A.t, 250, A.len) : q, s = S.calm ? 1 : mid ? lerp(.86, 1, ease(u)) : lerp(.8, 1, ease(seg(u, 0, .45))) + .12 * bump(seg(u, .2, 1)); if (mid) return putForm(c, A.mid, x, y, s);
  putForm(c, n, x, y - 12 * bump(u) * (S.calm ? 0 : 1), s, { lid: n === 6 ? 1 - seg(u, .5, .85) : undefined });
  if (!S.calm) for (let i = 0; i < 14; i++) { const a = i * .449 + .2, d = 60 + 90 * ease(u); c.globalAlpha = 1 - u; c.fillStyle = i % 3 ? '#C97A22' : '#8A4A14'; c.beginPath(); c.ellipse(x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * .8 + 26 * u * u, 2.6, 1.8, a * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
}
function burned(c, cx, my, H, q, A) {
  const on = A && A.kind === 'burn' && !S.calm, u = on ? seg(q, .04, .22) : 1, b = S.burnt; if (S.bake) return; const x = cx - ({ 11: 0, 13: 12 }[b.n] ?? 30), y = my + (b.n === 12 ? -3 : 3);
  putForm(c, b.n, x, y - 26 * (1 - easeIn(u)), b.n === 13 ? .93 : 1, { burnt: 1, r: .02 }); tomb(c, cx + 110, my + 102, on ? Math.min(1, ease(seg(q, .32, .62)) + .06 * bump(seg(q, .55, .75))) : 1, b);
  if (S.calm) return; for (let i = 0; i < (on ? 12 : 3); i++) { const k = on ? (q * 1.3 + i / 12) % 1 : (S.t / 3800 + i / 3) % 1; puff(c, x - 90 + rnd(i, 7) * 190 + Math.sin(k * 5 + i) * 8, y - 4 - k * 116, 15 + 32 * k, (on ? .85 * (1 - seg(q, .6, 1) * .7) : .3) * bump(Math.min(1, k * 1.1)), 1, i); }
  if (on && q < .62) sound(c, '치익', cx - 40, my - 100, 50, -.1, 1 - seg(q, .48, .62), 1); // 엑스 표 눈을 가리지 않게 위에
}
// 접시에 담은 모습. shade면 아직 못 본 모습이라 검은 윤곽만 나온다
let dishes = null;
function drawDish(c, W, H, o = {}) {
  const px = o.px || S.px, key = [px, +!!S.night].join(), n = S.n, cx = W / 2, cy = H / 2 + 2, r = Math.min(W * .46, H * .47), sk = REST(n)[3]; S.sky = sk;
  if (!dishes || dishes.key !== key) { const v = makeCanvas(260 * px, 260 * px), k = v.getContext('2d'); k.scale(px, px); k.px = px; k.night = 0; add(k, [0, 0, 260, 260], FREE, { ramp: S.night ? 'dishN' : 'dish', round: 5, puff: 9, emboss: 5, soft: 2, brown: .22, blot: .04, edge: .1, gloss: .5, toast: .5, pore: 0, shadow: [.7, .66, .62], shape: q => { q.beginPath(); q.arc(130, 130, 124, 0, 7); q.fill(); }, lines: q => { q.strokeStyle = '#4a4a4a'; q.lineWidth = 5; q.beginPath(); q.arc(130, 130, 92, 0, 7); q.stroke(); q.strokeStyle = '#c4c4c4'; q.lineWidth = 4; q.beginPath(); q.arc(130, 130, 98, 0, 7); q.stroke(); } }); k.strokeStyle = S.night ? '#6E8FB0' : '#5B7F97'; k.lineWidth = 2; k.globalAlpha = .75; k.beginPath(); k.arc(130, 130, 112, 0, 7); k.stroke(); dishes = { key, v }; }
  if (!o.bare) { c.clearRect(0, 0, W, H); sky(c, W, H, sk, 0); snow(c, W, H, 12); } const s = r / 124; c.save(); c.shadowColor = 'rgba(30,14,4,.4)'; c.shadowBlur = 16 * px; c.shadowOffsetY = 7 * px; c.drawImage(dishes.v, cx - 130 * s, cy - 130 * s, 260 * s, 260 * s); c.restore();
  if (n === 14 && !o.shade) { c.save(); c.beginPath(); c.arc(cx, cy, 91 * s, 0, 7); c.clip(); c.translate(cx - 100 * s, cy - 100 * s); sky(c, 200 * s, 200 * s, 1, 1); c.restore(); }
  const z = n === 11 && !o.bare ? Math.max(s * .92, W / 404) : s * (n === 14 ? .49 : n > 10 ? .92 : 1.04); if (o.shade) { if (n === 15) question(c, cx, cy, s); else putForm(c, n, cx, cy, z, { px, shade: '#1B1310', stiff: 1 }); }
  else if (n === 15 && !o.plain) putSplit(c, cx, cy, z, S.calm ? 1 : seg(S.t - S.split, 1100, 1800), px); else if (n) putForm(c, n, cx, cy, z, { px, stiff: o.stiff });
  if (!S.calm && !o.bare && n && n < 13 && !o.shade) for (let i = 0; i < 3; i++) wisp(c, cx - 62 + i * 60, cy - 34 - (i % 2) * 12, 88, i, .34);
}
