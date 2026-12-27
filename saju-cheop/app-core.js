/* 사주첩: 저장·설정·사주 읽기·화면 그리기·피클 요약. app.js와 같은 전역 스코프를 나눠 쓴다 */
  'use strict';
  const S = window.Saju, C = window.CalData, T = window.Texts, U = T.UI;
  const APP = '사주첩';
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => [...(r || document).querySelectorAll(q)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const nb = s => String(s).replace(/ /g, '\u00a0');
  const pad = n => String(n).padStart(2, '0');
  const josa = (w, pair) => { const c = w.charCodeAt(w.length - 1) - 44032, [a, b] = pair.split('/'); return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const md = c => nb(`${c.m}월 ${c.d}일`), ymd = c => nb(`${c.y}년 ${c.m}월 ${c.d}일`), iso = c => `${c.y}-${pad(c.m)}-${pad(c.d)}`;
  const dayOf = min => C.civil(Math.floor(min / 1440));
  const week = n => '일월화수목금토'[C.mod(n + 4, 7)] + '요일';
  const todayNo = () => { const d = new Date(); return C.dayNo(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const clock = m => nb(`${m < 720 ? '오전' : '오후'} ${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)}`);
  const self = c => S.STEM[c.me] + S.EL[S.stemEl(c.me)];                       // 예: 무토
  const godWord = g => `${S.GOD[g]}(${T.GOD_EASY[g]})`;

  // ───────── 저장 ─────────
  // 저장소가 막힌 기기에서는 창을 닫기 전까지만 기억한다
  const memory = {};
  let blocked = false;
  const store = {
    raw(k) { try { return localStorage.getItem(k); } catch (e) { blocked = true; return k in memory ? memory[k] : null; } },
    put(k, text) { memory[k] = text; try { localStorage.setItem(k, text); return true; } catch (e) { blocked = true; return false; } },
    del(k) { delete memory[k]; try { localStorage.removeItem(k); } catch (e) { blocked = true; } },
    keys(head) { let all; try { all = Object.keys(localStorage); } catch (e) { all = Object.keys(memory); } return all.filter(k => k.startsWith(head)); },
    // 읽지 못한 기록은 지우지 않고 sj:broken:에 따로 둔다
    get(k, fix) {
      const text = store.raw(k);
      if (text === null) return null;
      try { const v = fix(JSON.parse(text)); if (v !== undefined) return v; } catch (e) { /* 아래에서 따로 보관 */ }
      store.put('sj:broken:' + k.slice(3), text);
      return null;
    },
    set(k, v) { return store.put(k, JSON.stringify(v)); }
  };
  const BROKEN = 'sj:broken:', MEMO = 'sj:memo:';
  // 전화번호, 주민번호 모양, 메일 주소는 저장하지 않는다
  const PRIVATE = /\d{6}[-\s]?\d{7}|01\d[-\s.]?\d{3,4}[-\s.]?\d{4}|\S+@\S+\.\S+/;
  const REL = { me: '나', lover: '연인', friend: '친구', family: '가족', etc: '그 밖' };
  const newId = () => Array.from({ length: 6 }, () => 'bcdfghjkmnpqrstvwxyz'[Math.floor(Math.random() * 20)]).join('');

  function cleanPerson(p) {                                    // 모양이 맞는 기록만 받는다
    if (!p || typeof p !== 'object') return null;
    const n = v => Number.isInteger(v) ? v : null, name = String(p.name || '').trim().slice(0, 10);
    const q = { id: /^[a-z-]{2,12}$/.test(p.id) ? p.id : newId(), name: name && !PRIVATE.test(name) ? name : '이름 없음', rel: REL[p.rel] ? p.rel : 'etc', sex: p.sex === 'm' ? 'm' : 'f',
      cal: p.cal === 'lunar' ? 'lunar' : 'solar', y: n(p.y), m: n(p.m), d: n(p.d), leap: !!p.leap, h: n(p.h), mi: n(p.mi) || 0, unknown: !!p.unknown || n(p.h) === null, place: place(p)[0] };
    return S.chart(q).error ? null : q;
  }
  const place = p => T.PLACES.find(x => x[0] === p.place) || T.PLACES[0];
  const OPT = { solar: true, zasi: 'split', hist: true, theme: 'auto', deep: false, more: false };
  let opt = Object.assign({}, OPT, store.get('sj:opt', v => v && typeof v === 'object' ? v : undefined));
  let people = [], active = '';
  function load() {
    people = store.get('sj:profiles', v => {
      if (!Array.isArray(v)) return undefined;
      const ok = v.map(cleanPerson).filter(Boolean);
      if (ok.length < v.length) store.put(BROKEN + 'profiles', store.raw('sj:profiles'));
      return ok;
    }) || [];
    active = (store.raw('sj:active') || '').replace(/"/g, '');
    settle();
  }
  const settle = want => { if (!people.some(p => p.id === active)) active = (people.find(p => p.id === want) || people.find(p => p.rel === 'me') || people[0] || {}).id || ''; };
  const savePeople = () => { store.put('sj:active', active); return store.set('sj:profiles', people); };
  const saveOpt = () => store.set('sj:opt', opt);

  // 예시. 실제 인물이 아니라 지어낸 생일이다
  const SAMPLE = [
    { id: 'ex-a', name: '구름', rel: 'me', sex: 'f', cal: 'solar', y: 1999, m: 9, d: 27, h: 10, mi: 0, place: '서울' },
    { id: 'ex-b', name: '새벽', rel: 'lover', sex: 'm', cal: 'solar', y: 1998, m: 10, d: 27, h: 20, mi: 35, place: '부산' }
  ];
  const isSample = () => !people.length;
  const folk = () => isSample() ? SAMPLE : people;
  const me = () => folk().find(p => p.id === active) || folk()[0];

  // 계산은 사람과 설정이 같으면 다시 하지 않는다
  const cache = new Map();
  function read(p) {
    const key = JSON.stringify([p.cal, p.y, p.m, p.d, p.leap, p.h, p.mi, p.unknown, p.sex, p.place, opt.solar, opt.zasi, opt.hist]);
    if (!cache.has(key)) {
      const lon = place(p)[1], c = S.chart(Object.assign({}, p, { lon }), opt);
      cache.set(key, { c, a: S.analyze(c), stars: S.stars(c), bonds: S.relations(c), lon });
    }
    return cache.get(key);
  }

  // ───────── 작은 조각 ─────────
  const btn = (act, text, v, cls, attr) => `<button type="button" class="${cls === undefined ? 'btn' : cls}" data-act="${act}"${v === undefined ? '' : ` data-v="${v}"`} ${attr || ''}>${text}</button>`;
  const ul = (cls, items) => `<ul class="${cls}">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
  const fine = (t, cls) => `<p class="fine ${cls || ''}">${t}</p>`;
  const say = rows => `<dl>${rows.map(([k, v]) => `<div class="say"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const goodCare = (g, a, c, b) => `<div class="two"><div><h3 class="x0">${g}</h3>${ul('marks', a)}</div><div><h3 class="x1">${c}</h3>${ul('marks care', b)}</div></div>`;
  const section = (title, body, side) => `<section class="sec"><header><h2>${title}</h2>${side || ''}</header>${body}</section>`;
  const segment = (act, now, items, label) => `<div class="seg" role="group" aria-label="${label}">${items.map(([v, t]) => btn(act, t, v, '', `aria-pressed="${String(v) === String(now)}"`)).join('')}</div>`;
  const cols = (a, b) => `<div class="cols"><div>${a.join('')}</div><div>${b.join('')}</div></div>`;
  const more = (t, items) => `<details><summary>${t}</summary>${ul('', items.filter(Boolean))}</details>`;
  const now = t => `<span class="now">${t}</span>`;
  const turn = (list, start, n) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(start + i) % list.length]);
  // 다섯 단계를 먹의 짙기로 보여 준다
  const dots = (n, small) => `<span class="dots${small ? ' s' : ''}" role="img" aria-label="다섯 단계 중 ${n}단계">${[.28, .44, .6, .78, 1].map((k, i) => i < n ? `<i class="on" style="--k:${k}"></i>` : '<i></i>').join('')}</span>`;
  // 인주 도장: 가장자리가 고르지 않은 네모 안에 두 글자를 비워 낸다
  const EDGE = [[4, 5.5], [13, 4], [28, 5.2], [42, 3.8], [59, 5], [60.4, 15], [59, 30], [60.2, 44], [59, 59.4], [45, 60.4], [30, 59], [15, 60.4], [4.6, 59], [3.6, 45], [5, 30], [3.4, 16]];
  function seal(text, e) {
    const fill = e === undefined ? 'var(--seal)' : `var(--e${e})`, ink = e === undefined ? 'var(--on-seal)' : `var(--o${e})`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="${fill}" d="M${EDGE.join('L')}z"/><path fill="none" stroke="${ink}" stroke-width="1.3" d="M8.5 9 55 8.6 55.4 55 9 55.6z" opacity=".75"/>` +
      [...text].map((c, i) => `<text x="32" y="${29 + i * 20.5}" fill="${ink}">${c}</text>`).join('') + '</svg>';
  }
  const mySeal = c => seal(S.name(c.day), S.stemEl(c.me));
  const TAIL = '<svg viewBox="0 0 42 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h42v20L21 8 0 20z"/></svg>';
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;

  // ───────── 상태 ─────────
  const st = { tab: 'today', day: 0, luck: null, moon: 0, a: '', b: '', mode: 'love', quick: null, base: todayNo() };

  // ───────── 오늘 ─────────
  const dayName = k => ({ '-1': '어제', 0: '오늘', 1: '내일' })[k] || md(C.civil(st.base + k));
  function viewToday() {
    const p = me(), { c, a, lon } = read(p), n = st.base + st.day, d = S.daily(c, a, n), g = T.DAY[d.god], L = T.LEVEL[d.level], E = T.EL[d.el];
    const step = Math.floor(d.i / 10) + c.day, word = S.name(d.i), near = Math.abs(st.day) < 2;
    const from = Math.round(((d.hour * 2 - 1) * 60 + (opt.solar ? 540 - lon * 4 : 0)) / 10) * 10, to = from + 120;
    const who = p.rel === 'me' && !isSample() ? '나' : esc(p.name);
    return cols([`<div><div class="days">${btn('day', arrow(-1) + dayName(st.day - 1), -1, 'link')}
        <p aria-live="polite"><b>${dayName(st.day)}</b><span>${near ? md(C.civil(n)) + ' ' : ''}${week(n)}</span></p>${btn('day', dayName(st.day + 1) + arrow(1), 1, 'link')}</div>
      <article class="leaf hero"><div class="in"><div class="spine">${TAIL}<p>${word}일<i lang="zh-Hant">${S.hanja(d.i)}</i></p>${TAIL}</div>
        <div class="hero-t"><p class="lv">${L[0]}</p><h2>${d.level > 2 ? g.h[step % 3] : g.l}</h2><p class="sub">${L[1]}</p>${ul('keys', turn(g.k, step, 3))}
          <div class="pt"><b>${d.score}<small>점</small></b>${dots(d.level)}</div></div></div></article>
      ${st.day ? btn('day', '오늘로 돌아가기', 0, 'link') : ''}</div>`
    ], [
      section('이런 하루예요', goodCare('잘 되는 것', turn(g.g, step, 3), '조심할 것', turn(g.c, step, 2))),
      section('행운 포인트', `<dl class="luck"><div><dt>색</dt><dd><i class="e${d.el}"></i>${E.color}</dd></div><div><dt>방향</dt><dd>${E.dir}</dd></div><div><dt>숫자</dt><dd>${d.num}</dd></div>
        <div><dt>시간대</dt><dd>${clock(from)}~${from < 720 === to < 720 ? clock(to).slice(3) : clock(to)}</dd></div></dl>` +
        more('왜 이렇게 보나요?', [`${josa(near ? dayName(st.day) : '이날', '은/는')} ${word}일이에요. ${who}(${self(c)})에게 하늘 글자 ${josa(S.STEM[S.S(d.i)], '은/는')} ${godWord(d.god)}, 땅 글자 ${josa(S.BRANCH[S.B(d.i)], '은/는')} ${godWord(d.god2)}이에요.`,
          T.DAY_BOND[d.rel || 'none'], d.gw && T.DAY_PLUS.gw, d.sr && T.DAY_PLUS[d.sr], U.score]))
    ]);
  }

  // ───────── 내 사주 ─────────
  const KEYS = ['hour', 'day', 'month', 'year'];               // 왼쪽부터 시주, 일주, 월주, 연주
  function table(c) {
    const WHEN = ['태어난 시', '태어난 날', '태어난 달', '태어난 해'];
    const row = (cls, f, blank) => `<tr>${KEYS.map(k => `<td class="${cls}">${c[k] === null ? blank || '' : f(S.S(c[k]), S.B(c[k]), k)}</td>`).join('')}</tr>`;
    const tile = (e, w, h) => `<div class="tile e${e}"><b>${w}</b><i lang="zh-Hant">${h}</i></div>`, none = '<div class="tile no">모름</div>';
    const two = g => `${S.GOD[g]}<em>${T.GOD_EASY[g]}</em>`;
    return `<div class="leaf"><div class="in"><table class="four"><thead><tr>${KEYS.map((k, i) => `<th scope="col">${T.POS[k].n}<small>${WHEN[i]}</small></th>`).join('')}</tr></thead><tbody>` +
      row('g', (s, b, k) => k === 'day' ? '<b class="x1">나</b>' : two(S.god(c.me, s))) + row('', s => tile(S.stemEl(s), S.STEM[s], S.STEM_H[s]), none) +
      row('', (s, b) => tile(S.BRANCH_EL[b], S.BRANCH[b], S.BRANCH_H[b]), none) + row('g', (s, b) => two(S.god(c.me, S.MAIN[b]))) +
      (opt.more ? row('more', (s, b) => `<em>지장간</em>${S.HIDDEN[b].map(x => `<span class="nb"><b class="x${S.stemEl(x[0])}">${S.STEM[x[0]]}</b> ${S.GOD[S.god(c.me, x[0])]}</span>`).join('<br>')}`) + row('more', (s, b) => { const w = S.stage(c.me, b); return `<em>12운성</em>${S.STAGE[w]}<em>${T.STAGE_EASY[w]}</em>`; }) : '') +
      '</tbody></table></div></div>';
  }
  function notes(p, c) {
    const out = [];
    if (c.known && c.shift) out.push(`${place(p)[1] === 127.5 ? '' : place(p)[0] + ' '}태양시로는 ${clock(c.localMin)}이에요. 시계보다 ${nb(Math.abs(c.shift) + '분')} ${c.shift < 0 ? '이르게' : '늦게'} 봤어요.`);
    if (!c.known) out.push(U.noTime);
    for (const n of c.notes) {
      if (n.k === 'near') out.push(`${n.name} 절기가 바뀌는 때와 ${nb(n.min + '분')} 차이예요. 태어난 시각이 조금만 달라도 ${n.name === '입춘' ? '연주와 월주' : '월주'}가 달라질 수 있어요.`);
      else if (n.k === 'split') { const w = (y, m) => (n.y0 === n.y1 ? '' : S.name(y) + '년 ') + S.name(m) + '월'; out.push(`이날은 ${clock(n.h * 60 + n.mi)}에 ${josa(n.name, '이/가')} 들었어요. 낮 12시로 보고 계산했지만, 태어난 시간에 따라 ${w(n.y0, n.from)}이거나 ${w(n.y1, n.to)}이에요.`); }
      else out.push(T.NOTE[n.k]);
    }
    return out.length ? ul('tip', out) : '';
  }
  const lunarText = l => nb(`음력 ${l.y}년 ${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`);
  function viewChart() {
    const p = me(), { c, a, stars, bonds } = read(p), M = T.ME[c.me], G = T.EL[a.good], mainGod = k => S.god(c.me, S.MAIN[S.B(c[k])]);
    const v = opt.deep ? a.deep : a.plain, top = Math.max(...v), rank = a.share.map((x, e) => [x, e]).sort((x, y) => x[0] - y[0]);
    const words = [...rank.slice(-1).filter(x => x[0] > .34).map(x => [x[1], '넉넉해요', 'high']), ...rank.slice(0, 2).filter(x => x[0] < .06).map(x => [x[1], '적어요', 'low'])];
    const same = [];                                           // 같은 합·충은 한 줄로 모은다
    for (const b of bonds) { const x = same.find(q => q.t === b.t); if (x) x.at.push([b.a, b.b]); else same.push({ k: b.k, t: b.t, at: [[b.a, b.b]] }); }
    return cols([
      `<div><div class="name"><p><b>${esc(p.name)}</b><span class="fine">양력 ${ymd(c.solar)}${c.known ? nb(' ') + clock(p.h * 60 + p.mi) : ''}</span> <span class="fine">${lunarText(c.lunar)}</span></p>${isSample() ? '' : btn('edit', '고치기', p.id, 'link')}</div>
        ${table(c)}${btn('more', opt.more ? '간단히 보기' : '지장간·12운성까지 보기', undefined, 'link', `aria-expanded="${opt.more}"`)}${notes(p, c)}</div>`,
      section('타고난 나', `<div class="self">${seal(self(c), S.stemEl(c.me))}<div><h3>${M.nick}</h3><p>${M.one}</p></div></div><p>${M.body}</p>${goodCare('강점', M.plus, '주의할 습관', M.minus)}` +
        say([['일', M.work], ['관계', M.love], ['사회의 나', T.SOCIAL[mainGod('month')]], ['곁의 나', T.CLOSE[mainGod('day')]]]))
    ], [
      section('다섯 기운의 균형', `<ul class="bars">${v.map((x, e) => `<li><b class="x${e}">${S.EL[e]}</b><span class="t"><i class="e${e}" style="width:${(x / top * 100).toFixed(1)}%"></i></span><span class="n">${opt.deep ? x.toFixed(1) : x + '개'} · ${Math.round(x / a.count * 100)}%</span></li>`).join('')}</ul>
        ${words.map(([e, w, k]) => `<p><b class="x${e}">${josa(S.EL[e], '이/가')} ${w}.</b> ${T.EL[e][k]}</p>`).join('') || `<p>${T.EVEN}</p>`}
        <p class="help" style="border-color:var(--e${a.good})"><b>균형을 잡아 주는 기운은 ${S.EL[a.good]}, ${G.w}이에요.</b> ${T.POWER[a.power]} 어울리는 색은 ${G.color}, 방향은 ${G.dir}, 숫자는 ${G.num}이에요.</p>`,
        segment('deep', opt.deep, [[false, '글자만'], [true, '지장간 포함']], '오행 세는 방법')),
      section('내 안의 특별한 힘', Object.keys(stars).length ? ul('list', Object.keys(stars).map(k => `<h3>${T.STAR[k][0]}<small>${k} · ${stars[k].map(x => T.POS[x].n).join(', ')}</small></h3><p>${T.STAR[k][1]}</p>`)) : `<p>${U.noStar}</p>`),
      section('글자끼리의 사이', same.length ? ul('list', same.slice(0, 5).map(b => `<h3>${T.BOND[b.k][0]}<small>${b.t} · ${b.at.map(x => T.POS[x[0]].n + '와 ' + T.POS[x[1]].n).join(', ')}</small></h3><p>${T.BOND[b.k][1].replace('{a}', T.POS[b.at[0][0]].w).replace('{b}', T.POS[b.at[0][1]].w)}</p>`)) + (same.length > 5 ? fine(`이 밖에 ${same.slice(5).map(b => b.t).join(', ')}도 있어요.`) : '') : `<p>${T.NO_BOND}</p>`),
      section('한 장으로 간직하기', fine('원국과 오행, 핵심 낱말을 그림 한 장에 담아요.', 'gap') + `<div class="row">${btn('card', '공유 카드 만들기', undefined, 'btn solid')}${btn('copy-chart', '글자로 복사')}</div>`),
      isSample() ? '' : section('메모', `<label class="fine gap" for="memo">떠오른 생각을 적어 두세요. 연락처나 번호는 저장하지 않아요.</label><textarea id="memo" rows="4" maxlength="1000">${esc(store.raw(MEMO + p.id) || '')}</textarea><p class="msg" id="memoMsg" role="status"></p>`)
    ]);
  }

  // ───────── 운 흐름 ─────────
  function viewFlow() {
    const { c, a } = read(me()), D = S.daeun(c, st.base), Y = C.civil(st.base).y, cur = st.luck === null ? Math.max(D.now, 0) : st.luck;
    const L = D.list[cur], f = S.pull(c, a, L.i), years = k => Y + k <= 2100;
    const yearCard = k => {
      const y = Y + k, w = S.yearFlow(c, a, y), t = T.YEAR[w.god];
      return `<article class="leaf yr"><div class="in"><p class="cap"><span>${y}년 ${S.name(w.i)}년</span>${now(k ? '미리 보기' : '올해')}${dots(S.level(w.v), 1)}</p><h3>${t[0]}</h3><p>${t[1]}</p>${say([['일', t[2]], ['돈', t[3]], ['관계', t[4]]])}
        ${fine((w.rel ? T.YEAR_BOND[w.rel] + ' ' : '') + `${ymd(dayOf(w.from))} 입춘부터 ${S.name(w.i)}년의 기운이 들어요.`)}</div></article>`;
    };
    const noon = st.base * 1440 + 720, months = years(st.moon) ? S.monthFlow(c, a, Y + st.moon) : [];
    const ends = '013678'.includes(String(D.start).slice(-1)) ? '이' : '가';
    return `<div class="cols one"><div>${section('10년마다 바뀌는 큰 흐름', fine(`첫 대운은 만 ${D.start}세에 ${D.age < D.start ? '시작해요' : '시작했어요'}. ${c.known ? '' : '태어난 시간을 몰라 낮 12시로 계산했어요. '}칸을 누르면 풀이가 바뀌어요.`) +
      `<div class="road" id="road">${D.list.map((x, k) => btn('luck', `<span class="a">${x.from}~${x.to}세</span><b>${S.name(x.i)}</b><i lang="zh-Hant">${S.hanja(x.i)}</i><span>${T.GOD_EASY[S.god(c.me, S.S(x.i))]}</span>${k === D.now ? now('지금') : ''}`, k, '', `aria-pressed="${k === cur}"`)).join('')}</div>
      <div aria-live="polite"><h3>${T.DECADE[f.god][0]}</h3>${fine(`${L.year}~${L.year + 9}년 · ${S.name(L.i)} 대운 · ${T.TONE[S.level(f.v)]}`)}<p>${T.DECADE[f.god][1]}</p>
      <p>${f.god === f.god2 ? `10년 내내 ${godWord(f.god)}의 기운이 이어져요.` : `앞 5년은 ${godWord(f.god)}, 뒤 5년은 ${godWord(f.god2)}의 기운이 앞에 나와요.`} ${T.DECADE_BOND[f.rel] || ''}</p></div>` +
      more('대운은 어떻게 정하나요?', [`${c.sex === 'm' ? '남성' : '여성'}이고 태어난 해의 글자 ${josa(S.STEM[S.S(c.year)], '이/가')} ${S.S(c.year) % 2 ? '음' : '양'}이라 월주에서 ${D.forward ? '다음 글자로 나아가요(순행)' : '앞 글자로 거슬러 가요(역행)'}.`,
        `태어난 때와 ${D.term} 사이가 ${D.gap.toFixed(1)}일이에요. 3일을 1년으로 보고 반올림해 대운수 ${D.start}${ends} 돼요. 나이는 모두 만 나이예요.`]))}
      ${section('올해와 내년', `<div class="years">${[0, 1].filter(years).map(yearCard).join('')}</div><h3>그다음 해들</h3>` + ul('next', [2, 3, 4, 5].filter(years).map(k => { const w = S.yearFlow(c, a, Y + k); return `<span>${Y + k}년</span><b>${S.name(w.i)}</b><span>${T.YEAR[w.god][0]}</span>${dots(S.level(w.v), 1)}`; })))}
      ${section('다달이 흐름', fine('사주의 한 달은 절기에 바뀌어요. 날짜는 절기가 드는 날이에요.', 'gap') + `<ol class="moons">${months.map(w => { const s = dayOf(w.from), e = dayOf(w.to), on = noon >= w.from && noon < w.to; return `<li${on ? ' class="on"' : ''}><div class="h"><b>${s.m}월</b>${on ? now('지금') : dots(S.level(w.v), 1)}</div><span class="fine">${s.m}.${s.d}~${e.m}.${e.d} · ${S.name(w.i)}월</span><p>${T.MONTH[w.god][0]}</p><p>${T.MONTH[w.god][1]}</p></li>`; }).join('')}</ol>`,
        segment('moon', st.moon, [0, 1].filter(years).map(k => [k, Y + k + '년']), '볼 해'))}</div></div>`;
  }

  // ───────── 궁합 ─────────
  const MODES = [['love', '연애'], ['friend', '친구'], ['work', '일']];
  function viewMatch() {
    const list = folk(), A = list.find(p => p.id === st.a) || me(), rest = list.filter(p => p.id !== A.id);
    const B = (st.b === 'quick' && st.quick) || rest.find(p => p.id === st.b) || rest[0] || null;
    const options = (sel, off) => list.map(p => `<option value="${p.id}"${p === sel ? ' selected' : ''}${p === off ? ' disabled' : ''}>${esc(p.name)} · ${REL[p.rel]}</option>`).join('');
    const head = `<div class="pair"><label>한 사람<select data-pick="a">${options(A, B)}</select></label><label>다른 한 사람<select data-pick="b">${B ? '' : '<option value="">골라 주세요</option>'}${options(B, A)}${st.quick ? `<option value="quick"${B === st.quick ? ' selected' : ''}>방금 넣은 생일</option>` : ''}</select></label></div>
      <div class="how">${segment('mode', st.mode, MODES, '어떤 사이로 볼까요')}${btn('quick', '생일만 넣고 바로 보기', undefined, 'link')}</div>`;
    if (!B) return head + `<div class="leaf"><div class="in none"><p class="lead">상대를 넣으면 궁합이 보여요</p>${fine('태어난 시간은 몰라도 괜찮아요. 연·월·일만 있으면 돼요.', 'gap')}${btn('add', '상대 넣기', undefined, 'btn solid')}</div></div>`;
    const x = read(A), y = read(B), r = S.match(x.c, y.c, x.a, y.a, st.mode), N = esc(A.name), Q = esc(B.name), M = T.MATCH, bz = c => S.BRANCH[S.B(c)];
    const parts = [
      [M.stem[r.stem][0], `${josa(self(x.c), '과/와')} ${self(y.c)}`, M.stem[r.stem][1].replace('{a}', N).replace('{b}', Q)],
      ['생활', `일지 ${bz(x.c.day)}·${bz(y.c.day)}, 띠 ${bz(x.c.year)}·${bz(y.c.year)}`, M.home[r.home || 'none'] + (r.root && r.root !== r.home ? ' ' + M.root[r.root] : '')],
      ['채움', '오행 보완', `${M.fill[r.fill > .035 ? 2 : r.fill > -.03 ? 1 : 0]} ${N}에게는 ${Q}의 ${S.EL[r.giftA]} 기운이, ${Q}에게는 ${N}의 ${S.EL[r.giftB]} 기운이 반가워요.`],
      ['역할', `${S.GOD[r.ga]}·${S.GOD[r.gb]}`, `${N}에게 ${josa(Q, '은/는')} ${M.role[r.ga]}, ${Q}에게 ${josa(N, '은/는')} ${M.role[r.gb]}이에요.`]
    ];
    const tips = new Set([M.tip[st.mode][r.ga >> 1], M.tip[st.mode][r.gb >> 1], ...turn(M.base[st.mode], x.c.day + y.c.day, 2)]);
    if (!isSample()) store.set('sj:match', { at: iso(C.civil(st.base)), mode: MODES.find(m => m[0] === st.mode)[1], score: r.score, parts: Object.fromEntries(parts.map((q, i) => [q[0], r.parts[i]])), a: brief(A, x), b: brief(B, y) });
    return head + cols([
      `<div><article class="leaf duo"><div class="in"><div class="who2">${mySeal(x.c)}<span class="fine">${N}<br>${Q}</span>${mySeal(y.c)}</div><p class="big">${r.score}<small>점</small></p><p class="lead">${M.tier[st.mode][r.tier - 1]}</p></div></article>${x.c.known && y.c.known ? '' : fine(U.pairTime)}</div>`,
      section('이렇게 지내 보세요', ul('marks', [...tips].slice(0, 3)))
    ], [
      section('네 가지로 본 두 사람', ul('parts', parts.map(([n, s, t], i) => `<div class="h"><b>${n}</b><span class="fine">${s}</span><span class="meter" role="img" aria-label="${r.parts[i]}점"><i style="width:${Math.round((r.parts[i] - 40) / .6)}%"></i></span></div><p>${t}</p>`)) + fine(U.pairScore))
    ]);
  }
  const personRow = p => {
    const { c } = read(p), on = p === me();
    return `${mySeal(c)}${btn('use', `<b>${esc(p.name)}</b>${on ? now('보는 중') : ''}<span class="fine">${REL[p.rel]} · ${S.name(c.day)}일주, ${T.ME[c.me].nick}</span>`, p.id, 'pick', on ? 'aria-current="true"' : '')}${isSample() ? '' : btn('edit', '고치기', p.id, 'link', `aria-label="${esc(p.name)} 고치기"`)}`;
  };
  const viewPeople = () => section(isSample() ? '예시 사람들' : '저장한 사람들', ul('folk', folk().map(personRow)) + fine(U.local, 'gap') + btn('add', '사람 더하기'));

  // ───────── 피클이 읽는 요약(생년월일 없음) ─────────
  const brief = (p, { c, a }) => ({
    who: p.name, relation: REL[p.rel], pillars: Object.fromEntries(S.POS.map(k => [k, c[k] === null ? null : S.name(c[k])])),
    me: `${self(c)}(${T.ME[c.me].nick})`, elements: Object.fromEntries(S.EL.map((e, i) => [e, a.plain[i]])), balance: S.EL[a.good], power: T.POWER[a.power]
  });
  function saveSummary() {
    if (isSample()) { store.del('sj:summary'); store.del('sj:match'); return; }
    const p = me(), r = read(p), c = r.c, D = S.daeun(c, st.base), Y = C.civil(st.base).y, w = D.list[Math.max(D.now, 0)], g2 = i => S.GOD[S.god(c.me, S.S(i))] + '·' + S.GOD[S.god(c.me, S.MAIN[S.B(i)])];
    store.set('sj:summary', Object.assign({ at: iso(C.civil(st.base)) }, brief(p, r), {
      gods: Object.fromEntries(S.pillars(c).filter(x => x.at !== 'day').map(x => [T.POS[x.at].n, g2(x.i)])), stars: Object.keys(r.stars), bonds: r.bonds.map(b => b.t),
      luck10: { pillar: S.name(w.i), age: `${w.from}~${w.to}`, god: g2(w.i) }, years: [Y, Y + 1].filter(y => y <= 2100).map(y => { const f = S.yearFlow(c, r.a, y); return { y, pillar: S.name(f.i), god: g2(f.i), step: S.level(f.v) }; })
    }));
  }

