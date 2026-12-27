/* 진열대: 날마다 다섯 판, 그리고 틀릴 때까지 이어지는 끝없는 진열대 */
const Game = (() => {
  const esc = Weigh.esc, box = () => document.getElementById('shelf');
  let day = '', pend = '', mode = '', q = null, qs = [], n = 0, picked = -1, phase = 'idle';
  let x = [], spent = 0, since = 0, tick = 0, limit = 0;
  let rand = null, saved = 0, helped = false, was = 0, opened = 0;

  const best = () => { const b = Store.get('best') || {}; return { n: Math.min(9999, Math.max(0, Math.floor(Number(b.n) || 0))) }; };
  const loud = () => (Store.get('set') || {}).s !== 0;

  /* 소리. 첫 탭 뒤에만 만들고, 없는 기기에서는 그냥 넘어간다 */
  let audio = null;
  function beep(ok) {
    if (!loud()) return;
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      audio = audio || new A(); if (audio.state === 'suspended') audio.resume();
      (ok ? [[1568, 0, .09]] : [[196, 0, .13], [165, .15, .2]]).forEach(([hz, at, len]) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
        o.type = 'square'; o.frequency.value = hz; g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(0, t + len);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .02);
      });
    } catch (e) { /* 소리 없이 이어 간다 */ }
  }

  const clock = s => s >= 60 ? `${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초` : `${s.toFixed(1)}초`;
  const passed = () => spent + (since ? (performance.now() - since) / 1000 : 0);
  function run() { if (phase === 'play' && !since && !document.hidden && !box().hidden) { since = performance.now(); clearInterval(tick); tick = setInterval(beat, 80); beat(); } }
  function rest() { if (since) { spent = passed(); since = 0; } clearInterval(tick); }
  function beat() {
    const el = document.getElementById('clock'), f = document.getElementById('fuse');
    if (el) el.textContent = clock(passed());
    if (f) {
      const left = 1 - passed() / limit;
      f.style.transform = `scaleX(${Math.max(0, left).toFixed(3)})`;
      if (left <= 0) choose(-1);
    }
  }

  const wasteOf = (list, x) => list.reduce((sum, q, i) => sum + (x[i] === undefined ? 0 : Shelf.waste(q, x[i])), 0);
  const marks = (list, x) => list.map((q, i) => x[i] === undefined ? '' : x[i] === q.win ? 'ok' : 'no');

  /* 첫 화면 */
  function home(stay) {
    rest(); phase = 'idle'; mode = '';
    if (pend && !stay) { day = pend; pend = ''; qs = Shelf.daily(day); }
    const all = Store.days(), rec = all[day], done = rec && rec.x.length === 5, st = Store.streak(day, all);
    if (done) return result(rec, all);
    const go = rec && rec.x.length ? '이어서 고르기' : '시작';
    box().innerHTML = `<div class="pane"><p class="date">${Store.month(day)} ${Store.week(day)}요일</p>
      <h2 class="big1" tabindex="-1">오늘의 진열대</h2><p class="sub1">눈대중으로 제일 싼 걸 고르세요. 다섯 판이에요.</p>
      ${five(rec ? marks(qs, rec.x) : [])}
      <button type="button" class="btn main" data-do="day">${go}</button>
      ${week(all)}<p class="fine">${st ? `${st}일째 이어 가는 중이에요. ` : ''}상품과 가격은 지어낸 거예요.</p></div>${more()}`;
  }
  const MARK = { ok: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4.2 4.2L16 5.8"/></svg>', no: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>' };
  const five = (m, now = -1, slim = '') => `<div class="five ${slim}" role="img" aria-label="다섯 판 가운데 ${m.filter(v => v === 'ok').length}판 맞음">${[0, 1, 2, 3, 4].map(i => `<i class="${m[i] || (i === now ? 'now' : '')}">${MARK[m[i]] || i + 1}</i>`).join('')}</div>`;
  function week(all) {
    return `<div class="week" role="img" aria-label="최근 일주일에 맞힌 판">${[6, 5, 4, 3, 2, 1, 0].map(b => {
      const k = Store.move(day, -b), r = all[k], ok = r && r.x.length === 5;
      const hit = ok ? marks(Shelf.daily(k), r.x).filter(v => v === 'ok').length : '·';
      return `<div class="${b ? '' : 'today'}">${b ? Store.week(k) : '오늘'}<b>${hit}</b></div>`;
    }).join('')}</div>`;
  }
  function more() {
    const b = best().n;
    return `<div class="list"><h2>끝없는 진열대</h2><button type="button" class="rowb more" data-do="more"><span>틀릴 때까지 고르기</span></button>${b ? `<div class="rowb"><span>내 최고 기록</span><span>${b}판</span></div>` : ''}</div>`;
  }

  /* 고르는 화면 */
  function good(it, i, show) {
    const r = show && show.rows[i], win = show && i === q.win;
    const badge = it.d === 'half' ? '2개째 반값' : it.d === 'off' ? `${it.r}% 할인` : it.d;
    const amt = Weigh.amount({ ...it, c: 1 }) + (it.c > 1 ? ` × ${it.c}${q.good.k}` : '');
    // 답이 나온 뒤에는 가격표를 한 번 더 눌러도 다음 판으로 넘어간다
    const tag = show ? 'div' : 'button';
    return `<${tag} class="good${win ? ' win' : ''}${show && i === picked ? ' mine' : ''}${show && (win || i === picked) ? ' ink' : ''}" ${show ? (show.go ? 'data-do="next"' : '') : `type="button" data-pick="${i}"`}>
      <span class="band"><span class="nm">${show ? (win ? '진짜 싸요' : i === picked ? '내가 고른 것' : esc(it.n)) : esc(it.n)}</span><span class="dl">${badge}</span></span>
      <span class="big">${Digit.svg(Units.num(it.p), widest, 38)}</span><span class="line">${esc(amt)}</span>
      <span class="per">${perText()}당 ${r ? show.fmt(r) + '원' : '?'}</span></${tag}>`;
  }
  let widest = 0;
  const perText = () => Units.BASE[Units.UNIT[q.good.u][0]][0][1].replace('개', q.good.u === '장' ? '장' : '개');
  function ask() {
    phase = 'play'; picked = -1; opened = performance.now();
    const items = q.items; widest = Math.max(...items.map(it => Digit.width(Units.num(it.p))));
    const top = mode === 'day' ? `${five(marks(qs, x), n, 'slim')}<span class="clock" id="clock"></span>` : `<b>${n + 1}판째</b><span class="clock">${saved ? `지킨 돈 ${Units.won(saved)}` : ''}</span>`;
    box().innerHTML = `<div class="pane"><div class="bar2">${top}</div>${mode === 'more' ? '<div class="fuse"><i id="fuse"></i></div>' : ''}
      <h2 class="ask1" tabindex="-1">${esc(Units.josa(q.good.n, '은', '는'))} 뭐가 제일 쌀까요?</h2></div>
      <div class="goods ${['', '', '', 'three', 'four'][items.length]}">${items.map((it, i) => good(it, i)).join('')}</div><div class="pane"><div class="call" id="call"></div></div>`;
    big(); title(); run();
  }
  // 화면 낭독기와 키보드가 새 화면의 제목부터 읽게 한다
  const title = () => { const h = box().querySelector('h2'); if (h && !box().hidden) h.focus({ preventScroll: true }); };
  // 새 판은 맨 위부터 보인다
  function big() { if (window.scrollY > 0 && !box().hidden) window.scrollTo(0, 0); }

  function choose(i) {
    if (phase !== 'play' || (i >= 0 && performance.now() - opened < 250)) return;
    rest(); phase = 'shown'; picked = i;
    const j = Price.judge(q.items), hit = i === q.win, dim = j.dim, mul = Units.BASE[dim][0][0];
    const d = Units.places(j.rows.map(r => r.unit * mul));
    const show = { rows: j.rows, fmt: r => Units.num(r.unit * mul, d) };
    const over = i >= 0 ? Shelf.waste(q, i) : 0;
    beep(hit); Plat.haptic(hit ? 'success' : 'error');
    let end = false, words;
    if (mode === 'day') {
      x.push(i); Store.keepDay(day, { x, t: Math.round(spent * 10) / 10 }) || App.full();
      words = hit ? '맞았어요' : `${Units.won(over)} 더 냈어요`;
    } else if (hit) { saved += Math.round((j.second.unit - j.best) * j.rows[i].qty / 10) * 10; words = '맞았어요'; }
    else { end = true; words = i < 0 ? '시간이 다 됐어요' : `${Units.won(over)} 더 냈어요`; }
    show.go = !end;
    const why = Price.twist(q.items, j) || (j.second.gap < 0.12 ? '아슬아슬했어요' : '');
    box().querySelector('.goods').innerHTML = q.items.map((it, k) => good(it, k, show)).join('');
    if (mode === 'day') box().querySelector('.bar2 .five').outerHTML = five(marks(qs, x), -1, 'slim');
    const last = mode === 'day' && n === 4, spare = end && !helped, ad = spare && Plat.reward.ready();
    const btn = end ? `${spare ? `<button type="button" class="btn main" data-do="spare"${ad ? ' data-ad="1"' : ''}>${ad ? '광고 보고 한 번 봐주기' : '한 번 봐주기'}</button>` : ''}<button type="button" class="btn${spare ? '' : ' main'}" data-do="over">결과 보기</button>` : `<button type="button" class="btn main" data-do="next">${last ? '결과 보기' : '다음 판'}</button>`;
    const call = document.getElementById('call');
    call.innerHTML = `<b class="${hit ? 'hit' : ''}" role="status">${words}</b><span>${hit || i < 0 ? why : why || `${perText()}에 ${Units.num((j.rows[i].unit - j.best) * mul, d)}원 차이예요`}</span><div class="btns" style="margin-top:12px">${btn}</div>`;
    opened = performance.now();
    if (end) Plat.reward.load();
    // 단추가 아래 탭에 가리면 거기까지 올린다
    const b = call.querySelector('.btns').getBoundingClientRect(), over2 = b.bottom + 12 + Plat.tab() - window.innerHeight;
    if (over2 > 0) window.scrollBy({ top: over2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* 결과 */
  function share() {
    const all = Store.days(), rec = all[day], m = marks(qs, rec.x), st = Store.streak(day, all);
    return { m, w: wasteOf(qs, rec.x), t: rec.t, st, day, hit: m.filter(v => v === 'ok').length, over: qs.map((q, i) => Shelf.waste(q, rec.x[i])), names: qs.map(q => q.good.n) };
  }
  function result(rec, all) {
    phase = 'done';
    const s = share(), log = qs.map((q, i) => {
      const w = q.items[q.win], hit = rec.x[i] === q.win;
      return `<li><b class="mk ${hit ? 'ok' : ''}">${MARK[hit ? 'ok' : 'no']}</b><span>${esc(q.good.n)}<small>${Units.won(w.p)} · ${esc(Weigh.amount({ ...w, c: 1 }) + (w.c > 1 ? ` × ${w.c}${q.good.k}` : ''))}${w.d ? ' · ' + (w.d === 'off' ? w.r + '% ' : '') + Price.DEAL[w.d] : ''}</small></span><b>${s.over[i] ? '+' + Units.won(s.over[i]) : '0원'}</b></li>`;
    }).join('');
    box().innerHTML = `<div class="pane"><p class="date">${Store.month(day)} ${Store.week(day)}요일 진열대</p><h2 class="big1" tabindex="-1">${s.w ? '오늘 더 낸 헛돈' : '헛돈을 한 푼도 안 썼어요'}</h2>
      <div class="score">${Digit.svg(Units.num(s.w))}<em>원</em></div>${five(s.m)}
      <div class="kv"><div>맞힌 판<b>${s.hit} / 5</b></div><div>걸린 시간<b>${clock(s.t)}</b></div><div>이어 온 날<b>${s.st}일</b></div></div>
      <button type="button" class="btn main" data-do="card">그림으로 자랑하기</button>${week(all)}
      ${pend ? `<button type="button" class="btn" style="margin-top:8px" data-do="home">${Store.month(pend)} 진열대 보기</button>` : '<p class="fine">내일은 다른 다섯 판이 나와요.</p>'}</div>${more()}
      <div class="list log"><h2>오늘의 정답</h2><ul>${log}</ul><p class="fine">상품과 가격은 지어낸 거예요.</p></div>`;
  }
  function over() {
    phase = 'done';
    const old = was, fresh = n > old;
    if (fresh) { Store.set('best', { n }) || App.full(); was = n; }
    const ad = Plat.played();
    box().innerHTML = `<div class="pane"><p class="date">끝없는 진열대</p><h2 class="big1" tabindex="-1">${fresh && old ? '최고 기록이에요' : n ? `${n}판을 맞혔어요` : '첫 판에서 끝났어요'}</h2>
      <div class="score">${Digit.svg(String(n))}<em>판</em></div>
      <div class="kv"><div>지킨 돈<b>${Units.won(saved)}</b></div><div>최고 기록<b>${Math.max(old, n)}판</b></div></div>
      <button type="button" class="btn main" data-do="more">한 판 더</button><button type="button" class="btn" style="margin-top:8px" data-do="home"${ad ? ' data-ad="1"' : ''}>${ad ? '광고 보고 진열대로' : '오늘의 진열대로'}</button></div>`;
    if (fresh && old) Plat.review();
    big(); title();
  }

  function begin(m) {
    mode = m; spent = 0; since = 0; helped = false; saved = 0;
    if (m === 'day') {
      const rec = Store.days()[day]; x = rec ? rec.x.slice() : []; spent = rec ? rec.t : 0; n = x.length;
      if (n >= 5) return home();
      q = qs[n];
    } else { rand = Shelf.rng(Math.floor(Math.random() * 4294967296)); n = 0; was = best().n; limit = Shelf.seconds(0); q = Shelf.endless(rand, 0); }
    ask();
  }
  function next() {
    n++;
    if (mode === 'day') {
      if (n >= 5) { const s = share(); Plat.played(); home(true); big(); title(); if (!s.w) Plat.review(); return; }
      q = qs[n];
    } else { spent = 0; limit = Shelf.seconds(n); q = Shelf.endless(rand, n); }
    ask();
  }
  // 한 번 봐주기: 같은 판수에서 새 문제를 받는다. 광고를 보다가 닫았을 때만 봐주지 않는다
  function spare(how) { if (how === 'closed') return over(); helped = true; spent = 0; q = Shelf.endless(rand, n); ask(); }

  // 광고를 보여 준다. 소식이 없으면 단추를 광고 없는 것으로 바꿔 두고, 한 번 더 누르면 그냥 넘어간다.
  // 그 사이 다른 판으로 넘어갔으면 뒤늦게 온 소식은 버린다
  function ad(slot, b, text, done) { slot.show(how => { if (b.isConnected) done(how); }, skip => { b.textContent = text; b.skip = skip; }); }

  function act(e) {
    const p = e.target.closest('[data-pick]'); if (p) return choose(Number(p.dataset.pick));
    const b = e.target.closest('[data-do]'); if (!b) return;
    // 고르자마자 같은 자리에 나타난 단추가 함께 눌리지 않게 한다
    if (phase === 'shown' && performance.now() - opened < 350) return;
    if (b.skip) return b.skip();
    const d = b.dataset.do;
    if (d === 'day' || d === 'more') begin(d);
    else if (d === 'next') next();
    else if (d === 'spare') b.dataset.ad ? ad(Plat.reward, b, '한 번 봐주기', spare) : spare('none');
    else if (d === 'over') over();
    else if (d === 'home') { const go = () => { home(); big(); }; b.dataset.ad ? ad(Plat.full, b, '오늘의 진열대로', go) : go(); }
    else if (d === 'card') { const s = share(); App.cardSheet(() => Card.shelf(s), Card.shelfText(s), `jinssa_${day}_shelf.png`); }
  }

  // 날짜가 바뀌면 부른다. 고르는 중이거나 결과를 보는 중이면 새 진열대는 미뤄 둔다
  function setDay(key) {
    if (day === key) return;
    if (day && phase !== 'idle') { pend = key; if (phase === 'done' && !mode) home(true); return; }
    reset(key);
  }
  function reset(key) { rest(); phase = 'idle'; mode = pend = ''; day = key; qs = Shelf.daily(day); home(); }
  function start(key) {
    box().addEventListener('click', act);
    document.addEventListener('visibilitychange', () => document.hidden ? rest() : run());
    window.addEventListener('blur', () => { if (phase === 'play' && document.hidden) rest(); });
    setDay(key);
  }
  // 다른 화면에 다녀오면 시간을 멈춘다. 돌아오면 이어 간다. again은 보고 있던 '진열대'를 한 번 더 눌렀다는 뜻이다
  function show(on, again) {
    if (!on) return rest();
    if (phase === 'play') run();
    else if (phase === 'idle' || (phase === 'done' && (again || mode !== 'more'))) home();
  }
  // 숫자 자판의 1~4로도 고른다
  function hard(e) {
    if (phase === 'play' && /^[1-4]$/.test(e.key) && q.items[e.key - 1]) { choose(e.key - 1); return true; }
    if (phase === 'shown' && e.key === 'Enter' && !e.target.closest('button, a')) { const b = box().querySelector('.call .btn'); if (b) b.click(); return true; }
    return false;
  }

  return { start, setDay, reset, show, hard };
})();
