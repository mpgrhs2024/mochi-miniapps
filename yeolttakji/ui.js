'use strict';
// 열딱지 (7/7) 결과, 기록, 카드, 설정 화면을 잇고 앱을 켠다.
TP.ui = (() => {
  const $ = id => document.getElementById(id), blue = '#1F4FBF';
  const media = q => window.matchMedia ? window.matchMedia(q).matches : false;

  // ── 설정 ── 저장된 값이 없으면 기본값으로 보여 주기만 하고 쓰지는 않는다
  const setting = () => ({ 소리: true, 흔들림: !media('(prefers-reduced-motion: reduce)'), 화면색: '자동', ...TP.read('set') });
  const apply = () => {
    const s = setting(), root = document.documentElement;
    TP.sound.set(s.소리); TP.fx.set(s.흔들림); root.classList.toggle('calm', !s.흔들림);
    if (s.화면색 === '자동') root.removeAttribute('data-theme'); else root.dataset.theme = s.화면색 === '어둡게' ? 'dark' : 'light';
    $('btn-sound').setAttribute('aria-pressed', s.소리); $('set-sound').setAttribute('aria-checked', s.소리); $('set-shake').setAttribute('aria-checked', s.흔들림);
    document.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === s.화면색));
  };
  const change = (name, value) => { TP.write('set', { ...setting(), [name]: value }); apply(); };

  // ── 창 ── 하던 판은 잠깐 멈춘다. 아주 옛 기기에서는 showModal 대신 open으로 연다.
  const open = id => { TP.game.pause(); const d = $(id); if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute('open', ''); d.scrollTop = 0; };
  const close = id => { const d = $(id); if (d.close) d.close(); else d.removeAttribute('open'); };
  let answer = null;
  const ask = (title, text, yes, then) => { $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes; answer = then; open('dlg-ask'); };

  const small = (canvas, cells, art, size) => {
    const scale = Math.min(window.devicePixelRatio || 1, 3), g = canvas.getContext('2d');
    canvas.width = size * TP.W * scale; canvas.height = size * TP.H * scale;
    canvas.style.width = size * TP.W + 'px'; canvas.style.height = size * TP.H + 'px';
    g.scale(scale, scale); TP.paint(g, 0, 0, size, cells, art, { on: blue, off: '#E3EBF0' });
  };

  // ── 판 화면과 결과 화면 ──
  const playing = run => {
    $('play').hidden = false; $('over').hidden = true;
    $('mode-day').setAttribute('aria-pressed', run.mode === 'day'); $('mode-free').setAttribute('aria-pressed', run.mode === 'free');
    $('tip').textContent = run.state === 'ready' ? '끌어서 합이 10이 되면 지워져요' : run.mode === 'day' ? '오늘은 모두 같은 판이에요' : '다 지우면 숨은 그림이 나와요';
    $('lost').hidden = TP.canSave;
  };
  let card = null;
  const over = (run, r) => {
    card = { ...r, mode: run.mode, cells: run.cells.slice(), art: run.art };
    $('over-mode').textContent = `${TP.modeText(run.mode)}, ${TP.dayText(run.date)}`;
    $('over-score').textContent = TP.won(r.점수); $('over-new').textContent = r.badge; $('over-new').hidden = !r.badge; $('over-line').textContent = r.line;
    $('over-gone').textContent = `${r.지운칸} / ${TP.N}`; $('over-best').textContent = TP.won(r.best) + '점'; $('over-combo').textContent = '×' + r.콤보;
    $('over-stamp').hidden = !r.올클리어;
    small($('over-mini'), run.cells, run.art, 13);
    $('play').hidden = true; $('over').hidden = false;
    // 급하게 끌던 손가락이 막 나타난 단추를 누르지 않게 0.35초 동안 받지 않는다
    $('over').classList.add('fresh'); setTimeout(() => $('over').classList.remove('fresh'), 350);
    window.scrollTo(0, 0); if (TP.game.byKey()) $('again').focus({ preventScroll: true });
  };

  // ── 결과 카드 ── 먼저 바로 그리고, 글꼴이 늦게 준비되면 한 번 더 그린다
  let file = null, back = false;
  const showCard = r => {
    const name = `ten-puzzle-${r.날짜.replace(/-/g, '')}-${r.점수}.png`;
    const draw = () => {
      const canvas = TP.card(r), url = canvas.toDataURL('image/png');
      $('card-img').src = url; $('card-save').href = url; $('card-save').download = name; $('card-share').hidden = true;
      if (canvas.toBlob && window.File && navigator.canShare) canvas.toBlob(blob => {
        try { file = new File([blob], name, { type: 'image/png' }); $('card-share').hidden = !navigator.canShare({ files: [file] }); } catch (e) { file = null; }
      });
    };
    $('card-img').alt = `열딱지 결과 카드. ${TP.modeText(r.mode)}, ${TP.won(r.점수)}점, 지운 칸 ${r.지운칸} / ${TP.N}, 최대 콤보 ×${r.콤보}`;
    const fonts = document.fonts, face = '400 40px "Jua"', text = '열딱지0123';
    const waiting = fonts && fonts.check && !fonts.check(face, text);
    draw(); open('dlg-card');
    if (waiting) fonts.load(face, text).then(draw).catch(() => {});
  };

  // ── 기록 ── 날짜가 지나도 비지 않게, 달력이 아니라 해 본 날만 최근 순서로 보여 준다
  const log = () => {
    const day = TP.score('best:day'), free = TP.score('best:free'), count = TP.count(), days = TP.keys('day:').map(k => k.slice(4)).sort().reverse().slice(0, 30);
    $('log-day').textContent = day ? TP.won(day.점수) : '–'; $('log-free').textContent = free ? TP.won(free.점수) : '–';
    $('log-count').textContent = count.판 ? `지금까지 ${TP.won(count.판)}판, 올클리어 ${count.올클리어}번` : '';
    $('log-list').textContent = '';
    for (const date of days) {
      const r = TP.score('day:' + date);
      if (!r || !/^\d{4}-\d\d-\d\d$/.test(date) || !Array.isArray(r.자리)) continue;
      const gone = TP.unpack(r.자리), cells = TP.make(TP.daySeed(date)).cells.map((n, i) => gone[i] ? 0 : n), art = TP.artOf('day', date);
      const li = document.createElement('li'), mini = document.createElement('canvas'), text = document.createElement('div'), button = document.createElement('button');
      const line = (tag, value, name) => { const el = document.createElement(tag); el.textContent = value; if (name) el.className = name; text.appendChild(el); };
      small(mini, cells, art, 5); mini.setAttribute('aria-hidden', 'true');
      line('b', TP.dayText(date)); line('span', `${TP.won(r.점수)}점, 지운 칸 ${r.지운칸} / ${TP.N}`); if (r.올클리어) line('em', '올클리어', 'stamp');
      button.className = 'log-card'; button.type = 'button'; button.textContent = '카드'; button.setAttribute('aria-label', TP.dayText(date) + ' 결과 카드 보기');
      button.addEventListener('click', () => { close('dlg-log'); showCard({ ...r, 날짜: date, mode: 'day', cells, art }); back = true; });
      li.append(mini, text, button); $('log-list').appendChild(li);
    }
    $('log-empty').hidden = $('log-list').children.length > 0; $('log-lost').hidden = TP.canSave;
    open('dlg-log');
  };

  // ── 단추 ──
  const on = (id, act) => $(id).addEventListener('click', act);
  const go = mode => {
    const now = TP.game.now();
    if (!TP.game.busy()) return void (now.mode === mode && now.state === 'ready' || TP.game.start(mode));
    if (now.mode === mode) return;
    ask('지금 판을 그만둘까요?', '하던 판은 기록에 남지 않아요.', '그만두기', () => TP.game.start(mode));
  };
  on('mode-day', () => go('day')); on('mode-free', () => go('free'));
  on('again', () => TP.game.start('free'));
  on('same', () => { const now = TP.game.now(); TP.game.start(now.mode, now.seed, now.date); });
  on('make-card', () => showCard(card));
  on('btn-sound', () => { change('소리', !setting().소리); TP.sound.ready(); });
  on('btn-log', log); on('btn-set', () => open('dlg-set'));
  on('log-go', () => { close('dlg-log'); go('day'); });
  on('set-sound', () => change('소리', !setting().소리)); on('set-shake', () => change('흔들림', !setting().흔들림));
  document.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', () => change('화면색', b.dataset.look)));
  on('set-wipe', () => ask('기록을 모두 지울까요?', '최고 점수와 날짜별 기록이 사라지고 되돌릴 수 없어요.', '지우기', () => { TP.forget(['best:day', 'best:free', 'count', 'now', ...TP.keys('day:')]); close('dlg-set'); }));
  on('ask-yes', () => { const act = answer; answer = null; close('dlg-ask'); if (act) act(); });
  // 기록에서 연 카드를 닫으면 보던 기록으로 돌아간다
  $('dlg-card').addEventListener('close', () => { if (back) { back = false; open('dlg-log'); } });
  on('card-share', () => { if (file) navigator.share({ files: [file] }).catch(() => {}); });
  document.addEventListener('click', TP.sound.wake);
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => close(b.dataset.close)));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => {
    const r = d.getBoundingClientRect(); // 창 밖을 눌렀을 때만 닫는다
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) close(d.id);
  }));

  return { playing, over, apply };
})();

// 켜기: 하던 판이 있으면 이어서, 없으면 오늘의 판을, 오늘 것을 이미 했으면 새 자유 판을 편다.
TP.ui.apply();
if (!TP.game.restore()) TP.game.start(TP.read('day:' + TP.today()) ? 'free' : 'day');
