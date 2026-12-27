// 저장. 고른 순서만 적고 결과는 언제나 엔진으로 다시 계산한다. 저장이 막힌 기기에서는 이 화면을 여는 동안만 기억한다
const Store = {
  off: false, memo: {}, // memo에는 적지 못한 값만 남는다(null은 지울 것). 이미 적혀 있던 기록은 쓰기가 막혀도 계속 읽힌다
  get(k) { let v = this.memo[k]; if (v === undefined) try { v = localStorage.getItem('gupja:' + k); } catch (e) { this.off = true; } try { return v == null ? null : JSON.parse(v); } catch (e) { return null; } },
  set(k, v) { this.memo[k] = JSON.stringify(v); this.flush(); },
  del(k) { this.memo[k] = null; this.flush(); },
  flush() { this.off = false; for (const k in this.memo) try { const s = this.memo[k]; if (s === null) localStorage.removeItem('gupja:' + k); else localStorage.setItem('gupja:' + k, s); delete this.memo[k]; } catch (e) { this.off = true; } }, // 못 적은 값은 다음에 적을 때 다시 해 본다
  keys(head) { const out = new Set(); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('gupja:')) out.add(k.slice(6)); } } catch (e) { this.off = true; } for (const k in this.memo) if (this.memo[k] === null) out.delete(k); else out.add(k); return [...out].filter(k => k.startsWith(head)); },
};
const isObj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const two = n => String(n).padStart(2, '0');

// 하루는 한국 시각 자정에 바뀐다. 기기의 시간대와 상관없다
function dayOf(shift = 0) { const d = new Date(Date.now() + 324e5 + shift * 864e5); return dayInfo(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
function dayInfo(y, m, d) { const no = dayNo(y, m, d); return { kind: 'day', no, fi: ((no - 100000) % 30 + 30) % 30, key: `day:${y}-${two(m)}-${two(d)}`, label: `${m}/${d}`, text: `${m}월 ${d}일`, week: '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] }; }
const numInfo = no => ({ kind: 'num', no, fi: (no - 1) % 30, key: `num:${no}`, label: `불 번호 ${no}`, text: `불 번호 ${no}` });

const burnText = b => `${b.turn}번째 (+${b.n} ${FIRE[b.fire]})`;
// 한 판을 읽는다. 망가진 값은 버리고, 그 불길에서 나올 수 없는 제보도 버린다
function loadGame(info) {
  const v = isObj(Store.get(info.key)), order = typeof v['고른 순서'] === 'string' ? v['고른 순서'].replace(/[^wsp]/g, '') : '', done = v['끝났는지'] === true;
  const reports = (Array.isArray(v['제보']) ? v['제보'] : []).filter(s => typeof s === 'string').map(s => readReport(`굽자 ${info.label} ${s}`, info.label, info.no)).filter(r => r && r.length).slice(0, 5);
  const g = replay(info.no, order, done); return { info, order: g.order, done: g.done, reports, g };
}
const saveGame = t => Store.set(t.info.key, { '고른 순서': t.order, '끝났는지': t.done, '제보': t.reports.map(r => r.map(burnText).join(', ')) });
// 이 차례의 불을 태웠다는 제보 가운데 가장 센 것
const lowAt = (t, turn) => Math.max(0, ...t.reports.flat().filter(b => b.turn === turn).map(b => b.low));
const oddsNow = (t, fire) => oddsWith(t.g.n, fire, lowAt(t, t.g.turn + 1));

const Shelf = {
  read() { const v = isObj(Store.get('shelf')), top = isObj(v['최고']), out = { top: {}, seen: new Set([0]) }; for (const [name] of FILLS) if (Number.isInteger(top[name]) && top[name] > 0 && top[name] <= TOP) out.top[name] = top[name]; for (const n of Array.isArray(v['본 모습']) ? v['본 모습'] : []) if (Number.isInteger(n) && n >= 0 && n <= TOP) out.seen.add(n); return out; },
  write(s) { Store.set('shelf', { '최고': s.top, '본 모습': [...s.seen].sort((a, b) => a - b) }); },
  // 끝내지 않고 지나간 날의 붕어빵도 담긴 것으로 친다. 적는 것은 다음에 무언가를 누를 때다
  late(today) { return Store.keys('day:').filter(k => /^day:\d{4}-\d\d-\d\d$/.test(k) && k < today).map(k => { const [y, m, d] = k.slice(4).split('-').map(Number), info = dayInfo(y, m, d), v = isObj(Store.get(k)); return v['끝났는지'] === true || !v['고른 순서'] ? null : { t: loadGame(info) }; }).filter(v => v && !v.t.done).map(v => ({ ...v.t, done: true, g: { ...v.t.g, best: Math.max(v.t.g.best, v.t.g.n) } })); },
  add(s, fi, n) { const name = FILLS[fi][0]; if (n > (s.top[name] || 0)) { s.top[name] = n; return true; } return false; },
};
const Tomb = {
  read() { return (Array.isArray(Store.get('tomb')) ? Store.get('tomb') : []).filter(v => v && typeof v === 'object' && Number.isInteger(v['단계']) && v['단계'] >= 3 && v['단계'] < TOP && typeof v['묘비명'] === 'string').slice(0, 30).map(v => ({ n: v['단계'], fire: v['불'] === '약불' ? 'weak' : 'strong', turn: clamp(v['번째'] | 0, 1, TURNS), pct: clamp(v['탈 확률'] | 0, 0, 100), line: v['묘비명'].slice(0, 40), day: String(v['날'] || '').slice(0, 20), fi: Math.max(0, FILLS.findIndex(f => f[0] === v['속'])) })); },
  add(b) { const all = Array.isArray(Store.get('tomb')) ? Store.get('tomb') : []; Store.set('tomb', [{ '날': b.day, '속': FILLS[b.fi][0], '단계': b.n, '이름': STAGES[b.n][0], '불': FIRE[b.fire], '번째': b.turn, '탈 확률': b.pct, '묘비명': b.line }, ...all].slice(0, 30)); },
};
const Count = {
  read() { const v = isObj(Store.get('count')), one = k => { const o = isObj(v[k]), n = x => Number.isFinite(o[x]) && o[x] >= 0 ? o[x] : 0; return { '누름': n('누름'), '성공': n('성공'), '탐': n('탐'), '표 성공': n('표 성공'), '표 탐': n('표 탐') }; }; return { '굽기': one('굽기'), '약불': one('약불'), '센불': one('센불') }; },
  add(name, r, [p, q]) { const v = this.read(), o = v[name], add = (k, x) => { o[k] = Math.round((o[k] + x) * 100) / 100; }; add('누름', 1); if (r > 0) add('성공', 1); if (r < 0) add('탐', 1); add('표 성공', p / 100); add('표 탐', q / 100); Store.set('count', v); },
};
