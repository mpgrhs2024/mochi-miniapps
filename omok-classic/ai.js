/* OmokAI: 계산을 SLICE ms씩 나눠 화면이 멈추지 않고, 한 수는 700ms 안에 끝난다 */
const OmokAI = (() => {
const { CELLS, CENTER, NB } = Renju, now = () => performance.now(), SLICE = 24;

// see4, see3: 상대의 4와 열린 3을 알아챌 확률, noise: 점수 흔들림
const LEVELS = [null, ['입문', 100, 0, 14, 0, 0, 0.92, 0.65, 40], ['초급', 200, 2, 10, 1, 0, 1, 0.85, 90], ['중급', 400, 3, 12, 3, 0, 1, 1, 40], ['고급', 500, 6, 14, 10, 0, 1, 1, 0], ['달인', 700, 20, 18, 18, 8, 1, 1, 0]]
	.map(v => v && Object.fromEntries(['name', 'ms', 'depth', 'width', 'vcf', 'vct', 'see4', 'see3', 'noise'].map((k, i) => [k, v[i]])));

/* 1. 줄의 모양: 앞뒤 5칸을 3진수로 읽는다 (0 빈칸, 1 내 돌, 2 막힘). B 막힌, F 열린, D4 4가 둘, OL 장목 */
const B1 = 1, F1 = 2, B2 = 3, F2 = 4, B3 = 5, F3 = 6, B4 = 7, D4 = 8, F4 = 9, F5 = 10, OL = 11;
const P3 = [1, 3, 9, 27, 81, 243, 729, 2187, 6561, 19683], LINES = 59049;
const LINE = new Uint8Array(LINES * 2).fill(255); // 흑, 백
function solveLine(c, code) {
	if (LINE[c * LINES + code] !== 255) return LINE[c * LINES + code];
	const at = p => (code / P3[p] | 0) % 3;
	let l = 0, r = 0, v;
	while (l < 5 && at(4 - l) === 1) l++;
	while (r < 5 && at(5 + r) === 1) r++;
	const n = l + r + 1;
	if (c ? n >= 5 : n === 5) v = F5;
	else if (n > 5) v = OL;
	else {
		let fives = 0, best = 0;
		for (let p = 0; p < 10; p++) if (at(p) === 0) {
			const t = solveLine(c, code + P3[p]);
			if (t === F5) fives++;
			else if (t !== OL && t > best) best = t;
		}
		if (fives > 1) v = n === 4 ? F4 : D4;
		else if (fives) v = B4;
		else if (best === F4 || (c && best === D4)) v = F3;
		else if (best >= B4) v = B3;
		else if (best === F3) v = F2;
		else if (best === B3) v = B2;
		else if (best === F2) v = F1;
		else v = best >= B2 ? B1 : 0;
	}
	return (LINE[c * LINES + code] = v);
}

/* 2. 네 방향을 합친 칸의 등급. RISK는 금수인지 다시 본다 */
const LOW = 1, MID = 2, HIGH = 3, THREE = 4, FOUR = 5, T33 = 6, T43 = 7, OPEN4 = 8, FIVE = 9, RISK = 10;
const P12 = [1, 12, 144, 1728], KEYS = 20736, LINE_VALUE = [0, 1, 1, 2, 6, 9, 50, 52, 60, 160, 600, 0];
const GRADE = new Uint8Array(KEYS * 2), VALUE = new Int16Array(KEYS * 2), Z = new Int32Array(CELLS * 4 + 4);
function buildTables() {
	for (let i = 0, s = 0x9e3779b9; i < Z.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; Z[i] = s; }
	for (let c = 0; c < 2; c++) {
		for (let k = LINES - 1; k >= 0; k--) solveLine(c, k);
		for (let k = 0; k < KEYS; k++) {
			const n = new Uint8Array(12);
			let v = 0, g;
			for (let d = 0; d < 4; d++) { const t = (k / P12[d] | 0) % 12; n[t]++; v += LINE_VALUE[t]; }
			const fours = n[F4] + n[B4] + 2 * n[D4], threes = n[F3], twos = n[F2] + n[B3];
			if (n[F5]) g = FIVE;
			else if (!c && (n[OL] || fours > 1 || threes > 1)) { g = RISK; v >>= 2; }
			else if (n[F4] || fours > 1) { g = OPEN4; v += 200; }
			else if (fours && threes) { g = T43; v += 180; }
			else if (threes > 1) { g = T33; v += 120; }
			else if (fours) { g = FOUR; v += 14 * twos; }
			else if (threes) { g = THREE; v += 14 * twos; }
			else if (twos > 1) { g = HIGH; v += 12 * (twos - 1); }
			else g = twos ? MID : v > 1 ? LOW : 0;
			GRADE[c * KEYS + k] = g; VALUE[c * KEYS + k] = v;
		}
	}
}

/* 3. 판. 색 c: 0 흑, 1 백 */
const bd = new Int8Array(CELLS), code = new Int32Array(CELLS * 8), type = new Uint8Array(CELLS * 8);
const key = new Int32Array(CELLS * 2), grade = new Uint8Array(CELLS * 2), count = new Int32Array(24), pot = new Int32Array(2);
const trail = [];
let h1 = 0, h2 = 0, ready = false;
const val = (c, i) => VALUE[c * KEYS + key[c * CELLS + i]];
function refresh(c, j, d) {
	const q = c * 900 + j * 4 + d, t = LINE[c * LINES + code[q]], old = type[q];
	if (t === old) return;
	type[q] = t;
	const z = c * CELLS + j, k = key[z] + (t - old) * P12[d], g = GRADE[c * KEYS + k];
	count[c * 12 + grade[z]]--; count[c * 12 + g]++;
	pot[c] += VALUE[c * KEYS + k] - VALUE[c * KEYS + key[z]];
	key[z] = k; grade[z] = g;
}
function spread(i, w, sign) {
	for (let d = 0; d < 4; d++) for (let k = -5; k <= 5; k++) {
		const j = k ? NB[(i * 4 + d) * 11 + 5 + k] : -1;
		if (j < 0) continue;
		const m = P3[k > 0 ? 5 - k : 4 - k] * sign, q = j * 4 + d;
		code[q] += w ? 2 * m : m;
		code[900 + q] += w ? m : 2 * m;
		if (!bd[j]) { refresh(0, j, d); refresh(1, j, d); }
	}
}
function lift(i) {
	for (let c = 0; c < 2; c++) {
		const z = c * CELLS + i;
		let k = 0;
		for (let d = 0; d < 4; d++) { const q = c * 900 + i * 4 + d; k += (type[q] = LINE[c * LINES + code[q]]) * P12[d]; }
		key[z] = k; grade[z] = GRADE[c * KEYS + k];
		count[c * 12 + grade[z]]++; pot[c] += VALUE[c * KEYS + k];
	}
}
const hash = (i, c) => { h1 ^= Z[(c * CELLS + i) * 2]; h2 ^= Z[(c * CELLS + i) * 2 + 1]; };
function put(i, c) {
	for (let s = 0; s < 2; s++) { count[s * 12 + grade[s * CELLS + i]]--; pot[s] -= val(s, i); }
	bd[i] = c + 1; trail.push(i);
	hash(i, c); spread(i, c, 1);
}
function take() {
	const i = trail.pop(), c = bd[i] - 1;
	bd[i] = 0;
	hash(i, c); spread(i, c, -1); lift(i);
}
function warm() { if (!ready) { buildTables(); ready = true; } }
function load(board) {
	warm();
	bd.fill(0); count.fill(0); pot.fill(0); trail.length = 0; h1 = h2 = sp = 0;
	for (let i = 0; i < CELLS; i++) for (let d = 0; d < 4; d++) {
		let v = 0;
		for (let k = -5; k <= 5; k++) if (k && NB[(i * 4 + d) * 11 + 5 + k] < 0) v += 2 * P3[k < 0 ? k + 5 : k + 4];
		code[i * 4 + d] = code[900 + i * 4 + d] = v;
	}
	for (let i = 0; i < CELLS; i++) lift(i);
	for (let i = 0; i < CELLS; i++) if (board[i]) put(i, board[i] - 1);
	trail.length = 0;
}
const has = (c, g) => count[c * 12 + g];
function find(c, g) { for (let i = 0; i < CELLS; i++) if (!bd[i] && grade[c * CELLS + i] === g) return i; return -1; }
const banned = (c, i) => c === 0 && grade[i] === RISK && Renju.isForbidden(bd, i);
const isFour = g => g >= FOUR && g !== T33;
const makesFour = (c, i) => [0, 1, 2, 3].some(d => { const t = type[c * 900 + i * 4 + d]; return t === B4 || t === F4; });

/* 4. 시간 나누기: STOP으로 빠져나와 화면에 차례를 넘기고, 표에 남은 결과로 이어 간다 */
const STOP = {};
let nodes = 0, limit = 0, sliceEnd = 0, job = 0;
function tick() { if ((++nodes & 255) === 0 && now() > limit) throw STOP; }
async function run(fn, end, id) {
	for (;;) {
		if (now() >= sliceEnd) {
			await new Promise(r => setTimeout(r));
			if (id !== job) throw STOP;
			sliceEnd = now() + SLICE;
		}
		if (now() >= end) return;
		limit = Math.min(end, sliceEnd);
		try { return fn(); } catch (e) { if (e !== STOP) throw e; }
		while (trail.length) take();
		sp = 0;
	}
}

/* 5. 후보 수를 점수순으로 max개까지 */
const mv = new Int16Array(40000), ms = new Int32Array(40000);
let sp = 0;
function add(base, n, max, m, s) {
	let p = base + n;
	if (n === max) { if (s <= ms[p - 1]) return n; p--; } else n++;
	while (p > base && ms[p - 1] < s) { mv[p] = mv[p - 1]; ms[p] = ms[p - 1]; p--; }
	mv[p] = m; ms[p] = s;
	return n;
}

/* 6. VCF: 4만 이어서 이기기. VCT: 열린 3도 섞기. 이기는 첫 수, 없으면 -1 */
const VN = 1 << 16, vKey = new Int32Array(VN), vDepth = new Int8Array(VN), vMove = new Int16Array(VN);
function memo(c, salt, depth, solve) {
	const vk = (c ? ~h2 : h2) ^ salt, slot = (h1 ^ salt ^ (c ? 0x55555 : 0)) & (VN - 1);
	if (vKey[slot] === vk && (vMove[slot] < 0 ? vDepth[slot] >= depth : vDepth[slot] <= depth)) return vMove[slot];
	const base = sp, m = solve(base);
	sp = base;
	vKey[slot] = vk; vDepth[slot] = depth; vMove[slot] = m;
	return m;
}
function forced(c, next) {
	if (has(c, FIVE) > 1) return true;
	const r = find(c, FIVE), o = 1 - c;
	if (banned(o, r)) return true;
	put(r, o);
	const win = next() >= 0;
	take();
	return win;
}
function vcf(c, depth) {
	tick();
	if (has(c, FIVE)) return find(c, FIVE);
	const o = 1 - c;
	if (depth <= 0 || has(o, FIVE) > 1) return -1;
	if (!(has(c, FOUR) + has(c, T43) + has(c, OPEN4) + (c ? 0 : has(0, RISK)))) return -1;
	return memo(c, 0, depth, base => {
		const only = has(o, FIVE) ? find(o, FIVE) : -1;
		let n = 0;
		for (let i = 0; i < CELLS; i++) {
			const g = grade[c * CELLS + i];
			if (bd[i] || !isFour(g) || (only >= 0 && i !== only)) continue;
			if (g === RISK && (!makesFour(c, i) || banned(c, i))) continue;
			n = add(base, n, 24, i, val(c, i) + (g === OPEN4 ? 999 : 0));
		}
		sp = base + n;
		for (let k = base; k < base + n; k++) {
			put(mv[k], c);
			const win = !has(o, FIVE) && has(c, FIVE) > 0 && forced(c, () => vcf(c, depth - 1));
			take();
			if (win) return mv[k];
		}
		return -1;
	});
}
function vct(c, depth, vd) {
	const w = vcf(c, vd), o = 1 - c;
	if (w >= 0 || depth <= 0) return w;
	if (has(o, FIVE) > 1) return -1;
	return memo(c, 0x2f6b1, depth, base => {
		const only = has(o, FIVE) ? find(o, FIVE) : -1, next = () => vct(c, depth - 1, vd);
		let n = 0;
		for (let i = 0; i < CELLS; i++) {
			const g = grade[c * CELLS + i];
			if (bd[i] || g < THREE || (only >= 0 && i !== only) || banned(c, i)) continue;
			n = add(base, n, 12, i, val(c, i) + (val(o, i) >> 1));
		}
		sp = base + n;
		for (let k = base; k < base + n; k++) {
			put(mv[k], c);
			let win = false;
			if (has(o, FIVE)) win = false;
			else if (has(c, FIVE)) win = forced(c, next);
			else if (vcf(o, vd) < 0 && vcf(c, vd) >= 0) { // 3이면 막는 수를 모두 이겨야 한다
				const b2 = sp;
				let m = 0;
				for (let i = 0; i < CELLS; i++) {
					if (bd[i] || !(isFour(grade[c * CELLS + i]) || isFour(grade[o * CELLS + i])) || banned(o, i)) continue;
					m = add(b2, m, 24, i, val(c, i));
				}
				sp = b2 + m; win = true;
				for (let q = b2; q < b2 + m && win; q++) { put(mv[q], o); win = next() >= 0; take(); }
				sp = b2;
			}
			take();
			if (win) return mv[k];
		}
		return -1;
	});
}

/* 7. Alpha-beta 탐색 */
const WIN = 30000, MATE = 29000, TN = 1 << 17;
const tKey = new Int32Array(TN), tScore = new Int16Array(TN), tMove = new Int16Array(TN), tInfo = new Int16Array(TN);
const tSlot = c => (h1 ^ (c ? 0x2aaaa : 0)) & (TN - 1), tHit = (c, slot) => tKey[slot] === (c ? ~h2 : h2);
let cfg = LEVELS[5];
const evaluate = c => Math.max(-MATE + 1, Math.min(MATE - 1, pot[c] + (pot[c] >> 2) - pot[1 - c]));
function listMoves(c, base, width, first) {
	const o = 1 - c, urgent = has(o, OPEN4) > 0;
	let n = 0;
	for (let i = 0; i < CELLS; i++) {
		const a = grade[c * CELLS + i], b = grade[o * CELLS + i];
		if (bd[i] || !(a | b) || (urgent && !isFour(a) && !isFour(b)) || banned(c, i)) continue;
		n = add(base, n, width, i, i === first ? 1e6 : val(c, i) * 5 + val(o, i) * 4);
	}
	return n;
}
function search(c, depth, alpha, beta, ply) {
	tick();
	const o = 1 - c;
	if (has(c, FIVE)) return WIN - ply - 1;
	let only = -1;
	if (has(o, FIVE)) {
		only = find(o, FIVE);
		if (has(o, FIVE) > 1 || banned(c, only)) return -(WIN - ply - 2);
	} else {
		if (has(c, OPEN4)) return WIN - ply - 3;
		if (depth <= 0) {
			if (cfg.vcf && has(c, FOUR) + has(c, T43) > 0 && vcf(c, Math.min(cfg.vcf, 8)) >= 0) return WIN - ply - 5;
			if (!has(o, OPEN4) || ply > 40) return evaluate(c);
			depth = 1; // 열린 3은 끝까지 본다
		}
	}
	const a0 = alpha, slot = tSlot(c), base = sp;
	let first = -1, n = 1;
	if (tHit(c, slot)) {
		const info = tInfo[slot], flag = info & 3;
		let s = tScore[slot];
		first = tMove[slot];
		if (s > MATE) s -= ply; else if (s < -MATE) s += ply;
		if ((info >> 2) >= depth && (flag === 0 || (flag === 1 && s >= beta) || (flag === 2 && s <= alpha))) return s;
	}
	if (only >= 0) mv[base] = only;
	else n = listMoves(c, base, ply ? Math.max(6, cfg.width - 4 - ply) : cfg.width, first);
	if (!n) return has(o, OPEN4) ? -(WIN - ply - 4) : 0;
	sp = base + n;
	const next = only >= 0 && ply < 40 ? depth : depth - 1;
	let best = -WIN, bm = mv[base];
	for (let k = 0; k < n && alpha < beta; k++) {
		const m = mv[base + k];
		let s;
		put(m, c);
		if (!k) s = -search(o, next, -beta, -alpha, ply + 1);
		else {
			const cut = depth > 2 && k > 3 && !has(c, FIVE) && !has(c, OPEN4) ? 1 : 0;
			s = -search(o, next - cut, -alpha - 1, -alpha, ply + 1);
			if (s > alpha && (cut || s < beta)) s = -search(o, next, -beta, -alpha, ply + 1);
		}
		take();
		if (s > best) { best = s; bm = m; }
		if (s > alpha) alpha = s;
	}
	sp = base;
	tKey[slot] = c ? ~h2 : h2; tMove[slot] = bm;
	tScore[slot] = best > MATE ? best + ply : best < -MATE ? best - ply : best;
	tInfo[slot] = depth << 2 | (best >= beta ? 1 : best <= a0 ? 2 : 0);
	return best;
}

/* 8. 렌주 26주형: 천원 (0,0), 2수 (0,1) 직접 또는 (1,1) 간접, [3수 x, 3수 y, 이름] */
const DIRECT = [[0, 2, '한성(寒星)'], [1, 2, '계월(溪月)'], [2, 2, '소성(疎星)'], [1, 1, '화월(花月)'], [2, 1, '잔월(殘月)'],
	[1, 0, '우월(雨月)'], [2, 0, '금성(金星)'], [0, -1, '송월(松月)'], [1, -1, '구월(丘月)'], [2, -1, '신월(新月)'],
	[0, -2, '서성(瑞星)'], [1, -2, '산월(山月)'], [2, -2, '유성(遊星)']];
const INDIRECT = [[2, 2, '장성(長星)'], [2, 1, '협월(峽月)'], [2, 0, '항성(恒星)'], [2, -1, '수월(水月)'], [2, -2, '유성(流星)'],
	[1, 0, '운월(雲月)'], [1, -1, '포월(浦月)'], [1, -2, '남월(嵐月)'], [0, -1, '은월(銀月)'], [0, -2, '명성(明星)'],
	[-1, -1, '사월(斜月)'], [-1, -2, '명월(名月)'], [-2, -2, '혜성(彗星)']];
const TURN = Array.from({ length: 8 }, (_, k) => (x, y) => {
	const [a, b] = k & 4 ? [y, x] : [x, y];
	return [k & 1 ? -a : a, k & 2 ? -b : b];
});
const xy = i => [i % 15 - 7, 7 - (i / 15 | 0)], cell = (x, y) => (7 - y) * 15 + x + 7;
const pick = a => a[Math.random() * a.length | 0];
function openingName(moves) {
	if (moves.length < 3 || moves[0] !== CENTER) return '';
	for (const f of TURN) {
		const [ax, ay] = f(...xy(moves[1])), [bx, by] = f(...xy(moves[2]));
		const hit = ay === 1 && (ax === 0 ? DIRECT : ax === 1 ? INDIRECT : []).find(p => p[0] === bx && p[1] === by);
		if (hit) return hit[2];
	}
	return '';
}
function openingMove(board, stones, c, level) {
	if (!stones) return CENTER;
	if (board[CENTER] !== 1) return -1;
	if (stones === 1 && c) return cell(...pick(TURN)(...pick([[0, 1], [1, 1]])));
	if (stones !== 2 || c) return -1;
	const w = xy(board.indexOf(2)), g = TURN.find(t => { const [x, y] = t(...w); return y === 1 && (x === 0 || x === 1); });
	if (!g) return -1;
	const list = g(...w)[0] ? INDIRECT : DIRECT;
	const [x, y] = level === 5 ? list[list === DIRECT ? 3 : 6] : pick(list);
	return cell(...TURN.find(t => { const b = g(...t(x, y)); return b[0] === x && b[1] === y; })(x, y));
}

/* 9. 한 수 고르기: { move, why }. 취소되면 null */
async function forcedWin(c, start, id) {
	let m = await run(() => vcf(c, cfg.vcf), start + cfg.ms * 0.25, id);
	if (m >= 0) return [m, 'vcf'];
	for (let d = 1; d <= cfg.vct && !has(1 - c, FIVE) && m !== undefined; d++) {
		m = await run(() => vct(c, d, 6), start + cfg.ms * 0.4, id);
		if (m >= 0) return [m, 'vct'];
	}
}
async function choose(board, color, level) {
	const id = ++job, c = color - 1, o = 1 - c, start = now();
	cfg = LEVELS[level];
	load(board);
	sliceEnd = now() + SLICE;
	const until = part => start + cfg.ms * part;
	const done = (move, why) => {
 // 흑의 금수는 어떤 경로로도 나갈 수 없다
		const ok = i => !board[i] && !(c === 0 && Renju.isForbidden(board, i)), far = i => Math.hypot(...xy(i));
		if (move < 0 || !ok(move)) move = [...board.keys()].filter(ok).sort((a, b) => far(a) - far(b))[0] ?? -1;
		return { move, why };
	};
	try {
		const book = openingMove(board, board.filter(Boolean).length, c, level);
		if (book >= 0) return done(book, 'book');
		if (has(c, FIVE)) return done(find(c, FIVE), 'five');
		if (has(o, FIVE) && Math.random() < cfg.see4) return done(find(o, FIVE), 'block5');

		const blind = Math.random() >= cfg.see3;
		if (!cfg.depth) {
			let best = -1e9, move = -1;
			for (let i = 0; i < CELLS; i++) {
				if (bd[i] || !(grade[i] | grade[CELLS + i]) || banned(c, i)) continue;
				const yours = blind && grade[o * CELLS + i] >= FOUR ? 20 : val(o, i);
				const v = val(c, i) + yours * 0.8 + Math.random() * cfg.noise;
				if (v > best) { best = v; move = i; }
			}
			return done(move, 'shape');
		}

		const win = await forcedWin(c, start, id);
		if (win) return done(...win);

 // 상대에게 VCF가 있으면 깨는 수만 남긴다
		let list = [];
		const n = listMoves(c, 0, Math.max(cfg.width, 24), -1);
		for (let k = 0; k < n; k++) list.push({ m: mv[k], s: 0 });
		if (cfg.vcf > 1 && list.length > 1) {
			const safe = await run(() => vcf(o, cfg.vcf) >= 0 &&
				list.filter(x => { put(x.m, c); const ok = vcf(o, cfg.vcf) < 0; take(); return ok; }), until(0.55), id);
			if (safe && safe.length) list = safe;
		}
		if (!list.length) return done(-1, 'shape');
		if (blind && has(o, OPEN4)) return done(list[Math.random() * Math.min(6, list.length) | 0].m, 'shape');
		list = list.slice(0, cfg.width);

		let best = list[0];
		const deepen = d => {
			let alpha = -WIN;
			for (const x of list) {
				put(x.m, c);
				if (cfg.noise || x === list[0]) x.t = -search(o, d - 1, -WIN, WIN, 1);
				else {
					x.t = -search(o, d - 1, -alpha - 1, -alpha, 1);
					if (x.t > alpha) x.t = -search(o, d - 1, -WIN, -alpha, 1);
				}
				take();
				if (x.t > alpha) { alpha = x.t; best = x; }
			}
			return true;
		};
		for (let d = 1; d <= cfg.depth; d++) {
			if (!await run(() => deepen(d), until(1), id)) break;
			for (const x of list) x.s = x.t;
			list.sort((a, b) => b.s - a.s);
			best = list[0];
			if (Math.abs(best.s) > MATE || list.length === 1) break;
		}
		if (cfg.noise && Math.abs(best.s) < MATE) {
			for (const x of list) x.t = x.s + (Math.random() + Math.random() - 1) * cfg.noise;
			best = list.reduce((a, b) => b.t > a.t ? b : a);
		}
		return done(best.m, 'shape');
	} catch (e) { if (e === STOP) return null; throw e; }
}

/* 10. 힌트, 복기 */
const REASONS = {
	book: '이름 있는 오프닝 자리', five: '다섯을 완성하는 수', block5: '상대의 5목을 막는 수', vcf: '4를 이어서 이기는 수순의 첫 수',
	vct: '4와 열린 3으로 몰아가는 수순의 첫 수', open4: '열린 4를 만드는 수', stop4: '상대가 열린 4를 만들기 전에 막는 수', four3: '4·3을 만드는 수',
	stop43: '상대의 4·3 자리를 먼저 차지하는 수', four: '4로 상대의 응수를 묶는 수', three: '열린 3을 만드는 수', shape: '모양을 넓히는 수'
};
async function hint(board, color) {
	const r = await choose(board, color, 4), c = color - 1;
	if (!r || r.move < 0) return null;
	load(board);
	const mine = grade[c * CELLS + r.move], yours = grade[(1 - c) * CELLS + r.move], fork = g => g === T43 || g === T33;
	const why = r.why !== 'shape' ? r.why : mine === OPEN4 ? 'open4' : yours === OPEN4 ? 'stop4' : fork(mine) ? 'four3'
		: fork(yours) ? 'stop43' : makesFour(c, r.move) ? 'four' : mine === THREE ? 'three' : 'shape';
	return { move: r.move, text: REASONS[why] };
}
// rate는 color가 이길 비율(0~1), best는 추천 수
async function analyze(board, color, time) {
	const id = ++job, c = color - 1, start = now();
	cfg = { ...LEVELS[4], ms: time, vct: 6 };
	load(board);
	let score = 0, best = -1;
	try {
		const win = await forcedWin(c, start, id);
		if (win) return { rate: 1, best: win[0] };
		for (let d = 1; d <= 10 && Math.abs(score) < MATE; d++) {
			const s = await run(() => search(c, d, -WIN, WIN, 0), start + time, id), slot = tSlot(c);
			if (s === undefined) break;
			score = s;
			if (tHit(c, slot)) best = tMove[slot];
		}
	} catch (e) { if (e === STOP) return null; throw e; }
	return { rate: 1 / (1 + Math.exp(-score / 210)), best };
}
return { LEVELS, warm, choose, hint, analyze, openingName, cancel: () => { job++; } };
})();
