/* ⑥-3 화면 코드. world는 읽기만 하고, 바꿀 때는 ②의 함수를 부른다. */
const APP = '물감과수원';
const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement, app = $('app'), board = $('board'), bctx = board.getContext('2d'), pans = $('pans'), nextCv = $('next').querySelector('canvas');
const VIEW = { pad: 8, w: BOARD.W + 16, h: BOARD.H }; // 좌우와 바닥의 8px는 마스킹 테이프
// 첫 화면의 과일 더미 [단계, x, y]. ②의 물리로 쌓아 윗면이 가장 고른 배치를 골랐다
const PILE = [[7, 310, 542], [8, 152, 534], [6, 48, 550], [5, 238, 498], [9, 67, 443], [10, 201, 395], [6, 318, 451], [4, 304, 381], [5, 35, 346], [3, 279, 336], [3, 108, 363], [1, 133, 336], [2, 85, 329], [2, 342, 355], [1, 316, 337]];
let world = createWorld({ seed: randomSeed() }), state = 'title', mode = 'classic', runDate = todayKST(), store = loadAll();
let scale = 1, dpr = 1, sprites = {}, inked = 0, layer = null, paper = null, back = null, C = {}, panH = 52, panLive = false;
let stale = true, ui = true; // 종이를, 진화 바와 좌우 판을 다시 그려야 하는지
let aimX = BOARD.W / 2, pid = null, queued = null, last = 0, clock = 0, shake = 0, shown = 0, swapAt = -9;
let dayBest = 0, endAt = 0, lastResult = null, lastSheet = '', opener = null;
const fx = { pops: [], drops: [], rings: [], blooms: [], chain: null, pans: [], body: new Map() }, artRnd = mulberry32(7);
const still = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => store.set.calm || still.matches;
const nf = (n) => n.toLocaleString('ko-KR'), put = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
const easeOut = (q) => 1 - (1 - q) ** 3, backOut = (q) => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const readColors = () => { const s = getComputedStyle(root); for (const k of ['paper', 'paper-line', 'tape', 'ink', 'ink-2', 'ink-3', 'danger', 'good', 'accent', 'on-accent', 'surface', 'stain']) C[k] = s.getPropertyValue('--' + k).trim(); };

/* 크기 */
function fit() {
  const wide = innerWidth >= 768, low = innerHeight < 700; root.toggleAttribute('data-wide', wide); root.toggleAttribute('data-low', low);
  readColors(); dpr = Math.min(devicePixelRatio || 1, 3); panH = low ? 40 : 52;
  const s = getComputedStyle(app), room = app.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - $('hud').offsetHeight - (wide ? 12 : panH + 16);
  scale = Math.max(0.38, Math.min((wide ? innerWidth * (innerWidth < 1024 ? 0.55 : 0.5) : app.clientWidth - 24) / VIEW.w, room / VIEW.h, 1.6));
  board.style.width = VIEW.w * scale + 'px'; board.style.height = VIEW.h * scale + 'px';
  board.width = Math.round(VIEW.w * scale * dpr); board.height = Math.round(VIEW.h * scale * dpr);
  root.style.setProperty('--bw', Math.max(296, VIEW.w * scale) + 'px'); root.style.setProperty('--k', scale.toFixed(3)); root.toggleAttribute('data-small', scale < 0.86);
  if (inked !== scale * dpr) { inked = scale * dpr; for (const f of FRUITS) sprites[f.lv] = paintFruit(f.lv, inked); } // 크기가 그대로면 다시 칠하지 않는다
  if (!layer) { layer = canvas(BOARD.W * 2, BOARD.H * 2); layer.getContext('2d').scale(2, 2); }
  paper = paintPaper(); back = canvas(board.width, board.height); stale = ui = true; drawNext();
  if (state === 'title') demo();
}
function paintPaper() { // 종이 결과 테이프
  const cv = canvas(board.width, board.height), x = cv.getContext('2d'), k = scale * dpr, r = mulberry32(3); x.scale(k, k);
  x.fillStyle = C.paper; x.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 2600; i++) { x.globalAlpha = 0.5 * r(); x.fillStyle = C['paper-line']; x.fillRect(r() * VIEW.w, r() * VIEW.h, 0.8 + r() * 1.6, 0.8 + r() * 0.8); }
  x.globalAlpha = 0.9; x.fillStyle = C.tape;
  x.fillRect(0, BOARD.dangerY - 26, VIEW.pad, VIEW.h); x.fillRect(VIEW.w - VIEW.pad, BOARD.dangerY - 26, VIEW.pad, VIEW.h); x.fillRect(0, BOARD.floorY, VIEW.w, VIEW.pad);
  return cv;
}
function backdrop() { // 종이에 물감 자국을 얹은 그림. 자국이 늘었을 때만 다시 합친다
  if (!stale) return back;
  const x = back.getContext('2d'), k = scale * dpr; stale = false;
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(paper, 0, 0); x.setTransform(k, 0, 0, k, VIEW.pad * k, 0);
  x.save(); x.beginPath(); x.rect(0, 0, BOARD.W, BOARD.floorY); x.clip(); x.globalCompositeOperation = C.stain; x.drawImage(layer, 0, 0, BOARD.W, BOARD.H); x.restore();
  return back;
}
const stain = (x, y, r, color, rnd, strength) => { stampBloom(layer, x, y, r, color, rnd, strength); stale = true; };
const wash = () => { layer.getContext('2d').clearRect(0, 0, BOARD.W, BOARD.H); fx.pops.length = fx.drops.length = fx.rings.length = fx.blooms.length = 0; fx.chain = null; stale = true; };

/* 입력: 끌어서 맞추고, 놓으면 떨어진다 */
const toX = (clientX) => { const b = board.getBoundingClientRect(); return BOARD.W / 2 + ((clientX - (b.left + b.right) / 2) / scale) * 1.12; }; // 1.12배로 움직여 손끝이 화면 끝에 가지 않아도 벽에 닿는다
app.addEventListener('pointerdown', (e) => { // 상자 바깥에서 끌어도 된다. 먼저 닿은 손가락만 따라간다
  if (e.target.closest('button,#hud,.panel') || e.button > 0 || (pid !== null && !e.isPrimary)) return;
  if (state === 'title') return poke(e);
  if (state === 'play') { pid = e.pointerId; aimX = toX(e.clientX); app.setPointerCapture(pid); }
});
app.addEventListener('pointermove', (e) => { if (state === 'play' && (e.pointerId === pid || (pid === null && e.pointerType === 'mouse'))) aimX = toX(e.clientX); });
app.addEventListener('pointerup', (e) => { if (e.pointerId !== pid) return; pid = null; if (state === 'play' && e.clientY > board.getBoundingClientRect().top - 8) drop(); }); // 상자 위로 올려서 떼면 취소
app.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) pid = null; });
const keys = new Set();
addEventListener('keydown', (e) => { // 글쇠 자리(code)로 읽어 한글 입력 상태에서도 듣는다
  const c = e.code || e.key, esc = e.key === 'Escape', on = document.activeElement;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (esc && dismiss()) return e.preventDefault();
  if (state === 'title' && c === 'Enter' && !openId() && on === document.body) return start();
  if (state !== 'play' || (on.closest('#hud') && (c === 'Enter' || c === 'Space'))) return; // Tab으로 고른 버튼은 그 버튼이 눌린다
  if (c === 'ArrowLeft' || c === 'ArrowRight') keys.add(c);
  else if (['Space', 'ArrowDown', 'Enter', 'NumpadEnter'].includes(c)) { if (!e.repeat) drop(); }
  else if (c === 'KeyS' || c === 'KeyT') { if (!e.repeat) act(c === 'KeyS' ? 'swap' : 'tilt'); }
  else if (c === 'KeyP' || esc) pause();
  else return;
  e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function drop() { // 거의 맺혔을 때 놓은 것은 기억했다가 맺히는 순간 떨어뜨린다
  const wait = world.readyAt - world.t; if (wait <= 0) dropFruit(world, aimX); else if (wait <= 0.22) queued = aimX;
}
function act(kind) {
  if (state !== 'play') return;
  if (kind === 'swap' && world.swaps && world.hold === world.next) return toast('다음도 같은 과일이에요');
  if (kind === 'swap' ? swapNext(world) : tiltPaper(world)) { drawNext(true); if (kind === 'swap') swapAt = clock; buzz(12); }
}
function poke(e) { // 첫 화면의 과일을 누르면 웃으며 눌린다
  const q = board.getBoundingClientRect(), x = (e.clientX - q.left) / scale - VIEW.pad, y = (e.clientY - q.top) / scale, b = world.bodies.find((o) => Math.hypot(o.x - x, o.y - y) < o.r);
  if (b) { const s = body(b.id); s.born = clock; s.enter = false; squash(b.id, 0.17, Math.PI / 2); splash(x, y, FRUITS[b.lv - 1], 8, 0.8); buzz(8); }
}
// 효과음. data:audio/mpeg;base64 주소를 넣는다. 비어 있으면 무음이고 설정에서도 숨긴다
const SOUND = { drop: '', merge: '', over: '' }, pool = {};
function sound(kind, lv = 5) {
  if (!store.set.sound || !SOUND[kind]) return;
  const list = pool[kind] || (pool[kind] = Array.from({ length: 4 }, () => { const a = new Audio(SOUND[kind]); a.preservesPitch = a.webkitPreservesPitch = false; return a; }));
  const a = list.shift(); list.push(a); a.playbackRate = kind === 'merge' ? 1.7 - lv * 0.09 : 1; a.currentTime = 0;
  const p = a.play(); if (p) p.catch(() => {}); // 소리가 막혀도 게임은 이어진다
}
function buzz(ms) { if (store.set.haptic && navigator.vibrate) navigator.vibrate(ms); } // iPhone에는 진동 API가 없다

/* 상태 */
function start(m = mode) {
  mode = m; runDate = todayKST(); store = loadAll(); clearSession(); dayBest = (loadDaily(runDate) || { score: 0 }).score;
  world = createWorld({ mode, seed: mode === 'daily' ? dailySeed(runDate) : randomSeed() });
  wash(); fx.body.clear(); fx.pans.length = shown = 0; setState('play'); drawNext(); hud();
}
function setState(s) {
  state = s; app.dataset.state = s; $('title').hidden = s !== 'title'; pid = queued = null; keys.clear(); ui = true;
  if (s !== 'title') return document.activeElement.blur();
  store = loadAll(); mode = 'classic'; for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode); demo(true); modeTips();
}
function modeTips() { const b = store.best.score, d = loadDaily(todayKST()); put('tipC', b ? '최고 ' + nf(b) : '매번 다른 순서'); put('tipD', d ? '오늘 최고 ' + nf(d.score) : '모두 같은 순서'); }
function demo(enter) { // 첫 화면. 작은 과일부터 차례로 나타난다. 버튼에 닿는 과일은 뺀다
  const r = mulberry32(758), top = ($('title').lastElementChild.getBoundingClientRect().bottom - board.getBoundingClientRect().top) / scale - 6;
  world = createWorld({ seed: 11 }); world.asleep = true; wash(); if (enter) fx.body.clear();
  for (const [lv, x, y] of [...PILE].sort((a, b) => a[0] - b[0])) {
    const b = makeBody(world, lv, x, y), f = FRUITS[lv - 1], s = body(b.id); b.a = b.pa = (r() - 0.5) * 0.8; b.touchedAt = 0;
    if (enter) { s.enter = true; s.born = calm() ? -9 : clock + b.id * 0.032; }
    if (y - (scale < 0.5 ? 0 : b.r) < top) continue;
    world.bodies.push(b); stain(x, y - b.r * 0.2, b.r * 1.42, f.color.body, r, 1.15);
  }
}
function pause() { if (state === 'play') { setState('paused'); openSheet('pause-sheet'); saveSession(world, runDate); } }
function resume() { closeSheet(); clearSession(); setState('play'); last = 0; }
function home() { closeSheet(); clearSession(); setState('title'); }
function finish() { // 끝나는 순간 저장한다. 연출 도중에 앱이 닫혀도 기록이 남는다
  if (state === 'ending') return;
  lastResult = finishRun(world, runDate); store = loadAll(); setState('ending'); clearSession(); endAt = clock;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', pause);
for (const [id, name] of [['pause-sheet', '일시정지'], ['settings', '설정'], ['confirm', '확인'], ['dex', '도감과 업적'], ['result', '결과'], ['textsheet', '글 복사']]) $('toast').insertAdjacentHTML('beforebegin', `<section class="sheet" id="${id}" role="dialog" aria-modal="true" aria-label="${name}" tabindex="-1"></section>`);
const openId = () => (document.querySelector('.sheet.open') || { id: '' }).id;
function openSheet(id) {
  lastSheet = openId(); if (!lastSheet) opener = document.activeElement;
  for (const s of all('.sheet')) s.classList.toggle('open', s.id === id); $('scrim').classList.add('open'); app.inert = true;
  fillSheet(id); const el = $(id), text = el.querySelector('textarea'); el.scrollTop = 0; el.focus({ preventScroll: true }); if (text) text.select();
}
function closeSheet() { for (const s of all('.open')) s.classList.remove('open'); app.inert = false; if (state === 'title' && opener) opener.focus({ preventScroll: true }); opener = null; }
function dismiss() { // Escape와 시트 바깥 누르기. 한 단계만 뒤로 간다
  const id = openId();
  if (id === 'textsheet') openSheet('result');
  else if (id === 'confirm') openSheet(state === 'paused' && lastSheet !== 'settings' ? 'pause-sheet' : 'settings');
  else if (id === 'settings' && state === 'paused') openSheet('pause-sheet');
  else if (id === 'pause-sheet') resume(); else if (id === 'result') home(); else closeSheet();
  return !!id;
}
$('scrim').onclick = () => { if (!['pause-sheet', 'result'].includes(openId())) dismiss(); };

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

/* 시트 내용 */
function icon(cv, lv, off) { const s = 56, x = cv.getContext('2d'), big = cv.clientWidth > 60, k = dpr * (big ? 1.4 : 1), r = big ? 23 : 20; cv.width = cv.height = s * k; x.scale(k, k); if (off) drawGhost(x, sprites, lv, s / 2, s / 2 + 2, r, C.paper); else drawFruit(x, sprites, lv, s / 2, s / 2 + 2, r, 0); }
const icons = (el) => { for (const c of all('[data-icon]', el)) icon(c, +c.dataset.icon, c.hasAttribute('data-off')); };
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('on'), 2400); }
const seasonOf = (f) => `${f.season[0]}~${f.season[1]}월`, inSeason = (f) => { const m = +todayKST().slice(5, 7); return m >= f.season[0] && m <= f.season[1]; };
const btn = (cls, act, text, to = '') => `<button class="${cls}" data-do="${act}" data-to="${to}">${text}</button>`;
const sheetBody = {
  'pause-sheet': () => `<h2>잠깐 멈췄어요</h2><p>${mode === 'daily' ? '오늘의 과일' : '클래식'}, ${nf(world.score)}점</p>${btn('main', 'resume', '계속하기')}<div class="two">${btn('sub', 'sheet', '설정', 'settings')}${btn('sub', 'sheet', '그만두기', 'confirm')}</div>`,
  confirm: () => ((state === 'paused' && lastSheet !== 'settings') ? `<h2>이 판을 끝낼까요?</h2><p>지금까지의 ${nf(world.score)}점은 기록에 남아요.</p>${btn('main', 'quit', '끝내고 결과 보기')}${btn('sub" style="margin-top:8px', 'sheet', '계속할래요', 'pause-sheet')}`
    : `<h2>기록을 모두 지울까요?</h2><p>최고 점수, 최근 20판, 도감, 업적이 지워져요. 되돌릴 수 없어요.</p>${btn('main" style="background:var(--danger);color:var(--surface)', 'wipe', '기록 지우기')}${btn('sub" style="margin-top:8px', 'sheet', '그대로 둘래요', 'settings')}`),
  settings: () => { const s = store.set, sw = (k, name, note) => `<div class="opt"><div>${name}<small>${note}</small></div><button class="sw" role="switch" aria-label="${name}" aria-checked="${s[k]}" data-set="${k}"></button></div>`;
    return `<h2>설정</h2>${SOUND.merge ? sw('sound', '효과음', '떨어질 때와 합칠 때') : ''}${navigator.vibrate ? sw('haptic', '진동', '합칠 때 짧게') : ''}${sw('guide', '가이드선', '떨어질 자리를 점선으로')}${sw('calm', '움직임 줄이기', '흔들림과 정지 효과를 꺼요')}
    <div class="opt"><div>화면 색</div><div class="seg">${[['auto', '자동'], ['light', '밝게'], ['dark', '어둡게']].map(([v, n]) => `<button data-theme-set="${v}" aria-pressed="${s.theme === v}">${n}</button>`).join('')}</div></div>
    ${btn('link" style="color:var(--danger)', 'sheet', '기록 지우기', 'confirm')}${btn('sub', state === 'paused' ? 'sheet' : 'close', '닫기', 'pause-sheet')}`; },
  dex: () => `<h2>도감 ${Object.keys(store.dex).length}/11</h2><div class="grid">${FRUITS.map((f) => { const d = store.dex[f.lv], end = f.lv === MAX_LV, when = d ? (inSeason(f) ? '지금 제철' : seasonOf(f)) : f.lv + '단계';
    return `<div class="card ${d ? '' : 'off'} ${d && inSeason(f) ? 'now' : ''} ${end ? 'last' : ''}"><canvas data-icon="${f.lv}" ${d ? '' : 'data-off'}></canvas><div>${d ? f.name : '?'}<small>${when}</small>${end ? `<small>${d ? `모두 ${nf(d.n)}통` : '마지막 과일'}</small>` : ''}</div></div>`; }).join('')}</div>
    <h2>업적 ${Object.keys(store.ach).length}/12</h2>${ACHIEVEMENTS.map((a) => `<div class="ach ${store.ach[a.id] ? 'on' : ''}"><i></i><div><b>${a.name}</b><span>${a.how}</span></div></div>`).join('')}<div class="foot">${btn('sub', 'close', '닫기')}</div>`,
  result: () => { const { run, isBest, prev, newAch } = lastResult, diff = run.score - prev, best = (run.mode === 'daily' ? '오늘 ' : '') + '최고';
    return `<h2>${isBest && prev ? '새 최고 기록이에요' : '그림이 완성됐어요'}</h2><div class="res"><img alt="이번 판의 그림" src="${cardImage(run, 0.35)}"><div><div class="num">${nf(run.score)}</div><span class="badge">${!prev ? '첫 기록' : diff > 0 ? `${best}보다 +${nf(diff)}` : diff ? `${best}까지 ${nf(-diff)}점` : `${best}와 같은 점수`}</span>
    <dl><dt>가장 큰 과일</dt><dd>${FRUITS[run.lv - 1].name}</dd><dt>최대 연쇄</dt><dd>${run.chain}</dd><dt>놓은 과일</dt><dd>${run.drops}알</dd><dt>도감</dt><dd>${Object.keys(store.dex).length}/11</dd></dl></div></div>
    ${newAch.length ? `<p style="margin:6px 0 2px;font-weight:600;color:var(--good)">새 업적: ${newAch.map((id) => ACHIEVEMENTS.find((a) => a.id === id).name).join(', ')}</p>` : ''}
    ${btn('main', 'again', '다시 하기')}<div class="two">${btn('sub', 'save', '그림 저장')}${btn('sub', 'copy', '기록 복사')}</div><div class="two"><a class="link" href="${tipHref(run)}">피클에게 전략 묻기</a>${btn('link', 'home', '처음으로')}</div>`; },
  textsheet: () => `<h2>글을 길게 눌러 복사해 주세요</h2><textarea readonly>${shareText(lastResult.run, APP)}</textarea>${btn('sub', 'sheet', '닫기', 'result')}`,
};
function fillSheet(id) { $(id).innerHTML = sheetBody[id](); icons($(id)); }

/* 공유 카드 1080×1350 */
function cardImage(run, k = 1) {
  const cv = canvas(1080 * k, 1350 * k), x = cv.getContext('2d'); x.scale(k, k);
  const f = FRUITS[run.lv - 1], [, m, dd] = run.date.split('-').map(Number), sh = layer.width * 1218 / 960; // 종이와 같은 비율로 자른다
  x.fillStyle = '#DCE5E3'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = 'rgba(36,42,58,.10)'; x.fillRect(66, 74, 960, 1218); x.fillStyle = '#FBFAF4'; x.fillRect(60, 60, 960, 1218);
  x.save(); x.beginPath(); x.rect(60, 60, 960, 1218); x.clip(); x.globalCompositeOperation = 'multiply'; // 이번 판에 번진 물감
  x.drawImage(layer, 0, BOARD.floorY * 2 - sh, layer.width, sh, 60, 60, 960, 1218); x.restore();
  x.fillStyle = 'rgba(235,220,164,.92)'; for (const [tx, ty, a] of [[60, 60, -0.72], [1020, 60, 0.72], [60, 1278, 0.72], [1020, 1278, -0.72]]) { x.save(); x.translate(tx, ty); x.rotate(a); x.fillRect(-92, -26, 184, 52); x.restore(); }
  const S = paintFruit(run.lv, 210 / f.r), d = 420 * SPRITE_PAD; x.drawImage(S, 540 - d / 2, 550 - d / 2, d, d); x.save(); x.translate(540, 550); drawFace(x, f, 210, 'happy', 0, false, 0); x.restore();
  x.lineJoin = 'round'; x.strokeStyle = '#FBFAF4'; // 글자마다 종이색 테두리를 두른다
  const say = (text, y, size, face, color, edge) => { type(x, size, face); x.lineWidth = edge; x.strokeText(text, 540, y); x.fillStyle = color; x.fillText(text, 540, y); };
  say(APP, 196, 62, 'Jua', '#242A3A', 14); say(`${m}월 ${dd}일, ${run.mode === 'daily' ? '오늘의 과일' : '클래식'}`, 252, 34, '600', '#4A5266', 10);
  say(nf(run.score), 986, 168, 'Jua', '#242A3A', 18); say(`${f.name}까지, 연쇄 ${run.chain}`, 1056, 40, '600', '#4A5266', 10);
  const R = (i) => 17 + i * 2.6; let cx = 540 - (FRUITS.reduce((n, g, i) => n + 2 * R(i), 0) + 160) / 2; // 진화 바와 같은 줄
  FRUITS.forEach((g, i) => { cx += R(i); if (i < run.lv) drawFruit(x, sprites, g.lv, cx, 1168, R(i), 0); else drawGhost(x, sprites, g.lv, cx, 1168, R(i), '#FBFAF4'); cx += R(i) + 16; });
  return cv.toDataURL('image/png');
}
function saveCard() { // 내려받기가 막히면 길게 눌러 저장하도록 시트의 그림도 원래 크기로 바꾼다
  const url = cardImage(lastResult.run), a = document.createElement('a'); a.href = url; a.download = `mulgam-${lastResult.run.date}.png`; document.body.appendChild(a); a.click(); a.remove();
  $('result').querySelector('img').src = url; toast('저장되지 않으면 그림을 길게 눌러 주세요');
}

/* 넓은 화면의 좌우 판 */
function panels() {
  if (!root.hasAttribute('data-wide')) return;
  const n = world.made, row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, key = (a, ...b) => row(a, b.map((c) => `<kbd>${c}</kbd>`).join(' '));
  $('panelL').innerHTML = `<h2>물감 칸</h2><ul>${FRUITS.map((f) => `<li class="${n[f.lv] ? '' : 'off'}"><canvas data-icon="${f.lv}" ${n[f.lv] ? '' : 'data-off'}></canvas>${f.name}<small>${n[f.lv] ? n[f.lv] + '알' : f.lv + '단계'}</small></li>`).join('')}</ul>`; icons($('panelL'));
  $('panelR').innerHTML = `${state === 'title' ? '' : `<h2>이번 판</h2><dl>${row('놓은 과일', world.drops + '알')}${row('합체', world.merges + '번')}${row('최대 연쇄', world.bestCombo)}</dl>`}<h2>키보드</h2><dl>${key('옮기기', '←', '→')}${key('놓기', 'Space')}${key('바꾸기', 'S')}${key('기울이기', 'T')}${key('일시정지', 'P')}${key('닫기', 'Esc')}</dl>`;
}

/* 버튼 */
const DO = { // data-do 이름대로 움직인다
  resume, home, close: closeSheet, save: saveCard, sheet: (to) => openSheet(to), again: () => { closeSheet(); start(); },
  quit: () => { if (world.drops) { closeSheet(); finish(); } else home(); },
  copy: () => { if (copyText(shareText(lastResult.run, APP))) toast('기록을 복사했어요'); else openSheet('textsheet'); },
  wipe: () => { resetAll(); store = loadAll(); dayBest = 0; if (state === 'paused') openSheet('pause-sheet'); else closeSheet(); modeTips(); hud(); toast('기록을 지웠어요'); }, // 하던 판은 남는다
};
document.addEventListener('click', (e) => {
  const at = (q) => e.target.closest(q), d = at('[data-do]'), t = at('[data-set]'), th = at('[data-theme-set]'), m = at('[data-mode]');
  if (d) DO[d.dataset.do](d.dataset.to);
  if (t) { store.set = saveSet({ [t.dataset.set]: !store.set[t.dataset.set] }); t.setAttribute('aria-checked', store.set[t.dataset.set]); }
  if (th) { store.set = saveSet({ theme: th.dataset.themeSet }); for (const o of all('[data-theme-set]')) o.setAttribute('aria-pressed', o === th); applyTheme(); }
  if (m) { mode = m.dataset.mode; for (const o of all('[data-mode]')) o.setAttribute('aria-pressed', o === m); }
});
for (const [id, run] of [['swap', () => act('swap')], ['tilt', () => act('tilt')], ['pause', pause], ['go', () => start()]]) $(id).onclick = (e) => { if (e.detail) $(id).blur(); run(); }; // 누른 버튼에 초점을 남기지 않는다
function applyTheme() { const t = store.set.theme; if (t === 'auto') root.removeAttribute('data-theme'); else root.dataset.theme = t; fit(); }

/* 매 프레임 */
function loop(now) {
  requestAnimationFrame(loop); if (state === 'paused' && now - last < 90) return; // 멈춘 동안은 드물게 그린다
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; clock += dt;
  let alpha = 1;
  if (state === 'play') {
    for (const k of keys) aimX = holdX(world, aimX + (k === 'ArrowLeft' ? -1 : 1) * 260 * dt);
    if (queued !== null && world.t >= world.readyAt) { dropFruit(world, queued); queued = null; }
    alpha = advance(world, dt); if (calm()) world.hitstop = 0; onEvents();
  }
  if (state === 'play' || state === 'ending') hud(dt);
  draw(alpha, dt); if (ui || panLive) drawPans(); if (ui) { ui = false; panels(); }
  if (state === 'ending' && clock - endAt > 1.6) { setState('result'); openSheet('result'); }
}
let sized = 0; const refit = () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(fit); };
addEventListener('resize', refit); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refit);
applyTheme(); setState('title'); hud();
const kept = loadSession(); // 판 도중에 닫혔으면 이어서 한다. 물감 자국은 과일의 자리에 다시 번진다
if (kept) {
  world = kept.world; mode = world.mode; runDate = kept.date; dayBest = (loadDaily(runDate) || { score: 0 }).score; wash(); fx.body.clear();
  for (const b of world.bodies) if (b.lv > 1) { const f = FRUITS[b.lv - 2]; stain(b.x, b.y, f.r * 1.6, f.color.body, artRnd); }
  setState('play'); hud(); drawNext(); pause();
}
requestAnimationFrame(loop);
if (document.fonts) document.fonts.ready.then(refit);
