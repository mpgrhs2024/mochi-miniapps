// 스무 번만 굽자 엔진. 화면도 저장도 모르고 불길만 안다. 숫자를 바꾸면 기획서의 확인값이 모두 달라진다.
const TOP = 15, TURNS = 20, SALT = 4;

// 단계 n에서 고를 수 있는 불과 [성공 %, 탈 확률 %]
const odds = n => n < 3
  ? { weak: [[100, 95, 90][n], 0] }
  : { weak: [70 - 5 * (n - 3), 2 + (n - 3 >> 1)], strong: [70 - 6 * (n - 3), 8 + 3 * (n - 3)] };

// 불길 20개. 0~9999이고 클수록 세다. 같은 번호면 누구에게나 같은 불길이 나온다
function fires(no) {
  let a = Math.imul(no + SALT, 2654435761) | 0;
  return Array.from({ length: TURNS }, () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) % 10000;
  });
}
// 날짜의 불 번호. 불 번호로 굽기(1~9999)와 겹치지 않게 100000을 더한다
const dayNo = (y, m, d) => 100000 + Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2027, 0, 1)) / 86400000);

// 한 번 굽기. r은 1 올라감, 0 그대로, -1 탐
function bake(n, fire, u) {
  const [p, q] = odds(n)[fire];
  if (u < p * 100) return { r: 1, n: Math.min(TOP, n + (fire === 'strong' ? 2 : 1)) };
  return u >= 10000 - q * 100 ? { r: -1, n: 0 } : { r: 0, n };
}
// 이 불길로 갈 수 있던 끝. 담기가 +3부터라서 새 반죽으로 갈아타는 것도 +3부터 센다
function limit(us) {
  let at = new Set([0]), best = 0;
  for (const u of us) {
    const next = new Set();
    for (const n of at) for (const m of n < 3 ? [n] : [n, 0])
      for (const f in odds(m)) next.add(bake(m, f, u).n);
    at = next;
    best = Math.max(best, ...at);
    if (best === TOP) break;
  }
  return best;
}
// 친구가 태운 불이면 그 불길이 low 이상이라는 뜻이다. 아는 만큼 확률을 다시 계산한다
const lowFrom = (n, fire) => 10000 - odds(n)[fire][1] * 100;
function oddsWith(n, fire, low = 0) {
  const [p, q] = odds(n)[fire], all = 10000 - low;
  return [Math.max(0, p * 100 - low) / all * 100, Math.min(q * 100, all) / all * 100].map(Math.round);
}
// 친구가 보낸 글에서 태운 불만 읽는다. label은 '12/24'나 '불 번호 4827'. 그날 불과 맞지 않으면 null
function readReport(text, label, no) {
  if (!text.includes(`굽자 ${label} `)) return null;
  const us = fires(no), out = [];
  for (const [, turn, n, name] of text.matchAll(/(\d+)번째 \(\+(\d+) (약불|센불)\)/g)) {
    const fire = name === '센불' ? 'strong' : 'weak';
    if (n < 3 || n >= TOP || !(turn >= 1 && turn <= TURNS) || bake(+n, fire, us[turn - 1]).r !== -1) return null;
    out.push({ turn: +turn, n: +n, fire, low: lowFrom(+n, fire) });
  }
  return out;
}
// 여러 친구의 글을 한꺼번에 붙였을 때 하나씩 나눈다. 마지막 줄에도 앱 이름이 있어서 뒤에 날짜나 번호가 오는 것만 센다
const splitReports = text => text.split(/(?=스무 번만 굽자 (?:\d|불 번호 ))/).filter(s => /^스무 번만 굽자 (?:\d|불 번호 )/.test(s));

// 고른 순서(w 약불, s 센불, p 담기)를 불길에 대고 처음부터 다시 굽는다. 저장하는 것은 이 순서뿐이라 결과는 언제나 여기서 나온다
function replay(no, order, done) {
  const us = fires(no), g = { no, us, n: 0, turn: 0, plate: [], burns: [], bakes: [], order: '', done: false };
  for (const c of String(order || '')) {
    if (g.turn >= TURNS) break;
    if (c === 'p') {
      if (g.n < 3) continue;
      g.plate.push({ n: g.n, turn: g.turn });
      g.n = 0;
    } else if (c === 'w' || c === 's') {
      const from = g.n, fire = c === 's' && from >= 3 ? 'strong' : 'weak', out = bake(from, fire, us[g.turn++]);
      const b = { turn: g.turn, from, fire, r: out.r, to: out.n };
      g.bakes.push(b);
      if (out.r < 0) g.burns.push({ turn: g.turn, n: from, fire });
      g.n = out.n;
      if (g.n === TOP) { g.plate.push({ n: TOP, turn: g.turn }); g.n = 0; }
    } else continue;
    g.order += c;
  }
  // 스무 번을 다 썼거나 일찍 끝냈으면 틀에 남은 것도 담긴다
  if (g.turn >= TURNS || (done && g.plate.length)) g.done = true;
  g.best = Math.max(0, g.done ? g.n : 0, ...g.plate.map(p => p.n));
  g.left = TURNS - g.turn;
  return g;
}
