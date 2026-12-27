'use strict';
// 셔터 열어 (14/14) 놀이의 차례. 셔터 앞 → 훔쳐보기 → 값 부르기 → 공개 → 정산.
const nameOf = who => ({ me: '나', cat: '고양이', friend: '친구' })[who] || SH.RIVALS[who].이름;
const batchim = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28 > 0, iga = w => w + (batchim(w) ? '이' : '가'), ida = w => w + (batchim(w) ? '이다' : '다');
const cash = n => SH.won(n).replace(/ /g, '\u00a0'); // 제목에서 줄이 갈리지 않게
const first = () => G.kind === 'lap' && !G.lap.씨; // 처음 도는 바퀴
const pick = (n, list) => list[SH.hash(G.st.seed, n) % list.length];

// 훔쳐보기와 값 부르기는 도중에 나갔다 와도 하던 데서 잇는다. 처음부터 다시 볼 수 없으니 오늘의 창고가 모두에게 공평하다
const stash = () => {
  const m = Stage.mode; if (G.kind !== 'lap' && G.kind !== 'day' || m !== 'peek' && !(m === 'bid' && G.a && !G.a.over)) return;
  const now = { 본것: G.seen, 남은: m === 'peek' ? Math.max(0, Math.round(Stage.left * 10) / 10) : 0, ...(m === 'bid' ? { 경매: G.a.keep() } : {}), ...(G.slow ? { 천천히: true } : {}) }; if (G.kind === 'day') S.set('오늘', { 날짜: G.date, ...now }); else S.set('바퀴', { ...G.lap, ...now });
};
const resume = q => { if (!q || !q.본것) return; G.seen = q.본것.slice(); G.slow = !!q.천천히; if (q.남은 > .2) peek(q.남은); else { UI.memo(true); bidStart(q.경매); } };

const going = lap => !!lap && lap.칸 < 5 && (lap.칸 > 0 || !!lap.본것); // 돌던 바퀴가 있나
const home = () => {
  stash(); UI.close(); G.kind = ''; Stage.go('alley'); UI.show('home'); $('where').textContent = ''; $('purse').textContent = ''; $('scene').setAttribute('aria-label', '밤 골목. 반쯤 열린 셔터 아래로 불빛이 새고 고양이가 앉아 있어요.');
  const lap = S.get('바퀴'), on = going(lap), best = S.get('최고'), day = S.get('오늘'), dex = SH.dex(), today = SH.today();
  $('lap-name').textContent = on ? '이어서 돌기' : '골목 한 바퀴'; $('lap-note').textContent = on ? `${lap.칸 + 1}번째 창고부터 · ${SH.won(lap.돈)}` : best ? `창고 다섯 곳 · 최고 ${SH.won(best.돈)}` : '50만 원으로 창고 다섯 곳';
  const run = SH.streak(S.get('날들', {})), mine = day && day.날짜 === today; $('day-note').textContent = (mine && day.끝 ? (day.산쪽 === 'me' ? `본전의 ${day.배}배` : '구경만 했어요') : mine ? '하던 데서 이어서' : `${SH.dayText(today)} · 하루\u00a0한\u00a0번`) + (run > 1 && mine ? ` · ${run}일째` : ''); const met = SH.IDS.filter(id => dex[id]).length; $('dex-count').textContent = met < SH.IDS.length ? `${met}/${SH.IDS.length}` : `★ ${SH.stars(dex)}`; UI.fit();
};

// ── 셔터 앞 ──
const enter = (st, purse, where) => {
  G.st = st; G.purse = purse; G.seen = st.items.map(() => 0); G.quit = false; Stage.up = 0; Stage.upDrawn = -1; Stage.go('front', st); Stage.onLift = lift; UI.show('front'); $('where').textContent = where; $('purse').textContent = G.kind === 'duel' ? '' : SH.won(purse); const P = SH.PLACES[st.place];
  $('scene').setAttribute('aria-label', `${SH.signOf(st)}. 셔터가 닫혀 있어요.`); $('story').textContent = pick(1, P.이야기); $('tip').textContent = first() ? ['셔터를 손가락으로 밀어 올려 보세요.', '오래 비추면 자세히 보여요. 잎에 하얀 무늬가 있는 화분은 아주 비싸대요.', '안 사는 것도 실력이에요.', '성큼 부르면 기가 죽는 사람이 있어요.', '마지막 창고예요. 할머니 창고에는 옛 물건이 많아요.'][G.lap.칸] : G.kind === 'day' ? '오늘은 누가 열어도 같은 창고예요. 한 번만 열 수 있어요.' : G.kind === 'duel' ? '친구도 똑같은 창고를 봐요.' : `시작하는 값은 ${SH.won(P.시작)}이에요.`; $('b-up').disabled = false; UI.fit();
};
const lift = () => { if (Stage.lifting) return; SH.sound.wake(); $('b-up').disabled = true; Stage.lift(peek); };

// ── 훔쳐보기 ──
const peek = left => { // left는 도중에 나갔다 온 사람에게 남은 시간
  const back = left != null, slow = back ? G.slow : SH.setup().천천히, sec = slow ? 10 : 6; G.slow = slow; Stage.go('peek', G.st); UI.memo(back); UI.show('peek'); $('note').textContent = back ? '아까 보던 데서 이어서 봐요.' : first() && G.lap.칸 === 0 ? '손전등을 끌어서 구석구석 비춰 보세요.' : first() && G.lap.칸 === 1 ? '하얀 무늬가 있는 화분을 찾아보세요.' : '무엇이 있을까요?'; $('scene').setAttribute('aria-label', '어두운 창고. 손전등을 끌거나 화살표 단추로 비춰 보세요.'); SH.sound.play('click');
  Stage.peek(sec, {
    onSee(i) { G.seen[i] = Math.max(1, G.seen[i]); stash(); UI.jot(i); SH.sound.play('see', G.seen.filter(Boolean).length); if (G.seen.filter(Boolean).length === 1 || G.st.items[i].cover) UI.recall(i); },
    onLook(i) { G.seen[i] = 2; stash(); UI.jot(i); UI.recall(i); SH.sound.play(SH.GOODS[G.st.items[i].id].갈림 && !G.st.items[i].cover ? 'look' : 'see', 3); },
    onEnd() { SH.sound.play('drop'); if (G.kind === 'duel') return seal(); stash(); bidStart(); },
  });
  if (back) { Stage.left = Math.min(sec, left); Stage.seen = G.seen.slice(); } else stash(); // 셔터를 올린 순간 한 번을 쓴 것이다
};

// ── 값 부르기 ──
const lines = st => st.rivals.map(q => { // 상대의 첫마디. 무엇에 끌렸는지가 새어 나온다
  const love = q.love ? SH.GOODS[q.love].이름 : ''; if (q.who === 'cool') return '…'; if (q.who === 'gran') return q.spark ? '에휴, 볼 것도 없네.' : love ? '어머, 이건 사야 해!' : '글쎄…'; if (q.who === 'go') return q.spark ? '허, 이거 참…' : love ? `${love}, 괜찮군.` : '흠.';
  if (q.who === 'kid') return st.items.some(it => it.id === 'ball' && !it.real && !it.cover) ? '어! 저거 내 공!' : st.items.some(it => it.label === '민수 장난감' && it.cover === 'box') ? '저 상자 내 거야!' : love ? `우아, ${ida(love)}!` : '심심해.'; return love ? `${love}, 느낌 있네.` : '흠, 분위기는…';
});
const bidStart = saved => {
  G.a = new SH.Auction(G.st); if (saved) G.a.again(saved); Stage.go('bid'); Stage.bidding(G.a, lines(G.st), { onBid() { bids(); stash(); }, onCall: bids, onSold: settle, onEnd: opened }); stash(); UI.show('bid'); $('scene').setAttribute('aria-label', `값 부르기. 상대는 ${G.st.rivals.map(q => nameOf(q.who)).join(', ')}.`);
  $('note').textContent = first() && G.lap.칸 < 3 ? ['켜진 오락기는 40만 원쯤 해요. 그보다 싸게 사면 남아요.', '하얀 무늬가 있는 몬스테라는 34만 원쯤 해요.', '상대가 뜨거워져도 따라가지 마세요.'][G.lap.칸] : UI.worth() || `물건 ${G.seen.filter(Boolean).length}개를 봤어요. 얼마까지 낼래요?`; bids(); UI.fit();
};
const bids = () => {
  const a = G.a, one = a.next(1), far = a.next(3), mine = a.lead === 'me', stop = a.over || G.quit; $('bid-price').textContent = mine ? '내가 불렀어요' : one > G.purse ? '돈이 모자라요' : SH.won(one); $('jump-price').textContent = mine ? '기다려요' : far > G.purse ? '돈이 모자라요' : SH.won(far); $('bid-word').textContent = a.price ? '한 칸 더' : '먼저 부르기';
  $('b-bid').disabled = stop || mine || one > G.purse; $('b-jump').disabled = stop || mine || far > G.purse; $('b-quit').disabled = stop || mine;
};
const quit = () => { if (G.a.over || G.a.lead === 'me' || G.quit) return; G.quit = true; Stage.rush = 4; $('note').textContent = '구경만 할게요. 누가 가져갈까요?'; SH.sound.play('tick'); bids(); };

// ── 정산 ── 공개 장면이 나오기 전에 먼저 적어 둔다. 도중에 앱을 닫아도 결과는 그대로다
const settle = who => {
  const st = G.st, price = who ? G.a.price : 0, gain = st.total - price, me = who === 'me', has = f => st.items.some(f), marks = []; G.res = { who, price, gain, me };
  const met = S.get('손님', {}); for (const w of [...st.rivals.map(q => q.who), ...(st.cat && G.a.cat && !G.a.cat.includes(99) || who === 'cat' ? ['cat'] : [])]) met[w] = Math.min(999, (met[w] || 0) + 1); S.set('손님', met); G.res.fresh = SH.learn(st, me);
  if (who === 'cat') marks.push('야옹'); if (has(it => it.id === 'coin' && it.real)) marks.push('천구백'); if (has(it => it.id === 'moon' && it.real)) marks.push('못난달');
  if (me) { marks.push('첫낙찰'); if (Math.abs(gain) * 100 <= price * 3) marks.push('본전딱'); if (st.total >= price * 10) marks.push('열배'); if (has(it => it.id === 'cat')) marks.push('상자고양이'); if (has(it => it.id === 'mill' && !it.real)) marks.push('어처구니'); if (has(it => it.id === 'ball' && !it.real) && st.rivals.some(q => q.who === 'kid')) marks.push('민수야'); const top = st.items[st.order[6]], one = S.get('한방'); if (gain > 0 && (!one || gain > one.판값 - one.산값)) S.set('한방', { 산값: price, 판값: st.total, 물건: SH.GOODS[top.id].이름 }); }
  if (G.kind === 'lap') { const lap = G.lap; if (me) lap.돈 += gain; G.res.helped = lap.돈 < SH.FLOOR_MONEY; if (G.res.helped) lap.돈 = SH.FLOOR_MONEY; lap.줄.push([me ? gain : null, st.total, who]); lap.칸++; if (lap.칸 === 5) { const won = lap.줄.filter(q => q[0] != null), best = S.get('최고'); if (!won.length) marks.push('구경'); if (won.length === 5) marks.push('싹쓸이'); if (won.length > 2 && won.every(q => q[0] > 0)) marks.push('빈틈없이'); G.record = !best || lap.돈 > best.돈; if (G.record) S.set('최고', { 돈: lap.돈, 날짜: SH.today() }); S.set('바퀴수', S.get('바퀴수', 0) + 1); } S.set('바퀴', lap); }
  else { const times = Math.round(st.total / Math.max(1, price) * 10) / 10; S.set('오늘', { 날짜: G.date, 끝: true, 산쪽: who, 값: price, 배: me ? times : 0, 본것: G.seen, ...(G.slow ? { 천천히: true } : {}) }); const days = S.get('날들', {}); days[G.date] = me ? times : 0; for (const d of Object.keys(days).sort().slice(0, -400)) delete days[d]; S.set('날들', days); }
  G.res.marks = SH.mark(marks); G.res.slow = !!G.slow; bids();
};
const opened = () => { const { who, me, price } = G.res; reveal(price, who ? (me ? '내가 산 값' : iga(nameOf(who)) + ' 산 값') : '아무도 안 샀어요'); };

// ── 공개 ──
const reveal = (price, label) => {
  Stage.go('open'); UI.show('open'); $('open-who').textContent = label; $('open-price').textContent = price ? SH.won(price) : '0원'; $('open-last').textContent = first() && G.lap.칸 === 1 ? '값이 싼 물건부터 나와요. 화면을 누르면 빨라져요.' : '셔터를 열어요. 화면을 누르면 빨라져요.'; $('open-sum').textContent = '0원'; SH.sound.play('shutter'); const buyer = G.kind === 'duel' ? '' : G.res.who; UI.face('open-face', buyer, 0); $('scene').setAttribute('aria-label', '불을 켠 창고. 물건이 싼 것부터 하나씩 나와요. 누르면 빨라져요.');
  const bar = $('meter'), fill = bar.querySelector('i'), line = bar.querySelector('em'); line.hidden = !price; bar.classList.remove('over'); const count = v => { const top = Math.max(price * 1.3, v * 1.06, 1000), at = price * 100 / top; fill.style.width = (v * 100 / top).toFixed(1) + '%'; line.style.left = at.toFixed(1) + '%'; line.classList.toggle('flip', at > 60); $('open-sum').textContent = SH.won(Math.round(v / 100) * 100); }; count(0);
  Stage.opening(price, { onCount: count, onItem(it) { const o = SH.GOODS[it.id]; $('open-last').textContent = `${o.이름} ${it.v ? SH.won(it.v) : '값 없음'}${o.갈림 ? ` · ${SH.see(it)}` : ''}`; }, onEven() { bar.classList.add('over'); UI.face('open-face', buyer, 1); }, onEnd() { if (buyer && G.res.gain < 0) UI.face('open-face', buyer, 3); $('open-sum').textContent = SH.won(G.st.total); Stage.after(.25, () => { const good = G.kind === 'duel' ? G.duel.이긴쪽 >= 0 : G.res.me ? G.res.gain > 0 : null; if (good != null) SH.sound.play(good ? 'good' : 'bad'); if (G.kind === 'duel') duelSum(); else sum(); }); } });
};

// 가장 큰 단서를 한 줄로 알려 준다
const lesson = () => {
  const list = G.st.items.map((it, i) => [it, i]).filter(([it]) => SH.GOODS[it.id].갈림).sort((a, b) => (b[0].real ? 1e7 : 0) + b[0].v - (a[0].real ? 1e7 : 0) - a[0].v); if (!list.length) return ''; const [it, i] = list[0], o = SH.GOODS[it.id], see = SH.see(it);
  if (it.cover) return it.real ? `${it.cover === 'box' ? '상자' : '보자기'} 속에 ${iga(o.이름)} 있었어요. ${o.눈썰미}` : ''; if (it.real) return G.seen[i] > 1 ? `잘 봤어요! ${o.이름}: ${see}.` : `지나친 단서가 있었어요. ${o.이름}: ${see}. ${o.눈썰미}`; return `${o.이름}: ${see}. ${o.눈썰미}`;
};
const chips = again => { // 정산 아래의 작은 꼬리표들
  const q = G.res, out = again ? [] : q.marks.map(k => el('span', 'stamp', `별일 도장 “${SH.MARKS[k][0]}”`)); if (!again && q.fresh.length) out.push(el('span', '', `도감에 새로 ${q.fresh.length}개`)); if (G.kind === 'day') { const run = SH.streak(S.get('날들', {})); if (run > 1) out.push(el('span', '', `${run}일째 이어서`)); out.push(el('span', '', `내일은 ${SH.PLACES[SH.dayPlace(SH.addDay(G.date, 1))].이름}`)); } return out;
};
const sum = (again = false) => {
  const { who, price, gain, me } = G.res, total = G.st.total, h = $('sum-head'), times = price ? Math.round(total / price * 10) / 10 : 0; if (again) Stage.go('open', G.st); Stage.settle(); UI.show('sum'); h.className = ''; UI.face('sum-face', who, gain >= 0 ? 1 : 3); $('scene').setAttribute('aria-label', `불을 켠 창고. ${G.st.items.map(it => SH.GOODS[it.id].이름 + ' ' + SH.won(it.v)).join(', ')}.`);
  if (me) { h.textContent = (gain > 0 ? '+' : '') + cash(gain); h.className = gain >= 0 ? 'plus' : 'minus'; $('sum-sub').textContent = `${SH.won(price)}에 사서 ${SH.won(total)}에 팔았어요. 본전의 ${times}배.`; }
  else if (who === 'cat') { h.textContent = '고양이가 샀어요'; $('sum-sub').textContent = `안에는 ${SH.won(total)}어치가 있었어요. 고양이는 돈이 없대요.`; }
  else if (who) { h.textContent = `${nameOf(who)}, ${gain >= 0 ? cash(gain) + ' 남김' : cash(-gain) + ' 손해'}`; $('sum-sub').textContent = `${SH.won(price)}에 사서 ${SH.won(total)}. ${gain < 0 ? '안 사길 잘했어요.' : gain * 2 > price ? '아까워요.' : gain * 10 > price ? '조금 남겼네요.' : '별로 안 남았네요.'}`; } else { h.textContent = '아무도 안 샀어요'; $('sum-sub').textContent = `안에는 ${SH.won(total)}어치가 있었어요.`; }
  if (G.kind === 'day') $('sum-sub').prepend(el('span', 'bars', ...SH.bars(G.st).map(h => { const i = el('i'); i.style.height = h * 12.5 + '%'; return i; }))); $('sum-tip').textContent = (G.res.helped && !again ? '골목 사람들이 5만 원까지 채워 줬어요. ' : '') + lesson(); $('sum-chips').replaceChildren(...chips(again)); $('purse').textContent = G.kind === 'lap' ? SH.won(G.lap.돈) : '';
  $('b-next').textContent = G.kind === 'day' ? '골목으로' : G.lap.칸 < 5 ? '다음 창고' : '한 바퀴 정산'; $('b-card').hidden = G.kind === 'lap' && !(me && gain > 0); note(); UI.fit();
};
const note = () => { const { who, price, gain, me } = G.res; S.set('방금', G.kind === 'day' ? { 무엇: '오늘의 창고', 날짜: SH.dayText(G.date), 결과: me ? `본전의 ${Math.round(G.st.total / price * 10) / 10}배` : '구경만 했음', 막대: SH.barText(G.st), 참고: '창고에 무엇이 있었는지는 말하지 않기' } : { 무엇: '골목 한 바퀴의 창고 하나', 산사람: who ? nameOf(who) : '없음', 산값: SH.won(price), 판값: SH.won(G.st.total), 남은돈: SH.won(gain), 가장비싼물건: SH.GOODS[G.st.items[G.st.order[6]].id].이름 }); };
const dayText = () => `셔터 열어 ${SH.dayText(G.date)}\n${SH.barText(G.st)} ${G.res.me ? '본전의 ' + Math.round(G.st.total / G.res.price * 10) / 10 + '배' : '구경만 했어요'}${G.res.slow ? ' (천천히)' : ''}`;
const brag = () => {
  const { price, gain, me } = G.res, total = G.st.total, times = price ? Math.round(total / price * 10) / 10 : 0; note();
  if (G.kind === 'day') return UI.brag({ st: G.st, 꼬리표: SH.dayText(G.date) + '의 창고', 큰글: me ? `본전의 ${times}배` : '구경만 했어요', 작은글: me ? (gain >= 0 ? '무엇이 나왔는지는 비밀이에요' : '무엇에 당했는지는 비밀이에요') : '오늘은 지갑을 지켰어요', 막대: SH.bars(G.st), 가림: .34 }, dayText());
  UI.brag({ st: G.st, 꼬리표: SH.signOf(G.st), 큰글: `${SH.won(price)} → ${SH.won(total)}`, 작은글: `${SH.GOODS[G.st.items[G.st.order[6]].id].이름} 덕분에 본전의 ${times}배` }, `셔터 열어에서 ${SH.won(price)}에 산 창고를 ${SH.won(total)}에 팔았어요. 본전의 ${times}배!`);
};

// ── 골목 한 바퀴 ──
const lapStart = () => { let lap = S.get('바퀴'); if (!going(lap)) lap = { 씨: S.get('바퀴수', 0) ? 1 + Math.floor(Math.random() * 1e8) : 0, 칸: 0, 돈: SH.SEED_MONEY, 줄: [] }; G.kind = 'lap'; G.lap = lap; lapGo(); };
const lapGo = () => { const lap = G.lap, was = {}; for (const k of ['본것', '남은', '경매', '천천히']) { was[k] = lap[k]; delete lap[k]; } enter(SH.lapStorage(G.lap.씨, G.lap.칸), G.lap.돈, `${G.lap.칸 + 1}/5 ${SH.PLACES[SH.ROUTE[G.lap.칸]].이름}`); resume(was); };
const lapEnd = () => {
  const lap = G.lap, rows = $('lap-rows'), up = lap.돈 - SH.SEED_MONEY; let k = 0; lap.줄.forEach((q, i) => { const a = lap.줄[k]; if ((q[0] ?? -1e9) > (a[0] ?? -1e9) || q[0] == null && a[0] == null && q[1] > a[1]) k = i; }); G.best = SH.lapStorage(lap.씨, k); Stage.go('open', G.best); Stage.settle(); UI.show('lap'); $('where').textContent = '한 바퀴 정산'; $('purse').textContent = '';
  $('lap-head').textContent = `${cash(lap.돈)}\u00a0· ${SH.rank(lap.돈).replace(/ /g, '\u00a0')}`; $('lap-sub').textContent = (G.record ? '최고 기록이에요! ' : '') + (up > 0 ? `50만 원으로 시작해서 ${SH.won(up)} 남겼어요.` : up < 0 ? `50만 원에서 ${SH.won(-up)} 줄었어요.` : '50만 원 그대로예요.') + (S.get('바퀴수', 0) === 1 ? ' 골목에서 오늘의 창고도 열어 보세요.' : '');
  rows.replaceChildren(...lap.줄.map((q, i) => el('li', '', el('span', '', ['문방구', '이사집', '문방구', '이사집', '할머니'][i]), el('b', q[0] > 0 ? 'plus' : q[0] < 0 ? 'minus' : '', q[0] == null ? '구경' : (q[0] > 0 ? '+' : q[0] < 0 ? '−' : '') + SH.short(Math.abs(q[0])))))); $('scene').setAttribute('aria-label', '이번 바퀴에서 가장 기억에 남는 창고'); SH.sound.play(G.record || up > 0 ? 'good' : 'even'); S.set('방금', { 무엇: '골목 한 바퀴', 끝돈: SH.won(lap.돈), 칭호: SH.rank(lap.돈), 산창고: lap.줄.filter(q => q[0] != null).length + '곳', 최고기록: !!G.record }); UI.fit();
};
const lapBrag = () => { const lap = G.lap; UI.brag({ st: G.best, 꼬리표: '골목 한 바퀴', 큰글: SH.won(lap.돈), 작은글: `${SH.rank(lap.돈)} · 50만 원으로 시작`, 줄: lap.줄.map((q, i) => [['문방구', '이사집', '문방구', '이사집', '할머니'][i], q[0] == null ? '구경' : (q[0] > 0 ? '+' : q[0] < 0 ? '−' : '') + SH.short(Math.abs(q[0])), q[0] || 0]) }, `셔터 열어에서 50만 원으로 골목 한 바퀴를 돌아 ${SH.won(lap.돈)}을 만들었어요. 칭호는 “${SH.rank(lap.돈)}”!`); };

// ── 오늘의 창고 ──
const dayStart = () => { G.kind = 'day'; G.date = SH.today(); const d = S.get('오늘'), st = SH.dayStorage(G.date), same = d && d.날짜 === G.date; if (same && d.끝) { G.st = st; G.seen = d.본것 || st.items.map(() => 0); G.res = { who: d.산쪽, price: d.값, gain: st.total - d.값, me: d.산쪽 === 'me', marks: [], fresh: [], slow: !!d.천천히 }; $('where').textContent = `${SH.dayText(G.date)}의 창고`; $('purse').textContent = ''; return sum(true); } enter(st, SH.DAY_MONEY, `${SH.dayText(G.date)}의 창고`); if (same) resume(d); };

// ── 몰래 입찰 ──
const duelOpen = () => { const mine = S.get('도전장'); $('duel-mine').textContent = mine ? `지난번에 보낸 도전장: ${mine.낱말}` : ''; $('duel-say').textContent = ''; $('duel-text').value = ''; UI.open('d-duel'); };
const duelGo = duel => { UI.close(); G.kind = 'duel'; G.duel = duel; enter(SH.duelStorage(duel.n), 0, duel.a == null ? '도전장 만들기' : '친구의 도전장'); };
const seal = () => { Stage.go('front', G.st); Stage.up = 0; Stage.upDrawn = -1; Stage.onLift = null; UI.show('seal'); $('note').textContent = UI.worth() || '얼마까지 낼래요? 많이 적은 사람이 사요.'; $('seal-range').value = 40; dial(0); UI.fit(); };
const dial = d => { const q = $('seal-range'); q.value = Math.max(0, Math.min(105, +q.value + d)); const v = SH.PRICES[+q.value]; $('seal-price').textContent = v ? SH.won(v) : '안 살래요'; q.setAttribute('aria-valuetext', $('seal-price').textContent); };
const sealed = () => {
  const code = +$('seal-range').value, D = G.duel; SH.sound.play('sold');
  if (D.a == null) { D.a = code; D.words = SH.dare(D.n, code); S.set('도전장', { 번호: D.n, 값칸: code, 낱말: D.words.join(' '), 글: dareText(D.words) }); $('code-head').textContent = '도전장이 나왔어요'; $('code-sub').textContent = '친구가 이 낱말을 넣으면 같은 창고를 봐요. 친구가 보내 준 답장 낱말을 넣으면 창고가 열려요.'; codes(D.words); return; }
  D.b = code; Object.assign(D, SH.judge(G.st, D.a, D.b)); D.words = SH.reply(D.n, D.a, D.b); D.이긴쪽 = -D.이긴쪽; D.산쪽 = -D.산쪽; D.나 = D.b; D.친구 = D.a; duelReveal(); // 나는 b쪽이다
};
const dareText = words => `셔터 열어 몰래 입찰 도전장!\n같은 창고를 보고 값을 몰래 적어요. 너는 얼마 부를래?\n암호 ${words.join(' ')}`;
const codes = words => { UI.show('code'); $('b-code-send').hidden = !words.length; $('code-words').replaceChildren(...words.map(w => el('span', '', w))); UI.fit(); };
const duelReveal = () => { const D = G.duel; SH.learn(G.st, D.산쪽 > 0); reveal(Math.max(SH.PRICES[D.나], SH.PRICES[D.친구]), D.산쪽 > 0 ? '내가 산 값' : D.산쪽 < 0 ? '친구가 산 값' : '둘 다 같은 값'); };
const duelSum = () => {
  const D = G.duel, mine = SH.PRICES[D.나], yours = SH.PRICES[D.친구], say = v => v ? SH.won(v) : '안 삼'; Stage.settle(); $('code-head').textContent = D.이긴쪽 > 0 ? '내가 이겼어요!' : D.이긴쪽 < 0 ? '친구가 이겼어요' : '비겼어요';
  $('code-sub').textContent = `나 ${say(mine)}, 친구 ${say(yours)}. ${D.산쪽 ? `${D.산쪽 > 0 ? '내가' : '친구가'} 사서 ${D.이익 >= 0 ? SH.won(D.이익) + ' 남겼어요.' : SH.won(-D.이익) + ' 손해 봤어요.'}` : '값이 같아서 아무도 못 샀어요.'}${D.words ? ' 이 답장 낱말을 보내면 친구도 결과를 봐요.' : ''}`; codes(D.words || []);
};
const duelSend = () => { const D = G.duel, back = D.b != null, text = back ? `셔터 열어 몰래 입찰 답장!\n${D.이긴쪽 > 0 ? '내가 이겼어.' : D.이긴쪽 < 0 ? '네가 이겼어.' : '비겼어.'} 낱말을 넣으면 창고가 열려.\n암호 ${D.words.join(' ')}` : dareText(D.words); if (back) S.set('도전장', { ...(S.get('도전장') || {}), 글: text }); UI.brag({ st: G.st, 꼬리표: '몰래 입찰', 큰글: back ? '답장이 왔어요' : '너는 얼마 부를래?', 작은글: back ? '낱말을 넣으면 창고가 열려요' : '같은 창고를 보고 값을 몰래 적어요', 낱말: D.words, 가림: .2 }, text, true); };
const duelRead = () => {
  const q = SH.readWords($('duel-text').value), say = $('duel-say'), mine = S.get('도전장'); if (q.틀림) { say.textContent = '낱말 하나가 다른 것 같아요. 받은 글을 그대로 붙여 넣어 주세요.'; return; } if (q.못읽음 != null) { say.textContent = q.못읽음 ? `낱말이 ${q.못읽음}개예요. 도전장은 네 개, 답장은 다섯 개예요.` : '낱말을 찾지 못했어요.'; return; }
  if (!q.답장) { if (mine && mine.번호 === q.n && mine.값칸 === q.a) { say.textContent = '내가 보낸 도전장이에요. 친구의 답장 낱말 다섯 개를 넣어 주세요.'; return; } return duelGo({ n: q.n, a: q.a }); }
  UI.close(); G.kind = 'duel'; G.st = SH.duelStorage(q.n); G.seen = G.st.items.map(() => 0); G.duel = { n: q.n, a: q.a, b: q.b, ...SH.judge(G.st, q.a, q.b), 나: q.a, 친구: q.b, words: null }; $('where').textContent = '몰래 입찰 결과'; $('purse').textContent = ''; Stage.go('open', G.st); duelReveal(); // 나는 도전한 a쪽이다
};

// ── 단추 ──
const next = () => { if (G.kind === 'day') return home(); if (G.lap.칸 < 5) lapGo(); else lapEnd(); };
const taps = { 'b-home': home, 'b-help': () => UI.open('d-help'), 'b-lap': lapStart, 'b-day': dayStart, 'b-duel': duelOpen, 'b-dex': () => { UI.dex(); UI.open('d-dex'); }, 'b-log': () => { UI.log(); UI.open('d-log'); }, 'b-set': () => UI.settings(), 'b-up': lift, 'b-quit': quit, 'b-bid': () => { if (G.a.next(1) <= G.purse && Stage.mine(1)) bids(); }, 'b-jump': () => { if (G.a.next(3) <= G.purse && Stage.mine(3)) bids(); }, 'b-card': brag, 'b-next': next, 'b-lap-card': lapBrag, 'b-again': lapStart, 'b-less': () => dial(-1), 'b-more': () => dial(1), 'b-seal': sealed, 'b-code-done': home, 'b-code-send': duelSend, 'b-dare': () => duelGo({ n: Math.floor(Math.random() * 1024) }), 'b-read': duelRead, 't-goods': () => UI.dex(), 't-folks': () => UI.folks(), 'b-sound': () => { UI.set('소리', !SH.setup().소리); SH.sound.wake(); SH.sound.play('look'); } };
for (const id in taps) $(id).addEventListener('click', () => { SH.sound.wake(); taps[id](); });
for (const q of document.querySelectorAll('.x')) q.addEventListener('click', () => q.closest('dialog').close());
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } });
$('seal-range').addEventListener('input', () => dial(0)); $('s-sound').addEventListener('change', e => UI.set('소리', e.target.checked)); $('s-slow').addEventListener('change', e => UI.set('천천히', e.target.checked)); $('s-calm').addEventListener('change', e => UI.set('차분히', e.target.checked)); for (const q of document.getElementsByName('look')) q.addEventListener('change', () => UI.set('화면', q.value));
$('b-wipe').addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '정말 지울까요? 한 번 더 누르면 지워요'; return; } S.wipe(); UI.look(); home(); });
$('card-text').addEventListener('focus', e => e.target.select());
addEventListener('keydown', e => { const k = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }[e.key]; if (k && Stage.mode === 'peek') { e.preventDefault(); Stage.nudge(...k); } });
addEventListener('resize', () => UI.fit()); addEventListener('pagehide', stash); document.addEventListener('visibilitychange', () => { if (document.hidden) stash(); }); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => UI.look());

// 건전지는 무대의 시계를 따라 준다
const wasStep = Stage.step; Stage.step = function (dt) { wasStep.call(this, dt); if (this.mode === 'peek') { const k = Math.max(0, this.left / this.peekFor), b = $('battery'); const say = Math.max(0, Math.ceil(this.left)) + '초'; b.querySelector('i').style.transform = `scaleX(${k.toFixed(3)})`; if (b.lastElementChild.textContent !== say) b.lastElementChild.textContent = say; b.classList.toggle('low', k < .34); } };

UI.look(); Stage.start($('scene')); if (S.get('바퀴수', 0) || S.get('바퀴') || S.get('오늘') || S.get('도전장')) home(); else { UI.show('front'); lapStart(); } // 처음 온 사람은 바로 첫 셔터 앞이다
document.fonts.ready.then(() => { Stage.layers = {}; Stage.refresh(); });
