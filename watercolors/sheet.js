/* ⑥-5 시트, 공유 카드, 버튼, 매 프레임. 마지막에 앱을 켠다. */
/* 시트 내용 */
function icon(cv, lv, off) { const s = 56, x = cv.getContext('2d'), big = cv.clientWidth > 60, k = dpr * (big ? 1.4 : 1), r = big ? 23 : 20; cv.width = cv.height = s * k; x.scale(k, k); if (off) drawGhost(x, sprites, lv, s / 2, s / 2 + 2, r, C.paper); else drawFruit(x, sprites, lv, s / 2, s / 2 + 2, r, 0); }
const icons = (el) => { for (const c of all('[data-icon]', el)) icon(c, +c.dataset.icon, c.hasAttribute('data-off')); };
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('on'), 2400); }
const seasonOf = (f) => `${f.season[0]}~${f.season[1]}월`, inSeason = (f) => { const m = +todayKST().slice(5, 7); return m >= f.season[0] && m <= f.season[1]; };
const btn = (cls, act, text, to = '') => `<button class="${cls}" data-do="${act}" data-to="${to}">${text}</button>`;
const sheetBody = {
  'pause-sheet': () => `<h2>잠깐 멈췄어요</h2><p>${mode === 'daily' ? '오늘의 과일' : '클래식'}, ${nf(world.score)}점</p>${btn('main', 'resume', '계속하기')}<div class="two">${btn('sub', 'sheet', '설정', 'settings')}${btn('sub', 'sheet', '그만두기', 'confirm')}</div>`,
  confirm: () => ((state === 'paused' && lastSheet !== 'settings') ? `<h2>이 판을 끝낼까요?</h2><p>지금까지의 ${nf(world.score)}점은 기록에 남아요.</p>${btn('main', 'quit', '끝내고 결과 보기')}${btn('sub" style="margin-top:8px', 'sheet', '계속할래요', 'pause-sheet')}`
    : `<h2>기록을 모두 지울까요?</h2><p>최고 점수, 최근 20판, 도감, 업적이 지워져요. 되돌릴 수 없어요.</p>${btn('main" style="background:var(--danger);color:var(--surface)', 'wipe', '기록 지우기')}${btn('sub" style="margin-top:8px', 'sheet', '그대로 둘래요', 'settings')}`),
  settings: () => { const s = store.set, sw = (k, name, note) => `<div class="opt"><div>${name}<small>${note}</small></div><button class="sw" role="switch" aria-label="${name}" aria-checked="${s[k]}" data-set="${k}"></button></div>`;
    return `<h2>설정</h2>${SOUND.merge ? sw('sound', '효과음', '떨어질 때와 합칠 때') : ''}${navigator.vibrate ? sw('haptic', '진동', '합칠 때 짧게') : ''}${sw('guide', '가이드선', '떨어질 자리를 점선으로')}${sw('calm', '움직임 줄이기', '흔들림과 정지 효과를 꺼요')}
    <div class="opt"><div>화면 색</div><div class="seg">${[['auto', '자동'], ['light', '밝게'], ['dark', '어둡게']].map(([v, n]) => `<button data-theme-set="${v}" aria-pressed="${s.theme === v}">${n}</button>`).join('')}</div></div>
    ${btn('link" style="color:var(--danger)', 'sheet', '기록 지우기', 'confirm')}${btn('sub', state === 'paused' ? 'sheet' : 'close', '닫기', 'pause-sheet')}`; },
  dex: () => `<h2>도감 ${Object.keys(store.dex).length}/11</h2><div class="grid">${FRUITS.map((f) => { const d = store.dex[f.lv], end = f.lv === MAX_LV, when = d ? (inSeason(f) ? '지금 제철' : seasonOf(f)) : f.lv + '단계';
    return `<div class="card ${d ? '' : 'off'} ${d && inSeason(f) ? 'now' : ''} ${end ? 'last' : ''}"><canvas data-icon="${f.lv}" ${d ? '' : 'data-off'}></canvas><div>${d ? f.name : '?'}<small>${when}</small>${end ? `<small>${d ? `모두 ${nf(d.n)}통` : '마지막 과일'}</small>` : ''}</div></div>`; }).join('')}</div>
    <h2>업적 ${Object.keys(store.ach).length}/12</h2>${ACHIEVEMENTS.map((a) => `<div class="ach ${store.ach[a.id] ? 'on' : ''}"><i></i><div><b>${a.name}</b><span>${a.how}</span></div></div>`).join('')}<div class="foot">${btn('sub', 'close', '닫기')}</div>`,
  result: () => { const { run, isBest, prev, newAch } = lastResult, diff = run.score - prev, best = (run.mode === 'daily' ? '오늘 ' : '') + '최고';
    return `<h2>${isBest && prev ? '새 최고 기록이에요' : '그림이 완성됐어요'}</h2><div class="res"><img alt="이번 판의 그림" src="${cardImage(run, 0.35)}"><div><div class="num">${nf(run.score)}</div><span class="badge">${!prev ? '첫 기록' : diff > 0 ? `${best}보다 +${nf(diff)}` : diff ? `${best}까지 ${nf(-diff)}점` : `${best}와 같은 점수`}</span>
    <dl><dt>가장 큰 과일</dt><dd>${FRUITS[run.lv - 1].name}</dd><dt>최대 연쇄</dt><dd>${run.chain}</dd><dt>놓은 과일</dt><dd>${run.drops}알</dd><dt>도감</dt><dd>${Object.keys(store.dex).length}/11</dd></dl></div></div>
    ${newAch.length ? `<p style="margin:6px 0 2px;font-weight:600;color:var(--good)">새 업적: ${newAch.map((id) => ACHIEVEMENTS.find((a) => a.id === id).name).join(', ')}</p>` : ''}
    ${btn('main', 'again', '다시 하기')}<div class="two">${btn('sub', 'save', '그림 저장')}${btn('sub', 'copy', '기록 복사')}</div>`; }, // 마지막 줄(전략 묻기, 처음으로)은 index.html에 적혀 있다
  textsheet: () => `<h2>글을 길게 눌러 복사해 주세요</h2><textarea readonly>${shareText(lastResult.run, APP)}</textarea>${btn('sub', 'sheet', '닫기', 'result')}`,
};
function fillSheet(id) {
  $(id === 'result' ? 'resultBody' : id).innerHTML = sheetBody[id](); icons($(id));
  if (id === 'result') $('ask').hidden = $('askNote').hidden = !lastResult.told; // 기록을 적지 못했으면 묻지 않는다. 피클이 옛 판을 읽게 된다
}

/* 공유 카드 1080×1350 */
function cardImage(run, k = 1) {
  const cv = canvas(1080 * k, 1350 * k), x = cv.getContext('2d'); x.scale(k, k);
  const f = FRUITS[run.lv - 1], [, m, dd] = run.date.split('-').map(Number), sh = layer.width * 1218 / 960; // 종이와 같은 비율로 자른다
  x.fillStyle = '#DCE5E3'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = 'rgba(36,42,58,.10)'; x.fillRect(66, 74, 960, 1218); x.fillStyle = '#FBFAF4'; x.fillRect(60, 60, 960, 1218);
  x.save(); x.beginPath(); x.rect(60, 60, 960, 1218); x.clip(); x.globalCompositeOperation = 'multiply'; // 이번 판에 번진 물감
  x.drawImage(layer, 0, BOARD.floorY * 2 - sh, layer.width, sh, 60, 60, 960, 1218); x.restore();
  x.fillStyle = 'rgba(235,220,164,.92)'; for (const [tx, ty, a] of [[60, 60, -0.72], [1020, 60, 0.72], [60, 1278, 0.72], [1020, 1278, -0.72]]) { x.save(); x.translate(tx, ty); x.rotate(a); x.fillRect(-92, -26, 184, 52); x.restore(); }
  const S = paintFruit(run.lv, 210 / f.r), d = 420 * SPRITE_PAD; x.drawImage(S, 540 - d / 2, 550 - d / 2, d, d); x.save(); x.translate(540, 550); drawFace(x, f, 210, 'happy', 0, false, 0); x.restore();
  x.lineJoin = 'round'; x.strokeStyle = '#FBFAF4'; // 글자마다 종이색 테두리를 두른다
  const say = (text, y, size, face, color, edge) => { type(x, size, face); x.lineWidth = edge; x.strokeText(text, 540, y); x.fillStyle = color; x.fillText(text, 540, y); };
  say(APP, 196, 62, 'Jua', '#242A3A', 14); say(`${m}월 ${dd}일, ${run.mode === 'daily' ? '오늘의 과일' : '클래식'}`, 252, 34, '600', '#4A5266', 10);
  say(nf(run.score), 986, 168, 'Jua', '#242A3A', 18); say(`${f.name}까지, 연쇄 ${run.chain}`, 1056, 40, '600', '#4A5266', 10);
  const R = (i) => 17 + i * 2.6; let cx = 540 - (FRUITS.reduce((n, g, i) => n + 2 * R(i), 0) + 160) / 2; // 진화 바와 같은 줄
  FRUITS.forEach((g, i) => { cx += R(i); if (i < run.lv) drawFruit(x, sprites, g.lv, cx, 1168, R(i), 0); else drawGhost(x, sprites, g.lv, cx, 1168, R(i), '#FBFAF4'); cx += R(i) + 16; });
  return cv.toDataURL('image/png');
}
function saveCard() { // 내려받기가 막히면 길게 눌러 저장하도록 시트의 그림도 원래 크기로 바꾼다
  const url = cardImage(lastResult.run), a = document.createElement('a'); a.href = url; a.download = `mulgam-${lastResult.run.date}.png`; document.body.appendChild(a); a.click(); a.remove();
  $('result').querySelector('img').src = url; toast('저장되지 않으면 그림을 길게 눌러 주세요');
}

/* 넓은 화면의 좌우 판 */
function panels() {
  if (innerWidth < 768) return;
  const n = world.made, row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, key = (a, ...b) => row(a, b.map((c) => `<kbd>${c}</kbd>`).join(' '));
  $('panelL').innerHTML = `<h2>물감 칸</h2><ul>${FRUITS.map((f) => `<li class="${n[f.lv] ? '' : 'off'}"><canvas data-icon="${f.lv}" ${n[f.lv] ? '' : 'data-off'}></canvas>${f.name}<small>${n[f.lv] ? n[f.lv] + '알' : f.lv + '단계'}</small></li>`).join('')}</ul>`; icons($('panelL'));
  $('panelR').innerHTML = `${state === 'title' ? '' : `<h2>이번 판</h2><dl>${row('놓은 과일', world.drops + '알')}${row('합체', world.merges + '번')}${row('최대 연쇄', world.bestCombo)}</dl>`}<h2>키보드</h2><dl>${key('옮기기', '←', '→')}${key('놓기', 'Space')}${key('바꾸기', 'S')}${key('기울이기', 'T')}${key('일시정지', 'P')}${key('닫기', 'Esc')}</dl>`;
}

/* 버튼 */
const DO = { // data-do 이름대로 움직인다
  resume, home, close: closeSheet, save: saveCard, sheet: (to) => openSheet(to), again: () => { closeSheet(); start(); },
  quit: () => { if (world.drops) { closeSheet(); finish(); } else home(); },
  copy: () => { if (copyText(shareText(lastResult.run, APP))) toast('기록을 복사했어요'); else openSheet('textsheet'); },
  wipe: () => { resetAll(); store = loadAll(); dayBest = 0; if (state === 'paused') openSheet('pause-sheet'); else closeSheet(); modeTips(); hud(); toast('기록을 지웠어요'); }, // 하던 판은 남는다
};
document.addEventListener('click', (e) => {
  const at = (q) => e.target.closest(q), d = at('[data-do]'), t = at('[data-set]'), th = at('[data-theme-set]'), m = at('[data-mode]');
  if (d) DO[d.dataset.do](d.dataset.to);
  if (t) { store.set = saveSet({ [t.dataset.set]: !store.set[t.dataset.set] }); t.setAttribute('aria-checked', store.set[t.dataset.set]); }
  if (th) { store.set = saveSet({ theme: th.dataset.themeSet }); for (const o of all('[data-theme-set]')) o.setAttribute('aria-pressed', o === th); applyTheme(); }
  if (m) { mode = m.dataset.mode; for (const o of all('[data-mode]')) o.setAttribute('aria-pressed', o === m); }
});
for (const [id, run] of [['swap', () => act('swap')], ['tilt', () => act('tilt')], ['pause', pause], ['go', () => start()]]) $(id).onclick = (e) => { if (e.detail) $(id).blur(); run(); }; // 누른 버튼에 초점을 남기지 않는다
function applyTheme() { const t = store.set.theme; if (t === 'auto') root.removeAttribute('data-theme'); else root.dataset.theme = t; fit(); }

/* 매 프레임 */
function loop(now) {
  requestAnimationFrame(loop); if (state === 'paused' && now - last < 90) return; // 멈춘 동안은 드물게 그린다
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; clock += dt;
  let alpha = 1;
  if (state === 'play') {
    for (const k of keys) aimX = holdX(world, aimX + (k === 'ArrowLeft' ? -1 : 1) * 260 * dt);
    if (queued !== null && world.t >= world.readyAt) { dropFruit(world, queued); queued = null; }
    alpha = advance(world, dt); if (calm()) world.hitstop = 0; onEvents();
  }
  if (state === 'play' || state === 'ending') hud(dt);
  draw(alpha, dt); if (ui || panLive) drawPans(); if (ui) { ui = false; panels(); }
  if (state === 'ending' && clock - endAt > 1.6) { setState('result'); openSheet('result'); }
}
let sized = 0; const refit = () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(fit); };
addEventListener('resize', refit); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refit);
applyTheme(); setState('title'); hud();
const kept = loadSession(); // 판 도중에 닫혔으면 이어서 한다. 물감 자국은 과일의 자리에 다시 번진다
if (kept) {
  world = kept.world; mode = world.mode; runDate = kept.date; dayBest = (loadDaily(runDate) || { score: 0 }).score; wash(); fx.body.clear();
  for (const b of world.bodies) if (b.lv > 1) { const f = FRUITS[b.lv - 2]; stain(b.x, b.y, f.r * 1.6, f.color.body, artRnd); }
  setState('play'); hud(); drawNext(); pause();
}
requestAnimationFrame(loop);
if (document.fonts) document.fonts.ready.then(refit);
