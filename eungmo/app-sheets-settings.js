'use strict';

function maybeGoalSheet(priorReal) {
  if (priorReal !== 0 || S.meta.goalAsked) return;
  openSheet({
    type: 'goal',
    draft: {
      perDay: S.goal.perDay || 3,
      perMonth: S.goal.perMonth ? String(S.goal.perMonth) : '',
      amtOn: S.goal.amountPerMonth != null,
      amountPerMonth: S.goal.amountPerMonth != null ? String(S.goal.amountPerMonth) : '',
      channels: S.find.channels.slice()
    }
  });
}
function renderGoal(sh) {
  const d = sh.draft;
  let h = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">목표와 관심 채널을 정해 볼까요?</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><p class="set-desc">처음 한 번만 여쭤봐요. 나중에 설정에서 바꿀 수 있어요.</p>' +
    '<div class="frow"><label for="goalPerDay">하루 응모 목표</label><span class="inline-input"><input id="goalPerDay" class="input num" type="text" inputmode="numeric" value="' + esc(d.perDay) + '" data-change="goalDraft"> 건</span></div>' +
    '<div class="frow"><label for="goalPerMonth">월 응모 목표</label><span class="inline-input"><input id="goalPerMonth" class="input num" type="text" inputmode="numeric" value="' + esc(d.perMonth) + '" placeholder="없음" data-change="goalDraft"> 건</span></div>' +
    '<div class="frow"><label for="goalAmtOn">월 당첨 금액 목표</label><label class="switch"><input id="goalAmtOn" type="checkbox" data-change="goalDraftToggle"' + (d.amtOn ? ' checked' : '') + '><span class="switch-t"></span></label></div>' +
    '<div class="frow"><label for="goalAmt">목표 금액</label><span class="inline-input"><input id="goalAmt" class="input num" type="text" inputmode="numeric" value="' + esc(d.amountPerMonth) + '" placeholder="100000" data-change="goalDraft"' + (d.amtOn ? '' : ' disabled') + '> 원</span></div>' +
    '<div class="fset"><span class="flabel">관심 채널</span><div class="opt-grid">' +
      CH.map(c => '<button type="button" class="opt' + (d.channels.indexOf(c.id) >= 0 ? ' on' : '') + '" data-act="goalChannel" data-v="' + c.id + '" aria-pressed="' + (d.channels.indexOf(c.id) >= 0) + '">' + esc(c.name) + '</button>').join('') +
    '</div></div>' +
    '</div><div class="sheet-foot"><button type="button" class="btn ghost" data-act="goalSkip">건너뛰기</button>' +
    '<button type="button" class="btn primary block" data-act="goalSave">저장</button></div></div>';
  return h;
}
function syncGoalDraft() {
  const sh = topSheet();
  if (!sh || sh.type !== 'goal') return;
  const d = sh.draft;
  const g = id => document.getElementById(id);
  if (g('goalPerDay')) d.perDay = g('goalPerDay').value;
  if (g('goalPerMonth')) d.perMonth = g('goalPerMonth').value;
  if (g('goalAmt')) d.amountPerMonth = g('goalAmt').value;
  if (g('goalAmtOn')) d.amtOn = g('goalAmtOn').checked;
}
function goalChannel(v) {
  const sh = topSheet();
  if (!sh || sh.type !== 'goal') return;
  syncGoalDraft();
  const d = sh.draft;
  if (d.channels.indexOf(v) >= 0) d.channels = d.channels.filter(x => x !== v);
  else d.channels = [...d.channels, v];
  renderSheets();
}
function goalSave() {
  const sh = topSheet();
  if (!sh || sh.type !== 'goal') return;
  syncGoalDraft();
  const d = sh.draft;
  const perDay = Number(digitsOf(d.perDay)) || 3;
  const pmRaw = digitsOf(d.perMonth);
  const perMonth = pmRaw ? Number(pmRaw) : null;
  const amtRaw = digitsOf(d.amountPerMonth);
  const amountPerMonth = (d.amtOn && amtRaw) ? Number(amtRaw) : null;
  patchGoal({ perDay: perDay, perMonth: perMonth, amountPerMonth: amountPerMonth });
  patchFind({ channels: d.channels.slice() });
  saveMeta({ goalAsked: true });
  closeSheet(); reload(); render();
  showToast('목표를 저장했어요', null);
}
function goalSkip() {
  saveMeta({ goalAsked: true });
  closeSheet(); render();
}

/* ---------- 설정 ---------- */
function renderSettings(sh) {
  const g = S.goal, f = S.find;
  let h = '<div class="sheet full" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><button type="button" class="sheet-x" data-act="closeSheet" aria-label="설정 닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-arrow-left"></use></svg></button>' +
    '<h2 id="sheetTitle">설정</h2><span style="width:44px;flex:none"></span></div>' +
    '<div class="sheet-body">';

  // 목표
  h += '<section class="set-sec"><h3>목표</h3>' +
    '<p class="set-desc">하루 응모 목표는 오늘 지표에, 월 목표는 Hero 카드 진행률에 쓰여요. 당첨 금액은 노력으로 조절하기 어려워서 목표를 켰을 때만 보여 드려요.</p>' +
    '<div class="frow"><label for="setPerDay">하루 응모</label><span class="inline-input"><input id="setPerDay" class="input num" type="text" inputmode="numeric" value="' + esc(g.perDay || 3) + '" data-change="goalPerDay"> 건</span></div>' +
    '<div class="frow"><label for="setPerMonth">월 응모</label><span class="inline-input"><input id="setPerMonth" class="input num" type="text" inputmode="numeric" value="' + esc(g.perMonth == null ? '' : g.perMonth) + '" placeholder="없음" data-change="goalPerMonth"> 건</span></div>' +
    '<div class="frow"><label for="setAmtOn">월 당첨 금액 목표</label><label class="switch"><input id="setAmtOn" type="checkbox" data-change="goalAmtToggle"' + (g.amountPerMonth != null ? ' checked' : '') + '><span class="switch-t"></span></label></div>' +
    '<div class="frow"><label for="setAmt">목표 금액</label><span class="inline-input"><input id="setAmt" class="input num" type="text" inputmode="numeric" value="' + esc(g.amountPerMonth == null ? '' : g.amountPerMonth) + '" placeholder="100000" data-change="goalAmt"' + (g.amountPerMonth == null ? ' disabled' : '') + '> 원</span></div>' +
  '</section>';

  // 찾기 조건
  h += '<section class="set-sec"><h3>찾기 조건</h3><p class="set-desc">피클이 이벤트를 찾을 때 읽어요.</p>' +
    '<div class="fset"><span class="flabel">관심 채널</span><div class="opt-grid">' +
      CH.map(c => '<button type="button" class="opt' + (f.channels.indexOf(c.id) >= 0 ? ' on' : '') + '" data-act="findChip" data-group="channels" data-v="' + c.id + '" aria-pressed="' + (f.channels.indexOf(c.id) >= 0) + '">' + esc(c.name) + '</button>').join('') +
    '</div></div>' +
    '<div class="fset"><span class="flabel">원하는 경품</span><div class="opt-grid">' +
      KINDS.map(k => '<button type="button" class="opt' + (f.want.indexOf(k.id) >= 0 ? ' on' : '') + '" data-act="findChip" data-group="want" data-v="' + k.id + '" aria-pressed="' + (f.want.indexOf(k.id) >= 0) + '">' + esc(k.name) + '</button>').join('') +
    '</div></div>' +
    '<div class="fset"><span class="flabel">제외할 경품</span><div class="opt-grid">' +
      KINDS.map(k => '<button type="button" class="opt' + (f.skip.indexOf(k.id) >= 0 ? ' on' : '') + '" data-act="findChip" data-group="skip" data-v="' + k.id + '" aria-pressed="' + (f.skip.indexOf(k.id) >= 0) + '">' + esc(k.name) + '</button>').join('') +
    '</div></div>' +
  '</section>';

  // 매일 알림
  h += '<section class="set-sec"><h3>매일 알림</h3>' +
    '<p class="set-desc">매일 부탁해 두면 피클이 확인해 알려 줘요.</p>' +
    askCardHTML('daily1530', 'flag', '매일 15시 30분 발표 확인', '발표일이 지난 응모의 결과를 공식 발표 페이지에서 확인해 알려 줘요. 없으면 보내지 않아요.') +
    askCardHTML('daily2045', 'megaphone', '매일 20시 45분 응모할 것', '내가 직접 응모할 것을 15분 분량으로 골라 알려 줘요. 대신 응모하지 않아요.') +
    '<p class="sec-note">알림은 피클의 \'예약한 작업\'이 보내요. 보낼 때마다 하루 사용량을 쓰고, 그날 사용량을 다 쓰면 새벽 4시까지 건너뛰어요.</p>' +
  '</section>';

  // 기록 라벨
  h += '<section class="set-sec"><h3>기록 라벨</h3>' +
    '<p class="set-desc">\'나\', \'가족\'처럼 이름만 정해요. 라벨이 1개면 기록 화면에 나오지 않아요.</p>' +
    '<div class="label-list">' + S.labels.map((l, i) =>
      '<div class="label-row"><input class="input" type="text" value="' + esc(l) + '" data-change="labelInput" data-i="' + i + '" aria-label="라벨 ' + (i + 1) + '">' +
      (S.labels.length > 1 ? '<button type="button" class="icon-btn" data-act="labelDelete" data-i="' + i + '" aria-label="라벨 삭제"><svg class="glyph" aria-hidden="true"><use href="#glyph-trash"></use></svg></button>' : '') +
      '</div>').join('') + '</div>' +
    '<button type="button" class="btn sm ghost" data-act="labelAdd">라벨 추가</button>' +
  '</section>';

  // 화면
  h += '<section class="set-sec"><h3>화면</h3><p class="set-desc">기본은 어둡게예요.</p>' +
    '<div class="seg seg-full" role="group" aria-label="화면 테마">' +
      [['dark', '어둡게'], ['light', '밝게'], ['system', '기기 설정']].map(([v, l]) =>
        '<button type="button" class="' + (S.ui.theme === v ? 'on' : '') + '" data-act="setTheme" data-v="' + v + '" aria-pressed="' + (S.ui.theme === v) + '">' + l + '</button>'
      ).join('') +
    '</div>' +
  '</section>';

  // 백업과 복원
  const rs = sh;
  h += '<section class="set-sec"><h3>백업과 복원</h3>' +
    '<p class="set-desc">기록·결과·설정을 JSON 하나로 주고받아요. 복원 전에 추가·갱신·그대로 둘 건수를 먼저 보여 드려요.</p>' +
    '<div class="btnrow">' +
      '<button type="button" class="btn sm ghost" data-act="backupCopy">JSON 복사</button>' +
      '<a class="btn sm ghost" id="backupDl" href="#" download="eungmo-ledger-backup.json">파일 저장</a>' +
    '</div>' +
    '<textarea id="restoreText" class="input restore-ta" rows="4" placeholder="백업한 JSON을 여기에 붙여넣어 주세요" aria-label="복원할 백업 JSON">' + esc(rs.restoreText || '') + '</textarea>' +
    '<div class="btnrow">' +
      '<button type="button" class="btn sm ghost" data-act="restorePreview">복원 미리보기</button>' +
      '<label class="btn sm ghost file-btn">파일 선택<input type="file" id="restoreFile" accept=".json,application/json" data-change="restoreFile"></label>' +
    '</div>' +
    (rs.restoreError ? '<p class="ferr">' + esc(rs.restoreError) + '</p>' : '') +
    (rs.plan ? '<div class="restore-box"><div class="restore-counts">추가 <b>' + rs.plan.add + '</b>건 · 갱신 <b>' + rs.plan.update + '</b>건 · 그대로 둘 <b>' + rs.plan.skip + '</b>건</div>' +
      (rs.plan.ops.length ? '<div class="btnrow" style="margin:0"><button type="button" class="btn sm primary" data-act="restoreApply">복원 적용</button>' +
      '<button type="button" class="btn sm ghost" data-act="restoreCancel">취소</button></div>' : '<p class="set-desc" style="margin:0">새로 반영할 내용이 없어요.</p>') +
      '</div>' : '') +
  '</section>';

  // 비우기
  h += '<section class="set-sec"><h3>비우기</h3>' +
    '<p class="set-desc">예시는 저장된 기록이 아니라서 비워도 내 기록에는 영향이 없어요.</p>' +
    '<div class="btnrow">' +
      (S.meta.sampleOff
        ? '<button type="button" class="btn sm ghost" data-act="restoreSample">예시 다시 보기</button>'
        : '<button type="button" class="btn sm ghost" data-act="clearSample">예시 비우기</button>') +
      '<button type="button" class="btn sm ghost" data-act="fullReset">전체 초기화</button>' +
    '</div>' +
  '</section>';

  // 함께 쓰는 앱
  h += '<section class="set-sec"><h3>함께 쓰는 앱</h3>' +
    '<p class="set-desc">장학금과 지원금은 받을거리에서 챙겨요. 같은 사람이 만들었어요.</p>' +
    '<button type="button" class="btn sm ghost" data-act="openAsk" data-kind="badeul">받을거리 찾아보기</button>' +
  '</section>';

  h += '<p class="app-foot">응모통장 · 잊고 지낸 이벤트 응모, 얼마 벌었는지까지 한눈에<br>모든 기록은 이 기기에만 저장돼요. 이벤트 응모 기록장이지 금융 상품이 아니에요.</p>';
  h += '</div></div>';
  return h;
}

/* ---------- 피클에게 부탁하기 ---------- */
function renderAsk(sh) {
  const kind = ASK[sh.kind] ? sh.kind : 'find', info = ASK[kind];
  const sent = askSentence(kind);
  return '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">피클에게 부탁하기</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body">' +
      '<p class="ask-title">' + esc(info[0]) + '</p>' +
      '<p class="set-desc">' + esc(info[1]) + '</p>' +
      '<div class="sh-sub">채팅으로 보낼 문장</div>' +
      '<p class="ask-say">' + esc(sent) + '</p>' +
      '<div class="ask-slot" id="askSlot"></div>' +
      '<div class="btnrow"><button type="button" class="btn sm ghost" data-act="copyAsk" data-kind="' + esc(kind) + '">문장 복사</button></div>' +
      '<p class="sheet-note">눌러도 채팅으로 넘어가지 않으면 피클 앱에서 열거나, 문장을 복사해 채팅에 붙여 넣어 주세요.</p>' +
    '</div></div>';
}

/* ---------- 복사 대체 상자 ---------- */
function renderCopyFallback(sh) {
  return '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
    '<div class="sheet-head"><h2 id="sheetTitle">문구 복사</h2>' +
    '<button type="button" class="sheet-x" data-act="closeSheet" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button></div>' +
    '<div class="sheet-body"><p class="set-desc">아래 글을 길게 눌러 전체 선택한 뒤 복사해 주세요.</p>' +
    '<textarea id="copyFallbackBox" class="copybox" readonly>' + esc(sh.text) + '</textarea></div>' +
    '<div class="sheet-foot"><button type="button" class="btn primary block" data-act="closeSheet">닫기</button></div></div>';
}

/* ---------- 시트 렌더 ---------- */
function renderSheetBody(sh) {
  switch (sh.type) {
    case 'add': return renderAdd(sh);
    case 'detail': return renderDetail(sh);
    case 'win': return renderWin(sh);
    case 'amounts': return renderAmounts(sh);
    case 'filterOpt': return renderFilterOpt(sh);
    case 'confirm': return renderConfirm(sh);
    case 'quick': return renderQuick(sh);
    case 'goal': return renderGoal(sh);
    case 'settings': return renderSettings(sh);
    case 'copyFallback': return renderCopyFallback(sh);
    case 'ask': return renderAsk(sh);
  }
  return '';
}
function renderSheets() {
  const root = document.getElementById('sheetRoot');
  if (!root) return;
  if (asksBox && asksBox.parentNode) asksBox.parentNode.removeChild(asksBox); // 고정 링크 상자는 잠시 떼었다가 시트 안에 다시 놓는다
  let h = '';
  ui.sheets.forEach((sh, i) => {
    const body = renderSheetBody(sh);
    if (!body) return;
    h += '<div class="layer" style="z-index:' + (60 + i) + '">' +
      '<button type="button" class="scrim" data-act="scrimClose" aria-label="닫기" tabindex="-1"></button>' + body + '</div>';
  });
  const before = root.querySelectorAll('.sheet-body');
  const prevScroll = before.length ? before[before.length - 1].scrollTop : 0;
  root.innerHTML = h;
  const after = root.querySelectorAll('.sheet-body');
  if (after.length && prevScroll > 0) after[after.length - 1].scrollTop = prevScroll;
  const top = ui.sheets[ui.sheets.length - 1];
  if (top && top.type === 'ask' && asksBox) {
    const slot = document.getElementById('askSlot');
    const kind = ASK[top.kind] ? top.kind : 'find';
    if (slot) {
      for (const a of asksBox.children) a.hidden = a.dataset.ask !== kind; // hidden으로 하나만 보이게 한다
      asksBox.hidden = false;
      slot.appendChild(asksBox);
    }
  } else if (asksBox) { // 시트 밖에서는 숨긴 채로 문서 안에 둔다
    asksBox.hidden = true;
    document.body.appendChild(asksBox);
  }
  hydrateBackupLink();
}

function renderToast() {
  const root = document.getElementById('toast');
  if (!root) return;
  root.classList.toggle('top', ui.sheets.length > 0);
  if (!toastState.msg) { root.innerHTML = ''; return; }
  root.innerHTML = '<div class="toast-in"><span class="toast-msg">' + esc(toastState.msg) + '</span>' +
    (toastState.act || toastState.undo
      ? '<span class="toast-acts">' +
        (toastState.act ? '<button type="button" class="toast-undo" data-act="toastAction">' + esc(toastState.act.label) + '</button>' : '') +
        (toastState.undo ? '<button type="button" class="toast-undo" data-act="toastUndo">되돌리기</button>' : '') +
        '</span>'
      : '') + '</div>';
}
function showToast(msg, undoFn, action) {
  toastState.msg = msg;
  toastState.undo = undoFn || null;
  toastState.act = action || null;
  if (toastState.timer) clearTimeout(toastState.timer);
  toastState.timer = setTimeout(hideToast, 5000);
  renderToast();
}
function hideToast() {
  if (toastState.timer) { clearTimeout(toastState.timer); toastState.timer = null; }
  toastState.msg = null;
  toastState.undo = null;
  toastState.act = null;
  renderToast();
}
function doUndo() {
  const fn = toastState.undo;
  hideToast();
  if (fn) fn();
}

/* ---------- 복사 ---------- */
function copyText(text, okMsg) {
  let ok = false;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('aria-hidden', 'true');
  ta.style.position = 'fixed';
  ta.style.left = '8px';
  ta.style.bottom = '8px';
  ta.style.width = '1px';
  ta.style.height = '1px';
  ta.style.opacity = '0.01';
  ta.style.fontSize = '16px';
  document.body.appendChild(ta);
  try {
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch (e) { ok = false; }
  document.body.removeChild(ta);
  if (ok) showToast(okMsg || '복사했어요', null);
  else openSheet({ type: 'copyFallback', text: text });
}

/* ---------- 백업 ---------- */
function collectBackup() {
  const items = {};
  allKeys().forEach(k => {
    if (!k.startsWith('ev:')) return;
    try { items[k] = JSON.parse(lsGet(k)); } catch (e) {}
  });
  return { v: 1, app: 'eungmo-ledger', exportedAt: nowMinutes(), items: items };
}
function backupText() { return JSON.stringify(collectBackup(), null, 2); }
function backupDownload() {
  try {
    const blob = new Blob([backupText()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eungmo-ledger-backup-' + day() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
    showToast('백업 파일을 만들었어요', null);
  } catch (e) {
    showToast('파일을 만들지 못했어요. JSON 복사를 써 주세요.', null);
  }
}
function hydrateBackupLink() {
  const a = document.getElementById('backupDl');
  if (!a) return;
  try {
    if (lastBlobUrl) { try { URL.revokeObjectURL(lastBlobUrl); } catch (e) {} lastBlobUrl = null; }
    const blob = new Blob([backupText()], { type: 'application/json' });
    lastBlobUrl = URL.createObjectURL(blob);
    a.href = lastBlobUrl;
    a.download = 'eungmo-ledger-backup-' + day() + '.json';
  } catch (e) {}
}
function computeRestorePlan(obj) {
  let items = null;
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    if (obj.items && typeof obj.items === 'object' && !Array.isArray(obj.items)) items = obj.items;
    else items = obj;
  }
  if (!items) return null;
  const plan = { add: 0, update: 0, skip: 0, ops: [] };
  Object.keys(items).forEach(key => {
    if (!key.startsWith('ev:')) return;
    const val = items[key];
    if (key.startsWith('ev:e:') || key.startsWith('ev:r:') || key.startsWith('ev:u:')) {
      if (!val || typeof val !== 'object' || Array.isArray(val)) { plan.skip++; return; }
      const curRaw = lsGet(key);
      if (curRaw == null) { plan.add++; plan.ops.push({ key, val, mode: 'add' }); return; }
      let cur = null;
      try { cur = JSON.parse(curRaw); } catch (e) { cur = null; }
      if (!cur || typeof cur !== 'object' || Array.isArray(cur)) { plan.update++; plan.ops.push({ key, val, mode: 'update' }); return; }
      const inAt = typeof val.at === 'string' ? val.at : '';
      const curAt = typeof cur.at === 'string' ? cur.at : '';
      if (inAt > curAt) { plan.update++; plan.ops.push({ key, val, mode: 'update' }); }
      else plan.skip++;
    } else if (key.startsWith('ev:set:') || key === 'ev:meta') {
      if (val === undefined || val === null || typeof val !== 'object') { plan.skip++; return; }
      const curRaw = lsGet(key);
      const nextStr = JSON.stringify(val);
      if (curRaw == null) { plan.add++; plan.ops.push({ key, val, mode: 'add' }); }
      else if (curRaw === nextStr) plan.skip++;
      else { plan.update++; plan.ops.push({ key, val, mode: 'update' }); }
    }
  });
  return plan;
}
function restorePreviewFromText(text) {
  const sh = topSheet();
  if (!sh || sh.type !== 'settings') return;
  sh.restoreText = text;
  sh.restoreError = null;
  sh.plan = null;
  const trimmed = String(text || '').trim();
  if (!trimmed) { sh.restoreError = '복원할 백업 내용을 먼저 넣어 주세요.'; renderSheets(); return; }
  let obj = null;
  try { obj = JSON.parse(trimmed); } catch (e) { obj = null; }
  const plan = obj ? computeRestorePlan(obj) : null;
  if (!plan) { sh.restoreError = '백업 내용을 읽지 못했어요. 응모통장 백업 JSON인지 확인해 주세요.'; renderSheets(); return; }
  sh.plan = plan;
  renderSheets();
}
function restorePreview() {
  const ta = document.getElementById('restoreText');
  restorePreviewFromText(ta ? ta.value : '');
}
function restoreApply() {
  const sh = topSheet();
  if (!sh || sh.type !== 'settings' || !sh.plan || !sh.plan.ops.length) return;
  const snap = {};
  sh.plan.ops.forEach(op => { snap[op.key] = lsGet(op.key); });
  sh.plan.ops.forEach(op => lsSet(op.key, op.val));
  const info = '추가 ' + sh.plan.add + ' · 갱신 ' + sh.plan.update;
  sh.plan = null; sh.restoreText = ''; sh.restoreError = null;
  reload(); applyTheme(); renderHeader(); renderView(); renderTabbar(); renderSheets();
  showToast('복원했어요 (' + info + ')', makeUndo(snap));
}

/* ---------- 비우기 ---------- */
function openConfirmSampleClear() {
  openSheet({
    type: 'confirm', title: '예시를 비울까요?',
    desc: '예시 15건을 화면에서 숨겨요. 지금은 내가 적은 기록이 없어요.',
    confirmLabel: '예시 비우기',
    onYes: function () {
      const snap = snapshot(['ev:meta']);
      saveMeta({ sampleOff: true });
      reload(); render();
      showToast('예시를 비웠어요', makeUndo(snap));
    }
  });
}
function restoreSamples() {
  const snap = snapshot(['ev:meta']);
  saveMeta({ sampleOff: false });
  reload(); render();
  showToast('예시를 다시 보여 드려요', makeUndo(snap));
}
function openConfirmFullReset() {
  openSheet({
    type: 'confirm', title: '전체 초기화할까요?',
    desc: '모든 기록과 설정이 사라지고 처음 상태로 돌아가요. 되돌릴 수 없어요. 백업을 먼저 해 두는 걸 권해요.',
    confirmLabel: '전체 초기화',
    extraHTML: '<div class="btnrow"><button type="button" class="btn sm ghost" data-act="backupDownload">지금 백업하기</button></div>',
    onYes: function () {
      const keys = allKeys().filter(k => k.startsWith('ev:'));
      const snap = snapshot(keys);
      keys.forEach(lsDel);
      ui.sheets = []; ui.tab = 'today'; ui.recordView = 'list'; ui.filters = { channel: null, status: null, period: null, label: null, by: null }; ui.search = ''; ui.sort = 'recent'; ui.winFilter = 'all';
      reload(); applyTheme(); render();
      showToast('전체 초기화했어요', makeUndo(snap));
    }
  });
}
