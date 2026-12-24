'use strict';
// 열딱지 (6/7) 한 판의 흐름. 준비(ready) → 하는 중(play) ↔ 멈춤(pause) → 끝(over)
TP.game = (() => {
  const { W, H, N } = TP, LIMIT = 60, COMBO = 1.2;
  const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const board = $('board'), sel = $('sel'), badge = $('sum'), guide = $('guide'), cover = $('cover'), combo = $('combo'), ending = $('ending');
  const holes = [], tiles = [];
  let run = null, drag = null, cursor = null, cell = 38, ticking = false, last = 0, shown = {}, lit = [], later = 0;

  for (let i = 0; i < N; i++) {
    const hole = document.createElement('div'), tile = document.createElement('i');
    hole.className = 'hole'; tile.className = 'tile';
    hole.appendChild(tile); $('cells').appendChild(hole); holes.push(hole); tiles.push(tile);
  }

  // 화면에 맞는 칸 크기. 좌우 여백은 16px 이상, 아래는 피클의 탭 자리만큼 비운다.
  const fit = () => {
    if ($('play').hidden) return;
    const page = document.documentElement, width = page.clientWidth, top = board.getBoundingClientRect().top + window.scrollY;
    const across = Math.floor((width - (width < 350 ? 32 : 36)) / W), down = Math.floor((window.innerHeight - top - (width < 900 ? 84 : 36)) / H);
    cell = clamp(Math.min(across, down), Math.min(30, across), 56);
    page.style.setProperty('--cell', cell + 'px');
    TP.fx.fit(cell, (width - cell * W) / 2);
    if (!guide.hidden) place(guide, run.hint);
  };
  const place = (el, [l, t, r, b]) => {
    el.style.transform = `translate(${l * cell}px,${t * cell}px)`;
    el.style.width = (r - l + 1) * cell + 'px'; el.style.height = (b - t + 1) * cell + 'px';
  };

  // 새 판을 펼친다. 시간은 숫자판에 손이 닿을 때부터 흐른다.
  const start = (mode, seed, date) => {
    clearTimeout(later); drop();
    const day = date || TP.today(), made = TP.make(mode === 'day' ? TP.daySeed(day) : seed === undefined ? Math.floor(Math.random() * 4294967296) : seed);
    run = {
      mode, date: day, seed: made.seed, cells: made.cells.slice(), art: TP.artOf(mode, day, made.seed), hint: null,
      left: LIMIT, score: 0, gone: 0, combo: 0, bestCombo: 0, hitAt: -9, steps: [], state: 'ready', why: '',
    };
    const on = TP.artCells(run.art);
    tiles.forEach((tile, i) => {
      if (tile.getAnimations) tile.getAnimations().forEach(a => a.cancel());
      tile.hidden = false; tile.dataset.n = run.cells[i]; tile.dataset.tint = TP.tint(run.cells[i]);
      holes[i].className = 'hole' + (on[i] ? ' on' : '');
    });
    board.className = ''; cover.hidden = ending.hidden = true; shown = {};
    guide.hidden = !!TP.read('guide');
    if (!guide.hidden) run.hint = TP.guide(made);
    keep(); TP.ui.playing(run); fit(); hud();
  };

  const hud = () => {
    const put = (id, value) => { if (shown[id] !== value) { shown[id] = value; $(id).textContent = value; } };
    put('clock', Math.ceil(run.left)); put('score', TP.won(run.score)); put('gone', run.gone);
    $('timebar').style.transform = `scaleX(${run.left / LIMIT})`;
    document.body.classList.toggle('hurry', run.state !== 'over' && run.left <= 10);
    const spare = run.state === 'play' && run.combo > 1 ? 1 - (LIMIT - run.left - run.hitAt) / COMBO : 0;
    combo.hidden = spare <= 0;
    if (spare > 0) { put('combo-text', 'COMBO ×' + run.combo); $('combo-bar').style.transform = `scaleX(${spare})`; }
  };

  // 화면을 그릴 때마다 한 번. 다른 앱에 다녀와도 한 번에 0.1초까지만 흐른다.
  const loop = now => {
    const dt = clamp((now - last) / 1000, 0, 0.1); last = now;
    if (run.state === 'play') {
      const before = Math.ceil(run.left);
      run.left = Math.max(0, run.left - dt);
      if (Math.ceil(run.left) < before && run.left <= 5 && run.left > 0) TP.sound.tick();
      if (drag && drag.ten && Math.random() < 0.5) TP.fx.spark(boxOf(drag));
      if (!run.left) {
        // 마지막 순간에 10을 만들어 쥐고 있었다면 쳐 준다
        if (drag && drag.ten) { const box = boxOf(drag); drop(); hit(box); }
        if (run.state === 'play') finish('time');
      }
      hud();
    }
    const busy = TP.fx.step(dt);
    if (run.state === 'play' || busy) requestAnimationFrame(loop); else ticking = false;
  };
  const wake = () => { if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(loop); } };

  // ── 끌어서 고르기 ──
  const boxOf = d => [Math.min(d.a[0], d.b[0]), Math.min(d.a[1], d.b[1]), Math.max(d.a[0], d.b[0]), Math.max(d.a[1], d.b[1])];
  const light = list => { lit.forEach(c => tiles[c].classList.remove('in')); lit = list; lit.forEach(c => tiles[c].classList.add('in')); };
  const drop = () => { drag = null; sel.hidden = badge.hidden = true; light([]); board.classList.remove('ten'); };

  const show = () => {
    const box = boxOf(drag), [l, t, r] = box, list = TP.inside(run.cells, box), total = list.reduce((s, c) => s + run.cells[c], 0);
    const kind = total === 10 ? 'ten' : total > 10 ? 'over' : 'under', top = board.getBoundingClientRect().top;
    if (kind === 'ten' && !drag.ten) TP.sound.ready();
    drag.ten = kind === 'ten';
    sel.hidden = badge.hidden = false; sel.dataset.kind = badge.dataset.kind = kind;
    badge.textContent = total; place(sel, box); light(list); board.classList.toggle('ten', drag.ten);
    // 합 표시는 고른 네모보다 34px 위에 띄워 손가락에 가리지 않게 한다. 화면 위로는 나가지 않는다.
    const x = clamp((l + r + 1) / 2 * cell, 22, W * cell - 22), y = Math.max(t * cell - 34 - 48, 4 - top);
    badge.style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
  };
  const begin = (id, spot) => {
    if (run.mode === 'day' && run.state === 'ready' && run.date !== TP.today()) { start('day'); return false; }
    if (run.state === 'ready') { run.state = 'play'; TP.ui.playing(run); }
    if (run.state !== 'play') return false;
    drag = { id, a: spot, b: spot, ten: false };
    TP.sound.wake(); show(); wake();
    return true;
  };
  const release = () => {
    const box = boxOf(drag), ten = drag.ten, many = box[0] !== box[2] || box[1] !== box[3];
    drop();
    if (ten) hit(box); else if (many) { TP.sound.miss(); miss(box); }
  };
  const miss = box => {
    if (!sel.animate) return;
    sel.hidden = false; sel.dataset.kind = 'miss'; place(sel, box);
    sel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).onfinish = () => { if (!drag && !cursor) sel.hidden = true; };
  };

  // 합이 10인 네모를 지운다. 한 칸 10점, 1.2초 안에 이어지면 콤보 점수가 붙는다.
  const hit = box => {
    const list = TP.inside(run.cells, box), at = LIMIT - run.left, colors = list.map(c => TP.COLORS[TP.tint(run.cells[c])]);
    run.combo = at - run.hitAt <= COMBO ? run.combo + 1 : 1; run.hitAt = at;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    const gain = list.length * 10 + Math.min(run.combo - 1, 9) * 5;
    run.score += gain; run.gone += list.length; run.steps.push(box);
    list.forEach((c, i) => { run.cells[c] = 0; holes[c].classList.add('open'); TP.fx.peel(tiles[c], i); });
    if (!guide.hidden) { guide.hidden = true; TP.write('guide', '끝'); }
    const [l, t, r, b] = box, x = clamp((l + r + 1) / 2, 1, W - 1) * cell, y = (t + b + 1) / 2 * cell;
    TP.fx.word('+' + gain, x, y, run.combo > 1 ? 'hot' : ''); TP.fx.burst(list, colors); TP.fx.shake(run.combo); TP.sound.pop(run.combo);
    if (run.gone === N) { run.score += 500 + Math.ceil(run.left) * 20; finish('clear'); }
    else if (run.left > 0 && !TP.moves(run.cells).length) finish('stuck');
    hud(); wake();
  };

  // 끝. 기록부터 저장하고 그다음에 보여 준다.
  const finish = why => {
    drop(); run.state = 'over'; run.why = why;
    const result = TP.record(run); keep();
    ending.textContent = why === 'clear' ? '올클리어!' : why === 'stuck' ? '더 지울 묶음이 없어요' : '끝!';
    ending.hidden = false; board.classList.add(why === 'clear' ? 'clear' : 'done');
    if (why === 'clear') { TP.sound.clear(); TP.fx.party(); } else if (result.badge) TP.sound.best(); else TP.sound.end();
    later = setTimeout(() => TP.ui.over(run, result), why === 'clear' ? 1900 : why === 'stuck' ? 1300 : 900);
  };

  // ── 멈춤과 이어 하기 ──
  const pause = () => { if (run.state !== 'play') return; drop(); run.state = 'pause'; cover.hidden = false; hud(); keep(); };
  const resume = () => { if (run.state !== 'pause') return; run.state = 'play'; cover.hidden = true; TP.sound.wake(); wake(); if (cursor) board.focus({ preventScroll: true }); };

  // 하던 판을 이 탭에만 잠깐 적어 둔다. 다른 앱에 다녀온 사이 화면이 새로 열려도 이어서 한다.
  const keep = () => {
    try {
      if (run.state === 'pause' && run.steps.length) sessionStorage.setItem('tp:run', JSON.stringify({ mode: run.mode, date: run.date, seed: run.seed, left: Math.round(run.left * 100) / 100, score: run.score, bestCombo: run.bestCombo, steps: run.steps }));
      else sessionStorage.removeItem('tp:run');
    } catch (e) { /* 못 적으면 새 판으로 시작한다 */ }
  };
  const restore = () => {
    try {
      const was = JSON.parse(sessionStorage.getItem('tp:run'));
      if (!was || !was.steps.length || !Number.isFinite(was.score) || !Number.isFinite(was.bestCombo)) return false;
      start(was.mode === 'day' ? 'day' : 'free', was.seed, was.date);
      for (const box of was.steps) {
        const list = TP.inside(run.cells, box);
        if (TP.sum(run.cells, box) !== 10) return false;
        list.forEach(c => { run.cells[c] = 0; tiles[c].hidden = true; holes[c].classList.add('open'); });
        run.gone += list.length; run.steps.push(box);
      }
      run.left = clamp(Number(was.left) || 0, 1, LIMIT); run.score = was.score; run.bestCombo = was.bestCombo; guide.hidden = true;
      run.state = 'play'; pause(); TP.ui.playing(run);
      return true;
    } catch (e) { return false; } // 맞지 않는 값이면 버리고 새 판을 편다
  };

  // ── 손가락, 마우스, 키보드 ──
  const at = e => {
    const box = board.getBoundingClientRect();
    return [clamp(Math.floor((e.clientX - box.left) / cell), 0, W - 1), clamp(Math.floor((e.clientY - box.top) / cell), 0, H - 1)];
  };
  board.addEventListener('pointerdown', e => {
    if (cover.contains(e.target)) return;
    e.preventDefault();
    // 첫 손가락 하나만 따라간다. 새로 온 것이 '첫 손가락'이면 앞의 것은 신호 없이 사라진 것이니 버린다.
    if (e.button || drag && drag.id !== 'key' && !e.isPrimary) return;
    drop(); cursor = null;
    if (begin(e.pointerId, at(e))) try { board.setPointerCapture(e.pointerId); } catch (err) { /* 이미 뗀 손가락 */ }
  });
  board.addEventListener('pointermove', e => {
    if (!cover.contains(e.target)) e.preventDefault();
    if (!drag || drag.id !== e.pointerId) return;
    const spot = at(e);
    if (spot[0] !== drag.b[0] || spot[1] !== drag.b[1]) { drag.b = spot; show(); }
  });
  board.addEventListener('pointerup', e => {
    if (!cover.contains(e.target)) e.preventDefault();
    if (!drag || drag.id !== e.pointerId) return;
    drag.b = at(e); TP.sound.wake(); show(); release();
  });
  board.addEventListener('touchend', TP.sound.wake);
  board.addEventListener('pointercancel', e => { e.preventDefault(); if (drag && drag.id === e.pointerId) drop(); });
  for (const name of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) board.addEventListener(name, e => { if (!cover.contains(e.target)) e.preventDefault(); }, { passive: false });

  const aim = () => { sel.hidden = false; sel.dataset.kind = 'cursor'; place(sel, [...cursor, ...cursor]); };
  board.addEventListener('keydown', e => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.target !== board || drag && drag.id !== 'key' || run.state !== 'ready' && run.state !== 'play') return;
    if (move) {
      e.preventDefault();
      cursor = cursor ? [clamp(cursor[0] + move[0], 0, W - 1), clamp(cursor[1] + move[1], 0, H - 1)] : [4, 5];
      if (drag) { drag.b = cursor; show(); } else aim();
    } else if ((e.key === ' ' || e.key === 'Enter') && cursor) {
      e.preventDefault(); if (!drag) begin('key', cursor); else { release(); if (run.state === 'play') aim(); }
    } else if (e.key === 'Escape' && drag) { e.preventDefault(); drop(); aim(); }
  });

  cover.addEventListener('click', resume);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (run.state === 'ready' && run.mode === 'day' && run.date !== TP.today()) start('day');
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('resize', fit);

  return { start, pause, resume, restore, fit, now: () => run, byKey: () => !!cursor, busy: () => run.state === 'play' || run.state === 'pause' };
})();
