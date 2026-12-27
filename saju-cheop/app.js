/* 사주첩: 시트·입력·설정·백업·공유 카드·누름 처리·시작. app-core.js 다음에 읽는다 */
  'use strict';
  // ───────── 그리기 ─────────
  const VIEW = { today: viewToday, chart: viewChart, flow: viewFlow, match: viewMatch };
  function render() {
    document.documentElement.dataset.theme = opt.theme;
    const name = isSample() ? '예시' : me().name, bad = store.keys(BROKEN).length;
    $('#who').innerHTML = `<span>${esc(name)}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>`;
    $('#who').setAttribute('aria-label', `지금 보는 사주: ${name}. 사람 바꾸기`);
    for (const t of $$('[data-tab]')) { const on = t.dataset.tab === st.tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#p-' + t.dataset.tab).hidden = !on; }
    $('#v-' + st.tab).innerHTML = VIEW[st.tab]();
    if (st.tab === 'match') $('#v-people').innerHTML = viewPeople();
    $('#sample').hidden = !isSample();
    $('#alarm').hidden = !blocked && !bad; $('#alarm').textContent = blocked ? U.blocked : U.broken;
    for (const x of $$('[data-ask]')) x.hidden = isSample() || (x.dataset.ask === 'match' && !store.raw('sj:match'));
    const r = $('#road'), b = st.tab === 'flow' && $('[aria-pressed="true"]', r);
    if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2;
  }
  // 누른 단추가 다시 그려져도 초점을 잃지 않게 한다
  function redraw(el) {
    const d = el.dataset, q = d.act ? `[data-act="${d.act}"]${d.v === undefined ? '' : `[data-v="${d.v}"]`}` : `[data-pick="${d.pick}"]`, left = $('#road') && $('#road').scrollLeft;
    render();
    if (left && $('#road')) $('#road').scrollLeft = left;
    const n = $(`#v-${st.tab} ${q}`); if (n) n.focus({ preventScroll: true });
  }
  function go(tab) { st.tab = tab; render(); window.scrollTo(0, 0); }
  let toastTimer;
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2400); }

  // ───────── 시트: 바깥 누르기, Escape, 닫기, 뒤로 가기로 하나씩 닫힌다 ─────────
  const stack = [];
  let depth = 0, moving = false, canBack = true;
  function sync() {                                            // 브라우저 기록의 깊이를 열린 시트 수에 맞춘다
    if (moving || !canBack) return;
    if (stack.length > depth) {
      try { history.pushState({ sj: depth + 1 }, ''); canBack = !!history.state && history.state.sj === depth + 1; } catch (e) { canBack = false; }
      if (canBack) { depth++; sync(); }
    } else if (stack.length < depth) {
      const n = depth - stack.length; depth = stack.length; moving = true; history.go(-n);
      setTimeout(() => { if (moving) { moving = false; sync(); } }, 400);
    }
  }
  window.addEventListener('popstate', () => {
    if (moving) { moving = false; sync(); return; }
    if (depth) { depth--; shut(); }
  });
  const topSheet = () => stack.length ? stack[stack.length - 1].v : null;
  function open(id) {
    const v = $('#s-' + id);
    if (stack.some(s => s.v === v)) return;
    stack.push({ v, from: document.activeElement });
    v.style.zIndex = 20 + stack.length; v.hidden = false;
    guard(); $('h2', v).focus({ preventScroll: true }); $('.sb', v).scrollTop = 0; sync();
  }
  function shut() {
    const s = stack.pop(); if (!s) return;
    s.v.hidden = true; guard();
    if (s.from && s.from.isConnected) s.from.focus({ preventScroll: true });
  }
  const close = () => { shut(); sync(); };
  const closeAll = () => { while (stack.length) shut(); sync(); };
  function guard() {                                           // 맨 위 시트만 만질 수 있게 한다
    for (const x of [$('#top'), $('#main'), ...$$('.veil')]) x.inert = !!topSheet() && x !== topSheet();
    document.body.style.overflow = topSheet() ? 'hidden' : '';
  }
  let yes = null;
  function ask(title, body, label, fn) { $('#h-ask').textContent = title; $('#b-ask').textContent = body; $('#askYes').textContent = label; yes = fn; open('ask'); }

  // ───────── 입력 시트 ─────────
  let form = { id: '', quick: false };
  const option = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`;
  const radio = (title, name, cur, items) => `<fieldset class="fld"><legend>${title}</legend><div class="seg">${items.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === cur ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  function openForm(p, quick) {
    const q = p || { rel: people.some(x => x.rel === 'me') ? 'friend' : 'me', sex: 'f', cal: 'solar', h: 12, mi: 0, unknown: !!quick };
    form = { id: p ? p.id : '', quick: !!quick };
    $('#h-form').textContent = quick ? '생일만 넣고 바로 보기' : p ? '고치기' : q.rel === 'me' ? '내 사주 넣기' : '사람 더하기';
    const hour = h => h % 12 ? `${h < 12 ? '오전' : '오후'} ${h % 12}시` : h ? '낮 12시' : '밤 12시 (0시)', h0 = q.h === null ? 12 : q.h;
    $('#b-form').innerHTML = (quick ? fine('저장하지 않고 이번에만 써요.', 'gap') : `<div class="fld"><label for="f-name">별명</label><input type="text" id="f-name" maxlength="10" value="${esc(q.name)}" placeholder="실명 대신 별명을 적어 주세요"></div>` + radio('나와의 사이', 'rel', q.rel, Object.entries(REL)) + radio('성별', 'sex', q.sex, [['f', '여성'], ['m', '남성']])) +
      radio('달력', 'cal', q.leap ? 'leap' : q.cal, [['solar', '양력'], ['lunar', '음력'], ['leap', '음력 윤달']]) +
      `<label class="lab" for="f-date">태어난 날 (숫자 8자리)</label><input type="text" id="f-date" inputmode="numeric" maxlength="10" value="${q.y ? `${q.y}.${pad(q.m)}.${pad(q.d)}` : ''}" placeholder="예: 1998.05.21" aria-describedby="f-msg"><p class="msg" id="f-msg" role="status"></p>
      <label class="lab" for="f-h">태어난 시간</label><div class="time" id="f-time"><select id="f-h">${Array.from({ length: 24 }, (_, h) => option(h, hour(h), h === h0)).join('')}</select><select id="f-mi" aria-label="태어난 분">${Array.from({ length: 60 }, (_, m) => option(m, m + '분', m === q.mi)).join('')}</select></div>
      <label class="check"><input type="checkbox" id="f-un"${q.unknown ? ' checked' : ''}>시간을 몰라요</label>
      ${quick ? '' : `<div class="fld"><label for="f-place">태어난 곳 (태양시 보정)</label><select id="f-place">${T.PLACES.map(x => option(x[0], x[0], x[0] === q.place)).join('')}</select></div>`}
      <div class="row"><button type="submit" class="btn solid wide">${quick ? '궁합 보기' : '저장'}</button>${p ? btn('remove', '지우기', p.id) : ''}</div>`;
    open('form'); check(false);
  }
  const chosen = n => ($(`#b-form [name="${n}"]:checked`) || {}).value;
  function draft() {                                           // 입력값을 사람 기록으로 바꾸고, 문제가 있으면 이유를 돌려준다
    const t = $('#f-date').value.replace(/\D/g, ''), cal = chosen('cal'), un = $('#f-un').checked, y = +t.slice(0, 4), m = +t.slice(4, 6), d = +t.slice(6, 8);
    if (t.length < 8) return { why: t ? `${8 - t.length}자리 더 넣어 주세요` : '태어난 날을 넣어 주세요', soft: true };
    const p = { id: form.id || newId(), name: form.quick ? '상대' : $('#f-name').value.trim(), rel: form.quick ? 'etc' : chosen('rel'), sex: chosen('sex') || 'f', cal: cal === 'solar' ? cal : 'lunar', y, m, d, leap: cal === 'leap', h: un ? null : +$('#f-h').value, mi: un ? 0 : +$('#f-mi').value, unknown: un, place: ($('#f-place') || {}).value };
    const c = S.chart(p, opt), ly = C.lunarYear(y);
    if (!c.error) return { p, c };
    if (c.error === 'range' || y < 1900 || y > 2100) return { why: '양력 1900년부터 2100년까지 볼 수 있어요' };
    if (c.error === 'lunar' && p.leap && ly.leap !== m) return { why: ly.leap ? `음력 ${y}년의 윤달은 ${ly.leap}월이에요` : `음력 ${y}년에는 윤달이 없어요` };
    if (c.error === 'lunar' && d === 30 && m > 0 && m < 13) return { why: `음력 ${y}년 ${p.leap ? '윤' : ''}${m}월은 29일까지예요` };
    return { why: '없는 날짜예요. 숫자를 다시 봐 주세요' };
  }
  function check(loud) {
    const r = draft(), e = $('#f-msg'), un = $('#f-un').checked;
    $('#f-h').disabled = $('#f-mi').disabled = un;
    e.className = 'msg' + (r.why && (loud || !r.soft) ? ' bad' : '');
    e.textContent = r.why || (r.p.cal === 'solar' ? `${week(r.c.dn)}, ${lunarText(r.c.lunar)}` : `양력 ${ymd(r.c.solar)} ${week(r.c.dn)}`);
    return r;
  }
  function submit() {
    const { why, p } = check(true);
    if (why) { $('#f-date').focus(); return; }
    if (form.quick) { st.quick = p; st.b = 'quick'; st.tab = 'match'; close(); render(); return; }
    if (PRIVATE.test(p.name)) { toast('별명 칸에는 번호나 메일 주소를 적지 말아 주세요'); $('#f-name').focus(); return; }
    p.name = p.name || REL[p.rel];
    const k = people.findIndex(x => x.id === p.id), first = isSample();
    if (k < 0) people.push(p); else people[k] = p;
    if (first || (p.rel === 'me' && k < 0)) { active = p.id; st.a = ''; st.luck = null; } else if (k < 0) st.b = p.id;
    const ok = savePeople(); saveSummary(); closeAll(); render();
    toast(ok ? '저장했어요' : '이 창에서만 기억해요');
  }

  // ───────── 설정 ─────────
  function drawSettings() {
    const sw = k => `<div class="opt"><b id="o-${k}">${U[k][0]}</b><button type="button" class="sw" role="switch" aria-checked="${k === 'zasi' ? opt.zasi === 'split' : opt[k]}" aria-labelledby="o-${k}" data-act="toggle" data-v="${k}"></button><p>${U[k][1]}</p></div>`;
    const bad = store.keys(BROKEN).length;
    $('#b-settings').innerHTML = `<h3>계산 방법</h3>${sw('solar')}${sw('zasi')}${sw('hist')}<h3>화면</h3>${segment('theme', opt.theme, [['auto', '기기 설정'], ['light', '밝게'], ['dark', '어둡게']], '화면 밝기')}
      <h3>기록</h3>${fine(U.local, 'gap')}<div class="row">${btn('backup', '백업과 복원')}${btn('wipe', '모두 지우기')}</div>
      ${bad ? fine(`읽지 못한 기록 ${bad}건을 따로 보관하고 있어요.`) + `<div class="row">${btn('broken-copy', '내용 복사', undefined, 'link')}${btn('broken-del', '보관본 지우기', undefined, 'link')}</div>` : ''}<h3>계산 기준</h3>${ul('tip', U.basis)}${fine(T.DISCLAIMER)}`;
  }

  // ───────── 백업과 복사 ─────────
  function backupText() {
    const memo = {};
    for (const p of people) { const t = store.raw(MEMO + p.id); if (t) memo[p.id] = t; }
    return JSON.stringify({ app: 'saju-hanjang', v: 1, at: iso(C.civil(todayNo())), active, opt, profiles: people, memo }, null, 1);
  }
  function restore(text) {                                     // 지금 있는 사람은 두고 새 사람만 더한다
    let v; try { v = JSON.parse(text); } catch (e) { return '읽을 수 없는 글이에요. 백업 파일이 맞는지 봐 주세요.'; }
    if (!v || !Array.isArray(v.profiles)) return `${APP}의 백업이 아니에요.`;
    let add = 0, skip = 0, bad = 0;
    for (const raw of v.profiles) {
      const p = cleanPerson(raw), memo = p && v.memo && v.memo[p.id];
      if (!p) { bad++; continue; }
      if (people.some(q => ['name', 'cal', 'y', 'm', 'd'].every(k => q[k] === p[k]))) { skip++; continue; }
      if (people.some(q => q.id === p.id)) p.id = newId();
      people.push(p); add++;
      if (typeof memo === 'string' && !PRIVATE.test(memo)) store.put(MEMO + p.id, memo.slice(0, 1000));
    }
    if (add) { settle(v.active); savePeople(); saveSummary(); render(); }
    return `${add}명을 불러왔어요.${skip ? ` 이미 있는 ${skip}명은 건너뛰었어요.` : ''}${bad ? ` 읽지 못한 기록이 ${bad}건 있어요.` : ''}`;
  }
  const urls = {};
  function offer(id, blob) { if (urls[id]) URL.revokeObjectURL(urls[id]); $(id).href = urls[id] = URL.createObjectURL(blob); }   // 고정된 저장 링크에 파일을 달아 준다
  function copy(text, done) {
    const box = document.createElement('textarea');
    box.value = text; box.readOnly = true; box.className = 'ghost';
    (topSheet() || document.body).append(box); box.select(); box.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    box.remove();
    if (ok) toast(done); else { $('#copyBox').value = text; open('copy'); }
  }
  function chartText() {
    const p = me(), { c, a, stars } = read(p), D = S.daeun(c, st.base), w = D.list[Math.max(D.now, 0)], k = Object.keys(stars);
    return [`${p.name}의 사주`, `${S.name(c.year)}년 ${S.name(c.month)}월 ${S.name(c.day)}일 ${c.known ? S.name(c.hour) + '시' : '(시간 모름)'}`, `나: ${self(c)}, ${T.ME[c.me].nick}`, `오행: ${S.EL.map((e, i) => e + ' ' + a.plain[i]).join(', ')}`,
      `균형을 잡아 주는 기운: ${S.EL[a.good]}`, k.length ? `신살: ${k.join(', ')}` : '', `대운: ${S.name(w.i)} (만 ${w.from}~${w.to}세)`, `${APP}에서 봤어요`].filter(Boolean).join('\n');
  }

  // ───────── 공유 카드 1080×1350 ─────────
  const INK = '#1F1E1B', INK2 = '#4F4B44', INK3 = '#696459', RED = '#B3392B', CE = ['#3E6B5A', '#B4482F', '#BC8E42', '#DAD5C8', '#2C4258'], CO = ['#F7F3EA', '#FBF3E8', INK, INK, '#F7F3EA'];
  const SERIF = 'px Hahmlet, "Noto Serif KR", "Noto Serif CJK KR", AppleMyungjo, "Hiragino Mincho ProN", serif', SANS = 'px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  async function drawCard() {
    try { await Promise.race([Promise.all(['600', '700', '800'].map(w => document.fonts.load(w + ' 60px Hahmlet', '사주')).concat(document.fonts.load('400 30px Pretendard', '사주'))), new Promise(r => setTimeout(r, 1200))]); } catch (e) { /* 기본 글꼴로 그린다 */ }
    const p = me(), { c, a } = read(p), M = T.ME[c.me], cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, g = cv.getContext('2d');
    const text = (s, x, y, font, color, align, max) => { g.font = font; g.fillStyle = color || INK; g.textAlign = align || 'left'; g.fillText(s, x, y, max || W); };
    const box = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const frame = (x, y, w, h, t, color) => { g.strokeStyle = color || INK; g.lineWidth = t; g.strokeRect(x, y, w, h); };
    box(0, 0, W, H, '#F7F3EA');
    let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647 - .5;      // 한지 결: 늘 같은 모양이 나온다
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(138,122,92,.16)';
    for (let i = 0; i < 80; i++) { const x = (rnd() + .5) * W, y = (rnd() + .5) * H, dx = rnd() * 190, dy = rnd() * 150, b = rnd() * .34; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx / 2 - dy * b, y + dy / 2 + dx * b, x + dx, y + dy); g.stroke(); }
    frame(43, 43, W - 86, H - 86, 7); frame(58, 58, W - 116, H - 116, 2);

    text(APP, 100, 134, '700 34' + SERIF, INK2); text(isSample() ? '예시 사주' : '여덟 글자로 본 나', 980, 134, '400 28' + SANS, INK3, 'right');
    text(p.name, 100, 236, '700 72' + SERIF, INK, 'left', 620); text(M.one, 100, 294, '400 33' + SANS, INK2, 'left', 700);
    // 도장
    const u = 146 / 64, sx = 834, sy = 170;
    g.beginPath(); EDGE.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](sx + x * u, sy + y * u)); g.closePath(); g.fillStyle = RED; g.fill();
    frame(sx + 8.6 * u, sy + 8.8 * u, 46.6 * u, 46.6 * u, 3, '#FBF3E8'); [...self(c)].forEach((w, i) => text(w, sx + 32 * u, sy + (29 + i * 20.5) * u, `800 ${21 * u}` + SERIF, '#FBF3E8', 'center'));

    // 원국
    const Y = 344, w4 = 220;
    box(100, Y, 880, 452, '#FCFAF4'); frame(100, Y, 880, 452, 5); frame(110, Y + 10, 860, 432, 1.5);
    KEYS.forEach((q, i) => {
      const x = 100 + w4 * i + w4 / 2, i60 = c[q];
      if (i) box(100 + w4 * i, Y + 11, 1.5, 430, '#D9D0BE');
      text(T.POS[q].n, x, Y + 58, '600 30' + SERIF, q === 'day' ? RED : INK2, 'center');
      const cell = (y, e, w, h) => { box(x - 78, y, 156, 156, CE[e]); text(w, x, y + 90, '700 76' + SERIF, CO[e], 'center'); text(h, x, y + 136, '500 29' + SERIF, CO[e], 'center'); };
      if (i60 === null) for (const y of [Y + 84, Y + 254]) { g.setLineDash([9, 8]); frame(x - 77, y + 1, 154, 154, 2, INK3); g.setLineDash([]); text('모름', x, y + 90, '400 30' + SANS, INK3, 'center'); }
      else { const s = S.S(i60), b = S.B(i60); cell(Y + 84, S.stemEl(s), S.STEM[s], S.STEM_H[s]); cell(Y + 254, S.BRANCH_EL[b], S.BRANCH[b], S.BRANCH_H[b]); }
    });
    // 오행 막대와 핵심 낱말
    const B = 866, most = Math.max(...a.plain);
    text('다섯 기운', 100, B, '700 34' + SERIF); text('나를 보여 주는 말', 600, B, '700 34' + SERIF);
    a.plain.forEach((v, e) => {
      const y = B + 36 + e * 48, w = Math.max(300 * v / most, 3);
      text(S.EL[e], 100, y + 27, '700 32' + SERIF); box(152, y, 300, 32, '#EEE7D9'); box(152, y, w, 32, CE[e]);
      if (e === 3 && v) frame(152.75, y + .75, w - 1.5, 30.5, 1.5, INK3);
      text(v + '개', 470, y + 27, '400 27' + SANS, INK2);
    });
    M.key.forEach((w, i) => { box(600, B + 48 + i * 62, 5, 32, RED); text(w, 622, B + 77 + i * 62, '600 40' + SERIF); });
    text(`반가운 기운은 ${S.EL[a.good]}, ${T.EL[a.good].w}`, 600, B + 255, '400 28' + SANS, INK2, 'left', 380);
    box(100, 1158, 880, 1.5, INK); text(M.nick + ' 같은 사람', 100, 1216, '700 40' + SERIF); text(T.DISCLAIMER, 540, 1264, '400 22' + SANS, INK3, 'center');
    return cv;
  }

  // ───────── 누르기 ─────────
  const act = {
    close, 'ask-yes'() { const f = yes; yes = null; close(); if (f) f(); },
    settings() { drawSettings(); open('settings'); },
    people() { $('#b-people').innerHTML = ul('folk', folk().map(personRow)) + `<div class="row gap">${btn('add', isSample() ? '내 사주 넣기' : '사람 더하기', undefined, 'btn solid')}</div>`; open('people'); },
    add() { openForm(null); }, quick() { openForm(null, true); }, edit(e) { openForm(people.find(x => x.id === e.dataset.v)); },
    use(e) { if (!isSample()) { active = e.dataset.v; st.luck = null; st.a = ''; store.put('sj:active', active); saveSummary(); toast(`${me().name}의 사주를 봐요`); } closeAll(); render(); },
    remove(e) {
      const p = people.find(x => x.id === e.dataset.v);
      ask('이 사람을 지울까요?', `${p.name}의 사주와 메모가 지워져요. 되돌릴 수 없어요.`, '지우기', () => {
        people = people.filter(x => x !== p); store.del(MEMO + p.id); store.del('sj:match'); settle(); st.luck = null;
        if (isSample()) { store.del('sj:profiles'); store.del('sj:active'); } else savePeople();
        saveSummary(); closeAll(); render(); toast('지웠어요');
      });
    },
    day(e) { const v = +e.dataset.v; st.day = v ? Math.max(-365, Math.min(365, st.day + v)) : 0; redraw(e); },
    more(e) { opt.more = !opt.more; saveOpt(); redraw(e); }, deep(e) { opt.deep = e.dataset.v === 'true'; saveOpt(); redraw(e); },
    luck(e) { st.luck = +e.dataset.v; redraw(e); }, moon(e) { st.moon = +e.dataset.v; redraw(e); }, mode(e) { st.mode = e.dataset.v; redraw(e); },
    theme(e) { opt.theme = e.dataset.v; saveOpt(); render(); drawSettings(); $(`#b-settings [data-v="${opt.theme}"]`).focus(); },
    toggle(e) { const k = e.dataset.v; opt[k] = k === 'zasi' ? (opt.zasi === 'split' ? 'whole' : 'split') : !opt[k]; e.setAttribute('aria-checked', opt[k] === true || opt[k] === 'split'); saveOpt(); saveSummary(); render(); },
    async card() {
      const cv = await drawCard(), img = $('#cardImg');
      img.src = cv.toDataURL('image/png'); img.alt = `${me().name}의 사주 카드: ${S.pillars(read(me()).c).map(x => S.name(x.i)).join(' ')}`;
      cv.toBlob(b => b && offer('#cardSave', b), 'image/png'); open('card');
    },
    'copy-chart'() { copy(chartText(), '사주를 복사했어요'); },
    backup() { offer('#backupSave', new Blob([backupText()], { type: 'application/json' })); $('#backupMsg').textContent = ''; $('#backupText').value = ''; open('backup'); },
    'backup-copy'() { copy(backupText(), '백업을 복사했어요'); },
    'backup-read'() { const t = $('#backupText').value.trim(); $('#backupMsg').textContent = t ? restore(t) : '붙여 넣은 글이 없어요.'; },
    'broken-copy'() { copy(store.keys(BROKEN).map(k => k + '\n' + store.raw(k)).join('\n\n'), '복사했어요'); },
    'broken-del'() { store.keys(BROKEN).forEach(store.del); drawSettings(); render(); toast('지웠어요'); },
    wipe() { ask('모두 지울까요?', U.wipe, '모두 지우기', () => { store.keys('sj:').forEach(store.del); people = []; active = ''; opt = Object.assign({}, OPT); Object.assign(st, { a: '', b: '', quick: null, luck: null, day: 0 }); closeAll(); render(); toast('모두 지웠어요'); }); }
  };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'), b = e.target.closest('[data-act]');
    if (t) go(t.dataset.tab); else if (b) act[b.dataset.act](b); else if (e.target.classList.contains('veil')) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && stack.length) { e.preventDefault(); close(); return; }
    if (e.target.dataset.tab && /^Arrow(Left|Right)$/.test(e.key)) { const all = $$('[data-tab]'), n = all[(all.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : 3)) % 4]; go(n.dataset.tab); n.focus(); }
  });
  document.addEventListener('change', e => {
    const x = e.target;
    if (x.dataset.pick) { st[x.dataset.pick] = x.value; redraw(x); }
    else if (x.id === 'backupFile' && x.files[0]) { const r = new FileReader(); r.onloadend = () => { $('#backupMsg').textContent = r.error ? '파일을 읽지 못했어요.' : restore(String(r.result)); }; r.readAsText(x.files[0]); x.value = ''; }
    else if (x.closest('#b-form')) check(false);
  });
  let memoTimer;
  document.addEventListener('input', e => {
    const x = e.target;
    if (x.id === 'f-date') {                                   // 숫자만 받아 1998.05.21 모양으로 맞춘다
      const t = x.value.replace(/\D/g, '').slice(0, 8);
      if (x.selectionStart === x.value.length) x.value = [t.slice(0, 4), t.slice(4, 6), t.slice(6)].filter(Boolean).join('.');
      check(false);
    } else if (x.id === 'memo') {
      const key = MEMO + me().id, text = x.value; clearTimeout(memoTimer);
      memoTimer = setTimeout(() => {
        const m = $('#memoMsg'), bad = PRIVATE.test(text);
        if (!bad) { if (text.trim()) store.put(key, text); else store.del(key); }
        if (m) { m.className = 'msg' + (bad ? ' bad' : ''); m.textContent = bad ? '번호나 메일 주소가 있어 저장하지 않았어요.' : '저장했어요'; }
      }, 500);
    }
  });
  $('#b-form').addEventListener('submit', e => { e.preventDefault(); submit(); });
  // 다른 창이나 피클이 기록을 바꾸었을 때, 날짜가 넘어갔을 때 다시 그린다
  const stamp = () => todayNo() + store.raw('sj:profiles') + store.raw('sj:active');
  let seen = '';
  function refresh() {
    if (stack.length || document.activeElement === $('#memo') || stamp() === seen) return;
    seen = stamp(); st.base = todayNo(); st.day = 0; load(); saveSummary(); render();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('storage', refresh);

  // ───────── 시작 ─────────
  load();
  $('#mark').innerHTML = seal('사주');
  $('#foot').textContent = T.DISCLAIMER;
  if (!isSample()) saveSummary();
  render(); seen = stamp();
