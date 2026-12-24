/* ⑥-4 연출과 그리기. world를 읽기만 한다. */
/* 이벤트를 연출로 */
const body = (id) => { if (!fx.body.has(id)) fx.body.set(id, { s: 0, v: 0, ang: Math.PI / 2, born: -9, look: 0 }); return fx.body.get(id); };
function squash(id, amount, ang) { const b = body(id); b.v += amount * 34; b.ang = ang; }
function splash(x, y, f, n, power = 1, from = 0, dir = 0, spread = TAU) { // from만큼 떨어진 둘레에서 튀어 얼굴을 가리지 않는다
  for (let i = 0; i < n; i++) { const a = dir + (artRnd() - 0.5) * spread, v = (90 + artRnd() * 170) * power; fx.drops.push({ x: x + Math.cos(a) * from, y: y + Math.sin(a) * from, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * power, s: 1.2 + f.r * (0.03 + artRnd() * 0.06), color: i % 3 ? f.color.body : f.color.hi, t: 0, life: 0.45 + artRnd() * 0.25 }); }
  if (fx.drops.length > 140) fx.drops.splice(0, fx.drops.length - 140);
}
function onEvents() {
  for (const e of world.events) {
    if (e.type === 'land') { // 닿은 쪽을 딛고 눌린다. 세게 닿으면 물감이 튄다
      const v = Math.min(0.17, e.speed / 6500), a = Math.atan2(e.ny, e.nx), b = world.bodies.find((o) => o.id === e.id);
      squash(e.id, v, a); if (e.other) squash(e.other, v * 0.6, a + Math.PI);
      if (b && e.speed > 700) splash(b.x + e.nx * b.r * 0.94, b.y + e.ny * b.r * 0.94, FRUITS[b.lv - 1], 6, 0.75, 0, a + Math.PI, 2.9);
    }
    if (e.type === 'merge' || e.type === 'double') {
      const two = e.type === 'double', src = FRUITS[Math.min(e.lv, MAX_LV) - 1], prev = FRUITS[Math.max(0, e.lv - 2)], reach = src.r + 30;
      fx.blooms.push({ x: e.x, y: e.y, r: prev.r * (two ? 2.3 : 1.5), color: prev.color.body, seed: artRnd() * 1e9, t: calm() ? 1 : 0 });
      fx.rings.push({ x: e.x, y: e.y, r: src.r, color: prev.color.body, t: 0 }); splash(e.x, e.y, prev, Math.min(26, 6 + e.lv * 2), 0.9 + e.lv * 0.03, prev.r * 0.9);
      for (const o of world.bodies) { const dx = o.x - e.x, dy = o.y - e.y, near = 1 - (Math.hypot(dx, dy) - o.r) / reach; if (o.id !== e.id && near > 0) squash(o.id, 0.07 * near, Math.atan2(dy, dx)); } // 옆 과일이 출렁인다
      if (two || e.combo >= 2) fx.chain = { x: clamp(e.x, 76, BOARD.W - 76), y: clamp(e.y - src.r * 0.7 - 30, 46, BOARD.floorY), n: two ? 9 : e.combo, text: two ? '수박 두 통!' : '연쇄 ' + e.combo, pts: '+' + nf(e.pts), t: 0 };
      else fx.pops.push({ x: e.x, y: Math.max(66, e.y - src.r * 0.62), text: '+' + nf(e.pts), size: 16 + e.lv * 1.6, f: src, t: 0 });
      sound('merge', e.lv);
      if (e.id) { const s = body(e.id); s.born = clock; squash(e.id, -0.1, Math.PI / 2); }
      if (e.lv >= 8) { shake = [2, 3, 4, 6, 8][e.lv - 8]; buzz(18); } else buzz(Math.min(20, 5 + e.combo * 3));
      if ((e.lv >= 8 || e.combo >= 3) && !calm() && $('pts').animate) $('pts').animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], 260);
      ui = true;
    }
    if (e.type === 'drop') { drawNext(true); sound('drop'); ui = true; }
    if (e.type === 'danger') buzz(24);
    if (e.type === 'escape' && e.left < 1) fx.pops.push({ x: BOARD.W / 2, y: BOARD.dangerY + 34, text: '아슬아슬!', size: 26, t: 0 });
    if (e.type === 'over') { sound('over'); finish(); }
  }
  world.events.length = 0;
}

/* 그리기 */
function draw(alpha, dt) {
  const k = scale * dpr, w = world, quiet = calm(), play = state === 'play' || state === 'paused';
  // 흔들림과 기울임은 종이째 움직인다. 기울임은 ②의 힘과 같은 박자다
  const tl = w.tiltUntil - w.t, deg = tl > 0 && !quiet ? 2.4 * Math.sin(tl * TAU / 0.6) : 0, jig = quiet ? 0 : shake * scale; shake = Math.max(0, shake - dt * 30);
  board.style.transform = jig || deg ? `translate(${((artRnd() - 0.5) * jig).toFixed(1)}px,${((artRnd() - 0.5) * jig).toFixed(1)}px) rotate(${deg.toFixed(2)}deg)` : '';
  for (const b of fx.blooms) { b.t += dt / 0.38; if (b.t >= 1) stain(b.x, b.y, b.r, b.color, mulberry32(b.seed)); } fx.blooms = fx.blooms.filter((b) => b.t < 1); // 다 번지면 종이에 남는다
  bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.drawImage(backdrop(), 0, 0); bctx.setTransform(k, 0, 0, k, VIEW.pad * k, 0);
  if (fx.blooms.length) {
    bctx.save(); bctx.beginPath(); bctx.rect(0, 0, BOARD.W, BOARD.floorY); bctx.clip(); bctx.globalCompositeOperation = C.stain;
    for (const b of fx.blooms) bloom(bctx, b.x, b.y, b.r, b.color, mulberry32(b.seed), 1 + 0.8 * (1 - b.t), 0.35 + 0.65 * easeOut(b.t), false); // 진하게 번지며 마른다
    bctx.restore();
  }
  const heldR = FRUITS[w.hold - 1].r, hx = holdX(w, aimX), ready = w.t >= w.readyAt;
  if (play) drawDanger(w);
  if (play && ready && store.set.guide) { // 처음 닿을 자리까지 점선
    const y = landingY(w, hx, heldR); bctx.strokeStyle = C['ink-3']; bctx.globalAlpha = 0.6; bctx.lineWidth = 1.4; bctx.setLineDash([2, 7]); bctx.lineCap = 'round';
    bctx.beginPath(); bctx.moveTo(hx, BOARD.spawnY + heldR + 6); bctx.lineTo(hx, y); bctx.stroke(); bctx.setLineDash([]);
    bctx.globalAlpha = 0.45; bctx.beginPath(); bctx.arc(hx, y, heldR, 0, TAU); bctx.stroke(); bctx.globalAlpha = 1;
  }
  if (state === 'play' && !w.drops && !store.runs.length) ['좌우로 움직여 자리를 맞추고', '놓으면 떨어져요'].forEach((t, i) => write(t, BOARD.W / 2, 290 + i * 27, 18, C['ink-2'], '600', 1, 0, 16)); // 첫 판에만
  for (const r of fx.rings) { r.t += dt / 0.42; bctx.globalAlpha = Math.max(0, 0.6 * (1 - r.t)); bctx.strokeStyle = r.color; bctx.lineWidth = 5 * Math.max(0, 1 - r.t) + 0.5; bctx.beginPath(); bctx.arc(r.x, r.y, r.r * (0.7 + r.t * 0.9), 0, TAU); bctx.stroke(); } bctx.globalAlpha = 1;
  fx.rings = fx.rings.filter((r) => r.t < 1);
  const end = state === 'ending' || state === 'result' ? clock - endAt : -1;
  for (const b of w.bodies) {
    const x = b.px + (b.x - b.px) * alpha, y = b.py + (b.y - b.py) * alpha, a = b.pa + (b.a - b.pa) * alpha, s = body(b.id), age = clock - s.born, air = b.touchedAt < 0;
    if (age < 0) continue; // 아직 나타날 차례가 아니다
    s.v += (-s.s * 620 - s.v * 17) * dt; s.s = clamp(s.s + s.v * dt, -0.2, 0.2); // 감쇠 진동으로 눌렸다 펴진다
    const over = b.y - b.r < BOARD.dangerY && !air;
    const mood = over && w.danger > 0 ? 'worry' : air ? 'fall' : age < 0.6 ? 'happy' : Math.abs(s.s) > 0.05 ? 'squint' : 'idle';
    s.look += (clamp((hx - x) / 110, -1, 1) - s.look) * Math.min(1, dt * 9); // 손에 든 과일을 눈으로 따라간다
    let pop = s.enter ? backOut(Math.min(1, age / 0.3)) : age < 0.24 ? 1 + 0.12 * Math.sin(age / 0.24 * Math.PI) : 1;
    if (end >= 0) { const d = clamp((end - (BOARD.floorY - y) / BOARD.floorY * 1.1) / 0.35, 0, 1); if (d >= 1) { if (!s.gone) { s.gone = true; stain(x, y, b.r * 1.15, FRUITS[b.lv - 1].color.body, artRnd, 1.7); } continue; } bctx.globalAlpha = 1 - d; pop *= 1 + d * 0.25; }
    drawFruit(bctx, sprites, b.lv, x, y, b.r, a, { mood, look: s.look, blink: ((clock * 0.31 + b.id * 0.377) % 1) < 0.03, sq: quiet ? 0 : air ? -Math.min(0.09, b.vy / 15000) : s.s, sa: air ? Math.PI / 2 : s.ang, t: clock, pop });
    bctx.globalAlpha = 1;
  }
  for (const p of fx.drops) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; dab(bctx, p.x, p.y, p.s, p.s, 0, p.color, Math.max(0, 0.9 * (1 - p.t / p.life))); }
  fx.drops = fx.drops.filter((p) => p.t < p.life);
  if (play) { drawBrush(hx, heldR, w, ready); drawTimer(w, hx); }
  for (const p of fx.pops) { // 점수. 과일 색에 먹을 섞어 어느 종이에서나 읽힌다
    p.t += dt; const q = clamp(p.t / 0.9, 0, 1), s = p.size * (p.t < 0.12 ? 0.6 + p.t / 0.3 : 1);
    write(p.text, clamp(p.x, 40, BOARD.W - 40), p.y - 34 * q, s, p.f ? (C.stain === 'screen' ? p.f.color.hi : p.f.color.low) : C.good, 'Jua', q < 0.7 ? 1 : (1 - q) / 0.3, p.f ? 0.42 : 0);
  }
  fx.pops = fx.pops.filter((p) => p.t < 0.9); drawChain(dt);
}
const type = (x, size, face) => { x.font = face === 'Jua' ? `400 ${size}px Jua, Pretendard, sans-serif` : `${face} ${size}px Pretendard, sans-serif`; x.textAlign = 'center'; }; // face는 'Jua' 또는 굵기
function write(text, x, y, size, color, face, alpha = 1, mix = 0, edge = 5) { // 종이색 테두리를 두른 글자. mix만큼 먹색을 섞는다
  bctx.globalAlpha = alpha; type(bctx, size, face); bctx.lineJoin = 'round'; bctx.lineWidth = edge; bctx.strokeStyle = C.paper; bctx.strokeText(text, x, y);
  bctx.fillStyle = color; bctx.fillText(text, x, y); if (mix) { bctx.globalAlpha = alpha * mix; bctx.fillStyle = C.ink; bctx.fillText(text, x, y); } bctx.globalAlpha = 1;
}
function drawChain(dt) { // 연쇄 배지. 붓 자국 위에 쓰고, 이어질 때마다 커지며 자리를 옮긴다
  const c = fx.chain; if (!c) return; c.t += dt; if (c.t >= 1.1) { fx.chain = null; return; }
  const z = (0.9 + Math.min(c.n, 8) * 0.055) * (calm() ? 1 : backOut(Math.min(1, 0.35 + c.t / 0.3))), wide = c.text.length > 5 ? 2.5 : 2;
  bctx.save(); bctx.globalAlpha = c.t > 0.8 ? (1.1 - c.t) / 0.3 : 1; bctx.translate(c.x, c.y - 10 * easeOut(c.t / 1.1)); bctx.rotate(-0.07); bctx.scale(z, z);
  bctx.fillStyle = C.accent; bctx.save(); bctx.scale(wide, 1); blobPath(bctx, 0, 0, 27, mulberry32(c.n + 3), 5); bctx.restore(); bctx.fill();
  for (let i = 0; i < c.n + 2; i++) { const a = i * 2.4 + c.n; bctx.beginPath(); bctx.arc(Math.cos(a) * 27 * (wide + 0.25), Math.sin(a) * 34, 1.5 + (i % 3), 0, TAU); bctx.fill(); }
  bctx.fillStyle = C['on-accent']; type(bctx, 23, 'Jua'); bctx.fillText(c.text, 0, 3); type(bctx, 14, '700'); bctx.fillText(c.pts, 0, 19); bctx.restore();
}
function drawDanger(w) { // 위험선. 시간이 흐르면 진해지고 위쪽 종이가 붉게 젖는다
  const q = w.danger / RULES.grace, y = BOARD.dangerY;
  if (q > 0) { const g = bctx.createLinearGradient(0, 0, 0, y + 50); g.addColorStop(0, C.danger); g.addColorStop(1, C.danger + '00'); bctx.globalAlpha = 0.1 + 0.2 * q; bctx.fillStyle = g; bctx.fillRect(0, 0, BOARD.W, y + 50); }
  bctx.strokeStyle = C.danger; bctx.lineCap = 'round'; bctx.globalAlpha = q > 0 ? 0.65 + 0.35 * Math.abs(Math.sin(clock * (4 + q * 8))) : 0.38; bctx.lineWidth = q > 0 ? 3 : 1.8; bctx.setLineDash([9, 7]);
  bctx.beginPath(); bctx.moveTo(2, y); bctx.lineTo(BOARD.W - 2, y); bctx.stroke(); bctx.setLineDash([]); bctx.globalAlpha = 1;
}
function drawTimer(w, hx) { // 남은 초. 과일에 가리지 않게 맨 앞에 그린다
  const q = w.danger / RULES.grace, cx = hx > BOARD.W - 80 ? 27 : BOARD.W - 27, cy = BOARD.dangerY - 28; if (q <= 0) return;
  const ring = (r, to, al) => { bctx.globalAlpha = al; bctx.beginPath(); bctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + to); };
  bctx.fillStyle = C.surface; ring(21, TAU, 1); bctx.fill(); bctx.strokeStyle = C.danger; bctx.lineWidth = 5; ring(16, TAU, 0.25); bctx.stroke(); ring(16, TAU * q, 1); bctx.stroke();
  bctx.fillStyle = C.ink; type(bctx, 18, 'Jua'); bctx.fillText(Math.ceil(RULES.grace - w.danger), cx, cy + 6);
}
function drawBrush(x, r, w, ready) { // 붓 끝에 과일이 맺힌다. 놓으면 붓이 가볍게 들린다
  const f = FRUITS[w.hold - 1], q = ready ? 1 : clamp(1 - (w.readyAt - w.t) / RULES.cooldown, 0, 1), lift = calm() ? 0 : 11 * Math.max(0, 1 - q * 2.6) ** 2, top = BOARD.spawnY - r - 1 - lift, hop = clamp((clock - swapAt) / 0.22, 0, 1);
  bctx.fillStyle = f.color.body; bctx.beginPath(); bctx.moveTo(x - 6, top - 15); bctx.quadraticCurveTo(x - 7.5, top - 5, x, top + 3); bctx.quadraticCurveTo(x + 7.5, top - 5, x + 6, top - 15); bctx.fill();
  bctx.fillStyle = '#B9BEC6'; bctx.fillRect(x - 5.5, top - 25, 11, 11); bctx.fillStyle = C.accent; bctx.fillRect(x - 4.5, -4, 9, Math.max(0, top - 21));
  drawFruit(bctx, sprites, w.hold, x, BOARD.spawnY - lift - (1 - q) * r * 0.6, r, 0, { pop: (0.25 + 0.75 * q * (2 - q)) * (calm() ? 1 : backOut(0.4 + 0.6 * hop)) });
}
function drawNext(hop) { // 다음 과일
  const s = 48, x = nextCv.getContext('2d'), f = FRUITS[world.next - 1]; nextCv.width = nextCv.height = s * dpr; x.scale(dpr, dpr);
  drawFruit(x, sprites, f.lv, s / 2, s / 2 + 1, 8.5 + f.r * 0.27, 0); $('next').setAttribute('aria-label', '다음 과일 ' + f.name);
  if (hop && !calm() && nextCv.animate) nextCv.animate([{ transform: 'scale(.5)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], 240);
}
function drawPans() { // 진화 바. 크기가 오디에서 수박까지 자란다. 이번 판에 만든 과일만 색과 표정이 든다
  const W = VIEW.w * scale, H = panH, x = pans.getContext('2d'), u = Math.min(W / 366, H / 48), R = (i) => u * (8.6 + i * 1.13), made = world.made;
  pans.style.width = W + 'px'; pans.style.height = H + 'px'; pans.width = W * dpr; pans.height = H * dpr; x.scale(dpr, dpr);
  const at = [], gap = (W - 4 - FRUITS.reduce((n, f, i) => n + 2 * R(i), 0)) / 10, cy = H - R(10) - 2, top = made.reduce((n, v, lv) => (v ? lv : n), 0); let cx = 2;
  FRUITS.forEach((f, i) => { at.push(cx + R(i)); cx += 2 * R(i) + gap; });
  const stroke = (n, paint, al) => { // 갈수록 굵어지는 붓 자국
    const a = at[0], b = at[n - 1], p = R(0) * 0.42, q = R(n - 1) * 0.42, m = (a + b) / 2; x.globalAlpha = al; x.fillStyle = paint; x.beginPath(); x.arc(a, cy, p, Math.PI / 2, Math.PI * 1.5);
    x.quadraticCurveTo(m, cy - (p + q) / 2 - 2, b, cy - q); x.arc(b, cy, q, -Math.PI / 2, Math.PI / 2); x.quadraticCurveTo(m, cy + (p + q) / 2 + 1, a, cy + p); x.fill(); x.globalAlpha = 1; };
  stroke(11, C.paper, 0.9);
  if (top > 1) { const g = x.createLinearGradient(at[0], 0, at[top - 1], 0); for (let i = 0; i < top; i++) g.addColorStop(i / (top - 1), FRUITS[i].color.body); stroke(top, g, 0.4); }
  panLive = false;
  FRUITS.forEach((f, i) => {
    if (!made[f.lv]) { fx.pans[i] = 0; return drawGhost(x, sprites, f.lv, at[i], cy, R(i), C.paper); }
    const age = clock - (fx.pans[i] || (fx.pans[i] = clock)), on = age < 0.45 && !calm(); if (on) panLive = true;
    drawFruit(x, sprites, f.lv, at[i], cy, R(i), 0, { pop: on ? 1 + 0.24 * Math.sin(age / 0.45 * Math.PI) : 1, mood: on ? 'happy' : 'idle' });
  });
}
function hud(dt = 0) {
  const gap = world.score - shown; shown = dt && Math.abs(gap) >= 1 ? shown + gap * (1 - Math.exp(-dt * 17)) : world.score;
  put('pts', nf(Math.round(shown))); $('pts').classList.toggle('long', shown > 99999); put('best', (mode === 'daily' ? '오늘 최고 ' : '최고 ') + nf(Math.max(mode === 'daily' ? dayBest : store.best.score, world.score)));
  put('swapN', '' + world.swaps); put('tiltN', '' + world.tilts); $('swap').disabled = !world.swaps; $('tilt').disabled = !world.tilts;
}
