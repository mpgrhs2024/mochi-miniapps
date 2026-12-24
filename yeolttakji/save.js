'use strict';
// 열딱지 (3/7) 기록과 날짜. 저장 이름은 모두 tp: 로 시작하고 항목마다 따로 둔다.
// 앱을 열기만 해서는 아무것도 쓰지 않는다.
TP.canSave = true;
const memory = {};

TP.read = key => {
  let raw = memory[key];
  try { const kept = localStorage.getItem('tp:' + key); if (kept !== null) raw = kept; } catch (e) { TP.canSave = false; }
  try { return raw === undefined ? null : JSON.parse(raw); } catch (e) { return null; }
};
TP.write = (key, value) => {
  memory[key] = JSON.stringify(value);
  try { localStorage.setItem('tp:' + key, memory[key]); } catch (e) { TP.canSave = false; }
};
TP.keys = start => {
  const names = new Set(Object.keys(memory));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('tp:')) names.add(k.slice(3)); } } catch (e) { TP.canSave = false; }
  return [...names].filter(k => k.startsWith(start));
};
TP.forget = keys => keys.forEach(k => { delete memory[k]; try { localStorage.removeItem('tp:' + k); } catch (e) { TP.canSave = false; } });

// 한국 날짜 (UTC보다 9시간 빠름). 해외에 있어도 모두 같은 날 같은 판을 푼다.
TP.today = () => {
  const t = new Date(new Date().getTime() + 9 * 60 * 60000), two = n => String(n).padStart(2, '0');
  return t.getUTCFullYear() + '-' + two(t.getUTCMonth() + 1) + '-' + two(t.getUTCDate());
};
TP.dayText = date => {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일 ${'일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}요일`;
};
TP.won = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// 지운 칸을 한 줄에 수 하나(0~511)로 적는다
TP.pack = cells => Array.from({ length: TP.H }, (_, y) => cells.slice(y * TP.W, y * TP.W + TP.W).reduce((s, n) => s * 2 + (n ? 0 : 1), 0));
TP.unpack = rows => rows.flatMap(row => Array.from({ length: TP.W }, (_, x) => row >> TP.W - 1 - x & 1));

// 부서졌거나 모르는 모양의 기록은 없는 것으로 본다
TP.score = key => { const r = TP.read(key); return r && Number.isFinite(r.점수) ? r : null; };
TP.count = () => { const c = TP.read('count') || {}; return { 판: Number(c.판) || 0, 올클리어: Number(c.올클리어) || 0 }; };

const beats = (a, b) => !b || a.점수 > b.점수 || a.점수 === b.점수 && a.지운칸 > b.지운칸;

// 끝난 판을 저장한다. 결과 화면이 나오기 전에 먼저 부른다.
TP.record = run => {
  const now = {
    점수: run.score, 지운칸: run.gone, 콤보: run.bestCombo, 올클리어: run.gone === TP.N, 날짜: run.date, 자리: TP.pack(run.cells),
  };
  const kind = run.mode === 'day' ? 'best:day' : 'best:free', before = TP.score(kind), fresh = beats(now, before);
  if (fresh) TP.write(kind, now);
  if (run.mode === 'day') {
    const day = TP.score('day:' + run.date), times = (day && day.판수 || 0) + 1;
    TP.write('day:' + run.date, { ...(beats(now, day) ? now : day), 판수: times });
  }
  const count = TP.count();
  TP.write('count', { 판: count.판 + 1, 올클리어: count.올클리어 + (now.올클리어 ? 1 : 0) });
  const best = fresh ? now.점수 : before.점수, line = TP.nudge(run, before);
  // 방금 결과. 자랑 글을 부탁받은 피클이 알아보기 쉽게 한글 이름으로 적는다
  TP.write('now', {
    앱: '열딱지', 모드: TP.modeText(run.mode), 날짜: run.date, 점수: now.점수, 지운칸: now.지운칸, 전체칸: TP.N,
    최대콤보: now.콤보, 올클리어: now.올클리어, 최고기록: best, 새기록: fresh, 한줄: line,
  });
  return { ...now, best, badge: !before ? '첫 기록' : fresh ? '새 기록' : '', line };
};
TP.modeText = mode => mode === 'day' ? '오늘의 판' : '자유 판';

// 결과 화면의 아쉬운 한 줄. 가장 가까운 목표 하나만 말한다.
TP.nudge = (run, before) => {
  const rest = TP.N - run.gone, short = before ? before.점수 - run.score : -1;
  if (!rest) return (run.left ? `${Math.ceil(run.left)}초를 남기고` : '마지막 순간에') + ' 108칸을 모두 지웠어요!';
  if (run.why === 'stuck') return `더 지울 묶음이 없었어요. 큰 숫자부터 지우면 덜 막혀요.`;
  if (rest <= 20) return `${rest}칸만 더 지우면 올클리어!`;
  if (before && short < 0) return `최고 기록을 ${TP.won(-short)}점 넘었어요!`;
  if (short > 0 && short <= 100) return `${TP.won(short)}점만 더 모으면 최고 기록!`;
  // 다음 5칸과 다음 50점 가운데 더 가까운 쪽 (한 칸이 10점). 언제나 다섯 칸 안쪽이다.
  const cells = 5 - run.gone % 5, points = 50 - run.score % 50;
  return cells * 10 <= points ? `${cells}칸만 더 지우면 ${run.gone + cells}칸!` : `${points}점만 더 모으면 ${TP.won(run.score + points)}점!`;
};
