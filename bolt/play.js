/* play.js: 판 하나를 푸는 일. 누르기, 되돌리기, 힌트, 막힘, 끝냄, 가장 적은 풀이 보기를 맡는다.
   판의 상태는 '푼 차례'(moves) 하나로 정해진다. 화면은 그것을 따라 그릴 뿐이라 언제든 다시 그릴 수 있다.
   푼 볼트는 봉투에 담는다. 같은 볼트를 이어 풀면 한 봉투에 담기고, 다른 볼트를 풀면 앞 봉투를 봉하고 새 봉투를 연다. */
(function (root) {
  'use strict';
  const BT = root.BT, R = BT.rules, D = BT.draw, M = BT.motion, S = BT.save, $ = id => document.getElementById(id);
  const IDS = Object.keys(BT.plans), SEASON = new Set(['tree', 'snow', 'bell', 'purse', 'rabbit', 'pumpkin']);
  const SPARE = 238;           // 날마다 한 판의 끝에서 이만큼은 자유 분해에 먼저 쓴다
  const LID = 27, UNDER = 18;  // 손가락이 이만큼 안에 닿으면 그 볼트로 본다
  let g = null;

  /* ---------- 어떤 판인가 ----------
     열쇠: 's:3'은 도면 3, 'd:2026-12-25'는 그날의 분해, 'm:0'은 자유 분해 첫 장 */
  function word(i, turn) {
    const w = BT.days.list[i], c = w.charCodeAt(0);
    return { id: IDS[c < 91 ? c - 65 : c - 71], par: +w[1], flip: (w[2] === '<') !== turn, kinds: w.slice(3) };
  }
  function ofDay(key) {
    const N = BT.days.list.length, [y, m, d] = BT.days.from, first = S.day.key(new Date(y, m - 1, d, 12)), i = S.day.gap(first, key);
    if (i >= 0 && i < N) return word(i, false);
    // 만들어 둔 날을 벗어나면 좌우를 뒤집어 다시 쓴다. 105주씩 돌려써서 월요일은 쉽고 일요일은 어려운 것이 그대로다
    const L = N - N % 7, lap = Math.floor(i / L), turn = lap % 2 !== 0;
    let at = i - lap * L, t = word(at, turn);
    // 성탄절 트리 같은 것은 철이 어긋나니 14주 뒤의 것으로 바꾼다
    while (SEASON.has(t.id)) t = word(at = (at + 98) % L, turn);
    return t;
  }
  function puzzle(key) {
    const what = key.slice(2), p = { key, type: key[0] };
    let t;
    if (p.type === 's') { const [id, par, kinds] = BT.stages[what - 1].split(' '); t = { id, par: +par, flip: false, kinds }; p.no = +what; }
    else if (p.type === 'd') { t = ofDay(what); p.day = what; }
    else { const N = BT.days.list.length; t = word(N - 1 - what % SPARE, Math.floor(what / SPARE) % 2 === 1); p.no = +what + 1; }
    p.id = t.id; p.par = t.par; p.limit = t.par + 2;
    p.m = R.read(BT.plans[t.id], t.flip); p.name = p.m.name;
    p.kinds = [...t.kinds].map(c => c.charCodeAt(0) - 97);
    return p;
  }
  function good(key) {
    if (typeof key !== 'string') return false;
    const w = key.slice(2);
    return key.startsWith('s:') ? /^\d{1,2}$/.test(w) && w >= 1 && w <= BT.stages.length : key.startsWith('d:') ? S.day.good(w) : /^m:\d{1,5}$/.test(key);
  }
  const place = key => key[0] === 'd' ? '오늘' : key[0] === 's' ? '도면' : '자유';

  /* ---------- 셈 ----------
     runs는 봉투마다 { 종류, 개수 }, bag은 지금 열려 있는 봉투의 종류다 */
  function tally(moves, p) {
    p = p || g.p;
    const runs = [];
    let gone = 0;
    for (const i of moves) {
      const k = p.kinds[i], r = runs[runs.length - 1];
      if (r && r.k === k) r.n++; else runs.push({ k, n: 1 });
      gone |= 1 << i;
    }
    return { gone, runs, bag: runs.length ? runs[runs.length - 1].k : -1, open: R.openAt(p.m, gone), left: p.m.n - moves.length };
  }
  /* 적혀 있던 차례가 규칙에 맞는 데까지만 살린다 */
  function legal(p, moves) {
    const ok = [];
    for (const i of moves) {
      if (!Number.isInteger(i) || i < 0 || i >= p.m.n || !(tally(ok, p).open >> i & 1)) break;
      ok.push(i);
      if (tally(ok, p).runs.length > p.limit) { ok.pop(); break; }
    }
    return ok.length === p.m.n ? [] : ok;
  }
  const kindsOpen = t => { let s = 0; for (let i = 0; i < g.p.m.n; i++) if (t.open >> i & 1) s |= 1 << g.p.kinds[i]; return s; };
  const stuck = t => t.left > 0 && t.runs.length >= g.p.limit && !(kindsOpen(t) >> t.bag & 1);

  /* ---------- 열기 ---------- */
  function open(key, how) {
    how = how || {};
    halt();
    const p = puzzle(key), kept = S.now(place(key)), same = !how.fresh && kept && kept.key === key;
    g = { key, p, moves: same ? legal(p, kept.moves) : [], undo: same ? kept.undo : 0, hint: same ? kept.hint : 0, late: same ? kept.late : !!how.late, backup: null, over: false, demo: false, tip: -1, runsOn: new Set() };
    build();
    if (how.done) { g.over = true; show(1); }
    else { sync(null); greet(); }
    return g;
  }
  function halt() { if (g) { for (const a of g.runsOn) a.stop(); g.runsOn.clear(); } land(); }
  /* 날아가던 볼트를 치운다 */
  function land() { document.querySelectorAll('.fly').forEach(e => e.remove()); }
  /* 다른 판을 열면 함께 멈출 움직임 */
  function keep(a) { g.runsOn.add(a); return a; }

  function build() {
    const p = g.p, cells = [p.type === 'd' ? ['날짜', +p.day.slice(5, 7) + '/' + +p.day.slice(8)] : [p.type === 's' ? '도면' : '자유', p.no], ['볼트', p.m.n], ['판', p.m.plates.length]];
    g.view = D.board($('board'), p.m, p.kinds, { cells });
    g.view.pull = [];
    g.view.at = p.m.plates.map(() => ({ deg: 0, pin: [0, 0], dy: 0, gone: false, run: null }));
    const row = $('slots');
    row.textContent = '';
    row.style.setProperty('--n', p.limit);
    for (let i = 0; i < p.limit; i++) { const li = document.createElement('li'); li.className = 'slot' + (i >= p.par ? ' extra' : ''); row.append(li); }
    const all = $('kinds');
    all.textContent = '';
    [...new Set(p.kinds)].sort().forEach(k => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'kind'; b.dataset.kind = k;
      b.innerHTML = D.icon(k) + '<b></b>';
      all.append(b);
    });
  }

  /* ---------- 그리기 ---------- */
  /* 판 z를 자세 k로 옮긴다. -1이면 떨어진다. */
  function settle(z, k, anim) {
    const plate = g.view.plates[z], at = g.view.at[z], to = k < 0 ? null : g.p.m.plates[z].pose[k];
    if (at.run) { at.run.stop(); g.runsOn.delete(at.run); at.run = null; }
    const set = (deg, dy, fade) => { at.deg = deg; at.dy = dy; D.move(plate, deg, at.pin, 0, dy, fade); };
    const hide = v => { plate.g.style.display = v ? 'none' : ''; plate.line.style.display = at.gone ? 'none' : ''; };
    if (!to) {
      if (at.gone) return;
      at.gone = true;
      if (!anim) { hide(true); return; }
      hide(false);
      const from = at.deg, y = at.dy, spin = (z % 2 ? 1 : -1) * 26;
      at.run = keep(M.run(600, q => { const t = q * .6; set(from + spin * t, y + 1350 * t * t); }, () => hide(true), 110));
      return;
    }
    const back = at.gone, from = back ? to.deg : at.deg;
    at.gone = false;
    hide(false);
    if (to.pin) at.pin = to.pin;
    if (!anim) { set(to.deg, 0); return; }
    if (back) at.run = keep(M.run(200, q => set(to.deg, 0, q >= 1 ? null : q)));
    else if (to.pin) at.run = keep(M.swing(from, to.deg, d => set(d, 0), null, 110));
    else at.run = keep(M.run(240, q => set(from * (1 - M.ease(q)), 0)));
  }

  /* 푼 차례가 바뀐 뒤 화면을 맞춘다. prev는 바뀌기 전의 셈, just는 방금 푼 볼트 */
  function sync(prev, just) {
    const p = g.p, v = g.view, now = tally(g.moves);
    p.m.plates.forEach((q, z) => { const k = R.poseOf(q, now.gone); if (!prev || k !== R.poseOf(q, prev.gone)) settle(z, k, !!prev); });
    p.m.bolts.forEach(({ i, x, y }) => {
      const out = now.gone >> i & 1, el = v.bolts[i];
      if (i === just) unscrew(i, now.runs.length - 1);
      else if (!out) {
        if (v.pull[i]) { v.pull[i].stop(); v.pull[i] = null; }
        el.style.display = el.style.opacity = ''; el.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
      } else if (!v.pull[i]) el.style.display = 'none';
      const seen = now.open >> i & 1;
      v.hid[i].style.display = !out && !seen ? '' : 'none';
      v.rings[i].setAttribute('class', 'ring' + (i === g.tip && !out ? ' tip' : !g.demo && seen && p.kinds[i] === now.bag ? ' on' : ''));
    });
    const full = stuck(now);
    [...$('slots').children].forEach((li, i) => {
      const r = now.runs[i], key = r ? r.k + '/' + r.n : '';
      if (li.dataset.v !== key) { li.dataset.v = key; li.innerHTML = r ? D.icon(r.k) + '<b data-n="' + r.n + '"></b>' : ''; }
      li.classList.toggle('on', !!r && i === now.runs.length - 1);
      li.classList.toggle('shut', i < now.runs.length - 1);
    });
    $('slots').setAttribute('aria-label', '봉투 ' + p.limit + '개 가운데 ' + now.runs.length + '개를 썼어요.' + (now.runs.length ? ' ' + now.runs.map(r => D.KINDS[r.k].name + ' ' + r.n + '개').join(', ') : ''));
    document.querySelectorAll('.kind').forEach(b => {
      const k = +b.dataset.kind, n = p.kinds.filter((x, i) => x === k && !(now.gone >> i & 1)).length;
      b.lastChild.dataset.n = n; b.disabled = !n;
      b.setAttribute('aria-label', D.KINDS[k].name + ' 볼트 ' + n + '개 남음. 누르면 자리를 보여 줘요');
    });
    count(now.left, p.m.plates.filter(q => R.poseOf(q, now.gone) >= 0).length);
    $('undo').disabled = !g.moves.length && !g.backup;
    $('reset').disabled = !g.moves.length;
    $('undo').lastChild.textContent = full ? '마지막 봉투 되돌리기' : !g.moves.length && g.backup ? '다시 이어 하기' : '되돌리기';
    $('work').classList.toggle('stuck', full);
    $('board').setAttribute('aria-label', p.name + ' 도면. 볼트 ' + now.left + '개 남음. 화살표로 고르고 Enter로 풀어요');
    if (g.cursor != null && !(now.open >> g.cursor & 1)) g.cursor = null;
    return now;
  }

  /* 표제란의 볼트와 판 수는 지금 남은 수다 */
  function count(bolts, plates) { g.view.vals['볼트'].textContent = bolts; g.view.vals['판'].textContent = plates; }

  function unscrew(i, slot) {
    const b = g.p.m.bolts[i], v = g.view, el = v.bolts[i];
    let over = false;
    el.style.display = '';
    const a = keep(M.run(210, q => {
      el.setAttribute('transform', 'translate(' + b.x + ' ' + b.y + ') rotate(' + Math.round(-220 * q) + ') scale(' + (1 + .3 * q).toFixed(3) + ')');
      el.style.opacity = q < .5 ? 1 : (2 - 2 * q).toFixed(2);
    }, () => { over = true; v.pull[i] = null; el.style.display = 'none'; }));
    if (!over) v.pull[i] = a; // 다 빠지기 전에 되돌리면 멈출 수 있게 적어 둔다
    if (M.calm || !el.animate) return;
    const r = g.view.svg.getBoundingClientRect(), t = $('slots').children[slot].getBoundingClientRect(), s = r.width / 376;
    const f = document.createElement('i'), x = r.left + (b.x + 8) * s, y = r.top + (b.y + 8) * s;
    f.className = 'fly'; f.innerHTML = D.icon(g.p.kinds[i]);
    f.style.left = x - 14 + 'px'; f.style.top = y - 14 + 'px';
    document.body.append(f);
    const w = f.animate([{ transform: 'none', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .2 }, { transform: 'translate(' + (t.left + t.width / 2 - x) + 'px,' + (t.top + t.height * .45 - y) + 'px) scale(.8)', opacity: 1 }], { duration: 340, delay: 90, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' });
    w.onfinish = w.oncancel = () => f.remove();
  }

  function say(text, loud) { const e = $('say'); e.textContent = text; e.classList.toggle('loud', !!loud); }
  function rest(now) { say((now.runs.length === g.p.limit ? '마지막 봉투예요. ' : '') + '남은 볼트 ' + now.left + '개'); }

  const TELL = ['같은 볼트끼리 한 봉투에 담아요.', '점선 동그라미는 판 뒤에 숨은 볼트예요.', '볼트가 하나 남은 판은 매달려 돌아가요.', '여분 봉투를 안 쓰고 끝내면 명장이에요.'];
  function greet() {
    const now = tally(g.moves), p = g.p;
    if (stuck(now)) return jam(now, true);
    if (g.moves.length) return rest(now);
    if (p.type === 's' && TELL[p.no - 1] && !S.stage(p.no)) {
      say(TELL[p.no - 1]);
      if (p.no === 1) tip(R.solve(p.m, p.kinds, 0, -1).path[0]);
    } else rest(now);
  }
  function tip(i) { g.tip = i; g.p.m.bolts.forEach(b => { const r = g.view.rings[b.i]; if (b.i === i) r.setAttribute('class', 'ring tip'); else if (r.classList.contains('tip')) r.setAttribute('class', 'ring'); }); }

  /* ---------- 누르기 ---------- */
  function near(cx, cy) {
    const r = g.view.svg.getBoundingClientRect(), s = 376 / r.width, x = (cx - r.left) * s - 8, y = (cy - r.top) * s - 8, now = tally(g.moves);
    let up = -1, a = LID, low = -1, b = UNDER;
    for (const q of g.p.m.bolts) {
      if (now.gone >> q.i & 1) continue;
      const d = Math.hypot(q.x - x, q.y - y);
      if (now.open >> q.i & 1) { if (d < a) { a = d; up = q.i; } } else if (d < b) { b = d; low = q.i; }
    }
    return up >= 0 && (low < 0 || a <= b + 4) ? up : low;
  }
  function wobble(z) {
    const at = g.view.at[z], base = at.deg, plate = g.view.plates[z];
    if (at.run) return;
    const c = at.pin[0] || at.pin[1] ? at.pin : g.p.m.plates[z].mass;
    at.run = keep(M.run(300, q => D.move(plate, base + Math.sin(q * Math.PI * 4) * 1.6 * (1 - q), c, 0, 0), () => { at.run = null; D.move(plate, base, at.pin, 0, 0); }));
  }
  function jolt(el) { el.classList.remove('jolt'); void el.offsetWidth; el.classList.add('jolt'); }

  function tap(i) {
    if (!g || g.over || g.demo) return;
    const was = tally(g.moves), k = g.p.kinds[i];
    if (was.gone >> i & 1) return;
    if (!(was.open >> i & 1)) {
      wobble(R.lidOf(g.p.m, was.gone, i));
      BT.sound.play('no'); buzz('no');
      return say('판에 가려진 볼트예요. 앞의 판부터 떼세요.');
    }
    if (stuck(was)) return jam(was);
    if (k !== was.bag && was.runs.length >= g.p.limit) {
      jolt($('slots')); BT.sound.play('no'); buzz('no');
      return say('마지막 봉투라서 ' + D.KINDS[was.bag].name + ' 볼트만 담을 수 있어요.', true);
    }
    g.backup = null; g.tip = -1;
    g.moves.push(i);
    if (k !== was.bag && was.bag >= 0) BT.sound.play('seal');
    const now = act(was, i);
    save();
    if (!now.left) return finish(now);
    if (stuck(now)) return jam(now);
    tale(was, now, k);
  }
  /* 첫 도면 몇 장에서는 봉투가 어떻게 되는지 그때그때 말해 준다 */
  function tale(was, now, k) {
    const no = g.p.type === 's' ? g.p.no : 99, more = g.p.kinds.some((x, i) => x === k && !(now.gone >> i & 1));
    if (now.runs.length === g.p.limit) rest(now);
    else if (no < 4 && was.bag >= 0 && k !== was.bag) say('앞 봉투를 봉하고 새 봉투를 열었어요.');
    else if (no === 1) say(more ? '열린 봉투에 같은 볼트를 마저 담아요.' : '다른 볼트를 풀면 이 봉투는 봉해져요.');
    else rest(now);
  }
  /* 볼트 하나를 푼 모습과 소리 */
  function act(was, i) {
    const now = sync(was, i), falls = [];
    let sway = false;
    g.p.m.plates.forEach(q => { const a = R.poseOf(q, was.gone), b = R.poseOf(q, now.gone); if (a === b) return; if (b < 0) falls.push(q.stuff === 's'); else if (q.pose[b].deg) sway = true; });
    BT.sound.play('turn', now.runs[now.runs.length - 1].n);
    if (sway) BT.sound.play('sway');
    falls.slice(0, 2).forEach(s => BT.sound.play('fall', s));
    buzz(falls.length ? 'drop' : 'tick');
    return now;
  }
  function buzz(kind) { if (S.set().buzz) BT.host.haptic(kind); }
  function save() { S.putNow(place(g.key), g.moves.length || g.undo || g.hint ? { key: g.key, moves: g.moves, undo: g.undo, hint: g.hint, late: g.late } : null); }

  function jam(now, quiet) {
    say('봉투를 다 썼어요. 봉한 봉투에는 더 못 담아요.', true);
    if (!quiet) { BT.sound.play('stuck'); jolt($('slots')); }
  }

  function undo() {
    if (!g || g.over || g.demo) return;
    const was = tally(g.moves);
    if (!g.moves.length) {
      if (!g.backup) return;
      g.moves = g.backup; g.backup = null;
    } else {
      g.moves = g.moves.slice(0, stuck(was) ? -was.runs[was.runs.length - 1].n : -1);
      g.undo++;
    }
    g.tip = -1; land();
    BT.sound.play('back');
    const now = sync(was);
    save();
    if (stuck(now)) jam(now, true); else rest(now);
  }
  function reset() {
    if (!g || g.over || g.demo || !g.moves.length) return;
    const was = tally(g.moves);
    g.backup = g.moves; g.moves = []; g.undo++; g.tip = -1; land();
    BT.sound.play('back');
    sync(was); save();
    say('처음으로 돌아왔어요.');
  }
  function hint() {
    if (!g || g.over || g.demo) return;
    const now = tally(g.moves), sol = R.solve(g.p.m, g.p.kinds, now.gone, now.bag);
    g.hint++;
    save();
    if (now.runs.length + sol.runs > g.p.limit) { jolt($('undo')); return say('이대로는 봉투가 모자라요. 되돌려서 다른 볼트부터 풀어 보세요.', true); }
    const i = sol.path[0], k = g.p.kinds[i];
    tip(i);
    say(k === now.bag ? D.KINDS[k].name + ' 볼트를 마저 담아요.' : '이제 ' + D.KINDS[k].name + ' 볼트를 풀 차례예요.');
  }
  /* 한 종류의 볼트가 어디 있는지 잠깐 보여 준다 */
  function find(k) {
    if (!g || g.over || g.demo) return;
    g.p.m.bolts.forEach(b => { if (g.p.kinds[b.i] === k) { const r = g.view.rings[b.i]; r.classList.remove('look'); if (!(tally(g.moves).gone >> b.i & 1)) { r.getBoundingClientRect(); r.classList.add('look'); } } });
  }

  /* ---------- 끝냄 ---------- */
  function finish(now) {
    g.over = true;
    const p = g.p, r = { runs: now.runs.length, par: p.par, undo: g.undo, hint: g.hint, late: g.late, order: now.runs.map(q => D.KINDS[q.k].sign.repeat(q.n)).join('') };
    const out = { r, p };
    if (p.type === 's') { out.old = S.putStage(p.no, r, p.name); }
    else if (p.type === 'd') { out.first = S.putDay(p.day, r, p.name); if (!out.first) out.kept = S.days()[p.day]; }
    else S.putMore(Math.max(S.more(), p.no));
    S.putNow(place(g.key), null);
    buzz('done');
    BT.play.onfinish(out);
    keep(M.later(760, () => { BT.sound.play('done', S.grade(r)); reveal(); BT.play.onshow(out); }));
  }
  /* 떨어진 판을 모두 불러와 분해도로 벌린다 */
  function reveal() {
    show(0);
    const all = g.view.parts;
    keep(M.run(180, q => { all.style.opacity = q >= 1 ? '' : q; }));
    keep(M.run(950, q => D.explode(g.view, g.p.m, M.glide(q)), null, 220));
  }
  function show(t) {
    halt();
    g.view.ghosts.style.display = g.view.marks.style.display = 'none';
    g.view.plates.forEach(q => { q.g.style.display = ''; });
    D.explode(g.view, g.p.m, t);
    count(g.p.m.n, g.p.m.plates.length);
    $('board').setAttribute('aria-label', g.p.name + ' 분해도');
  }

  /* 가장 적은 풀이를 처음부터 보여 준다 */
  function demo(end) {
    const p = g.p, path = R.solve(p.m, p.kinds, 0, -1).path, kept = g;
    halt();
    g = { ...kept, moves: [], over: true, demo: true, tip: -1, backup: null, runsOn: new Set() };
    build();
    sync(null);
    say('봉투 ' + p.par + '개로 끝내는 풀이예요.');
    const next = () => {
      if (!g.demo) return;
      if (g.moves.length === p.m.n) { keep(M.later(700, () => { stop(); end(); })); return; }
      const was = tally(g.moves), i = path[g.moves.length];
      g.moves.push(i);
      const now = act(was, i), more = now.left && p.kinds[path[g.moves.length]] !== now.bag;
      keep(timer(more ? 860 : 520, next));
    };
    keep(timer(700, next));
  }
  function timer(ms, f) { const id = setTimeout(f, ms); return { stop() { clearTimeout(id); } }; }
  function stop() { if (g && g.demo) { g.demo = false; show(1); } }

  /* ---------- 자판 ---------- */
  function key(e) {
    if (!g || g.over || g.demo || e.altKey || e.ctrlKey || e.metaKey) return;
    const now = tally(g.moves), dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], bolts = g.p.m.bolts;
    if (dir) {
      e.preventDefault();
      const from = g.cursor != null ? bolts[g.cursor] : { x: 180 - dir[0] * 200, y: 180 - dir[1] * 220, i: -1 };
      let best = -1, v = 1e9;
      for (const b of bolts) {
        if (!(now.open >> b.i & 1) || b.i === from.i) continue;
        const dx = b.x - from.x, dy = b.y - from.y, on = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        if (on > 4 && on + off * 2 < v) { v = on + off * 2; best = b.i; }
      }
      if (best >= 0) { g.cursor = best; tip(best); say(D.KINDS[g.p.kinds[best]].name + ' 볼트'); }
    } else if ((e.key === 'Enter' || e.key === ' ') && g.cursor != null) { e.preventDefault(); tap(g.cursor); }
    else if (e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); undo(); }
  }

  function start() {
    const b = $('board');
    b.addEventListener('click', e => {
      if (!g || g.over || g.demo) return;
      const el = e.target.closest && e.target.closest('[data-bolt]'), i = el && !e.clientX && !e.clientY ? +el.getAttribute('data-bolt') : near(e.clientX, e.clientY);
      if (i >= 0) tap(i);
    });
    b.addEventListener('keydown', key);
    $('undo').addEventListener('click', undo);
    $('reset').addEventListener('click', reset);
    $('hint').addEventListener('click', hint);
    $('kinds').addEventListener('click', e => { const k = e.target.closest('.kind'); if (k) find(+k.dataset.kind); });
  }

  BT.play = { SPARE, puzzle, good, tally, open, demo, stop, start, halt, say, tap, place, onfinish() {}, onshow() {}, get now() { return g; } };
})(window);
