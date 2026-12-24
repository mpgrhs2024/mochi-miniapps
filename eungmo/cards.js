'use strict';
// 응모통장 전용: 저장된 기록에서 숫자를 세어 공유 카드를 연다. share-card.js, share-dialog.js 다음에 읽는다
// 읽기만 하고 아무것도 저장하지 않는다. 앱의 저장 이름이 ev:e:, ev:r:과 다르면 records만 앱에 맞춘다
const EungmoCards = (() => {
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date()); // 2026-12-24
  const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };
  function records() { // 응모한 기록마다 { id, days, r }. 후보(days가 빈 것)와 깨진 기록은 뺀다. r은 결과가 정해진 것만
    return Object.keys(localStorage).filter(k => k.startsWith('ev:e:')).map(k => {
      const id = k.slice(5), e = parse(localStorage.getItem(k)), r = parse(localStorage.getItem('ev:r:' + id));
      return { id, days: Array.isArray(e?.days) ? e.days.map(String).sort() : [], r: r && r.confirmed !== false && ['won', 'lost'].includes(r.outcome) ? r : null };
    }).filter(x => x.days.length);
  }
  const winsOf = list => list.filter(x => x.r?.outcome === 'won');
  function numbers(year) { // year를 주면 그 해에 넣은 응모만 센다. total은 언제나 누적
    const all = records(), list = year ? all.filter(x => x.days.some(d => d.startsWith(year + '-'))) : all;
    return { entered: list.length, total: all.length, decided: list.filter(x => x.r).length, wins: winsOf(list).length, amount: winsOf(list).reduce((n, x) => n + (Number(x.r.amount) || 0), 0) };
  }
  const caption = n => n.wins ? `응모 ${n.entered}건 넣고 ${n.wins}건 됐어요. 당신은 몇 건인가요?` : `응모 ${n.entered}건 넣고 아직 0건이에요. 당신은 몇 건 넣었나요?`;

  function openYear(sample) { // 결산표. 예시 화면에서는 openYear({ entered: 124, total: 124, decided: 86, wins: 4, amount: 48000 })처럼 예시 숫자를 넘긴다
    const date = today(), year = ShareCard.cardYear(date), n = sample ?? numbers(year);
    ShareCard.open(ShareCard.year({ ...n, year, date, sample: !!sample }), { title: year ? `${year} 결산표` : '결산표', file: 'eungmo-card.png', caption: caption(n) });
  }
  function openTier(before) { // 응모를 저장한 직후. before는 저장하기 전의 numbers().total. 새 도장이 나왔을 때만 연다
    const n = numbers();
    if (!ShareCard.newTier(before, n.total)) return false;
    ShareCard.open(ShareCard.year({ ...n, date: today(), milestone: true }), { title: '도장이 나왔어요', file: 'eungmo-card.png', caption: caption(n) });
    return true;
  }
  function openWin(id) { // 당첨 영수증. 몇 번 넣어 몇 번째인지는 당첨을 안 날을 기준으로 센다
    const all = records(), x = all.find(y => y.id === id), on = x?.r?.decidedOn ?? today();
    if (x?.r?.outcome !== 'won') return false;
    const order = winsOf(all).sort((a, b) => (a.r.decidedOn ?? '') < (b.r.decidedOn ?? '') ? -1 : (a.r.decidedOn ?? '') > (b.r.decidedOn ?? '') ? 1 : a.id < b.id ? -1 : 1), wins = order.indexOf(x) + 1;
    const entered = Math.max(wins, all.filter(y => y.days[0] <= on).length), waited = x.r.decidedOn ? Math.max(0, Math.round((Date.parse(on) - Date.parse(x.days[0])) / 864e5)) : null;
    ShareCard.open(ShareCard.win({ kind: x.r.kind, amount: Number.isFinite(x.r.amount) ? x.r.amount : null, waited, wins, entered, date: on }), { title: '당첨 영수증', file: 'eungmo-win.png', caption: `${entered}번 넣어서 ${wins === 1 ? '첫' : wins + '번째'} 당첨이에요. 당신은 몇 건인가요?` });
    return true;
  }
  const yearButton = () => { const y = ShareCard.cardYear(today()); return y ? `${y} 결산표 만들기` : '결산표 만들기'; }; // 버튼에 적을 말
  return { numbers, openYear, openTier, openWin, yearButton };
})();
