/* 오목 클래식: 판 그리기·입력·시계·시트·복기·누름 처리. app-core.js 다음에 읽는다 */
/* 그리기 */
function renderPlayers() {
	const rate = getRate().rating;
	$('players').innerHTML = [1, 2].map(c => {
		const human = c === live.me, score = human ? rate : Rating.AI_RATING[live.level], k = live.clock;
		let time = '';
		if (k) {
			const left = Math.ceil(c === 1 ? k.b : k.w), per = c === 1 ? k.pb : k.pw;
			time = `<span${left > 30 || (!left && k.byo > 10) ? '' : ' class="low"'}>${left ? `${left / 60 | 0}:${p2(left % 60)}` : per ? `${Math.ceil(k.byo)}초×${per}` : '0:00'}</span>`;
		}
		const [name, sub] = !vsAI() ? [COLOR[c], c === 1 ? '먼저 둠, 금수 있음' : '나중에 둠'] : [human ? '나' : 'AI ' + LEVEL[live.level], `${human ? '연습 ' : ''}${rankName(score)}, ${comma(score)}`];
		return `<div class="player${game.turn === c && phase !== 'over' ? ' turn' : ''}"><i class="${stoneClass(c)}"></i>${pair(name + time, sub)}</div>`;
	}).join('');
}
function message() {
	const name = sel >= 0 ? Renju.toName(sel) : '', ban = selBan();
	if (phase === 'over') return [endingText(game.winner, game.reason), '', 'good'];
	if (phase === 'think') return [`<span class="busy">AI ${LEVEL[live.level]}이 생각하고 있어요</span>`, ''];
	if (tipping) return ['<span class="busy">힌트를 찾고 있어요</span>', '기다리지 않고 바로 두어도 됩니다.'];
	if (notice) return notice;
	if (ban) return [ban[0], name + ban[1] + (lethal() ? ' 공식전 규칙이라 두면 져요.' : ' 흑은 둘 수 없어요.'), 'bad'];
	if (sel >= 0) return onlyCenter() ? ['첫 수는 한가운데에 둬요', '한 번 더 누르거나 아래 버튼을 누르세요.'] : tip ? ['힌트, ' + name, tip.text] : [name + '에 둘까요?', '한 번 더 누르거나 아래 버튼을 누르세요.'];
	if (tip) return ['힌트', `${tip.text}예요. 모르겠으면 '자리 보기'를 누르세요.`];
	return [!vsAI() ? COLOR[game.turn] + ' 차례' : '내 차례', (game.moves.length && vsAI() ? `AI가 ${Renju.toName(last(game.moves))}에 두었어요. ` : '') + '놓을 자리를 눌러 주세요.'];
}
function render(fresh) {
	if (!game) return;
	const { board, moves } = game, turn = phase === 'turn', ban = turn && selBan(), end = last(moves);
	const showBans = turn && game.turn === 1 && (S.view.ban ?? (!vsAI() || live.level < 3));
	draw(boardEl, board, {
		moves, numbers: S.view.numbers, last: end, fresh, won: game.reason === 'five' && Renju.winLine(board, end), color: game.turn,
		bans: showBans ? Renju.forbiddenList(board) : ban ? [sel] : [], why: ban && whyLines(board, sel), hint: tip && sel === tip.move ? sel : -1, ghost: !turn || ban ? -1 : sel >= 0 ? sel : hover
	});
	$('ply').textContent = moves.length ? moves.length + '수째' : '첫 수';
	$('opening').textContent = OmokAI.openingName(moves) || (live.open === 'center' ? '천원 시작' : '자유 시작');
	renderPlayers();
	const [title, desc, cls = ''] = message();
	$('say').innerHTML = `<b>${title}</b>${desc}`;
	$('say').className = 'say ' + cls;
	const [text, look] = phase === 'over' ? ['결과 보기', 'primary'] : phase === 'think' ? ['생각하는 중', ''] : ban ? (lethal() ? ['두면 흑 패배', 'danger'] : ['둘 수 없는 자리', '']) :
		sel >= 0 ? ['여기에 두기', 'primary'] : tip ? ['자리 보기', 'primary'] : ['자리 고르기', ''];
	if (phase !== 'placing') Object.assign($('place'), { textContent: text, className: 'btn ' + look, disabled: !look });
	all('[data-dir]').forEach(b => { b.disabled = !turn; });
	const left = n => live.rated ? '점수전' : n < 0 ? '제한 없음' : n ? n + '회 남음' : '남지 않음';
	const tool = (act, on, note) => { const b = find(`.tools [data-act="${act}"]`); b.disabled = !on; b.lastChild.textContent = note; };
	tool('undo', canUndo(), left(live.undo)); tool('hint', canHint(), !vsAI() ? '둘이 두기' : left(live.hint));
	tool('zoom', phase !== 'over', zoomed ? '끄기' : '크게 보기'); tool('resign', phase !== 'over', '확인 후');
}

/* 확대 */
function panTo(x, y) {
	const v = $('viewport');
	pan = [clamp(x, v.clientWidth - 676, 0), clamp(y, v.clientHeight - 683, 0)];
	v.firstElementChild.style.transform = `translate(${pan[0]}px,${pan[1]}px)`;
}
const centerOn = i => panTo($('viewport').clientWidth / 2 - 38 - i % 15 * 44, $('viewport').clientHeight / 2 - 38 - (i / 15 | 0) * 44);
function setZoom(on) {
	const v = $('viewport');
	zoomed = on;
	v.className = on ? 'zoomed' : '';
	v.firstElementChild.style.transform = '';
	if (on) centerOn(sel >= 0 ? sel : game.moves.length ? last(game.moves) : CENTER);
}

/* 판 누르기: 대면 미리보기, 다시 누르면 둔다. 마우스는 바로 둔다 */
let press = null;
function pointAt(e) {
	const r = boardEl.getBoundingClientRect(), c = r.width / 15, x = (e.clientX - r.left) / c - 0.5, y = (e.clientY - r.top) / c - 0.5, cx = Math.round(x), cy = Math.round(y);
	return cx >= 0 && cx < 15 && cy >= 0 && cy < 15 && Math.hypot(x - cx, y - cy) <= 0.7 ? cy * 15 + cx : -1;
}
on(boardEl, 'pointerdown', e => {
	if (e.button || press) return;
	const i = pointAt(e), mouse = e.pointerType === 'mouse';
	press = { i, mouse, x: e.clientX, y: e.clientY, pan, ready: i >= 0 && i === sel && clock() - selAt > 120 };
	if (!mouse || zoomed) boardEl.setPointerCapture(e.pointerId);
	if (!mouse && !zoomed && !press.ready) pickPoint(i);
});
on(boardEl, 'pointermove', e => {
	const i = pointAt(e);
	if (!press) {
		const h = e.pointerType === 'mouse' && canPlay() && !zoomed && i >= 0 && !game.board[i] ? i : -1;
		if (h !== hover) { hover = h; render(); }
	} else if (zoomed) {
		const dx = e.clientX - press.x, dy = e.clientY - press.y;
		if (press.moved || Math.hypot(dx, dy) > 6) { press.moved = true; panTo(press.pan[0] + dx, press.pan[1] + dy); }
	} else if (!press.mouse && i >= 0 && i !== press.i) { press.i = i; press.ready = false; pickPoint(i); }
});
on(boardEl, 'pointerup', e => {
	const p = press, i = pointAt(e);
	press = null;
	if (!p || p.moved || i < 0) return;
	if (zoomed || p.mouse) { if (!p.ready && i === p.i) pickPoint(i); }
	if (i === sel && (p.ready || (p.mouse && !zoomed) || S.view.fast)) commit();
});
on(boardEl, 'pointercancel', () => { press = null; });
on(boardEl, 'pointerleave', () => { if (hover >= 0) { hover = -1; render(); } });

/* 시계: 화면이 가려지면 멈춘다 */
let ticked = clock();
setInterval(() => {
	const now = clock(), dt = Math.min(1, (now - ticked) / 1000);
	ticked = now;
	if (screen !== 'play' || phase === 'over' || document.hidden) return;
	live.sec += dt;
	const c = live.clock, k = game.turn === 1 ? 'b' : 'w', p = 'p' + k;
	if (!c || phase === 'placing') return;
	if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
	else if ((c.byo -= dt) <= 0) { c.byo = 30; if (--c[p] <= 0) return finish(3 - game.turn, 'time'); }
	renderPlayers();
}, 250);

/* 시트 */
let sheet = null, focusBack = null, draft = null, plan = null, answer = null;
function openSheet(build) {
	if (!sheet) focusBack = document.activeElement;
	sheet = build;
	$('sheet').innerHTML = build();
	$('sheet').scrollTop = 0;
	$('sheet-root').hidden = false;
	$('sheet').focus({ preventScroll: true });
}
function redrawSheet() {
	const box = $('sheet'), top = box.scrollTop, key = document.activeElement.dataset.key;
	box.innerHTML = sheet();
	box.scrollTop = top;
	const same = key && box.querySelector(`[data-key="${key}"]`);
	if (same) same.focus({ preventScroll: true });
}
function closeSheet() {
	sheet = null;
	$('sheet-root').hidden = true;
	if (focusBack && focusBack.isConnected) focusBack.focus({ preventScroll: true });
}
const sheetHead = title => `<div class="sheet-head"><h2 id="sheet-title">${title}</h2><button class="icon-btn" data-act="close" aria-label="닫기">${icon('close')}</button></div>`;
const seg = (act, name, current, options) => `<div class="seg" role="group">${options.map(([v, t]) => `<button data-act="${act}" data-key="${name}:${v}" aria-pressed="${current === v}">${t}</button>`).join('')}</div>`;
const field = (label, body, help) => `<div class="field"><b>${label}</b>${body}${help ? `<p class="helper">${help}</p>` : ''}</div>`;
const pairs = (a, b) => `<div class="pairs">${a}${b}</div>`;
const keyValue = key => { const [name, v] = key.split(':'); return [name, attempt(() => JSON.parse(v), v)]; };
function ask(title, body, label, yes, look = 'danger') {
	answer = yes;
	openSheet(() => `${sheetHead(title)}<p class="lead">${body}</p>${pairs(button('close', '취소'), button('yes', label, look))}`);
}
function setupSheet() {
	const d = draft, ai = d.mode === 'ai', now = readNow(), set = (name, options) => seg('draft', name, d[name], options);
	return sheetHead(ai ? '대국 준비' : '둘이 번갈아 두기') + (ai ?
		field('종류', set('kind', [['practice', '연습'], ['rated', '점수전']]), d.kind === 'rated' ? '연습 급수가 오르내려요. 무르기와 힌트는 없어요.' : '점수에 넣지 않고, 무르기와 힌트를 쓸 수 있어요.') +
		field('난이도', set('level', LV.map(l => [l, LEVEL[l]]))) +
		field('내 색', set('color', [['black', '흑'], ['white', '백'], ['alt', '번갈아']]), { black: '먼저 둡니다. 3·3, 4·4, 장목은 둘 수 없어요.', white: '나중에 둡니다. 금수가 없어요.', alt: `판마다 바꿔 잡아요. 이번에는 ${COLOR[S.last.altNext]}이에요.` }[d.color]) :
		'<p class="lead">한 기기로 번갈아 둡니다. 점수에는 들어가지 않아요.</p>') +
		(d.more ? field('시작', set('open', [['center', '천원'], ['free', '자유']]), d.open === 'center' ? '흑의 첫 수를 한가운데(H8)에 둡니다.' : '첫 수도 아무 곳에나 둡니다.') +
			field('시간', set('time', [['none', '없음'], ['5min', '5분 · 초읽기']]), d.time === '5min' ? '각자 5분, 그다음 30초 초읽기 3회예요.' : '') :
			row('draft', 'data-key="more:true"', `<span class="two"><span>시작과 시간</span></span><span class="side">${d.open === 'center' ? '천원' : '자유'}, ${d.time === '5min' ? '5분 · 초읽기' : '시간 제한 없음'}</span>`, 'slim')) +
		(now ? `<p class="helper">두던 대국(${rivalText(now.meta)}, ${now.game.moves.length}수째)은 지워져요.</p>` : '') + button('start', '대국 시작', 'primary block gap');
}
const toggle = (name, title, desc, on) => `<button class="row" role="switch" data-act="option" data-key="${name}:${!on}" aria-checked="${on}">${pair(title, desc)}<span class="switch"></span></button>`;
function settingsSheet() {
	const times = [[0, '0회'], [3, '3회'], [-1, '제한 없음']], { fast, numbers, ban, theme } = S.view, { on, vol } = S.sound;
	return sheetHead('설정') + list([toggle('fast', '바로 두기', '미리보기 없이 손을 떼면 바로 놓아요', fast), toggle('official', '공식전처럼 두기', '흑이 금수에 두면 그 자리에서 집니다', S.rule.official),
		toggle('numbers', '수순 번호', '돌 위에 몇 수째인지 표시해요', numbers), toggle('on', '소리', '돌 놓는 소리. 나지 않는 기기도 있어요', on)]) +
		(on ? `<input type="range" id="volume" min="5" max="100" step="5" value="${pct(vol)}" aria-label="소리 크기">` : '') +
		field('금수 표시', seg('option', 'ban', ban, [[null, '자동'], [true, '항상'], [false, '끄기']]),
			{ null: '입문과 초급, 둘이 두기에서만 ×로 알려 줘요.', true: '흑 차례마다 금수 자리에 ×를 그려요.', false: '금수 자리를 눌렀을 때만 이유를 보여 줘요.' }[ban]) +
		field('화면', seg('option', 'theme', theme, [['system', '기기 설정'], ['light', '밝게'], ['dark', '어둡게']])) +
		field('연습에서 무르기', seg('option', 'undo', S.rule.undo, times)) + field('연습에서 힌트', seg('option', 'hint', S.rule.hint, times), '무르기와 힌트 횟수는 다음 대국부터 바뀌어요.') +
		field('기록', pairs(button('backup', '백업하기'), button('restore', '복원하기'))) + button('wipe', '전체 기록 지우기', 'quiet block gap');
}
function applySettings() {
	applyTheme();
	if (game) { game.onForbidden = forbidRule(); render(); }
}
function setOption(key) {
	const [name, v] = keyValue(key), area = { official: 'rule', undo: 'rule', hint: 'rule', on: 'sound' }[name] || 'view';
	S[area][name] = v;
	saveSetting(area); applySettings(); redrawSheet();
}
function resultSheet() {
	const o = outcome, ai = vsAI(), recent = ai ? stats(live.level).recent.slice(-3) : '', step = recent === 'WWW' && live.level < 5 ? 1 : recent === 'LLL' && live.level > 1 ? -1 : 0;
	const title = !o.winner ? '무승부' : !ai ? COLOR[o.winner] + ' 승리' : o.result === 'W' ? '이겼어요' : '졌어요', to = live.level + step;
	const note = { 'too-short': '10수 전에 끝난 판은 점수에 넣지 않아요.', 'too-easy': '400점 넘게 낮은 AI에게 이긴 판은 점수가 오르지 않아요.', assist: '힌트나 무르기를 쓴 판은 점수에 넣지 않아요.' }[o.note];
	return sheetHead('대국 결과') + `<div class="result"><span class="seal big ${ai || !o.winner ? o.result : ''}">${!o.winner ? '무' : ai && o.result === 'L' ? '패' : '승'}</span>
			<div><h3>${title}</h3><p class="cap">${endingText(o.winner, o.reason)}, ${rivalText(live)}, ${game.moves.length}수</p></div></div>` +
		(live.rated ? `<div class="card box"><div class="sec-head"><b class="delta ${o.delta < 0 ? 'L' : ''}">${o.delta > 0 ? '+' : ''}${o.delta}</b><span class="side">${rankName(o.before) === rankName(o.rating) ? `${comma(o.before)} → ${comma(o.rating)}` : `${rankName(o.before)} → ${rankName(o.rating)}`}</span></div>
			${rankBar(o.rating, o.games < Rating.PLACEMENT ? ` · 배치 ${o.games}/10` : '')}${note ? `<p class="helper">${note}</p>` : ''}</div>` : '') +
		(step ? `<p class="helper">${LEVEL[live.level]}에게 3판 연속 ${step > 0 ? '이겼어요. 한 단계 올려 볼까요?' : '졌어요. 한 단계 내려 볼까요?'}</p>` : '') +
		button('again', step ? LEVEL[to] + '과 두기' : ai ? `한 판 더, 이번에는 ${COLOR[3 - live.me]}` : '한 판 더', 'primary block gap', `data-level="${to}"`) + pairs(button('review-live', '복기하기'), button('home', '홈으로'));
}

/* 백업과 복원 */
const backupSheet = () => {
	const text = JSON.stringify({ app: 'omok', v: 1, at: stamp(), data: Object.fromEntries(store.keys().map(k => [k, store.get(k, attempt(() => localStorage.getItem('om:' + k)))])) });
	return `${sheetHead('백업')}<p class="lead">기보 ${store.games().length}판과 설정을 글 하나로 묶었어요. 복사해서 메모 앱에 붙여 두세요.</p>
		<textarea id="backup" readonly>${esc(text)}</textarea>${pairs(button('copy', '복사하기', 'primary'), button('restore', '복원하기'))}`;
};
const restoreSheet = () => `${sheetHead('복원')}<p class="lead">백업한 글을 붙여 넣으세요. 지금 기보는 그대로 두고, 없는 것만 더해요.</p>
	<textarea id="restore" placeholder="여기에 붙여 넣기" spellcheck="false"></textarea><p class="helper low" id="restore-note" role="status"></p>${button('check', '검사하기', 'primary block gap')}`;
function checkBackup() {
	const b = attempt(() => JSON.parse($('restore').value.trim())), data = b && b.app === 'omok' && b.data;
	if (!data) { $('restore-note').textContent = '백업 글이 아니거나 일부가 빠졌어요. 전체를 붙여 넣어 주세요.'; return; }
	const games = Object.entries(data).filter(([k]) => k.startsWith('g:')), fresh = games.filter(([k]) => !store.get(k)), good = fresh.filter(([k, v]) => /^g:[a-z0-9-]{4,40}$/i.test(k) && validRecord(v));
	plan = { games: good, data };
	ask('백업을 복원할까요?', `새 기보 ${good.length}판을 더해요. 이미 있는 ${games.length - fresh.length}판은 그대로 두고, 읽을 수 없는 ${fresh.length - good.length}판은 뺍니다. 점수는 판수가 많은 쪽을 남겨요.`, '복원하기', applyBackup, 'primary');
}
function applyBackup() {
	const { games, data } = plan, r = data.rate;
	store.set('v', 1);
	games.forEach(([k, v]) => { store.set(k, v); seen.delete(k); });
	LV.forEach(l => { const t = data['st:' + l]; if (/^[WDL]{1,200}$/.test(t) && t.length > stats(l).games) store.set('st:' + l, t); });
	if (r && Number.isFinite(r.rating) && r.games > getRate().games) store.set('rate', { v: 1, rating: r.rating, games: r.games, peak: r.peak || r.rating, log: String(r.log || '').replace(/[^\d ]/g, '') });
	for (const k in FIX) if (data['set:' + k]) { S[k] = FIX[k](data['set:' + k]); saveSetting(k); }
	applySettings(); renderTab();
	toast(`기보 ${games.length}판을 복원했어요.`);
}
function wipe() {
	halt();
	store.keys().forEach(store.del);
	seen.clear(); loadSettings(); applyTheme();
	phase = 'over'; game = live = null;
	show('home');
	toast('모든 기록과 설정을 지웠어요.');
}

/* 복기. rates[k]: k수까지 둔 국면의 흑 승률, best[k]: 추천 수 */
let review = null;
function openReview(meta, from) {
	const moves = Renju.parse(meta.rec), boards = [new Int8Array(225)], winner = winnerOf(meta), n = moves.length;
	moves.forEach((m, k) => { const b = boards[k].slice(); b[m] = k % 2 ? 2 : 1; boards.push(b); });
	review = { meta, from, moves, boards, n, k: n, spot: null, spots: [], rates: [...Array(n).fill(null), winner ? 2 - winner : 0.5], best: [], ready: false, done: 0 };
	show('review');
	$('review-sub').textContent = `${String(meta.at || '').slice(0, 10)} · ${rivalText(meta)} · ${endingText(winner, meta.reason)}`;
	$('slider').max = n;
	renderReview(); fit(); analyzeAll(review);
}
async function analyzeAll(r) { // 끝에서 앞으로 읽는 쪽이 정확하다
	const read = async (k, time) => {
		const a = await OmokAI.analyze(r.boards[k], k % 2 ? 2 : 1, time);
		if (review !== r || !a) return false;
		r.rates[k] = k % 2 ? 1 - a.rate : a.rate;
		r.best[k] = a.best;
		return true;
	};
	const drop = k => (r.rates[k] - r.rates[k + 1]) * (k % 2 ? -1 : 1);
	for (let k = r.n - 1; k >= 0; k--) {
		if (!await read(k, 80)) return;
		r.done++;
		drawGraph();
	}
	const doubts = [...r.moves.keys()].slice(0, -1).filter(k => drop(k) >= 0.05).sort((a, b) => drop(b) - drop(a)).slice(0, 8);
	for (const k of doubts) { // 승부처 후보는 더 오래 읽어 확인한다
		if (!await read(k + 1, 300) || !await read(k, 300)) return;
		drawGraph();
	}
	r.spots = doubts.filter(k => drop(k) >= 0.15 && r.best[k] >= 0 && r.best[k] !== r.moves[k]).sort((a, b) => drop(b) - drop(a)).slice(0, 3).sort((a, b) => a - b)
		.map(k => ({ k: k + 1, best: r.best[k], before: k % 2 ? 1 - r.rates[k] : r.rates[k], after: k % 2 ? 1 - r.rates[k + 1] : r.rates[k + 1] }));
	r.ready = true;
	renderReview();
}
function drawGraph() {
	const r = review, now = r.rates[r.k], from = r.n - r.done, x = k => (22 + k / Math.max(1, r.n) * 310).toFixed(1), y = k => (8 + (1 - r.rates[k]) * 92).toFixed(1);
	const line = r.rates.map((_, k) => `${x(k)} ${y(k)}`).slice(from).join('L');
	$('graph').innerHTML = '<path d="M22 54h310" stroke="var(--line-strong)" stroke-dasharray="3 4"/><path d="M22 8v92h310" fill="none" stroke="var(--line)"/><text x="4" y="17">흑</text><text x="4" y="101">백</text>' +
		`<path d="M${x(from)} 100L${line}L${x(r.n)} 100Z" fill="var(--pine)" opacity=".12"/><path d="M${line}" fill="none" stroke="var(--pine)" stroke-width="2" stroke-linejoin="round"/><path d="M${x(r.k)} 4v98" stroke="var(--ink-3)"/>` +
		(now === null ? '' : `<circle cx="${x(r.k)}" cy="${y(r.k)}" r="4" fill="var(--ink)" stroke="var(--surface)" stroke-width="1.5"/>`) +
		r.spots.map((s, i) => `<circle cx="${x(s.k)}" cy="${y(s.k)}" r="8" fill="var(--cinnabar)"/><text class="pin" x="${x(s.k)}" y="${+y(s.k) + 3.6}">${i + 1}</text>`).join('');
	$('graph-now').textContent = now === null ? '승률 계산 중' : r.k === r.n ? endingText(winnerOf(r.meta), r.meta.reason) : now >= 0.5 ? `흑 우세 ${pct(now)}%` : `백 우세 ${pct(1 - now)}%`;
	$('graph-note').textContent = !r.ready ? (r.done < r.n ? `계산 중 ${r.done}/${r.n}` : '승부처 확인 중') : r.k ? moveText(r.k) : '시작';
}
const moveText = k => `${k}수 ${COLOR[k % 2 ? 1 : 2]} ${Renju.toName(review.moves[k - 1])}`;
function renderReview() {
	const r = review, s = r.spot, m = r.k ? r.moves[r.k - 1] : -1, best = s ? s.best : -1;
	draw(reviewEl, r.boards[r.k], { moves: r.moves, numbers: true, last: m, ghost: best, hint: best, color: r.k % 2 ? 1 : 2, won: r.k === r.n && r.meta.reason === 'five' && Renju.winLine(r.boards[r.k], m) });
	$('slider').value = r.k;
	all('[data-act="step"]').forEach(b => { b.disabled = r.k === (b.dataset.by > 0 ? r.n : 0); });
	$('spots').innerHTML = r.spots.map((p, i) => `<button class="row spot" data-act="spot" data-k="${i}" aria-pressed="${s === p}"><i>${i + 1}</i><span>${moveText(p.k)}${s === p ? `, 추천은 ${Renju.toName(p.best)}` : ''}</span><b>${pct(p.before)}% → ${pct(p.after)}%</b></button>`).join('') ||
		`<p class="helper">${r.ready ? '크게 기울어진 수가 없는 대국이었어요.' : '승률을 계산하고 있어요. 그동안 수순을 넘겨 보세요.'}</p>`;
	$('replay').textContent = s ? '이 수를 다시 두어 보기' : r.k >= r.n ? '수순을 앞으로 돌리면 이어 둘 수 있어요' : '여기부터 이어 두기';
	$('replay').disabled = !s && r.k >= r.n;
	drawGraph();
}
function goTo(k, s = null) { review.k = clamp(k, 0, review.n); review.spot = s; renderReview(); }
function closeReview() { const to = review.from; review = null; OmokAI.cancel(); show(to); }
function replay() {
	const r = review, open = openRule(r.meta), g = Renju.newGame(open);
	r.moves.slice(0, r.spot ? r.k - 1 : r.k).forEach(m => Renju.play(g, m));
	review = null;
	enter(g, newLive({ level: r.meta.level || 3, me: g.turn, open }));
	toast(`${COLOR[g.turn]}으로 이 장면부터 연습합니다.`);
}

/* 누름과 키보드 */
const ACT = {
	tab: d => show(d.tab), settings: () => openSheet(settingsSheet), close: closeSheet,
	quick: () => startGame(quickSetup()), resume, start: () => { closeSheet(); startGame(draft); },
	setup: d => { draft = { ...S.last, mode: d.mode || 'ai', level: +d.level || S.last.level, kind: d.kind || S.last.kind }; openSheet(setupSheet); },
	draft: d => { const [k, v] = keyValue(d.key); draft[k] = v; redrawSheet(); }, option: d => setOption(d.key),
	leave, undo, hint: askHint, zoom: () => { setZoom(!zoomed); render(); }, home: () => { closeSheet(); leave(); },
	primary() {
		if (phase === 'over') return openSheet(resultSheet);
		if (!tip || sel >= 0) return commit();
		sel = tip.move; selAt = 0; render();
		if (zoomed) centerOn(sel);
	},
	resign() {
		const c = vsAI() ? live.me : game.turn;
		ask('기권할까요?', `${vsAI() ? '내가' : COLOR[c] + '이'} 진 것으로 기록돼요.`, '기권하기', () => { if (phase !== 'over') finish(3 - c, 'resign'); });
	},
	again(d) { const l = live; closeSheet(); startGame({ ...S.last, mode: l.mode, level: +d.level || S.last.level, kind: l.rated ? 'rated' : 'practice', open: l.open, color: l.me === 1 ? 'white' : 'black' }, S.last.color); },
	yes: () => { closeSheet(); answer(); },
	record: d => openReview(readRecord(d.key), 'records'), 'review-live': () => { closeSheet(); openReview(outcome.log, 'home'); }, 'close-review': closeReview, replay,
	'more-records': () => { shown += 40; renderTab(); }, step: d => goTo(review.k + +d.by), spot: d => { const s = review.spots[d.k]; goTo(s.k, s); },
	backup: () => openSheet(backupSheet), restore: () => openSheet(restoreSheet), check: checkBackup,
	wipe: () => ask('전체 기록을 지울까요?', '기보, 연습 급수, 설정이 모두 지워져요. 되돌릴 수 없어요.', '지우기', wipe),
	copy() {
		const t = $('backup');
		t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
		toast(attempt(() => document.execCommand('copy')) ? '복사했어요.' : '복사하지 못했어요. 글을 길게 눌러 직접 복사해 주세요.');
	}
};
const dirOf = e => { const b = e.target.closest('[data-dir]'); return b && !b.disabled && b.dataset.dir.split(',').map(Number); };
let holding = 0;
on(document, 'click', e => {
	const b = e.target.closest('[data-act]'), dir = !e.detail && dirOf(e);
	if (b && !b.disabled) ACT[b.dataset.act](b.dataset); else if (dir) nudge(dir);
});
on(document, 'pointerdown', e => {
	const dir = dirOf(e), go = delay => { nudge(dir); holding = setTimeout(go, delay, 90); };
	clearTimeout(holding);
	if (dir) go(360); else if (screen === 'play' && sel >= 0 && !e.target.closest('.board-box, .aside, .sheet-root, .top')) unpick();
});
on(document, 'mousedown', e => { if (dirOf(e)) e.preventDefault(); }); // Enter를 가로채지 않게
['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => clearTimeout(holding)));
on(document, 'change', e => {
	if (e.target.dataset.filter) { filter[e.target.dataset.filter] = e.target.value; shown = 40; renderTab(); }
	if (e.target.id === 'volume') { S.sound.vol = e.target.value / 100; saveSetting('sound'); sound('mine'); }
});
$('slider').addEventListener('input', e => goTo(+e.target.value));
$('graph').addEventListener('click', e => { const r = $('graph').getBoundingClientRect(); goTo(Math.round(((e.clientX - r.left) / r.width * 340 - 22) / 310 * review.n)); });
on(document, 'keydown', e => {
	const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
	if (e.key === 'Escape') { if (sheet) closeSheet(); else if (review) closeReview(); else unpick(); }
	else if (sheet || e.target.closest('input, select, textarea')) return;
	else if (arrow && screen === 'play') { e.preventDefault(); nudge(arrow); }
	else if (arrow && review && arrow[0]) goTo(review.k + arrow[0]);
	else if (e.key === 'Enter' && screen === 'play' && !e.target.closest('button')) ACT.primary();
});
on(document, 'visibilitychange', () => { if (document.hidden) saveNow(); }); // 돌아왔을 때 저장하면 다른 기기의 새 기록을 덮는다
addEventListener('resize', () => { if (!TABS[screen]) { fit(); if (zoomed) panTo(...pan); } });
if (darkMode.addEventListener) on(darkMode, 'change', applyTheme);

all('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
loadSettings(); applyTheme(); show('home');
setTimeout(OmokAI.warm, 400); // 첫 수가 늦지 않게 미리 준비한다

