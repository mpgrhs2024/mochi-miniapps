// 화면. 단추, 벽글, 방 결과, 찬장, 친구 함정, 함정 심기, 카드, 설정.
'use strict';
const $ = id => document.getElementById(id), cv = $('room'), app = $('app');
const today = () => dayKey(Date.now()), show = (el, on) => { el.hidden = !on; };
const Screen = {
  whyUntil: 0, skipOpen: false,
  view(name) { app.dataset.view = name; },
  enter() {                                         // 방에 들어왔을 때
    const p = Play; this.view(p.kind === 'plant' ? 'bury' : 'play'); this.skipOpen = false; this.say(''); this.label(); this.helps();
    if (p.kind === 'room' && matchMedia('(pointer: fine)').matches && !allRooms().some(r => r.처음 || r.깸)) this.say('← →로 걷고 Space로 뛰어요. R은 다시.', 9e9);
    cv.setAttribute('aria-label', `${$('title').textContent}. 두부를 냉장고까지 데려가세요. ${ROOMS[p.no - 1].wall[0]}`);
    if (!Store.ok) this.say('이 기기에서는 기록이 남지 않아요. 게임은 그대로 할 수 있어요.', 6000);
  },
  label() {
    const p = Play, day = today(); $('title').textContent = { room: `${p.no}번 방`, day: `오늘의 방, ${Number(p.day.slice(5, 7))}월 ${Number(p.day.slice(8))}일`, gift: '친구 함정', test: '내 함정 깨 보기', plant: '함정 심기' }[p.kind];
    $('count').textContent = p.kind === 'plant' ? `${p.no}번 방` : `${this.count()}번 눌림`;
    $('openDay').toggleAttribute('aria-current', p.kind === 'day'); $('openGift').toggleAttribute('aria-current', p.kind === 'gift'); const r = Store.read('day:' + day); $('openDay').classList.toggle('did', !!(r && r.깸)); $('openDay').setAttribute('aria-label', r && r.깸 ? '오늘의 방, 오늘 것은 깼어요' : '오늘의 방');
  },
  count() {                                         // 처음 깨는 중이면 지금까지 모두, 아니면 이번에 눌린 것만
    const p = Play; if (p.result) return p.result.count; if (p.kind === 'room') { const r = roomRec(p.no); return r.깸 ? p.visit : r.처음; }
    if (p.kind === 'day') { const r = Store.read('day:' + p.day); return r && !r.깸 ? r['눌린 횟수'] : p.visit; }
    if (p.kind === 'gift') { const r = (Store.read('got') || []).find(q => q.재료 === p.food); return r && !r.깸 ? r['눌린 횟수'] : p.visit; } return p.visit;
  },
  lost(text) {                                      // 눌릴 때마다 적는다
    const p = Play;
    if (p.kind === 'room') { if (!roomRec(p.no).깸) Store.update('room:' + p.no, ROOM0, v => { v.처음++; }); }
    if (p.kind === 'day') { const r = Store.read('day:' + p.day); if (!r || !r.깸) Store.update('day:' + p.day, { 방: p.no, '눌린 횟수': 0, 깸: false }, v => { v['눌린 횟수']++; }); }
    if (p.kind === 'gift') this.got(1, false);
    this.label(); this.helps(); this.say(text, 3000); if (!Store.ok && p.visit === 1) this.say(text + ' (이 기기에서는 기록이 남지 않아요)', 4000);
  },
  got(more, won) { const p = Play, old = (Store.read('got') || []).find(q => q.재료 === p.food); if (old && old.깸) return; Store.push('got', { 재료: p.food, 방: p.no, '눌린 횟수': (old ? old['눌린 횟수'] : 0) + more, 깸: won }, q => q.재료 === p.food); },
  won(w) {                                          // 깬 순간. 결과를 적고 돌려준다
    const p = Play, before = allRooms(), out = { kind: p.kind, no: p.no, name: ROOMS[p.no - 1].name, stamp: p.visit === 0, slow: p.speed < 1, day: p.day, food: p.food };
    if (p.kind === 'room') {
      const was = roomRec(p.no), open = Math.floor(stamps() / 3); out.count = was.깸 ? p.visit : was.처음;
      Store.update('room:' + p.no, ROOM0, v => { v.깸 = true; v.최소 = v.최소 === null ? p.visit : Math.min(v.최소, p.visit); if (!p.visit) v.도장 = true; });
      const now = Math.floor(stamps() / 3); if (now > open && now < SKIN.length) out.skin = SKIN_NAME[now];
      if (!was.깸 && ROOMS.every(r => roomRec(r.n).깸)) { out.sum = allRooms().reduce((a, r) => a + r.처음, 0); out.rank = rank(out.sum); }
    } else out.count = this.count();
    if (p.kind === 'day') { const r = Store.read('day:' + p.day); if (!r || !r.깸) Store.update('day:' + p.day, { 방: p.no, '눌린 횟수': 0, 깸: false }, v => { v.깸 = true; }); }
    if (p.kind === 'gift') this.got(0, true);
    if (p.kind === 'test') out.sprung = w.sprung > 0;
    if (p.kind !== 'room' && !before[p.no - 1].깸) out.name = '';
    return out;
  },
  hush() { this.say(''); show($('askHint'), false); show($('skip'), false); show($('help'), false); },
  done(r) {                                         // 다시보기가 끝난 뒤
    this.view('done'); this.label(); note(r); const day = r.kind === 'day', gift = r.kind === 'gift', test = r.kind === 'test', next = r.no % ROOMS.length + 1, room = r.kind === 'room';
    $('next').textContent = test ? (r.sprung ? '비밀 재료 받기' : '다시 깨 보기') : r.rank ? '오늘의 방 하러 가기' : room && r.no < ROOMS.length ? '다음 방' : '하던 방으로 가기';
    show($('plant'), room && PLANT.includes(r.no)); show($('makeCard'), !test); $('makeCard').parentElement.classList.toggle('one', !(room && PLANT.includes(r.no))); show($('makeCard').parentElement, !test);
    show($('askBrag'), !test); show($('dayMore'), day); show($('replyMore'), gift); if (gift) $('reply').value = `두부 살려 답장\n네 함정에 ${r.count}번 눌리고 나왔어.\n비밀 재료: ${r.food}`;
    this.say(test ? (r.sprung ? '깼어요. 이제 친구에게 보낼 수 있어요.' : '함정이 한 번도 안 움직였어요. 함정을 지나서 깨 보세요.') : r.skin ? `${r.skin} 모습이 열렸어요. 설정에서 고르세요.` : '', 9e9); if (document.activeElement === document.body || document.activeElement === cv) $('next').focus({ preventScroll: true });
    this.doneNext = next;
  },
  helps() { const p = Play, playing = p.kind !== 'plant' && p.kind !== 'test' && p.phase !== 'done'; show($('askHint'), playing && p.kind === 'room' && this.count() >= 5); show($('skip'), playing && p.kind === 'room' && p.no < ROOMS.length && !roomRec(p.no).깸 && (this.count() >= 15 || p.spent >= 120)); this.skipOpen = !$('skip').hidden; show($('help'), !$('askHint').hidden || !$('skip').hidden); },
  say(text, ms = 3000) { $('why').textContent = text; this.whyUntil = text ? performance.now() + ms : 0; },
  pressed(b) { $('keyL').classList.toggle('on', !!(b & LEFT)); $('keyR').classList.toggle('on', !!(b & RIGHT)); $('keyJ').classList.toggle('on', !!(b & JUMP)); },
  wall(now) {                                       // 벽에 적는 글. 두부 뒤에 찍힌다
    const p = Play, room = p.w.room, n = room.n, d = this.count(); if (n === 1 && p.kind === 'room' && !p.show && p.phase !== 'done') poster(66, 74); if (p.show) return;
    if (p.phase === 'done') return this.result(now);
    const gift = p.trap ? GIFT[p.trap.k] : null, level = d >= 10 ? 2 : d >= 5 ? 1 : 0, last = gift && d >= 15 && d % 10 >= 5 ? room.wall[2] : gift && gift.hint; // 15번부터는 원래 방의 힌트와 번갈아 보여 준다
    const text = { room: room.wall[level], day: ['오늘은 이 방에 뭔가 하나가 더 있어요.', '어제 되던 길이 오늘은 안 될 수도 있죠.', last][level], gift: ['누가 이 방에 뭔가를 심었어요.', '바닥과 벽을 자세히 보세요.', last][level], test: '내 함정을 지나서 냉장고까지 가 보세요.', plant: '함정을 심을 칸을 고르세요.' }[p.kind];
    layer('words', () => {
      g.clearRect(0, 0, W, H);
      if (n === 1 && p.kind === 'room') { const h = words(text, 212, 32, { size: 14.5, wide: 188 }); words('빨간 것은 진짜 위험해요.\n나머지는 글쎄요.', 212, 38 + h, { size: 12, wide: 200, color: K.soft, bold: 700 }); }
      else if (n === 8) { const f = 13.5; g.font = `800 ${Math.max(f, 14.2 / zoom)}px ${FACE}`; const rows = wrap(text, 196, g.font).length, h = rows * Math.max(f, 14.2 / zoom) * 1.32 + 12; at(160, 20, () => { g.rotate(-.012); print(() => rr(-108, 0, 216, h, 1.5), K.tofu, 1.8, K.edge); for (const x of [-100, 100]) { oval(x, 6, 1.8); fill(K.edge); } words(text, 0, Math.max(f, 14.2 / zoom) + 6, { size: f, wide: 196, color: K.edge }); }); }
      else if (n === 11) words(text, 160, 27, { size: 14, wide: 290, color: K.tofu });
      else if (n === 12) { if (p.kind === 'room') words('모두 깼어요!', 150, 63, { size: 17 }); words(text, 146, p.kind === 'room' ? 79 : 66, { size: 13, wide: 190, color: K.soft, bold: 700 }); }
      else words(text, n === 7 ? 146 : 160, n === 7 ? 52 : 34, { size: 14.5, wide: n === 7 ? 220 : 286 });
    }, [p.kind, n, text, zoom.toFixed(2)].join());
  },
  result(now) {                                     // 방 결과는 벽에 큰 글자로 찍는다
    const r = Play.result, n = r.no, k = clamp((now - Play.doneAt) / 260, 0, 1), y = 34, cx = n === 12 ? 112 : 160, fit = (text, size, wide) => Math.min(size, size * wide / letterWidth(text, size));
    if (r.rank) { letters(r.rank, 124, y, fit(r.rank, 25, 214)); words(`${ROOMS.length === 12 ? '열두' : ROOMS.length + '개'} 방에서 모두\n${r.sum}번 눌렸어요.`, 96, y + 34, { size: 14, color: K.ink }); if (r.stamp) stampMark(196, y + 46, k); return; }
    const head = r.kind === 'test' ? (r.sprung ? '심기 성공' : '한 번 더') : r.name || (r.kind === 'day' ? '오늘의 방' : '친구 함정');
    if (n === 7) { letters(head, 64, 63, fit(head, 25, 104), { color: K.tofu }); if (r.kind !== 'test') { letters(`${r.count}번`, 160, 63, fit(`${r.count}번`, 29, 78), { color: K.green, out: .07 }); if (r.stamp) stampMark(222, 63, k); } return; } // 7번은 물 위에만 자리가 있다
    letters(head, cx, y, fit(head, 25, n === 12 ? 200 : 284), { color: K.tofu });
    if (r.kind !== 'test') letters(`${r.count}번`, r.stamp ? cx - 42 : cx, y + 50, 31, { color: K.green, out: .07 }); if (r.stamp && r.kind !== 'test') stampMark(cx + 56, y + 45, k);
  },
  plots(now) {                                      // 심을 수 있는 칸과 고른 칸
    const p = Play, [c, y] = [p.trap.c, p.trap.y]; g.setLineDash([3, 3]); for (const [a, b] of p.spots) { rr(a * T + 2.5, b * T + 2.5, 15, 15, 2); line(1.3, K.t5); } g.setLineDash([]);
    const q = calm ? 0 : Math.sin(now * .006) * 1.2; rr(c * T - 1 - q, y * T - 1 - q, 22 + q * 2, 22 + q * 2, 3); line(2.6); poly([[c * T + 10, y * T - 5 - q], [c * T + 3, y * T - 14 - q], [c * T + 17, y * T - 14 - q]]); fill(K.ink);
  },
};

// 피클에게 넘길 값. 링크는 고정된 문장이라, 읽을 것을 여기에 적어 둔다
function note(r, more = {}) {
  const v = { 방: r.kind === 'day' ? '오늘의 방' : r.kind === 'gift' ? '친구가 함정을 심은 방' : `${r.no}번 방`, '눌린 횟수': r.count }; if (r.slow) v.빠르기 = '천천히'; if (r.food) v['비밀 재료'] = r.food; if (r.rank) v['붙은 이름'] = r.rank; Store.write('now', { ...v, ...more });
}
function hintNote() { const n = Play.no; Store.write('now', { '막힌 방': `${n}번 방`, '눌린 횟수': Screen.count(), '깨는 법': ROOMS[n - 1].how }); }

// 방으로 가기
const goRoom = n => { Play.no = n; enter('room', { no: n }); };
function goDay() { const key = today(), q = dayGift(key); enter('day', { no: q.room, trap: q, day: key }); }
function goGift(q) { const food = toFoods(q.room, q.k, q.c, q.y).join(' '); enter('gift', { no: q.room, trap: q, food }); }
function goPlant(n, old) { const spots = plots(ROOMS[n - 1]), [c, y] = spots[Math.floor(spots.length / 2)]; const trap = old || { k: 0, c, y }; enter('plant', { no: n, trap, spots }); drawKinds(); }
function drawKinds() {
  const p = Play; $('kinds').replaceChildren(...GIFT.map((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === p.trap.k)); b.onclick = () => { setPlot({ k: i }); }; return b; })); setPlot({});
}
function setPlot(more) { const p = Play; p.trap = { ...p.trap, ...more }; p.w = newWorld(ROOMS[p.no - 1], p.trap); [...$('kinds').children].forEach((b, i) => b.setAttribute('aria-checked', String(i === p.trap.k))); $('kindTell').textContent = GIFT[p.trap.k].tell; const i = p.spots.findIndex(([c, y]) => c === p.trap.c && y === p.trap.y); $('cellName').textContent = `${i + 1} / ${p.spots.length}`; $('cellName').setAttribute('aria-label', `${p.spots.length}칸 가운데 ${i + 1}번째`); }
const stepPlot = d => { const p = Play, i = p.spots.findIndex(([c, y]) => c === p.trap.c && y === p.trap.y), [c, y] = p.spots[(i + d + p.spots.length) % p.spots.length]; setPlot({ c, y }); };

// 단추
const live = b => { b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
function fingers(el, jump) {
  const dir = e => { const r = el.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (resume()) { /* 이 누름부터 이어진다 */ } if (skipShow()) return; try { el.setPointerCapture(e.pointerId); } catch (x) { /* 이미 뗀 손가락 */ } Pad.fingers.set(e.pointerId, { jump, dir: dir(e), order: ++Pad.order }); send(e.timeStamp); });
  if (!jump) el.addEventListener('pointermove', e => { const f = Pad.fingers.get(e.pointerId); if (!f) return; const d = dir(e); if (d !== f.dir) { f.dir = d; f.order = ++Pad.order; send(e.timeStamp); } });
}
fingers($('walk'), false); fingers($('jump'), true);
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, e => { if (Pad.fingers.delete(e.pointerId)) send(e.timeStamp); }, true);
for (const el of [$('pads'), cv]) for (const n of ['touchstart', 'touchmove', 'contextmenu', 'dblclick', 'selectstart']) el.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
cv.addEventListener('pointerdown', e => { if (resume() || skipShow()) return; if (Play.kind === 'plant') { cv.setPointerCapture(e.pointerId); Pad.drag = e.pointerId; dragPlot(e); } });
cv.addEventListener('pointermove', e => { if (Play.kind === 'plant' && Pad.drag === e.pointerId) dragPlot(e); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { Pad.drag = null; });
function dragPlot(e) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 16 - .5, y = (e.clientY - r.top) / r.height * 12 - .5; let best = null, far = 1e9; for (const [a, b] of Play.spots) { const d = (a - x) ** 2 + ((b - y) * 1.15) ** 2; if (d < far) { far = d; best = [a, b]; } } if (best[0] !== Play.trap.c || best[1] !== Play.trap.y) setPlot({ c: best[0], y: best[1] }); }
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return; const k = KEYS[e.code];
  if (app.dataset.view !== 'play') { if (app.dataset.view === 'bury' && (k === 'left' || k === 'right') && !e.target.closest('.kinds')) { e.preventDefault(); stepPlot(k === 'left' ? -1 : 1); } if (e.code === 'KeyR' && app.dataset.view === 'done' && Play.kind === 'room') goRoom(Play.no); return; }
  if (e.code === 'KeyR') { if (Play.phase === 'play') begin(false); return; } if (!k || (k === 'jump' && e.target.closest('button, a') && e.code === 'Space')) return; e.preventDefault(); if (e.repeat) return;
  resume(); if (skipShow()) return; Pad.keys.add(k); if (k !== 'jump') Pad.side = k === 'left' ? LEFT : RIGHT; send(e.timeStamp);
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k && Pad.keys.delete(k)) send(e.timeStamp); });
addEventListener('blur', pause); addEventListener('pagehide', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else Screen.label(); });

$('next').onclick = () => { const r = Play.result; if (!r) return; if (r.kind === 'test') { if (r.sprung) giveDare(); else enter('test', { no: r.no, trap: Play.trap }); return; } if (r.rank) goDay(); else goRoom(r.kind === 'room' && r.no < ROOMS.length ? r.no + 1 : nextRoom()); };
$('plant').onclick = () => goPlant(Play.result.no); $('makeCard').onclick = roomCardOpen;
$('skip').onclick = () => { Store.update('room:' + Play.no, ROOM0, v => { if (!v.깸) v.지나감 = true; }); goRoom(Play.no + 1); };
$('cellL').onclick = () => stepPlot(-1); $('cellR').onclick = () => stepPlot(1); $('tryIt').onclick = () => enter('test', { no: Play.no, trap: Play.trap }); $('buryStop').onclick = () => goRoom(Play.no);
$('askHint').addEventListener('click', hintNote); $('askBrag').addEventListener('click', () => { if (Play.result) note(Play.result); }); $('askDare').addEventListener('click', () => { if (Play.dare) Store.write('now', Play.dare); });
$('openDay').onclick = goDay;

// 창
function openDialog(id) { const d = $(id); pause(); Play.paused = Play.phase !== 'done' && Play.kind !== 'plant'; if (d.showModal) d.showModal(); else d.setAttribute('open', ''); d.scrollTop = 0; }
function closeDialog(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
for (const d of document.querySelectorAll('dialog')) { d.querySelector('[data-close]').onclick = () => closeDialog(d); d.addEventListener('click', e => { if (e.target === d && e.clientX && (e.clientX < d.getBoundingClientRect().left || e.clientX > d.getBoundingClientRect().right)) closeDialog(d); }); }
$('openList').onclick = () => {
  const all = allRooms(), far = reach();
  $('doors').replaceChildren(...all.map(r => {
    const b = document.createElement('button'), add = (tag, text, cls) => { const q = document.createElement(tag); q.textContent = text; if (cls) q.className = cls; b.append(q); }; b.type = 'button'; b.disabled = r.n > far && !r.깸;
    add('b', `${r.n}번`); if (r.깸) { add('strong', ROOMS[r.n - 1].name); r.최소 ? add('em', `${r.최소}번 눌림`) : add('em', '멀쩡', 'seal'); } else { add('strong', '?', 'q'); if (r.지나감) add('em', '지나감'); }
    b.setAttribute('aria-label', r.깸 ? `${r.n}번 방 ${ROOMS[r.n - 1].name}, 가장 적게 ${r.최소}번 눌림${r.도장 ? ', 멀쩡 도장' : ''}` : `${r.n}번 방, 아직 못 깬 방${b.disabled ? ', 앞 방부터 할 수 있어요' : ''}`); b.onclick = () => { closeDialog($('list')); goRoom(r.n); }; return b;
  }));
  const cleared = all.filter(r => r.깸).length, sum = all.reduce((a, r) => a + r.처음, 0); $('listSum').textContent = cleared === all.length ? `${rank(sum)}. 처음 깰 때까지 모두 ${sum}번 눌렸어요. 멀쩡 도장은 ${stamps()}개예요.` : `깬 방 ${cleared}개, 멀쩡 도장 ${stamps()}개. 한 번도 안 눌리고 깨면 도장이 찍혀요.`; openDialog('list');
};

// 친구 함정 받기
let basket = [];
function drawBasket() { $('picked').replaceChildren(...[0, 1, 2].map(i => { const q = document.createElement('span'); q.textContent = basket[i] || `${i + 1}번째`; if (basket[i]) q.className = 'in'; return q; }), Object.assign(document.createElement('button'), { type: 'button', textContent: '지우기', onclick: () => { basket = []; drawBasket(); } })); }
$('openGift').onclick = () => {
  $('giftBad').textContent = ''; basket = []; drawBasket(); if (!$('foods').children.length) $('foods').replaceChildren(...FOODS.map(f => Object.assign(document.createElement('button'), { type: 'button', textContent: f, onclick: () => { if (basket.length < 3) { basket.push(f); drawBasket(); if (basket.length === 3) { $('paste').value = basket.join(' '); $('giftBad').textContent = ''; } } } })));
  const got = Store.read('got') || []; show($('gotBox'), got.length); $('gotRows').replaceChildren(...got.map(q => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.textContent = q.재료; s.textContent = `${q['눌린 횟수']}번 눌림${q.깸 ? ', 깸' : ''}`; b.append(s); b.onclick = () => openGiftText(q.재료); li.append(b); return li; })); openDialog('gift');
};
function openGiftText(text) { const q = readGift(text); if (!q) { $('giftBad').textContent = '이런 요리는 없어요. 재료와 순서를 다시 봐 주세요.'; return; } $('paste').value = ''; closeDialog($('gift')); goGift(q); }
$('giftOpen').onclick = () => openGiftText($('paste').value);

// 카드
function cardOpen(title, canvas, file, text, dare) { const url = canvas.toDataURL('image/png'); $('cardTitle').textContent = title; $('cardImg').src = url; $('cardImg').alt = text.split('\n').slice(0, 2).join(' '); $('cardSave').href = url; $('cardSave').download = file; $('cardText').value = text; show($('askDare'), dare); openDialog('card'); }
function roomCardOpen() {
  const p = Play, r = p.result, head = r.kind === 'day' ? '오늘의 방에서' : r.kind === 'gift' ? '친구 함정에서' : `${r.no}번 방에서`, title = r.kind === 'day' ? `오늘의 방(${Number(r.day.slice(5, 7))}월 ${Number(r.day.slice(8))}일)에서` : head;
  cardOpen('카드', roomCard({ room: ROOMS[r.no - 1], head, count: r.count, marks: p.marks.map(m => ({ ...m, skin: p.skin })), slow: r.slow, stamp: r.stamp, skin: p.skin }), `dubu-${r.kind === 'day' ? r.day : r.kind === 'gift' ? 'gift' : 'room' + r.no}-${r.count}.png`, `두부 살려 ${title} ${r.count}번${r.slow ? ' (천천히)' : ''}\n나보다 덜 눌릴 수 있어?`, false);
}
function giveDare() {
  const p = Play, q = p.trap, foods = toFoods(p.no, q.k, q.c, q.y), food = foods.join(' '); Store.push('made', { 재료: food, 방: p.no, 날짜: today() }, a => a.재료 === food); p.dare = { '비밀 재료': food, 방: `${p.no}번 방`, 할일: '친구에게 도전장 보내기' }; Store.write('now', p.dare);
  cardOpen('도전장', dareCard({ room: ROOMS[p.no - 1], foods, skin: p.skin }), 'dubu-dare.png', `두부 살려 도전장\n${p.no}번 방에 뭔가를 심어 뒀어.\n비밀 재료: ${food}\n피클 미니앱 스토어에서 두부 살려를 찾아 이 글을 그대로 붙여 넣어 봐.`, true);
}
for (const id of ['cardText', 'reply']) for (const n of ['focus', 'click']) $(id).addEventListener(n, () => { $(id).focus(); $(id).select(); $(id).setSelectionRange(0, 9999); });

// 설정
function applySettings() { const s = settings(), p = Play, speed = s.천천히 ? .7 : 1; if (p.speed !== speed) { p.speed = speed; if (p.w) { p.k = 0; retime(performance.now()); p.origin = p.prev; } } p.skin = s.두부; p.lefty = s.왼손잡이; app.classList.toggle('lefty', s.왼손잡이); calm = s.덜움직임 || matchMedia('(prefers-reduced-motion: reduce)').matches; }
const setOne = (k, v) => { Store.update('set', SET0, q => { q[k] = v; }); applySettings(); };
let wipeAt = 0;
$('openSet').onclick = () => { const s = settings(); $('setSlow').checked = s.천천히; $('setLeft').checked = s.왼손잡이; $('setCalm').checked = s.덜움직임; wipeAt = 0; $('wipe').textContent = '기록 지우기'; drawSkins(); openDialog('set'); };
$('setSlow').onchange = e => setOne('천천히', e.target.checked); $('setLeft').onchange = e => setOne('왼손잡이', e.target.checked); $('setCalm').onchange = e => setOne('덜움직임', e.target.checked);
function drawSkins() {
  const open = Math.floor(stamps() / 3), now = settings().두부; $('skinTell').textContent = open >= 4 ? '모두 열렸어요.' : `멀쩡 도장 3개마다 하나씩 열려요. 지금 ${stamps()}개예요.`;
  $('skins').replaceChildren(...SKIN.map((k, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), locked = i > open; b.type = 'button'; b.disabled = locked; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === now)); b.setAttribute('aria-label', locked ? `잠긴 모습, 도장 ${i * 3}개에 열려요` : SKIN_NAME[i]); c.width = c.height = 132; const was = g; g = c.getContext('2d'); g.scale(5.2, 5.2); g.translate(4.7, 6.6); if (locked) { rr(-1, -3, 18, 18, 3); g.setLineDash([2.4, 2]); line(1.4, K.soft); } else tofu(0, 0, { skin: k, dir: 0, w: 1.8 }); g = was; b.append(c, locked ? `${i * 3}개` : SKIN_NAME[i]); b.onclick = () => { setOne('두부', k); drawSkins(); }; return b; }));
}
$('wipe').onclick = () => { if (performance.now() - wipeAt < 6000 && wipeAt) { Store.clear(); wipeAt = 0; closeDialog($('set')); applySettings(); goRoom(1); } else { wipeAt = performance.now(); $('wipe').textContent = '정말 지울까요? 한 번 더 누르면 모두 지워져요'; } };

// 시작
function fit() { const w = cv.clientWidth || 320, d = clamp(window.devicePixelRatio || 1, 1, 3), px = Math.round(w * d); if (cv.width !== px) { cv.width = px; cv.height = Math.round(px * .75); } }
const dark = matchMedia('(prefers-color-scheme: dark)'), paintMode = () => { K = INKS[dark.matches ? 'dark' : 'light']; };
if (dark.addEventListener) dark.addEventListener('change', paintMode); addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(cv);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { delete base.words; });
let lastDay = today();
function frame(now) {
  const p = Play; if (!p.paused) { advance(now); if (p.phase === 'won' && p.tries.length > 1) rehearse(); if (p.phase === 'won' && now - p.wonAt > (p.tries.length > 1 ? 340 : 950)) { if (p.tries.length > 1) parade(); else { p.phase = 'done'; p.doneAt = now; Screen.done(p.result); } } if (p.phase === 'show') march(); }
  if (Screen.whyUntil && now > Screen.whyUntil) Screen.say(''); if (!Screen.skipOpen && p.kind === 'room' && p.phase === 'play' && p.spent >= 120) Screen.helps();
  render(cv, now); requestAnimationFrame(frame);
}
setInterval(() => { if (today() !== lastDay) { lastDay = today(); Screen.label(); } }, 5000);
paintMode(); applySettings(); fit(); Play.prev = Play.origin = Play.now = performance.now();
{ const all = allRooms(), over = all.every(r => r.깸), t = Store.read('day:' + today()); if (over && !(t && t.깸) && DAYS.length) goDay(); else goRoom(over ? 1 : nextRoom()); }
requestAnimationFrame(frame);
