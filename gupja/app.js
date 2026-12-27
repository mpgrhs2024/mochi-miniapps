// 화면. 누르면 먼저 저장하고, 그다음에 결과를 보여 준다
const $ = id => document.getElementById(id), root = document.documentElement;
const night = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)');
let T = loadGame(dayOf()), busy = false, sure = null, say = null, freeAt = 0, skip = false, byKey = false, W = 390;
const calmOn = () => { const v = isObj(Store.get('set'))['움직임 줄이기']; return typeof v === 'boolean' ? v : still.matches; };

// 그림 준비: 다음에 나올 수 있는 모습을 결과와 상관없이 모두 미리 구워 둔다
let jobs = [], spare = [];
function warm() {
  const n = T.g.n, px = S.px, nt = S.night, fi = T.info.fi, F = (k, b) => jobs.push(() => form(k, fi, px, nt || k >= 13 && k < 15, b)); jobs = [back]; spare = [];
  if (T.g.done) return; for (const k of n < 3 ? [n + 1] : [n + 1, Math.min(TOP, n + 2)]) { F(k); if (k === TOP) jobs.push(() => split(px)); }
  for (let k = Math.max(4, n + 1); k <= Math.min(TOP, n + 4); k++) spare.push(() => { const f = form(k, fi, .5, k >= 13 && k < 15); if (!Shelf.read().seen.has(k)) shade(f, '#1B1310'); }); // 이름 양옆의 작은 그림
  if (n >= 3) { F(n, 1); for (const f of ['weak', 'strong']) { const pct = oddsNow(T, f)[1]; jobs.push(() => stone({ n, strong: f === 'strong' ? 1 : 0, pct }, px)); } } F(0);
}
const work = idle => { const j = jobs.shift() || idle && spare.shift(); if (j) j(); return !!j; };

const seenFor = () => T.info.kind === 'num' ? Shelf.read().seen : null; // 번호 판에서는 이미 본 모습만 그림으로 보인다
let cap = 0; // 그림의 촘촘함. 처음 틀을 굽는 데 오래 걸린 기기에서는 낮춘다
const side = matchMedia('(min-width: 1000px), (min-width: 640px) and (max-height: 560px)'); // 틀과 단추를 나란히 놓는 화면
function fit() {
  const box = $('stage'); box.style.maxWidth = ''; const full = box.clientWidth || 390, rest = innerHeight - 80 - box.offsetTop - 58 - ($('home').classList.contains('noted') ? 76 : 126) - 14, k = side.matches ? Math.min(full / 390, Math.max(200, innerHeight - 120) / 290) : Math.min(full / 390, Math.max(1, rest / 262)), room = rest / k, w = 390 * k;
  const H = Math.round(side.matches ? 290 : T.g.done ? clamp(room, 236, 262) : clamp(room, 240, 330)), dpr = Math.min(3, devicePixelRatio || 1), cv = $('scene'); if (w < full - 1) box.style.maxWidth = Math.floor(w) + 'px';
  S.H = H; S.px = Math.min(cap || 2.6, k * dpr); cv.style.height = Math.round(H * k) + 'px'; W = 390;
  S.night = night.matches ? 1 : 0; S.calm = calmOn() ? 1 : 0; S.fi = T.info.fi; S.seen = seenFor(); root.toggleAttribute('data-calm', !!S.calm);
  const t = performance.now(); prepare(S.px); if (!cap) { cap = performance.now() - t > 180 ? 1.8 : 2.6; S.px = Math.min(cap, k * dpr); prepare(S.px); } cv.width = Math.round(390 * S.px); cv.height = Math.round(H * S.px); paint();
}
function paint() { const c = $('scene').getContext('2d'); c.setTransform(S.px, 0, 0, S.px, 0, 0); S.t = performance.now(); if (T.g.done && !S.after && !S.bake && !holding) { const n = T.g.best, keep = S.n; S.n = n; drawDish(c, W, S.H, { shade: n > 0 && hidden(n) }); S.n = keep; } else drawScene(c, W, S.H); }
let holding = false, lastPaint = 0, pace = 32, quiet = false;
// 쉬는 동안의 움직임. 그리지 않는 틈에는 다음 그림을 굽고, 그리는 데 오래 걸리는 기기에서는 천천히 그려서 누를 틈을 남긴다
function loop(now) {
  requestAnimationFrame(loop); if (S.bake || S.after || document.querySelector('dialog[open]')) return; if (now - lastPaint < (S.calm ? 400 : pace)) return void work(true);
  lastPaint = now; const t = performance.now(); paint(); pace = clamp((performance.now() - t) * 2.4, 32, 160);
}

// 글자와 단추
let via = 0; // 센불로 두 단계를 오를 때 0.25초 스치는 가운데 단계
let shownKey = '', peeks = null; // 이름 양옆에 그려 둔 두 모습
const verb = n => n === 1 ? '한 단계' : '두 단계';
// '팥이었어요', '치즈였어요', '+13이었어요', '+12였어요'처럼 읽는 소리에 받침이 있는지 보고 붙인다
const was = s => { const ch = s.slice(-1), last = /\d/.test(ch) ? '013678'.includes(ch) : (ch.charCodeAt(0) - 44032) % 28 > 0; return s + (last ? '이었어요' : '였어요'); };
function render(kind) {
  if (S.bake) return; // 굽는 동안 그리면 결과가 먼저 보인다. 다 구우면 show가 다시 그린다
  const { g, info } = T, n = g.n, num = info.kind === 'num', best = g.done ? g.best : Math.max(0, ...g.plate.map(p => p.n)), end = limit(g.us), seen = Shelf.read().seen; clearTimeout(sure); sure = null;
  $('date').textContent = num ? info.text : `${info.text} ${info.week}요일`; $('fill').textContent = `${num ? '이 번호의' : '오늘의'} 속 ${FILLS[info.fi][0]}`;
  drawFires(); $('left').textContent = `남은 불 ${g.left}번`; $('dish').textContent = best ? `접시 +${best}` : '접시 비었음'; $('limit').textContent = `${endName(info)} +${end}`;
  $('rare').hidden = end !== TOP || g.done; $('rare').textContent = `${seen.has(TOP) ? '붕어가' : SECRET + '이'} 나올 수 있는 ${num ? '번호' : '날'}`;
  // 알림줄: 어제의 불길, 돌아가기, 새 날
  const today = dayOf(), y = num || info.key !== today.key ? null : yesterday(); let note = '';
  if (num) note = '오늘로 돌아가기'; else if (info.key !== today.key && g.done) note = `${today.text}의 불이 켜졌어요. 오늘 굽기`; else if (y && !g.turn) note = '어제의 불길 20개가 공개됐어요. 보기'; $('notice').hidden = !note; $('notice').textContent = note; $('notice').classList.toggle('chip', num); $('home').classList.toggle('noted', !!note && !num && !g.done);
  // 이름과 한마디
  const N = $('name'), L = $('line'), b = S.burnt; N.textContent = ''; let line = '';
  const head = k => { if (!k) { N.append(STAGES[0][0]); return; } const e = document.createElement('b'); e.textContent = `+${k}`; N.append(e, ` ${STAGES[k][0]}`); };
  if (g.done && !holding) { if (!g.best) { N.append('빈 접시'); line = '설거지는 안 해도 돼요.'; } else if (g.best === TOP) N.append(hidden(TOP) ? `+15 ${SECRET}이 들어 있었다` : STAGES[TOP][1]); else { head(g.best); line = num ? `불 번호 ${info.no}의 기록이에요.` : '오늘의 기록이에요. 내일은 다른 불이 켜져요.'; } }
  else if (S.n === TOP && !via) N.append(hidden(TOP) ? `+15 ${SECRET}이 들어 있었다` : STAGES[TOP][1]);
  else if (b) { N.append(b.line); line = `+${b.n} ${STAGES[b.n][0]}. 탈 확률은 ${b.pct}%였다.`; }
  else { head(via || n); line = say || STAGES[via || n][1]; }
  L.textContent = line; L.hidden = !line; $('first').hidden = kind !== 'new';
  // 다음 모습 두 가지의 윤곽
  const peek = !g.done && n >= 3 && !b; $('say').classList.toggle('alone', !peek); if (peek) { const key = [n, info.key, seen.size, info.fi].join(), two = [$('next1'), $('next2')]; if (key !== shownKey) { shownKey = key; peeks = () => { peeks = null; two.forEach((cv, i) => tile(cv, Math.min(TOP, n + 1 + i), seen, info.fi)); }; if (S.after && !S.calm) two.forEach(cv => { cv.width = cv.width; }); else peeks(); } }
  // 단추
  const play = !g.done || holding; $('act').hidden = !play; $('act').classList.toggle('over', g.done); $('result').hidden = play; $('one').hidden = n >= 3; $('two').hidden = n < 3; const told = lowAt(T, g.turn + 1) > 0, put = (id, f, k) => { const [p, q] = oddsNow(T, f); $(id).querySelector('span').textContent = n < 3 ? `성공 ${p}%, 타지 않아요` : `성공 ${p}% · 탈 확률 ${q}%`; const i = $(id).querySelector('i'); if (i) i.textContent = `· ${verb(Math.min(k, TOP - n))}`; };
  if (!g.done) { if (n < 3) put('one', 'weak', 1); else { put('weak', 'weak', 1); put('strong', 'strong', 2); if (told && !b && !say) L.textContent = '친구가 이 불에서 태웠어요.'; } }
  $('plate').hidden = n < 3 || g.done; $('plate').textContent = '접시에 담기'; $('plate').classList.remove('sure'); $('stop').hidden = !(best && n < 3 && !g.done); $('stop').textContent = num ? '여기까지' : '오늘은 여기까지'; $('stop').classList.remove('sure'); $('askPlate').hidden = n < 3 || g.done; $('askLine').hidden = !b || g.done; $('tombNow').hidden = !b || !!S.bake;
  if (!play) { const c = tally(g), q = $('squares'); q.textContent = ''; for (const [k, name] of [['y', '약불로 올라감'], ['o', '센불로 올라감'], ['w', '그대로'], ['b', '탐']]) for (let i = 0; i < c[k]; i++) { const e = document.createElement('i'); e.className = k; q.append(e); } q.setAttribute('aria-label', `약불로 올라감 ${c.y}번, 센불로 올라감 ${c.o}번, 그대로 ${c.w}번, 탐 ${c.b}번`); $('burnt').textContent = '태운 불 ' + (g.burns.length ? g.burns.map(burnText).join(', ') : '없음'); $('back').hidden = !num; }
  $('nosave').hidden = !Store.off; root.toggleAttribute('data-off', Store.off); $('scene').setAttribute('aria-label', g.done && !holding ? (g.best ? `접시에 담긴 ${formName(g.best)}` : '빈 접시') : b ? `까맣게 탄 ${STAGES[b.n][0]}과 작은 묘비` : `무쇠 틀과 ${S.n === TOP && !hidden(TOP) ? '반으로 갈라진 붕어빵' : formName(S.n)}`);
  root.toggleAttribute('data-sky', !!REST(g.done && !holding ? g.best : b ? 0 : S.n)[3]);
  if (byKey && !busy && (document.activeElement === document.body || !document.activeElement || !document.activeElement.offsetParent) && !document.querySelector('dialog[open]')) (g.done && !holding ? $('openShare') : n < 3 ? $('one') : $('weak')).focus({ preventScroll: true });
}
function drawFires() {
  const { g } = T, box = $('fires'); if (!box.children.length) for (let i = 1; i <= TURNS; i++) { const e = document.createElement('i'); e.dataset.n = i; e.innerHTML = '<svg aria-hidden="true"><use href="#f1"/></svg>'; box.append(e); }
  [...box.children].forEach((e, i) => { const t = i + 1, burnt = g.burns.some(b => b.turn === t) && !(S.bake && t === g.turn); e.className = burnt ? 'burnt' : t <= g.turn ? 'used' : (t === g.turn + 1 && !g.done ? 'now' : '') + (lowAt(T, t) ? ' told' : ''); });
  const known = [...new Set(T.reports.flat().map(b => b.turn))].filter(t => t > g.turn).sort((a, b) => a - b), gone = g.burns.filter(b => !(S.bake && b.turn === g.turn)).map(b => b.turn); box.setAttribute('aria-label', `불 20개 가운데 ${g.turn}개를 썼어요.${gone.length ? ` 태운 불은 ${gone.join(', ')}번째예요.` : ''}${known.length ? ` 친구가 태웠다고 알려 준 불은 ${known.join(', ')}번째예요.` : ''}`);
}
// 작은 그림 한 칸. 못 본 모습은 검은 윤곽, +15는 물음표
function tile(cv, n, seen, fi, label = true) {
  const w = cv.width = 164, h = cv.height = 122, c = cv.getContext('2d'), k = w / 410; if (n >= 13 && n < 15 && seen.has(n)) { c.fillStyle = '#141830'; c.fillRect(0, 0, w, h); }
  posing({ fi, night: 0, seen: null }, () => { const z = label ? k * .9 : k; c.setTransform(z, 0, 0, z, w / 2 + (label ? 6 : 0), h / 2 + (label ? 14 : 5)); if (n === TOP && !seen.has(TOP)) question(c, 0, 0, 1.25); else if (n === TOP) putSplit(c, 0, 0, 1, 1, .5); else putForm(c, n, 0, 0, 1, seen.has(n) ? { px: .5, stiff: 1 } : { px: .5, stiff: 1, shade: '#1B1310' }); c.setTransform(1, 0, 0, 1, 0, 0); });
  if (label) { const dark = n >= 13 && n < 15 && seen.has(n); c.font = `900 29px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'top'; c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = dark ? '#141830' : '#E7D9BC'; c.strokeText('+' + n, 7, 6); c.fillStyle = dark ? '#FFE3A6' : '#2B1E14'; c.fillText('+' + n, 7, 6); }
}

// 다른 화면에서 이어 구웠으면 그쪽을 따른다
function fresh() {
  if (T.info.kind === 'day' && !T.g.turn && !T.g.done && T.info.key !== dayOf().key) { T = loadGame(dayOf()); reset(); return true; }
  const now = loadGame(T.info); if (now.order === T.order && now.done === T.done) { T.reports = now.reports; return true; }
  T = now; reset(); say = '다른 화면에서 이어 구웠어요. 여기부터 이어 가요.'; render(); say = null; return false;
}
function reset() { quiet = false; S.burnt = null; S.after = null; S.bake = 0; holding = false; S.n = T.g.n; S.fi = T.info.fi; S.split = -9999; S.seen = seenFor(); render(); fit(); warm(); }
// 끝내지 않고 지나간 날을 정리한다. 무언가를 누를 때만 적는다
function settle(shelf) { let hit = false; for (const t of Shelf.late(dayOf().key)) { if (t.info.key === T.info.key) continue; saveGame(t); if (Shelf.add(shelf, t.info.fi, t.g.best)) hit = true; } return hit; }

function bake1(fire) {
  if (busy || quiet || T.g.done || performance.now() < freeAt || document.querySelector('dialog[open]') || !fresh()) return; const from = T.g.n; if (from < 3) fire = 'weak';
  const pct = oddsNow(T, fire), told = lowAt(T, T.g.turn + 1) > 0, day = T.info.kind === 'day'; busy = true; skip = false; say = null; if (via || sure) { via = 0; render(); }
  T.order += fire === 'strong' ? 's' : 'w'; T.g = replay(T.info.no, T.order, T.done); T.done = T.g.done; saveGame(T); // 먼저 적고, 그다음에 보여 준다
  const b = T.g.bakes[T.g.bakes.length - 1], shelf = Shelf.read(), lost = day && !shelf.seen.has(from), before = (lost ? shelf.seen.add(from) : shelf.seen).size, two = b.r > 0 && fire === 'strong' && b.to - from === 2; // lost: 굽던 중에 기록을 지웠어도 눈앞의 모습은 본 것이다
  Count.add(from < 3 ? '굽기' : FIRE[fire], b.r, pct); let hit = settle(shelf) || lost; if (day) { if (b.r > 0) { if (two) shelf.seen.add(from + 1); shelf.seen.add(b.to); } if (b.to === TOP || T.g.done) hit = Shelf.add(shelf, T.info.fi, T.g.best) || hit; } if (hit || shelf.seen.size > before) Shelf.write(shelf);
  const dead = b.r < 0 ? { n: from, fi: T.info.fi, fire, strong: fire === 'strong' ? 1 : 0, turn: b.turn, pct: pct[1], day: T.info.text, line: epitaph({ n: from, turn: b.turn, fire }, told, T.info.no) } : null; if (dead) Tomb.add(dead);
  root.classList.add('busy'); S.strong = fire === 'strong' ? 1 : 0; S.seed = b.turn; S.after = null; S.bake = 1; if (!S.burnt) S.n = from; drawFires(); $('left').textContent = `남은 불 ${T.g.left}번`; $('tombNow').hidden = $('first').hidden = true;
  const t0 = performance.now(), len = S.calm ? 0 : wait(S.burnt ? 0 : from), step = () => { const e = performance.now() - t0; if (e < len && !skip) { S.bake = Math.max(1, e); work(); paint(); requestAnimationFrame(step); return; } while (work()); S.bake = 0; show(b, two, dead, shelf.seen.size > before); };
  requestAnimationFrame(step);
}
function show(b, two, dead, fresh1) {
  const kind = b.r > 0 ? 'up' : b.r < 0 ? 'burn' : 'same', len = S.calm ? 1 : { up: two ? 550 : 300, burn: 1000, same: 200 }[kind], t0 = performance.now(), last = T.g.done; holding = last; skip = false;
  S.burnt = dead; S.n = b.r < 0 ? 0 : b.to; if (b.to === TOP) S.split = t0; S.after = { kind, t: 0, len, from: b.from, mid: two ? b.from + 1 : null }; if (kind === 'same') say = '그대로예요. 불 하나를 썼어요.';
  const secret = b.to === TOP && !hidden(TOP); if (secret) { root.toggleAttribute('data-sky', false); $('name').textContent = ''; $('line').textContent = ''; $('say').classList.add('alone'); $('act').classList.add('over'); quiet = true; setTimeout(() => { quiet = false; if (S.n === TOP) { render(); fit(); } }, S.calm ? 0 : 1150); } else { via = two && !S.calm ? b.from + 1 : 0; render(!via && fresh1 ? 'new' : ''); if (via) setTimeout(() => { if (S.n !== b.to || S.burnt || S.bake) return; via = 0; render(fresh1 ? 'new' : ''); pop(); }, 250); }
  const pop = () => { const E = $('say'); E.classList.remove('up'); void E.offsetWidth; E.classList.add('up'); }; if (kind === 'up') pop(); else $('say').classList.remove('up');
  writeNow(T); say = null; const free = () => { busy = false; root.classList.remove('busy'); freeAt = Math.max(performance.now(), t0 + (S.calm ? 280 : 0)); if (!last) { warm(); if (byKey && !quiet) render(fresh1 ? 'new' : ''); } };
  if (kind === 'same' && !last) { if (peeks) peeks(); free(); }
  const step = () => { const e = performance.now() - t0, A = S.after; if (!A) return; A.t = e; if (e < len && !(skip && kind !== 'same')) { paint(); requestAnimationFrame(step); return; } S.after = null; paint(); if (peeks) peeks(); if (busy) free(); if (last) setTimeout(finish, S.calm ? 600 : kind === 'burn' ? 1500 : secret ? 2600 : 1000); };
  requestAnimationFrame(step);
}
function finish() { if (!holding) return; holding = false; S.burnt = null; S.after = null; fit(); render(); writeNow(T); paint(); }

// 담기와 일찍 끝내기는 두 번 눌러야 한다
function twice(id, ask, f) { const b = $(id); if (busy || S.bake) return; if (!sure || !b.classList.contains('sure')) { clearTimeout(sure); b.textContent = ask; b.classList.add('sure'); sure = setTimeout(() => { sure = null; render(); }, 3000); return; } clearTimeout(sure); sure = null; b.classList.remove('sure'); f(); }
function keep(done) {
  if (!fresh() || (done ? T.g.done || !T.g.plate.length : T.g.done || T.g.n < 3)) return; const from = T.g.n, shelf = Shelf.read(); if (!done) T.order += 'p'; T.g = replay(T.info.no, T.order, done); T.done = T.g.done; saveGame(T);
  let hit = settle(shelf); if (T.info.kind === 'day') { hit = Shelf.add(shelf, T.info.fi, done ? T.g.best : from) || hit; if (!shelf.seen.has(from)) hit = shelf.seen.add(from); } if (hit) Shelf.write(shelf); writeNow(T); S.burnt = null; S.n = T.g.n; if (done) { S.after = null; return finish(holding = true); }
  say = `${STAGES[from][0]}을 담았어요. 남은 불은 새 반죽으로 이어 써요.`; render(); say = null; warm(); if (S.calm) return paint(); const t0 = performance.now(); S.after = { kind: 'pour', t: 0, len: 520, from }; const step = () => { const A = S.after; if (!A || A.kind !== 'pour') return; A.t = performance.now() - t0; if (A.t >= A.len) S.after = null; paint(); if (S.after) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

// 창
const open = id => { const d = $(id); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); d.scrollTop = 0; }, close = d => { if (d.close) d.close(); else d.removeAttribute('open'); };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
function yesterday() { const t = loadGame(dayOf(-1)); return t.order ? { ...t, g: { ...t.g, best: Math.max(t.g.best, t.g.n) } } : null; }

const tell = (id, msg) => { const e = $(id); e.textContent = msg; if (msg) e.scrollIntoView({ block: 'nearest' }); }; // 자판이 올라와 화면이 짧아도 알림 글이 보이게 굴린다
function reportList(msg = '') { const ul = $('told'); ul.textContent = ''; T.reports.forEach((r, i) => { const li = el('li'), x = el('button', '빼기'); x.type = 'button'; x.setAttribute('aria-label', `친구 ${i + 1}의 제보 빼기`); x.onclick = () => { if (busy) return; if (!fresh()) return reportList('다른 화면에서 이어 구웠어요. 다시 눌러 주세요.'); T.reports.splice(i, 1); saveGame(T); warm(); render(); reportList('제보를 뺐어요.'); }; li.append(el('span', `친구 ${i + 1}: ${r.map(burnText).join(', ')}`), x); ul.append(li); }); tell('said', msg); }
function takeReports() {
  if (busy) return; if (!fresh()) return reportList('다른 화면에서 이어 구웠어요. 다시 눌러 주세요.'); const text = $('paste').value, num = T.info.kind === 'num'; if (!text.trim()) return reportList('붙여 넣은 글이 없어요.'); if (T.g.done) return reportList('이 판은 이미 끝났어요. 제보는 다 굽기 전에 넣어 주세요.');
  const parts = splitReports(text); let good = 0, bad = 0, clean = 0, dup = 0, full = 0;
  for (const p of parts) { const r = readReport(p, T.info.label, T.info.no); if (!r) bad++; else if (!r.length) clean++; else if (T.reports.some(o => o.map(burnText).join() === r.map(burnText).join())) dup++; else if (T.reports.length >= 5) full++; else { T.reports.push(r); good++; } }
  if (good) { saveGame(T); $('paste').value = ''; } const wrong = num ? '이 번호와 맞지 않는 글이에요. 번호를 확인해 주세요.' : '오늘 불과 맞지 않는 글이에요. 날짜를 확인해 주세요.', out = [];
  if (good) out.push(good > 1 ? `친구 ${good}명의 제보를 넣었어요.` : '제보를 넣었어요.'); if (clean) out.push(clean > 1 ? `${clean}명은 한 번도 태우지 않았어요.` : '이 친구는 한 번도 태우지 않았어요.'); if (dup) out.push('이미 넣은 제보예요.'); if (full) out.push('제보는 다섯 명까지 받아요.'); if (bad || !parts.length) out.push((good || clean || dup || full) ? `맞지 않는 글 ${bad}개는 뺐어요.` : wrong);
  warm(); render(); reportList(out.join(' '));
}
function shelfView() {
  const s = Shelf.read(); for (const t of Shelf.late(dayOf().key)) if (t.info.key !== T.info.key) Shelf.add(s, t.info.fi, t.g.best); const tombs = Tomb.read(), F = $('forms'), O = $('tops'), M = $('tombs'); F.textContent = O.textContent = M.textContent = ''; $('openYday').hidden = !yesterday();
  $('seenN').textContent = `${s.seen.size} / 16`; $('topN').textContent = `${Object.keys(s.top).length} / 30`; $('tombN').textContent = tombs.length ? `최근 ${tombs.length}개` : ''; $('noTomb').hidden = !!tombs.length; $('askLine2').hidden = !tombs.length;
  const later = []; STAGES.forEach(([name], n) => { const li = el('li'), cv = el('canvas'), has = s.seen.has(n); li.append(cv, el('b', n ? `+${n}` : '0'), el('span', has ? name : n === TOP ? SECRET : '못 본 모습')); F.append(li); later.push(() => tile(cv, n, s.seen, T.info.fi, false)); });
  FILLS.forEach(([name], i) => { const top = s.top[name] || 0, li = el('li', null, top ? '' : 'none'), cv = el('canvas'); li.append(cv, el('b', top ? `+${top}` : '아직'), el('span', name)); O.append(li); later.push(() => top ? tile(cv, top, new Set([top]), i, false) : tile(cv, 2, new Set(), i, false)); });
  tombs.forEach(b => { const li = el('li'), x = el('button'); x.type = 'button'; x.append(el('b', `+${b.n}`), el('span', b.line), el('small', `${b.day} ${FIRE[b.fire]} ${b.pct}%`)); x.onclick = () => { close($('shelf')); cardView(b); }; li.append(x); M.append(li); });
  open('shelf'); const go = () => { for (let i = 0; i < 2; i++) { const f = later.shift(); if (f) f(); } if (later.length && $('shelf').open) setTimeout(go, 0); }; go();
}

// 어제의 불길: 지난 불이라 순서까지 모두 보여 준다
function bestPath(us) {
  let at = new Map([[0, null]]), top = { n: 0, node: null }; for (let i = 0; i < us.length; i++) { const next = new Map(); for (const [n, prev] of at) for (const m of n < 3 ? [n] : [n, 0]) for (const f in odds(m)) { const to = bake(m, f, us[i]).n; if (!next.has(to)) next.set(to, { prev, turn: i + 1, plate: m !== n ? n : 0, fire: f, base: m, to }); } at = next; for (const [n, node] of at) if (n > top.n) top = { n, node }; if (top.n === TOP) break; }
  const out = []; for (let p = top.node; p; p = p.prev) out.unshift(p); return out;
}
function ydayView() {
  const t = yesterday(); if (!t) return; const { g, info } = t, path = bestPath(g.us), end = limit(g.us), act = b => b.from < 3 && b.fire === 'weak' ? '굽기' : FIRE[b.fire]; $('ydayT').textContent = `어제의 불길, ${info.text}`; $('ydaySay').textContent = `어제 불의 끝은 +${end}, 내 기록은 ${was(g.best ? '+' + g.best : '빈 접시')}. 속은 ${was(FILLS[info.fi][0])}.`; open('yday');
  const B = $('ydayRows').tBodies[0]; B.textContent = ''; const plated = new Map(g.plate.filter(p => p.n < TOP).map(p => [p.turn, p.n])); g.us.forEach((u, i) => { const b = g.bakes[i], q = path[i], tr = el('tr'), bar = el('u'), td = el('td'); bar.style.width = Math.max(4, u / 100) + '%'; td.append(bar); tr.append(el('td', i + 1), td, el('td', b ? `${plated.has(i) ? `+${plated.get(i)} 담고 ` : ''}${act(b)} ${b.r > 0 ? '+' + b.to : b.r < 0 ? '탐' : '그대로'}` : '안 씀'), el('td', q ? `${q.plate ? `+${q.plate} 담고 ` : ''}${q.base < 3 ? '굽기' : FIRE[q.fire]} +${q.to}` : '끝')); B.append(tr); });
  const cv = $('ydayMap'), dpr = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d'), css = getComputedStyle(root), col = k => css.getPropertyValue(k).trim(); cv.width = w * dpr; cv.height = h * dpr; c.scale(dpr, dpr); const X = i => 26 + (i - .5) * (w - 34) / 20, Y = n => h - 20 - n * (h - 34) / 15;
  c.font = `700 11px ${FONT}`; c.textBaseline = 'middle'; for (const n of [0, 5, 10, 15]) { c.strokeStyle = col('--line'); c.lineWidth = 1; c.beginPath(); c.moveTo(24, Y(n)); c.lineTo(w - 6, Y(n)); c.stroke(); c.fillStyle = col('--dim'); c.textAlign = 'right'; c.fillText(n ? '+' + n : '0', 20, Y(n)); }
  c.textAlign = 'center'; g.us.forEach((u, i) => { const bh = u / 10000 * (h - 40); c.globalAlpha = .24; c.fillStyle = col('--strong'); c.fillRect(X(i + 1) - (w - 34) / 50, h - 20 - bh, (w - 34) / 25, bh); c.globalAlpha = 1; if (!((i + 1) % 5) || !i) { c.fillStyle = col('--dim'); c.fillText(i + 1, X(i + 1), h - 8); } });
  const draw = (steps, color, lw, dash) => { c.strokeStyle = color; c.lineWidth = lw; c.setLineDash(dash); c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(X(.5), Y(0)); for (const s of steps) { if (s.plate) { c.lineTo(X(s.turn - .62), Y(s.plate)); c.moveTo(X(s.turn - .5), Y(0)); } c.lineTo(X(s.turn), Y(s.to)); } c.stroke(); c.setLineDash([]); };
  draw(path, col('--dish'), 3, [2, 6]); draw(g.bakes.map(b => ({ turn: b.turn, to: b.to, plate: plated.get(b.turn - 1) || 0 })), col('--strong'), 3.5, []); for (const b of g.burns) { const x = X(b.turn), y = Y(0); c.strokeStyle = col('--ink'); c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - 5, y - 5 * s); c.lineTo(x + 5, y + 5 * s); c.stroke(); } } for (const [k, n] of plated) { c.fillStyle = col('--strong'); c.beginPath(); c.arc(X(k), Y(n), 5, 0, 7); c.fill(); }
}

let cardNo = 0; // 지금 보이는 카드의 차례. 글꼴이 늦게 와도 다른 카드로 바꿔 그리지 않게 한다
function cardView(b) {
  const seen = Shelf.read().seen, num = T.info.kind === 'num', mine = T.g.burns.length ? Tomb.read().find(v => v.day === T.info.text) : null, tomb = b || mine, done = T.g.done; const pic = (draw, name, alt) => { const at = ++cardNo, put = () => { const url = draw().toDataURL('image/png'); $('cardImg').src = url; $('cardImg').alt = alt; $('cardSave').href = url; $('cardSave').download = name; }; inked = ''; put(); whenType(inked, () => { if (at === cardNo && $('card').open) put(); }); };
  const bread = () => { pic(() => breadCard(T, num && !seen.has(T.g.best)), `gupja-${T.info.kind === 'num' ? T.info.no : T.info.key.slice(4)}.png`, `${T.info.text}의 붕어빵 카드. ${T.g.best ? formName(T.g.best) : '빈 접시'}`); press(1); }, grave = () => { pic(() => tombCard(tomb, !seen.has(tomb.n)), `gupja-tomb-${tomb.n}.png`, `묘비 카드. +${tomb.n} ${STAGES[tomb.n][0]}. ${tomb.line} 탈 확률은 ${tomb.pct}%였다.`); press(0); }, press = k => { $('tabBread').setAttribute('aria-pressed', !!k); $('tabTomb').setAttribute('aria-pressed', !k); };
  $('cardTabs').hidden = !!b || !done || !tomb; $('tabBread').onclick = bread; $('tabTomb').onclick = grave; $('cardT').textContent = b || !done ? '묘비 카드' : '카드'; open('card'); if (b || !done) grave(); else bread();
}
function numView() {
  const keys = Store.keys('num:').map(k => +k.slice(4)).filter(n => Number.isInteger(n) && n > 0 && n < 10000).map(n => loadGame(numInfo(n))).filter(t => t.order).sort((a, b) => a.done - b.done || a.info.no - b.info.no), ul = $('nums'); ul.textContent = ''; $('numN').textContent = keys.length ? `${keys.length}개` : '아직 없어요'; $('numSaid').textContent = ''; $('numIn').value = '';
  keys.slice(0, 60).forEach(t => { const li = el('li'), x = el('button', `${t.info.no} ${t.done ? (t.g.best ? '+' + t.g.best : '빈 접시') : '굽는 중'}`); x.type = 'button'; x.onclick = () => goNum(t.info.no); li.append(x); ul.append(li); }); open('num');
}
function goNum(no) { if (busy) return; close($('num')); T = loadGame(numInfo(no)); say = null; reset(); scrollTo(0, 0); }
function goToday() { if (busy) return; T = loadGame(dayOf()); say = null; reset(); scrollTo(0, 0); }
function setView() {
  const B = $('odds').tBodies[0]; B.textContent = ''; for (let n = 0; n < TOP; n++) { const o = odds(n), tr = el('tr'); tr.append(el('td', n ? '+' + n : '0'), el('td', o.weak[0] + '%'), el('td', o.weak[1] + '%'), el('td', o.strong ? o.strong[0] + '%' : '-'), el('td', o.strong ? o.strong[1] + '%' : '-')); B.append(tr); }
  const v = Count.read(), U = $('stats'); U.textContent = ''; let any = 0; for (const k of ['굽기', '약불', '센불']) { const o = v[k], m = o['누름']; if (!m) continue; any = 1; const p = x => Math.round(x / m * 100) + '%', li = el('li'); li.append(el('b', `${k} ${m}번`), `, 성공 ${p(o['성공'])}, 표대로면 ${p(o['표 성공'])}`); if (k !== '굽기') li.append(el('br'), `탐 ${p(o['탐'])}, 표대로면 ${p(o['표 탐'])}`); U.append(li); } if (!any) U.append(el('li', '아직 누른 불이 없어요. 누를 때마다 결과와 표를 나란히 적어 둘게요.')); else U.append(el('li', '많이 누를수록 표에 가까워져요. 친구 제보가 있으면 다시 계산한 확률로 셉니다.', 'small')); $('calm').checked = calmOn(); $('wipe').textContent = '기록 지우기'; $('wipe').classList.remove('sure'); open('set');
}
function wipe() { for (const k of ['shelf', 'tomb', 'count', 'now']) Store.del(k); const today = dayOf().key; for (const k of Store.keys('day:')) if (k !== today && k !== T.info.key) Store.del(k); if (S.burnt) S.burnt = null; close($('set')); S.n = T.g.n; reset(); }

$('one').onclick = () => bake1('weak'); $('weak').onclick = () => bake1('weak'); $('strong').onclick = () => bake1('strong');
$('plate').onclick = () => twice('plate', '정말 담을까요?', () => keep(false)); $('stop').onclick = () => twice('stop', '한 번 더 누르면 끝나요', () => keep(true));
$('openReport').onclick = () => { if (busy) return; reportList(); open('report'); }; $('check').onclick = takeReports; $('paste').addEventListener('paste', () => setTimeout(() => { if ($('paste').value.trim()) { takeReports(); $('paste').blur(); } }, 0)); // 붙여 넣으면 바로 확인한다. 자판이 단추를 가려도 결과가 보인다
 $('openShelf').onclick = () => { if (!busy) shelfView(); }; $('openSet').onclick = () => { if (!busy) setView(); }; $('openYday').onclick = () => { close($('shelf')); ydayView(); };
$('notice').onclick = () => { if (busy) return; if (T.info.kind === 'num' || T.info.key !== dayOf().key) goToday(); else ydayView(); }; $('back').onclick = goToday; $('openShare').onclick = () => { const e = $('shareText'); e.value = shareText(T); open('share'); e.style.height = 'auto'; e.style.height = e.scrollHeight + 6 + 'px'; }; $('shareText').onclick = $('shareText').onfocus = () => { $('shareText').select(); $('shareText').setSelectionRange(0, 9999); };
$('openCard').onclick = () => cardView(); $('tombNow').onclick = () => { if (!busy && S.burnt) cardView(S.burnt); }; $('openNum').onclick = numView;
$('numGo').onclick = () => { const s = $('numIn').value.trim(), n = /^\d{1,4}$/.test(s) ? +s : 0; if (n < 1) return tell('numSaid', '1부터 9999까지 숫자로 적어 주세요.'); goNum(n); }; $('numIn').onkeydown = e => { if (e.key === 'Enter') $('numGo').click(); };
// 안 구운 번호: 오늘의 번호와 구운 개수로 정해지는 자리부터 찾는다
$('numAny').onclick = () => { const used = new Set(Store.keys('num:').map(k => +k.slice(4))); let n = fires(dayOf().no + used.size)[0] % 9999 + 1; for (let i = 0; i < 9999 && used.has(n); i++) n = n % 9999 + 1; goNum(n); };

$('calm').onchange = () => { const v = isObj(Store.get('set')); v['움직임 줄이기'] = $('calm').checked; Store.set('set', v); fit(); render(); };
$('wipe').onclick = () => { const b = $('wipe'); if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; setTimeout(() => { b.classList.remove('sure'); b.textContent = '기록 지우기'; }, 3000); return; } b.classList.remove('sure'); wipe(); };
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => close(b.closest('dialog')); }); document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)) close(d); }); // 창 바깥의 위와 옆만. 아래는 피클의 탭을 누르려던 손일 수 있다
  d.addEventListener('close', () => { if (d.id === 'card') { $('cardImg').removeAttribute('src'); $('cardSave').removeAttribute('href'); } lastPaint = 0; }); });
document.querySelectorAll('a[href^="prompt:"]').forEach(a => a.addEventListener('click', () => writeNow(T)));

const keys = on => { byKey = on; root.toggleAttribute('data-key', on); }; // 초점 테두리는 keyboard를 쓸 때만
addEventListener('keydown', e => { keys(true); if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }, true); addEventListener('pointerdown', e => { keys(false); if (busy && !e.target.closest('button, a, dialog')) skip = true; const r = $('scene').getBoundingClientRect(); S.look = [clamp((e.clientX - r.left - r.width * .4) / r.width * 2.2, -1, 1), clamp((e.clientY - r.top - r.height * .5) / r.height * 1.6, -1, 1)]; }, true);
addEventListener('resize', () => { fit(); }); night.addEventListener('change', () => { fit(); warm(); render(); }); still.addEventListener('change', fit); side.addEventListener('change', fit);
addEventListener('storage', e => { if (!busy && (!e.key || e.key === 'gupja:' + T.info.key)) { T = loadGame(T.info); reset(); } }); addEventListener('pageshow', e => { if (e.persisted) { busy = false; root.classList.remove('busy'); T = loadGame(T.info); reset(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden || busy) return; if (T.info.kind === 'day' && T.info.key !== dayOf().key && (T.g.done || !T.g.turn)) goToday(); else fresh(); });
setInterval(() => { if (!busy && !document.hidden && T.info.kind === 'day' && T.info.key !== dayOf().key && !document.querySelector('dialog[open]')) { if (!T.g.turn) goToday(); else if (T.g.done && $('notice').hidden) render(); } }, 5000);
// 글꼴이 늦게 오면 글자가 든 그림(손잡이, 작은 묘비, +8의 이름표)만 다시 그린다
const LETTERS = '스무 번만 굽자 붕어 아님 약불 센불 탈 확률 +0123456789%?', inkAgain = () => { stones.clear(); for (const m of [bigForms, smallForms]) for (const k of [...m.keys()]) if (k.startsWith('8,')) m.delete(k); iron.handle = handle(S.px); paint(); };
reset(); whenType(LETTERS, inkAgain); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => whenType(LETTERS, inkAgain)); requestAnimationFrame(loop);
