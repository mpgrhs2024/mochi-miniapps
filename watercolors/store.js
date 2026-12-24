/* ③ 저장. 키마다 따로 두고, 한 판이 끝났거나 설정을 바꿨을 때만 쓴다. 열기만 해서는 아무것도 쓰지 않는다. */
const KEY = { best: 'wm:best', set: 'wm:set', runs: 'wm:runs', dex: 'wm:dex', ach: 'wm:ach', last: 'wm:last', daily: (date) => 'wm:daily:' + date };
const MAX_RUNS = 20, KEEP_DAYS = 40;
const DEFAULT_SET = { sound: false, haptic: true, guide: true, calm: false, theme: 'auto' };

/* ---------- 검사 ---------- */

// 저장하면 안 되는 모양: 13자리 이상 연속 숫자, 전화번호, 이메일, 주민등록번호
const BANNED = [/\d{13,}/, /(^|\D)0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}(\D|$)/, /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/, /(^|\D)\d{6}[- ]?[1-8]\d{6}(\D|$)/];
const isClean = (text) => !BANNED.some((re) => re.test(text));
const toInt = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
const isDate = (v) => typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// 읽은 값은 아래 틀에 맞는 칸만 남긴다. 깨진 기록이 있어도 앱은 열린다
const CHECK = {
  best: (v) => (isObj(v) ? { score: toInt(v.score, 0, 9999999), lv: toInt(v.lv, 0, 11), date: isDate(v.date) ? v.date : '' } : null),
  set: (v) => {
    const out = { ...DEFAULT_SET };
    if (isObj(v)) {
      for (const k of ['sound', 'haptic', 'guide', 'calm']) if (typeof v[k] === 'boolean') out[k] = v[k];
      if (['auto', 'light', 'dark'].includes(v.theme)) out.theme = v.theme;
    }
    return out;
  },
  runs: (v) => (Array.isArray(v) ? v.filter((r) => isObj(r) && isDate(r.date)).slice(0, MAX_RUNS).map((r) => ({
    date: r.date, mode: r.mode === 'daily' ? 'daily' : 'classic', score: toInt(r.score, 0, 9999999), lv: toInt(r.lv, 0, 11),
    chain: toInt(r.chain, 0, 99), drops: toInt(r.drops, 0, 99999), sec: toInt(r.sec, 0, 86400) })) : []),
  dex: (v) => {
    const out = {};
    if (isObj(v)) for (let lv = 1; lv <= 11; lv++) if (isObj(v[lv]) && isDate(v[lv].date)) out[lv] = { date: v[lv].date, n: toInt(v[lv].n, 1, 9999999) };
    return out;
  },
  ach: (v) => { const out = {}; if (isObj(v)) for (const a of ACHIEVEMENTS) if (isDate(v[a.id])) out[a.id] = v[a.id]; return out; },
  daily: (v) => (isObj(v) ? { score: toInt(v.score, 0, 9999999), lv: toInt(v.lv, 0, 11), chain: toInt(v.chain, 0, 99), tries: toInt(v.tries, 1, 9999) } : null),
};

/* ---------- 읽기와 쓰기 ---------- */

function readKey(key, check) {
  try { return check(JSON.parse(localStorage.getItem(key))); } catch { return check(null); }
}
function writeKey(key, value) { // 성공하면 true. 저장 공간이 없거나 금지 모양이 있으면 false
  const text = JSON.stringify(value);
  if (!key.startsWith('wm:') || !isClean(text)) return false;
  try { localStorage.setItem(key, text); return true; } catch { return false; }
}
const loadDaily = (date) => readKey(KEY.daily(date), CHECK.daily);
const loadSet = () => readKey(KEY.set, CHECK.set);
const saveSet = (patch) => { const next = CHECK.set({ ...loadSet(), ...patch }); writeKey(KEY.set, next); return next; };

// 다른 기기가 더 낮은 최고 점수로 덮었을 수 있다. 최근 기록에서 되살려 보여 준다
function loadAll() {
  const runs = readKey(KEY.runs, CHECK.runs);
  let best = readKey(KEY.best, CHECK.best) || { score: 0, lv: 0, date: '' };
  for (const r of runs) if (r.mode === 'classic' && r.score > best.score) best = { score: r.score, lv: r.lv, date: r.date };
  return { best, runs, dex: readKey(KEY.dex, CHECK.dex), ach: readKey(KEY.ach, CHECK.ach), set: loadSet() };
}

/* ---------- 업적 12개 ---------- */

// r = 이번 판, s = 저장된 기록(이번 판을 더한 뒤)
const ACHIEVEMENTS = [
  { id: 'first',   name: '첫 번짐', how: '과일을 처음 합쳐요', test: (r) => r.merges >= 1 },
  { id: 'lv7',     name: '유자 한 알', how: '7단계 유자를 만들어요', test: (r) => r.lv >= 7 },
  { id: 'lv9',     name: '배 한 알', how: '9단계 배를 만들어요', test: (r) => r.lv >= 9 },
  { id: 'lv10',    name: '참외 한 알', how: '10단계 참외를 만들어요', test: (r) => r.lv >= 10 },
  { id: 'lv11',    name: '수박 한 통', how: '11단계 수박을 만들어요', test: (r) => r.lv >= 11 },
  { id: 'double',  name: '수박 두 통', how: '수박 두 통을 맞닿게 해요', test: (r) => r.doubles >= 1 },
  { id: 'pts1',    name: '1,000점', how: '한 판에서 1,000점을 넘겨요', test: (r) => r.score >= 1000 },
  { id: 'pts2',    name: '5,000점', how: '한 판에서 5,000점을 넘겨요', test: (r) => r.score >= 5000 },
  { id: 'chain',   name: '연쇄 6번', how: '합체를 여섯 번 이어서 터뜨려요', test: (r) => r.chain >= 6 },
  { id: 'close',   name: '아슬아슬', how: '위험 시간이 0.5초도 안 남았을 때 벗어나요', test: (r) => r.closest <= 0.5 },
  { id: 'bare',    name: '맨손', how: '보조 기능 없이 10단계 참외를 만들어요', test: (r) => r.lv >= 10 && r.assists === 0 },
  { id: 'streak',  name: '사흘 연속', how: '오늘의 과일을 사흘 이어서 해요', test: (r) => r.streak >= 3 },
];

/* ---------- 한 판이 끝났을 때 ---------- */

function shiftDate(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
function dailyStreak(date) { let n = 0; while (loadDaily(shiftDate(date, -n))) n++; return n; }

// 저장은 여기 한 곳에서만 한다. date는 판을 시작한 날이다. 자정을 넘겨 끝나도 시작한 날의 기록이 된다
function finishRun(world, date) {
  const run = {
    date, mode: world.mode, score: world.score, lv: Math.max(1, world.topLv), chain: world.bestCombo, drops: world.drops, sec: Math.round(world.t),
    merges: world.merges, doubles: world.doubles, closest: world.closest, assists: RULES.swaps + RULES.tilts - world.swaps - world.tilts, streak: 0,
  };
  const before = loadAll(), prevDaily = loadDaily(date), result = { run, isBest: false, prev: 0, newAch: [], newDex: [], saved: true };
  const put = (key, value) => { if (!writeKey(key, value)) result.saved = false; };
  if (run.mode === 'daily') {
    result.prev = prevDaily ? prevDaily.score : 0;
    const top = prevDaily && prevDaily.score >= run.score ? prevDaily : run;
    put(KEY.daily(date), { score: top.score, lv: top.lv, chain: top.chain, tries: (prevDaily ? prevDaily.tries : 0) + 1 });
    run.streak = dailyStreak(date);
    pruneDaily(date);
  } else {
    result.prev = before.best.score;
    if (run.score > before.best.score) put(KEY.best, { score: run.score, lv: run.lv, date });
  }
  result.isBest = run.score > result.prev;
  put(KEY.runs, CHECK.runs([run, ...before.runs]));
  const dex = before.dex;
  for (let lv = 1; lv <= 11; lv++) if (world.made[lv]) {
    if (!dex[lv]) { dex[lv] = { date, n: 0 }; result.newDex.push(lv); }
    dex[lv].n += world.made[lv];
  }
  put(KEY.dex, dex);
  const ach = before.ach;
  for (const a of ACHIEVEMENTS) if (!ach[a.id] && a.test(run)) { ach[a.id] = date; result.newAch.push(a.id); }
  if (result.newAch.length) put(KEY.ach, ach);
  result.told = writeKey(KEY.last, lastRun(world, run, Math.max(result.prev, run.score)));
  return result;
}
// 방금 끝난 판. index.html의 고정 링크가 읽으라고 시키는 값이라 이름을 한글로 적는다. 앱은 이 값을 다시 읽지 않는다
function lastRun(world, run, best) {
  const left = {}, daily = run.mode === 'daily';
  for (const f of FRUITS) { const n = world.bodies.filter((b) => b.lv === f.lv).length; if (n) left[f.name] = n; }
  return { 무엇: '방금 끝난 판', 날짜: run.date, 모드: daily ? '오늘의 과일' : '클래식', 점수: run.score, [daily ? '오늘 최고 점수' : '최고 점수']: best,
    '가장 큰 과일': `${run.lv}단계 ${FRUITS[run.lv - 1].name}`, '최대 연쇄': run.chain, '놓은 과일': run.drops, '합친 횟수': run.merges,
    '남은 바꾸기': world.swaps, '남은 기울이기': world.tilts, '끝난 까닭': world.over ? '과일이 위험선을 3초 넘김' : '직접 끝냄', '끝날 때 상자에 남은 과일': left };
}

function pruneDaily(today) { // 40일이 지난 오늘의 과일 기록은 지운다
  const limit = shiftDate(today, -KEEP_DAYS), old = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('wm:daily:') && k.slice(9) < limit) old.push(k);
  }
  for (const k of old) localStorage.removeItem(k);
}
function resetAll() { // 설정은 남기고 기록만 지운다
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('wm:') && k !== KEY.set) keys.push(k); }
  for (const k of keys) localStorage.removeItem(k);
}

/* ---------- 하던 판 (이 기기에만) ---------- */

const r2 = (v) => Math.round(v * 100) / 100;
function saveSession(world, date) {
  const w = world, b = w.bodies.map((o) => [o.lv, r2(o.x), r2(o.y), r2(o.a % (Math.PI * 2))]);
  const pack = { v: 1, date, mode: w.mode, seed: w.seed, b, hold: w.hold, next: w.next, drops: w.drops, score: w.score, chain: w.bestCombo,
    merges: w.merges, top: w.topLv, dbl: w.doubles, made: w.made, sec: Math.round(w.t), swaps: w.swaps, tilts: w.tilts, closest: r2(w.closest) };
  try { sessionStorage.setItem('wm:now', JSON.stringify(pack)); } catch { /* 이어하기만 안 된다 */ }
}
function loadSession() {
  try {
    const p = JSON.parse(sessionStorage.getItem('wm:now'));
    if (!p || p.v !== 1 || !isDate(p.date) || !Array.isArray(p.b)) return null;
    const w = createWorld({ mode: p.mode === 'daily' ? 'daily' : 'classic', seed: p.seed >>> 0 });
    for (let i = 0; i < p.drops; i++) w.dropper.next(); // 시드에서 같은 자리까지 다시 뽑는다
    Object.assign(w, { hold: p.hold, next: p.next, drops: p.drops, score: p.score, bestCombo: p.chain, merges: p.merges, topLv: p.top,
      doubles: p.dbl, made: p.made, t: p.sec, readyAt: p.sec, swaps: p.swaps, tilts: p.tilts, closest: p.closest });
    for (const [lv, x, y, a] of p.b) { const o = makeBody(w, lv, x, y); o.a = o.pa = a; o.touchedAt = w.t; w.bodies.push(o); }
    return { world: w, date: p.date };
  } catch { return null; }
}
const clearSession = () => { try { sessionStorage.removeItem('wm:now'); } catch { /* 무시 */ } };

/* ---------- 나누기 ---------- */

const DOTS = ['🟣', '🔴', '🟢', '🟠', '🟤', '🔵', '🟡', '🔴', '🟠', '🟡', '🍉'];
function shareText(run, appName) {
  const [, m, d] = run.date.split('-').map(Number);
  return [`${appName} ${run.mode === 'daily' ? '오늘의 과일' : '클래식'} ${m}월 ${d}일`,
    `${run.score.toLocaleString('ko-KR')}점, ${run.lv}단계 ${FRUITS[run.lv - 1].name}, 연쇄 ${run.chain}`,
    DOTS.map((c, i) => (i < run.lv ? c : '⚪')).join('')].join('\n');
}
function copyText(text) { // 안 되면 false. 그때는 글을 고를 수 있는 시트를 연다
  const el = document.createElement('textarea');
  el.value = text; el.readOnly = true; el.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(el); el.select(); el.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  el.remove(); return ok;
}
