'use strict';
// 셔터 열어 (13/14) 글과 창. 도감, 물건, 기록, 설정, 자랑하기, 몰래 입찰 창을 채운다.
const $ = id => document.getElementById(id), G = SH.game = { kind: '', st: null, seen: [], purse: 0 };
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k != null) e.append(k); return e; };
const UI = SH.ui = {
  show(view) { document.body.dataset.view = view; for (const q of document.querySelectorAll('.pane')) q.hidden = !q.dataset.pane.split(' ').includes(view); this.fit(); const now = document.activeElement; if (now && now !== document.body && !now.offsetParent) { const to = document.querySelector('.pane:not([hidden]) .go:not(:disabled)'); if (to) to.focus({ preventScroll: true }); else now.blur(); } }, // 자판으로 하는 사람이 자리를 잃지 않게 한다
  fit() { // 그림판 크기. 390×664에서도 한 화면에 들어가게 아래 칸 몫을 먼저 뺀다
    const wide = getComputedStyle($('app')).display === 'grid', box = $('stage').parentElement.clientWidth || window.innerWidth; let w;
    if (wide) w = Math.min($('stage').clientWidth, (window.innerHeight - 150) * 1.2); else { const need = Math.max({ peek: 142, bid: 186, open: 180, seal: 262 }[document.body.dataset.view] || 0, $('panel').offsetHeight); w = Math.min(box, (window.innerHeight - $('stage').offsetTop - 80 - need) * 1.2); } // 놀이하는 동안에는 글이 두 줄이 되어도 그림판이 흔들리지 않게 넉넉히 뺀다
    Stage.size(Math.max(210, Math.floor(w)), wide ? $('stage').clientWidth : box);
  },
  icon(it, w = 38, h = 38, opts = {}) { const cv = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 2.5); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); const L = it.cover !== 'box' && SH.GOODS[it.id].크기 === 'L'; SH.paint(c, it, w / 2, h * .965, Math.min(w / 118, h / (L ? 160 : 112)), { thick: Math.max(1.1, w / 52), open: false, ...opts }); return cv; },
  face(id, who, mood) { // 산 사람의 얼굴
    const cv = $(id), rival = who && who !== 'me' && who !== 'friend'; cv.hidden = !rival; if (!rival) return; cv.width = cv.height = 144; const c = cv.getContext('2d'); c.scale(3, 3); if (who === 'cat') SH.paint(c, { id: 'cat' }, 24, 46, .42, { thick: 1.1 }); else SH.paintCast(c, who, 23, mood === 3 ? 48 : 52, .43, { mood, thick: 1.1 });
  },
  open(id) { const d = $(id); d.tabIndex = -1; if (!d.open) d.showModal(); d.focus({ preventScroll: true }); d.scrollTop = 0; }, // 창 자체에 초점을 두어 닫기 단추에 테두리가 생기지 않게 한다
  close() { for (const d of document.querySelectorAll('dialog[open]')) d.close(); },

  // ── 메모 ── 일곱 칸. 못 본 물건은 빈칸으로 남는다
  memo(fill = false) {
    const box = $('memo'), dex = SH.dex(); box.replaceChildren(); G.cells = G.st.items.map(() => null); G.next = 0;
    for (let i = 0; i < 7; i++) { const b = el('button', 'none', '·'); b.type = 'button'; b.disabled = true; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', '아직 못 본 물건'); box.append(b); }
    if (fill) G.seen.forEach((n, i) => { if (n) this.jot(i, dex); });
  },
  known(it, dex) { const o = SH.GOODS[it.id]; return !it.cover && SH.knows(dex, it.id, it.real) ? o.값[it.real ? 1 : 0] : null; }, // 도감에 있는 값
  jot(i, dex = SH.dex()) { // i번 물건을 메모에 적거나 고쳐 적는다
    const it = G.st.items[i], o = SH.GOODS[it.id], looked = G.seen[i] > 1; let b = G.cells[i]; if (!b) { b = $('memo').children[G.next++]; G.cells[i] = b; b.disabled = false; b.className = ''; b.onclick = () => this.recall(i); }
    b.classList.toggle('looked', looked); const v = this.known(it, dex), split = o.갈림 && !it.cover; let text = it.cover ? '?' : split && !looked ? '?' : v == null ? '?' : SH.short(v);
    b.replaceChildren(this.icon(it, 38, 38, { hue: i }), text); b.setAttribute('aria-label', this.line(i) + (text === '?' ? ' 값은 몰라요.' : ` 보통 ${text}쯤 해요.`));
  },
  line(i) { const it = G.st.items[i], o = SH.GOODS[it.id]; if (it.cover === 'box') return `상자: “${it.label}”라고 적혀 있어요.`; if (it.cover) return G.seen[i] > 1 ? '보자기: 위로 삐죽 나온 데를 잘 보세요.' : '보자기에 싼 물건'; return G.seen[i] > 1 && o.갈림 ? `${o.이름}: ${SH.see(it)}.` : o.이름; },
  recall(i) { $('note').textContent = this.line(i); },
  worth() { const dex = SH.dex(); let sum = 0, some = 0; G.st.items.forEach((it, i) => { const o = SH.GOODS[it.id], v = G.seen[i] && (!o.갈림 || G.seen[i] > 1) ? this.known(it, dex) : null; if (v != null) { sum += v; some++; } }); return some ? `도감에서 아는 값만 더하면 ${SH.won(SH.about(sum))}쯤이에요.` : ''; },

  // ── 도감 ──
  dex() {
    const dex = SH.dex(), box = $('dex-list'); box.className = ''; box.replaceChildren(); $('t-goods').setAttribute('aria-selected', 'true'); $('t-folks').setAttribute('aria-selected', 'false'); box.append(el('p', 'fine', `★는 값나가는 쪽까지 본 물건이에요. 지금 ${SH.stars(dex)}개. 값은 창고마다 조금씩 달라요.`));
    for (const [name, key] of [['문 닫은 문방구', 'm'], ['이사 가는 집', 'i'], ['할머니 창고', 'h'], ['어디서나, 상자 안에서', 'x b']]) {
      const ids = SH.IDS.filter(id => key.includes(SH.GOODS[id].곳)); box.append(el('h3', '', `${name} ${ids.filter(id => dex[id]).length}/${ids.length}`));
      for (const id of ids) { const o = SH.GOODS[id], have = dex[id], b = el('button', have ? 'cell' : 'cell none'); b.type = 'button'; b.dataset.id = id; if (!have) { b.textContent = '?'; b.disabled = true; b.setAttribute('aria-label', '아직 못 본 물건'); } else { b.append(this.icon({ id, real: have[1] > 0, year: have[1] ? 1998 : 2003 }, 60, 60), o.이름); if (o.갈림 && have[1]) b.append(el('i', '', ' ★')); b.onclick = () => this.item(id); } box.append(b); }
    }
  },
  folks() {
    const met = S.get('손님', {}), box = $('dex-list'); box.className = 'folks'; box.replaceChildren(); $('t-goods').setAttribute('aria-selected', 'false'); $('t-folks').setAttribute('aria-selected', 'true');
    for (const who in SH.FOLKS) { const n = met[who] || 0, [name, knows, habit] = SH.FOLKS[who], cv = document.createElement('canvas'); cv.width = 184; cv.height = 216; const c = cv.getContext('2d'); c.scale(2, 2); if (who === 'cat') SH.paintPaw(c, 56, 108, .82, .8); else SH.paintCast(c, who, 44, 107, .82, { mood: n > 2 ? 1 : 0, raise: 0, thick: 1.7 }); if (!n) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#5D6871'; c.fillRect(0, 0, 92, 108); } box.append(el('div', 'folk', cv, el('div', '', el('h3', '', n ? name : '아직 못 만난 손님'), n ? el('p', '', knows) : null, el('p', 'fine', n > 2 ? habit : n ? `${3 - n}번 더 만나면 버릇이 보여요.` : '')))); }
  },
  item(id) {
    const o = SH.GOODS[id], have = SH.dex()[id] || [0, 0, 0], body = $('item-body'); $('item-name').textContent = o.이름; body.replaceChildren(); const pair = el('div', o.갈림 ? 'pair' : 'pair one');
    (o.갈림 ? [0, 1] : [0]).forEach(k => { const met = have[k] > 0, f = el('figure', '', met ? this.icon({ id, real: !!k, year: k ? 1998 : 2003 }, 128, 144) : null); if (met) f.append(el('b', '', id === 'cat' ? '값 없음' : SH.won(o.값[k]) + '쯤'), o.갈림 ? o.보임[k] : ''); else f.append(el('b', '', '?'), k ? '값나가는 쪽은 아직 못 봤어요' : '흔한 쪽은 아직 못 봤어요'); pair.append(f); });
    body.append(pair); if (o.갈림) body.append(el('p', '', have[0] && have[1] || have[1] ? o.눈썰미 : '두 가지가 있는 물건이에요. 가까이 비춰서 다른 점을 찾아보세요.')); body.append(el('p', 'memory', o.추억), el('p', 'fine', `지금까지 ${have[0] + have[1]}번 봤고, ${have[2]}번 샀어요.`));
    S.set('물건', { 이름: o.이름, 게임에서본모습: o.갈림 ? o.보임[have[1] ? 1 : 0] : '', 추억: o.추억, 참고: '게임에서 지어낸 값이라 실제 시세와 다름' }); $('ask-item').hidden = 'x b'.includes(o.곳) && ['empty', 'cat', 'paper'].includes(id); this.open('d-item');
  },

  // ── 기록 ──
  log() {
    const box = $('log-body'), best = S.get('최고'), one = S.get('한방'), days = S.get('날들', {}), have = S.get('도장', []); box.replaceChildren(); const stat = (a, b) => box.append(el('div', 'stat', a, el('b', '', b)));
    stat('골목 한 바퀴 최고', best ? `${SH.won(best.돈)} · ${SH.rank(best.돈)}` : '아직 없어요'); stat('돌아본 바퀴', `${S.get('바퀴수', 0)}번`); stat('한 창고에서 가장 크게 남긴 돈', one ? `${SH.won(one.판값 - one.산값)} (${one.물건.replace(/ /g, '\u00a0')})` : '아직 없어요');
    const list = Object.keys(days).sort().reverse().slice(0, 10); const run = SH.streak(days); box.append(el('h3', '', '오늘의 창고' + (run > 1 ? ` · ${run}일째 이어서` : ''))); if (!list.length) box.append(el('p', 'fine', '아직 연 날이 없어요.')); for (const d of list) stat(SH.dayText(d), days[d] ? '본전의 ' + days[d] + '배' : '구경만 했어요');
    box.append(el('h3', '', `별일 도장 ${have.length}/${Object.keys(SH.MARKS).length}`)); const m = el('div', 'marks'); for (const k in SH.MARKS) { const got = have.includes(k), d = el('div', got ? '' : 'none', got ? SH.MARKS[k][0] : '?'); if (got) d.title = SH.MARKS[k][1]; m.append(d); } box.append(m); const last = have.slice().reverse()[0]; if (last && SH.MARKS[last]) box.append(el('p', 'fine', `마지막 도장: ${SH.MARKS[last][0]}. ${SH.MARKS[last][1]}.`));
  },

  // ── 자랑하기 ──
  brag(card, text, dare = false) {
    const url = SH.cardArt(card).toDataURL('image/png'), img = $('card-img'); img.src = url; img.alt = `${card.큰글} ${card.작은글}`; $('card-save').href = url; $('card-text').value = text; $('card-title').textContent = dare ? '도전장 보내기' : '자랑하기'; $('ask-brag').hidden = dare; $('ask-dare').hidden = $('card-hint').hidden = !dare;
    let file = null; try { const raw = atob(url.split(',')[1]), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); file = new File([bytes], 'shutter.png', { type: 'image/png' }); } catch (e) { file = null; }
    const can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); $('card-share').hidden = !can; $('card-share').onclick = () => { navigator.share({ files: [file] }).catch(() => {}); }; $('card-send').hidden = !navigator.share; $('card-send').onclick = () => { navigator.share({ text }).catch(() => {}); }; this.open('d-card'); const q = $('card-text'); q.style.height = 'auto'; q.style.height = q.scrollHeight + 4 + 'px';
  },

  // ── 설정 ──
  look() { const s = SH.setup(), root = document.documentElement; if (s.화면 === '자동') root.removeAttribute('data-look'); else root.dataset.look = s.화면; const calm = s.차분히 || matchMedia('(prefers-reduced-motion: reduce)').matches; root.toggleAttribute('data-calm', calm); Stage.calm = calm; Stage.refresh(); SH.sound.on = s.소리; $('b-sound').setAttribute('aria-pressed', String(s.소리)); $('b-sound').setAttribute('aria-label', s.소리 ? '소리 끄기' : '소리 켜기'); },
  set(key, value) { const s = SH.setup(); s[key] = value; S.set('설정', s); this.look(); },
  settings() { const s = SH.setup(); $('s-sound').checked = s.소리; $('s-slow').checked = s.천천히; $('s-calm').checked = s.차분히; for (const q of document.getElementsByName('look')) q.checked = q.value === s.화면; $('b-wipe').textContent = '기록 모두 지우기'; $('b-wipe').dataset.sure = ''; this.open('d-set'); },
};

SH.FOLKS = {
  go: ['고 사장', '옛 물건은 귀신같이 알아봐요.', '얼굴에 다 드러나요. 땀을 닦으면 한도가 가까운 거예요.'],
  cool: ['쿨거래', '되팔 물건을 잘 알아요.', '표정이 없어요. 값을 성큼 올리면 진짜 갖고 싶은 거예요.'],
  kid: ['민수', '값은 몰라요. 장난감이면 다 좋아요.', '제 이름이 보이면 물불을 안 가려요. 성큼 부르면 기가 죽어요.'],
  gran: ['왕년 할머니', '옛 물건과 살림을 잘 알아요.', '거꾸로예요. 좋은 걸 보면 오히려 한숨을 쉬어요.'],
  cafe: ['카페 사장', '분위기만 좋으면 고장 나도 사요.', '성큼 부르면 기가 죽어요.'],
  cat: ['고양이', '아무것도 몰라요.', '가끔 앞발을 들어요. 돈은 없대요.'],
};
SH.streak = days => { let n = 0, d = SH.today(); if (!(d in days)) d = SH.addDay(d, -1); for (; d in days; d = SH.addDay(d, -1)) n++; return n; }; // 이어서 연 날 수
