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
  const wide = innerWidth >= 768, low = innerHeight < 700; root.toggleAttribute('data-low', low); root.style.setProperty('--foot', '0px');
  readColors(); dpr = Math.min(devicePixelRatio || 1, 3); panH = low ? 40 : 52;
  const s = getComputedStyle(app), room = app.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - $('hud').offsetHeight - (wide ? 12 : panH + 16);
  scale = Math.max(0.38, Math.min((wide ? innerWidth * (innerWidth < 1024 ? 0.55 : 0.5) : app.clientWidth - 24) / VIEW.w, room / VIEW.h, 1.6));
  if (!wide) root.style.setProperty('--foot', clamp(Math.floor(room - VIEW.h * scale), 0, 72) + 'px'); // 남는 높이를 먼저 아래 탭 자리로 비운다. 상자는 줄이지 않는다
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
for (const [id, name] of [['pause-sheet', '일시정지'], ['settings', '설정'], ['confirm', '확인'], ['dex', '도감과 업적'], ['textsheet', '글 복사']]) $('toast').insertAdjacentHTML('beforebegin', `<section class="sheet" id="${id}" role="dialog" aria-modal="true" aria-label="${name}" tabindex="-1"></section>`);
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
