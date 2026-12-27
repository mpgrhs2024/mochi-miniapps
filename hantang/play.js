'use strict';
// 한 탕 한 마리 (12/14) 판. 손짓을 읽고, 수달과 돌과 김을 그리고, 모두 앉으면 알린다.
HT.play = (() => {
  const { TAU, oval, box, sheet, dice, cross } = HT.ink, play = HT.sound.play;
  const $ = id => document.getElementById(id), canvas = $('pool'), grid = $('cells'), yard = $('yard'), PAD = 14;
  const tell = { say() {}, clock() {}, count() {}, phase() {}, finish() {} };
  let P = null, cell = 0, full = 0, night = false, look = HT.PAINT.day;
  let g = null, mist = null, fog = null, pools = [], puffSheet = null;
  let now = 0, last = 0, busy = 0, drawn = 0, dirty = true, hand = null, turn = 0, fogged = null;

  // ── 판을 놓는다 ──
  // run: { day | stage | lesson, seats, times, stones, sec, hints, from, rival, done }
  const load = run => {
    const board = run.lesson !== undefined ? HT.board(HT.LESSONS[run.lesson]) : run.day ? HT.dayBoard(run.day) : HT.board(HT.STAGES[run.stage]);
    // 탕마다 단골이 정해져 있다. 만난 손님이 많을수록 섞여 온다
    const met = HT.save.guests(), roll = dice(HT.ORDER.indexOf(board.text[0]) + [...board.text].reduce((s, x, i) => s * 31 + HT.ORDER.indexOf(x) + i | 0, 7)), deck = [];
    while (deck.length < board.n) { const more = met.slice(); while (more.length) deck.push(more.splice(Math.floor(roll() * more.length), 1)[0]); }
    P = {
      board, n: board.n, day: run.day || '', stage: run.day || run.lesson !== undefined ? -1 : run.stage, lesson: run.lesson, from: run.from || HT.today(),
      phase: run.done ? 'done' : run.lesson !== undefined ? 'play' : 'wait', sec: run.sec || 0, hints: run.hints || 0, rival: run.rival || null,
      wears: deck, seats: [], stones: new Map(), auto: new Map(), bad: new Map(), past: [], tip: null, visit: null, gone: [], rings: [], drops: [], puffs: [], open: 0, won: run.done ? -1e6 : 0, beaten: false, kept: !run.done && !!run.seats,
    };
    P.seats = (run.seats || []).map((c, i) => ({ cell: c, at: run.times[i], born: -1e6 })); (run.stones || []).forEach(c => P.stones.set(c, -1e6));
    rebuild(-1); buttons(); resize(); hand = null;
    tell.phase(P.phase); tell.count(P.seats.length, P.n); tell.clock(P.sec);
    if (P.lesson !== undefined) teach(0); else tell.say('');
  };
  const spots = () => P.seats.map(s => s.cell), wear = c => P.wears[P.board.map[c]];

  // 앉은 수달 때문에 못 앉는 칸을 다시 센다. from에서 가까운 칸부터 조약돌이 놓인다
  const rebuild = from => {
    const { board, n } = P, on = P.lesson !== undefined || HT.save.setting('pebble'), sit = spots();
    board.map.forEach((_, c) => {
      const no = on && !sit.includes(c) && sit.some(s => HT.clash(board, s, c));
      if (!no) P.auto.delete(c);
      else if (!P.auto.has(c)) P.auto.set(c, from < 0 ? -1e6 : now + 130 + 46 * Math.hypot(Math.floor(c / n) - Math.floor(from / n), c % n - from % n));
    });
    P.bad = new Map();
    sit.forEach(a => sit.forEach(b => { if (HT.clash(board, a, b)) { const why = HT.why(board, a, b); if (why === 'near' || why === 'tub' || !P.bad.has(a)) P.bad.set(a, why === 'near' || why === 'tub' ? 'mad' : 'shy'); } }));
  };
  const at = c => P.seats.some(s => s.cell === c) ? 'seat' : P.auto.has(c) ? 'auto' : P.stones.has(c) ? 'stone' : 'open';
  const snap = () => ({ seats: P.seats.map(s => ({ ...s })), stones: [...P.stones.keys()] });
  const same = (a, b) => a.seats.length === b.seats.length && a.stones.length === b.stones.length && a.seats.every((s, i) => s.cell === b.seats[i].cell) && a.stones.every(c => b.stones.includes(c));

  const awake = ms => { busy = Math.max(busy, now + ms); dirty = true; };
  const center = c => [(c % P.n + .5) * cell, (Math.floor(c / P.n) + .5) * cell];
  const splash = (c, many) => {
    const [x, y] = center(c), p = HT.BATHS[P.board.tubs[P.board.map[c]]];
    P.rings.push({ cell: c, born: now + 150 });
    for (let i = 0; i < many; i++) { const a = -Math.PI * (.12 + .76 * Math.random()), v = cell * (2.2 + Math.random() * 2.6); P.drops.push({ x: x + (Math.random() - .5) * cell * .5, y: y + cell * .2, vx: Math.cos(a) * v * .6, vy: Math.sin(a) * v, born: now + 150, r: cell * (.03 + Math.random() * .035), color: Math.random() < .5 ? p.lit : p.water, line: p.deep }); }
  };
  const sit = c => { P.stones.delete(c); P.seats.push({ cell: c, at: P.sec, born: now }); rebuild(c); splash(c, 12); awake(1500); play('seat', P.seats.length - 1); };
  const leave = c => { P.seats = P.seats.filter(s => s.cell !== c); P.gone.push({ cell: c, born: now }); rebuild(c); awake(700); play('leave'); };
  const put = c => { P.stones.set(c, now); awake(350); play('stone'); };
  const lift = c => { P.stones.delete(c); awake(350); play('lift'); };
  const peek = c => {
    const rank = { tub: 0, row: 1, col: 2, near: 3 }, why = s => HT.why(P.board, c, s), foe = spots().filter(s => HT.clash(P.board, s, c)).sort((a, b) => rank[why(a)] - rank[why(b)])[0];
    P.visit = { cell: c, foe, why: why(foe), born: now }; if (P.visit.why === 'near') splash(c, 9);
    awake(1200); play('no'); tell.say(HT.say.no(P.board, c, foe, turn++), 'no');
  };

  // ── 한 번의 손짓이 끝났을 때 ──
  const settle = before => {
    if (!same(before, snap())) { P.past.push(before); if (P.past.length > 300) P.past.shift(); changed(); }
    labels();
  };
  const changed = () => {
    P.tip = null; tell.count(P.seats.length, P.n);
    if (P.seats.length === P.n && !P.bad.size) { win(); return; }
    if (P.lesson !== undefined) { teach(P.seats.length); return; }
    keep();
    const open = HT.open(P.board, spots(), [...P.stones.keys()]), sit = spots(), dead = HT.units(P.board).find(u => !u.cells.some(c => open[c] || sit.includes(c)));
    if (P.bad.size) { const [a] = P.bad.keys(), b = sit.find(s => HT.clash(P.board, a, s)); tell.say(HT.say.no(P.board, a, b, turn++), 'no'); }
    else if (dead) tell.say(HT.say.because(P.board, { how: 'dead', units: [dead] }) + ' 되돌리거나 귀띔을 눌러 보세요.', 'no');
    else tell.say('');
  };
  // 하던 판을 적는다. 다 지웠거나 모두 되돌렸으면 적어 둔 것도 지운다
  const keep = () => {
    if (P.phase === 'done' || !P.day && P.stage < 0) return;
    const some = P.seats.length + P.stones.size > 0;
    if (some) HT.save.keep({ day: P.day, stage: P.stage, seats: spots(), times: P.seats.map(s => s.at), stones: [...P.stones.keys()], sec: P.sec, hints: P.hints, from: P.from });
    else if (P.kept) HT.save.drop(P.day ? 'play:day' : 'play:stage');
    P.kept = some;
  };
  const win = () => {
    P.phase = 'done'; P.won = now + 260; P.visit = null; awake(4200); play('win'); if (P.lesson === undefined) HT.save.drop(P.day ? 'play:day' : 'play:stage');
    labels();
    const times = P.seats.map(s => s.at).sort((a, b) => a - b), sec = Math.max(.1, P.sec);
    tell.finish({ day: P.day, stage: P.stage, lesson: P.lesson, sec, hints: P.hints, times, fresh: !!P.day && P.day === P.from, rival: P.rival, board: P.board, seats: spots() });
    tell.clock(P.sec); tell.phase('done'); tell.say('만석이에요! 모두 제자리를 찾았어요.', 'ok');
  };

  // 연습에서는 다음에 할 일을 언제나 먼저 보여 준다
  const teach = count => {
    const stones = [...P.stones.keys()], step = HT.tip(P.board, spots(), stones); awake(400);
    if (step.how === 'stone') { // 톡 한 번만 누른 자리. 한 번 더 누르면 된다
      const next = HT.tip(P.board, spots(), stones.filter(c => c !== step.cell));
      if (next.seat === step.cell) { P.tip = { step: next, level: 2 }; tell.say('막음돌은 여기가 아니라는 표시예요. 한 번 더 톡 누르면 수달이 앉아요.', 'tip'); return; }
    }
    P.tip = { step, level: 2 }; tell.say(HT.say.teach(P.board, step, P.lesson, count, !stones.length), step.how === 'seat' || step.how === 'stone' ? 'no' : 'tip');
  };
  const hint = () => {
    if (P.phase !== 'play') return;
    if (P.lesson !== undefined) { act(P.tip.step); return; }
    if (!P.tip) { P.tip = { step: HT.tip(P.board, spots(), [...P.stones.keys()]), level: 1 }; P.hints++; tell.say(HT.say.look(P.board, P.tip.step), 'tip'); play('tip'); keep(); }
    else if (P.tip.level === 1) { P.tip.level = 2; tell.say(HT.say.because(P.board, P.tip.step), 'tip'); play('tip'); }
    else { act(P.tip.step); }
    awake(500);
  };
  const act = step => {
    const before = snap();
    if (step.how === 'one' || step.how === 'gift') sit(step.seat);
    else if (step.how === 'seat') leave(step.cell);
    else if (step.how === 'stone') lift(step.cell);
    else { step.out.forEach((c, i) => P.stones.set(c, now + i * 60)); awake(900); play('stone'); }
    settle(before); if (P.phase === 'play' && P.lesson === undefined) tell.say(HT.say.done(P.board, step), 'tip');
  };
  const back = before => { P.seats = before.seats; P.stones = new Map(before.stones.map(c => [c, -1e6])); P.auto.clear(); rebuild(-1); P.visit = null; awake(300); };
  const undo = () => { if (P.phase !== 'play' || !P.past.length) return false; back(P.past.pop()); play('lift'); changed(); labels(); return true; };
  const wipe = () => { if (P.phase !== 'play' || !P.seats.length && !P.stones.size) return false; const before = snap(); back({ seats: [], stones: [] }); play('leave'); P.past.push(before); changed(); labels(); return true; };

  // 김을 걷고 시계를 켠다, 김을 다시 덮고 시계를 멈춘다
  const begin = () => { if (!P || P.phase !== 'wait') return; P.phase = 'play'; P.open = now; awake(1200); play('steam'); tell.phase('play'); labels(); };
  const hold = () => { if (!P || P.phase !== 'play' || P.lesson !== undefined) return; drop(); P.phase = 'wait'; P.tip = null; keep(); tell.phase('wait'); awake(300); labels(); };

  // ── 손짓 ──
  const ready = () => P && P.phase === 'play';
  const down = c => {
    const what = at(c), once = P.lesson === undefined && HT.save.setting('once');
    hand = { ...hand, start: c, last: c, what, moved: false, before: snap(), once };
    P.visit = null;
    if (what === 'open' && !once) put(c);
  };
  const pass = c => {
    if (!hand.moved) {
      hand.moved = true;
      if (hand.what === 'stone') lift(hand.start); else if (hand.what === 'open' && hand.once) put(hand.start);
    }
    if (hand.what === 'stone') { if (at(c) === 'stone') lift(c); } else if (hand.what !== 'seat' && at(c) === 'open') put(c);
  };
  const up = () => {
    const { start, what, moved, before, once } = hand; hand = null;
    if (!moved) {
      if (what === 'seat') leave(start); else if (what === 'auto') peek(start);
      else if (what === 'stone') { if (once) lift(start); else sit(start); } else if (once) sit(start);
    }
    settle(before);
  };
  const drop = () => { if (hand) { const before = hand.before; hand = null; settle(before); } };
  const cellAt = e => { const r = grid.getBoundingClientRect(), k = P.n / r.width, c = Math.floor((e.clientX - r.left) * k), row = Math.floor((e.clientY - r.top) * k); return c < 0 || row < 0 || c >= P.n || row >= P.n ? -1 : row * P.n + c; };
  grid.addEventListener('pointerdown', e => {
    if (e.cancelable) e.preventDefault();
    if (hand || !ready() || e.button > 0) return;
    const c = cellAt(e); if (c < 0) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { grid.setPointerCapture(e.pointerId); } catch { /* 없어도 된다 */ }
    down(c);
  });
  grid.addEventListener('pointermove', e => {
    if (!hand || e.pointerId !== hand.id) return;
    if (e.cancelable) e.preventDefault();
    const c = cellAt(e);
    if (c < 0 || c === hand.last || !hand.moved && Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < cell * .36) return;
    // 빨리 끌어서 건너뛴 칸도 채운다
    const n = P.n, r0 = Math.floor(hand.last / n), c0 = hand.last % n, r1 = Math.floor(c / n), c1 = c % n, steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    for (let i = 1; i <= steps; i++) pass(Math.round(r0 + (r1 - r0) * i / steps) * n + Math.round(c0 + (c1 - c0) * i / steps));
    hand.last = c;
  });
  grid.addEventListener('pointerup', e => { if (hand && e.pointerId === hand.id) up(); });
  grid.addEventListener('pointercancel', e => { if (hand && e.pointerId === hand.id) drop(); });
  // 손가락은 위에서 다 처리했다. 여기는 keyboard와 화면 읽기가 누른 것만 온다
  grid.addEventListener('click', e => { const b = e.target.closest('button'); if (e.detail !== 0 || !b || hand || !ready()) return; hand = {}; down(Number(b.dataset.c)); up(); });
  grid.addEventListener('keydown', e => {
    const b = e.target.closest('button'); if (!b || !P) return;
    const c = Number(b.dataset.c), n = P.n, go = { ArrowUp: c - n, ArrowDown: c + n, ArrowLeft: c % n ? c - 1 : -1, ArrowRight: c % n < n - 1 ? c + 1 : -1 }[e.key];
    if (go === undefined) return;
    e.preventDefault(); if (go >= 0 && go < n * n) focus(go);
  });
  const focus = c => { [...grid.children].forEach((b, i) => { b.tabIndex = i === c ? 0 : -1; }); grid.children[c].focus(); };
  grid.addEventListener('contextmenu', e => e.preventDefault());

  const buttons = () => {
    grid.style.gridTemplateColumns = `repeat(${P.n}, 1fr)`;
    grid.replaceChildren(...P.board.map.map((_, c) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.tabIndex = c ? -1 : 0; return b; }));
    labels();
  };
  const WORD = { seat: '수달', auto: '못 앉는 칸', stone: '막음돌', open: '빈 칸' };
  const labels = () => { const off = P.phase !== 'play'; [...grid.children].forEach((b, c) => { const text = `${HT.say.cell(P.board, c)}, ${P.phase === 'wait' ? '김에 가려진 칸' : WORD[at(c)]}`; if (b.getAttribute('aria-label') !== text) b.setAttribute('aria-label', text); if (b.disabled !== off) b.disabled = off; }); };

  // ── 그리기 ──
  const resize = () => {
    if (!P) return;
    const width = grid.parentElement.clientWidth; if (!width) return;
    night = !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); look = night ? HT.PAINT.night : HT.PAINT.day;
    full = width; cell = full / P.n; const size = full + PAD * 2, k = Math.min(window.devicePixelRatio || 1, 3);
    g = HT.ink.fit(canvas, size, size, 3);
    // 움직이지 않는 탕은 아래 canvas에 한 번만 그린다. 위의 canvas에는 수달과 돌만 다시 그린다
    const base = HT.ink.fit($('bath'), size, size, 3); base.translate(PAD, PAD); pools = HT.bath.paint(base, P.board, cell, night, true);
    // 물 위의 반짝임 두 장. style.css가 번갈아 밝혀서 물이 흔들려 보인다
    ['glint1', 'glint2'].forEach((id, k) => {
      const s = HT.ink.fit($(id), size, size, 2), d = dice(k * 4 + 5 + P.n * 13); s.translate(PAD, PAD);
      pools.forEach((pool, t) => { s.save(); s.clip(pool, 'evenodd'); s.strokeStyle = HT.BATHS[P.board.tubs[t]].lit; s.lineWidth = Math.max(1.2, cell * .034); P.board.map.forEach((v, c) => { if (v !== t) return; const [x, y] = center(c); for (let i = 0; i < 2; i++) { const px = x + (d() - .5) * cell * .8, py = y + (d() - .5) * cell * .8, w = cell * (.07 + d() * .1); s.beginPath(); s.moveTo(px - w, py); s.quadraticCurveTo(px - w / 2, py - w * .55, px, py); s.quadraticCurveTo(px + w / 2, py + w * .55, px + w, py); s.stroke(); } }); s.restore(); });
    });
    // 김에 가려진 판: 아주 작게 줄였다가 크게 늘린다
    const tiny = sheet(P.n * 2, P.n * 2, 1); tiny.fillStyle = look.deck; tiny.fillRect(0, 0, 99, 99); tiny.imageSmoothingQuality = 'high'; tiny.drawImage(base.canvas, PAD * k, PAD * k, full * k, full * k, 0, 0, P.n * 2, P.n * 2);
    mist = sheet(48, 48, 1); mist.imageSmoothingQuality = 'high'; mist.drawImage(tiny.canvas, 0, 0, 48, 48);
    // 김 서린 유리. 누가 손가락으로 수달 얼굴을 그려 놓았다
    fog = sheet(full, full, Math.min(k, 2)); fog.fillStyle = `rgba(${look.steam},${night ? .5 : .62})`; box(fog, 0, 0, full, full, cell * .3); fog.fill();
    fog.globalCompositeOperation = 'destination-out'; fog.translate(full / 2, full * .2); const s = full / 360; fog.scale(s, s); fog.rotate(-.05); fog.lineWidth = 6; fog.strokeStyle = 'rgba(0,0,0,.72)'; fog.beginPath();
    fog.ellipse(0, 0, 44, 34, 0, 0, TAU); for (const q of [-1, 1]) { fog.moveTo(q * 34 + 9, -31); fog.arc(q * 34, -31, 9, 0, TAU); fog.moveTo(q * 17 - 6, -5); fog.quadraticCurveTo(q * 17, -13, q * 17 + 6, -5); fog.moveTo(q * 52, 2); fog.lineTo(q * 68, -3); fog.moveTo(q * 52, 11); fog.lineTo(q * 68, 14); fog.moveTo(0, 6); fog.quadraticCurveTo(q * 7, 17, q * 14, 8); } fog.moveTo(3, 3); fog.arc(0, 3, 3, 0, TAU); fog.stroke();
    fog.setTransform(1, 0, 0, 1, 0, 0);
    puffSheet = sheet(64, 64, 1); HT.bath.puff(puffSheet, 32, 32, 40, .5, look.steam, 1);
    dirty = true;
  };
  const puff = (x, y, size, power) => { if (power <= .01) return; g.globalAlpha = Math.min(1, power); g.drawImage(puffSheet.canvas, x - size, y - size, size * 2, size * 2); g.globalAlpha = 1; };
  const pop = (born, calm) => { const p = calm ? 1 : (now - born) / 190; return p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; };

  const frameOf = u => { // 줄이나 탕의 테두리
    if (u.kind === 'tub') return HT.ink.pool(P.n, P.board.map, u.i, cell, cell * .17, cell * .24);
    const path = new Path2D(), r = cell * .2, [x, y, w, h] = u.kind === 'row' ? [2, u.i * cell + 2, full - 4, cell - 4] : [u.i * cell + 2, 2, cell - 4, full - 4];
    path.moveTo(x + r, y); path.arcTo(x + w, y, x + w, y + h, r); path.arcTo(x + w, y + h, x, y + h, r); path.arcTo(x, y + h, x, y, r); path.arcTo(x, y, x + w, y, r); path.closePath(); return path;
  };
  // 흰 테 위에 흐르는 점선
  const band = (u, color, calm) => {
    const path = frameOf(u); g.setLineDash([]); g.lineWidth = Math.max(5.5, cell * .12); g.strokeStyle = '#FFFDF7'; g.stroke(path);
    g.lineWidth = Math.max(3, cell * .066); g.strokeStyle = color; g.setLineDash([cell * .22, cell * .13]); g.lineDashOffset = calm ? 0 : -now / 45; g.stroke(path); g.setLineDash([]);
  };
  // 막힌 칸을 눌렀을 때 까닭이 된 탕이나 줄. 대각선이면 두 마리 사이에 표를 한다
  const blame = calm => { const v = P.visit, c = v.cell, n = P.n; if (v.why !== 'near') band({ kind: v.why, i: v.why === 'tub' ? P.board.map[c] : v.why === 'row' ? Math.floor(c / n) : c % n }, '#C2351F', calm); };
  const marks = calm => {
    const { step, level } = P.tip, beat = calm ? 1 : .78 + .22 * Math.sin(now / 210), units = level === 1 ? (step.how === 'pack' ? step.units.filter(u => u.kind === 'tub') : step.how === 'fence' ? step.units.filter(u => u.kind !== 'tub') : (step.units || []).slice(0, 1)) : step.units || [];
    // 못 앉는 칸에는 물 위에 빗금을 긋는다. 옆 칸과 한 줄로 이어진다
    const hatch = c => {
      const x = c % P.n * cell, y = Math.floor(c / P.n) * cell, gap = cell * .27; g.save(); g.beginPath(); g.rect(x, y, cell, cell); g.clip(); g.clip(pools[P.board.map[c]], 'evenodd'); g.fillStyle = 'rgba(255,240,235,.55)'; g.fillRect(x, y, cell, cell);
      g.beginPath(); for (let i = Math.floor((x + y) / gap); i * gap < x + y + cell * 2 + gap; i++) { g.moveTo(i * gap - y, y); g.lineTo(i * gap - y - cell, y + cell); } g.lineWidth = Math.max(1.8, cell * .055); g.strokeStyle = '#C2351F'; g.globalAlpha = .85; g.stroke(); g.restore();
    };
    // 수달이 앉을지도 모르는 자리에는 물음표
    const spot = c => { const [x, y] = center(c); g.font = `400 ${cell * .56}px "Do Hyeon", Pretendard, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(4, cell * .13); g.strokeStyle = '#3A271C'; g.strokeText('?', x, y + cell * .2); g.fillStyle = '#FFFDF7'; g.fillText('?', x, y + cell * .2); };
    const ring = (c, color) => { const [x, y] = center(c); oval(g, x, y, cell * (.36 + .06 * beat)); g.lineWidth = Math.max(5, cell * .11); g.strokeStyle = '#FFFDF7'; g.stroke(); g.lineWidth = Math.max(2.6, cell * .06); g.strokeStyle = color; g.stroke(); };
    if (level > 1) { (step.out || []).forEach(hatch); (step.inside || []).forEach(spot); }
    units.forEach((u, i) => band(u, i ? '#1F6F6B' : '#C2351F', calm));
    if (P.lesson !== undefined && step.seat !== undefined && !P.stones.has(step.seat)) { // 연습에서는 앉을 수달이 비쳐 보인다
      g.save(); g.globalAlpha = calm ? .55 : .42 + .16 * Math.sin(now / 420); HT.otter.draw(g, ...center(step.seat), cell, { wear: wear(step.seat), mood: 'open', water: true, lit: HT.BATHS[P.board.tubs[P.board.map[step.seat]]].lit }); g.restore();
    }
    if (level > 1 && step.seat !== undefined) ring(step.seat, '#C2351F');
    if (level > 1 && step.cell !== undefined) ring(step.cell, '#C2351F');
  };

  const guest = (c, born, calm) => {
    const [x, y] = center(c), tub = P.board.map[c], p = calm ? 9 : (now - born) / 1000, v = P.visit;
    const s = { wear: P.wears[tub], water: true, lit: HT.BATHS[P.board.tubs[tub]].lit, mood: 'calm', aim: c % P.n < P.n / 2 ? 1 : -1 };
    if (p < 0) return;
    let dx = 0, dy = 0;
    if (P.phase === 'done' && now >= P.won || P.won < 0) {
      const q = calm ? 0 : (now - P.won) / 1000 - (Math.floor(c / P.n) + c % P.n) * .045, party = q > 0 && q < 3.2;
      s.mood = 'joy'; s.up = calm ? 1 : party ? .5 + .5 * Math.sin(q * 11) : 0; if (party) dy = -Math.abs(Math.sin(q * 5.5)) * cell * .1;
    } else if (v && (v.foe === c) && now - v.born < 1000) { s.mood = v.why === 'near' || v.why === 'tub' ? 'mad' : 'shy'; const a = v.cell % P.n - c % P.n; s.aim = Math.sign(a) || s.aim; if (!calm) dx = Math.sin((now - v.born) / 32) * cell * .035 * Math.max(0, 1 - (now - v.born) / 500); }
    else if (P.bad.has(c)) { s.mood = P.bad.get(c); if (!calm) dx = Math.sin(now / 60) * cell * .012; }
    else if (p < 1 || !calm && (now / 1000 + c * 1.7) % 7.5 < 1.3) s.mood = 'open';
    if (p < .15) { const q = 1 - p / .15; HT.otter.draw(g, x, y - cell * .85 * q * q, cell, { ...s, water: null, mood: 'open', up: .8 }); return; }
    s.sink = p < 1.2 ? .5 * Math.exp(-(p - .15) * 5) * Math.cos((p - .15) * 17) : calm ? 0 : .045 * Math.sin(now / 900 + c * 2);
    HT.otter.draw(g, x + dx, y + dy, cell, s);
  };
  const visitor = calm => {
    const v = P.visit, p = (now - v.born) / 1000, [x, y] = center(v.cell); if (p > .95) { P.visit = null; return; }
    const s = { wear: wear(v.cell), water: true, lit: HT.BATHS[P.board.tubs[P.board.map[v.cell]]].lit, mood: v.why === 'near' || v.why === 'row' || v.why === 'col' ? 'shy' : 'open', aim: Math.sign(v.foe % P.n - v.cell % P.n) || 1 };
    if (calm) { HT.otter.draw(g, x, y, cell, s); return; }
    const inn = Math.min(1, p / .13), out = Math.max(0, (p - .72) / .2); s.sink = Math.min(1.5, out * 1.6);
    g.save(); g.globalAlpha = 1 - Math.max(0, out - .5) * 1.6; HT.otter.draw(g, x + Math.sin(p * 34) * cell * .045 * (1 - out), y - cell * .7 * (1 - inn) ** 2, cell, inn < 1 ? { ...s, water: null, up: .8 } : s); g.restore();
  };

  const draw = (dt, calm) => {
    g.clearRect(0, 0, full + PAD * 2, full + PAD * 2); g.save(); g.translate(PAD, PAD);
    const cover = P.phase === 'wait' ? 1 : P.open && !calm ? Math.max(0, 1 - (now - P.open) / 750) : 0;
    if (fogged !== (cover === 1)) { fogged = cover === 1; yard.classList.toggle('fog', fogged); }
    if (cover < 1) {
      if (hand && hand.last !== undefined) { const [x, y] = center(hand.last); box(g, x - cell * .46, y - cell * .46, cell * .92, cell * .92, cell * .2); g.fillStyle = 'rgba(255,255,255,.34)'; g.fill(); }
      if (P.visit) blame(calm); else if (P.tip && P.phase === 'play') marks(calm);
      P.rings = calm ? [] : P.rings.filter(r => now - r.born < 900);
      P.rings.forEach(r => { const p = (now - r.born) / 900, [x, y] = center(r.cell), t = P.board.map[r.cell]; if (p < 0) return; g.save(); g.clip(pools[t], 'evenodd'); for (const lag of [0, .22]) { const q = p - lag; if (q <= 0) continue; oval(g, x, y + cell * .2, cell * (.3 + q * 1.5), cell * (.13 + q * .95)); g.lineWidth = cell * .07 * (1 - q); g.strokeStyle = HT.BATHS[P.board.tubs[t]].lit; g.globalAlpha = 1 - q; g.stroke(); } g.restore(); });
      P.stones.forEach((born, c) => { if (!P.auto.has(c)) HT.bath.stone(g, ...center(c), cell, true, look, pop(born, calm)); });
      if (P.phase !== 'done') P.auto.forEach((born, c) => HT.bath.stone(g, ...center(c), cell, false, look, pop(born, calm)));
      P.gone = calm ? [] : P.gone.filter(o => now - o.born < 260);
      P.gone.forEach(o => { const [x, y] = center(o.cell), p = (now - o.born) / 260; g.save(); g.globalAlpha = 1 - p * p; HT.otter.draw(g, x, y, cell, { wear: wear(o.cell), water: true, mood: 'open', sink: p * 1.5, lit: HT.BATHS[P.board.tubs[P.board.map[o.cell]]].lit }); g.restore(); });
      const all = P.seats.map(s => [s.cell, () => guest(s.cell, s.born, calm)]); if (P.visit) all.push([P.visit.cell, () => visitor(calm)]);
      all.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
      if (P.visit && P.visit.why === 'near') { const [x, y] = center(P.visit.cell), [u, w] = center(P.visit.foe); cross(g, (x + u) / 2, (y + w) / 2, cell * .16); }
      P.drops = calm ? [] : P.drops.filter(d => now - d.born < 620);
      P.drops.forEach(d => { const p = (now - d.born) / 1000; if (p < 0) return; oval(g, d.x + d.vx * p, d.y + d.vy * p + cell * 6.4 * p * p, d.r * (1 - p * .7)); g.fillStyle = d.color; g.fill(); g.lineWidth = 1; g.strokeStyle = d.line; g.stroke(); });
      if (!calm) steam(dt);
    }
    if (cover > 0) {
      g.save(); g.globalAlpha = cover; box(g, 1, 1, full - 2, full - 2, cell * .3); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(mist.canvas, 0, 0, full, full);
      g.drawImage(fog.canvas, 0, 0, full, full); g.restore();
      const t = calm ? 0 : now / 1000, rise = P.phase === 'wait' ? 0 : (1 - cover) * full * .4;
      for (let i = 0; i < 7; i++) puff(full * (.5 + .44 * Math.sin(i * 2.4 + t * .16)), full * (.62 + .36 * Math.cos(i * 1.7 + t * .13)) - rise, full * (.2 + .05 * Math.sin(i + t * .5)), cover * .5);
    }
    g.restore();
  };
  // 물이 뜨거울수록 김이 많이 난다. 냉탕에서는 나지 않는다
  const steam = dt => {
    const party = P.phase === 'done' && now - P.won < 3200, rate = party ? 16 : (HT.warmth(P.board) - 33) * .32;
    if (Math.random() < rate * dt && P.puffs.length < 26) { const c = Math.floor(Math.random() * P.n * P.n); if (P.board.tubs[P.board.map[c]] !== 'n') { const [x, y] = center(c); P.puffs.push({ x: x + (Math.random() - .5) * cell * .6, y, s: cell * (.4 + Math.random() * .35), v: cell * (.18 + Math.random() * .2), t: 0, len: party ? 1.3 : 2.6, bubble: party && Math.random() < .55, tub: P.board.map[c] }); } }
    P.puffs = P.puffs.filter(f => (f.t += dt) < f.len);
    P.puffs.forEach(f => { const p = f.t / f.len; if (f.bubble) { oval(g, f.x + Math.sin(p * 9) * 2, f.y - f.v * f.t * 2.2, f.s * .16 * (1 + p)); g.globalAlpha = 1 - p; g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = HT.BATHS[P.board.tubs[f.tub]].deep; g.stroke(); g.globalAlpha = 1; } else puff(f.x + Math.sin(p * 4 + f.x) * 4, f.y - f.v * f.t, f.s * (.7 + p * .7), Math.sin(p * Math.PI) * .55); });
  };

  const frame = t => {
    requestAnimationFrame(frame);
    const dt = Math.min(.5, Math.max(0, (t - last) / 1000)); last = t; now = t;
    if (!P || !g || document.hidden) return;
    if (P.phase === 'play' && P.lesson === undefined) { P.sec += dt; tell.clock(P.sec); if (P.rival && !P.beaten && P.sec >= P.rival.sec) { P.beaten = true; play('friend'); tell.say(`${P.rival.name} 수달은 다 앉았어요. 끝까지 해 봐요.`); } }
    const calm = HT.save.calm(), live = dirty || t < busy || !!hand;
    if (!live && (calm ? !P.rival || t - drawn < 250 : t - drawn < 64)) return;
    const gap = Math.min(.2, (t - drawn) / 1000); drawn = t; dirty = false;
    draw(gap, calm); HT.scene.draw(t / 1000, gap, P.seats.length, calm);
  };
  requestAnimationFrame(frame);

  return { load, begin, hold, undo, wipe, hint, resize, tell, touch: awake, recount: () => { rebuild(-1); labels(); awake(300); }, get now() { return P; }, get wearing() { return P.wears; } };
})();
