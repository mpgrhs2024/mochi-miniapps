/* 재기: 가격표 2~4개와 계산대 자판 */
const Weigh = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MAX = 4;
  const EXTRA = { r: '할인', k: '쿠폰', s: '배송비' };

  let items = [Price.blank(), Price.blank()];
  let base = { w: 0, v: 0, n: 0, l: 0 };
  let at = 0, field = 'p', fresh = true, text = '';
  let demo = false, j = null, crown = '', day = '', old = null;
  // from은 수첩에서 불러온 상품의 이름, notes는 수첩에 적어 둔 것(바뀌면 비우고 다시 읽는다)
  let from = '', notes = null;

  // 이름이 없으면 번호로, 이름이 겹치면 번호를 앞에 붙인다
  const name = i => { const n = items[i].n; return !n ? `${i + 1}번` : items.some((o, k) => k !== i && o.n === n) ? `${i + 1}번 ${n}` : n; };
  const blankItem = it => !it.p && !it.a && !it.n;
  const unitOf = dim => Units.BASE[dim][base[dim] || 0];
  const word = (list = items) => list.every(it => it.u === '장' || !it.a) && list.some(it => it.u === '장') ? '장' : '개';
  const baseText = (dim, list) => unitOf(dim)[1].replace('개', dim === 'n' ? word(list) : '개');

  /* 셈한 것을 말로 바꾼다. 화면과 그림과 수첩이 같은 말을 쓴다 */
  function words() {
    const out = { v1: '', v2: '', v3: '', plain: '' };
    const per = baseText(j.dim), mul = unitOf(j.dim)[0];
    const rows = j.rows.filter(Boolean), d = rows.length ? Units.places(rows.map(r => r.unit * mul)) : 0;
    const show = r => Units.num(r.unit * mul, d);
    out.show = show; out.per = per; out.d = d;
    const off = j.mixed ? items.map((it, i) => i).filter(i => !j.rows[i] && Price.buy(items[i])) : [];
    if (j.state === 'empty') {
      out.v1 = '가격부터 눌러 주세요'; out.v2 = '두 개를 적으면 뭐가 진짜 싼지 바로 나와요'; out.v3 = '카톡이나 영수증 글은 통째로 붙여도 돼요';
    } else if (j.state === 'one') {
      const r = rows[0];
      out.v1 = '하나만 더 적어 주세요'; out.v2 = `${Units.josa(name(r.i), '은', '는')} ${per}에 ${Units.lone(r.unit * mul)}원이에요`;
    } else if (j.state === 'tie') {
      const list = j.wins.map(name);
      out.v1 = '똑같아요'; out.v2 = `${rows.length > 2 ? '모두' : '둘 다'} ${per}에 ${Units.lone(rows[0].unit * mul)}원이에요`;
      out.plain = `${list.join(', ')} 값이 똑같아요`;
    } else {
      const w = j.rows[j.wins[0]], s = j.second, gap = (s.unit - w.unit) * mul;
      const dd = gap >= 100 ? 0 : Math.max(d, gap < 1 ? 2 : gap < 10 && d < 1 ? 1 : 0);
      if (j.wins.length > 1) {
        const last = name(j.wins[j.wins.length - 1]), head = j.wins.slice(0, -1).map(name).join(', ');
        out.v1 = `<b>${esc(Units.josa(head, '과', '와'))} ${esc(last)}</b>${Units.josa(last, '이', '가').slice(last.length)} 똑같이 싸요`;
      } else out.v1 = `<b>${esc(name(w.i))}</b>${Units.josa(name(w.i), '이', '가').slice(name(w.i).length)} 진짜 싸요`;
      out.v2 = `${name(s.i)}보다 ${per}에 ${Units.num(gap, dd).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')}원 싸요 (${Units.pct((1 - w.unit / s.unit) * 100)}%)`;
      out.v3 = Price.twist(items, j, name);
    }
    const over = items.map((it, i) => i).filter(i => !j.rows[i] && items[i].k && Price.buy({ ...items[i], k: 0 }));
    if (over.length) out.v3 = `${Units.josa(over.map(name).join(', '), '은', '는')} 쿠폰이 가격보다 커서 뺐어요`;
    if (off.length) out.v3 = `${Units.josa(off.map(name).join(', '), '은', '는')} 재는 단위가 달라서 뺐어요`;
    if (demo) out.v3 = '오늘의 함정이에요. 숫자를 누르면 내 것으로 바뀌어요';
    if (!out.plain) out.plain = out.v1.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    return out;
  }

  const each = it => it.a ? Units.num(it.a, Number.isInteger(it.a) ? 0 : 2).replace(/(\.\d)0$/, '$1') + it.u : '';
  const amount = it => (each(it) || (it.c > 1 ? '' : '용량')) + (it.c > 1 ? (each(it) ? ' × ' : '') + it.c + '개' : '');
  const extras = it => [it.d === 'off' && it.r ? `${it.r}% 할인` : it.d === 'half' ? '2개째 반값' : '', it.k ? `쿠폰 ${Units.num(it.k)}` : '', it.s ? `배송 ${Units.num(it.s)}` : ''].filter(Boolean).join(' · ');

  // 이름이 길면 판정 글자를 한 줄에 들어갈 때까지 줄인다
  function fit(el, html) {
    if (el._h === html && el._w === window.innerWidth) return;
    set(el, html); el._w = el.clientWidth ? window.innerWidth : 0;
    for (const k of [1, .84, .7, .58]) { el.style.fontSize = `calc(var(--say) * ${k})`; if (el.scrollWidth <= el.clientWidth) break; }
  }
  function set(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; } }

  function drawTags(say) {
    const box = $('tags');
    box.parentNode.className = `rail n${items.length}`;
    const tags = [...box.querySelectorAll('.tag')], plus = $('plus');
    while (tags.length > items.length) tags.pop().remove();
    while (tags.length < items.length) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tag';
      box.insertBefore(b, plus); tags.push(b);
    }
    const paste = room();
    plus.hidden = items.length >= MAX; set(plus, paste ? '붙여<br>넣기' : '<i></i>'); plus.setAttribute('aria-label', paste ? '글 붙여 넣기' : '상품 하나 더 견주기');
    const nums = items.map((it, i) => j.rows[i] ? say.show(j.rows[i]) : '');
    const wide = Math.max(0, ...nums.map(Digit.width));
    const now = j.wins.join() + j.state;
    items.forEach((it, i) => {
      const r = j.rows[i], win = j.state !== 'one' && j.wins.includes(i), b = tags[i];
      const badge = it.d === '1+1' || it.d === '2+1' ? it.d : '';
      const len = r ? Math.max(6, r.unit / j.top * 100) : 0;
      set(b, `<span class="band"><span class="nm">${esc(name(i))}</span><span class="dl">${badge || (i === at && !demo ? '⋯' : '')}</span></span>` +
        `<span class="big">${r ? Digit.svg(nums[i], wide, [40, 40, 40, 46, 56][items.length]) : ''}</span><span class="per">${r ? say.per + '당' : ''}</span>` +
        `<span class="bar">${r ? `<svg><rect width="${len.toFixed(1)}%" height="100%" fill="${win ? 'currentColor' : 'url(#dots)'}"/></svg>` : ''}</span>` +
        `<span class="line">${it.p ? Units.won(it.p) : '가격'}</span><span class="line">${esc(items.length > 3 ? amount(it).replace(/ /g, '') : amount(it))}</span><span class="line x">${extras(it)}</span>`);
      const cls = `tag${win ? ' win' : ''}${i === at ? ' on' : ''}${r ? '' : ' void'}`;
      const flip = crown && crown !== now && (win !== b.classList.contains('win'));
      if (b._c !== cls) { b._c = cls; b.className = cls; }
      if (flip) { b.classList.remove('ink'); void b.offsetWidth; b.classList.add('ink'); }
      b.dataset.i = i;
      b.setAttribute('aria-pressed', String(i === at));
      b.setAttribute('aria-label', `${name(i)}, ${it.p ? Units.won(it.p) : '가격 없음'}, ${amount(it)}${it.d ? ', ' + Price.DEAL[it.d] : ''}${r ? `, ${say.per}당 ${nums[i]}원` : ''}${win ? ', 제일 싸요' : ''}`);
    });
    if (crown !== now && j.state === 'win' && crown) Plat.haptic('tickWeak');
    crown = now;
  }

  const LABEL = { p: '가격', a: '하나 용량', c: '몇 개', r: '할인', k: '쿠폰', s: '배송비' };
  function cellHTML(f) {
    const it = items[at], on = f === field, unit = { p: '원', a: it.a || on ? it.u : '', c: '개', r: '%', k: '원', s: '원' }[f];
    const val = f === 'a' ? each(it).replace(it.u, '') : it[f] ? Units.num(it[f]) : '';
    const typed = on && !fresh ? group(text) : val;
    const body = typed ? `<span class="${typed.length > 8 ? 'xl' : typed.length > 6 ? 'long' : ''}">${typed}</span>` : on ? '' : '<span class="none">0</span>';
    return `<small>${f === 'p' ? esc(name(at)) + ' ' : ''}${LABEL[f]}</small><b>${on && !typed ? '<i class="caret"></i>' : ''}${body}${on && typed ? '<i class="caret"></i>' : ''}</b><em>${typed || on ? unit : ''}</em>`;
  }
  const group = t => { const [a, b] = t.split('.'); return (a ? Units.num(Number(a)) : '0') + (t.includes('.') ? '.' + b : ''); };

  function drawCells() {
    const it = items[at], box = $('cells');
    const extra = 'rks'.includes(field) ? field : it.d === 'off' && it.r ? 'r' : it.k ? 'k' : it.s ? 's' : '';
    box.classList.toggle('tight', !!extra);
    ['p', 'a', 'c', extra].forEach((f, i) => {
      const b = box.children[i];
      b.hidden = !f; if (!f) return;
      b.dataset.f = f;
      const on = f === field;
      b.className = 'cell' + (on && fresh && (it[f] || 0) && !(f === 'c' && it.c === 1) ? ' fresh' : '');
      b.setAttribute('aria-pressed', String(on));
      set(b, cellHTML(f));
    });
  }

  const SIDE = {
    deal: [['1+1', '1+1'], ['2+1', '2+1'], ['half', '2개째<br>반값'], ['off', '% 할인'], ['k', '쿠폰'], ['s', '배송비']],
    unit: [['u:g', 'g'], ['u:kg', 'kg'], ['u:ml', 'ml'], ['u:L', 'L'], ['u:개', '개'], ['u:m', 'm']]
  };
  const DEL = '<svg class="del" viewBox="0 0 24 18" aria-hidden="true"><path d="M8 1h15v16H8L1 9zM12 5.5l7 7M19 5.5l-7 7"/></svg>';
  function buildPad() {
    const key = (k, html, cls = '', label = '') => `<button type="button" class="key ${cls}" data-k="${k}"${label ? ` aria-label="${label}"` : ''}>${html}</button>`;
    let html = '';
    for (let r = 0; r < 4; r++) {
      for (const k of [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['00', '0', 'del']][r]) html += k === 'del' ? key(k, DEL, '', '한 자 지우기') : key(k, Digit.svg(k), '', k);
      html += r < 3 ? key('', '', 'sub') + key('', '', 'sub') : key('next', '다음', 'go');
    }
    $('pad').innerHTML = html;
    $('cells').innerHTML = '<button type="button" class="cell"></button>'.repeat(4);
    $('tags').innerHTML = '<button type="button" class="plus" id="plus" aria-label="상품 하나 더 견주기"><i></i></button>';
  }
  function drawPad() {
    const it = items[at], unit = field === 'a', side = unit ? SIDE.unit : SIDE.deal;
    $('pad').querySelectorAll('.sub').forEach((b, i) => {
      const [k, t] = side[i];
      if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = t; }
      const on = unit ? k === 'u:' + it.u : k === it.d && (k !== 'off' || it.r > 0) || 'ks'.includes(k) && it[k] > 0;
      b.classList.toggle('set', !!on && !(unit && !it.a && fresh && !demo && blankItem(it)));
      b.setAttribute('aria-pressed', String(!!on));
    });
    const dot = $('pad').querySelector('[data-k="00"],[data-k="."]'), want = unit ? '.' : '00';
    if (dot.dataset.k !== want) { dot.dataset.k = want; dot.innerHTML = Digit.svg(want); dot.setAttribute('aria-label', unit ? '소수점' : '00'); }
    const k = twin();
    set($('pad').querySelector('.go'), k < 0 ? '다음' : `<span>${k + 1}번과 똑같이<small>${amount(items[k])}</small></span>`);
  }

  // 빈 가격표가 있으면 옆의 점선 칸은 '붙여 넣기'가 된다
  const room = () => demo || items.some(blankItem);
  // 용량이 비었는데 옆에 적은 용량이 있으면, '다음' 단추가 그것을 통째로 옮겨 적는다
  function twin() {
    const it = items[at];
    return demo || field !== 'a' || text || it.a || it.c > 1 ? -1 : items.findIndex((o, i) => i !== at && (o.a || o.c > 1));
  }

  function drawFacts(say) {
    const f = !demo && Price.facts(items, j);
    let html = '';
    if (f) {
      const lose = items[f.second], row = (a, b) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`;
      const qty = Units.amount(f.qty, j.dim).replace('개', j.dim === 'n' ? word() : '개');
      const same = f.same >= 10 ? Math.round(f.same / 10) * 10 : Math.round(f.same);
      html = '<h2>따져 보면</h2><dl>' + row(`똑같이 ${qty} 사면`, same ? `${Units.won(same)} 덜 내요` : '거의 같아요');
      if (f.spare >= 3) html += row('다 못 쓰고 버려도', `${f.spare}%까지는 안 아까워요`);
      if (f.flip) html += row(`${Units.josa(name(f.second), '이', '가')} 이기려면`, `${{ '2+1': '하나에 ', half: '하나에 ', off: '할인 전 ' }[lose.d] || ''}${Units.won(f.flip)}보다 싸야 해요`);
      html += '</dl>';
    } else if (demo || j.state === 'empty' || j.state === 'one') {
      // 수첩에 적어 둔 상품은 이름만 누르면 된다. 지금 가격만 적으면 답이 나온다
      const list = book().filter(b => demo || from || j.state !== 'one' || b.dim === j.dim).slice(0, 6);
      if (list.length) html = `<h2>수첩에 적어 둔 값과 대보기</h2><div class="chips">${list.map(b => `<button type="button" class="chip" data-k="${b.k}">${esc(b.n)}</button>`).join('')}</div>`;
    }
    set($('facts'), html);
  }
  const book = () => notes || (notes = Book.all());

  function render() {
    j = Price.judge(items);
    const say = words();
    fit(document.querySelector('.v1'), say.v1); document.querySelector('.v2').textContent = say.v2; document.querySelector('.v3').textContent = say.v3;
    set($('base'), `<span>${say.per} 기준</span>`);
    $('base').setAttribute('aria-label', `${say.per} 기준. 누르면 바뀌어요`);
    drawTags(say); drawCells(); drawPad(); drawFacts(say);
    const two = j.state === 'win' || j.state === 'tie';
    $('toCard').disabled = !two; $('toBook').disabled = demo || j.state === 'empty';
    $('toClear').textContent = demo && old ? '지난번 것' : '비우기';
    const find = $('askFind'); if (find) find.hidden = demo || !two;
  }

  /* 누르는 일 */
  let timer = 0;
  function keep() { clearTimeout(timer); timer = setTimeout(flush, 400); }
  function flush() { clearTimeout(timer); timer = 0; if (!demo) Store.set('draft', from ? { t: day, i: items, b: base, f: from } : { t: day, i: items, b: base }); }

  function focus(i, f) { at = i; field = f; fresh = true; text = ''; }
  function mine() {
    if (!demo) return;
    demo = false; crown = ''; from = ''; items = [Price.blank(), Price.blank()]; focus(at, field);
  }
  const full = i => !!(j.rows[i] || Price.buy(items[i]));

  function type(ch) {
    mine();
    const it = items[at], most = Price.LIMIT[field];
    let t = fresh ? '' : text;
    if (ch === '.') { if (field !== 'a' || t.includes('.')) return; t = (t || '0') + '.'; }
    else {
      t = (t === '0' ? '' : t) + ch;
      if (/^0+$/.test(t)) t = '0';
      if (/\.\d{3}/.test(t) || Number(t) > most) return;
    }
    text = t; fresh = false; it[field] = Number(t);
    if (field === 'c' && !it.c) it.c = 1;
    if (field === 'r') it.d = it.r ? 'off' : '';
  }
  function erase(all) {
    mine();
    const it = items[at];
    if (fresh) { text = field === 'a' ? (it.a ? String(it.a) : '') : it[field] ? String(it[field]) : ''; fresh = false; }
    text = all ? '' : text.slice(0, -1);
    it[field] = Number(text) || 0;
    if (field === 'c' && !it.c) it.c = 1;
    if (field === 'r') it.d = it.r ? 'off' : it.d === 'off' ? '' : it.d;
    if (!text) fresh = true;
  }
  function unit(u) {
    mine();
    const it = items[at]; it.u = u;
    items.forEach(o => { if (o !== it && !o.a) o.u = u; });
    if (it.a) focus(at, 'c');
  }
  function deal(d) {
    mine();
    const it = items[at];
    if (d === 'off') { if (it.d === 'off' && field === 'r') { it.d = ''; it.r = 0; focus(at, 'p'); } else { if (it.d !== 'off') { it.d = ''; it.r = 0; } focus(at, 'r'); } return; }
    it.r = 0; it.d = it.d === d ? '' : d;
    if (field === 'r') focus(at, 'p');
  }
  function next() {
    if (demo) { mine(); return focus(0, 'p'); }
    const it = items[at], same = twin();
    if (field === 'p') return focus(at, 'a');
    if (field === 'a' && same < 0) return focus(at, 'c');
    if ('rks'.includes(field) && !it.a) return focus(at, 'a');
    // 아직 못 적은 가격표가 있으면 그쪽으로, 없으면 옆으로
    const order = items.map((_, i) => (at + 1 + i) % items.length);
    const hole = order.find(i => i !== at && !full(i));
    if (same >= 0) { const o = items[same]; it.a = o.a; it.u = o.u; it.c = o.c; if (!it.p || hole === undefined) return focus(at, it.p ? 'c' : 'p'); }
    const to = hole === undefined ? order[0] : hole;
    focus(to, items[to].p && !items[to].a ? 'a' : 'p');
  }
  function press(k) {
    if (/^\d+$/.test(k) || k === '.') { for (const ch of k) type(ch); }
    else if (k === 'del') erase();
    else if (k === 'next') next();
    else if (k.startsWith('u:')) unit(k.slice(2));
    else if (k === 'k' || k === 's') { mine(); if (field === k) { items[at][k] = 0; focus(at, 'p'); } else focus(at, k); }
    else if (k) deal(k);
    render(); keep();
  }

  const snap = () => JSON.stringify([items, base, at, field, fresh, text, demo, from]);
  function back(s) { [items, base, at, field, fresh, text, demo, from] = JSON.parse(s); render(); keep(); }

  function clear() {
    demo = false; old = null; crown = ''; from = '';
    items = [Price.blank(items[0].u), Price.blank(items[0].u)]; focus(0, 'p');
    render(); flush();
  }
  function add() {
    mine();
    if (items.length >= MAX) return;
    items.push(Price.blank(items[items.length - 1].u)); focus(items.length - 1, 'p'); render(); keep();
  }
  function drop(i) {
    items.splice(i, 1); while (items.length < 2) items.push(Price.blank(items[0].u));
    crown = ''; focus(Math.min(i, items.length - 1), 'p'); render(); keep();
  }

  // 덜 적은 곳으로 간다. 다 적었으면 i로
  function seek(i) {
    j = Price.judge(items);
    const hole = items.findIndex((_, k) => !full(k));
    focus(hole < 0 ? i : hole, hole >= 0 && items[hole].p && !items[hole].a ? 'a' : 'p');
  }
  // 읽은 상품을 가격표에 넣는다. 하나면 빈 자리에, 여럿이면 통째로
  function fill(list) {
    mine();
    let i = 0;
    if (list.length > 1) { items = list.slice(0, MAX).map(Price.clean); crown = ''; from = ''; }
    else {
      i = blankItem(items[at]) ? at : items.findIndex(blankItem);
      if (i < 0 && items.length < MAX) { items.push(Price.blank()); i = items.length - 1; }
      if (i < 0) i = at;
      items[i] = Price.clean(list[0]);
    }
    seek(i); render(); flush();
  }
  // 넣기 전에 미리 잰 것. 재는 단위가 모두 같고 싼 것이 갈렸을 때만 이긴 것을 짚는다
  function peek(list) {
    if (!list.length) return [];
    const t = Price.judge(list), one = t.state === 'win' && !t.mixed;
    return list.map((it, i) => { const b = Price.buy(it); return b ? { win: one && t.wins.includes(i), per: `${baseText(b.dim, [it])}에 ${Units.lone(b.unit * unitOf(b.dim)[0])}원` } : { win: false, per: '' }; });
  }
  // 수첩에 적어 둔 것과 대본다. 하나를 이미 적었으면 옆 빈 자리에 넣고, 아니면 지금 가격만 적으면 되게 용량까지 채운다
  function recall(b, anew) {
    const it = b.best.i, was = { ...it, n: '수첩 값' };
    if (!anew && !demo && !from && j.state === 'one') { fill([was]); from = b.n; return flush(); }
    const now = anew || demo || from ? null : items.find(o => o.p);
    demo = false; crown = ''; from = b.n; items = [was, { ...now, n: '지금 값', a: it.a, u: it.u, c: it.c }].map(Price.clean);
    focus(1, 'p'); render(); flush(); if (!now) App.toast('지금 가격만 적으면 돼요');
  }

  function example(key) {
    const t = Shelf.trap(key); day = key;
    demo = true; crown = ''; from = ''; items = t.items.map(it => ({ ...it, n: '' })); at = 0; field = 'p'; fresh = true; text = '';
    render();
  }
  // 모두 지운 뒤: 지난번 것과 기준까지 처음으로 돌린다
  function forget(key) { old = null; notes = null; base = { w: 0, v: 0, n: 0, l: 0 }; example(key); }
  function rename(i, n) { items[i].n = Price.clean({ n }).n; render(); keep(); }

  function resume(kept) {
    demo = false; old = null; crown = ''; from = kept.from || ''; items = kept.map(it => it); seek(0); render();
  }
  function start(key) {
    buildPad(); day = key;
    const d = Store.get('draft');
    let kept = d && Array.isArray(d.i) ? d.i.slice(0, MAX).map(Price.clean) : [];
    if (kept.length < 2 || kept.every(blankItem)) kept = null; else kept.from = Price.clean({ n: d.f }).n;
    if (d && d.b && typeof d.b === 'object') for (const k in base) if (Units.BASE[k][d.b[k]]) base[k] = Number(d.b[k]);
    // 오늘 재던 것은 그대로 이어 간다. 지난 것은 '지난번 것'으로 부른다
    if (kept && d.t === key) resume(kept);
    else { old = kept; example(key); }

    const pad = $('pad');
    let undo = '', undoKey = null, hold = 0, skip = 0;
    const up = () => { clearTimeout(hold); pad.querySelectorAll('.down').forEach(b => b.classList.remove('down')); };
    pad.addEventListener('pointerdown', e => {
      const b = e.target.closest('.key'); if (!b || e.button > 0) return;
      undo = snap(); undoKey = e.pointerId;
      b.classList.add('down'); press(b.dataset.k);
      if (b.dataset.k === 'del') hold = setTimeout(() => { erase(true); render(); keep(); }, 550);
    });
    pad.addEventListener('pointerup', e => { skip = e.timeStamp; up(); }); pad.addEventListener('pointerleave', up);
    // 자판 위에서 화면을 밀었으면 누른 것을 되돌린다
    pad.addEventListener('pointercancel', e => { up(); if (e.pointerId === undoKey && undo) back(undo); undo = ''; });
    // 화면 낭독기와 키보드는 click만 보낸다. 손가락을 뗀 바로 뒤의 click은 이미 셈한 것이다
    pad.addEventListener('click', e => { const b = e.target.closest('.key'); if (b && (e.detail === 0 || e.timeStamp - skip > 400)) press(b.dataset.k); });
    pad.addEventListener('mousedown', e => e.preventDefault());
    pad.addEventListener('contextmenu', e => e.preventDefault());

    $('cells').addEventListener('click', e => { const b = e.target.closest('.cell'); if (b) { focus(at, b.dataset.f); render(); } });
    $('tags').addEventListener('click', e => {
      if (e.target.closest('.plus')) return room() ? App.textSheet() : add();
      const b = e.target.closest('.tag'); if (!b) return;
      const i = Number(b.dataset.i);
      if (i === at && !demo) App.tagSheet(i);
      else { focus(i, demo || items[i].p === 0 || full(i) ? 'p' : 'a'); render(); }
    });
    $('facts').addEventListener('click', e => { const c = e.target.closest('.chip'), b = c && book().find(o => o.k === c.dataset.k); if (b) { recall(b); window.scrollTo(0, 0); } });
    document.addEventListener('bookchange', () => { notes = null; });
    $('base').addEventListener('click', () => { base[j.dim] = ((base[j.dim] || 0) + 1) % Units.BASE[j.dim].length; render(); if (!demo) keep(); });
    $('toClear').addEventListener('click', () => { if (demo && old) { resume(old); return keep(); } const s = demo ? '' : snap(); clear(); if (s) App.toast('비웠어요', '되돌리기', () => back(s)); });
    const v1 = document.querySelector('.v1'), refit = () => { v1._w = 0; fit(v1, v1._h); };
    // 돌리거나, 노치 자리가 늦게 정해지거나, 숨었다 나와도 폭이 바뀌면 다시 맞춘다
    if (window.ResizeObserver) new ResizeObserver(refit).observe(document.querySelector('.verdict')); else window.addEventListener('resize', refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    window.addEventListener('pagehide', () => { if (timer) flush(); });
  }

  // 컴퓨터 자판
  const KEYS = { Backspace: 'del', Delete: 'del', Enter: 'next', '.': '.', ',': '', g: 'u:g', k: 'u:kg', m: 'u:ml', l: 'u:L' };
  function hard(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (/^\d$/.test(e.key)) { press(e.key); return true; }
    if (e.key === 'Enter' && e.target.closest && e.target.closest('button, a') && !e.target.closest('.cell, .tag')) return false;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const all = items.flatMap((_, i) => ['p', 'a', 'c'].map(f => [i, f]));
      const now = all.findIndex(([i, f]) => i === at && f === ('rks'.includes(field) ? 'p' : field));
      const to = all[(now + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length];
      focus(...to); render(); return true;
    }
    const k = KEYS[e.key];
    if (!k || (k.startsWith('u:') && field !== 'a') || (k === '.' && field !== 'a')) return false;
    press(k); return true;
  }

  // 날짜가 바뀌면 예시만 새것으로 바꾼다. 재던 것은 건드리지 않는다
  function setDay(key) { day = key; if (demo) example(key); }
  const state = () => ({ items: items.map(it => ({ ...it })), j, demo, at, from, say: words(), name, amount, each, extras, base: { ...base } });
  return { start, render, forget, clear, fill, peek, recall, drop, rename, hard, state, flush, esc, amount, extras, setDay };
})();
