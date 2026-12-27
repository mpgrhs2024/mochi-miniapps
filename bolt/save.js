/* save.js: 기록을 적고 읽는다. 모양이 틀린 값은 없는 것으로 보고, 열기만 해서는 아무것도 적지 않는다. */
(function (root) {
  'use strict';
  const BT = root.BT;
  const KEY = { set: 'bolt:set', stages: 'bolt:stages', days: 'bolt:days', more: 'bolt:more', now: 'bolt:now', last: 'bolt:last' };
  const held = {}; // 자리가 모자라 아직 못 적은 값

  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

  function read(name) {
    if (name in held) return JSON.parse(JSON.stringify(held[name]));
    let v = null;
    try { v = JSON.parse(root.localStorage.getItem(KEY[name])); } catch (e) { /* 없는 것으로 본다 */ }
    return isObj(v) ? v : {};
  }
  function flush() {
    let ok = true;
    for (const k of Object.keys(held)) {
      const text = JSON.stringify(held[k]);
      try { root.localStorage.setItem(KEY[k], text); delete held[k]; } catch (e) { ok = false; }
      BT.host.keep(KEY[k], text);
    }
    return ok;
  }
  function write(name, v) { held[name] = v; return flush(); }
  function wipe() {
    for (const k of Object.keys(KEY)) { delete held[k]; if (k === 'set') continue; try { root.localStorage.removeItem(KEY[k]); } catch (e) { held[k] = {}; } BT.host.keep(KEY[k], null); }
  }

  /* 날짜. 열쇠는 '2026-12-25' 모양이고, 기기의 시각을 따른다. */
  const two = n => (n < 10 ? '0' : '') + n;
  const day = {
    key(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); },
    date(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); },
    good(key) { return typeof key === 'string' && /^\d{4}-\d\d-\d\d$/.test(key) && day.key(day.date(key)) === key; },
    add(key, n) { const d = day.date(key); d.setDate(d.getDate() + n); return day.key(d); },
    gap(a, b) { const [x, y] = [a, b].map(k => { const [q, m, d] = k.split('-').map(Number); return Date.UTC(q, m - 1, d); }); return Math.round((y - x) / 864e5); },
    week(key) { return '일월화수목금토'[day.date(key).getDay()]; },
    say(key) { const [, m, d] = key.split('-').map(Number); return m + '월 ' + d + '일'; }
  };

  /* 끝낸 판 하나. 읽을 수 없으면 null */
  function mark(r) {
    if (!isObj(r) || !whole(r['봉투'], 1, 40) || !whole(r['최소'], 1, 20) || r['봉투'] < r['최소']) return null;
    return { runs: r['봉투'], par: r['최소'], undo: whole(r['되돌리기'], 1, 9999) ? r['되돌리기'] : 0, hint: whole(r['힌트'], 1, 9999) ? r['힌트'] : 0, late: r['늦게'] === 1, order: /^[－＋■▲★]{1,20}$/.test(r['차례']) ? r['차례'] : '' };
  }
  const unmark = (r, name) => {
    const o = { '물건': name, '봉투': r.runs, '최소': r.par, '되돌리기': r.undo, '힌트': r.hint, '차례': r.order };
    if (r.late) o['늦게'] = 1;
    return o;
  };
  const grade = r => r.runs <= r.par ? 3 : r.runs === r.par + 1 ? 2 : 1;
  const better = (a, b) => a.runs !== b.runs ? a.runs < b.runs : a.undo + a.hint < b.undo + b.hint;

  function stage(n) { return mark(read('stages')[n]); }
  function stages() { const all = read('stages'); return BT.stages.map((_, i) => mark(all[i + 1])); }
  function putStage(n, r, name) {
    const all = read('stages'), old = mark(all[n]);
    if (!old || better(r, old)) { all[n] = unmark(r, name); write('stages', all); }
    return old;
  }

  function days() {
    const all = read('days'), out = {};
    for (const k of Object.keys(all)) { const r = day.good(k) && mark(all[k]); if (r) out[k] = r; }
    return out;
  }
  function putDay(key, r, name) {
    const all = read('days');
    if (mark(all[key])) return false;
    all[key] = unmark(r, name);
    const keys = Object.keys(all).sort();
    while (keys.length > 400) delete all[keys.shift()];
    write('days', all);
    return true;
  }
  /* 이어서 푼 날. 오늘 아직이면 어제까지 센다. */
  function streak(today, list) {
    list = list || days();
    const on = k => list[k] && !list[k].late;
    let k = on(today) ? today : day.add(today, -1), n = 0, best = 0, run = 0, prev = null;
    while (on(k)) { n++; k = day.add(k, -1); }
    for (const d of Object.keys(list).filter(on).sort()) { run = prev && day.add(prev, 1) === d ? run + 1 : 1; prev = d; best = Math.max(best, run); }
    return { now: n, best: Math.max(best, n) };
  }

  /* 자유 분해에서 몇 장 풀었나 */
  function more() { const n = read('more')['푼 장수']; return whole(n, 0, 99999) ? n : 0; }
  function putMore(n) { write('more', { '푼 장수': n }); }

  /* 풀다 만 판 */
  function now(where) {
    const o = read('now')[where];
    if (!isObj(o) || typeof o['판'] !== 'string' || !Array.isArray(o['푼 차례'])) return null;
    return { key: o['판'], moves: o['푼 차례'], undo: whole(o['되돌리기'], 1, 9999) ? o['되돌리기'] : 0, hint: whole(o['힌트'], 1, 9999) ? o['힌트'] : 0, late: o['늦게'] === 1 };
  }
  function putNow(where, s) {
    const all = read('now');
    if (s) { all[where] = { '판': s.key, '푼 차례': s.moves, '되돌리기': s.undo, '힌트': s.hint }; if (s.late) all[where]['늦게'] = 1; }
    else if (all[where]) delete all[where]; else return;
    write('now', all);
  }

  function set() {
    const o = read('set');
    return { sound: o['소리'] !== 0, buzz: o['진동'] !== 0, look: ({ '밝게': 'light', '어둡게': 'dark' })[o['화면']] || 'auto' };
  }
  function putSet(s) { write('set', { '소리': s.sound ? 1 : 0, '진동': s.buzz ? 1 : 0, '화면': { light: '밝게', dark: '어둡게', auto: '자동' }[s.look] }); }

  function putLast(o) { return write('last', o); }
  function last() { const o = read('last'); return typeof o['무엇'] === 'string' ? o : null; }

  BT.save = { KEY, day, grade, better, stage, stages, putStage, days, putDay, streak, more, putMore, now, putNow, set, putSet, last, putLast, wipe, flush };
})(window);
