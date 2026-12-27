/* 저장. 이름은 모두 jinssa: 로 시작하고, 화면을 열기만 해서는 아무것도 적지 않는다 */
const Store = (() => {
  const PRE = 'jinssa:';
  const plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;

  // 저장이 막히거나 가득 차도, 열어 둔 동안에는 적은 것을 그대로 쓴다
  const mem = {};
  // 적거나 지울 때마다 부를 일 하나. 토스 판이 사본을 둘 때 쓴다
  let after = () => {};

  function get(key) {
    try { return plain(JSON.parse(key in mem ? mem[key] : localStorage.getItem(PRE + key))); } catch (e) { return null; }
  }
  function set(key, value) {
    const text = JSON.stringify(value); let ok = true;
    try { localStorage.setItem(PRE + key, text); delete mem[key]; } catch (e) { mem[key] = text; ok = false; }
    after(); return ok;
  }
  function del(key) { delete mem[key]; try { localStorage.removeItem(PRE + key); } catch (e) { /* 지울 것이 없다 */ } after(); }
  function keys(head) {
    const out = new Set(Object.keys(mem).filter(k => k.startsWith(head)));
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PRE + head)) out.add(k.slice(PRE.length)); } } catch (e) { /* 저장을 쓸 수 없다 */ }
    return [...out];
  }
  // 통째로 꺼내기와, 꺼내 둔 것으로 되살리기. 이미 있는 이름은 건드리지 않는다
  const dump = () => { const out = {}; keys('').forEach(k => { out[k] = get(k); }); return out; };
  const fill = all => { for (const k of Object.keys(plain(all) || {})) if (plain(all[k]) && !get(k)) set(k, all[k]); };

  // 한국 날짜 'YYYYMMDD'
  const today = (shift = 0) => new Date(Date.now() + (9 + shift * 24) * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
  const date = key => new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8)));
  const move = (key, n) => new Date(date(key).getTime() + n * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const month = key => `${+key.slice(4, 6)}월 ${+key.slice(6, 8)}일`;
  const week = key => '일월화수목금토'[date(key).getUTCDay()];
  const isDay = key => /^20\d{6}$/.test(key) && move(key, 0) === key;

  // 진열대 기록. 최근 40일만 남긴다
  function days() {
    const raw = get('days') || {}, out = {};
    for (const k of Object.keys(raw)) {
      const o = plain(raw[k]);
      if (!isDay(k) || !o || !Array.isArray(o.x)) continue;
      const x = o.x.slice(0, 5).map(Number);
      if (x.every(n => Number.isInteger(n) && n >= 0 && n < 4)) out[k] = { x, t: Math.max(0, Math.min(5999, Number(o.t) || 0)) };
    }
    return out;
  }
  function keepDay(key, rec) {
    const all = days();
    all[key] = rec;
    const out = {};
    Object.keys(all).sort().slice(-40).forEach(k => { out[k] = all[k]; });
    return set('days', out);
  }
  // 오늘이나 어제까지 며칠을 이어서 다섯 판을 끝냈는지
  function streak(key, all = days()) {
    const done = k => all[k] && all[k].x.length === 5;
    let k = done(key) ? key : move(key, -1), n = 0;
    while (done(k)) { n++; k = move(k, -1); }
    return n;
  }

  return { get, set, del, keys, dump, fill, watch: fn => { after = fn; }, today, move, month, week, days, keepDay, streak };
})();
