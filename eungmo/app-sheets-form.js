'use strict';

/* ============================================================
   렌더 — 시트
   ============================================================ */
function openSheet(sh) { sh._id = ++sheetSeq; ui.sheets.push(sh); render(); }
function closeSheet() { ui.sheets.pop(); render(); }
function closeAllSheets() { ui.sheets = []; render(); }
function topSheet() { return ui.sheets[ui.sheets.length - 1] || null; }
function nextSheet() { return ui.sheets[ui.sheets.length - 2] || null; }

function openSheetAdd(mode, item) {
  const labels = S.labels;
  const td = day();
  let d;
  if (mode === 'new') {
    let lastCh = S.ui.lastChannel;
    if (!lastCh || !CH_IDS.includes(lastCh)) {
      const sorted = S.items.slice().sort((a, b) => String(b.e.at || '').localeCompare(String(a.e.at || '')));
      lastCh = (sorted[0] && sorted[0].e.channel) || S.find.channels[0] || 'public';
    }
    d = { title: '', channel: lastCh, type: 'quiz', days: [td], announceOn: null, closeOn: null, link: '', label: labels[0] || '나', memo: '', winners: '', moreOpen: false, errors: {}, dup: null };
  } else {
    const e = item.e;
    d = {
      title: e.title, channel: e.channel, type: e.type, days: [...e.days],
      announceOn: e.announceOn || null, closeOn: e.closeOn || null,
      link: e.link || '', label: (labels.indexOf(getLabel(e)) >= 0 ? getLabel(e) : (labels[0] || '나')), memo: e.memo || '',
      winners: (winnersOf(e) != null ? String(winnersOf(e)) : ''),
      moreOpen: false, errors: {}, dup: null
    };
  }
  openSheet({ type: 'add', mode: mode, id: item ? item.id : null, draft: d });
}

function chipOptionsHTML(field, list, cur, actName) {
  return list.map(o =>
    '<button type="button" class="opt' + (cur === o.id ? ' on' : '') + '" data-act="' + actName + '" data-field="' + field + '" data-v="' + o.id + '" aria-pressed="' + (cur === o.id) + '">' + esc(o.name) + '</button>'
  ).join('');
}

function renderAdd(sh) {
  const d = sh.draft;
  const isEdit = sh.mode === 'edit' || sh.mode === 'copy';
  const td = day();
  const todayIn = d.days.indexOf(td) >= 0;
  const err = k => d.errors && d.errors[k] ? '<p class="ferr">' + esc(d.errors[k]) + '</p>' : '';
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">' + (isEdit ? '기록 고치기' : '응모 적기') + '</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body">';

  if (sh.dup) {
    h += '<div class="dupbox"><h3>이미 적은 이벤트예요</h3><p>같은 이벤트가 있어요. 오늘 참여만 더할까요, 따로 저장할까요?</p>' +
      '<div class="row-btns"><button type="button" class="btn sm ghost" data-act="addDupJoin">오늘 참여만 더하기</button>' +
      '<button type="button" class="btn sm primary" data-act="addDupSave">따로 저장</button></div></div>';
  }

  h += '<div class="field"><label for="addTitle">이벤트 이름</label>' +
    '<input id="addTitle" class="input" type="text" value="' + esc(d.title) + '" placeholder="예: 신제품 출시 퀴즈" autocomplete="off">' + err('title') + '</div>';

  h += '<div class="field"><span class="flabel">채널</span><div class="opt-grid">' + chipOptionsHTML('channel', CH, d.channel, 'addChip') + '</div></div>';
  h += '<div class="field"><span class="flabel">종류</span><div class="opt-grid">' + chipOptionsHTML('type', TYPES, d.type, 'addChip') + '</div></div>';

  h += '<div class="field"><span class="flabel">응모</span>' +
    '<label class="checkrow"><input type="checkbox" data-change="addApplied"' + (todayIn ? ' checked' : '') + '><span class="cbx" aria-hidden="true"></span><span>오늘 응모했어요</span></label>';
  if (isEdit) {
    h += '<div class="daylist">' + (d.days.length ? d.days.map(dd =>
      '<span class="daychip">' + esc(fmtDate(dd)) + '<button type="button" data-act="addDayRemove" data-d="' + dd + '" aria-label="' + esc(fmtDate(dd)) + ' 빼기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></span>'
    ).join('') : '<span class="sec-meta">참여한 날이 없어요</span>') + '</div>' +
    '<div class="dayadd"><input id="addDayInput" class="input" type="date" aria-label="참여한 날 더하기">' +
    '<button type="button" class="btn sm ghost" data-act="addDayAdd">날짜 더하기</button></div>';
  }
  h += '</div>';

  h += '<div class="field"><label for="addAnnounce">발표일 <span class="opt-txt">(미정이면 비워 두세요)</span></label>' +
    '<input id="addAnnounce" class="input" type="date" value="' + esc(d.announceOn || '') + '">' + err('announceOn') + '</div>';

  h += '<button type="button" class="more-btn" data-act="addToggleMore" aria-expanded="' + (d.moreOpen ? 'true' : 'false') + '">' +
    (d.moreOpen ? '접기' : '더 적기') +
    '<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-' + (d.moreOpen ? 'up' : 'down') + '"></use></svg></button>';

  if (d.moreOpen) {
    h += '<div class="field"><label for="addClose">응모 마감</label><input id="addClose" class="input" type="date" value="' + esc(d.closeOn || '') + '"></div>';
    h += '<div class="field"><label for="addWinners">당첨 인원 <span class="opt-txt">(선택)</span></label>' +
      '<div class="inline-input" style="width:100%"><input id="addWinners" class="input" type="text" inputmode="numeric" value="' + esc(d.winners || '') + '" placeholder="예: 100" autocomplete="off" style="flex:1;text-align:right">명</div>' + err('winners') + '</div>';
    if (S.labels.length > 1) {
      h += '<div class="field"><label for="addLabel">기록 라벨</label><div class="select-wrap">' +
        '<select id="addLabel" class="input">' + S.labels.map(l => '<option value="' + esc(l) + '"' + (d.label === l ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>' +
        '<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-down"></use></svg></div></div>';
    }
    h += '<div class="field"><label for="addLink">링크</label>' +
      '<input id="addLink" class="input" type="url" inputmode="url" value="' + esc(d.link) + '" placeholder="https://" autocomplete="off">' + err('link') + '</div>';
    h += '<div class="field"><label for="addMemo">메모</label>' +
      '<textarea id="addMemo" class="input" rows="3" placeholder="메모 (선택)">' + esc(d.memo) + '</textarea>' + err('memo') + '</div>';
  }

  h += '</div>' +
    '<div class="sheet-foot"><button type="button" class="btn primary block" data-act="addSave">' + (sh.mode === 'edit' ? '고치기 저장' : '저장') + '</button></div>' +
  '</div>';
  return h;
}

function syncAddDraft() {
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  const d = sh.draft;
  const g = id => document.getElementById(id);
  if (g('addTitle')) d.title = g('addTitle').value;
  if (g('addAnnounce')) d.announceOn = g('addAnnounce').value || null;
  if (g('addClose')) d.closeOn = g('addClose').value || null;
  if (g('addLink')) d.link = g('addLink').value;
  if (g('addMemo')) d.memo = g('addMemo').value;
  if (g('addLabel')) d.label = g('addLabel').value;
  if (g('addWinners')) d.winners = String(g('addWinners').value).replace(/[^0-9]/g, '');
}

function saveAddForm(dupDismiss) {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  const d = sh.draft;
  const errors = {};
  d.title = String(d.title || '').trim();
  if (!d.title) errors.title = '이벤트 이름을 적어 주세요.';
  checkPII(d.title, 'title', errors);
  checkPII(d.link, 'link', errors);
  checkPII(d.memo, 'memo', errors);

  const linkCheck = normalizeLinkInput(d.link);
  const link = linkCheck.value;
  if (!linkCheck.ok && !errors.link) errors.link = 'http:// 또는 https://로 시작하는 주소를 넣어 주세요.';

  const announceOn = (d.announceOn && validDateStr(d.announceOn)) ? d.announceOn : null;
  if (d.announceOn && !validDateStr(d.announceOn)) errors.announceOn = '발표일을 다시 확인해 주세요.';
  const closeOn = (d.closeOn && validDateStr(d.closeOn)) ? d.closeOn : null;

  const days = Array.from(new Set((d.days || []).filter(validDateStr))).sort();
  if (announceOn && days.length) {
    const earliest = days[0];
    if (announceOn < earliest) errors.announceOn = '발표일이 응모일(' + fmtDate(earliest) + ')보다 빠를 수 없어요.';
  }
  d.errors = errors;
  if (Object.keys(errors).length) { renderSheets(); return; }

  if ((sh.mode === 'new' || sh.mode === 'copy') && !dupDismiss && sh.mode === 'new') {
    const ex = S.items.find(it => sameEventData(it.e, { title: d.title, channel: d.channel, link: link }));
    if (ex) { sh.dup = ex.id; renderSheets(); return; }
  }

  const now = nowMinutes();
  const label = d.label || S.labels[0] || '나';
  const memo = String(d.memo || '').trim();
  const wDigits = digitsOf(d.winners);
  const wNum = wDigits ? Number(wDigits) : null;
  const winners = (wNum != null && isFinite(wNum) && wNum > 0) ? Math.round(wNum) : null;

  if (sh.mode === 'edit') {
    const item = findActive(sh.id);
    if (!item) { closeSheet(); return; }
    const before = EungmoCards.numbers().total; // 저장하기 전 누적 건수 (도장 판정용)
    const snap = mergeSnaps(snapshot(['ev:e:' + item.id]), snapshot(['ev:set:ui']));
    const e = Object.assign({}, item.e, { title: d.title, channel: d.channel, type: d.type, days, closeOn, announceOn, link, label, memo, winners, by: (item.e.by === 'assistant' ? 'assistant' : 'user'), at: now });
    lsSet('ev:e:' + item.id, e);
    updateLastChannel(d.channel);
    closeSheet(); reload(); render();
    showToast('기록을 고쳤어요', makeUndo(snap));
    EungmoCards.openTier(before); // 50, 100, 500, 1,000건을 넘긴 순간에만 창이 열린다
    return;
  }

  // new / copy
  const priorReal = S.realCount;
  const wasSampleScreen = priorReal === 0 && !S.meta.sampleOff; // 예시 화면에서는 도장 창을 부르지 않는다
  const before = EungmoCards.numbers().total; // 저장하기 전 누적 건수 (도장 판정용)
  const id = freshId();
  const snap = mergeSnaps(snapshot(pickKeys(id)), snapshot(['ev:set:ui']));
  const e = { title: d.title, channel: d.channel, type: d.type, days, closeOn, announceOn, link, label, memo, winners, by: 'user', at: now };
  lsSet('ev:e:' + id, e);
  if (sh.mode === 'copy') {
    const src = findActive(sh.id);
    if (src) {
      if (src.r) lsSet('ev:r:' + id, Object.assign({}, src.r, { by: 'user', at: now }));
      if (src.u) lsSet('ev:u:' + id, Object.assign({}, src.u, { at: now }));
    }
  }
  updateLastChannel(d.channel);
  closeSheet(); reload(); render();
  showToast('기록을 저장했어요', makeUndo(snap));
  maybeGoalSheet(priorReal);
  if (!wasSampleScreen) EungmoCards.openTier(before); // 50, 100, 500, 1,000건을 넘긴 순간에만 창이 열린다
}

function dupJoinToday() {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add' || !sh.dup) return;
  const item = S.items.find(x => x.id === sh.dup);
  if (!item) { closeSheet(); return; }
  const t = day();
  if (item.e.days.indexOf(t) >= 0) { closeSheet(); showToast('오늘 참여가 이미 적혀 있어요', null); return; }
  const key = 'ev:e:' + item.id;
  const snap = snapshot([key]);
  const e = Object.assign({}, item.e, { days: [...item.e.days, t].sort(), at: nowMinutes(), by: 'user' });
  lsSet(key, e);
  closeSheet(); reload(); render();
  showToast('오늘 참여를 더했어요', makeUndo(snap));
}

function addChip(field, v) {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  if (field === 'channel' && CH_IDS.includes(v)) sh.draft.channel = v;
  if (field === 'type' && TYPE_IDS.includes(v)) sh.draft.type = v;
  renderSheets();
}
function toggleMore() {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  sh.draft.moreOpen = !sh.draft.moreOpen;
  renderSheets();
}
function addDayRemove(d) {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  sh.draft.days = sh.draft.days.filter(x => x !== d);
  renderSheets();
}
function addDayAdd() {
  syncAddDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'add') return;
  const inp = document.getElementById('addDayInput');
  const v = inp ? inp.value : '';
  if (!validDateStr(v)) return;
  if (sh.draft.days.indexOf(v) < 0) sh.draft.days = [...sh.draft.days, v].sort();
  renderSheets();
}

/* ---------- 상세 ---------- */
function openDetail(id) {
  const x = findActive(id);
  if (!x) return;
  openSheet({ type: 'detail', id });
}
function openEditFromDetail(id) {
  const x = findActive(id);
  if (!x) return;
  closeSheet();
  openSheetAdd(x.isSample ? 'copy' : 'edit', x);
}
function openDeleteConfirm(id) {
  const x = findActive(id);
  if (!x) return;
  if (x.isSample) {
    openSheet({
      type: 'confirm', title: '예시 기록을 지울까요?', desc: '이 예시를 이번 화면에서 숨겨요. 실제로 적은 기록은 그대로 있어요.',
      confirmLabel: '지우기', onYes: function () {
        closeAllSheets();
        hiddenSamples.add(id);
        buildActive();
        render();
        showToast('예시 기록을 지웠어요', function () { hiddenSamples.delete(id); hideToast(); reload(); render(); });
      }
    });
    return;
  }
  openSheet({
    type: 'confirm', title: '기록을 삭제할까요?',
    desc: "'" + x.e.title + "' 기록과 결과·진행 내용이 함께 사라져요.",
    confirmLabel: '삭제',
    onYes: function () {
      const snap = snapshot(pickKeys(id));
      pickKeys(id).forEach(lsDel);
      closeAllSheets();
      reload(); render();
      showToast('기록을 지웠어요', makeUndo(snap));
    }
  });
}

function drow(label, valueHTML, cls) {
  return '<div class="drow"><span class="dk">' + esc(label) + '</span><span class="dv' + (cls ? ' ' + cls : '') + '">' + valueHTML + '</span></div>';
}

function renderDetail(sh) {
  const x = findActive(sh.id);
  if (!x) return '';
  const e = x.e, r = x.r, u = x.u;
  const t = day();
  const s = stage(e, r, t);
  const labelsOn = S.labels.length > 1;
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">' + esc(e.title) + '</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body">';

  h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:2px 0 8px">' +
    '<span class="st-badge' + (s === 'won' ? ' won' : (s === 'overdue' || s === 'check' ? ' urgent' : '')) + '">' + esc(STATUS_NAME[s] || s) + '</span>' +
    '<span class="sec-meta">' + esc(CH_NAME[e.channel] || e.channel) + ' · ' + esc(TYPE_NAME[e.type] || e.type) + '</span></div>';

  h += drow('응모일', e.days.length ? esc(e.days.map(fmtDate).join(', ')) : '아직 응모 전');
  h += drow('제출', byTagHTML(e) + ' ' + esc(submitterName(e)));
  h += drow('발표일', e.announceOn ? esc(fmtDate(e.announceOn)) : '미정');
  h += drow('응모 마감', e.closeOn ? esc(fmtDate(e.closeOn)) : '—');
  if (winnersOf(e) != null) h += drow('당첨 인원', esc(fmtNum(winnersOf(e)) + '명'));
  if (labelsOn) h += drow('기록 라벨', esc(getLabel(e)));
  const href = safeHref(e.link);
  if (href) {
    h += drow('링크', '<a class="dlink" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(e.link) + '</a> ' +
      '<button type="button" class="btn sm ghost" data-act="copyLink" data-id="' + esc(x.id) + '">링크 복사</button>');
  } else {
    h += drow('링크', '—');
  }
  if (e.memo) h += drow('메모', esc(e.memo), 'memo');

  if (r) {
    h += '<div class="sh-sub">결과' + (r.confirmed ? '' : ' · 확인 전') + '</div>';
    h += drow('결과', r.outcome === 'won' ? '당첨' : '낙첨', r.outcome === 'won' ? 'won' : '');
    if (r.prize) h += drow('경품', esc(r.prize));
    if (r.kind) h += drow('종류', esc(KIND_NAME[r.kind] || r.kind));
    if (r.outcome === 'won') {
      h += drow('금액', r.amount == null ? '금액 미확인' : esc(fmtWon(r.amount)));
      if (r.tax && r.tax > 0) h += drow('제세공과금', esc(fmtWon(r.tax)));
      if (r.claimBy) h += drow('수령 기한', esc(fmtDate(r.claimBy)));
      if (r.expiresOn) h += drow('쿠폰 만료', esc(fmtDate(r.expiresOn)));
      if (r.reviewDue) h += drow('리뷰 마감', esc(fmtDate(r.reviewDue)));
    }
    if (r.decidedOn) h += drow('결과 확정일', esc(fmtDate(r.decidedOn)));
    const evHref = safeHref(r.evidence);
    if (evHref) {
      h += drow('근거', '<a class="dlink" href="' + esc(evHref) + '" target="_blank" rel="noopener">' + esc(r.evidence) + '</a> ' +
        '<button type="button" class="btn sm ghost" data-act="copyEvidence" data-id="' + esc(x.id) + '">복사</button>');
    }
  }

  if (r && r.outcome === 'won' && r.confirmed) {
    const ws = winStep(r, u, t);
    h += '<div class="sh-sub">진행' + (ws === 'done' ? ' · 완료' : ws === 'expired' ? ' · 만료' : '') + '</div>';
    h += drow('받은 날', u && u.receivedOn ? esc(fmtDate(u.receivedOn)) : '—');
    if (r.kind === 'coupon') h += drow('쓴 날', u && u.usedOn ? esc(fmtDate(u.usedOn)) : '—');
    if (r.reviewDue) h += drow('리뷰 쓴 날', u && u.reviewedOn ? esc(fmtDate(u.reviewedOn)) : '—');
    if (e.type === 'trial') h += drow('협찬 표시', isDisclosed(x) ? '확인했어요' : '확인 전');
  }

  if (x.isSample) h += '<p class="sheet-note">예시 기록이에요. 수정하거나 완료하면 내 기록으로 저장돼요.</p>';

  h += '</div>' +
    '<div class="sheet-foot">' +
      '<button type="button" class="btn block" data-act="detailEdit" data-id="' + esc(x.id) + '">수정</button>' +
      '<button type="button" class="btn ghost" data-act="detailDelete" data-id="' + esc(x.id) + '">삭제</button>' +
    '</div></div>';
  return h;
}

/* ---------- 당첨 확정 ---------- */
function openWinSheet(id) {
  const x = findActive(id);
  if (!x) return;
  const r = x.r || {};
  let kind = r.kind || (x.e.type === 'trial' ? 'parcel' : 'coupon');
  if (!KIND_IDS.includes(kind)) kind = 'coupon';
  const draft = {
    prize: r.prize || '',
    kind: kind,
    amountText: r.amount != null ? String(r.amount) : '',
    taxText: (r.tax != null && r.tax > 0) ? String(r.tax) : '',
    taxTouched: (r.tax != null && r.tax > 0),
    dates: { claimBy: r.claimBy || '', expiresOn: r.expiresOn || '', reviewDue: r.reviewDue || '' },
    errors: {}
  };
  openSheet({ type: 'win', id: id, draft: draft, saving: false });
}

function syncWinDraft() {
  const sh = topSheet();
  if (!sh || sh.type !== 'win') return;
  const d = sh.draft;
  const g = id => document.getElementById(id);
  if (g('winPrize')) d.prize = g('winPrize').value;
  if (g('winAmount')) d.amountText = String(g('winAmount').value).replace(/[^0-9]/g, '');
  if (g('winTax')) d.taxText = String(g('winTax').value).replace(/[^0-9]/g, '');
  const item = findActive(sh.id);
  if (item) {
    const f = deadlineFieldFor(item.e.type, d.kind);
    if (g('winDeadline')) d.dates[f.key] = g('winDeadline').value || '';
  }
}

function winKind(v) {
  syncWinDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'win') return;
  if (KIND_IDS.includes(v)) sh.draft.kind = v;
  sh.draft.errors = {};
  renderSheets();
}

function renderWin(sh) {
  const x = findActive(sh.id);
  if (!x) return '';
  const d = sh.draft;
  const f = deadlineFieldFor(x.e.type, d.kind);
  const amountNum = d.amountText ? Number(d.amountText) : null;
  const showTax = amountNum != null && amountNum > 50000;
  const err = k => d.errors && d.errors[k] ? '<p class="ferr">' + esc(d.errors[k]) + '</p>' : '';
  const taxVal = d.taxTouched ? d.taxText : (showTax ? String(Math.round(amountNum * 0.22)) : '');
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">당첨 확정</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:2px">' +
      '<div class="trow-main"><div class="trow-title">' + esc(x.e.title) + '</div>' +
      '<div class="trow-sub">' + esc(CH_NAME[x.e.channel] || x.e.channel) + ' · ' + esc(TYPE_NAME[x.e.type] || x.e.type) + '</div></div>' +
      '<div class="stamp" id="winStamp" aria-hidden="true"><span>당첨</span></div>' +
    '</div>';

  h += '<div class="field"><label for="winPrize">경품</label>' +
    '<input id="winPrize" class="input" type="text" value="' + esc(d.prize) + '" placeholder="예: 커피 모바일 쿠폰" autocomplete="off">' + err('prize') + '</div>';

  h += '<div class="field"><span class="flabel">종류</span><div class="opt-grid win-kinds">' +
    KINDS.map(k => '<button type="button" class="opt' + (d.kind === k.id ? ' on' : '') + '" data-act="winKind" data-v="' + k.id + '" aria-pressed="' + (d.kind === k.id) + '">' + esc(k.name) + '</button>').join('') +
    '</div></div>';

  h += '<div class="field"><label for="winAmount">금액 <span class="opt-txt">(모르면 비워 두세요)</span></label>' +
    '<div class="inline-input" style="width:100%"><input id="winAmount" class="input" type="text" inputmode="numeric" value="' + esc(d.amountText) + '" placeholder="금액 미확인" autocomplete="off" style="flex:1;text-align:right">원</div>' + err('amount') + '</div>';

  h += '<div class="field"><label for="winDeadline">' + esc(f.label) + ' <span class="opt-txt">(선택)</span></label>' +
    '<input id="winDeadline" class="input" type="date" value="' + esc(d.dates[f.key] || '') + '"></div>';

  h += '<div class="field" id="winTaxField"' + (showTax ? '' : ' hidden') + '>' +
    '<label for="winTax">제세공과금 <span class="opt-txt">(22% 제안)</span></label>' +
    '<div class="inline-input" style="width:100%"><input id="winTax" class="input" type="text" inputmode="numeric" value="' + esc(taxVal) + '" autocomplete="off" style="flex:1;text-align:right">원</div>' +
    '<p class="sec-note" style="margin:2px 0 0">건별 5만 원을 넘으면 22%로 계산한 제안이에요. 주최사가 대신 내기도 하니 고칠 수 있어요. 이 숫자는 계산 보조이며 세무 안내가 아니에요.</p>' +
    '</div>';

  h += '</div>' +
    '<div class="sheet-foot"><button type="button" class="btn primary block" data-act="winSave">당첨으로 적기</button></div>' +
  '</div>';
  return h;
}

function winAmountInput(t) {
  const sh = topSheet();
  if (!sh || sh.type !== 'win') return;
  let raw = String(t.value || '').replace(/[^0-9]/g, '');
  if (raw !== t.value) t.value = raw;
  sh.draft.amountText = raw;
  const num = raw ? Number(raw) : null;
  const showTax = num != null && num > 50000;
  const taxField = document.getElementById('winTaxField');
  const taxInput = document.getElementById('winTax');
  if (taxField) taxField.hidden = !showTax;
  if (showTax && !sh.draft.taxTouched) {
    const sug = String(Math.round(num * 0.22));
    sh.draft.taxText = sug;
    if (taxInput) taxInput.value = sug;
  }
}
function winTaxInput(t) {
  const sh = topSheet();
  if (!sh || sh.type !== 'win') return;
  let raw = String(t.value || '').replace(/[^0-9]/g, '');
  if (raw !== t.value) t.value = raw;
  sh.draft.taxText = raw;
  sh.draft.taxTouched = true;
}

function winSave() {
  syncWinDraft();
  const sh = topSheet();
  if (!sh || sh.type !== 'win' || sh.saving) return;
  const x = findActive(sh.id);
  if (!x) { closeSheet(); return; }
  const d = sh.draft;
  const errors = {};
  d.prize = String(d.prize || '').trim();
  if (!d.prize) errors.prize = '경품 이름을 적어 주세요.';
  checkPII(d.prize, 'prize', errors);
  const amount = d.amountText ? Number(d.amountText) : null;
  if (amount != null && (!isFinite(amount) || amount < 0)) errors.amount = '금액은 숫자로 적어 주세요.';
  d.errors = errors;
  if (Object.keys(errors).length) { renderSheets(); return; }

  const f = deadlineFieldFor(x.e.type, d.kind);
  const dl = d.dates[f.key] ? d.dates[f.key] : null;

  // 도장 내려찍기 (280ms) 후 반영
  const stampEl = document.getElementById('winStamp');
  const prevAll = x.isSample ? 0 : metrics(S.active).total;
  const prevMonth = x.isSample ? 0 : monthAmount(S.active, day());
  sh.saving = true;
  if (stampEl) stampEl.classList.add('slam');

  const commit = function () {
    const cur = findActive(sh.id);
    if (!cur) { closeSheet(); return; }
    const b = beginMutate(cur);
    const oldR = b.r || {};
    let tax = 0;
    if (amount != null && amount > 50000) {
      const tv = d.taxTouched ? Number(d.taxText || 0) : Math.round(amount * 0.22);
      tax = (isFinite(tv) && tv > 0) ? Math.round(tv) : 0;
    }
    const r = {
      outcome: 'won', decidedOn: day(), confirmed: true,
      prize: d.prize, kind: d.kind, amount: amount, tax: tax,
      claimBy: f.key === 'claimBy' ? dl : (oldR.claimBy ?? null),
      expiresOn: f.key === 'expiresOn' ? dl : (oldR.expiresOn ?? null),
      reviewDue: f.key === 'reviewDue' ? dl : (oldR.reviewDue ?? null),
      evidence: oldR.evidence || '',
      by: 'user', at: nowMinutes()
    };
    lsSet('ev:r:' + b.id, r);
    ui.rollup = { all: prevAll, month: prevMonth };
    // 확정 시트 닫기 (그 위에 다른 시트가 없도록)
    if (ui.sheets.length && ui.sheets[ui.sheets.length - 1] === sh) ui.sheets.pop();
    reload(); render();
    showToast('당첨으로 적었어요', makeUndo(b.snap), { label: '당첨 영수증 만들기', fn: function () { EungmoCards.openWin(b.id); } });
  };
  if (reduceMotion()) commit(); else setTimeout(commit, 280);
}

/* ---------- 금액 내역 ---------- */
function renderAmounts(sh) {
  const t = day();
  const m = metrics(S.active, t);
  const won = S.active.filter(x => stage(x.e, x.r, t) === 'won');
  const taxSum = won.reduce((a, x) => a + (x.r.tax ?? 0), 0);
  const expired = won.filter(x => winStep(x.r, x.u, t) === 'expired');
  const expSum = expired.reduce((a, x) => a + (x.r.amount ?? 0), 0);
  const unknownList = won.filter(x => x.r.amount == null);
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">금액 내역</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><p class="set-desc">확정된 당첨 기록을 모두 더한 금액이에요.</p>' +
    '<div class="amt-sum">' +
      '<div class="amt-row"><span>확정 당첨 금액</span><b>' + fmtWon(m.total) + '</b></div>' +
      '<div class="amt-row"><span>제세공과금</span><b>−' + fmtWon(taxSum) + '</b></div>' +
      '<div class="amt-row big"><span>실수령</span><b>' + fmtWon(m.net) + '</b></div>' +
      '<div class="amt-row sub"><span>만료로 못 쓴 금액</span><b>' + fmtWon(expSum) + '</b></div>' +
    '</div>' +
    '<div class="sec-head" style="margin-top:18px" id="amtUnknown"><h2 class="sec-title">금액 미확인 목록</h2><span class="sec-meta">' + unknownList.length + '건</span></div>';
  if (unknownList.length) {
    h += '<div class="ledger">' + unknownList.map(x =>
      '<button type="button" class="lrow" data-act="detail" data-id="' + esc(x.id) + '">' +
        '<span class="l-main"><span class="l-title">' + esc(x.r.prize || '경품') + '</span>' +
        '<span class="l-sub">' + esc(x.e.title) + (x.r.decidedOn ? ' · ' + esc(fmtDate(x.r.decidedOn)) : '') + '</span></span>' +
        '<span class="l-right"><span class="l-amt none">금액 미확인</span></span></button>'
    ).join('') + '</div>';
  } else {
    h += '<p class="set-desc">금액을 모르는 당첨은 없어요.</p>';
  }
  h += '</div></div>';
  return h;
}

/* ---------- 필터 옵션 ---------- */
function filterTitle(f) {
  if (f === 'channel') return '채널';
  if (f === 'status') return '상태';
  if (f === 'period') return '기간';
  if (f === 'label') return '기록 라벨';
  if (f === 'by') return '제출 주체';
  return '고르기';
}
function filterOptions(f) {
  if (f === 'channel') return [{ v: '', label: '전체' }].concat(CH.map(c => ({ v: c.id, label: c.name })));
  if (f === 'status') return STATUS_OPTS;
  if (f === 'period') return PERIOD_OPTS;
  if (f === 'by') return [{ v: '', label: '전체' }, { v: 'user', label: '직접 제출' }, { v: 'assistant', label: '피클 제출' }];
  if (f === 'label') return [{ v: '', label: '전체' }].concat(S.labels.map(l => ({ v: l, label: l })));
  return [];
}
function renderFilterOpt(sh) {
  const opts = filterOptions(sh.f);
  const cur = ui.filters[sh.f] || '';
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">' + esc(filterTitle(sh.f)) + '</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><div class="opt-list">';
  opts.forEach(o => {
    const on = cur === o.v;
    h += '<button type="button" class="opt-row' + (on ? ' on' : '') + '" data-act="pickFilter" data-f="' + sh.f + '" data-v="' + esc(o.v) + '">' +
      '<span>' + esc(o.label) + '</span>' + (on ? '<svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg>' : '') + '</button>';
  });
  h += '</div></div></div>';
  return h;
}

/* ---------- 확인 / 발표일 / 목표 ---------- */
function renderConfirm(sh) {
  let h = '<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">' + esc(sh.title) + '</h2>' +
    '<button type="button" class="sheet-x" data-act="confirmNo" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><p class="confirm-desc">' + esc(sh.desc || '') + '</p>' + (sh.extraHTML || '') + '</div>' +
    '<div class="sheet-foot">' +
      (sh.extraBtn || '') +
      '<button type="button" class="btn ghost" data-act="confirmNo">취소</button>' +
      '<button type="button" class="btn primary block" data-act="confirmYes">' + esc(sh.confirmLabel || '확인') + '</button>' +
    '</div></div>';
  return h;
}

function openQuickDate(id) {
  const x = findActive(id);
  if (!x) return;
  openSheet({ type: 'quick', id: id, value: x.e.announceOn || '', error: null });
}
function renderQuick(sh) {
  const x = findActive(sh.id);
  if (!x) return '';
  return '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">발표일 바꾸기</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><p class="set-desc">' + esc(x.e.title) + '</p>' +
    '<div class="field"><label for="quickDateInput">발표일 <span class="opt-txt">(비우면 미정)</span></label>' +
    '<input id="quickDateInput" class="input" type="date" value="' + esc(sh.value || '') + '">' +
    (sh.error ? '<p class="ferr">' + esc(sh.error) + '</p>' : '') + '</div>' +
    (x.isSample ? '<p class="sheet-note">예시 기록이에요. 저장하면 내 기록이 돼요.</p>' : '') +
    '</div><div class="sheet-foot"><button type="button" class="btn primary block" data-act="quickSave">저장</button></div></div>';
}
function quickSave() {
  const sh = topSheet();
  if (!sh || sh.type !== 'quick') return;
  const x = findActive(sh.id);
  if (!x) { closeSheet(); return; }
  const inp = document.getElementById('quickDateInput');
  const v = inp ? (inp.value || null) : null;
  if (v && !validDateStr(v)) return;
  const days = x.e.days.slice().sort();
  if (v && days.length && v < days[0]) {
    sh.value = v;
    sh.error = '발표일이 응모일(' + fmtDate(days[0]) + ')보다 빠를 수 없어요.';
    renderSheets();
    return;
  }
  const b = beginMutate(x);
  const e = Object.assign({}, b.e, { announceOn: v || null, at: nowMinutes(), by: (b.e.by === 'assistant' ? 'assistant' : 'user') });
  lsSet('ev:e:' + b.id, e);
  closeSheet(); reload(); render();
  showToast('발표일을 바꿨어요', makeUndo(b.snap));
}
