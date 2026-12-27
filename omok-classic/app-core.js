/* 오목 클래식: 저장·설정·기록 읽기·홈/기보/내 기록 문구·대국 진행. app.js와 같은 전역 스코프를 나눠 쓴다 */
const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q), find = q => all(q)[0];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), pct = r => Math.round(r * 100);
const comma = n => Math.round(n).toLocaleString('ko-KR'), last = a => a.length ? a[a.length - 1] : -1;
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const clock = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)), on = (el, type, fn) => el.addEventListener(type, fn);
const attempt = (fn, fail) => { try { return fn(); } catch (e) { return fail; } };
const LEVEL = OmokAI.LEVELS.map(l => l && l.name), LV = [1, 2, 3, 4, 5], COLOR = ['', '흑', '백'], CENTER = Renju.CENTER;
const rankName = score => Rating.rank(score).name;

/* 저장: om:v, om:now, om:g:{id}, om:rate, om:st:{난이도}, om:set:{영역} */
const store = {
	get: (key, def = null) => attempt(() => JSON.parse(localStorage.getItem('om:' + key)) ?? def, def),
	set(key, value) {
		const t = JSON.stringify(value, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
		if (/\d{13}|01\d-?\d{3,4}-?\d{4}|\S+@\S+\.\S+/.test(t)) return false; // 긴 숫자, 전화번호, 이메일은 저장하지 않는다
		return attempt(() => { localStorage.setItem('om:' + key, t); return true; }, false);
	},
	del: key => attempt(() => localStorage.removeItem('om:' + key)),
	keys: () => attempt(() => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(k => k.startsWith('om:')).map(k => k.slice(3)), []),
	games: () => store.keys().filter(k => k.startsWith('g:')).sort().reverse()
};
const p2 = n => String(n).padStart(2, '0');
const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const newId = () => stamp().slice(2).replace(/[-:]/g, '').replace('T', '-') + Array.from({ length: 5 }, () => 'bcdfghjkmnpqrstvwxyz'[Math.random() * 20 | 0]).join('');

/* 설정. 이상한 값은 첫 번째 값으로 바꾼다 */
const oneOf = (v, list) => list.includes(v) ? v : list[0];
const FIX = {
	rule: v => ({ official: !!v.official, undo: oneOf(v.undo, [3, 0, -1]), hint: oneOf(v.hint, [3, 0, -1]) }),
	view: v => ({ ban: oneOf(v.ban, [null, true, false]), fast: !!v.fast, numbers: !!v.numbers, theme: oneOf(v.theme, ['system', 'light', 'dark']) }),
	sound: v => ({ on: v.on !== false, vol: v.vol >= 0 && v.vol <= 1 ? v.vol : 0.9 }),
	last: v => ({
		mode: oneOf(v.mode, ['ai', 'pair']), level: oneOf(v.level, [2, 1, 3, 4, 5]), color: oneOf(v.color, ['black', 'white', 'alt']), kind: oneOf(v.kind, ['practice', 'rated']),
		open: oneOf(v.open, ['center', 'free']), time: oneOf(v.time, ['none', '5min']), altNext: oneOf(v.altNext, [1, 2])
	})
};
const S = {}, darkMode = matchMedia('(prefers-color-scheme: dark)');
const loadSettings = () => { for (const k in FIX) S[k] = FIX[k](store.get('set:' + k, {})); };
const saveSetting = k => { store.set('v', 1); store.set('set:' + k, S[k]); };
function applyTheme() {
	const dark = S.view.theme === 'dark' || (S.view.theme === 'system' && darkMode.matches);
	document.documentElement.dataset.theme = dark ? 'dark' : 'light';
	find('meta[name="theme-color"]').content = dark ? '#18211E' : '#E6EBE8';
}

/* 소리. 막힌 기기에서는 조용히 넘어간다 */
function tak(freq, ms, gain) {
	const rate = 22050, n = rate * ms / 1000 | 0, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
	[[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']].forEach(([at, s]) => [...s].forEach((c, i) => { b[at + i] = c.charCodeAt(0); }));
	[[4, 36 + n * 2], [16, 16], [20, 0x10001], [24, rate], [28, rate * 2], [32, 0x100002], [40, n * 2]].forEach(([at, x]) => v.setUint32(at, x, true));
	for (let i = 0, r = 1; i < n; i++) {
		const t = i / rate;
		r = r * 16807 % 2147483647;
		const body = Math.sin(6.283 * freq * t) * Math.exp(-55 * t) + 0.5 * Math.sin(17.34 * freq * t) * Math.exp(-90 * t);
		v.setInt16(44 + i * 2, clamp((body * 0.7 + (r / 1073741824 - 1) * Math.exp(-700 * t) * 0.6) * gain, -1, 1) * 32767, true);
	}
	return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
}
const TAK = { mine: [620, 120, 0.9], other: [520, 120, 0.8], ban: [180, 90, 0.6] }, pool = {};
let takTurn = 0;
const sound = (kind, muted = false) => S.sound.on && S.sound.vol && attempt(() => {
	pool[kind] = pool[kind] || [0, 1, 2].map(() => new Audio(tak(...TAK[kind])));
	const a = pool[kind][takTurn++ % 3];
	a.muted = muted; a.volume = S.sound.vol; a.currentTime = 0;
	a.play().catch(() => {});
	if (navigator.vibrate && !muted) navigator.vibrate(12);
});
document.addEventListener('pointerdown', () => sound('mine', true), { once: true }); // iPhone은 첫 누름에서 열어야 한다

/* 그림 */
const ICON = {
	home: 'M4 11.5L12 5l8 6.5V20H4zM9.5 20v-5h5v5', book: 'M5 4.5h11a3 3 0 013 3V20H8a3 3 0 01-3-3zM5 17a2 2 0 012-2h12M9.5 8.5h5.5',
	chart: 'M4 20h16M6.5 20v-8M12 20V5M17.5 20v-5', close: 'M6 6l12 12M18 6L6 18',
	set: 'M4 7h7.7M16.3 7H20M4 17h3.7M12.3 17H20M16.3 7a2.3 2.3 0 11-4.6 0 2.3 2.3 0 014.6 0zM12.3 17a2.3 2.3 0 11-4.6 0 2.3 2.3 0 014.6 0z',
	back: 'M15 5l-7 7 7 7', go: 'M9 5l7 7-7 7'
};
const BRAND = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="6" fill="var(--wood)" stroke="var(--wood-side)"/>' +
	'<path d="M12.5 7v26M20 7v26M27.5 7v26M7 12.5h26M7 20h26M7 27.5h26" stroke="var(--grid)"/>' +
	'<circle cx="12.5" cy="12.5" r="4.6" fill="#101312"/><circle cx="27.5" cy="27.5" r="4.6" fill="#F5F4EE"/></svg>';
const icon = name => `<svg class="ic ${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;
const button = (act, text, cls = '', data = '') => `<button class="btn ${cls}" data-act="${act}" ${data}>${text}</button>`;
const row = (act, data, body, cls = '') => `<button class="row ${cls}" data-act="${act}" ${data}>${body}${icon('go')}</button>`;
const pair = (title, sub) => `<span class="two"><b>${title}</b><span>${sub}</span></span>`;
const section = (title, note, body) => `<section class="sec"><div class="sec-head"><h2>${title}</h2><span class="cap">${note}</span></div>${body}</section>`;
const head = (title, sub, end = '') => `<header class="head"><div><h1>${title}</h1><p>${sub}</p></div>${end}</header>`;

/* 판. 바뀐 돌만 고쳐 움직임이 끊기지 않는다 */
const spot = i => `--x:${i % 15};--y:${i / 15 | 0}`, stoneClass = c => c === 1 ? 'black' : 'white';
const mark = (cls, i) => i >= 0 ? `<i class="${cls}" style="${spot(i)}"></i>` : '';
function buildBoard(name) {
	const line = (axis, label) => `<div class="coord ${axis}">${Array.from({ length: 15 }, (_, k) => `<span>${label(k)}</span>`).join('')}</div>`;
	find(`[data-board="${name}"]`).innerHTML = line('x', k => Renju.toName(k)[0]) + line('y', k => 15 - k) + `<div class="board" id="${name}"><div></div><div></div><div></div></div>`;
	return Object.assign($(name), { stones: [] });
}
// fresh: 방금 둔 돌, ghost: 미리보기, why: 금수의 근거
function draw(el, board, o) {
	const [under, layer, over] = el.children, won = o.won || [];
	el.classList.toggle('numbered', o.numbers);
	board.forEach((color, i) => {
		let s = el.stones[i];
		if (s && s.color !== color) { s.remove(); s = el.stones[i] = null; }
		if (!color) return;
		if (!s) {
			s = el.stones[i] = Object.assign(document.createElement('i'), { color, className: `stone ${stoneClass(color)}${i === o.fresh ? ' new' : ''}` });
			s.style.cssText = spot(i);
			layer.append(s);
		}
		s.classList.toggle('last', i === o.last);
		s.classList.toggle('won', won.includes(i));
		s.style.setProperty('--n', won.indexOf(i));
		const n = o.numbers ? o.moves.indexOf(i) + 1 : 0;
		s.innerHTML = n ? `<b>${n}</b>` : '';
	});
	under.innerHTML = o.why || '';
	over.innerHTML = (o.bans || []).map(i => mark('ban', i)).join('') + mark('hint', o.hint) + (o.ghost < 0 ? '' :
		mark('guide-x', o.ghost - o.ghost % 15) + mark('guide-y', o.ghost % 15) + mark('ghost ' + stoneClass(o.color), o.ghost));
}
function impact(el, i) {
	const r = Object.assign(document.createElement('i'), { className: 'ripple' });
	r.style.cssText = spot(i);
	el.append(r);
	setTimeout(() => r.remove(), 600);
	el.classList.remove('thud'); void el.offsetWidth; el.classList.add('thud');
}
const miniBoard = board => `<div class="board mini" aria-hidden="true">${[...board].map((c, i) => c ? mark('stone ' + stoneClass(c), i) : '').join('')}</div>`;

/* 금수의 이유 */
const WHY = {
	'double-three': ['3·3 금수', '에 두면 열린 3이 두 개 생겨요.', 3], 'double-four': ['4·4 금수', '에 두면 4가 두 개 생겨요.', 4], overline: ['장목 금수', '에 두면 6개 이상 이어져요.', 6]
};
const banOf = (board, i) => WHY[Renju.judge(board, i, 1).reason];
function whyLines(board, i) {
	const at = k => [(k % 15) * 100 + 50, (k / 15 | 0) * 100 + 50];
	return '<svg class="why" viewBox="0 0 1500 1500" aria-hidden="true">' + Renju.explain(board, i).map(({ stones, next }) => {
		const line = next < 0 ? [i, ...stones] : [i, next, ...stones], [ax, ay] = at(Math.min(...line)), [bx, by] = at(Math.max(...line)), [x, y] = at(next);
		return `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>` + (next < 0 ? '' : `<circle cx="${x}" cy="${y}" r="33"/><text x="${x}" y="${y + 18}">${banOf(board, i)[2]}</text>`);
	}).join('') + '</svg>';
}

/* 화면 전환 */
const TABS = { home: homeHTML, records: recordsHTML, mine: mineHTML };
let screen = 'home', toastTimer = 0;
function show(name) {
	screen = name;
	$('tabbed').hidden = !TABS[name]; $('play').hidden = name !== 'play'; $('review').hidden = name !== 'review';
	renderTab();
	scrollTo(0, 0);
}
function renderTab() {
	if (!TABS[screen]) return;
	$('tab').innerHTML = TABS[screen]();
	all('[data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === screen ? 'page' : 'false'));
}
function toast(text) {
	clearTimeout(toastTimer);
	$('toast').className = TABS[screen] ? '' : 'high'; // 대국 중에는 버튼을 피해 위에 띄운다
	$('toast').innerHTML = `<div>${text}</div>`;
	toastTimer = setTimeout(() => { $('toast').innerHTML = ''; }, 3200);
}

/* 기록 읽기 */
const ENDING = { five: '5목승', forbidden: '금수로 승리', resign: '기권승', time: '시간승', full: '판이 가득 참', 'no-move': '흑이 둘 곳 없음', agreed: '합의' };
const endingText = (winner, reason) => winner ? `${COLOR[winner]} ${ENDING[reason]}` : `무승부, ${ENDING[reason]}`;
const winnerOf = r => (r.mode === 'pair' ? { B: 1, W: 2 } : { W: r.me, L: 3 - r.me })[r.result] || 0;
const rivalText = r => r.mode === 'pair' ? '둘이 번갈아 두기' : 'AI ' + LEVEL[r.level];
const openRule = r => r.open === 'center' ? 'center' : 'free';
const parseGame = r => typeof r.rec === 'string' && (r.mode === 'pair' || (LEVEL[r.level] && (r.me === 1 || r.me === 2))) && Renju.fromRecord(r.rec, openRule(r), r.reason === 'forbidden' ? 'lose' : 'block');
const validRecord = r => !!r && ['W', 'D', 'L', 'B'].includes(r.result) && r.reason in ENDING && !!parseGame(r);
function readNow() {
	const meta = store.get('now'), game = meta && parseGame(meta);
	return game && { meta, game };
}
const seen = new Map(); // 기보는 한 번만 검사한다
function readRecord(key) {
	if (!seen.has(key)) { const r = store.get(key); seen.set(key, validRecord(r) ? r : null); }
	return seen.get(key);
}
function getRate() {
	const r = store.get('rate', {}), fresh = !Number.isFinite(r.rating), rating = fresh ? Rating.START : r.rating;
	return { fresh, rating, games: r.games || 0, peak: r.peak || rating, log: String(r.log || '') };
}
const stats = level => Rating.summary(String(store.get('st:' + level, '')));

/* 홈 */
const rankScore = score => `${rankName(score)} · ${comma(score)}점`, list = rows => `<div class="list">${rows.join('')}</div>`;
// 바로 두기: 처음이면 입문, 그다음부터는 지난번 설정
const quickSetup = () => ({ ...S.last, mode: 'ai', ...(LV.every(l => !stats(l).games) && { level: 1 }) });
function homeHTML() {
	const now = readNow(), q = quickSetup(), turn = now && now.game.turn;
	return head(BRAND + '오목 클래식', '정통 렌주룰 · 금수까지 바르게', `<button class="icon-btn" data-act="settings" aria-label="설정">${icon('set')}</button>`) +
		(now ? row('resume', '', miniBoard(now.game.board) + `<span class="two"><span class="kicker">이어 두기</span><b>${rivalText(now.meta)}, ${now.game.moves.length}수째</b>
			<span>${now.meta.mode === 'pair' ? COLOR[turn] : turn === now.meta.me ? '내' : 'AI'} 차례${now.meta.rated ? ' · 점수전' : ''}</span></span>`, 'card box') :
			button('quick', `바로 두기<span>AI ${LEVEL[q.level]} · 나는 ${{ black: '흑', white: '백', alt: COLOR[q.altNext] }[q.color]} · ${q.kind === 'rated' ? '점수전' : '연습'}</span>`, 'primary block quick')) +
		section('AI와 두기', '연습 ' + rankScore(getRate().rating), list(LV.map(lv =>
			row('setup', `data-level="${lv}"`, `<span class="pips" aria-hidden="true">${LV.map(n => `<i${n <= lv ? ' class="on"' : ''}></i>`).join('')}</span>` +
				pair(LEVEL[lv], rankScore(Rating.AI_RATING[lv])) + `<span class="side">${stats(lv).games ? `승률 ${stats(lv).winRate}%` : '첫 대국'}</span>`)))) +
		row('setup', 'data-mode="pair"', '<span class="dots" aria-hidden="true"><i></i><i></i></span>' + pair('둘이 번갈아 두기', '한 기기로 친구와 번갈아 둡니다'), 'card box');
}

/* 기보 */
const NAME = { W: '승', L: '패', D: '무' }, filter = { result: 'all', level: 'all' };
let shown = 40;
function recordsHTML() {
	const keys = store.games(), good = keys.filter(readRecord), bad = keys.length - good.length, any = name => filter[name] === 'all';
	const found = good.map(k => [k, readRecord(k)]).filter(([, r]) => (any('result') || (r.mode === 'ai' && r.result === filter.result)) && (any('level') || (r.mode === 'ai' ? String(r.level) : 'pair') === filter.level));
	const rows = found.slice(0, shown).map(([k, r]) => {
		const ai = r.mode === 'ai', even = r.result === 'D', moves = Renju.parse(r.rec), at = esc(r.at || ''), name = OmokAI.openingName(moves);
		return `<button class="row" data-act="record" data-key="${k}"><span class="date"><b>${at.slice(5, 10).replace('-', '.')}</b>${at.slice(11, 16)}</span>` +
			pair(rivalText(r), `${moves.length}수${name && ' · ' + name}${ai ? (r.rated ? ' · 점수전' : ' · 연습') : ''}`) +
			`<span class="seal ${ai || even ? r.result : ''}">${ai || even ? NAME[r.result] : COLOR[winnerOf(r)] + '승'}</span></button>`;
	});
	const select = (name, label, options) => `<select data-filter="${name}" aria-label="${label}">${options.map(([v, t]) => `<option value="${v}"${filter[name] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
	return head('기보', good.length + '판, 내 계정에만 저장돼요', button('backup', '백업과 복원')) +
		(good.length ? `<div class="filters">${select('result', '결과', [['all', '모든 결과'], ...Object.entries(NAME)])}${select('level', '상대', [['all', '모든 상대'], ...LV.map(l => [String(l), LEVEL[l]]), ['pair', '둘이 두기']])}</div>` : '') +
		(rows.length ? list(rows) : `<div class="empty">${good.length ? '고른 조건에 맞는 기보가 없어요.' : miniBoard(new Int8Array(225)) + '첫 대국을 두면 여기에 기보가 쌓여요.' + button('quick', '바로 두기', 'primary')}</div>`) +
		(found.length > shown ? button('more-records', '더 보기', 'block gap') : '') +
		(bad ? `<p class="helper">읽지 못한 기보 ${bad}개는 백업에 그대로 남아 있어요.</p>` : '');
}

/* 내 기록 */
function rankBar(rating, extra) {
	const k = Rating.rank(rating);
	return `<div class="bar"><i style="width:${k.next ? pct(clamp((rating - k.from) / (k.next - k.from), 0, 1)) : 100}%"></i></div>
		<p class="cap">${k.next ? `${rankName(k.next)}까지 ${k.next - rating}점` : '가장 높은 단계예요'}${extra}</p>`;
}
function scoreChart(v) {
	const lo = Math.min(...v), span = Math.max(...v) - lo || 1, pts = v.map((y, i) => [10 + i / (v.length - 1) * 320, 86 - (y - lo) / span * 76].map(Math.round));
	return `<svg class="block" viewBox="0 0 340 96" role="img" aria-label="최근 ${v.length}판의 점수 변화"><path d="M10 92h320" stroke="var(--line)"/>
		<polyline points="${pts.join(' ')}" fill="none" stroke="var(--pine)" stroke-width="2" stroke-linejoin="round"/>
		<circle cx="${last(pts)[0]}" cy="${last(pts)[1]}" r="4" fill="var(--pine)"/></svg><p class="cap">${comma(v[0])}점에서 ${comma(last(v))}점으로</p>`;
}
function mineHTML() {
	const rate = getRate(), log = rate.log.split(' ').map(Number).filter(n => n > 0).slice(-30);
	const { games, streak, recent } = Rating.summary(store.games().reverse().map(readRecord).filter(r => r && r.mode === 'ai').map(r => r.result).join(''));
	return head('내 기록', `AI와 둔 ${games}판`) +
		`<div class="card box rank"><span class="kicker">연습 급수</span><div class="rank-name">${rankName(rate.rating)}<small>${comma(rate.rating)}점</small></div>` +
		(rate.fresh ? '<p class="cap">점수전을 한 판 두면 급수가 움직여요.</p>' + button('setup', '점수전 두기', 'primary block gap', 'data-kind="rated"') :
			rankBar(rate.rating, ` · 최고 ${comma(rate.peak)}점`) + (rate.games < Rating.PLACEMENT ? `<p class="cap">배치 ${rate.games}/10. 처음 10판은 점수가 크게 움직여요.</p>` : '')) + '</div>' +
		section('난이도별 전적', '승률 = (승 + 무÷2) ÷ 판수', list(LV.map(lv => {
			const s = stats(lv), part = (cls, n) => s.games ? `<i class="${cls}" style="width:${n / s.games * 100}%"></i>` : '';
			return `<div class="row stat">${pair(LEVEL[lv], rankName(Rating.AI_RATING[lv]))}<span class="bar">${part('w', s.win)}${part('d', s.draw)}${part('l', s.loss)}</span><span class="side">${s.games ? `${s.winRate}%, ${s.games}판` : '아직 없음'}</span></div>`;
		}))) +
		(games ? section('최근 10판', '오른쪽이 최근', `<div class="recent"><b>${streak ? Math.abs(streak) + (streak > 0 ? '연승' : '연패') : '무승부'}</b><span>${[...recent].map(c => `<i class="${c}">${NAME[c]}</i>`).join('')}</span></div>`) : '') +
		section('점수 흐름', '최근 30판', `<div class="card box">${log.length > 1 ? scoreChart(log) : '<p class="cap">점수전을 두 판 이상 두면 여기에 그려져요.</p>'}</div>`);
}

/* 대국. phase: turn 고르는 중, placing 돌이 내려앉는 중, think AI 차례, over 끝남
   epoch: 무르기, 나가기, 기권 때 올린다. 기다리던 일은 값이 다르면 그만둔다 */
const boardEl = buildBoard('board'), reviewEl = buildBoard('review-board');
let game = null, live = null, phase = 'over', epoch = 0, sel = -1, selAt = 0, hover = -1, lockUntil = 0;
let tip = null, tipping = false, notice = null, outcome = null, zoomed = false, pan = [0, 0];

function fit() {
	const root = $(screen), w = document.documentElement.clientWidth, wide = w >= 1024, bare = w <= 340 && innerHeight < 640; // innerWidth는 넘친 만큼 커질 수 있다
	root.querySelector('.board-box').classList.toggle('bare', bare);
	const rest = [...root.querySelectorAll(wide ? '.top, .players' : '.top, .players, .say, .place, .tools, .graph')].reduce((s, el) => s + el.offsetHeight, bare ? 27 : 43);
	root.style.setProperty('--cell', clamp(Math.floor(Math.min(innerHeight - rest, wide ? Math.min(600, w - 480) : w - (bare ? 16 : 30)) / 15), 16, 42) + 'px');
}
const halt = () => { epoch++; OmokAI.cancel(); };
const vsAI = () => live.mode === 'ai';
const canPlay = () => screen === 'play' && phase === 'turn' && !sheet && clock() >= lockUntil;
const onlyCenter = () => !game.moves.length && game.opening === 'center';
const lethal = () => game.onForbidden === 'lose';
const selBan = () => sel >= 0 && game.turn === 1 && banOf(game.board, sel);
const forbidRule = () => S.rule.official ? 'lose' : 'block';

function saveNow() {
	if (!live || phase === 'over') return;
	store.set('v', 1);
	store.set('now', { v: 1, ...live, rec: Renju.toRecord(game.moves) });
}
const newLive = o => ({ id: newId(), at: stamp(), mode: 'ai', level: 3, me: 1, open: 'center', rated: false, sec: 0, clock: null, undo: S.rule.undo, hint: S.rule.hint, assist: false, ...o });
function enter(g, meta) {
	halt();
	game = g; live = meta; outcome = null; tipping = false; lockUntil = 0; phase = 'turn';
	game.onForbidden = forbidRule();
	show('play'); setZoom(false); saveNow(); next(); fit();
}
function startGame(d, keepColor) { // keepColor: 평소 고르는 색
	const ai = d.mode !== 'pair', me = d.color === 'alt' ? S.last.altNext : d.color === 'white' ? 2 : 1, rated = ai && d.kind === 'rated';
	S.last = FIX.last({ ...d, color: keepColor || d.color, altNext: ai ? 3 - me : S.last.altNext });
	saveSetting('last');
	enter(Renju.newGame(d.open), newLive({
		open: d.open, rated, clock: d.time === '5min' ? { b: 300, w: 300, pb: 3, pw: 3, byo: 30 } : null,
		...(ai ? { level: d.level, me } : { mode: 'pair', level: 0, me: 0 }), ...(rated && { undo: 0, hint: 0 })
	}));
}
function resume() {
	const now = readNow();
	if (!now) return renderTab();
	const { v, rec, ...meta } = now.meta;
	enter(now.game, meta);
}
function next() {
	tip = notice = null; hover = -1;
	phase = !vsAI() || game.turn === live.me ? 'turn' : 'think';
	sel = phase === 'turn' && onlyCenter() ? CENTER : -1; // 첫 수는 천원뿐이다
	render();
	if (phase === 'think') think();
}
async function think() {
	const e = epoch, t = clock(), r = await OmokAI.choose(game.board, game.turn, live.level);
	await wait(420 - (clock() - t));
	if (e === epoch) r && r.move >= 0 ? place(r.move) : think();
}
async function place(i) {
	const e = epoch, human = !vsAI() || game.turn === live.me;
	if (!Renju.play(game, i).ok) return;
	const ended = game.status === 'ended', five = game.reason === 'five';
	phase = 'placing'; sel = hover = -1; tip = notice = null;
	if (live.clock) live.clock.byo = 30;
	if (ended) record(); else saveNow(); // 곧바로 나가도 남게 먼저 저장한다
	if (five && human) [0, 90, 180].forEach(t => setTimeout(sound, t, 'mine')); else sound(human ? 'mine' : 'other');
	render(i); impact(boardEl, i);
	if (zoomed && !human) centerOn(i);
	await wait(five ? 1300 : ended ? 700 : 170);
	if (e !== epoch) return;
	if (ended) return openSheet(resultSheet);
	lockUntil = clock() + (human ? 0 : 150);
	next();
}
function record() {
	const { winner, reason } = game, ai = vsAI(), result = !winner ? 'D' : ai ? (winner === live.me ? 'W' : 'L') : winner === 1 ? 'B' : 'W';
	phase = 'over';
	outcome = { result, winner, reason, delta: 0 };
	if (ai) store.set('st:' + live.level, (String(store.get('st:' + live.level, '')) + result).slice(-200));
	if (live.rated) {
		const p = getRate(), { note, delta, ...now } = Rating.rate(p, Rating.AI_RATING[live.level], { W: 1, D: 0.5, L: 0 }[result], game.moves.length, live.assist);
		store.set('rate', { v: 1, ...now, log: `${p.log} ${now.rating}`.trim().split(' ').slice(-50).join(' ') });
		Object.assign(outcome, now, { note, delta, before: p.rating });
	}
	const { undo, hint, assist, clock, ...meta } = live;
	outcome.log = { v: 1, ...meta, sec: Math.round(live.sec), result, reason, rec: Renju.toRecord(game.moves), delta: outcome.delta, star: false };
	if (!store.set('g:' + live.id, outcome.log)) toast('기보를 저장하지 못했어요. 저장 공간을 확인해 주세요.');
	store.del('now');
}
function finish(winner, reason) {
	halt();
	Renju.end(game, winner, reason);
	sel = -1; tip = notice = null;
	record(); render(); openSheet(resultSheet);
}
function leave() {
	saveNow(); halt();
	const going = phase !== 'over';
	phase = 'over'; game = live = null;
	show('home');
	if (going) toast('대국을 저장했어요. 홈에서 이어 둘 수 있어요.');
}

/* 고르고 두기 */
function pickPoint(i) {
	if (!canPlay() || i < 0) return;
	tip = notice = null;
	if (onlyCenter() && i !== CENTER) notice = ['첫 수는 한가운데예요', '천원(H8)에 표시해 두었어요.'];
	else if (game.board[i]) notice = ['이미 돌이 있어요', '빈 교차점을 골라 주세요.'];
	else {
		if (i !== sel) selAt = clock();
		sel = i;
		if (selBan()) sound('ban');
	}
	render();
}
function unpick() { if (canPlay() && !onlyCenter()) { sel = -1; tip = notice = null; render(); } }
const commit = () => { if (canPlay() && sel >= 0 && (!selBan() || lethal())) place(sel); };
function nudge([dx, dy]) { // 돌이 있으면 건너뛴다
	if (!canPlay()) return;
	const from = sel >= 0 ? sel : game.moves.length ? last(game.moves) : CENTER, inside = () => x >= 0 && x < 15 && y >= 0 && y < 15;
	let x = from % 15, y = from / 15 | 0;
	do { x += dx; y += dy; } while (inside() && game.board[y * 15 + x]);
	if (inside()) pickPoint(y * 15 + x);
	if (zoomed && sel >= 0) centerOn(sel);
}
const canUndo = () => (phase === 'turn' || phase === 'think') && live.undo && !live.rated && game.moves.length > (live.me === 2 ? 1 : 0);
const canHint = () => phase === 'turn' && vsAI() && live.hint && !live.rated && !tipping && !onlyCenter();
function undo() {
	if (!canUndo()) return;
	Renju.undo(game, phase === 'think' || !vsAI() ? 1 : 2);
	halt();
	if (live.undo > 0) live.undo--;
	live.assist = true; tipping = false; phase = 'turn';
	saveNow(); next();
}
async function askHint() {
	if (!canHint()) return;
	const e = epoch, ply = game.moves.length;
	tipping = true; sel = -1; notice = null; render();
	const r = await OmokAI.hint(game.board, game.turn);
	tipping = false;
	if (e !== epoch || ply !== game.moves.length) return;
	sel = -1;
	if (r) { tip = r; live.assist = true; if (live.hint > 0) live.hint--; saveNow(); }
	else notice = ['힌트를 찾지 못했어요', '다시 눌러 주세요. 횟수는 줄지 않았어요.'];
	render();
}

