/* Renju: 렌주룰 판정. 칸 번호 i = row * 15 + col, 맨 위 왼쪽(A15)이 0, H8은 112 */
const Renju = (() => {
const SIZE = 15, CELLS = 225, CENTER = 112, EMPTY = 0, BLACK = 1, WHITE = 2;
const COLS = 'ABCDEFGHIJKLMNO', DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const OK = 0, FIVE = 1, OVERLINE = 2, DOUBLE_FOUR = 3, DOUBLE_THREE = 4;
const REASON = ['', 'five', 'overline', 'double-four', 'double-three'];

// NB: i에서 d 방향으로 k칸(-5..5) 떨어진 칸. 판 밖이면 -1
const NB = new Int16Array(CELLS * 44).fill(-1);
for (let i = 0; i < CELLS; i++) for (let d = 0; d < 4; d++) for (let k = -5; k <= 5; k++) {
	const x = i % SIZE + DIRS[d][0] * k, y = (i / SIZE | 0) + DIRS[d][1] * k;
	if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) NB[(i * 4 + d) * 11 + 5 + k] = y * SIZE + x;
}
const toName = i => COLS[i % SIZE] + (SIZE - (i / SIZE | 0));
function toIndex(name) {
	const m = /^([A-O])(1[0-5]|[1-9])$/.exec(name.toUpperCase());
	return m ? (SIZE - m[2]) * SIZE + COLS.indexOf(m[1]) : -1;
}

// i의 s쪽에 이어진 c 돌의 수 (5까지)
function side(b, i, d, s, c) {
	const o = (i * 4 + d) * 11 + 5;
	let n = 0;
	while (n < 5) {
		const j = NB[o + s * (n + 1)];
		if (j < 0 || b[j] !== c) break;
		n++;
	}
	return n;
}
const run = (b, i, d, c) => 1 + side(b, i, d, 1, c) + side(b, i, d, -1, c);
// 흑돌 줄의 s쪽 끝 다음 빈칸
function openEnd(b, i, d, s) {
	const n = side(b, i, d, s, BLACK), j = n < 5 ? NB[(i * 4 + d) * 11 + 5 + s * (n + 1)] : -1;
	return j >= 0 && b[j] === EMPTY ? j : -1;
}
// 4: 한 수로 정확히 5가 되는 줄. X_XXX_X처럼 한 줄에 둘일 수 있다
function countFours(b, i, d) {
	let n = 0;
	for (const s of [-1, 1]) {
		const e = openEnd(b, i, d, s);
		if (e >= 0 && run(b, e, d, BLACK) === 5) n++;
	}
	return n === 2 && run(b, i, d, BLACK) === 4 ? 1 : n; // 열린 4는 하나로 센다
}
function makesStraightFour(b, e, d) {
	if (run(b, e, d, BLACK) !== 4) return false;
	b[e] = BLACK;
	const ok = [-1, 1].every(s => { const f = openEnd(b, e, d, s); return f >= 0 && run(b, f, d, BLACK) === 5; });
	b[e] = EMPTY;
	return ok;
}
// 3: 금수가 아닌 한 수로 열린 4가 되는 줄 (거짓 금수, RIF 9.3)
function threeAt(b, i, d) {
	for (const s of [-1, 1]) {
		const e = openEnd(b, i, d, s);
		if (e >= 0 && makesStraightFour(b, e, d) && judgeBlack(b, e) === OK) return e;
	}
	return -1;
}
function judgeBlack(b, i) {
	let over = false, fours = 0, threes = 0, r = OK;
	for (let d = 0; d < 4; d++) {
		const n = run(b, i, d, BLACK);
		if (n === 5) return FIVE; // 5목이 금수보다 먼저다
		if (n > 5) over = true;
	}
	if (over) return OVERLINE;
	b[i] = BLACK;
	const has4 = DIRS.map((_, d) => { const n = countFours(b, i, d); fours += n; return n; });
	if (fours >= 2) r = DOUBLE_FOUR;
	else {
		for (let d = 0; d < 4 && threes < 2; d++) if (!has4[d] && threeAt(b, i, d) >= 0) threes++;
		if (threes >= 2) r = DOUBLE_THREE;
	}
	b[i] = EMPTY;
	return r;
}

const isForbidden = (b, i) => b[i] === EMPTY && judgeBlack(b, i) >= OVERLINE;
function judge(b, i, color) {
	if (!(i >= 0 && i < CELLS) || b[i] !== EMPTY) return { legal: false, win: false, reason: 'occupied' };
	if (color === WHITE) return { legal: true, win: DIRS.some((_, d) => run(b, i, d, WHITE) >= 5), reason: '' }; // 백은 장목도 이긴다
	const r = judgeBlack(b, i);
	return { legal: r < OVERLINE, win: r === FIVE, reason: r < OVERLINE ? '' : REASON[r] };
}
function forbiddenList(b) {
	const out = [];
	for (let i = 0; i < CELLS; i++) if (isForbidden(b, i)) out.push(i);
	return out;
}
// 금수의 근거. next는 4나 5가 되는 빈칸
function explain(b, i) {
	const lines = [], r = b[i] === EMPTY ? judgeBlack(b, i) : OK;
	if (r < OVERLINE) return lines;
	const stonesFrom = (j, d) => [-1, 1].flatMap(s =>
		Array.from({ length: side(b, j, d, s, BLACK) }, (_, k) => NB[(j * 4 + d) * 11 + 5 + s * (k + 1)]));
	b[i] = BLACK;
	for (let d = 0; d < 4; d++) {
		const fours = countFours(b, i, d);
		if (r === OVERLINE && run(b, i, d, BLACK) > 5) lines.push({ stones: [i, ...stonesFrom(i, d)], next: -1 });
		if (r === DOUBLE_FOUR) {
			let k = 0;
			for (const s of [-1, 1]) {
				const e = openEnd(b, i, d, s);
				if (k < fours && e >= 0 && run(b, e, d, BLACK) === 5) { k++; lines.push({ stones: stonesFrom(e, d), next: e }); }
			}
		}
		if (r === DOUBLE_THREE && !fours) {
			const e = threeAt(b, i, d);
			if (e >= 0) lines.push({ stones: stonesFrom(e, d), next: e });
		}
	}
	b[i] = EMPTY;
	return lines;
}
function winLine(b, i) {
	const c = b[i];
	for (let d = 0; d < 4 && c; d++) {
		const n = run(b, i, d, c);
		if (c === BLACK ? n !== 5 : n < 5) continue;
		const out = [];
		for (let k = -side(b, i, d, -1, c); k <= side(b, i, d, 1, c); k++) out.push(NB[(i * 4 + d) * 11 + 5 + k]);
		return out;
	}
	return [];
}

// onForbidden: 'block'은 둘 수 없음, 'lose'는 두면 패배
const newGame = (opening = 'center', onForbidden = 'block') => ({
	board: new Int8Array(CELLS), moves: [], turn: BLACK, status: 'playing', winner: 0, reason: '', opening, onForbidden
});
const end = (g, winner, reason) => Object.assign(g, { status: 'ended', winner, reason });
function play(g, i) {
	if (g.status !== 'playing') return { ok: false, reason: 'ended' };
	if (!g.moves.length && g.opening === 'center' && i !== CENTER) return { ok: false, reason: 'center' };
	const me = g.turn, j = judge(g.board, i, me);
	if (!j.legal && (j.reason === 'occupied' || g.onForbidden === 'block')) return { ok: false, reason: j.reason };
	g.board[i] = me;
	g.moves.push(i);
	g.turn = 3 - me;
	if (!j.legal) end(g, WHITE, 'forbidden');
	else if (j.win) end(g, me, 'five');
	else if (g.moves.length === CELLS) end(g, 0, 'full');
	else if (g.turn === BLACK && g.moves.length > CELLS - 40 && // 둘 곳이 금수뿐이면 무승부
		!g.board.some((v, k) => v === EMPTY && !isForbidden(g.board, k))) end(g, 0, 'no-move');
	return { ok: true };
}
function undo(g, n) {
	while (n-- > 0 && g.moves.length) g.board[g.moves.pop()] = EMPTY;
	return Object.assign(g, { turn: g.moves.length % 2 ? WHITE : BLACK, status: 'playing', winner: 0, reason: '' });
}

// 기보 "h8i9g7". 읽을 때 처음부터 다시 두며 검사한다
const MOVE = /[a-o](?:1[0-5]|[1-9])/gi;
const toRecord = moves => moves.map(toName).join('').toLowerCase();
const parse = text => (text.match(MOVE) || []).map(toIndex);
function fromRecord(text, opening = 'free', onForbidden = 'block') {
	const g = newGame(opening, onForbidden);
	if (text.replace(MOVE, '')) return null;
	return parse(text).every(i => play(g, i).ok) ? g : null;
}
return { CELLS, CENTER, NB, toName, toIndex, judge, isForbidden, forbiddenList, explain, winLine, newGame, end, play, undo, toRecord, parse, fromRecord };
})();
