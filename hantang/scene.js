'use strict';
// 한 탕 한 마리 (11/14) 판 위의 풍경, 등불, 그리고 경주할 때의 물길
HT.scene = (() => {
  const { TAU, oval, box, dice } = HT.ink;
  const LINE = '#3A271C';
  // 하늘 위, 하늘 아래, 먼 산, 가까운 산, 땅, 눈이나 거품, 물건의 외곽선
  const TONE = {
    day: { town: ['#9FD3E6', '#E6F3EE', '#B9D6D2', '#8FB9AE', '#F3EBDD', '#FFFFFF'], mount: ['#A9D7E4', '#EAF4E8', '#A7CBB8', '#6FA287', '#5C8E6C', '#FFFFFF'], snow: ['#A8C9E4', '#EEF4F9', '#D3E2EE', '#F4F8FB', '#FFFFFF', '#FFFFFF'], bamboo: ['#BFE3CF', '#F0F6E2', '#A5CFA4', '#7DB387', '#6A9F6C', '#D9ECB4'], sea: ['#93CFEA', '#E9F6F4', '#5FB3D4', '#3E94BD', '#F2DDB0', '#FFFFFF'], cloud: ['#8FC4EE', '#F6EFF4', '#FFFFFF', '#F7F3FA', '#FFFFFF', '#FFFFFF'] },
    night: { town: ['#101B2B', '#33465A', '#26384A', '#1D2C3B', '#3B4652', '#DCE6F0'], mount: ['#0F1B28', '#2F4853', '#22383F', '#182B30', '#14252A', '#DCE6F0'], snow: ['#131F35', '#3C516B', '#4B6079', '#6C8198', '#8D9FB2', '#FFFFFF'], bamboo: ['#0E1D1D', '#2C4A40', '#1F3A32', '#182E28', '#142722', '#A9CC7F'], sea: ['#0E1B30', '#2F4B66', '#1C3E58', '#153148', '#4B4A45', '#DCE6F0'], cloud: ['#161A38', '#4A4672', '#5B5985', '#6D6A98', '#7F7CA8', '#FFF3C4'] },
  };
  const sky = document.getElementById('sky'), air = document.getElementById('air');
  let g = null, W = 0, H = 0, S = { scene: 'town', night: false, n: 6, month: 12 }, bits = [], lamps = [], race = null;

  const outline = (c, w = 2) => { c.lineWidth = w; c.strokeStyle = S.night ? '#0B1116' : LINE; c.stroke(); };
  const fill = (c, color, w) => { c.fillStyle = color; c.fill(); if (w) outline(c, w); };
  // 이어지는 산등성이. bumps는 화면 폭 390에 몇 개나 솟는지
  const ridge = (c, color, base, tall, bumps, seed, sharp) => {
    const d = dice(seed), step = 390 / bumps; let x = -step * d();
    c.beginPath(); c.moveTo(x, H + 4); c.lineTo(x, base);
    while (x < W + step) { const w = step * (.7 + d() * .6), top = base - tall * (.45 + d() * .55); if (sharp) { c.lineTo(x + w * .5, top); c.lineTo(x + w, base - tall * .12 * d()); } else c.bezierCurveTo(x + w * .3, top, x + w * .7, top, x + w, base); x += w; }
    c.lineTo(x, H + 4); c.closePath(); fill(c, color);
  };
  const cloud = (c, x, y, s, color) => { c.beginPath(); for (const [dx, dy, r] of [[-1.5, .15, .6], [-.6, -.25, .85], [.45, -.1, .75], [1.35, .2, .55]]) { c.moveTo(x + (dx + r) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } c.rect(x - 1.6 * s, y + .1 * s, 3.1 * s, .62 * s); fill(c, color); };
  const pine = (c, x, y, s, color, snow) => { c.beginPath(); c.rect(x - s * .07, y - s * .2, s * .14, s * .24); fill(c, S.night ? '#2B1F18' : '#7A5236'); for (let i = 0; i < 3; i++) { const w = s * (.44 - i * .1), top = y - s * (.62 + i * .24), low = y - s * (.14 + i * .24); c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, low); c.quadraticCurveTo(x, low + s * .08, x - w, low); c.closePath(); fill(c, color); if (snow) { c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * .5, top + (low - top) * .5); c.quadraticCurveTo(x, top + (low - top) * .36, x - w * .5, top + (low - top) * .5); c.closePath(); fill(c, snow); } } };
  // 지붕이 있는 집. 겨울에는 지붕에 눈이 쌓인다
  const house = (c, x, y, w, h, wall, roof, snow, seed) => {
    const d = dice(seed); box(c, x, y - h, w, h + 6, 2); fill(c, wall, 2);
    for (let i = 0, k = Math.max(1, Math.floor(w / 20)); i < k; i++) { box(c, x + (i + .5) * w / k - 5, y - h * .62, 10, 10, 1.5); fill(c, S.night ? (d() < .7 ? '#FFD27A' : '#2A3947') : '#CFE8EE', 1.6); }
    c.beginPath(); c.moveTo(x - 6, y - h + 1); c.lineTo(x + w * .16, y - h - 13); c.lineTo(x + w * .84, y - h - 13); c.lineTo(x + w + 6, y - h + 1); c.closePath(); fill(c, roof, 2);
    if (snow) { c.beginPath(); c.moveTo(x - 2, y - h - 3); c.lineTo(x + w * .16, y - h - 16); c.lineTo(x + w * .84, y - h - 16); c.lineTo(x + w + 2, y - h - 3); c.quadraticCurveTo(x + w * .8, y - h - 7, x + w * .6, y - h - 5); c.quadraticCurveTo(x + w * .3, y - h - 2, x - 2, y - h - 3); fill(c, S.night ? '#C9D6E4' : '#FFFFFF', 1.6); }
  };

  const DRAW = {
    town(c, t, floor) {
      const winter = S.month === 12 || S.month < 3, mid = W / 2;
      ridge(c, t[2], floor - 18, 34, 3.2, 11); ridge(c, t[3], floor - 4, 22, 4.2, 5); if (S.bare) return;
      const walls = S.night ? ['#4A5866', '#5A5047', '#3F5560'] : ['#F6E3BF', '#E9CDB8', '#D8E3D3'], roofs = S.night ? ['#35566B', '#6A4138', '#3F5A47'] : ['#4F88A3', '#C9694F', '#5E9470'], d = dice(21);
      for (let x = -20, i = 0; x < W + 20; i++) { const w = 44 + d() * 30, h = 18 + d() * 14; if (Math.abs(x + w / 2 - mid) > 62) house(c, x, floor, w, h, walls[i % 3], roofs[i % 3], winter, i + 3); x += w + 12 + d() * 10; }
      // 목욕탕 굴뚝
      const top = Math.max(8, floor - 92); c.beginPath(); c.moveTo(mid + 24, floor - 20); c.lineTo(mid + 28, top); c.lineTo(mid + 46, top); c.lineTo(mid + 50, floor - 20); c.closePath(); fill(c, S.night ? '#8A5244' : '#E07F62', 2.2);
      c.save(); c.clip(); c.strokeStyle = 'rgba(58,39,28,.3)'; c.lineWidth = 1.2; for (let y = top + 9, k = 0; y < floor; y += 7, k++) { c.beginPath(); c.moveTo(mid + 20, y); c.lineTo(mid + 54, y); c.stroke(); for (let x = mid + 22 + k % 2 * 5; x < mid + 54; x += 10) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 7); c.stroke(); } } c.restore();
      box(c, mid + 25, top - 5, 24, 8, 2); fill(c, S.night ? '#B9705C' : '#F5F0E2', 2.2);
      house(c, mid - 52, floor, 82, 30, S.night ? '#5C6E70' : '#F9F3E4', S.night ? '#2F6A72' : '#2F8C92', winter, 40);
      box(c, mid - 36, floor - 36, 50, 17, 3); fill(c, '#FFFDF7', 2.2); c.fillStyle = '#C2351F'; c.font = '400 13px "Do Hyeon", Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('목욕탕', mid - 11, floor - 27); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      smoke = [mid + 37, top - 8]; plate = [mid - 38, floor - 38, mid + 16, floor - 17];
    },
    mount(c, t, floor) { ridge(c, t[2], floor - 14, 74, 2.4, 9, true); ridge(c, t[3], floor + 2, 44, 3.4, 4); const d = dice(8); for (let x = 4; x < W; x += 26 + d() * 24) pine(c, x, floor + 6 + d() * 6, 40 + d() * 26, S.night ? '#1C3B33' : '#3F7A5A'); },
    snow(c, t, floor) { ridge(c, t[2], floor - 14, 70, 2.2, 3, true); ridge(c, t[3], floor + 4, 26, 2.8, 6); const d = dice(14); for (let x = 10; x < W; x += 40 + d() * 38) pine(c, x, floor + 6 + d() * 5, 40 + d() * 22, S.night ? '#2F5560' : '#5D8F86', '#FFFFFF'); const x = W / 2 + 22; for (const [dy, r] of [[-9, 13], [-28, 9.5]]) { oval(c, x, floor + 6 + dy, r); fill(c, '#FFFFFF', 2); } oval(c, x - 3, floor - 24, 1.3); fill(c, LINE); oval(c, x + 3, floor - 24, 1.3); fill(c, LINE); c.beginPath(); c.moveTo(x, floor - 22); c.lineTo(x + 8, floor - 20.5); c.lineTo(x, floor - 19); fill(c, '#F0803C'); box(c, x - 9, floor - 15.5, 18, 4, 2); fill(c, '#D9513C', 1.4); },
    bamboo(c, t, floor) { ridge(c, t[2], floor - 8, 40, 3, 8); const d = dice(31); for (const [color, w, gap] of [[t[3], 5, 15], [t[4], 8, 27]]) for (let x = d() * gap; x < W; x += gap * (.6 + d() * .9)) { const lean = (d() - .5) * 14; c.lineCap = 'butt'; for (let y = H, k = 0; y > -10; y -= 26, k++) { c.beginPath(); c.moveTo(x + lean * (k * 26 / H), y); c.lineTo(x + lean * ((k + 1) * 26 / H), y - 24.4); c.lineWidth = w; c.strokeStyle = color; c.stroke(); if (d() < .34) { const s = d() < .5 ? -1 : 1, lx = x + lean * (k * 26 / H), ly = y - 24; for (const a of [.5, .95]) { c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx + s * 12, ly - 14 * a, lx + s * 22, ly + 10 * a - 6); c.quadraticCurveTo(lx + s * 10, ly - 4 * a, lx, ly); fill(c, color); } } } c.lineCap = 'round'; } },
    sea(c, t, floor) { const line = floor - 22; c.fillStyle = t[2]; c.fillRect(0, line, W, H); c.fillStyle = t[3]; c.fillRect(0, line + 14, W, H); const d = dice(6); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let i = 0; i < W / 16; i++) { const x = d() * W, y = line + 5 + d() * 22, w = 6 + d() * 10; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 3, x + w, y); c.stroke(); } const x = W / 2 + 34; c.beginPath(); c.moveTo(x - 30, floor + 8); c.quadraticCurveTo(x - 20, line - 6, x, line - 6); c.quadraticCurveTo(x + 24, line - 4, x + 34, floor + 8); fill(c, S.night ? '#3C4650' : '#A79C8C', 2); c.beginPath(); c.moveTo(x - 9, line - 5); c.lineTo(x - 6, line - 46); c.lineTo(x + 6, line - 46); c.lineTo(x + 9, line - 5); c.closePath(); fill(c, S.night ? '#D7DEE4' : '#FFFFFF', 2.2); c.save(); c.clip(); c.fillStyle = '#D9513C'; c.fillRect(x - 12, line - 38, 24, 9); c.fillRect(x - 12, line - 19, 24, 9); c.restore(); box(c, x - 7, line - 56, 14, 10, 2); fill(c, '#FFD23F', 2); c.beginPath(); c.moveTo(x - 9, line - 56); c.lineTo(x, line - 65); c.lineTo(x + 9, line - 56); c.closePath(); fill(c, '#D9513C', 2); const b = W / 2 - 40; c.beginPath(); c.moveTo(b - 18, line + 4); c.lineTo(b + 18, line + 4); c.lineTo(b + 11, line + 13); c.lineTo(b - 11, line + 13); c.closePath(); fill(c, '#C97B4A', 2); c.beginPath(); c.moveTo(b, line + 3); c.lineTo(b, line - 20); c.lineTo(b + 15, line - 1); c.closePath(); fill(c, '#FFFDF7', 2); },
    cloud(c, t, floor) { if (!S.night) { const x = W / 2, y = floor + 34; ['#F29BB0', '#F9C64A', '#8CCB8A', '#7FBFE6'].forEach((color, i) => { c.beginPath(); c.arc(x, y, 104 - i * 8, Math.PI, 0); c.lineWidth = 8; c.strokeStyle = color; c.globalAlpha = .75; c.stroke(); c.globalAlpha = 1; }); } const d = dice(17); for (let i = 0; i < W / 60; i++) cloud(c, d() * W, H * .25 + d() * floor * .45, 9 + d() * 9, S.night ? 'rgba(125,122,168,.5)' : 'rgba(255,255,255,.75)'); for (let x = 0; x < W + 40; x += 46 + d() * 20) cloud(c, x, floor - 2 + d() * 8, 24 + d() * 10, d() < .5 ? t[2] : t[3]); },
  };
  let smoke = null, plate = null;

  // 움직이지 않는 풍경은 크기나 장면이 바뀔 때만 한 번 그린다
  const paint = (c, w, h) => {
    const keepW = W, keepH = H; W = w; H = h;
    const t = TONE[S.night ? 'night' : 'day'][S.scene], floor = h - 16, sky = c.createLinearGradient(0, 0, 0, h), d = dice(77);
    sky.addColorStop(0, t[0]); sky.addColorStop(1, t[1]); c.fillStyle = sky; c.fillRect(0, 0, w, h); smoke = plate = null;
    if (S.night) { for (let i = 0; i < w / 9; i++) { oval(c, d() * w, d() * h * .7, .6 + d()); c.fillStyle = `rgba(255,250,225,${.35 + d() * .6})`; c.fill(); } oval(c, w * .5 - 36, Math.max(20, h * .2), 11); c.fillStyle = '#FFF0B8'; c.fill(); oval(c, w * .5 - 31, Math.max(20, h * .2) - 3, 9); c.fillStyle = t[0]; c.fill(); }
    else if (S.scene !== 'cloud') { cloud(c, w * .5 - 30, h * .2 + 4, 9, 'rgba(255,255,255,.85)'); cloud(c, w * .84, h * .5, 8, 'rgba(255,255,255,.6)'); cloud(c, w * .1, h * .58, 7, 'rgba(255,255,255,.6)'); }
    DRAW[S.scene](c, t, floor);
    W = keepW; H = keepH;
  };
  const kind = () => S.scene === 'snow' || S.scene === 'town' && (S.month === 12 || S.month < 3) ? 'snow' : S.scene === 'bamboo' || S.scene === 'town' && S.month > 8 ? 'leaf' : S.scene === 'town' && S.month < 6 ? 'petal' : S.scene === 'cloud' ? 'spark' : S.scene === 'mount' || S.scene === 'town' ? 'glow' : '';

  // 등불이 걸리는 자리. 오른쪽 끝은 시계 자리로 비워 둔다
  const spot = i => { const room = Math.min(W, 560), left = (W - room) / 2 + 18, right = (W + room) / 2 - 92, x = left + (right - left) * (S.n > 1 ? i / (S.n - 1) : .5), sag = Math.sin(Math.PI * (i + .5) / S.n) * 5; return [x, H - 40 + sag]; };
  const lantern = (c, x, y, s, lit, sway) => {
    c.save(); c.translate(x, y); c.rotate(sway); c.scale(s, s);
    if (lit > 0) { const r = 27, glow = c.createRadialGradient(0, 13, 2, 0, 13, r); glow.addColorStop(0, `rgba(255,196,84,${.75 * lit})`); glow.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = glow; c.fillRect(-r, 13 - r, r * 2, r * 2); }
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 4); outline(c, 1.6);
    box(c, -9.5, 5, 19, 18, 8); c.fillStyle = S.night ? '#6B7480' : '#F4F1E6'; c.fill(); if (lit > 0) { c.globalAlpha = lit; c.fillStyle = '#FFB938'; c.fill(); c.globalAlpha = 1; } outline(c, 2);
    c.beginPath(); for (const px of [-4.2, 4.2]) { c.moveTo(px * .7, 5.5); c.quadraticCurveTo(px * 1.35, 14, px * .7, 22.5); } c.lineWidth = 1.1; c.strokeStyle = lit > .5 ? '#B8641C' : 'rgba(58,39,28,.45)'; c.stroke();
    for (const py of [3, 22]) { box(c, -5.5, py, 11, 3.6, 1.6); fill(c, lit > .5 ? '#C2351F' : '#8B7866', 1.4); }
    c.restore();
  };

  // 크기를 재고 다시 그린다
  const fit = () => {
    const seat = sky.parentElement.getBoundingClientRect();
    if (!seat.width || !seat.height) return;
    W = Math.round(seat.width); H = Math.round(seat.height); g = HT.ink.fit(air, W, H, 2);
    // 움직이지 않는 풍경은 아래 canvas에 한 번만. 자리가 넉넉하면 집과 산도 크게 그린다
    const back = HT.ink.fit(sky, W, H, 2), big = Math.max(1, Math.min(1.7, H / 160)); back.scale(big, big); paint(back, W / big, H / big); if (smoke) smoke = [smoke[0] * big, smoke[1] * big, big]; if (plate) plate = plate.map(v => v * big);
    const d = dice(3), what = kind(); bits = what ? Array.from({ length: Math.min(46, Math.round(W / 15)) }, () => ({ x: d() * W, y: d() * H, v: .5 + d(), s: d(), p: d() * TAU })) : [];
  };
  const set = next => { S = { ...S, ...next }; lamps = Array.from({ length: S.n }, (_, i) => lamps[i] && next.keep ? lamps[i] : 0); race = null; fit(); };
  const run = r => { race = r; };

  // lit개의 등불을 켠다. t는 초, calm이면 움직이지 않는다
  const draw = (t, dt, lit, calm) => {
    if (!g) return;
    g.clearRect(0, 0, W, H);
    const what = kind();
    if (smoke && !calm) for (let i = 0; i < 4; i++) { const p = (t * .16 + i / 4) % 1; oval(g, smoke[0] + (Math.sin(p * 4 + i) * 5 + p * 16) * smoke[2], smoke[1] - p * 34 * smoke[2], (4 + p * 8) * smoke[2]); g.fillStyle = `rgba(255,255,255,${(S.night ? .34 : .7) * (1 - p)})`; g.fill(); }
    for (const b of bits) {
      if (!calm) { b.y += dt * (what === 'glow' ? -4 : 13) * b.v; b.x += Math.sin(t * .8 + b.p) * dt * 9; if (b.y > H + 4) { b.y = -4; b.x = b.s * W; } if (b.y < -4) b.y = H; }
      if (plate && b.x > plate[0] && b.x < plate[2] && b.y > plate[1] && b.y < plate[3]) continue; // 간판의 글씨는 가리지 않는다
      if (what === 'snow') { oval(g, b.x, b.y, 1.1 + b.s * 1.5); g.fillStyle = 'rgba(255,255,255,.92)'; }
      else if (what === 'leaf' || what === 'petal') { oval(g, b.x, b.y, 3.4, 1.7, t * b.v + b.p); g.fillStyle = what === 'petal' ? '#F9C3D0' : S.scene === 'bamboo' ? '#9CC267' : '#E08A3C'; }
      else { oval(g, b.x, b.y, 1.5); g.fillStyle = `rgba(255,236,150,${S.night ? .3 + .6 * Math.abs(Math.sin(t * b.v + b.p)) : .35})`; }
      g.fill();
    }
    if (race) { lane(t, dt, calm); return; }
    g.beginPath(); const [x0, y0] = spot(0), [x1, y1] = spot(S.n - 1); g.moveTo(Math.max(-4, x0 - 60), y0 - 14); g.quadraticCurveTo(x0 - 20, y0 - 1, x0, y0);
    for (let i = 1; i < S.n; i++) { const [a, b] = spot(i - 1), [c, d] = spot(i); g.quadraticCurveTo((a + c) / 2, Math.max(b, d) + 3, c, d); } g.quadraticCurveTo(x1 + 20, y1 - 1, x1 + 100, y1 - 18); outline(g, 1.8);
    lamps = lamps.map((v, i) => { const goal = i < lit ? 1 : 0; return calm ? goal : v + (goal - v) * Math.min(1, dt * 9); });
    lamps.forEach((v, i) => { const [x, y] = spot(i); lantern(g, x, y, 1, v, calm ? 0 : Math.sin(t * 1.3 + i * .9) * .05); });
  };

  // 경주: 위쪽이 나, 아래쪽이 친구나 지난번의 나
  const lane = (t, dt, calm) => {
    const room = Math.min(W, 560), left = (W - room) / 2 + 12, right = (W + room) / 2 - 78, top = H - 46;
    box(g, left, top, right - left, 40, 12); fill(g, S.night ? '#25607E' : '#7CC4E4', 2.2);
    g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; for (let i = 0; i < 14; i++) { const x = left + ((i * 41 + (calm ? 0 : t * 12)) % (right - left)), y = top + 8 + i % 4 * 8; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 3, x + 6, y); g.stroke(); } g.beginPath(); g.setLineDash([5, 5]); g.moveTo(left + 44, top + 20); g.lineTo(right - 14, top + 20); g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); g.setLineDash([]); g.fillStyle = '#C2351F'; g.fillRect(right - 13, top, 4, 40); g.fillStyle = '#FFFDF7'; for (let y = top; y < top + 40; y += 10) g.fillRect(right - 13, y, 4, 5); g.restore();
    race.sides.forEach((side, i) => {
      const goal = side.at(); side.x = calm || side.x === undefined ? goal : side.x + (goal - side.x) * Math.min(1, dt * 6);
      const x = left + 46 + (right - left - 66) * side.x, y = top + 11 + i * 19;
      g.fillStyle = S.night ? '#EFE7D8' : '#15384A'; g.font = '700 12px Pretendard, sans-serif'; g.textBaseline = 'middle'; g.fillText(side.name, left + 8, y + 1); g.textBaseline = 'alphabetic';
      HT.otter.draw(g, x, y + 1 + (calm ? 0 : Math.sin(t * 5 + i * 2) * 1), 25, { wear: side.wear, mood: goal >= 1 ? 'joy' : 'open', water: true, lit: '#DFF4FF' });
    });
  };
  // 단계 창과 문제 그림에 쓰는 풍경. 그린 뒤에는 화면 위의 풍경을 그대로 돌려놓는다
  const aside = (c, w, h, look) => { const old = [S, smoke, plate]; S = { ...S, ...look }; paint(c, w, h); [S, smoke, plate] = old; };
  const thumb = (canvas, scene, night, w, h) => aside(HT.ink.fit(canvas, w, h, 2), w, h, { scene, night, month: 5 });
  return { fit, set, run, draw, thumb, paint: aside, lantern };
})();
