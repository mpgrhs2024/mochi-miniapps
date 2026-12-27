/* 수첩: 상품마다 가장 쌌던 단가를 적어 두고, 다음에 지금 값과 대본다 */
const Book = (() => {
  const $ = id => document.getElementById(id), esc = Weigh.esc;
  const MOST = 60, EACH = 8;

  function all() {
    return Store.keys('book:').map(k => {
      const o = Store.get(k), n = o && Price.clean({ n: o.n }).n;
      if (!n || !Array.isArray(o.r)) return null;
      const r = o.r.map(x => {
        const i = Price.clean(x && x.i), b = Price.buy(i);
        return b && /^20\d{6}$/.test(x.t) ? { t: String(x.t), b: x.b ? 1 : 0, i, dim: b.dim, unit: b.unit, qty: b.qty, money: b.money } : null;
      }).filter(Boolean).slice(-EACH);
      if (!r.length) return null;
      const dim = r[r.length - 1].dim, same = r.filter(x => x.dim === dim);
      return { k, n, dim, r: same, best: same.reduce((a, b) => b.unit < a.unit * (1 - 1e-9) ? b : a), last: same[same.length - 1].t };
    }).filter(Boolean).sort((a, b) => b.last.localeCompare(a.last) || a.n.localeCompare(b.n, 'ko'));
  }
  const per = (dim, u) => Units.BASE[dim][0][1].replace('개', u === '장' ? '장' : '개');
  const unit = o => { const v = o.unit * Units.BASE[o.dim][0][0]; return `${per(o.dim, o.i.u)}에 ${Units.lone(v)}원`; };
  const what = o => `${Units.won(o.money)}에 ${Units.amount(o.qty, o.dim).replace('개', o.i.u)}`;
  // 용량도 개수도 안 적힌 것은 하나로 센다
  const whole = it => it.a || it.c > 1 ? it : { ...it, a: 1, u: it.u === '장' ? '장' : '개' };
  const line = it => [it.p ? Units.won(it.p) : '가격 없음', it.a || it.c > 1 ? Weigh.amount(it) : '용량 없음', it.d ? (it.d === 'off' ? it.r + '% ' : '') + Price.DEAL[it.d] : '', it.k ? '쿠폰 ' + Units.won(it.k) : '', it.s ? '배송비 ' + Units.won(it.s) : ''].filter(Boolean).join(' · ');
  const changed = () => document.dispatchEvent(new Event('bookchange'));
  const write = b => { const ok = Store.set(b.k, { n: b.n, r: b.r.map(x => ({ t: x.t, b: x.b, i: { ...x.i, n: '' } })) }); changed(); return ok; };
  const drop = b => { Store.del(b.k); changed(); };

  function render() {
    const list = all(), saved = Store.get('saved') || {}, m = Store.today().slice(0, 6), cut = Math.round(Number(saved[m]) || 0);
    $('bookBody').innerHTML = `<div class="pane"><h2 class="big1" tabindex="-1">수첩</h2><p class="sub1">${list.length ? '적어 둔 값 중에 제일 쌌던 값이에요.' : '제일 쌌던 값을 적어 두면, 다음에 지금 값과 바로 대볼 수 있어요.'}</p><button type="button" class="btn${list.length ? '' : ' main'}" id="bpaste">영수증 붙여 넣기</button></div>
      <div class="list">${cut ? `<div class="rowb"><span>${+m.slice(4)}월에 덜 낸 돈</span><span>${Units.won(cut)}</span></div>` : ''}${list.map(b =>
        `<button type="button" class="note" data-k="${b.k}"><span>${esc(b.n)}<small>${Store.month(b.best.t)} · ${what(b.best)}</small></span><b>${unit(b.best)}</b></button>`).join('') || '<p class="none1">아직 적은 게 없어요. 영수증 글을 붙이거나, 재기에서 ‘수첩에 적기’를 눌러 보세요.</p>'}</div>`;
    $('bookSet').innerHTML = `<div class="list"><h2>설정</h2>${list.length ? '<button type="button" class="rowb more" id="bout"><span>수첩을 글로 복사하기</span></button>' : ''}<button type="button" class="rowb switch" id="snd" data-v="${(Store.get('set') || {}).s === 0 ? '끔' : '켬'}"><span>진열대 소리</span></button>
      <button type="button" class="rowb" id="wipe"><span>적은 것 모두 지우기</span></button></div><p class="ver">${APP_NAME} 1.0</p>`;
    const ask = $('askBook'); if (ask) ask.hidden = !list.length;
    Plat.banner($('book'));
  }

  // 이름 칩: 전에 적은 이름이 먼저, 모자라면 흔한 상품. 적는 글자가 든 것만 남긴다
  const COMMON = { w: ['쌀', '고기', '참치캔'], v: ['우유', '생수', '세제'], n: ['달걀', '물티슈', '라면'], l: ['화장지', '랩'] };
  function hints(dim, q) {
    const list = [...new Set([...all().filter(b => b.dim === dim).map(b => b.n), ...COMMON[dim]])];
    return list.filter(n => n !== q && n.includes(q)).slice(0, 6).map(n => `<button type="button" class="chip">${esc(n)}</button>`).join('');
  }

  /* 적기 */
  function add() {
    const s = Weigh.state(), rows = s.items.map((it, i) => i).filter(i => s.j.rows[i]), fresh = rows.filter(i => !s.from || s.items[i].n !== '수첩 값'), ok = fresh.length ? fresh : rows;
    if (!ok.length) return;
    let at = s.j.wins.find(i => ok.includes(i)); if (at === undefined) at = ok[0];
    App.sheet('수첩에 적기', `<div class="chips" id="pickOne">${ok.map(i => `<button type="button" class="chip" data-i="${i}" aria-pressed="${i === at}">${esc(s.name(i))}</button>`).join('')}</div>
      <p id="picked"></p><label>상품 이름<input type="text" id="bname" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="우유"></label>
      <div class="chips" id="old"></div>
      <p id="bwarn" role="status"></p><div class="btns"><button type="button" class="btn" id="bsee">값만 적기</button><button type="button" class="btn main" id="bbuy">샀어요</button></div>`, { text: true });
    // 이름은 수첩에서 불러온 것, 가격표에 적힌 것의 차례로 채운다. 가게 이름은 상품 이름이 아니다
    const input = $('bname'), title = it => s.from || (/^(마트|편의점|온라인|동네 가게|수첩 값|지금 값)$/.test(it.n) ? '' : it.n);
    const chips = () => { $('old').innerHTML = hints(s.j.dim, input._auto ? '' : Price.clean({ n: input.value }).n); };
    const show = () => { const it = s.items[at]; $('picked').textContent = line(whole(it)); if (!input.value || input._auto) { input.value = title(it); input._auto = true; } chips(); };
    show();
    input.addEventListener('input', () => { input._auto = false; $('bwarn').textContent = ''; chips(); });
    $('pickOne').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; at = Number(b.dataset.i); $('pickOne').querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); show(); });
    $('old').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { input.value = b.textContent; input._auto = false; $('bwarn').textContent = ''; chips(); } });
    const go = bought => {
      const n = Price.clean({ n: input.value }).n;
      if (!n) { $('bwarn').textContent = '상품 이름을 적어 주세요'; input.focus(); return; }
      save(n, s, at, bought);
    };
    $('bsee').addEventListener('click', () => go(0)); $('bbuy').addEventListener('click', () => go(1));
  }
  const over = () => `상품은 ${MOST}개까지 적을 수 있어요. 안 쓰는 것을 지워 주세요.`;
  // 값 하나를 그날 자리에 적는다. 자리가 없으면 null, 같은 날 같은 값이 이미 있으면 다시 적지 않는다
  function put(n, item, t, bought) {
    const i = Price.clean({ ...whole(item), n: '' }), b = Price.buy(i), dim = b.dim;
    let book = all().find(o => o.n === n && o.dim === dim);
    if (!book) {
      const used = new Set(Store.keys('book:')); if (used.size >= MOST) return null;
      let id = 1; while (used.has('book:' + id)) id++;
      book = { k: 'book:' + id, n, dim, r: [], best: null };
    }
    const old = book.best, row = { t, b: bought, i, dim, unit: b.unit, qty: b.qty, money: b.money };
    if (book.r.some(o => o.t === t && o.b === bought && o.money === b.money && o.qty === b.qty)) return { old, b, dim, i, twice: true };
    // 날짜 차례로 두고, 여덟 개가 넘으면 오래된 것부터 지우되 제일 쌌던 것은 남긴다
    book.r.push(row); book.r.sort((a, c) => a.t.localeCompare(c.t));
    const low = book.r.reduce((a, c) => c.unit < a.unit ? c : a);
    while (book.r.length > EACH) book.r.splice(book.r.findIndex(o => o !== low), 1);
    if (!write(book)) App.full();
    return { old, b, dim, i };
  }
  function save(n, s, at, bought) {
    const t = Store.today(), got = put(n, s.items[at], t, bought);
    if (!got) return void ($('bwarn').textContent = over());
    const { old, b, dim, i } = got;
    if (!got.twice && bought && s.j.wins.includes(at) && s.j.second) {
      const saved = Store.get('saved') || {}, m = t.slice(0, 6), out = {};
      saved[m] = Math.round((Number(saved[m]) || 0) + (s.j.second.unit - b.unit) * b.qty);
      Object.keys(saved).filter(k => /^20\d{4}$/.test(k)).sort().slice(-12).forEach(k => { out[k] = Math.round(Number(saved[k]) || 0); });
      Store.set('saved', out);
    }
    App.close(); Plat.played();
    const mul = Units.BASE[dim][0][0], gap = old ? (b.unit - old.unit) * mul : 0;
    App.toast(!old ? `${Units.josa(n, '을', '를')} 적었어요` : b.unit < old.unit * (1 - Units.TIE) ? '적었어요. 지금까지 중에 제일 싸요' : gap > old.unit * mul * Units.TIE ? `적었어요. 제일 쌀 때보다 ${per(dim, i.u)}에 ${Units.lone(gap)}원 비싸요` : '적었어요. 제일 쌀 때와 같은 값이에요');
    render();
  }

  /* 붙인 글에서 찾은 상품을 한 번에 적는다. 이름만 훑어보고, 안 적을 것은 끈다 */
  function many(list, day, raw) {
    const now = Store.today(); let t = day || now;
    const chip = (k, s) => `<button type="button" class="chip" data-t="${k}" aria-pressed="${k === t}">${s}</button>`;
    App.sheet('수첩에 적기', `${t === now ? '' : `<div class="chips" id="mday">${chip(t, Store.month(t) + ' 값')}${chip(now, '오늘 값')}</div>`}
      <div class="found" id="mlist">${list.map((it, i) => `<div class="pick"><input type="checkbox" id="mon${i}" checked aria-label="${i + 1}번째 적기"><span><input type="text" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="상품 이름" aria-label="${i + 1}번째 상품 이름" value="${esc(it.n)}"><small>${line(whole(it))}</small></span></div>`).join('')}</div>
      <p id="bwarn" role="status"></p><div class="btns"><button type="button" class="btn" id="msee">값만 적기</button><button type="button" class="btn main" id="mbuy">샀어요</button></div>
      <button type="button" class="btn" id="mback">글로 돌아가 고치기</button>`, { text: true });
    const rows = [...$('mlist').children].map(el => ({ el, on: el.querySelector('[type=checkbox]'), name: el.querySelector('[type=text]') }));
    const see = () => { rows.forEach(r => r.el.classList.toggle('off', !r.on.checked)); $('msee').disabled = $('mbuy').disabled = !rows.some(r => r.on.checked); $('bwarn').textContent = ''; };
    $('mlist').addEventListener('input', see); $('mlist').addEventListener('change', see);
    if ($('mday')) $('mday').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { t = b.dataset.t; $('mday').querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); } });
    const go = bought => {
      const on = rows.map((r, i) => ({ ...r, it: list[i], n: Price.clean({ n: r.name.value }).n })).filter(r => r.on.checked), blank = on.find(r => !r.n);
      if (blank) { $('bwarn').textContent = '이름이 빈 상품이 있어요. 이름을 적거나 꺼 주세요'; blank.name.focus(); return; }
      const got = on.map(r => put(r.n, r.it, t, bought)), ok = got.filter(Boolean).length;
      if (!ok) return void ($('bwarn').textContent = over());
      App.close(); Plat.played(); render();
      App.toast(ok < on.length ? `자리가 모자라 ${ok}개만 적었어요` : got.every(g => g.twice) ? '이미 적어 둔 값이에요' : `${ok}개를 적었어요`, $('book').hidden && '수첩 보기', () => App.go('book'));
    };
    $('msee').addEventListener('click', () => go(0)); $('mbuy').addEventListener('click', () => go(1)); $('mback').addEventListener('click', () => App.textSheet(raw));
  }

  // 수첩 전체를 글로. 가족에게 보내거나 다른 곳에 적어 둘 때 쓴다
  const text = () => `${APP_NAME} 수첩\n${all().map(b => `${b.n} ${unit(b.best)} (${Store.month(b.best.t)}, ${what(b.best)})`).join('\n')}`;

  /* 상품 하나 */
  function open(k) {
    const b = all().find(o => o.k === k); if (!b) return render();
    App.sheet(b.n, `<div class="kv"><div>제일 쌌던 값<b>${unit(b.best)}</b></div><div>${Store.month(b.best.t)}<b>${Units.won(b.best.money)}</b></div></div>
      <button type="button" class="btn main" id="vs">지금 값과 대보기</button>
      <div class="found">${b.r.map((o, i) => ({ o, i })).reverse().map(({ o, i }) => `<div class="sum"><span>${Store.month(o.t)} · ${what(o)}${o.b ? ' · 샀어요' : ''}<br><small>${unit(o)}</small></span><button type="button" class="chip" data-x="${i}" aria-label="${Store.month(o.t)} 기록 지우기">지우기</button></div>`).join('')}</div>
      <button type="button" class="btn" id="bdel">이 상품 지우기</button>`);
    $('vs').addEventListener('click', () => { App.close(true); Weigh.recall(b, true); });
    $('sheet').querySelector('.found').addEventListener('click', e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      const copy = { ...b, r: b.r.slice() }, gone = copy.r.splice(Number(x.dataset.x), 1);
      if (copy.r.length) write(copy); else drop(b);
      render(); if (copy.r.length) open(k); else App.close();
      App.toast('지웠어요', '되돌리기', () => { write(b); render(); if (gone) App.close(); });
    });
    $('bdel').addEventListener('click', () => { drop(b); App.close(); render(); App.toast('지웠어요', '되돌리기', () => { write(b); render(); }); });
  }

  function wipe() {
    App.sheet('모두 지울까요?', `<p>수첩, 진열대 기록, 적던 가격표를 모두 지워요. 되돌릴 수 없어요.</p><div class="btns"><button type="button" class="btn" id="wno">그만두기</button><button type="button" class="btn main" id="wyes">모두 지우기</button></div>`);
    $('wno').addEventListener('click', () => App.close());
    $('wyes').addEventListener('click', () => { Store.keys('').forEach(Store.del); App.close(); App.fresh(); App.toast('모두 지웠어요'); });
  }

  function start() {
    $('bookBody').addEventListener('click', e => { const b = e.target.closest('.note'); if (b) open(b.dataset.k); if (e.target.closest('#bpaste')) App.textSheet(); });
    $('bookSet').addEventListener('click', e => {
      if (e.target.closest('#snd')) { const o = Store.get('set') || {}; o.s = o.s === 0 ? 1 : 0; Store.set('set', o); $('snd').dataset.v = o.s ? '켬' : '끔'; }
      if (e.target.closest('#wipe')) wipe();
      if (e.target.closest('#bout')) App.textOut('수첩을 글로', text());
    });
    $('toBook').addEventListener('click', add);
  }
  return { start, render, all, unit, what, line, many };
})();
