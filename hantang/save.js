'use strict';
// 한 탕 한 마리 (9/14) 저장. 항목마다 따로 적는다. 저장이 막힌 곳에서도 게임은 된다.
// 앱을 열기만 해서는 아무것도 쓰지 않는다. 시각은 적지 않고 걸린 초만 적는다.
HT.save = (() => {
  const HEAD = 'tang:', held = new Map(), two = x => Math.round(x * 100) / 100;
  const read = key => {
    try { const text = held.has(key) ? held.get(key) : localStorage.getItem(HEAD + key); return text === null ? null : JSON.parse(text); } catch { return null; }
  };
  const write = (key, value) => {
    const text = JSON.stringify(value);
    try { localStorage.setItem(HEAD + key, text); held.delete(key); } catch { held.set(key, text); }
  };
  const drop = key => { held.delete(key); try { localStorage.removeItem(HEAD + key); } catch { /* 막혀 있으면 그대로 둔다 */ } };
  const num = (x, low, high) => typeof x === 'number' && x >= low && x <= high;

  // 기록 하나: { 초, 귀띔, 때, 그날 } <-> { sec, hints, times, fresh }
  const record = key => {
    const r = read(key);
    if (!r || !num(r['초'], .01, 1e6) || !num(r['귀띔'], 0, 999) || !Array.isArray(r['때']) || r['때'].some(t => !num(t, 0, 1e6))) return null;
    return { sec: r['초'], hints: r['귀띔'], times: r['때'], fresh: r['그날'] === true };
  };
  const day = date => record('day:' + date), stage = i => record('stage:' + (i + 1));
  // 더 빠른 기록만 남긴다. 그날 풀었다는 도장은 한 번 찍으면 그대로다
  const finish = run => {
    const key = run.day ? 'day:' + run.day : 'stage:' + (run.stage + 1), old = record(key), best = !old || run.sec < old.sec ? run : old;
    const next = { 초: two(best.sec), 귀띔: best.hints, 때: best.times.map(two) };
    if (run.day) next['그날'] = !!(run.fresh || old && old.fresh);
    write(key, next);
    return old;
  };

  const SET = { once: ['한번에', false], pebble: ['조약돌', true], clock: ['시계', true], sound: ['소리', true], move: ['움직임', true] };
  let set = null;
  const setting = name => { set = set || read('set') || {}; const [key, plain] = SET[name]; return typeof set[key] === 'boolean' ? set[key] : plain; };
  const change = (name, on) => { setting(name); set = { ...set, [SET[name][0]]: on }; write('set', set); };
  const calm = () => !setting('move') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 하던 판. 오늘의 판과 단계를 따로 하나씩 적어 둔다. kind는 'day'나 'stage'
  const play = kind => {
    const p = read('play:' + kind), cells = list => Array.isArray(list) && list.every(c => Number.isInteger(c) && c >= 0 && c < 64);
    if (!p || typeof p['판'] !== 'string' || !cells(p['수달']) || !cells(p['돌']) || !num(p['초'], 0, 1e6) || !num(p['귀띔'], 0, 999) || !Array.isArray(p['때']) || p['때'].length !== p['수달'].length || p['때'].some(t => !num(t, 0, 1e6))) return null;
    const { day, stage } = place(p['판']), top = !day && stage < 0 ? 0 : (day ? HT.dayBoard(day) : HT.board(HT.STAGES[stage])).n ** 2;
    if ((day ? 'day' : 'stage') !== kind || [...p['수달'], ...p['돌']].some(c => c >= top)) return null;
    return { day, stage, seats: p['수달'], stones: p['돌'], times: p['때'], sec: p['초'], hints: p['귀띔'], from: typeof p['시작한 날'] === 'string' ? p['시작한 날'] : '' };
  };
  const keep = run => write('play:' + (run.day ? 'day' : 'stage'), { 판: title(run), 수달: run.seats, 때: run.times.map(two), 돌: run.stones, 초: two(run.sec), 귀띔: run.hints, '시작한 날': run.from });
  // 판의 이름: '2026-12-24'나 '단계 12'
  const title = run => run.day || '단계 ' + (run.stage + 1);
  const place = name => {
    const m = /^(?:(\d{4}-\d{2}-\d{2})|단계 (\d{1,2}))$/.exec(name) || [], stage = m[2] ? Number(m[2]) - 1 : -1;
    return { day: m[1] && HT.dateOf(HT.dayNo(m[1])) === m[1] ? m[1] : '', stage: stage < HT.STAGES.length ? stage : -1 };
  };

  const count = key => { const v = read(key); return num(v, 0, 1e6) ? Math.floor(v) : 0; };
  const pickle = () => { const p = read('pickle') || {}; return { right: num(p['맞힘'], 0, 1e6) ? p['맞힘'] : 0, wrong: num(p['틀림'], 0, 1e6) ? p['틀림'] : 0 }; };

  // 모든 기록을 훑어 손님을 부를 때 쓰는 수를 센다
  const stats = () => {
    const s = { stages: 0, stamps: 0, days: 0, clean: 0, hot: 0, special: 0, wins: count('wins'), lesson: read('seen') === true ? 1 : 0, places: HT.PLACES.map(() => 0) };
    // 온도를 재는 일은 오래 걸린다. 뜨거운 판은 하나만 찾으면 되니 그 뒤로는 재지 않는다
    const add = (r, board) => { if (!r.hints) s.clean++; if (!s.hot && HT.warmth(board) >= 43) s.hot = 1; };
    HT.STAGES.forEach((text, i) => { const r = stage(i); if (r) { s.stages++; s.places[Math.floor(i / 10)]++; add(r, HT.board(text)); } });
    for (let date = HT.today(), no = HT.dayNo(date); no >= 0; no--) {
      const d = HT.dateOf(no), r = day(d);
      if (!r) continue;
      const board = HT.dayBoard(d);
      s.days++; if (r.fresh) s.stamps++; if (board.title) s.special++; add(r, board);
    }
    return s;
  };
  // 오늘까지 하루도 거르지 않고 그날 푼 날 수. 오늘 아직 안 풀었으면 어제까지를 센다
  const streak = () => {
    let no = HT.dayNo(HT.today()), days = 0;
    const got = n => { const r = n >= 0 && day(HT.dateOf(n)); return !!(r && r.fresh); };
    if (!got(no)) no--;
    while (got(no)) { days++; no--; }
    return days;
  };

  // 손님을 만나는 때: [무엇을, 몇 번, 보여 줄 말]. 세 분은 처음부터 와 있다
  const FIRST = ['towel', 'bowl', 'lamb'];
  const MEET = {
    leaf: ['lesson', 1, '연습 세 판 마치기'], flower: ['special', 1, '특별한 날 판 풀기'], duck: ['wins', 1, '경주에서 이기기'], yuzu: ['stages', 3, '단계 3판 풀기'],
    egg: ['stamps', 3, '도장 3개 모으기'], glasses: ['clean', 5, '귀띔 없이 5판 풀기'], cap: ['hot', 1, '43℃ 이상인 판 풀기'], perm: ['stages', 15, '단계 15판 풀기'],
    baby: ['stamps', 10, '도장 10개 모으기'], chief: ['stages', 60, '단계 60판 모두 풀기'],
  };
  const guests = () => { const g = read('guests'); return [...FIRST, ...(Array.isArray(g) ? g.filter((x, i) => MEET[x] && g.indexOf(x) === i) : [])]; };
  // 새로 온 손님 한 분. 여러 분이 기다리면 한 판에 한 분씩 온다
  const meet = () => {
    const met = guests(), s = stats(), id = Object.keys(MEET).find(k => !met.includes(k) && s[MEET[k][0]] >= MEET[k][1]);
    if (!id) return null;
    write('guests', [...met.slice(FIRST.length), id]);
    return HT.otter.GUESTS.find(g => g.id === id);
  };
  // 앞 온천에서 6판을 풀면 다음 온천이 열린다
  const unlocked = (place, s = stats()) => { for (let p = 1; p <= place; p++) if (s.places[p - 1] < 6) return false; return true; };

  return { read, write, drop, title, place, day, stage, finish, setting, change, calm, play, keep, count, pickle, stats, streak, MEET, guests, meet, unlocked, seen: () => read('seen') === true };
})();
