'use strict';
// 물감 한 방울 (3/13) 말: 토씨, 색 이름, 틀린 색의 이름 짓기, 그림일기 글, 점수 이름

// ── 토씨 ── 앞말의 받침을 보고 고른다. '포도알'처럼 ㄹ 받침 뒤에는 '로'를 쓴다.
const PAIR = { '가': ['이', '가'], '를': ['을', '를'], '는': ['은', '는'], '와': ['과', '와'], '로': ['으로', '로'], '였다': ['이었다', '였다'], '예요': ['이에요', '예요'] };
MG.josa = (word, tail) => {
  const pair = PAIR[tail]; if (!pair) return word + tail;
  const end = (word.charCodeAt(word.length - 1) - 0xAC00) % 28;
  return word + (end && !(tail === '로' && end === 8) ? pair[0] : pair[1]);
};
// '{를} 시켰다' 같은 문장에 이름을 넣는다
MG.fill = (line, name) => line.replace(/\{(.+?)\}/, (all, tail) => MG.josa(name, tail));

// ── 색 이름 ── 가장 가까운 견본의 이름을 부른다
const HUES = `빨간 E8303A,분홍색 F79AB8,진분홍 E85A90,자주색 97405C,주황색 F7802E,살구색 F7BE98,갈색 8A5A36,밤색 5A3A2C,황토색 C8923A,노란 FADB2E,연노란 FBF09A,겨자색 BFAE3A,올리브색 7F7A36,연두색 A5CC4A,초록색 4A9A4A,진초록 2F5F48,쑥색 7F9A78,민트색 A0D4B8,청록색 2A8F86,하늘색 8CC4F5,파란 2F80DC,남색 284C7E,보라색 6A4E9A,연보라 B3A3D8,하얀 FAFAFA,회색 A9A9A9,진회색 6A6A6A,까만 3A3A3A,베이지색 D9CDA8`
  .split(',').map(v => ({ name: v.slice(0, -7), eye: MG.eye(MG.rgb('#' + v.slice(-6))) }));
const nearest = (list, eye) => list.reduce((best, v) => { const far = MG.far(v.eye, eye); return far < best.far ? { v, far } : best; }, { far: Infinity });
MG.hue = eye => nearest(HUES, eye).v.name;

// ── 틀린 색에 이름 붙이기 ──
// 엉뚱한 이름표에 가까운 색이 있으면 그 이름('로제 떡볶이')을 부르고, 조금 떨어져 있으면 어떻게 다른지 앞에 붙인다('그늘진 로제 떡볶이').
// 가까운 이름이 없으면 '보라색 떡볶이', 원래 색과 비슷하면 '햇빛 받은 떡볶이'나 '불그스름한 떡볶이'가 된다.
const NEAR = 11, CLOSE = 15, SAME = 12;
MG.call = (part, goal, mine) => {
  if (goal.join() === mine.join()) return { kind: 'same', name: part.name, far: 0 };
  const want = MG.eye(MG.mix(goal)), got = MG.eye(MG.mix(mine)), far = MG.far(want, got);
  const alt = nearest(part.alts, got);
  if (alt.far < CLOSE && alt.far < far) return { kind: 'alt', base: alt.v.name, name: (alt.far < NEAR ? '' : MG.shift(alt.v.eye, got) + ' ') + alt.v.name, far };
  const hue = MG.hue(got);
  if (far >= SAME && hue !== MG.hue(want)) return { kind: 'hue', name: hue + ' ' + part.name, far };
  return { kind: 'bit', name: MG.shift(want, got) + ' ' + part.name, far };
};
// 다 맞힌 색에 하는 농담: 한 방울만 달랐으면 무엇이 될 뻔했는지. 원래 색과 가장 많이 다른 것을 고르고, 없으면 null이다.
MG.brink = (part, goal) => {
  let best = null;
  goal.forEach((n, a) => { if (n) goal.forEach((m, b) => {
    if (a === b) return;
    const mine = goal.slice(); mine[a]--; mine[b]++; const call = MG.call(part, goal, mine);
    if (call.kind === 'alt' && call.name === call.base && (!best || call.far > best.far)) best = call;
  }); });
  return best;
};
// 원래 색에서 어느 쪽으로 벗어났는지 한마디로
const TURN = [[20, '불그스름한'], [100, '누르스름한'], [145, '초록빛 도는'], [250, '푸르스름한'], [310, '보랏빛 도는']];   // 색조 각도
const angle = (a, b) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
MG.shift = (want, got) => {
  const light = got[0] - want[0], vivid = MG.vivid(got) - MG.vivid(want), a = got[1] - want[1], b = got[2] - want[2];
  const turn = Math.sqrt(Math.max(0, a * a + b * b - vivid * vivid));   // 진하기 말고 색조만 돌아간 만큼
  const most = Math.max(Math.abs(light), 2 * Math.abs(vivid), 2 * turn);
  if (most === Math.abs(light)) return light > 0 ? '햇빛 받은' : '그늘진';
  if (MG.vivid(want) < 3 || MG.vivid(got) < 3) {   // 둘 중 하나가 회색에 가까우면 달라진 방향 그대로
    if (MG.vivid(got) < 3) return '물 빠진';
    const to = angle(a, b), gap = v => Math.min(Math.abs(v - to), 360 - Math.abs(v - to));
    return TURN.reduce((p, q) => (gap(q[0]) < gap(p[0]) ? q : p))[1];
  }
  if (most === 2 * Math.abs(vivid)) return vivid > 0 ? '덧칠한' : '물 탄';
  const from = angle(want[1], want[2]), up = (angle(got[1], got[2]) - from + 360) % 360 < 180;
  const ahead = v => ((up ? v - from : from - v) - 12 + 720) % 360;   // 돌아간 쪽에서 처음 만나는 색
  return TURN.reduce((p, q) => (ahead(q[0]) < ahead(p[0]) ? q : p))[1];
};

// ── 점수 이름 ──
const RANK = [[20, '사람 스포이트', '참 잘했어요'], [18, '미술 선생님', '참 잘했어요'], [15, '미술반 반장', '잘했어요'], [12, '미술반', '잘했어요'], [8, '물통 당번', '잘 놀았어요'], [0, '추상화가', '새로운 세계예요']];
MG.rank = score => { const r = RANK.find(v => score >= v[0]); return { name: r[1], stamp: r[2] }; };
MG.score = (rounds, mine) => rounds.reduce((sum, r, i) => sum + MG.hits(r.goal, mine[i]), 0);
// 추억 보정: 내 색이 원래보다 몇 % 선명한지. 회색뿐이면 재지 않는다.
MG.boost = (rounds, mine) => {
  const sum = list => list.reduce((s, drops) => s + MG.vivid(MG.eye(MG.mix(drops))), 0), real = sum(rounds.map(r => r.goal));
  return real < 5 ? null : Math.max(-99, Math.min(99, Math.round((sum(mine) / real - 1) * 100)));
};
MG.boostText = n => (n === null ? '' : n > 2 ? `추억 보정 +${n}%` : n < -2 ? `빛바랜 추억 −${-n}%` : '추억 보정 없음');
MG.boostTip = n => (n === null ? '' : MG.boostText(n) + (n > 2 ? ', 원래보다 선명하게 칠했어요' : n < -2 ? ', 원래보다 흐리게 칠했어요' : ', 원래만큼 선명해요'));

// ── 그림일기 글 ── 원고지 14칸 × 5줄에 맞춘다
MG.COLS = 14; MG.ROWS = 5;
MG.grid = text => {
  const rows = [[]];
  for (const c of text) {
    let row = rows[rows.length - 1];
    if (row.length === MG.COLS) {
      if (c === ' ') continue;                                    // 줄이 바뀌는 자리의 빈칸은 버린다
      if (c === '.' || c === ',') { row[MG.COLS - 1] += c; continue; }  // 마침표는 줄 끝 칸에 함께 적는다
      rows.push(row = []);
    }
    row.push(c);
  }
  return rows;
};
// 첫 문장 + 가장 엉뚱한 일 두세 가지 + 끝 문장. 잘 맞혀서 엉뚱한 일이 모자라면 '될 뻔한' 이야기를 하나 넣는다.
MG.diary = (page, mine) => {
  const pic = MG.PICS[page.id], odd = page.rounds.map((r, i) => ({ part: r.part, ...MG.call(pic.parts[r.part], r.goal, mine[i]) })).filter(c => c.kind !== 'same');
  const weigh = c => ({ alt: 200, hue: 100, bit: 0 })[c.kind] + c.far;
  const fits = text => MG.grid(text).length <= MG.ROWS, lines = list => list.filter(Boolean).join(' ');
  const near = page.rounds.filter((r, i) => r.goal.join() === mine[i].join()).map(r => ({ part: pic.parts[r.part], call: MG.brink(pic.parts[r.part], r.goal) })).filter(v => v.call).sort((a, b) => b.call.far - a.call.far)[0];
  const joke = near ? `하마터면 ${MG.josa(near.part.name, '가')} ${MG.josa(near.call.name, '가')} 될 뻔했다.` : '';
  if (!odd.length) {
    const all = [pic.first, '색이 모두 그대로였다.', joke, '내 눈이 자랑스러웠다.'], text = ' ' + lines(all);
    return fits(text) ? text : ' ' + lines(all.slice(0, 3));
  }
  const write = (list, extra) => ' ' + lines([pic.first, ...list.map(c => MG.fill(pic.parts[c.part].tale, c.name)), extra, pic.last]);
  const fill = extra => {
    let kept = [];
    for (const c of [...odd].sort((a, b) => weigh(b) - weigh(a))) {
      const more = [...kept, c].sort((a, b) => a.part - b.part);
      if (kept.length < (extra ? 2 : 3) && fits(write(more, extra))) kept = more;
    }
    return kept;
  };
  const funny = joke && odd.filter(c => c.kind !== 'bit').length < 2 ? fill(joke) : [];
  return funny.length ? write(funny, joke) : write(fill(''), '');
};
// 친구에게 보내는 글. 정답 방울은 적지 않는다.
MG.letter = (page, mine) => {
  const pic = MG.PICS[page.id], score = MG.score(page.rounds, mine);
  return [`물감 한 방울, ${page.day ? MG.dayText(page.day) + ' 그림일기' : '연습장 ' + page.no + '쪽'}`, `「${pic.day}」 스무 방울 가운데 ${score}방울, ${MG.rank(score).name}`,
    ...page.rounds.map((r, i) => { const c = MG.call(pic.parts[r.part], r.goal, mine[i]), name = pic.parts[r.part].name; return c.kind === 'same' ? `${name} 딱!` : `${name} → ${c.name}`; }),
    page.day === MG.day() ? '피클 미니앱 스토어에서 물감 한 방울을 찾아 오늘 그림을 칠해 보세요.' : page.day ? '피클 미니앱 스토어에서 물감 한 방울을 찾아 보세요.' : `피클 미니앱 스토어에서 물감 한 방울을 찾아 ${page.no}쪽을 펴 보세요.`].join('\n');
};
MG.dayText = day => { const [y, m, d] = day.split('-').map(Number); return `${m}월 ${d}일 ${'일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}요일`; };
