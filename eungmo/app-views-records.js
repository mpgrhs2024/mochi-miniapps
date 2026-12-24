'use strict';

/* ============================================================
   렌더 — 발표
   ============================================================ */
function announceHTML() {
  const t = day();
  const b = { check: [], pend: [], notYet: [], today: [], week: [], later: [], unknown: [] };
  for (const x of S.active) {
    const s = stage(x.e, x.r, t);
    if (s === 'check') { b.check.push(x); continue; }
    if (pendingCheck(x, t)) { b.pend.push(x); continue; }
    if (wasNotYetToday(x, t)) { b.notYet.push(x); continue; }
    if (s === 'waiting') {
      const a = x.e.announceOn;
      if (!a) b.unknown.push(x);
      else if (a === t) b.today.push(x);
      else if (a <= day(7)) b.week.push(x);
      else b.later.push(x);
    }
  }
  const byAnn = (p, q) => (p.e.announceOn || '').localeCompare(q.e.announceOn || '') || p.e.title.localeCompare(q.e.title);
  const byTitle = (p, q) => p.e.title.localeCompare(q.e.title);
  b.pend.sort((p, q) => {
    const pa = p.e.announceOn ? 0 : 1, qa = q.e.announceOn ? 0 : 1;
    if (pa !== qa) return pa - qa;
    const pd = p.e.announceOn || p.e.closeOn || '', qd = q.e.announceOn || q.e.closeOn || '';
    return pd.localeCompare(qd) || p.e.title.localeCompare(q.e.title);
  });
  b.today.sort(byAnn);
  b.week.sort(byAnn);
  b.later.sort(byAnn);
  b.unknown.sort(byTitle);
  b.notYet.sort(byTitle);
  b.check.sort(byTitle);

  let h = '';

  // 발표 확인 대기 — 맨 위에서 강조
  if (b.pend.length) {
    const PEND_LIMIT = 5;
    const shown = ui.pendAll ? b.pend : b.pend.slice(0, PEND_LIMIT);
    const pendRow = x => {
      const due = pendingDueDate(x.e);
      const dd = due ? diffDays(due, t) : 0;
      const subParts = [CH_NAME[x.e.channel] || x.e.channel];
      subParts.push(x.e.announceOn ? ('발표일 ' + fmtDate(x.e.announceOn)) : ('응모 마감 ' + fmtDate(x.e.closeOn)));
      const w = winnersOf(x.e);
      if (w) subParts.push('당첨 ' + fmtNum(w) + '명');
      return '<div class="xrow pend">' +
        '<div class="xrow-top">' +
          '<div class="trow-main" role="button" tabindex="0" data-act="detail" data-id="' + esc(x.id) + '">' +
            '<div class="trow-title">' + esc(x.e.title) + '</div>' +
            '<div class="trow-sub">' + byTagHTML(x.e) + esc(subParts.join(' · ')) + '</div>' +
          '</div>' +
          '<span class="dd ' + (dd > 0 ? 'urgent' : 'muted') + '">' + (dd > 0 ? 'D+' + dd : '오늘') + '</span>' +
        '</div>' +
        '<div class="xrow-acts">' +
          '<button type="button" class="btn sm primary" data-act="openWin" data-id="' + esc(x.id) + '">당첨</button>' +
          '<button type="button" class="btn sm ghost" data-act="markLost" data-id="' + esc(x.id) + '">낙첨</button>' +
          '<button type="button" class="btn sm ghost" data-act="markNotYet" data-id="' + esc(x.id) + '">미발표</button>' +
        '</div>' +
      '</div>';
    };
    h += '<section class="pend-sec" aria-label="발표 확인 대기">' +
      '<div class="pend-head"><h2>발표 확인 대기</h2><span class="cnt">' + b.pend.length + '건</span></div>' +
      '<p class="pend-note">발표일이나 응모 마감이 지났는데 결과를 적지 않은 기록이에요. 당첨·낙첨·미발표 중 하나만 눌러 주세요.</p>' +
      '<div class="tlist">' + shown.map(pendRow).join('') + '</div>' +
      (b.pend.length > PEND_LIMIT
        ? '<div class="pend-foot"><button type="button" class="btn sm ghost" data-act="pendToggle" aria-expanded="' + (ui.pendAll ? 'true' : 'false') + '">' +
          (ui.pendAll ? '접기' : (b.pend.length - PEND_LIMIT) + '건 더 보기') + '</button></div>'
        : '') +
    '</section>';
  }

  // 피클이 찾은 결과
  if (b.check.length) {
    h += '<section class="sec" aria-label="피클이 찾은 결과">' +
      '<div class="sec-head"><h2 class="sec-title">피클이 찾은 결과</h2><span class="sec-meta">' + b.check.length + '건 · 확인해 주세요</span></div>' +
      b.check.map(x => {
        const r = x.r;
        let c = '<div class="ccard">' +
          '<div class="c-top"><div class="trow-main"><div class="c-title">' + esc(x.e.title) + '</div>' +
          '<div class="c-sub">' + byTagHTML(x.e) + esc(CH_NAME[x.e.channel] || x.e.channel) + ' · ' + esc(TYPE_NAME[x.e.type] || x.e.type) + '</div></div>' +
          '<span class="res' + (r.outcome === 'won' ? ' won' : '') + '">' + (r.outcome === 'won' ? '당첨' : '낙첨') + '</span></div>';
        if (r.outcome === 'won' && (r.prize || r.amount != null)) {
          c += '<div class="c-prize">' + esc(r.prize || '경품') + (r.amount != null ? ' · ' + fmtWon(r.amount) : '') + '</div>';
        }
        if (r.claimBy) c += '<div class="c-sub">수령 기한 ' + esc(fmtDate(r.claimBy)) + '</div>';
        const href = safeHref(r.evidence);
        if (href) {
          c += '<div class="c-evi"><a class="dlink" href="' + esc(href) + '" target="_blank" rel="noopener">근거 페이지</a>' +
            '<button type="button" class="btn sm ghost" data-act="copyEvidence" data-id="' + esc(x.id) + '">복사</button></div>';
        }
        c += '<div class="c-actions">' +
          '<button type="button" class="btn sm primary" data-act="checkYes" data-id="' + esc(x.id) + '">맞아요</button>' +
          '<button type="button" class="btn sm ghost" data-act="checkNo" data-id="' + esc(x.id) + '">아니에요</button>' +
        '</div></div>';
        return c;
      }).join('') + '</section>';
  }

  const expandedRow = (x, isOverdue) => {
    const a = x.e.announceOn;
    const subParts = [CH_NAME[x.e.channel] || x.e.channel];
    if (isOverdue) subParts.push('발표일 ' + fmtDate(a) + ' · ' + diffDays(a, t) + '일 지남');
    else subParts.push('오늘 발표');
    const w = winnersOf(x.e);
    if (w) subParts.push('당첨 ' + fmtNum(w) + '명');
    return '<div class="xrow">' +
      '<div class="trow-main" role="button" tabindex="0" data-act="detail" data-id="' + esc(x.id) + '">' +
        '<div class="trow-title">' + esc(x.e.title) + '</div><div class="trow-sub">' + byTagHTML(x.e) + esc(subParts.join(' · ')) + '</div></div>' +
      '<div class="xrow-actions">' +
        '<button type="button" class="btn sm primary" data-act="openWin" data-id="' + esc(x.id) + '">당첨</button>' +
        '<button type="button" class="btn sm ghost" data-act="markLost" data-id="' + esc(x.id) + '">낙첨</button>' +
      '</div></div>';
  };

  // 오늘 발표
  if (b.today.length) {
    h += '<section class="sec" aria-label="오늘">' +
      '<div class="sec-head"><h2 class="sec-title">오늘</h2><span class="sec-meta">' + b.today.length + '건</span></div>' +
      '<div class="tlist">' + b.today.map(x => expandedRow(x, false)).join('') + '</div></section>';
  }

  h += askCardHTML('result', 'flag', '지난 발표 확인하기', '매일 15:30에 발표일이 지난 기록의 결과를 피클이 대신 확인해요.');

  const collapsedRow = (x, extra) => {
    let sub = (CH_NAME[x.e.channel] || x.e.channel) + ' · ' + (x.e.announceOn ? fmtDate(x.e.announceOn) + ' 발표' : '발표일 미정');
    const w = winnersOf(x.e);
    if (w) sub += ' · 당첨 ' + fmtNum(w) + '명';
    if (extra) sub += ' · ' + extra;
    return '<div class="prow" role="button" tabindex="0" data-act="detail" data-id="' + esc(x.id) + '">' +
      '<div class="trow-main"><div class="trow-title">' + esc(x.e.title) + '</div><div class="trow-sub">' + byTagHTML(x.e) + esc(sub) + '</div></div>' +
      '<button type="button" class="prow-ell" data-act="quickDate" data-id="' + esc(x.id) + '" aria-label="' + esc(x.e.title) + ' 발표일 수정"><svg class="glyph" aria-hidden="true"><use href="#glyph-ellipsis"></use></svg></button>' +
    '</div>';
  };
  const group = (title, arr) => arr.length
    ? '<div class="subhead">' + esc(title) + '<span>' + arr.length + '건</span></div><div class="tlist">' + arr.map(collapsedRow).join('') + '</div>'
    : '';
  h += group('이번 주', b.week) + group('이후', b.later) + group('미발표 확인함', b.notYet) + group('미정', b.unknown);

  if (!b.check.length && !b.pend.length && !b.notYet.length && !b.today.length && !b.week.length && !b.later.length && !b.unknown.length) {
    h += '<div class="empty" style="margin-top:16px">' +
      '<p>기다리는 발표가 없어요</p>' +
      '<button type="button" class="btn primary sm" data-act="openAdd">응모 한 건 적기</button>' +
    '</div>';
  }
  return h;
}

/* ============================================================
   렌더 — 당첨함
   ============================================================ */
function stepModel(x, ws) {
  const hasUse = x.r.kind === 'coupon';
  const hasReview = !!x.r.reviewDue;
  const labels = ['당첨', '받음'];
  if (hasUse) labels.push('사용');
  else if (hasReview) labels.push('리뷰');
  let cur = 1;
  if (ws === 'claim') cur = 1;
  else if (ws === 'use' || ws === 'review') cur = 2;
  else if (ws === 'done' || ws === 'expired') cur = labels.length;
  return { labels, cur };
}
function stepsHTML(x, ws) {
  const m = stepModel(x, ws);
  let h = '<div class="steps" aria-label="진행 단계">';
  for (let i = 0; i < m.labels.length; i++) {
    if (i > 0) {
      const lineDone = i < m.cur;
      h += '<span class="step-line' + (lineDone ? ' done' : '') + '"></span>';
    }
    const st = i < m.cur ? 'done' : (i === m.cur ? 'cur' : '');
    h += '<span class="step ' + st + '"><i></i>' + esc(m.labels[i]) + '</span>';
  }
  h += '</div>';
  return h;
}

function winCardHTML(w, t) {
  const x = w.x, ws = w.ws, r = x.r;
  const dl = winDeadline(r, ws);
  const daysWord = deadlineWord(ws);
  const isActive = ws === 'claim' || ws === 'review' || ws === 'use';
  const showDisclose = x.e.type === 'trial' && (ws === 'claim' || ws === 'review');
  const btnLabel = ws === 'claim' ? '받았어요' : ws === 'review' ? '작성했어요' : ws === 'use' ? '썼어요' : '';
  const dd = (isActive && dl) ? ddayInfo(dl, t) : null;

  let h = '<article class="wcard" role="button" tabindex="0" data-act="detail" data-id="' + esc(x.id) + '" aria-label="' + esc((r.prize || '경품') + ' 상세 보기') + '">';
  h += '<div class="w-top"><div class="trow-main">' +
    '<div class="w-prize">' + esc(r.prize || '경품') + '</div>' +
    '<div class="w-event">' + esc(x.e.title) + '</div>' +
    '</div>' + (dd ? '<span class="dd ' + dd.cls + '">' + esc(dd.text) + '</span>' : '') + '</div>';

  h += '<div class="w-amts">' +
    (r.amount == null
      ? '<span class="w-amt unknown">금액 미확인</span>'
      : '<span class="w-amt">' + fmtWon(r.amount) + '</span>') +
    ((r.tax && r.tax > 0 && r.amount != null)
      ? '<span class="w-net">실수령 ' + fmtWon(r.amount - r.tax) + ' · 제세공과금 ' + fmtWon(r.tax) + '</span>'
      : '') +
  '</div>';

  h += stepsHTML(x, ws);

  if (showDisclose) {
    h += '<label class="disclose"><input type="checkbox" data-change="disclosed" data-id="' + esc(x.id) + '"' + (isDisclosed(x) ? ' checked' : '') + '><span class="cbx" aria-hidden="true"></span><span>협찬 표시를 확인했어요</span></label>';
  }

  h += '<div class="w-foot">';
  if (isActive) {
    const dueTxt = dl ? (daysWord + ' ' + fmtDate(dl)) : '기한 없음';
    h += '<span class="w-due">' + esc(dueTxt) + '</span>' +
      '<button type="button" class="btn sm primary" data-act="winDone" data-id="' + esc(x.id) + '" data-step="' + ws + '">' + esc(btnLabel) + '</button>';
  } else if (ws === 'expired') {
    h += '<span class="w-due">' + esc(daysWord + ' ' + fmtDate(dl)) + '</span><span class="badge-end">만료</span>';
  } else {
    h += '<span class="w-due">' + (x.u && x.u.receivedOn ? '받은 날 ' + esc(fmtDate(x.u.receivedOn)) : '진행 완료') + '</span><span class="badge-end">완료</span>';
  }
  h += '</div>';
  if (!x.isSample) h += '<button type="button" class="btn sm ghost block w-receipt" data-act="winReceipt" data-id="' + esc(x.id) + '">당첨 영수증 만들기</button>';
  h += '</article>';
  return h;
}

function winsHTML() {
  const t = day();
  const wins = S.active.filter(x => stage(x.e, x.r, t) === 'won')
    .map(x => ({ x, ws: winStep(x.r, x.u, t) }));
  const rank = { claim: 0, review: 1, use: 2, expired: 3, done: 4 };
  const dlOf = w => winDeadline(w.x.r, w.ws) || '9999-99-99';
  wins.sort((a, b) => (rank[a.ws] - rank[b.ws]) || dlOf(a).localeCompare(dlOf(b)) || ((b.x.r.amount ?? -1) - (a.x.r.amount ?? -1)));

  const counts = { all: wins.length, claim: 0, review: 0, use: 0, done: 0 };
  wins.forEach(w => { if (w.ws === 'done' || w.ws === 'expired') counts.done++; else counts[w.ws]++; });
  const chips = [['all', '전체'], ['claim', '받을 것'], ['review', '리뷰'], ['use', '쓸 것'], ['done', '끝난 것']];
  let h = '<div class="chips top wins-chips" role="tablist" aria-label="당첨함 상태">';
  chips.forEach(([v, label]) => {
    h += '<button type="button" class="chip' + (ui.winFilter === v ? ' on' : '') + '" role="tab" aria-selected="' + (ui.winFilter === v) + '" data-act="winFilter" data-v="' + v + '">' + label + '<span class="cnt">' + counts[v] + '</span></button>';
  });
  h += '</div>';

  let filtered;
  if (ui.winFilter === 'all') filtered = wins;
  else if (ui.winFilter === 'done') filtered = wins.filter(w => w.ws === 'done' || w.ws === 'expired');
  else filtered = wins.filter(w => w.ws === ui.winFilter);

  if (!wins.length) {
    const m = metrics(S.active, t);
    h += '<div class="empty" style="margin-top:14px">' +
      '<p>아직 당첨이 없어요. 신청해서 받는 돈도 함께 챙겨 보세요.</p>' +
      '<p class="sec-meta">' + (m.pending > 0 ? ('발표 예정 ' + m.pending + '건이 있어요') : '발표 예정인 기록이 없어요') + '</p>' +
      '<div class="row-btns"><button type="button" class="btn ghost sm" data-act="openAsk" data-kind="badeul">받을거리 찾아보기</button></div>' +
    '</div>';
  } else if (!filtered.length) {
    h += '<div class="empty" style="margin-top:14px"><p>이 상태의 당첨 카드가 없어요</p></div>';
  } else {
    h += '<div class="wlist">' + filtered.map(w => winCardHTML(w, t)).join('') + '</div>';
  }
  return h;
}

/* ============================================================
   렌더 — 기록
   ============================================================ */
function statusOptLabel(v) {
  const o = STATUS_OPTS.find(x => x.v === v);
  return o ? o.label : v;
}
function periodLabel(p) {
  if (!p) return '전체';
  if (p === 'today') return '오늘';
  if (p === 'month') return '이번 달';
  if (p === '3m') return '최근 3개월';
  if (p === 'year') return '올해';
  if (/^\d{4}-\d{2}$/.test(p)) return Number(p.slice(0, 4)) + '년 ' + Number(p.slice(5, 7)) + '월';
  return p;
}
function filterChipHTML(f, name) {
  const v = ui.filters[f];
  let disp = '전체';
  if (v) {
    if (f === 'channel') disp = CH_NAME[v] || v;
    else if (f === 'status') disp = statusOptLabel(v);
    else if (f === 'period') disp = periodLabel(v);
    else if (f === 'label') disp = v;
    else if (f === 'by') disp = v === 'assistant' ? '피클 제출' : '직접 제출';
  }
  return '<button type="button" class="chip' + (v ? ' on' : '') + '" data-act="openFilter" data-f="' + f + '" aria-haspopup="dialog">' +
    '<span>' + esc(name + ' · ' + disp) + '</span>' +
    '<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-down"></use></svg></button>';
}
/* ---------- 연말 결산표 버튼 ---------- */
const YEAR_SAMPLE = { entered: 124, total: 124, decided: 86, wins: 4, amount: 48000 };
function isSampleScreen() { return S.realCount === 0 && !S.meta.sampleOff; }
function yearButtonHTML() {
  const entered = S.active.filter(x => x.e.days && x.e.days.length > 0).length;
  if (!entered) return '';
  return '<div class="yearbar"><button type="button" class="btn primary block" data-act="yearCard">' +
    esc(EungmoCards.yearButton()) + '<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg></button></div>';
}
function recordsHTML() {
  const isStats = ui.recordView === 'stats';
  const inYearWindow = ShareCard.cardYear(day()) != null; // 12월 20일부터 1월 10일까지만 맨 위에 둔다
  const ybtn = yearButtonHTML();
  let h = (inYearWindow ? ybtn : '') +
    '<div class="rec-top">' +
    '<div class="seg seg-full" role="tablist" aria-label="기록 보기 방식">' +
      '<button type="button" class="' + (!isStats ? 'on' : '') + '" role="tab" aria-selected="' + (!isStats) + '" data-act="recView" data-v="list">목록</button>' +
      '<button type="button" class="' + (isStats ? 'on' : '') + '" role="tab" aria-selected="' + (isStats) + '" data-act="recView" data-v="stats">통계</button>' +
    '</div>';
  if (isStats) { h += '</div>'; return h + recordsStatsHTML() + (inYearWindow ? '' : ybtn); }
  h += '<div class="search">' +
      '<svg class="glyph" aria-hidden="true"><use href="#glyph-search"></use></svg>' +
      '<input id="searchInput" type="search" value="' + esc(ui.search) + '" placeholder="이벤트 이름, 경품, 메모 검색" aria-label="기록 검색" autocomplete="off" enterkeyhint="search">' +
    '</div>' +
    '<div class="chips" aria-label="기록 필터">' +
      filterChipHTML('channel', '채널') + filterChipHTML('status', '상태') + filterChipHTML('period', '기간') +
      filterChipHTML('by', '제출') +
      (S.labels.length > 1 ? filterChipHTML('label', '라벨') : '') +
    '</div>' +
    '<div class="sortbar" role="group" aria-label="정렬">' +
      [['recent', '최근 응모순'], ['announce', '발표일순'], ['amount', '금액순']].map(([v, l]) =>
        '<button type="button" class="sortbtn' + (ui.sort === v ? ' on' : '') + '" data-act="sort" data-v="' + v + '" aria-pressed="' + (ui.sort === v) + '">' + l + '</button>'
      ).join('') +
    '</div>' +
  '</div><div id="recList">' + recListHTML() + '</div>' + (inYearWindow ? '' : ybtn);
  return h;
}

function ledgerRowHTML(r) {
  const x = r.x, t = day();
  const e = x.e;
  const labelsOn = S.labels.length > 1;
  const dateStr = r.ref ? fmtDate(r.ref) : (e.announceOn ? '발표 ' + fmtDate(e.announceOn) : '날짜 미정');
  const subParts = [CH_NAME[e.channel] || e.channel, TYPE_NAME[e.type] || e.type];
  if (labelsOn) subParts.push(getLabel(e));
  subParts.push(dateStr);
  let amtHTML = '<span class="l-amt none">—</span>';
  if (r.s === 'won') {
    amtHTML = (x.r.amount == null) ? '<span class="l-amt none">금액 미확인</span>' : '<span class="l-amt">' + fmtWon(x.r.amount) + '</span>';
  }
  let stCls = 'l-status';
  if (r.s === 'won') stCls += ' won';
  else if (r.s === 'overdue' || r.s === 'check') stCls += ' urgent';
  return '<button type="button" class="lrow" data-act="detail" data-id="' + esc(x.id) + '">' +
    '<span class="l-main"><span class="l-title">' + esc(e.title) + '</span><span class="l-sub">' + byTagHTML(e) + esc(subParts.join(' · ')) + '</span></span>' +
    '<span class="l-right">' + amtHTML + '<span class="' + stCls + '">' + esc(STATUS_NAME[r.s] || r.s) + '</span></span>' +
  '</button>';
}

function recListHTML() {
  const t = day();
  const f = ui.filters;
  const q = ui.search.trim().toLowerCase();
  let list = S.active.map(x => {
    const s = stage(x.e, x.r, t);
    return {
      x, s, ref: refDateOf(x.e),
      a: x.e.announceOn || null,
      amt: (x.r && x.r.outcome === 'won' && x.r.confirmed) ? (x.r.amount == null ? null : x.r.amount) : null
    };
  });
  list = list.filter(r => {
    if (q) {
      const hay = [r.x.e.title, (r.x.r && r.x.r.prize) || '', r.x.e.memo || ''].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.channel && r.x.e.channel !== f.channel) return false;
    if (f.label && getLabel(r.x.e) !== f.label) return false;
    if (f.by && submitterOf(r.x.e) !== f.by) return false;
    if (f.status) {
      if (f.status === 'applied') { if (!r.x.e.days.length) return false; }
      else if (f.status === 'pending') { if (['waiting', 'overdue', 'check'].indexOf(r.s) < 0) return false; }
      else if (f.status === 'due') { if (!isDueResult(r.x, t)) return false; }
      else if (r.s !== f.status) return false;
    }
    if (f.period) {
      if (f.period === 'today') { if (r.x.e.days.indexOf(t) < 0) return false; }
      else if (f.period === 'month') { if (!r.ref || r.ref.slice(0, 7) !== t.slice(0, 7)) return false; }
      else if (f.period === '3m') { if (!r.ref || r.ref < day(-89)) return false; }
      else if (f.period === 'year') { if (!r.ref || r.ref.slice(0, 4) !== t.slice(0, 4)) return false; }
      else { if (!r.ref || r.ref.slice(0, 7) !== f.period) return false; }
    }
    return true;
  });

  if (ui.sort === 'recent') {
    list.sort((a, b) => (b.ref || '').localeCompare(a.ref || '') || ((b.x.e.at || '').localeCompare(a.x.e.at || '')));
  } else if (ui.sort === 'announce') {
    list.sort((a, b) => {
      if (!a.a && !b.a) return 0;
      if (!a.a) return 1;
      if (!b.a) return -1;
      return a.a.localeCompare(b.a) || (b.ref || '').localeCompare(a.ref || '');
    });
  } else {
    list.sort((a, b) => {
      if (a.amt == null && b.amt == null) return 0;
      if (a.amt == null) return 1;
      if (b.amt == null) return -1;
      return b.amt - a.amt;
    });
  }

  if (!list.length) {
    if (!S.active.length) {
      return '<div class="empty" style="margin-top:14px"><p>아직 적은 기록이 없어요</p>' +
        '<button type="button" class="btn primary sm" data-act="openAdd">응모 한 건 적기</button></div>';
    }
    const msg = q ? ("'" + esc(ui.search.trim()) + "' 기록이 없어요") : '조건에 맞는 기록이 없어요';
    return '<div class="empty" style="margin-top:14px"><p>' + msg + '</p>' +
      '<div class="row-btns">' +
        '<button type="button" class="btn ghost sm" data-act="clearFilters">필터 지우기</button>' +
        '<button type="button" class="btn primary sm" data-act="openAdd">새로 적기</button>' +
      '</div></div>';
  }

  const map = new Map();
  const groups = [];
  for (const r of list) {
    let key;
    if (ui.sort === 'announce') key = r.a ? r.a.slice(0, 7) : '미정';
    else key = r.ref ? r.ref.slice(0, 7) : '미정';
    if (!map.has(key)) {
      const g = { key, label: key === '미정' ? '날짜 미정' : (Number(key.slice(0, 4)) + '년 ' + Number(key.slice(5, 7)) + '월'), rows: [] };
      map.set(key, g); groups.push(g);
    }
    map.get(key).rows.push(r);
  }
  let h = '';
  for (const g of groups) {
    h += '<section class="mgroup"><h3 class="month-h"><span>' + esc(g.label) + '</span><span>' + g.rows.length + '건</span></h3>' +
      '<div class="ledger">' + g.rows.map(ledgerRowHTML).join('') + '</div></section>';
  }
  return h;
}

function lastSixMonths(t) {
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7));
  const out = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  return out;
}

function recordsStatsHTML() {
  const t = day();
  const m = metrics(S.active, t);
  const rs = resultStats(S.active, t);
  const months = lastSixMonths(t);
  const curYm = t.slice(0, 7);
  const sums = months.map(ym => S.active.filter(x => stage(x.e, x.r, t) === 'won' && x.r.decidedOn && x.r.decidedOn.slice(0, 7) === ym)
    .reduce((a, x) => a + (x.r.amount ?? 0), 0));
  const maxVal = Math.max.apply(null, sums.concat([0]));
  const wonActive = S.active.filter(x => stage(x.e, x.r, t) === 'won');
  const taxSum = wonActive.reduce((a, x) => a + (x.r.tax ?? 0), 0);
  const appliedList = S.active.filter(x => x.e.days && x.e.days.length > 0);
  const directCnt = appliedList.filter(x => submitterOf(x.e) === 'user').length;
  const pickleCnt = appliedList.length - directCnt;

  let h = '<div class="stat-card">' +
    '<div class="stat-head"><h3>월별 당첨 금액</h3><span>최근 6개월</span></div>' +
    '<div class="vchart">' + months.map((ym, i) => {
      const v = sums[i];
      const barH = maxVal > 0 ? Math.max(3, Math.round(v / maxVal * 112)) : 3;
      return '<button type="button" class="vcol' + (ym === curYm ? ' on' : '') + '" data-act="monthFilter" data-m="' + ym + '" aria-label="' + periodLabel(ym) + ' 당첨 금액 ' + fmtWon(v) + ', 그 달 기록 보기">' +
        '<span class="v">' + fmtNum(v) + '</span>' +
        '<span class="bar' + (v > 0 ? '' : ' zero') + '" style="height:' + barH + 'px"></span>' +
        '<span class="m">' + Number(ym.slice(5, 7)) + '월</span>' +
      '</button>';
    }).join('') + '</div></div>';

  // 결과 확인율과 실제 당첨률
  h += '<div class="stat-card"><div class="stat-head"><h3>결과 확인 · 당첨률</h3><span>발표일 지난 응모 기준</span></div>' +
    '<div class="duo">' +
      '<div class="duo-cell"><div class="duo-l">발표 확인율</div>' +
        '<div class="duo-n">' + (rs.checkRate == null ? '—' : rs.checkRate + '%') + '</div>' +
        '<div class="duo-s">' + (rs.due ? ('결과 기록 <b>' + rs.checked + '</b> / ' + rs.due + '건') : '발표일이 지난 응모가 아직 없어요') + '</div></div>' +
      '<div class="duo-cell"><div class="duo-l">실제 당첨률</div>' +
        (rs.actualRate == null
          ? '<div class="duo-n txt">결과 10건부터 보여 드려요</div>'
          : '<div class="duo-n">' + rs.actualRate + '%</div>') +
        '<div class="duo-s">' + (rs.decided ? ('확인 완료 ' + rs.decided + '건 중 당첨 ' + rs.won + '건') : '확인 완료된 결과가 없어요') + '</div></div>' +
    '</div>' +
    '<div class="sline"><span>제출 주체</span><b>직접 ' + directCnt + '건 · 피클 ' + pickleCnt + '건</b></div>' +
    (rs.checkPend ? '<div class="sline"><span>피클이 찾은 결과 · 확인 전</span><b>' + rs.checkPend + '건</b></div>' : '') +
  '</div>';

  // 채널별 — 응모·당첨률·건당 평균 실수령
  const byCh = channelStats(S.active, t).sort((a, b) => b.applied - a.applied || a.c.name.localeCompare(b.c.name));
  h += '<div class="stat-card"><div class="stat-head"><h3>채널별</h3><span>응모 · 확인 · 당첨률 · 평균 실수령</span></div>';
  if (!byCh.length) h += '<p class="set-desc">응모 기록이 쌓이면 채널별로 보여 드려요.</p>';
  else h += byCh.map(r => {
    const rateTxt = r.rate == null ? (r.decided ? '당첨률은 결과 10건부터 보여 드려요' : '당첨률 —') : ('당첨률 <b>' + r.rate + '%</b>');
    const avgTxt = r.avgNet == null ? '평균 실수령 —' : ('평균 실수령 <b>' + fmtWon(r.avgNet) + '</b>');
    return '<button type="button" class="srow" data-act="channelFilter" data-ch="' + r.c.id + '" aria-label="' + esc(r.c.name) + ' 응모 ' + r.applied + '건, 기록 보기">' +
      '<span class="srow-name">' + esc(r.c.name) + '</span>' +
      '<span class="srow-right">응모 <b>' + r.applied + '건</b> · 확인 <b>' + r.decided + '건</b><br>' + rateTxt + ' · ' + avgTxt +
      (r.unknown > 0 ? ' (미확인 ' + r.unknown + '건)' : '') + '</span></button>' +
      (r.ruleUpper != null
        ? '<div class="r3">' + esc(r.c.name) + ' · 아직 0건이라 추정 상한 약 ' + fmtPct(r.ruleUpper) + ' 미만 (발표 완료 ' + r.decided + '건 · rule of three)</div>'
        : '');
  }).join('');
  h += '</div>';

  h += '<div class="stat-card"><div class="stat-head"><h3>실수령</h3><span>확정 당첨 기준</span></div>' +
    '<div class="sline"><span>확정 당첨 금액</span><b>' + fmtWon(m.total) + '</b></div>' +
    '<div class="sline"><span>제세공과금</span><b>−' + fmtWon(taxSum) + '</b></div>' +
    '<div class="sline total"><span>실수령</span><b>' + fmtWon(m.net) + '</b></div>' +
    '<button type="button" class="btn sm ghost" style="margin-top:10px" data-act="openAmounts">금액 내역 보기</button>' +
  '</div>';

  h += '<p class="stat-note"><b>유효 응모 참고</b> · Gleam 클릭형 이벤트와 써보지 않은 서비스의 만족도 조사는 유효 응모로 세지 않아요. 한푼줍줍 같은 모음 사이트에서 찾은 이벤트는 피클이 제출하지 않고, 주최 측에서 직접 찾아 OK한 것만 피클이 제출해요. 이미 저장된 기록은 바꾸지 않았어요.</p>';

  return h;
}
