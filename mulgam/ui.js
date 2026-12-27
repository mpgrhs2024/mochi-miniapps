'use strict';
// 물감 한 방울 (13/13) 단추와 창: 연습장, 짝꿍이랑, 일기장, 카드, 글, 설정
(() => {
  const game = MG.game, on = (id, act) => $(id).addEventListener('click', act);
  const open = id => { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; };
  const tell = (id, text) => { $(id).textContent = text; $(id).scrollIntoView({ block: 'nearest' }); };   // 누른 뒤의 안내. 작은 화면에서도 보이게 창을 조금 민다
  for (const d of document.querySelectorAll('dialog')) {
    d.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => d.close()));
    d.addEventListener('click', e => { // 창 위나 옆을 누르면 닫는다. 창 아래는 피클의 탭이 있는 자리라 잘못 눌러도 닫지 않는다. 휴대폰을 넘기는 창은 단추로만 닫는다.
      const r = d.getBoundingClientRect(); if (e.target === d && d.id !== 'dlg-turn' && e.clientY <= r.bottom && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)) d.close();
    });
  }
  $('dlg-turn').addEventListener('cancel', e => e.preventDefault());
  let answer = null;
  MG.hand = (title, text, go, act) => { $('turn-title').textContent = title; $('turn-text').textContent = text; $('turn-go').textContent = go; answer = act; open('dlg-turn'); };
  on('turn-go', () => $('dlg-turn').close());
  $('dlg-turn').addEventListener('close', () => { const act = answer; answer = null; if (act) act(); });   // 기기의 뒤로 가기로 닫혀도 다음 사람 차례로 이어진다
  let agree = null;
  const ask = (title, text, yes, act) => { $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes; agree = act; open('dlg-ask'); };
  on('ask-yes', () => { $('dlg-ask').close(); agree(); });

  // ── 설정 ──
  const sync = () => {
    const s = MG.setting(), sound = Boolean(s.소리); MG.sound.set(sound);
    $('btn-sound').setAttribute('aria-pressed', sound); $('set-sound').setAttribute('aria-checked', sound); $('set-ink').setAttribute('aria-checked', Boolean(s.수묵));
  };
  const change = (name, act) => { const s = MG.setting(); MG.write('set', { 소리: Boolean(s.소리), 수묵: Boolean(s.수묵), [name]: !s[name] }); sync(); if (act) act(); };
  on('btn-sound', () => change('소리')); on('set-sound', () => change('소리')); on('set-ink', () => change('수묵', () => { if (game.step === 'home') game.home(); }));
  on('btn-set', () => open('dlg-set'));
  on('set-wipe', () => ask('기록을 모두 지울까요?', '지난 일기와 엉뚱 도감, 눈 성적표가 모두 사라져요. 되돌릴 수 없어요.', '모두 지우기', () => { MG.forget(MG.keys('').filter(k => k !== 'set')); $('dlg-set').close(); game.home(); }));

  // ── 놀이 ──
  const ink = () => Boolean(MG.setting().수묵), any = () => 1 + Math.floor(Math.random() * 9999);
  const book = no => { // 방금 다 한 쪽을 다시 펴면 한 번 묻는다. 답을 이미 보았기 때문이다.
    const r = MG.bookOf(), start = () => { $('dlg-book').close(); game.begin({ ...MG.bookPage(no, ink()), ink: ink() }); };
    if (r && r.끝 && r.쪽 === no && Boolean(r.수묵) === ink()) ask(`${no}쪽은 벌써 다 했어요`, `스무 방울 가운데 ${MG.score(MG.bookPage(no, ink()).rounds, r.답.map(MG.count))}방울을 맞혔어요. 다시 해도 답을 이미 본 쪽이에요.`, '다시 하기', start); else start();
  };
  on('start', () => { const day = MG.day(); if (day !== game.page.day) game.home(); if (game.step === 'home') game.begin(game.page); });
  on('btn-back', () => { if (game.page.pair && game.step !== 'done') ask('그만둘까요?', '둘이 하던 그림은 남지 않아요.', '그만두기', game.home); else game.home(); });
  on('go-book', () => {
    const r = MG.bookOf(), keep = r && !r.끝 && r.본 > 0; $('book-keep').hidden = !keep; $('book-any').classList.toggle('main', !keep);
    if (keep) $('book-keep').textContent = `하던 ${r.쪽}쪽 이어서 하기`;
    $('book-note').textContent = ''; $('book-no').value = ''; open('dlg-book');
  });
  on('book-keep', () => { const r = MG.bookOf(); $('dlg-book').close(); if (r) game.begin({ ...MG.bookPage(r.쪽, Boolean(r.수묵)), ink: Boolean(r.수묵) }); });
  on('book-any', () => book(any()));
  $('book-form').addEventListener('submit', e => {
    e.preventDefault(); const text = $('book-no').value.trim(), no = Number(text);
    if (/^\d{1,4}$/.test(text) && no > 0) book(no); else { $('book-no').focus(); tell('book-note', '1부터 9999까지의 숫자를 적어 주세요.'); }
  });
  const pair = () => { $('dlg-pair').close(); game.begin({ ...MG.bookPage(any(), ink()), ink: ink(), pair: true }); };
  on('go-pair', () => open('dlg-pair')); on('pair-go', pair); on('again', () => (game.page.pair ? pair() : book(any())));
  $('wells').addEventListener('click', e => { const b = e.target.closest('.well'); if (b) game.add(Number(b.dataset.paint)); });
  on('next', () => game.next());
  document.querySelectorAll('.well').forEach(b => b.style.setProperty('--dye', MG.DYE[b.dataset.paint]));
  // 글쇠: 숫자는 물감, 지우개 글쇠는 마지막 방울 빼기, 엔터는 큰 단추
  const by = how => { document.documentElement.dataset.by = how; };   // 손으로 누를 때는 초점 테두리를 그리지 않는다
  document.addEventListener('keydown', e => {
    by('keys'); MG.sound.wake(); if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (/^[1-5]$/.test(e.key) && game.pool()[e.key - 1] !== undefined) game.add(game.pool()[e.key - 1]);
    else if (e.key === 'Backspace' && game.step === 'mix') { e.preventDefault(); game.lift(game.count - 1); }
    else if (e.key === 'Enter' && e.target === document.body && !e.repeat) game.next();
  });
  document.addEventListener('pointerdown', () => { by('hand'); MG.sound.wake(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? game.hide() : game.back()));
  setInterval(() => { if (!document.hidden && !document.querySelector('dialog[open]')) game.back(); }, 20000);
  // 누르고 있는 동안 원래 색을 보여 준다. 글쇠나 화면 낭독기로는 누를 때마다 바뀐다.
  // 톡 눌러도 알아볼 수 있게 0.9초는 보여 준다.
  let held = false, since = 0, letGo = 0; const peek = $('peek'), show = v => { clearTimeout(letGo); if (v !== held && (!v || game.step === 'done')) { held = v; peek.setAttribute('aria-pressed', v); if (game.step === 'done') game.peek(v); } };
  peek.addEventListener('pointerdown', () => { since = performance.now(); show(true); });
  for (const name of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) peek.addEventListener(name, () => { if (held) { clearTimeout(letGo); letGo = setTimeout(() => show(false), Math.max(0, 900 - (performance.now() - since))); } });
  peek.addEventListener('click', e => { if (e.detail === 0) show(!held); }); peek.addEventListener('contextmenu', e => e.preventDefault());

  // ── 카드와 글 ──
  let file = null;
  const card = again => {
    const page = game.page, rec = page.day && MG.dayOf(page.day), made = MG.card(page, game.mine, game.both), url = made.toDataURL('image/png'), name = `mulgam-${page.day || page.no || 'pair'}.png`;
    if (again && $('card-img').src === url) return;   // 글꼴이 처음부터 와 있었으면 바꿀 것이 없다
    $('card-img').src = url; $('card-img').alt = `${MG.PICS[page.id].day} 그림일기 카드`; $('card-save').href = url; $('card-save').download = name;
    document.querySelector('.weather').hidden = !rec; document.querySelectorAll('[data-sky]').forEach(b => b.setAttribute('aria-pressed', Boolean(rec) && rec.날씨 === Number(b.dataset.sky)));
    file = null; $('card-share').hidden = true;
    try { // 그림 파일을 보낼 수 있는 기기에서만 단추를 보인다
      const raw = atob(url.split(',')[1]), bytes = Uint8Array.from(raw, ch => ch.charCodeAt(0)), png = new File([bytes], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [png] })) { file = png; $('card-share').hidden = false; }
    } catch (e) { /* 저장 단추와 길게 누르기는 그대로 쓸 수 있다 */ }
    if (!again) MG.font(made.words, () => { if ($('dlg-card').open && game.page === page) card(true); });
  };
  on('make-card', () => { card(); $('card-note').textContent = '저장이 안 되면 그림을 길게 눌러 저장해 주세요.'; open('dlg-card'); });
  on('card-save', () => tell('card-note', '저장을 시작했어요. 사진첩이나 파일 앱에 없으면 그림을 길게 눌러 저장해 주세요.'));
  on('card-share', () => { if (file) navigator.share({ files: [file] }).catch(() => {}); });
  document.querySelector('.weather').addEventListener('click', e => { const b = e.target.closest('[data-sky]'); if (b && MG.dayOf(game.page.day)) { MG.keep(game.page, { 날씨: Number(b.dataset.sky) }); card(); game.dated(); } });
  on('make-letter', () => { MG.tell(game.page, game.mine); $('letter').value = MG.letter(game.page, game.mine); $('letter-share').hidden = !navigator.share; $('letter-note').textContent = '정답은 적혀 있지 않으니 마음 놓고 보내세요.'; $('letter-ask').hidden = !MG.canSave; open('dlg-letter'); $('letter').style.height = 'auto'; $('letter').style.height = $('letter').scrollHeight + 4 + 'px'; });
  on('letter', () => $('letter').select());
  on('letter-copy', () => {
    const box = $('letter'); let ok = false; box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, box.value.length);
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    tell('letter-note', ok ? '복사했어요. 대화방에 붙여 넣으세요.' : '글을 모두 골라 두었어요. 길게 눌러 복사해 주세요.');
  });
  on('letter-share', () => navigator.share({ text: $('letter').value }).catch(() => {}));

  // ── 일기장 ──
  const tab = name => { document.querySelectorAll('[data-tab]').forEach(b => { const mine = b.dataset.tab === name; b.setAttribute('aria-pressed', mine); $('tab-' + b.dataset.tab).hidden = !mine; }); ({ days, dex, eye })[name](); $('dlg-log').scrollTop = 0; };
  const oldPage = key => { const day = key.slice(4), rec = MG.dayOf(day); return rec && rec.답.length === 5 ? { page: { ...MG.dayPage(day, Boolean(rec.수묵)), ink: Boolean(rec.수묵), old: true }, mine: rec.답.map(MG.count) } : null; };
  let shown = 0;
  const days = () => { shown = 0; $('tab-days').replaceChildren(); more(); };
  const more = () => {
    const box = $('tab-days'), keys = MG.keys('day:').filter(k => /^day:\d{4}-\d\d-\d\d$/.test(k) && k.slice(4) <= MG.day()).sort().reverse(); box.querySelectorAll('.more').forEach(b => b.remove());
    let n = 0;
    while (shown < keys.length && n < 12) {
      const it = oldPage(keys[shown++]); if (!it) continue; n++;
      const b = make('button', 'day'), c = make('canvas'); b.type = 'button'; b.append(c, make('b', '', MG.PICS[it.page.id].day), make('span', '', `${it.page.day.slice(2).replace(/-/g, '. ')} · ${MG.score(it.page.rounds, it.mine)}/20`));
      b.onclick = () => { $('dlg-log').close(); game.view(it.page.day === MG.day() ? { ...it.page, old: false } : it.page, it.mine); }; box.append(b); MG.thumb(c, it.page.id, MG.tint(it.page, it.mine), 170);
    }
    if (!box.children.length) box.append(make('p', 'empty', '아직 쓴 일기가 없어요. 오늘 그림을 칠하면 여기에 모여요.'));
    if (shown < keys.length) { const b = make('button', 'button more', '더 보기'); b.type = 'button'; b.style.gridColumn = '1 / -1'; b.onclick = more; box.append(b); }
  };
  const dex = () => {
    const got = MG.read('dex') || {}; let found = 0;
    const list = MG.PICS.map(pic => {
      const box = make('details', 'dex'), sum = make('summary', '', pic.day), parts = pic.parts.map((r, i) => ({ r, have: r.alts.filter(a => Array.isArray(got[`${pic.id}-${i}`]) && got[`${pic.id}-${i}`].includes(a.name)) }));
      const n = parts.reduce((s, v) => s + v.have.length, 0); found += n; sum.append(make('span', '', n ? `${n}개` : '')); box.append(sum);
      for (const { r, have } of parts) {
        const chips = make('div', 'chips'); have.forEach(a => { const c = make('span', 'chip'), i = make('i'); i.style.setProperty('--dye', a.css); c.append(i, a.name); chips.append(c); });
        if (have.length < r.alts.length) chips.append(make('span', 'chip none', `아직 못 찾은 것 ${r.alts.length - have.length}`)); box.append(make('h3', '', r.name), chips);
      }
      return { box, n };
    });
    list.sort((a, b) => b.n - a.n); if (list[0].n) list[0].box.open = true;
    const goal = [5, 10, 20, 40, 70, 100, 150, 200, 300, 400, 500, 600, 700, 800].find(v => v > found);
    $('tab-dex').replaceChildren(make('p', 'line', `${found ? `지금까지 ${found}개` : '아직 없어요'}${goal ? `, 다음 목표는 ${goal}개` : ''}`), make('p', 'note', '색이 크게 달라져서 엉뚱한 것이 되면 그 이름이 여기에 모여요. ‘보라색 외투’처럼 아직 외투인 것은 모으지 않아요.'), ...list.map(v => v.box));
  };
  const eye = () => {
    MG.tell(game.step === 'done' && !game.page.pair ? game.page : null, game.mine);
    const h = MG.habit(), ready = h.n >= 10, box = [], bars = make('div', 'bars');
    $('eye-note').hidden = !ready; $('eye-help').hidden = !ready || !MG.canSave;   // 저장이 안 되면 피클이 읽을 것도 없으니 부탁 단추를 감춘다
    if (!ready) box.push(make('p', 'empty', `색을 열 번 섞으면 눈 성적표가 나와요. 지금까지 ${h.n}번 섞었어요.`));
    else {
      box.push(make('p', 'line', h.good && h.good.name !== h.bad.name ? `${MG.josa(h.good.name, '는')} 잘 맞히고, ${MG.josa(h.bad.name, '는')} 자주 틀려요` : '색마다 골고루 해 보면 잘하는 색이 보여요'));
      h.rows.sort((a, b) => b.hit - a.hit).forEach(r => { const p = make('p'), i = make('i'); i.style.setProperty('--fill', Math.round(r.hit * 100) + '%'); p.append(r.name, i, make('b', '', Math.round(r.hit * 100) + '%')); bars.append(p); });
      box.push(bars, make('p', 'note', `${h.n}번 섞은 결과예요. 막대는 맞힌 방울의 비율이에요. ${MG.boostText(h.boost)}${h.boost > 2 ? ': 원래보다 선명하게 칠하는 편이에요.' : h.boost !== null && h.boost < -2 ? ': 원래보다 흐리게 칠하는 편이에요.' : ''}`));
    }
    $('eye-body').replaceChildren(...box);
  };
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); });
  on('go-log', () => { open('dlg-log'); tab(game.seen() ? 'dex' : 'days'); });

  sync(); MG.stage.attach($('stage')); game.home();
})();
