'use strict';

/* ============================================================
   이벤트
   ============================================================ */
function gotoTabWithKpi(k) {
  ui.filters = { channel: null, status: null, period: null, label: null, by: null };
  ui.search = '';
  if (k === 'today') ui.filters.period = 'today';
  else if (k === 'joined') ui.filters.status = 'applied';
  else if (k === 'pending') ui.filters.status = 'pending';
  else if (k === 'won') ui.filters.status = 'won';
  ui.sort = 'recent';
  ui.recordView = 'list';
  ui.tab = 'records';
  render();
}
function applyChannelFilter(ch) {
  ui.filters = { channel: ch || null, status: null, period: null, label: null, by: null };
  ui.search = ''; ui.recordView = 'list'; ui.sort = 'recent'; ui.tab = 'records';
  render();
}
function applyPeriodFilter(ym) {
  ui.filters = { channel: null, status: null, period: ym || null, label: null, by: null };
  ui.search = ''; ui.recordView = 'list'; ui.sort = 'recent'; ui.tab = 'records';
  render();
}

function collapseThen(el, fn) {
  if (!el || reduceMotion()) { fn(); return; }
  const h = el.getBoundingClientRect().height;
  el.style.maxHeight = h + 'px';
  el.style.overflow = 'hidden';
  el.style.transition = 'max-height .2s ease, opacity .2s ease, padding .2s ease, margin .2s ease, border-width .2s ease';
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      el.style.maxHeight = '0px';
      el.style.opacity = '0';
      el.style.paddingTop = '0px';
      el.style.paddingBottom = '0px';
      el.style.borderBottomWidth = '0px';
      el.style.marginTop = '0px';
      el.style.marginBottom = '0px';
    });
  });
  setTimeout(fn, 210);
}

function handleTaskDone(el) {
  const id = el.dataset.id, step = el.dataset.kind;
  const item = findActive(id);
  if (!item) return;
  const row = el.closest('.trow');
  if (step === 'review' && item.e.type === 'trial' && !isDisclosed(item)) {
    openSheet({
      type: 'confirm', title: '협찬 표시를 확인하지 않았어요',
      desc: '체험단 후기는 제목이나 첫 부분에 경제적 이해관계를 밝혀야 해요. 그래도 완료할까요?',
      confirmLabel: '그대로 완료',
      onYes: function () { const it = findActive(id); if (it) doWinStep(it, 'review'); }
    });
    return;
  }
  collapseThen(row, function () { const it = findActive(id); if (it) doWinStep(it, step); });
}
function handleTaskClose(el) {
  const id = el.dataset.id;
  const item = findActive(id);
  if (!item) return;
  const row = el.closest('.trow');
  collapseThen(row, function () { const it = findActive(id); if (it) addTodayParticipation(it); });
}
function handleWinDone(el) {
  const id = el.dataset.id, step = el.dataset.step;
  const item = findActive(id);
  if (!item) return;
  const card = el.closest('.wcard');
  if (step === 'review' && item.e.type === 'trial' && !isDisclosed(item)) {
    openSheet({
      type: 'confirm', title: '협찬 표시를 확인하지 않았어요',
      desc: '체험단 후기는 제목이나 첫 부분에 경제적 이해관계를 밝혀야 해요. 그래도 완료할까요?',
      confirmLabel: '그대로 완료',
      onYes: function () { const it = findActive(id); if (it) doWinStep(it, 'review'); }
    });
    return;
  }
  collapseThen(card, function () { const it = findActive(id); if (it) doWinStep(it, step); });
}

function toggleBadRaw() { badOpen = !badOpen; renderView(); }
function badCopy(id) {
  const b = S.bad.find(x => x.id === id);
  if (!b) return;
  const raw = Object.keys(b.raws).map(k => k + ' = ' + b.raws[k]).join('\n\n');
  copyText(raw, '복사했어요');
}
function deleteBad(id) {
  const b = S.bad.find(x => x.id === id);
  if (!b) return;
  const keys = Object.keys(b.raws);
  const snap = snapshot(keys);
  keys.forEach(lsDel);
  if (!S.bad.length) badOpen = false;
  reload(); render();
  showToast('읽지 못한 기록을 지웠어요', makeUndo(snap));
}
function copyLinkFor(id) {
  const x = findActive(id);
  if (!x) return;
  const href = safeHref(x.e.link);
  if (!href) { showToast('복사할 링크가 없어요', null); return; }
  copyText(href, '링크를 복사했어요');
}
function copyEvidenceFor(id) {
  const x = findActive(id);
  if (!x || !x.r) return;
  const href = safeHref(x.r.evidence);
  if (!href) { showToast('복사할 근거 주소가 없어요', null); return; }
  copyText(href, '근거 주소를 복사했어요');
}

function findChip(group, v) {
  if (!group || ['channels', 'want', 'skip'].indexOf(group) < 0) return;
  const cur = S.find[group] || [];
  const next = cur.indexOf(v) >= 0 ? cur.filter(x => x !== v) : [...cur, v];
  const patch = {}; patch[group] = next;
  patchFind(patch);
  renderSheets();
}
function setTheme(v) {
  if (['dark', 'light', 'system'].indexOf(v) < 0) return;
  patchUi({ theme: v });
  applyTheme();
  renderSheets();
}

/* ---------- 설정 입력 change 처리 ---------- */
function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }

function onSettingsChange(t) {
  const ch = t.dataset.change;
  const sh = topSheet();
  const inSettings = sh && sh.type === 'settings';
  const inGoal = sh && sh.type === 'goal';
  if (ch === 'goalPerDay' && inSettings) {
    const v = digitsOf(t.value);
    patchGoal({ perDay: v ? Number(v) : 3 });
    renderSheets();
  } else if (ch === 'goalPerMonth' && inSettings) {
    const v = digitsOf(t.value);
    patchGoal({ perMonth: v ? Number(v) : null });
    renderSheets();
  } else if (ch === 'goalAmtToggle' && inSettings) {
    if (t.checked) patchGoal({ amountPerMonth: S.goal.amountPerMonth || 50000 });
    else patchGoal({ amountPerMonth: null });
    renderSheets();
  } else if (ch === 'goalAmt' && inSettings) {
    const v = digitsOf(t.value);
    patchGoal({ amountPerMonth: v ? Number(v) : null });
    renderSheets();
  } else if (ch === 'labelInput' && inSettings) {
    const i = Number(t.dataset.i);
    const v = String(t.value || '').trim();
    const arr = S.labels.slice();
    if (v && arr.filter((x, idx) => idx !== i && x === v).length === 0 && v !== arr[i]) {
      const oldLabel = arr[i];
      arr[i] = v;
      // 라벨 이름을 바꾸면 그 라벨을 쓰던 기록도 함께 바꾼다
      S.items.forEach(it => {
        if (getLabel(it.e) === oldLabel) {
          const e = Object.assign({}, it.e, { label: v });
          lsSet('ev:e:' + it.id, e);
        }
      });
      patchLabels(arr);
      reload();
    }
    renderSheets();
  } else if (ch === 'goalDraftToggle' && inGoal) {
    if (sh && sh.type === 'goal') sh.draft.amtOn = t.checked;
    const amt = document.getElementById('goalAmt');
    if (amt) amt.disabled = !t.checked;
  } else if (ch === 'addApplied') {
    if (sh && sh.type === 'add') {
      const td = day();
      if (t.checked) { if (sh.draft.days.indexOf(td) < 0) sh.draft.days = [...sh.draft.days, td].sort(); }
      else sh.draft.days = sh.draft.days.filter(x => x !== td);
    }
  } else if (ch === 'disclosed') {
    toggleDisclosed(t.dataset.id, t.checked);
  } else if (ch === 'restoreFile') {
    const f = t.files && t.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = function () {
      const text = String(reader.result || '');
      const ta = document.getElementById('restoreText');
      if (ta) ta.value = text;
      restorePreviewFromText(text);
    };
    reader.readAsText(f, 'utf-8');
  }
}

/* ---------- 클릭 처리 ---------- */
function onClick(ev) {
  const target = ev.target;
  if (!(target instanceof Element)) return;
  if (target.closest('input, textarea, select, label')) return;
  const el = target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  switch (act) {
    case 'tab':
      ui.tab = el.dataset.tab;
      if (ui.tab === 'today') { /* 유지 */ }
      render();
      break;
    case 'openSettings':
      openSheet({ type: 'settings', restoreText: '', restoreError: null, plan: null });
      break;
    case 'openAdd':
      openSheetAdd('new');
      break;
    case 'closeSheet':
    case 'scrimClose':
      closeSheet();
      break;
    case 'heroMode':
      patchUi({ hero: el.dataset.mode === 'month' ? 'month' : 'all' });
      render();
      break;
    case 'openAmounts':
      openSheet({ type: 'amounts', focusUnknown: el.dataset.focus === 'unknown' });
      break;
    case 'kpi':
      gotoTabWithKpi(el.dataset.k);
      break;
    case 'taskDone':
      handleTaskDone(el);
      break;
    case 'taskClose':
      handleTaskClose(el);
      break;
    case 'goAnnounce':
      ui.tab = 'announce';
      render();
      break;
    case 'openAsk':
      openSheet({ type: 'ask', kind: el.dataset.kind || 'find' });
      break;
    case 'copyAsk':
      copyText(askSentence(el.dataset.kind || 'find'), '복사했어요');
      break;
    case 'yearCard':
      if (isSampleScreen()) EungmoCards.openYear(YEAR_SAMPLE);
      else EungmoCards.openYear();
      break;
    case 'winReceipt':
      EungmoCards.openWin(el.dataset.id);
      break;
    case 'toastAction': {
      const a = toastState.act;
      hideToast();
      if (a && a.fn) a.fn();
      break;
    }
    case 'channelFilter':
      applyChannelFilter(el.dataset.ch);
      break;
    case 'sampleClear':
      openConfirmSampleClear();
      break;
    case 'badToggle':
      toggleBadRaw();
      break;
    case 'badCopy':
      badCopy(el.dataset.id);
      break;
    case 'badDel':
      deleteBad(el.dataset.id);
      break;
    case 'checkYes':
      checkYes(el.dataset.id);
      break;
    case 'checkNo':
      checkNo(el.dataset.id);
      break;
    case 'openWin':
      openWinSheet(el.dataset.id);
      break;
    case 'markLost':
      markLost(el.dataset.id);
      break;
    case 'markNotYet':
      markNotYet(el.dataset.id);
      break;
    case 'pendToggle':
      ui.pendAll = !ui.pendAll;
      render();
      break;
    case 'quickDate':
      openQuickDate(el.dataset.id);
      break;
    case 'winFilter':
      ui.winFilter = el.dataset.v || 'all';
      render();
      break;
    case 'winDone':
      handleWinDone(el);
      break;
    case 'recView':
      ui.recordView = el.dataset.v === 'stats' ? 'stats' : 'list';
      render();
      break;
    case 'sort':
      ui.sort = el.dataset.v || 'recent';
      render();
      break;
    case 'openFilter':
      openSheet({ type: 'filterOpt', f: el.dataset.f });
      break;
    case 'pickFilter':
      ui.filters[el.dataset.f] = el.dataset.v || null;
      closeSheet();
      break;
    case 'clearFilters':
      ui.filters = { channel: null, status: null, period: null, label: null, by: null };
      ui.search = '';
      render();
      break;
    case 'monthFilter':
      applyPeriodFilter(el.dataset.m);
      break;
    case 'detail':
      openDetail(el.dataset.id);
      break;
    case 'detailEdit':
      openEditFromDetail(el.dataset.id);
      break;
    case 'detailDelete':
      openDeleteConfirm(el.dataset.id);
      break;
    case 'copyLink':
      copyLinkFor(el.dataset.id);
      break;
    case 'copyEvidence':
      copyEvidenceFor(el.dataset.id);
      break;
    case 'confirmYes': {
      const sh = topSheet();
      if (sh && sh.type === 'confirm') { closeSheet(); if (sh.onYes) sh.onYes(); }
      break;
    }
    case 'confirmNo':
      closeSheet();
      break;
    case 'addChip':
      addChip(el.dataset.field, el.dataset.v);
      break;
    case 'addToggleMore':
      toggleMore();
      break;
    case 'addSave':
      saveAddForm(false);
      break;
    case 'addDupJoin':
      dupJoinToday();
      break;
    case 'addDupSave':
      saveAddForm(true);
      break;
    case 'addDayRemove':
      addDayRemove(el.dataset.d);
      break;
    case 'addDayAdd':
      addDayAdd();
      break;
    case 'winKind':
      winKind(el.dataset.v);
      break;
    case 'winSave':
      winSave();
      break;
    case 'quickSave':
      quickSave();
      break;
    case 'goalChannel':
      goalChannel(el.dataset.v);
      break;
    case 'goalSave':
      goalSave();
      break;
    case 'goalSkip':
      goalSkip();
      break;
    case 'setTheme':
      setTheme(el.dataset.v);
      break;
    case 'findChip':
      findChip(el.dataset.group, el.dataset.v);
      break;
    case 'labelDelete': {
      const i = Number(el.dataset.i);
      if (S.labels.length > 1) {
        const removed = S.labels[i];
        const arr = S.labels.slice(); arr.splice(i, 1);
        const fallback = arr[0];
        S.items.forEach(it => {
          if (getLabel(it.e) === removed) {
            const e = Object.assign({}, it.e, { label: fallback });
            lsSet('ev:e:' + it.id, e);
          }
        });
        patchLabels(arr); reload(); renderSheets();
      }
      break;
    }
    case 'labelAdd': {
      const base = '새 라벨';
      let name = base, n = 2;
      while (S.labels.indexOf(name) >= 0) { name = base + ' ' + n; n++; }
      const arr = [...S.labels, name];
      patchLabels(arr); renderSheets();
      break;
    }
    case 'backupCopy':
      copyText(backupText(), '백업을 복사했어요');
      break;
    case 'backupDownload':
      backupDownload();
      break;
    case 'restorePreview':
      restorePreview();
      break;
    case 'restoreApply':
      restoreApply();
      break;
    case 'restoreCancel': {
      const sh = topSheet();
      if (sh && sh.type === 'settings') { sh.plan = null; sh.restoreError = null; renderSheets(); }
      break;
    }
    case 'clearSample':
      openConfirmSampleClear();
      break;
    case 'restoreSample':
      restoreSamples();
      break;
    case 'fullReset':
      openConfirmFullReset();
      break;
    case 'toastUndo':
      doUndo();
      break;
  }
}

function onInput(ev) {
  const t = ev.target;
  if (!t || !t.id) return;
  if (t.id === 'searchInput') {
    ui.search = t.value;
    const box = document.getElementById('recList');
    if (box) box.innerHTML = recListHTML();
    return;
  }
  if (t.id === 'winAmount') { winAmountInput(t); return; }
  if (t.id === 'winTax') { winTaxInput(t); return; }
  if (t.id === 'restoreText') {
    const sh = topSheet();
    if (sh && sh.type === 'settings') sh.restoreText = t.value;
    return;
  }
  if (t.id === 'goalPerDay' || t.id === 'goalPerMonth' || t.id === 'goalAmt') {
    const sh = topSheet();
    if (sh && sh.type === 'goal') {
      if (t.id === 'goalPerDay') sh.draft.perDay = t.value;
      else if (t.id === 'goalPerMonth') sh.draft.perMonth = t.value;
      else sh.draft.amountPerMonth = t.value;
    }
    return;
  }
}

function onChange(ev) {
  const t = ev.target;
  if (!t || !t.dataset || !t.dataset.change) return;
  onSettingsChange(t);
}

function onKeydown(ev) {
  if (ev.key === 'Escape') {
    if (ui.sheets.length) { ev.preventDefault(); closeSheet(); }
    return;
  }
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const t = ev.target;
  if (!(t instanceof Element)) return;
  if (t.closest('input, textarea, select, button, a')) return;
  const el = t.closest('[data-act][role="button"]');
  if (!el) return;
  ev.preventDefault();
  el.click();
}

document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('change', onChange);
document.addEventListener('keydown', onKeydown);

document.addEventListener('visibilitychange', function () {
  if (document.hidden) return;
  loadState();
  applyTheme();
  renderHeader();
  const view = document.getElementById('view');
  if (view) view.innerHTML = renderViewHTML();
  renderTabbar();
  if (!ui.sheets.length) renderSheets();
  renderToast();
  postRender();
});

/* ============================================================
   시작
   ============================================================ */
function buildSampleList() {
  sampleList = samples.map(function (s) {
    return { e: Object.assign({}, s.e, { days: [...s.e.days] }), r: s.r, u: s.u };
  });
}
buildSampleList();
loadState();
applyTheme();
render();
