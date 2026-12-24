'use strict';
// 응모통장 기록에서 숫자를 세어 결산표와 당첨 영수증을 연다. 읽기만 하고 저장하거나 보내지 않는다
// share-card.js, share-dialog.js 다음에 읽는다. 앱에 잇는 법은 READ_ME_FIRST.md에 있다
window.EungmoCards = (() => {
  const SAMPLE = { entered: 124, total: 124, decided: 86, wins: 4, amount: 48000 }; // 기록이 하나도 없을 때만 쓰는 예시. 카드에 '예시'라고 찍힌다
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const comma = n => n.toLocaleString('ko-KR');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  // ───────── 세기: 응모는 응모한 날(days)이 있는 기록만, 결과는 확정한(confirmed) 것만 ─────────
  const ids = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(k => k?.startsWith('ev:e:')).map(k => k.slice(5));
  const iso = d => /^\d{4}-\d\d-\d\d/.test(d) ? String(d).slice(0, 10) : null; // 날짜 모양이 아니면 안 적은 것으로 본다
  function one(id) { // joined는 응모했는지, on은 결과를 알게 된 날
    const days = read('ev:e:' + id)?.days, r = read('ev:r:' + id), ok = r?.confirmed && ['won', 'lost'].includes(r.outcome);
    return { id, joined: Array.isArray(days) && days.length > 0, days: Array.isArray(days) ? days.map(iso).filter(Boolean).sort() : [], r: ok ? r : null, on: ok ? iso(r.decidedOn) : null };
  }
  const records = () => ids().map(one), won = x => x.r?.outcome === 'won';
  const total = () => records().filter(x => x.joined).length;
  function numbers(year, all = records()) { // unknown은 금액을 아직 모르는 당첨. 해는 응모한 날로 정하고, 그날이 없으면 결과를 알게 된 날로 정한다
    const list = year ? all.filter(x => (x.days.length ? x.days : [x.on ?? '']).some(d => d.startsWith(year + '-'))) : all, wins = list.filter(won), known = wins.filter(x => Number.isFinite(x.r.amount));
    return { entered: list.filter(x => x.joined).length, total: all.filter(x => x.joined).length, decided: list.filter(x => x.r).length, wins: wins.length, amount: known.reduce((n, x) => n + x.r.amount, 0), unknown: wins.length - known.length };
  }
  const isSample = all => !all.length && !read('ev:meta')?.sampleOff; // 앱이 예시 화면을 보여 줄 때
  function season(all = records()) { // 12월 20일부터 1월 10일까지는 그해 결산. 그해에 넣은 응모가 없으면 null이고 지금까지의 기록으로 만든다
    const y = ShareCard.cardYear(today());
    return y && (isSample(all) || numbers(y, all).entered) ? y : null;
  }

  // ───────── 카드 열기 ─────────
  function yearCard(n, more) {
    const card = ShareCard.year({ ...n, ...more, date: today() });
    if (n.unknown) card.rows.find(r => r[0] === '받은 혜택')[1] = n.amount ? `${comma(n.amount)}원 이상` : '확인 전'; // 모르는 금액을 0원처럼 보이지 않게 한다
    return card;
  }
  const caption = n => n.wins ? `응모 ${comma(n.entered)}건 넣고 ${comma(n.wins)}건 됐어요. 당신은 몇\u00a0건인가요?` : `응모 ${comma(n.entered)}건 넣고 아직 0건이에요. 당신은 몇\u00a0건 넣었나요?`;
  function openYear(sample, year = season()) {
    const n = sample || numbers(year);
    ShareCard.open(yearCard(n, { year, sample: !!sample }), { title: (sample ? '예시 ' : year ? `${year} ` : '') + '결산표', file: 'eungmo-card.png', caption: sample ? '' : caption(n) });
    return true;
  }
  function openWin(id) {
    const all = records(), x = all.find(y => y.id === id);
    if (!x || !won(x)) return false;
    const on = x.on ?? today(), order = y => [y.on ?? '9999', y.r.at ?? '', y.id].join(' '); // 날짜를 안 적은 당첨은 맨 뒤로 본다
    const wins = all.filter(won).filter(y => order(y) <= order(x)).length, entered = Math.max(wins, all.filter(y => y.days[0] <= on).length);
    const waited = x.on && x.days.length ? Math.max(0, Math.round((Date.parse(on) - Date.parse(x.days[0])) / 864e5)) : null;
    ShareCard.open(ShareCard.win({ kind: x.r.kind, amount: Number.isFinite(x.r.amount) ? x.r.amount : null, waited, wins, entered, date: on }), { title: '당첨 영수증', file: 'eungmo-win.png', caption: `${comma(entered)}번 넣어서 ${wins === 1 ? '첫' : comma(wins) + '번째'} 당첨이에요. 당신은 몇\u00a0건인가요?` });
    return true;
  }

  // ───────── 도장: 손으로 넣다가 50, 100, 500, 1,000건을 넘긴 순간에만 한 번 연다 ─────────
  let last = 0, seen = 0, soon, late;
  const sync = () => { last = total(); seen = Math.max(seen, ShareCard.tierOf(last).level); }; // 앱을 열거나 다시 볼 때는 세어만 두고 창을 띄우지 않는다
  function openTier(before) {
    const n = numbers(), t = ShareCard.newTier(before, n.total);
    last = n.total;
    if (!t || t.level <= seen) return false;
    seen = t.level;
    ShareCard.open(yearCard(n, { milestone: true }), { title: '도장이 나왔어요', file: 'eungmo-card.png', caption: caption(n) });
    return true;
  }
  function look() { // 한꺼번에 10건 넘게 늘면 백업을 되돌린 것으로 보고 세어만 둔다
    const now = total();
    if (now > last && now - last <= 10) openTier(last); else if (now > last) sync();
    last = now;
  }

  // ───────── 앱이 화면을 그릴 때 부르는 자리. 넣을 것이 없으면 빈 글자를 준다 ─────────
  const button = (kind, value, text, cls = 'sc-open') => `<button type="button" class="${esc(cls)}" data-sc-open="${kind}" data-sc-value="${esc(value)}">${text}</button>`;
  function yearSlot(where, cls) { // 'top'은 결산 철에만, 'bottom'은 다른 날에만 버튼을 준다. 둘 다 불러 두면 한 곳에만 나온다
    const all = records(), sample = isSample(all);
    if (!sample && !all.some(x => x.joined)) return '';
    const y = season(all);
    return (where === 'top') !== !!y ? '' : sample ? button('sample', y ?? '', '예시 결산표 보기', cls) : button('year', y ?? '', yearButton(y), cls);
  }
  const yearButton = (y = season()) => y ? `${y} 결산표 만들기` : '결산표 만들기';
  const winSlot = (id, cls) => won(one(id)) ? button('win', id, '당첨 영수증 만들기', cls) : '';

  const safe = (f, or) => (...a) => { try { return f(...a); } catch (e) { console.warn('EungmoCards', e); return or; } }; // 카드에서 오류가 나도 앱 화면은 그대로 둔다
  const watch = safe(look), remember = safe(sync);
  const later = () => { clearTimeout(soon); clearTimeout(late); soon = setTimeout(watch, 60); late = setTimeout(watch, 700); }; // 앱이 저장을 마친 뒤에 센다
  document.addEventListener('click', e => {
    const b = e.target instanceof Element && e.target.closest('[data-sc-open]');
    if (!b) { later(); return; }
    e.preventDefault(); e.stopPropagation(); // 당첨 카드를 누른 것으로 여겨 앱의 다른 창이 함께 열리지 않게 한다
    const { scOpen: kind, scValue: value } = b.dataset;
    if (kind === 'win') api.openWin(value); else api.openYear(kind === 'sample' ? SAMPLE : null, value || null);
  }, true);
  document.addEventListener('submit', later, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter') later(); }, true); // 양식 없이 Enter로 저장하는 앱
  ['pageshow', 'storage'].forEach(t => window.addEventListener(t, remember));
  document.addEventListener('visibilitychange', remember);
  remember();
  const api = { numbers, yearSlot: safe(yearSlot, ''), winSlot: safe(winSlot, ''), yearButton: safe(yearButton, '결산표 만들기'), openYear: safe(openYear, false), openWin: safe(openWin, false), openTier: safe(openTier, false) };
  return api;
})();
