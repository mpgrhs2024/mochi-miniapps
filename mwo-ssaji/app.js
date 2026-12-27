/* 화면 옮기기, 창, 알림, 날짜 바뀜 */
const App = (() => {
  const $ = id => document.getElementById(id), esc = Weigh.esc, dlg = $('sheet');
  const VIEWS = ['weigh', 'shelf', 'book'];
  let view = 'weigh', day = Store.today(), writing = false, tip = 0, from = null;
  // 뒤로 가기는 창, 재기, 앱 밖의 차례로 간다. deep은 재기가 아닌 화면, pushed는 창이 기록에 한 칸 들어 있다는 뜻이다
  let deep = false, pushed = false, own = -1e9;

  const nav = fn => { try { fn(); return true; } catch (e) { return false; } };
  // 앱이 스스로 기록을 되돌린다. 뒤따라 오는 popstate는 own으로 알아보고 넘긴다
  function rewind(n) { if (n) { own = performance.now(); nav(() => history.go(-n)); } }

  function paint(v) {
    if (v !== view) { Weigh.flush(); if (view === 'shelf') Game.show(false); }
    view = v;
    VIEWS.forEach(id => { $(id).hidden = id !== v; });
    document.querySelectorAll('.top nav button').forEach(b => { if (b.dataset.go === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (v === 'weigh') Weigh.render(); else if (v === 'shelf') Game.show(true); else Book.render();
    window.scrollTo(0, 0);
  }
  function go(v) {
    if (v === view) { if (v === 'shelf') Game.show(true, true); return; }
    if (v === 'weigh') { rewind(+deep); deep = false; }
    else if (deep) nav(() => history.replaceState({ v }, '')); else deep = nav(() => history.pushState({ v }, ''));
    paint(v);
  }

  /* 창. 휴대폰의 뒤로 가기로도 닫힌다 */
  function sheet(title, html, opt = {}) {
    const open = dlg.open;
    if (!open) from = document.activeElement;
    writing = !!opt.text; document.body.append($('toast'));
    dlg.innerHTML = `<div class="dhead"><h2 id="sheetTitle" tabindex="-1" autofocus>${esc(title)}</h2><button type="button" id="sheetX" aria-label="닫기"></button></div><div class="dbody">${html}</div>`;
    $('sheetX').addEventListener('click', () => close());
    if (!open) {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      pushed = nav(() => history.pushState({ v: view, w: 1 }, ''));
    }
    $('sheetTitle').focus({ preventScroll: true });
  }
  function shut() {
    if (!dlg.open) return;
    document.body.append($('toast'));
    if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
    dlg.innerHTML = '';
    if (from && from.isConnected && from.focus) from.focus({ preventScroll: true });
  }
  // home이면 창을 닫으면서 재기로 옮긴다
  function close(home) {
    const away = home && view !== 'weigh'; shut();
    rewind(+pushed + (away ? +deep : 0)); pushed = false;
    if (away) { deep = false; paint('weigh'); }
  }

  function toast(text, label, fn) {
    // 창이 열려 있으면 창 안에 띄워야 가리지 않고 누를 수 있다
    const t = $('toast'); clearTimeout(tip); (dlg.open ? dlg : document.body).append(t);
    t.textContent = text;
    if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { t.classList.remove('show'); fn(); }); t.append(b); }
    t.classList.add('show'); tip = setTimeout(() => t.classList.remove('show'), label ? 5000 : 2600);
  }
  const full = () => toast('저장할 자리가 없어서 이 기록은 남지 않아요');

  /* 가격표 하나의 이름과 빼기. 이름 칩은 누르면 바로 붙고, 요즘 쓴 이름이 먼저 나온다 */
  function tagSheet(i) {
    const s = Weigh.state(), set = Store.get('set') || {}, used = (Array.isArray(set.n) ? set.n : []).map(n => Price.clean({ n }).n).filter(Boolean);
    const names = [...new Set([...used, '마트', '편의점', '온라인', '동네 가게'])].slice(0, 6);
    sheet(`${s.name(i)} 가격표`, `<label>이름<input type="text" id="tname" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="${i + 1}번" value="${esc(s.items[i].n)}"></label>
      <div class="chips" id="tchips">${names.map(n => `<button type="button" class="chip">${esc(n)}</button>`).join('')}</div>
      <div class="btns"><button type="button" class="btn" id="tdrop">${s.items.length > 2 ? '빼기' : '비우기'}</button><button type="button" class="btn main" id="tok">됐어요</button></div>`, { text: true });
    const ok = raw => {
      const n = Price.clean({ n: raw }).n; close(); Weigh.rename(i, n);
      if (n && n !== s.items[i].n) Store.set('set', { ...set, n: [n, ...used.filter(o => o !== n)].slice(0, 4) });
    };
    $('tok').addEventListener('click', () => ok($('tname').value));
    $('tname').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok($('tname').value); } });
    $('tchips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) ok(b.textContent); });
    $('tdrop').addEventListener('click', () => { close(); Weigh.drop(i); });
  }

  /* 붙여 넣기: 카톡, 문자, 영수증, 쇼핑몰 글을 통째로 받아 상품을 찾는다 */
  const SAMPLE = '[엄마] [오후 6:12] 마트 세제 2.5L 1+1 23,900원이래\n[나] [오후 6:14] 온라인 세제는 3L 2개 24,900원, 배송비 3,000원';
  function textSheet(raw = '') {
    const clip = Plat.paste();
    sheet('붙여 넣기', `<label>카톡, 문자, 영수증, 쇼핑몰 글<textarea id="ttext" rows="4" placeholder="우유 900ml 2개 5,980원&#10;우유 1L 2,950원"></textarea></label>
      <div id="thelp"><div class="chips">${clip ? '<button type="button" class="chip" id="tclip">복사한 글 넣기</button>' : ''}<button type="button" class="chip" id="tdemo">예시 넣어 보기</button></div>
      <p>통째로 붙이면 상품, 가격, 용량, 행사, 배송비를 찾아 채워요. 사진 속 글자를 복사해 붙이거나 자판의 마이크로 말해도 돼요.</p></div>
      <div class="found" id="tfound" role="status"></div><p id="tsay"></p>
      <div class="btns"><button type="button" class="btn" id="tbook" disabled>수첩에 적기</button><button type="button" class="btn main" id="tput" disabled>견주기</button></div>`, { text: true });
    const box = $('ttext'); let list = [];
    const draw = () => {
      const v = box.value, bill = Read.bill(v); list = Read.all(v, 30);
      const see = Weigh.peek(list.map(r => r.it)), n = list.length;
      $('thelp').hidden = !!v.trim();
      $('tfound').innerHTML = list.map(({ it }, i) => `<div class="sum"><span>${esc(it.n || `${i + 1}번`)}<small>${Book.line(it)}</small></span><b${see[i].win && !bill ? ' class="hit"' : ''}>${see[i].per}</b></div>`).join('');
      $('tsay').textContent = !v.trim() ? '' : !n ? !v.replace(/(?:https?:\/\/|www\.)\S+/gi, '').trim() ? '주소만으로는 값을 알 수 없어요. 상품 이름과 가격이 적힌 글을 붙여 주세요.' : '가격이나 용량을 못 찾았어요. ‘우유 900ml 5,980원’처럼 고쳐 보세요.' : n > 4 ? `${n}개를 찾았어요. 견주기는 앞의 네 개까지예요.` : '';
      $('tput').disabled = !n; $('tput').textContent = n === 1 ? '가격표에 넣기' : '견주기'; $('tbook').disabled = !list.some(r => r.price);
      // 영수증이거나 수첩에서 열었으면 적어 두는 일이, 나머지는 견주는 일이 먼저다
      const note = bill || view === 'book'; $('tbook').classList.toggle('main', note); $('tput').classList.toggle('main', !note);
    };
    box.value = raw; draw();
    box.addEventListener('input', draw);
    // 휴대폰에서 붙여 넣으면 자판을 내려 아래 단추가 보이게 한다
    box.addEventListener('paste', () => { if (matchMedia('(pointer: coarse)').matches) setTimeout(() => box.blur(), 0); });
    const put = v => { box.value = v; draw(); };
    $('tdemo').addEventListener('click', () => put(SAMPLE));
    if (clip) $('tclip').addEventListener('click', () => clip().then(v => { if (!box.isConnected) return; if (v) put(String(v).slice(0, 4000)); else toast('복사해 둔 글이 없어요'); }, () => { if (box.isConnected) { toast('못 가져왔어요. 칸을 길게 눌러 붙여 주세요'); box.focus(); } }));
    $('tput').addEventListener('click', () => { const l = list.map(r => r.it); close(true); Weigh.fill(l); });
    $('tbook').addEventListener('click', () => Book.many(list.filter(r => r.price).map(r => r.it), Read.day(box.value, day), box.value));
    if (!raw) box.focus();
  }

  /* 글 내보내기 */
  const outHTML = '<label>함께 쓸 글<textarea class="copy" id="ctext" readonly></textarea></label><button type="button" class="btn" id="ccopy">글 복사</button>';
  function outText(text) {
    const box = $('ctext'); box.value = text;
    box.addEventListener('focus', () => box.select());
    $('ccopy').addEventListener('click', () => Plat.copy(box, ok => { if (box.isConnected) toast(ok ? '복사했어요' : '글을 길게 눌러 복사해 주세요'); }));
  }
  function textOut(title, text) { sheet(title, outHTML.replace('함께 쓸 글', '보낼 글')); outText(text); }

  /* 그림 한 장 */
  function cardSheet(draw, text, file) {
    let url = draw().toDataURL('image/png');
    sheet('그림 보내기', `<img id="cimg" alt="${esc(text)}" src="${url}"><div class="btns"><a class="btn main" id="csave" download="${file}" href="${url}">그림 저장</a><button type="button" class="btn" id="cshare" hidden>공유하기</button></div>
      <p>저장이 안 되면 그림을 길게 눌러 저장해 주세요.</p>${outHTML}`);
    outText(text);
    const share = () => { const fn = Plat.sharer(url, file, text), b = $('cshare'); if (fn && b) { b.hidden = false; b.onclick = fn; } };
    share();
    $('csave').addEventListener('click', e => { if (Plat.save(url, file)) e.preventDefault(); });
    Card.fonts().then(() => {
      if (!$('cimg')) return;
      const next = draw().toDataURL('image/png');
      if (next !== url) { url = next; $('cimg').src = url; $('csave').href = url; share(); }
    });
  }

  // 날짜가 바뀌었을 때만 다시 그린다
  function turn() {
    const now = Store.today(); if (now === day) return;
    day = now;
    setTimeout(() => { Game.setDay(day); Weigh.setDay(day); if (view === 'book' && !dlg.open) Book.render(); }, 300);
  }
  function fresh() { Weigh.forget(day); Game.reset(day); Book.render(); }

  function start() {
    document.title = APP_NAME; document.querySelector('.top h1').textContent = APP_NAME;
    Weigh.start(day); Game.start(day); Book.start();
    nav(() => history.replaceState({ v: 'weigh' }, ''));
    window.addEventListener('popstate', e => {
      const s = e.state || {}, mine = performance.now() - own < 500; own = -1e9;
      if (mine) return;
      if (dlg.open) { pushed = false; shut(); return; }
      if (s.w) return rewind(1);
      if (VIEWS.includes(s.v)) { deep = s.v !== 'weigh'; if (s.v !== view) paint(s.v); }
    });
    document.querySelector('.top nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    // 바깥을 누르면 닫는다. 글을 쓰는 창과 화면 맨 아래의 탭 자리는 뺀다
    dlg.addEventListener('click', e => {
      if (e.target !== dlg || writing || e.clientY > window.innerHeight - Plat.tab()) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    });
    $('toText').addEventListener('click', () => textSheet());
    $('toCard').addEventListener('click', () => { const s = Weigh.state(); if (s.j.n > 1) cardSheet(() => Card.weigh(s, day), Card.weighText(s), `jinssa_${day}_weigh.png`); });
    document.addEventListener('keydown', e => {
      if (dlg.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if ((view === 'weigh' && Weigh.hard(e)) || (view === 'shelf' && Game.hard(e))) e.preventDefault();
    });
    document.addEventListener('paste', e => {
      if (view === 'shelf' || dlg.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const raw = (e.clipboardData && e.clipboardData.getData('text')) || '', list = Read.all(raw, 5);
      if (!list.length) return;
      e.preventDefault();
      if (list.length > 4 || Read.bill(raw) || view === 'book') textSheet(raw); else { Weigh.fill(list.map(r => r.it)); toast(`${list.length}개를 읽어 넣었어요`); }
    });
    ['focus', 'pageshow'].forEach(n => window.addEventListener(n, turn));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) turn(); });
    setInterval(turn, 20000);
  }

  return { start, go, sheet, close, toast, full, tagSheet, textSheet, textOut, cardSheet, fresh };
})();
Plat.keep(App.start);
