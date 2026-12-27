'use strict';
// 물감 한 방울 (4/13) 저장. 이름은 모두 mulgam: 으로 시작하고 항목마다 따로 둔다.
// 앱을 열기만 해서는 아무것도 쓰지 않는다. 고칠 때는 언제나 바로 앞에서 다시 읽는다.
// 저장 공간이 꽉 차면 읽기는 되고 쓰기만 막힌다. 못 쓴 것은 memory에 들고 있다가 저장된 옛것보다 먼저 읽고, 다음에 쓸 때 함께 다시 쓴다.
MG.canSave = true;
const memory = {};
MG.read = key => {
  let raw = memory[key];
  try { if (raw === undefined) raw = localStorage.getItem('mulgam:' + key); } catch (e) { MG.canSave = false; }
  try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
};
MG.write = (key, value) => {
  memory[key] = JSON.stringify(value);
  for (const k of Object.keys(memory)) try { localStorage.setItem('mulgam:' + k, memory[k]); delete memory[k]; } catch (e) { /* 자리가 날 때까지 들고 있는다 */ }
  MG.canSave = !Object.keys(memory).length;
};
MG.keys = start => {
  const names = new Set(Object.keys(memory));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('mulgam:')) names.add(k.slice(7)); } } catch (e) { MG.canSave = false; }
  return [...names].filter(k => k.startsWith(start));
};
MG.forget = keys => keys.forEach(k => { delete memory[k]; try { localStorage.removeItem('mulgam:' + k); } catch (e) { MG.canSave = false; } });

// ── 하던 쪽 ── { 본: 색을 본 차례 수, 답: ['11000', ...], 수묵: 0|1, 날씨: 0~4, 끝: 0|1 }
// 부서졌거나 규칙에 맞지 않는 기록은 없는 것으로 본다.
const sound = r => r && typeof r === 'object' && Array.isArray(r.답) && r.답.length <= 5 && r.답.every((a, i) => typeof a === 'string' && /^\d{5}$/.test(a) && MG.count(a).reduce((x, y) => x + y) === i + 2);
MG.dayOf = day => { const r = MG.read('day:' + day); return sound(r) ? { ...r, 본: Math.max(r.답.length, Math.min(5, Number(r.본) || 0)) } : null; };
MG.bookOf = () => { const r = MG.read('page'); return sound(r) && Number.isInteger(r.쪽) && r.쪽 >= 1 && r.쪽 <= 9999 ? { ...r, 본: Math.max(r.답.length, Math.min(5, Number(r.본) || 0)) } : null; };
MG.keep = (page, part) => {
  const key = page.day ? 'day:' + page.day : 'page', old = page.day ? MG.dayOf(page.day) : MG.bookOf();
  const same = old && (page.day || old.쪽 === page.no) && Boolean(old.수묵) === Boolean(page.ink);
  MG.write(key, { ...(page.day ? {} : { 쪽: page.no }), 본: 0, 답: [], 수묵: page.ink ? 1 : 0, ...(same ? old : {}), ...part });
};
MG.setting = () => ({ 소리: true, 수묵: false, ...(MG.read('set') || {}) });

// ── 모으는 것 ── 차례 하나를 마칠 때마다 엉뚱한 이름과 눈 성적을 더한다
const FAMILY = [[25, '빨강과 분홍'], [75, '주황과 갈색'], [115, '노랑'], [200, '초록'], [285, '파랑'], [335, '보라'], [361, '빨강과 분홍']];
MG.family = eye => (MG.vivid(eye) < 3 ? '회색' : FAMILY.find(f => (Math.atan2(eye[2], eye[1]) * 180 / Math.PI + 360) % 360 < f[0])[1]);
const two = n => Math.round(n * 100) / 100;
MG.collect = (id, round, drops) => {
  const part = MG.PICS[id].parts[round.part], call = MG.call(part, round.goal, drops), key = `${id}-${round.part}`;
  let fresh = false;
  if (call.kind === 'alt') {
    const dex = MG.read('dex') || {}, list = Array.isArray(dex[key]) ? dex[key] : [];
    if (!list.includes(call.base)) { fresh = true; MG.write('dex', { ...dex, [key]: [...list, call.base] }); }
  }
  const want = MG.eye(MG.mix(round.goal)), got = MG.eye(MG.mix(drops)), eye = MG.read('eye') || {}, name = MG.family(want), old = eye[name] || {}, plus = (k, v) => two((Number(old[k]) || 0) + v);
  MG.write('eye', { ...eye, [name]: { 문제: plus('문제', 1), 맞음: plus('맞음', MG.hits(round.goal, drops)), 방울: plus('방울', round.goal.reduce((a, b) => a + b)), 원래: plus('원래', MG.vivid(want)), 내것: plus('내것', MG.vivid(got)) } });
  return { ...call, fresh };
};
// 눈 성적표: 문제를 열 개 넘게 풀면 가장 잘 맞힌 색과 자주 틀린 색을 알려 준다
MG.habit = () => {
  const eye = MG.read('eye') || {}, rows = Object.keys(eye).map(name => { const v = eye[name] || {}; return { name, n: Number(v.문제) || 0, hit: Math.min(1, (Number(v.맞음) || 0) / (Number(v.방울) || 1)), real: Number(v.원래) || 0, mine: Number(v.내것) || 0 }; }).filter(r => r.n > 0);
  const n = rows.reduce((s, r) => s + r.n, 0), sum = k => rows.reduce((s, r) => s + r[k], 0), sure = rows.filter(r => r.n >= 3).sort((a, b) => b.hit - a.hit);
  return { n, rows: rows.sort((a, b) => b.n - a.n), boost: sum('real') > 5 ? Math.max(-99, Math.min(99, Math.round((sum('mine') / sum('real') - 1) * 100))) : null, good: n >= 10 && sure.length > 1 ? sure[0] : null, bad: n >= 10 && sure.length > 1 ? sure[sure.length - 1] : null };
};
// 한 쪽을 다 칠했을 때. 같은 쪽을 두 번 세지 않는다.
MG.finish = (page, mine) => {
  const score = MG.score(page.rounds, mine), sum = MG.read('sum') || {}, old = page.day ? MG.dayOf(page.day) : MG.bookOf();
  if (old && !old.끝) {
    MG.write('sum', { 장: (Number(sum.장) || 0) + 1, 최고: Math.max(Number(sum.최고) || 0, score) });
    MG.keep(page, { 끝: 1 });
  }
  MG.tell(page, mine);
};
// 피클이 읽을 내용. 알아보기 쉽게 한글 이름으로 적는다.
MG.tell = (page, mine) => {
  const habit = MG.habit(), now = { 앱: '물감 한 방울' };
  if (page && mine.length === 5) {
    const pic = MG.PICS[page.id], score = MG.score(page.rounds, mine);
    Object.assign(now, {
      무엇: page.day ? (page.day === MG.day() ? '오늘의 그림일기' : '지난 그림일기') : `연습장 ${page.no}쪽`, 날짜: page.day || MG.day(), 그림: pic.day, 맞힌방울: score, 전체방울: 20, 별명: MG.rank(score).name, 추억보정: MG.boostText(MG.boost(page.rounds, mine)) || '재지 않음',
      칠한것: page.rounds.map((r, i) => ({ 곳: pic.parts[r.part].name, 내가칠한색: MG.call(pic.parts[r.part], r.goal, mine[i]).name, 맞힌방울: `${i + 2}개 중 ${MG.hits(r.goal, mine[i])}개` })),
      일기: MG.diary(page, mine).trim(),
    });
  }
  now.눈성적표 = { 푼문제: habit.n, 잘맞히는색: habit.good ? habit.good.name : '아직 몰라요', 자주틀리는색: habit.bad ? habit.bad.name : '아직 몰라요', 전체추억보정: MG.boostText(habit.boost) || '재지 않음' };
  MG.write('now', now);
};
