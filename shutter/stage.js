'use strict';
// 셔터 열어 (11/14) 무대. 그림판 하나에 골목, 셔터 앞, 훔쳐보기, 값 부르기, 공개를 그린다.
// 시간은 step(초)으로만 흐른다. 그래서 화면을 가리면 놀이도 멈추고, 시험에서는 시계를 손으로 밟을 수 있다.
const Stage = SH.stage = { mode: 'alley', time: 0, calm: false, st: null, jobs: [], layers: {}, drawn: -9, k: 1, side: 0 };
const ease = x => 1 - (1 - x) ** 3, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, x) => a + (b - a) * x;
const short = v => v >= 10000 ? (v % 10000 && v < 100000 ? (v / 10000).toFixed(1).replace('.0', '') : Math.round(v / 10000)) + '만' : v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + '천' : v ? v + '원' : '0원';
SH.short = short;

// 물건에 붙는 값표. 값나가는 쪽은 노란 종이다
SH.tagArt = (c, it, k = 1) => { const [x, y] = SH.SPOT[it.slot], text = it.id === 'cat' ? '야옹' : short(it.v), Y = y > 280 ? y - 1 : it.slot > 3 && it.slot < 9 ? y + 13 : y + 5; c.font = '900 13px Pretendard, sans-serif'; const w = c.measureText(text).width + 13; c.globalAlpha = k; begin(c, 1.4); r(x - w / 2, Y - 9, w, 18, 4, it.real ? C.sun : C.paper); t(text, x, Y + .5, 13, INK, 0, 900); c.globalAlpha = 1; };

Object.assign(Stage, {
  start(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d'); let last = 0;
    const loop = now => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (!this.frozen) { this.step(dt); this.draw(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const spot = e => { const b = canvas.getBoundingClientRect(), z = canvas.width / b.width; return [((e.clientX - b.left) * z - this.side) / this.k, (e.clientY - b.top) * z / this.k]; }; let held = null, from = 0;
    canvas.addEventListener('pointerdown', e => { if (held !== null) return; e.preventDefault(); held = e.pointerId; this.held = true; try { canvas.setPointerCapture(held); } catch (x) { /* 없어도 된다 */ } SH.sound.wake(); const q = spot(e); from = q[1]; this.aim(q, e.pointerType !== 'mouse'); if (this.mode === 'open') { this.skip = this.hurry; this.hurry = true; } }); // 한 번 누르면 빨라지고, 두 번 누르면 끝까지 넘긴다
    canvas.addEventListener('pointermove', e => { const q = spot(e); if (held === e.pointerId) { e.preventDefault(); if (this.mode === 'front' && !this.lifting) this.up = clamp((from - q[1]) / 210, 0, .8); this.aim(q, e.pointerType !== 'mouse'); } else if (held === null && e.pointerType === 'mouse') this.aim(q, false); });
    const done = e => { if (e.pointerId !== held) return; e.preventDefault(); held = null; if (this.mode === 'front' && !this.lifting) { if (this.up > .22 && this.onLift) this.onLift(); else { this.up = Math.max(this.up, this.onLift ? .09 : 0); SH.sound.play('click'); } } this.held = false; };
    canvas.addEventListener('pointerup', done); canvas.addEventListener('pointercancel', done); canvas.addEventListener('contextmenu', e => e.preventDefault());
  },
  size(px, full = px) { // 그림은 가로 360, 세로 300이다. 옆이 남으면 벽을 늘려 채운다
    const k = Math.min(window.devicePixelRatio || 1, 2.5), w = Math.round(px * k), all = Math.max(w, Math.round(full * k)); this.cv.style.width = Math.max(px, full) + 'px'; this.cv.style.height = px * 300 / 360 + 'px'; if (this.cv.width === all && this.k === w / 360) return;
    this.cv.width = all; this.cv.height = Math.round(w * 300 / 360); this.k = w / 360; this.side = Math.floor((all - w) / 2); this.layers = {}; this.drawn = -9;
  },
  layer(name, draw) { // 바뀌지 않는 그림은 한 번만 그려 둔다
    if (this.layers[name]) return this.layers[name]; const cv = document.createElement('canvas'); cv.width = Math.round(this.k * 360); cv.height = this.cv.height; const c = cv.getContext('2d'); c.scale(this.k, this.k); draw(c); return this.layers[name] = cv;
  },
  paste(cv, x = 0, y = 0, w = 360, h = 300) { this.c.drawImage(cv, x, y, w, h); },
  after(sec, job) { this.jobs.push([this.time + sec, job]); },
  go(mode, st) { this.mode = mode; this.jobs = []; this.hurry = this.skip = false; this.lifting = false; this.drawn = -9; if (st && st !== this.st) { this.st = st; this.place = st.place; this.layers = {}; } this.born = this.time; },
  alive() { return this.st.items.some(it => !it.cover && it.real && (it.id === 'arcade' || it.id === 'clock')); },

  // ── 시간 ──
  step(dt) {
    this.time += dt; for (const j of this.jobs.filter(j => j[0] <= this.time)) { this.jobs.splice(this.jobs.indexOf(j), 1); j[1](); }
    const act = { peek: 'stepPeek', bid: 'stepBid', open: 'stepOpen' }[this.mode]; if (act) this[act](dt);
    if (this.mode === 'front' && !this.lifting && !this.held && this.up > 0) this.up = Math.max(0, this.up - dt * 1.1); // 덜 밀면 다시 내려온다
    if (this.lifting) { this.up = Math.min(1, this.up + dt / (this.calm ? .12 : .5)); if (this.up >= 1) { this.zoom = Math.min(1, this.zoom + dt / (this.calm ? .1 : .42)); if (this.zoom >= 1 && this.onOpen) { const f = this.onOpen; this.onOpen = null; f(); } } }
  },
  lift(then) { this.lifting = true; this.zoom = 0; this.onOpen = then; SH.sound.play('shutter'); },

  // ── 그리기 ──
  draw() {
    const m = this.mode, still = m === 'show' || m === 'front' && !this.lifting && this.up === this.upDrawn || m === 'alley' && (this.calm || this.time - this.drawn < .066); if (still && this.drawn > 0) return;
    this.drawn = m === 'alley' ? this.time : 1; const c = this.c; c.setTransform(this.k, 0, 0, this.k, this.side, 0); c.globalAlpha = 1;
    if (m === 'alley') SH.alleyArt(c, this.calm ? 1 : this.time); else if (m === 'front') this.drawFront(); else if (m === 'peek') this.drawPeek(); else if (m === 'bid') this.drawBid(); else this.drawOpen();
    if (this.side) { const W = this.cv.width, H = this.cv.height, s = this.side, w = Math.round(this.k * 360); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.cv, s, 0, 1, H, 0, 0, s, H); c.drawImage(this.cv, s + w - 1, 0, 1, H, s + w, 0, W - s - w, H); }
  },
  refresh() { this.drawn = -9; },
  dusk() { return this.layer('dark', c => { c.drawImage(this.litLayer(), 0, 0, 360, 300); c.fillStyle = 'rgba(8,14,25,.945)'; c.fillRect(0, 0, 360, 300);
    for (const it of this.st.items) if (it.id === 'arcade' && it.real && !it.cover) { const [x, y] = SH.SPOT[it.slot], g = c.createRadialGradient(x, y - 90, 4, x, y - 90, 74); g.addColorStop(0, 'rgba(110,235,214,.62)'); g.addColorStop(.35, 'rgba(90,220,205,.24)'); g.addColorStop(1, 'rgba(90,220,205,0)'); c.fillStyle = g; c.fillRect(0, 0, 360, 300); c.fillStyle = 'rgba(190,255,242,.55)'; c.fillRect(x - 25, y - 107, 50, 36); } }); },
  litLayer() { return this.layer('lit', c => { SH.roomArt(c, this.st); SH.stockArt(c, this.st, { time: .5 }); }); },
  frontLayer() { return this.layer('front', c => SH.frontBack(c, this.place, SH.signOf(this.st))); },
  drawFront() {
    this.upDrawn = this.up; const c = this.c, z = this.lifting ? ease(this.zoom) : 0; c.save(); c.translate(180, mix(181, 150, z)); c.scale(1 + .21 * z, 1 + .27 * z); c.translate(-180, -181);
    this.paste(this.frontLayer()); c.save(); c.beginPath(); c.rect(30, 62, 300, 238); c.clip(); this.paste(this.dusk(), 30, 56, 300, 250); c.restore(); SH.shutterFront(c, this.up, { note: SH.PLACES[this.place].쪽지 }); c.restore();
  },

  // ── 훔쳐보기 ── 불빛 안에 있으면 이름이, 오래 비추면 자세한 모습이 메모에 남는다
  peek(sec, { onSee, onLook, onEnd }) { this.peekFor = sec; this.left = sec; this.light = [180, 150]; this.goal = [180, 150]; this.touched = false; this.seen = this.st.items.map(() => 0); this.near = this.st.items.map(() => 0); this.lens = 0; this.focus = -1; Object.assign(this, { onSee, onLook, onEnd }); this.shaken = 0; },
  aim(q, finger) { if (this.mode !== 'peek') return; this.touched = true; this.finger = finger; this.goal = [clamp(q[0], 0, 360), clamp(q[1] - (finger ? 48 : 0), 4, 300)]; },
  nudge(x, y) { if (this.mode === 'peek') { this.touched = true; this.goal = [clamp(this.goal[0] + x, 0, 360), clamp(this.goal[1] + y, 0, 300)]; } },
  stepPeek(dt) {
    if (this.touched || this.time - this.born > 1.6) this.left -= dt; if (!this.touched) this.goal = [180 + Math.sin((this.time - this.born) * 1.7) * 92, 176 + Math.sin((this.time - this.born) * 2.6) * 44];
    const f = 1 - Math.pow(.0000004, dt); this.light[0] += (this.goal[0] - this.light[0]) * f; this.light[1] += (this.goal[1] - this.light[1]) * f;
    let best = -1, far = 1; this.st.items.forEach((it, i) => { const [x, y] = SH.middle(it), big = it.cover === 'box' ? 46 : { S: 38, M: 46, L: 58 }[SH.GOODS[it.id].크기], d = Math.hypot(x - this.light[0], (y - this.light[1]) * .9) / big; if (d < far) { far = d; best = i; } if (d < 1.12 && this.seen[i] === 0) { this.near[i] += dt; if (this.near[i] >= .3) { this.seen[i] = 1; this.onSee(i); } } });
    if (best !== this.focus) { this.focus = best; this.dwell = 0; } if (best >= 0) { this.dwell += dt; if (this.dwell >= .75 && this.seen[best] < 2) { this.seen[best] = 2; this.near[best] = 1; this.onLook(best); } }
    this.lens = clamp(this.lens + (best >= 0 && this.dwell > .42 ? dt / .16 : -dt / .12));
    if (this.lens > 0 && best >= 0 && this.dwell > .42) this.lensOf = best;
    const cat = this.st.items.findIndex(it => it.id === 'cat'), t0 = this.peekFor - this.left; if (cat >= 0 && this.shaken < 2 && t0 > [1.2, 3.8][this.shaken]) { this.shaken++; this.shook = this.time; SH.sound.play('rustle'); }
    const beat = Math.floor(this.time); if (beat !== this.beat) { this.beat = beat; if (this.st.items.some(it => it.id === 'clock' && it.real)) SH.sound.play('tick', beat % 2); }
    if (this.left <= 0) { const f2 = this.onEnd; this.onEnd = null; if (f2) f2(); }
  },
  drawPeek() {
    const c = this.c, z0 = ease(this.lens), R = mix(56, 82, z0), st = this.st, x = mix(this.light[0], clamp(this.light[0], 84, 276), z0), y = mix(this.light[1], clamp(this.light[1] - (this.finger ? 34 : 0), 84, 220), z0); this.paste(this.dusk()); // 크게 비출 때는 불빛이 그림판 안으로, 손가락 위로 비켜난다
    if (this.shook && this.time - this.shook < .5) { const it = st.items.find(i => i.id === 'cat'), [a, b] = SH.SPOT[it.slot], w = Math.sin((this.time - this.shook) * 60) * 2.4; begin(c, 1.6); at(a + w, b, w * .02, .74, () => r(-43, -60, 86, 60, 2, null, 1, 'rgba(214,226,240,.75)')); l(`M${a - 44} ${b - 42}l-7 -4M${a - 44} ${b - 26}l-8 1M${a + 46} ${b - 42}l7 -4M${a + 46} ${b - 26}l8 1`, 1, 'rgba(214,226,240,.75)'); }
    const g = c.createRadialGradient(x, y, 10, x, y, R * 1.9); g.addColorStop(0, 'rgba(255,224,140,.3)'); g.addColorStop(1, 'rgba(255,224,140,0)'); c.fillStyle = g; c.fillRect(0, 0, 360, 300);
    c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip(); if (this.alive()) { this.paste(this.layer('bare', q => SH.roomArt(q, st))); SH.stockArt(c, st, { time: this.time }); } else this.paste(this.litLayer());
    if (this.lens > 0) { const it = st.items[this.lensOf], s = SH.scaleOf(it), boxy = it.cover === 'box', size = boxy ? 'M' : SH.GOODS[it.id].크기, z = mix(1, { S: 2.5, M: 1.68, L: 1.06 }[size], z0), [mx, my] = SH.middle(it), tall = size === 'L' ? 74 : boxy ? 34 : 48; // 가까이
      c.globalAlpha = z0; c.fillStyle = SH.TONES[this.place][SH.toneOf(st)][0]; c.fillRect(0, 0, 360, 300); c.fillStyle = 'rgba(20,26,40,.2)'; const X = mix(mx, x, z0), Y = mix(my, y, z0) + tall * s * z; c.beginPath(); c.ellipse(X, Y, 52 * s * z, 5, 0, 0, 7); c.fill(); SH.paint(c, it, X, Y, s * z, { open: false, hue: this.lensOf, time: this.time, thick: 2.4 }); c.globalAlpha = 1; }
    const e = c.createRadialGradient(x, y, R * .55, x, y, R); e.addColorStop(0, 'rgba(8,14,25,0)'); e.addColorStop(.8, 'rgba(8,14,25,.12)'); e.addColorStop(1, 'rgba(8,14,25,.72)'); c.fillStyle = e; c.fillRect(0, 0, 360, 300); c.restore();
    if (this.lens > .5) { c.strokeStyle = 'rgba(255,214,110,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, -1.57, -1.57 + 6.283 * clamp((this.dwell - .42) / .33)); c.stroke(); }
  },

  // ── 값 부르기 ──
  bidding(a, lines, { onBid, onCall, onSold, onEnd }) { this.a = a; this.arms = {}; this.said = {}; this.word = ''; this.rush = 1; this.paw = 0; this.hand = 0; Object.assign(this, { onBid, onCall, onSold, onEnd }); this.st.rivals.forEach((q, i) => { this.arms[q.who] = 0; if (lines[i]) this.after(.15 + i * .28, () => this.say(q.who, lines[i], 1.9)); }); this.hold = .9; this.fall = this.calm ? 0 : 1; },
  say(who, text, sec = .95) { this.said[who] = [text, this.time + sec]; },
  stepBid(dt) {
    const a = this.a; if (this.fall > 0) this.fall = Math.max(0, this.fall - dt * 4.6); if (this.hold > 0) this.hold -= dt; else for (let i = 0; i < this.rush && !a.over; i++) { const was = a.rivals.map(q => q.out), e = a.tick(dt); a.rivals.forEach((q, j) => { if (q.out && !was[j] && q.who !== a.lead) this.say(q.who, { go: '허, 됐네.', cool: '…패스.', kid: '히잉.', gran: '나는 됐수.', cafe: '음, 여기까지.' }[q.who]); }); if (e) this.heard(e); }
    for (const w in this.arms) this.arms[w] += ((a.lead === w ? (a.wait < .5 || a.over ? 1 : .34) : 0) - this.arms[w]) * Math.min(1, dt * 12); this.paw += ((a.lead === 'cat' ? 1 : 0) - this.paw) * Math.min(1, dt * 10); this.hand += ((a.lead === 'me' ? 1 : 0) - this.hand) * Math.min(1, dt * 12);
  },
  heard(e) {
    if (e.kind === 'bid') { this.word = ''; if (e.who === 'cat') { SH.sound.play('meow'); this.say('cat', '야옹!', 1.2); } else { this.say(e.who, short(this.a.price) + (e.up > 1 ? '!!' : '!')); SH.sound.play('bid', this.a.count); } this.onBid(e); }
    else if (e.kind === 'call') { this.word = e.n === 1 ? '한 번!' : '두 번!'; this.wordAt = this.time; SH.sound.play('call', e.n); this.onCall(e.n); }
    else if (e.kind === 'sold') { this.word = '낙찰!'; this.wordAt = this.time; SH.sound.play('sold'); this.onSold(e.who); this.after(1.05, () => this.onEnd()); } else { this.word = '끝!'; this.wordAt = this.time; this.onSold(''); this.after(.9, () => this.onEnd()); }
  },
  mine(up) { if (!this.a.bid('me', up)) return false; this.word = ''; if (up > 1) for (const q of this.a.rivals) if (SH.RIVALS[q.who].기죽음 && !q.out) this.say(q.who, q.who === 'kid' ? '우…' : '으음…', 1.1); SH.sound.play('mine', this.a.count); this.onBid({ kind: 'bid', who: 'me', up }); return true; },
  drawBid() {
    const c = this.c, a = this.a, spot = [48, 134, 220], calm = this.calm; if (this.fall > 0) { this.paste(this.frontLayer()); c.fillStyle = '#0B121B'; c.fillRect(30, 62, 300, 238); SH.shutterFront(c, this.fall, { note: '', dents: false }); } else this.paste(this.layer('shut', q => { q.drawImage(this.frontLayer(), 0, 0, 360, 300); SH.shutterFront(q, 0, { note: '', dents: false }); }));
    begin(c, 2); const lead = a.rivals.findIndex(q => q.who === a.lead), lx = lead >= 0 ? spot[lead] : a.lead === 'me' ? 326 : a.lead === 'cat' ? 284 : 0; if (lx) { const g = c.createRadialGradient(lx, 250, 8, lx, 250, 74); g.addColorStop(0, 'rgba(255,220,120,.85)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(0, 140, 360, 160); }
    l('M112 58L112 72M248 58L248 72', 1.4); r(84, 70, 192, 68, 5, C.bark); r(90, 76, 180, 56, 3, '#27443A', .7); const name = { me: '나', cat: '고양이' }[a.lead] || (a.lead ? SH.RIVALS[a.lead].이름 : ''); t(a.price ? SH.won(a.price) : '시작 ' + SH.won(a.start), 180, 97, a.price ? 27 : 20, '#FFF8E0', 0, 900); t(a.price ? name : '아직 아무도 안 불렀어요', 180, 118, 12.5, C.sun, 0, 800); if (a.price && !a.over) { const left = clamp(1 - a.wait / SH.CALL[2]); r(100, 127, 160, 3.2, 1.6, 'rgba(255,255,255,.2)', 0); if (left > .01) r(180 - 80 * left, 127, 160 * left, 3.2, 1.6, left < .63 ? '#FF8A6B' : C.sun, 0); } // 낙찰까지 남은 시간
    a.rivals.forEach((q, i) => { const bob = calm ? 0 : Math.sin(this.time * 2.1 + i * 2) * 1.2; SH.paintCast(c, q.who, spot[i], 302, .9, { mood: a.over && a.lead === q.who ? 1 : a.mood(q), raise: this.arms[q.who], bob: a.mood(q) === 2 && !calm ? bob + Math.sin(this.time * 30) * .5 : bob }); });
    SH.paintMe(c, 332, 304, this.hand, .86); if (this.paw > .02) SH.paintPaw(c, 296, 302 + (1 - this.paw) * 60, this.paw, .72);
    a.rivals.forEach((q, i) => this.bubble(q.who, spot[i], q.who === 'kid' ? 202 : 178)); this.bubble('cat', 284, 222);
    if (this.word) { const k = clamp((this.time - this.wordAt) / .14), s = this.calm ? 1 : mix(1.7, 1, ease(k)); at(180, 158, -.04, s, () => { c.globalAlpha = k; c.font = '900 30px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(this.word, 0, 0); c.fillStyle = this.word === '낙찰!' ? '#FF8A6B' : C.sun; c.fillText(this.word, 0, 0); c.globalAlpha = 1; }); }
  },
  bubble(who, x, y) { const s = this.said[who]; if (!s || s[1] < this.time) return; const c = this.c; c.font = '800 13px Pretendard, sans-serif'; const w = c.measureText(s[0]).width + 16, X = clamp(x, w / 2 + 4, 356 - w / 2); begin(c, 1.6); p(`M${x - 5} ${y - 2}L${x + 1} ${y + 8}L${x + 7} ${y - 2}Z`, C.paper); r(X - w / 2, y - 24, w, 23, 8, C.paper); soft(`M${x - 3.6} ${y - 3}L${x + 1} ${y + 4}L${x + 5.6} ${y - 3}Z`, C.paper); t(s[0], X, y - 12, 13); },

  // ── 공개 ── 싼 물건부터 하나씩. 마지막은 뜸을 들인다
  opening(price, { onItem, onEven, onEnd, onCount }) { this.price = price; this.shown = 0; this.sum = 0; this.shownSum = 0; this.wait = .55; this.crossed = false; this.spot = null; this.stamp = 0; this.rolled = this.ended = false; this.rise = this.calm ? 1 : 0; Object.assign(this, { onItem, onEven, onEnd, onCount }); delete this.layers.hush; },
  stepOpen(dt) {
    if (this.skip) dt = 9; else if (this.hurry) dt *= 3; this.rise = Math.min(1, this.rise + dt * 2.4); this.shownSum += (this.sum - this.shownSum) * Math.min(1, dt * 11); if (Math.abs(this.sum - this.shownSum) < 60) this.shownSum = this.sum; this.onCount(this.shownSum); if (this.spot) this.spot.age += dt; if (this.shown >= 7 && this.ended) return; this.wait -= dt; if (this.wait > 0) return;
    if (this.shown === 6 && !this.rolled) { this.rolled = true; this.wait = 1.05; this.spot = { i: this.st.order[6], age: 0, hidden: true }; SH.sound.play('roll'); return; }
    if (this.shown === 7) { this.ended = true; const f = this.onEnd; this.onEnd = null; if (f) f(); return; }
    const i = this.st.order[this.shown], it = this.st.items[i]; this.shown++; this.sum += it.v; this.bornItem = this.time; this.newest = i; delete this.layers.hush; if (this.shown === 7) this.spot = { i, age: 0 }; SH.sound.play(it.id === 'cat' ? 'meow' : 'out', this.shown); this.wait = this.shown === 7 ? 2 : this.shown > 4 ? .7 : .5; this.onItem(it, this.shown);
    if (!this.crossed && this.price > 0 && this.sum >= this.price) { this.crossed = true; this.stamp = this.time; this.after(.12, () => SH.sound.play('even')); this.onEven(); }
  },
  settle() { this.mode = 'show'; this.shown = 7; this.sum = this.shownSum = this.st.total; this.spot = null; this.ended = true; this.stamp = 0; delete this.layers.hush; this.drawn = -9; },
  tag(i, k = 1) { SH.tagArt(this.c, this.st.items[i], k); },
  drawOpen() {
    const c = this.c, st = this.st, full = this.shown >= 7 && !this.spot; this.paste(this.layer('bare', q => SH.roomArt(q, st)));
    if (full) { SH.stockArt(c, st, { open: 7, time: .5 }); st.items.forEach((_, i) => this.tag(i)); return; }
    this.paste(this.layer('hush', q => { SH.stockArt(q, st, { time: .5, only: new Set(st.order.slice(this.shown)) }); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(12,18,30,.84)'; q.fillRect(0, 0, 360, 300); }));
    const out = new Set(st.order.slice(0, this.shown)), k = this.calm ? 1 : clamp((this.time - this.bornItem) / .24); SH.stockArt(c, st, { open: 7, time: .5, only: out, pop: this.newest, grow: 1 + Math.sin(k * 3.1416) * .22 }); for (const i of out) this.tag(i, i === this.newest ? k : 1);
    if (this.spot) this.drawSpot(); if (this.stamp && this.time - this.stamp < 1.5) this.drawStamp(); if (this.rise < 1) { c.save(); c.translate(180, 150); c.scale(1.2, 1.2605); c.translate(-180, -181); SH.shutterFront(c, this.rise, { note: SH.PLACES[this.place].쪽지 }); c.restore(); } // 셔터가 걷힌다
  },
  drawSpot() { // 마지막 물건을 크게
    const c = this.c, { i, age, hidden } = this.spot, it = st0(this, i), on = hidden ? 1 : clamp((2.1 - age) / .3), big = SH.GOODS[it.id].크기 === 'L'; c.globalAlpha = on; c.fillStyle = 'rgba(8,14,25,.76)'; c.fillRect(0, 0, 360, 300); const cx = 180, cy = 132, R = hidden ? 60 + Math.sin(age * 12) * 2 : mix(60, 104, ease(clamp(age / .25)));
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); c.fillStyle = hidden ? '#2A3442' : '#FFE7A6'; c.fillRect(0, 0, 360, 300); if (!hidden) { c.fillStyle = '#FFD36B'; const turn = this.calm ? 0 : age * .25; for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 150, a * .5236 + turn, a * .5236 + .2618 + turn); c.fill(); } } const s = big ? 1.12 : 1.42, y = cy + (big ? 84 : 72);
    if (hidden) { SH.paint(c, it, cx, y, s * .8, { open: false, hue: i }); c.fillStyle = 'rgba(14,20,32,.86)'; c.fillRect(0, 0, 360, 300); } else SH.paint(c, it, cx, y, s * (this.calm ? 1 : mix(.7, 1, ease(clamp(age / .22)))), { thick: 2.6, time: this.time }); c.restore();
    begin(c, 2.4); o(cx, cy, R, null, 1.2, R, 0, C.sun); if (!hidden) { const w = SH.won(it.v), x = 180; c.font = '900 27px Pretendard, sans-serif'; const W = Math.max(c.measureText(w).width, 90) + 30; r(x - W / 2, 236, W, 40, 6, it.real ? C.sun : C.paper); t(w, x, 256.5, 27, INK, 0, 900); at(180, 24, 0, 1, () => { c.font = '900 19px Pretendard, sans-serif'; const n = SH.GOODS[it.id].이름, q = c.measureText(n).width + 26; r(-q / 2, -15, q, 30, 5, INK, 0); t(n, 0, .5, 19, C.paper, 0, 900); }); } else t('마지막 하나…', 180, 224, 17, C.paper, 0, 800); c.globalAlpha = 1;
  },
  drawStamp() { const c = this.c, a = this.time - this.stamp, k = clamp(a / .12), s = this.calm ? 1 : mix(2, 1, ease(k)); c.globalAlpha = Math.min(k, clamp((1.5 - a) / .3)); at(300, 44, .16, s, () => { begin(c, 2); r(-38, -20, 76, 40, 6, 'rgba(255,250,235,.94)', 1.7, C.red); t('본전!', 0, 1, 24, C.red, 0, 900); }); c.globalAlpha = 1; },
});
const st0 = (s, i) => s.st.items[i];
