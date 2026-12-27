/* Rating: Elo 점수와 급·단 */
const Rating = (() => {
const START = 1200, FLOOR = 100, PLACEMENT = 10, MASTER = 2100;
const AI_RATING = [0, 800, 1100, 1400, 1700, 2000];
const DAN = ['초단', '2단', '3단', '4단', '5단', '6단', '7단', '8단', '9단'];

// yours: AI 점수, score: 1 승, 0.5 무, 0 패
function rate(p, yours, score, plies, assist) {
	const gap = Math.max(-400, Math.min(400, yours - p.rating));
	const expected = 1 / (1 + 10 ** (gap / 400));
	const K = p.games < PLACEMENT ? 60 : Math.max(p.rating, p.peak) >= MASTER ? 16 : 32;
	const note = plies < 10 ? 'too-short' : assist ? 'assist' : score === 1 && p.rating - yours > 400 ? 'too-easy' : '';
	const raw = note ? 0 : K * (score - expected);
	let delta = Math.sign(raw) * Math.round(Math.abs(raw));
	if (!note && score === 1) delta = Math.max(1, delta); // 이기면 최소 1점
	const rating = Math.max(FLOOR, p.rating + delta);
	return { rating, delta: rating - p.rating, games: p.games + 1, peak: Math.max(p.peak, rating), note };
}
// 급은 50점, 단은 100점 간격. next는 다음 단계의 시작 점수
function rank(r) {
	if (r >= 1700) {
		const n = Math.min(8, Math.floor((r - 1700) / 100));
		return { name: DAN[n], from: 1700 + n * 100, next: n < 8 ? 1800 + n * 100 : null };
	}
	const n = Math.max(0, Math.min(17, Math.floor((r - 800) / 50)));
	return { name: 18 - n + '급', from: n ? 800 + n * 50 : FLOOR, next: 850 + n * 50 };
}
// results: 오래된 것부터 이어 쓴 W, D, L
function summary(results) {
	const count = c => results.split(c).length - 1, games = results.length, win = count('W'), draw = count('D');
	const tail = (/(W+|L+)$/.exec(results) || [''])[0];
	return {
		games, win, draw, loss: games - win - draw, winRate: games ? Math.round((win + draw / 2) / games * 100) : null,
		streak: tail[0] === 'L' ? -tail.length : tail.length, recent: results.slice(-10)
	};
}
return { START, PLACEMENT, AI_RATING, rate, rank, summary };
})();
