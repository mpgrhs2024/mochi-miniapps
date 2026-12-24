'use strict';

/* ============================================================
   렌더 — 공통
   ============================================================ */
/* ---------- 피클에게 부탁하기: 보내는 링크는 index.html의 #asks에 그대로 적힌 고정 링크다 ---------- */
const ASK = {
  find: ['오늘 응모할 이벤트 찾기', '무료로 응모할 수 있는 퀴즈, 설문, 추첨, 체험단을 공식 페이지에서 10건까지 찾아 응모 전 후보로 적어요. 응모는 하지 않아요.'],
  result: ['지난 발표 확인하기', '발표일이 지난 응모를 골라 공식 발표 페이지에서 결과를 확인해 적어요. 확실하지 않으면 알려 줘요.'],
  daily1530: ['매일 15시 30분 발표 확인', '매일 오후 3시 30분에 발표일이 지난 응모의 결과를 확인해 알려 줘요. 없으면 보내지 않아요.'],
  daily2045: ['매일 20시 45분 응모할 것', '매일 저녁 8시 45분에 내가 직접 응모할 것을 15분 분량으로 골라 알려 줘요. 대신 응모하지 않아요.'],
  badeul: ['받을거리 찾아보기', '장학금과 지원금을 챙기는 받을거리 미니앱이에요. 응모통장과 같은 사람이 만들었어요.']
};
const asksBox = document.getElementById('asks'); // 스크립트는 링크를 만들지 않고 하나만 골라 보이게 한다
function askLink(kind) { return asksBox ? asksBox.querySelector('[data-ask="' + kind + '"]') : null; }
function askSentence(kind) { const a = askLink(kind); return a ? (a.getAttribute('href') || '').slice(7) : ''; }

function renderHeader() {
  const el = document.getElementById('topTitle');
  if (!el) return;
  if (ui.tab === 'today') el.textContent = todayTitle();
  else if (ui.tab === 'announce') el.textContent = '발표';
  else if (ui.tab === 'wins') el.textContent = '당첨함';
  else el.textContent = '기록';
}

function renderTabbar() {
  const t = day();
  const tabs = { today: 'tabToday', announce: 'tabAnnounce', wins: 'tabWins', records: 'tabRecords' };
  Object.keys(tabs).forEach(k => {
    const el = document.getElementById(tabs[k]);
    if (!el) return;
    el.classList.toggle('on', ui.tab === k);
    if (ui.tab === k) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  let waitCheck = 0, winSoon = 0;
  for (const x of S.active) {
    const s = stage(x.e, x.r, t);
    if (pendingCheck(x, t)) waitCheck++;
    if (s === 'won') {
      const ws = winStep(x.r, x.u, t);
      if (ws === 'claim' || ws === 'review' || ws === 'use') {
        const dl = winDeadline(x.r, ws);
        if (dl && diffDays(t, dl) <= 7) winSoon++;
      }
    }
  }
  setBadge('badgeAnnounce', waitCheck);
  setBadge('badgeWins', winSoon);
}
function setBadge(id, n) {
  const el = document.getElementById(id);
  if (!el) return;
  if (n > 0) { el.hidden = false; el.textContent = n > 9 ? '9+' : String(n); }
  else { el.hidden = true; el.textContent = ''; }
}

function renderView() {
  const view = document.getElementById('view');
  if (view) view.innerHTML = renderViewHTML();
}
function render() {
  applyTheme();
  renderHeader();
  renderView();
  renderTabbar();
  renderSheets();
  renderToast();
  document.body.style.overflow = ui.sheets.length ? 'hidden' : '';
  postRender();
}

function renderViewHTML() {
  if (ui.tab === 'today') return todayHTML();
  if (ui.tab === 'announce') return announceHTML();
  if (ui.tab === 'wins') return winsHTML();
  return recordsHTML();
}

function postRender() {
  // Hero rollup
  if (ui.tab === 'today' && ui.rollup) {
    const t = day();
    const mode = S.ui.hero === 'month' ? 'month' : 'all';
    const m = metrics(S.active, t);
    const to = mode === 'month' ? monthAmount(S.active, t) : m.total;
    const from = ui.rollup[mode];
    ui.rollup = null;
    if (typeof from === 'number') animateHero(from, to);
  }
  // 금액 내역: 미확인 목록으로 스크롤
  const top = ui.sheets[ui.sheets.length - 1];
  if (top && top.type === 'amounts' && top.focusUnknown) {
    top.focusUnknown = false;
    const el = document.getElementById('amtUnknown');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
  }
  // 백업 파일 저장 링크
  hydrateBackupLink();
  // 복사 대체 상자의 텍스트 선택
  if (top && top.type === 'copyFallback') {
    const ta = document.getElementById('copyFallbackBox');
    if (ta) { try { ta.focus(); ta.select(); } catch (e) {} }
  }
}
function animateHero(from, to) {
  const el = document.getElementById('heroNum');
  if (!el) return;
  if (reduceMotion() || from === to) { el.textContent = fmtNum(to); return; }
  const start = performance.now();
  const dur = 600;
  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmtNum(Math.round(from + (to - from) * e));
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ============================================================
   렌더 — 오늘
   ============================================================ */
function heroHTML(t) {
  const m = metrics(S.active, t);
  const mode = S.ui.hero === 'month' ? 'month' : 'all';
  const hMonth = monthAmount(S.active, t);
  const val = mode === 'month' ? hMonth : m.total;
  const hasWon = m.won > 0;
  const g = S.goal;
  const mJoined = monthJoinedCount(S.active, t);
  let goalHTML = '';
  if (g.perMonth != null || g.amountPerMonth != null) {
    const parts = [];
    if (g.perMonth != null) {
      const pct = g.perMonth > 0 ? Math.max(0, Math.min(100, Math.round(mJoined / g.perMonth * 100))) : 0;
      parts.push('<div class="hg-row"><div class="hg-top"><span>이번 달 응모</span><span><b>' + mJoined + ' / ' + fmtNum(g.perMonth) + '건</b></span></div><div class="hg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div></div>');
    }
    if (g.amountPerMonth != null) {
      const pct = g.amountPerMonth > 0 ? Math.max(0, Math.min(100, Math.round(hMonth / g.amountPerMonth * 100))) : 0;
      parts.push('<div class="hg-row"><div class="hg-top"><span>이번 달 당첨 금액 목표</span><span><b>' + fmtNum(hMonth) + ' / ' + fmtNum(g.amountPerMonth) + '원</b></span></div><div class="hg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div></div>');
    }
    goalHTML = '<div class="hero-goal">' + parts.join('') + '</div>';
  }
  return '<section class="hero" aria-label="확정 당첨 금액">' +
    '<div class="hero-top">' +
      '<span class="hero-label">확정 당첨 금액</span>' +
      '<div class="seg seg-sm" role="tablist" aria-label="금액 기준">' +
        '<button type="button" class="' + (mode === 'all' ? 'on' : '') + '" role="tab" aria-selected="' + (mode === 'all') + '" data-act="heroMode" data-mode="all">누적</button>' +
        '<button type="button" class="' + (mode === 'month' ? 'on' : '') + '" role="tab" aria-selected="' + (mode === 'month') + '" data-act="heroMode" data-mode="month">이번 달</button>' +
      '</div>' +
    '</div>' +
    '<div class="hero-main">' +
      '<div class="hero-amt-wrap">' +
        (hasWon
          ? '<div class="hero-amount" role="button" tabindex="0" data-act="openAmounts" aria-label="확정 당첨 금액 내역 보기"><span id="heroNum">' + fmtNum(val) + '</span><span class="won">원</span></div>'
          : '<div class="hero-empty">첫 당첨을 기다리는 중</div>') +
        '<div class="hero-links">' +
          (m.unknown > 0
            ? '<button type="button" class="hero-unknown" data-act="openAmounts" data-focus="unknown">금액 미확인 ' + m.unknown + '건<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg></button>'
            : '') +
          '<button type="button" class="hero-unknown plain" data-act="openAmounts">내역 보기<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg></button>' +
        '</div>' +
      '</div>' +
      '<div class="stamp' + (hasWon ? '' : ' dim') + '" aria-hidden="true"><span>확정</span></div>' +
    '</div>' + goalHTML +
  '</section>';
}

function kpiHTML(t) {
  const m = metrics(S.active, t);
  const goalDay = S.goal.perDay || 3;
  const rateTxt = m.rate == null ? '집계 중' : (m.rate + '%');
  return '<div class="kpi" role="group" aria-label="오늘의 지표">' +
    '<button type="button" data-act="kpi" data-k="today" aria-label="오늘 응모 ' + m.joinedToday + '건, 기록 보기"><span class="kv-n">' + m.joinedToday + '<span class="kv-s">/ ' + fmtNum(goalDay) + '</span></span><span class="kv-l">오늘 응모</span></button>' +
    '<button type="button" data-act="kpi" data-k="joined" aria-label="누적 응모 ' + m.joined + '건, 기록 보기"><span class="kv-n">' + m.joined + '</span><span class="kv-l">누적 응모</span></button>' +
    '<button type="button" data-act="kpi" data-k="pending" aria-label="발표 예정 ' + m.pending + '건, 기록 보기"><span class="kv-n">' + m.pending + '</span><span class="kv-l">발표 예정</span></button>' +
    '<button type="button" data-act="kpi" data-k="won" aria-label="당첨 ' + m.won + '건, 당첨률 ' + rateTxt + ', 기록 보기"><span class="kv-n">' + m.won + '<span class="kv-s">' + rateTxt + '</span></span><span class="kv-l">당첨</span></button>' +
  '</div>';
}

function taskRowHTML(task, t) {
  const x = task.item;
  let sub = '', btnLabel = '', btnAct = 'taskDone', btnKind = '', primary = true;
  if (task.kind === 'overdue') {
    sub = '발표일 ' + fmtDate(x.e.announceOn) + ' · 결과 확인';
    btnLabel = '결과 적기'; btnAct = 'goAnnounce'; primary = false;
  } else if (task.kind === 'check') {
    sub = '피클이 찾은 결과 · 확인 필요';
    btnLabel = '확인하기'; btnAct = 'goAnnounce'; primary = false;
  } else if (task.kind === 'close') {
    sub = '응모 마감'; btnLabel = '응모했어요'; btnAct = 'taskClose';
  } else if (task.kind === 'claim') {
    sub = '수령 기한' + (x.r.amount != null ? ' · ' + fmtWon(x.r.amount) : '');
    btnLabel = '받았어요'; btnKind = 'claim';
  } else if (task.kind === 'review') {
    sub = '리뷰 마감'; btnLabel = '작성했어요'; btnKind = 'review';
  } else if (task.kind === 'use') {
    sub = '쿠폰 만료' + (x.r.amount != null ? ' · ' + fmtWon(x.r.amount) : '');
    btnLabel = '썼어요'; btnKind = 'use';
  }
  const dd = ddayInfo(task.date, t);
  return '<div class="trow" role="button" tabindex="0" data-act="detail" data-id="' + esc(x.id) + '">' +
    '<div class="trow-main"><div class="trow-title">' + esc(x.e.title) + '</div><div class="trow-sub">' + esc(sub) + '</div></div>' +
    '<span class="dd ' + dd.cls + '">' + esc(dd.text) + '</span>' +
    '<button type="button" class="btn sm ' + (primary ? 'primary' : 'ghost') + ' trow-btn" data-act="' + btnAct + '" data-id="' + esc(x.id) + '" data-kind="' + btnKind + '">' + esc(btnLabel) + '</button>' +
  '</div>';
}

function askCardHTML(kind, glyph, title, desc) {
  return '<div class="pcard">' +
    '<div class="pcard-t"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + glyph + '"></use></svg><div><h4>' + esc(title) + '</h4><p>' + esc(desc) + '</p></div></div>' +
    '<div class="pcard-actions">' +
      '<button type="button" class="btn primary sm" data-act="openAsk" data-kind="' + esc(kind) + '" aria-label="' + esc(title + ' — 피클에게 부탁') + '">피클에게 부탁<svg class="glyph" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button>' +
    '</div>' +
  '</div>';
}

function channelChartHTML(list, t) {
  const rows = CH.map(c => {
    const mine = list.filter(x => x.e.channel === c.id);
    const applied = mine.filter(x => x.e.days.length > 0).length;
    const won = mine.filter(x => stage(x.e, x.r, t) === 'won').length;
    return { c, applied, won };
  }).filter(r => r.applied > 0).sort((a, b) => b.applied - a.applied || a.c.name.localeCompare(b.c.name));
  if (!rows.length) return '<p class="sec-note">응모를 적으면 채널별로 보여 드려요.</p>';
  const max = Math.max.apply(null, rows.map(r => r.applied).concat([1]));
  return '<div class="chart">' + rows.map(r => {
    const totalPct = round1(r.applied / max * 100);
    const wonPct = r.applied ? round1(r.won / r.applied * 100) : 0;
    return '<button type="button" class="crow" data-act="channelFilter" data-ch="' + r.c.id + '" aria-label="' + esc(r.c.name) + ' 응모 ' + r.applied + '건 중 당첨 ' + r.won + '건, 기록 보기">' +
      '<span class="crow-name">' + esc(r.c.name) + '</span>' +
      '<span class="crow-track"><span class="crow-bar" style="width:' + totalPct + '%">' +
        (r.won > 0 ? '<span class="seg-won" style="width:' + wonPct + '%"></span>' : '') +
        (r.won < r.applied ? '<span class="seg-rest"></span>' : '') +
      '</span></span>' +
      '<span class="crow-val">' + r.applied + '건 · 당첨 ' + r.won + '</span>' +
    '</button>';
  }).join('') + '</div>';
}

function badBannerHTML() {
  if (!S.bad.length) return '';
  let h = '<div class="banner err" role="alert">' +
    '<svg class="glyph" aria-hidden="true"><use href="#glyph-alert-circle"></use></svg>' +
    '<div class="b-txt">기록 ' + S.bad.length + '건을 읽지 못했어요</div>' +
    '<button type="button" class="btn-xs" data-act="badToggle">' + (badOpen ? '원문 접기' : '원문 보기') + '</button>' +
  '</div>';
  if (badOpen) {
    h += '<div class="badbox">' + S.bad.map(b => {
      const raw = Object.keys(b.raws).map(k => k + ' = ' + b.raws[k]).join('\n\n');
      return '<div class="baditem"><pre class="raw">' + esc(raw) + '</pre>' +
        '<div class="row-btns"><button type="button" class="btn-xs" data-act="badCopy" data-id="' + esc(b.id) + '">복사</button>' +
        '<button type="button" class="btn-xs" data-act="badDel" data-id="' + esc(b.id) + '">삭제</button></div></div>';
    }).join('') + '</div>';
  }
  return h;
}

function todayHTML() {
  const t = day();
  const showSamples = S.realCount === 0 && !S.meta.sampleOff;
  const tasks = buildTasks(S.active, t);
  let h = '';

  if (showSamples) {
    h += '<div class="banner">' +
      '<svg class="glyph" aria-hidden="true"><use href="#glyph-info"></use></svg>' +
      '<div class="b-txt">예시 화면이에요. 실제 기록을 적으면 예시는 사라져요.</div>' +
      '<button type="button" class="btn-xs" data-act="sampleClear">비우기</button>' +
    '</div>';
  }
  h += badBannerHTML();
  h += heroHTML(t);
  h += kpiHTML(t);

  // 오늘 할 일
  h += '<section class="sec" aria-label="오늘 할 일">' +
    '<div class="sec-head"><h2 class="sec-title">오늘 할 일</h2>' + (tasks.length ? '<span class="sec-meta">' + tasks.length + '건</span>' : '') + '</div>';
  if (tasks.length) {
    h += '<div class="tlist">' + tasks.map(tk => taskRowHTML(tk, t)).join('') + '</div>';
  } else if (S.active.length === 0) {
    h += '<div class="empty">' +
      '<p>아직 적은 응모가 없어요.<br>첫 응모를 적거나 피클에게 찾아 달라고 해 볼까요?</p>' +
      '<div class="row-btns">' +
        '<button type="button" class="btn primary sm" data-act="openAdd">응모 한 건 적기</button>' +
        '<button type="button" class="btn ghost sm" data-act="openAsk" data-kind="find">피클에게 찾아 달라고 하기</button>' +
      '</div>' +
    '</div>';
  } else {
    const near = nearestAnnounce(S.active, t);
    h += '<div class="empty">' +
      '<p>오늘은 챙길 일이 없어요</p>' +
      (near
        ? '<p class="sec-meta">가장 가까운 발표일 · ' + esc(fmtDate(near.e.announceOn)) + ' (' + esc(near.e.title) + ')</p>'
        : '<p class="sec-meta">예정된 발표가 없어요</p>') +
    '</div>';
  }
  h += '</section>';

  // 피클에게 부탁하기
  h += '<section class="sec" aria-label="피클에게 부탁하기">' +
    '<div class="sec-head"><h2 class="sec-title">피클에게 부탁하기</h2></div>' +
    askCardHTML('find', 'megaphone', '오늘 응모할 이벤트 찾기', '찾기 조건에 맞는 이벤트를 공식 페이지에서 찾아 응모 전 후보로 적어요. 응모는 하지 않아요.') +
    askCardHTML('result', 'flag', '지난 발표 확인하기', '발표일이 지난 기록의 결과를 확인해 줘요.') +
    '<p class="sec-note" style="margin-top:10px">피클에게 맡긴 일은 주간 사용 한도를 써요. 모든 기록은 손으로도 적을 수 있어요.</p>' +
  '</section>';

  // 채널별 당첨
  h += '<section class="sec" aria-label="채널별 당첨">' +
    '<div class="sec-head"><h2 class="sec-title">채널별 당첨</h2><span class="sec-meta">응모 건수 · 당첨</span></div>' +
    channelChartHTML(S.active, t) +
  '</section>';

  return h;
}
