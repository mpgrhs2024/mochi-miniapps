'use strict';

/* ============================================================
   상태
   ============================================================ */
let S = {
  items: [], bad: [], realCount: 0, active: [],
  goal: { ...DEF_GOAL }, find: { ...DEF_FIND, channels: [...DEF_FIND.channels], want: [...DEF_FIND.want], skip: [...DEF_FIND.skip] },
  labels: [...DEF_LABEL], ui: { ...DEF_UI }, meta: { ...DEF_META }
};
const ui = {
  tab: 'today', recordView: 'list', winFilter: 'all', search: '', pendAll: false,
  filters: { channel: null, status: null, period: null, label: null, by: null },
  sort: 'recent', sheets: [], rollup: null
};
let sampleList = [];            // 기억용 예시 원본(날짜 변환 포함)
let sampleRuntime = {};         // 예시 id별 임시 상태
let hiddenSamples = new Set();  // 이번 화면에서 숨긴 예시
let toastState = { msg: null, undo: null, act: null, timer: null };
let badOpen = false;
let lastBlobUrl = null;
let sheetSeq = 0;

/* ============================================================
   유틸
   ============================================================ */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtNum(n) {
  if (n == null || isNaN(n)) return '0';
  return Math.round(Number(n)).toLocaleString('ko-KR');
}
function fmtWon(n) { return fmtNum(n) + '원'; }
function parseDateMs(s) {
  const p = s.split('-');
  return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function validDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const p = s.split('-');
  const y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function diffDays(a, b) {
  return Math.round((parseDateMs(b) - parseDateMs(a)) / 86400000);
}
function fmtDate(s) {
  if (!validDateStr(s)) return '';
  const y = Number(s.slice(0, 4)), m = Number(s.slice(5, 7)), d = Number(s.slice(8, 10));
  const curY = Number(day().slice(0, 4));
  return (y === curY ? '' : y + '년 ') + m + '월 ' + d + '일';
}
function fmtDateFull(s) {
  if (!validDateStr(s)) return '';
  const m = Number(s.slice(5, 7)), d = Number(s.slice(8, 10));
  const dt = new Date(Number(s.slice(0, 4)), m - 1, d);
  return m + '월 ' + d + '일 ' + WD[dt.getDay()] + '요일';
}
function todayTitle() {
  const d = new Date();
  return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일';
}
function nowMinutes() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return day() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function round1(n) { return Math.round(n * 10) / 10; }
function reduceMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------- 저장소 ---------- */
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
function allKeys() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) out.push(k); } } catch (e) {}
  out.sort();
  return out;
}
function readJsonKey(k) {
  const raw = lsGet(k);
  if (raw == null) return { ok: false, exists: false, raw: null, val: null };
  try { return { ok: true, exists: true, raw, val: JSON.parse(raw) }; } catch (e) { return { ok: false, exists: true, raw, val: null }; }
}
function snapshot(keys) {
  const snap = {};
  keys.forEach(k => { snap[k] = lsGet(k); });
  return snap;
}
function mergeSnaps(a, b) { return Object.assign({}, a || {}, b || {}); }
function restoreSnapshot(snap) {
  Object.keys(snap).forEach(k => {
    if (snap[k] == null) lsDel(k); else lsSet(k, snap[k]);
  });
}
function pickKeys(id) { return ['ev:e:' + id, 'ev:r:' + id, 'ev:u:' + id]; }
function freshId() {
  const used = new Set();
  allKeys().forEach(k => { if (k.startsWith('ev:e:')) used.add(k.slice(5)); });
  for (let i = 0; i < 30; i++) { const id = newId(); if (!used.has(id)) return id; }
  return newId();
}

/* ---------- 버전 변환 훅 ---------- */
function migrateMeta(raw) {
  let m = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? Object.assign({}, raw) : {};
  if (!m.v) m.v = 1; // v0 → v1
  if (m.v < 1) m.v = CURRENT_V;
  // 다음 판에서 옛 형식을 바꿀 자리: if (m.v < 2) { ...; m.v = 2; }
  return Object.assign({}, DEF_META, m);
}
function migrateRecord(e, r, u) {
  // 다음 판에서 옛 필드를 옮길 자리. 지금은 그대로 읽는다.
  return { e, r, u };
}

/* ---------- 읽기 ---------- */
function parseDateLike(v) {
  if (v == null) return true;
  return validDateStr(v);
}
function validateRecord(e, r, u) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return false;
  if (typeof e.title !== 'string' || !e.title.trim()) return false;
  if (!CH_IDS.includes(e.channel)) return false;
  if (!TYPE_IDS.includes(e.type)) return false;
  if (!Array.isArray(e.days) || !e.days.every(validDateStr)) return false;
  if (!parseDateLike(e.closeOn) || !parseDateLike(e.announceOn)) return false;
  if (e.link != null && typeof e.link !== 'string') return false;
  if (e.memo != null && typeof e.memo !== 'string') return false;
  if (e.label != null && typeof e.label !== 'string') return false;
  if (r != null) {
    if (typeof r !== 'object' || Array.isArray(r)) return false;
    if (r.outcome !== 'won' && r.outcome !== 'lost') return false;
    if (typeof r.confirmed !== 'boolean') return false;
    if (r.amount != null && (typeof r.amount !== 'number' || !isFinite(r.amount) || r.amount < 0)) return false;
    if (r.tax != null && (typeof r.tax !== 'number' || !isFinite(r.tax) || r.tax < 0)) return false;
    if (!parseDateLike(r.decidedOn) || !parseDateLike(r.claimBy) || !parseDateLike(r.expiresOn) || !parseDateLike(r.reviewDue)) return false;
    if (r.kind != null && !KIND_IDS.includes(r.kind)) return false;
    if (r.prize != null && typeof r.prize !== 'string') return false;
    if (r.evidence != null && typeof r.evidence !== 'string') return false;
  }
  if (u != null) {
    if (typeof u !== 'object' || Array.isArray(u)) return false;
    if (!parseDateLike(u.receivedOn) || !parseDateLike(u.usedOn) || !parseDateLike(u.reviewedOn)) return false;
    if (u.disclosed != null && typeof u.disclosed !== 'boolean') return false;
  }
  return true;
}

function loadState() {
  // meta
  const metaR = readJsonKey('ev:meta');
  const meta = migrateMeta(metaR.ok ? metaR.val : null);

  // goal
  const goalR = readJsonKey('ev:set:goal');
  let goal = Object.assign({}, DEF_GOAL);
  if (goalR.ok && goalR.val && typeof goalR.val === 'object' && !Array.isArray(goalR.val)) {
    const g = goalR.val;
    if (typeof g.perDay === 'number' && g.perDay > 0) goal.perDay = Math.round(g.perDay);
    if (typeof g.perMonth === 'number' && g.perMonth > 0) goal.perMonth = Math.round(g.perMonth); else goal.perMonth = null;
    if (typeof g.amountPerMonth === 'number' && g.amountPerMonth > 0) goal.amountPerMonth = Math.round(g.amountPerMonth); else goal.amountPerMonth = null;
  }

  // find
  const findR = readJsonKey('ev:set:find');
  let find = { channels: [...DEF_FIND.channels], want: [...DEF_FIND.want], skip: [...DEF_FIND.skip] };
  if (findR.ok && findR.val && typeof findR.val === 'object' && !Array.isArray(findR.val)) {
    const f = findR.val;
    if (Array.isArray(f.channels)) find.channels = f.channels.filter(v => CH_IDS.includes(v));
    if (Array.isArray(f.want)) find.want = f.want.filter(v => KIND_IDS.includes(v));
    if (Array.isArray(f.skip)) find.skip = f.skip.filter(v => KIND_IDS.includes(v));
  }

  // labels
  const labelR = readJsonKey('ev:set:label');
  let labels = [...DEF_LABEL];
  if (labelR.ok && Array.isArray(labelR.val)) {
    const clean = labelR.val.filter(v => typeof v === 'string' && v.trim()).map(v => v.trim());
    if (clean.length) labels = Array.from(new Set(clean));
  }

  // ui
  const uiR = readJsonKey('ev:set:ui');
  let uiSet = Object.assign({}, DEF_UI);
  if (uiR.ok && uiR.val && typeof uiR.val === 'object' && !Array.isArray(uiR.val)) {
    const v = uiR.val;
    if (v.theme === 'light' || v.theme === 'system' || v.theme === 'dark') uiSet.theme = v.theme;
    if (v.hero === 'month' || v.hero === 'all') uiSet.hero = v.hero;
    if (typeof v.lastChannel === 'string' && CH_IDS.includes(v.lastChannel)) uiSet.lastChannel = v.lastChannel;
  }

  // 기록 읽기
  const keys = allKeys().filter(k => k.startsWith('ev:e:') || k.startsWith('ev:r:') || k.startsWith('ev:u:'));
  const idSet = new Set(keys.map(k => k.slice(5)));
  const ids = Array.from(idSet).sort();
  const items = [];
  const bad = [];
  for (const id of ids) {
    const rec = { e: null, r: null, u: null };
    const raws = {};
    let ok = true;
    for (const p of ['e', 'r', 'u']) {
      const k = 'ev:' + p + ':' + id;
      const raw = lsGet(k);
      if (raw == null) continue;
      raws[k] = raw;
      try { rec[p] = JSON.parse(raw); } catch (err) { ok = false; }
    }
    if (ok && !validateRecord(rec.e, rec.r, rec.u)) ok = false;
    if (!ok) { bad.push({ id, raws }); continue; }
    const mig = migrateRecord(rec.e, rec.r, rec.u);
    items.push({ id, e: mig.e, r: mig.r, u: mig.u, isSample: false });
  }

  S = { items, bad, realCount: items.length, goal, find, labels, ui: uiSet, meta, active: [] };
  buildActive();
}

function buildActive() {
  if (S.realCount === 0 && !S.meta.sampleOff) {
    S.active = sampleList
      .map((s, i) => ({ id: 's' + i, isSample: true, e: s.e, r: s.r ? Object.assign({}, s.r) : null, u: s.u ? Object.assign({}, s.u) : null }))
      .filter(x => !hiddenSamples.has(x.id));
  } else {
    S.active = S.items.slice();
  }
}

function reload() { loadState(); }

/* ---------- 설정 저장 ---------- */
function patchGoal(patch) {
  const next = Object.assign({}, DEF_GOAL, S.goal, patch);
  if (!(next.perDay > 0)) next.perDay = 3;
  next.perMonth = (typeof next.perMonth === 'number' && next.perMonth > 0) ? Math.round(next.perMonth) : null;
  next.amountPerMonth = (typeof next.amountPerMonth === 'number' && next.amountPerMonth > 0) ? Math.round(next.amountPerMonth) : null;
  lsSet('ev:set:goal', { perDay: next.perDay, perMonth: next.perMonth, amountPerMonth: next.amountPerMonth });
  S.goal = next;
}
function patchFind(patch) {
  const next = Object.assign({}, S.find, patch);
  lsSet('ev:set:find', { channels: next.channels, want: next.want, skip: next.skip });
  S.find = next;
}
function patchLabels(arr) {
  const clean = arr.map(s => String(s).trim()).filter(Boolean);
  const next = clean.length ? clean : [...DEF_LABEL];
  lsSet('ev:set:label', next);
  S.labels = next;
}
function patchUi(patch) {
  const next = Object.assign({}, DEF_UI, S.ui, patch);
  const out = { theme: next.theme, hero: next.hero };
  if (next.lastChannel) out.lastChannel = next.lastChannel;
  lsSet('ev:set:ui', out);
  S.ui = next;
}
function saveMeta(patch) {
  const next = Object.assign({}, S.meta, patch, { v: CURRENT_V });
  lsSet('ev:meta', next);
  S.meta = next;
}
function updateLastChannel(ch) {
  if (!ch || S.ui.lastChannel === ch) return false;
  patchUi({ lastChannel: ch });
  return true;
}

/* ---------- 테마 ---------- */
const lightMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
function applyTheme() {
  const pref = S.ui.theme || 'dark';
  let resolved = 'dark';
  if (pref === 'light') resolved = 'light';
  else if (pref === 'system') resolved = (lightMedia && lightMedia.matches) ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', resolved);
}
if (lightMedia && lightMedia.addEventListener) {
  lightMedia.addEventListener('change', () => { if ((S.ui.theme || 'dark') === 'system') applyTheme(); });
}

/* ---------- 도메인 도우미 ---------- */
function getLabel(e) { return (e.label && e.label.trim()) || S.labels[0] || '나'; }
function findActive(id) { return S.active.find(x => x.id === id) || null; }
function findItemReal(id) { return S.items.find(x => x.id === id) || null; }
function isDisclosed(x) {
  if (!x) return false;
  if (x.isSample) return !!(sampleRuntime[x.id] && sampleRuntime[x.id].disclosed) || !!(x.u && x.u.disclosed);
  return !!(x.u && x.u.disclosed);
}
function sameEventData(a, b) {
  const la = String(a.link || '').trim(), lb = String(b.link || '').trim();
  if (la && lb && la === lb) return true;
  return String(a.title || '').trim() === String(b.title || '').trim() && a.channel === b.channel;
}
function monthAmount(list, t) {
  const ym = t.slice(0, 7);
  return list.filter(x => stage(x.e, x.r, t) === 'won' && x.r.decidedOn && x.r.decidedOn.slice(0, 7) === ym)
    .reduce((a, x) => a + (x.r.amount ?? 0), 0);
}
function monthJoinedCount(list, t) {
  const ym = t.slice(0, 7);
  return list.filter(x => x.e.days.some(d => d.slice(0, 7) === ym)).length;
}
function refDateOf(e) {
  if (e.days && e.days.length) {
    return e.days.slice().sort()[e.days.length - 1];
  }
  if (e.closeOn) return e.closeOn;
  if (e.announceOn) return e.announceOn;
  if (typeof e.at === 'string' && validDateStr(e.at.slice(0, 10))) return e.at.slice(0, 10);
  return null;
}
function ddayInfo(dateStr, t) {
  const d = diffDays(t, dateStr);
  if (d < 0) return { cls: 'urgent', text: '지남' };
  if (d === 0) return { cls: 'urgent', text: '오늘' };
  if (d === 1) return { cls: 'urgent', text: 'D-1' };
  if (d <= 3) return { cls: 'soft', text: 'D-' + d };
  return { cls: 'muted', text: 'D-' + d };
}
function winDeadline(r, step) {
  if (step === 'claim') return r.claimBy || null;
  if (step === 'use') return r.expiresOn || null;
  if (step === 'review') return r.reviewDue || null;
  if (step === 'expired') return r.expiresOn || null;
  return null;
}
function deadlineWord(step) {
  if (step === 'claim') return '수령 기한';
  if (step === 'review') return '리뷰 마감';
  if (step === 'use') return '쿠폰 만료';
  if (step === 'expired') return '쿠폰 만료';
  return '';
}
function safeHref(u) {
  const s = String(u || '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(s)) return 'https://' + s;
  return null;
}
function normalizeLinkInput(s) {
  const raw = String(s || '').trim();
  if (!raw) return { value: '', ok: true };
  let v = raw;
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
  if (!/^https?:\/\/[^\s<>"']+\.[^\s<>"']+/i.test(v)) return { value: v, ok: false };
  return { value: v, ok: true };
}
function deadlineFieldFor(type, kind) {
  if (type === 'trial') return { key: 'reviewDue', label: '리뷰 마감' };
  if (kind === 'coupon') return { key: 'expiresOn', label: '쿠폰 만료일' };
  if (kind === 'parcel' || kind === 'cash') return { key: 'claimBy', label: '수령 정보 입력 기한' };
  return { key: 'claimBy', label: '수령 기한' };
}

/* ---------- 개인정보 모양 검사 ---------- */
const PII_RULES = [
  { k: 'resident', re: /\b\d{6}[-–]?\d{7}\b/, msg: '주민번호처럼 보여요. 숫자는 적지 않아요.' },
  { k: 'email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, msg: '이메일 주소처럼 보여요. 주소는 적지 않아요.' },
  { k: 'phone', re: /(?:\+?82[-.\s]?)?\b0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}\b/, msg: '전화번호처럼 보여요. 번호는 적지 않아도 돼요.' }
];
function checkPII(text, field, errors) {
  const s = String(text || '');
  if (!s) return false;
  for (const rule of PII_RULES) {
    if (rule.re.test(s)) { errors[field] = rule.msg; return true; }
  }
  return false;
}

/* ---------- 할 일 ---------- */
function buildTasks(list, t) {
  const tasks = [];
  for (const x of list) {
    const s = stage(x.e, x.r, t);
    if (s === 'overdue' && !(x.u && x.u.pendingOn === t)) {
      tasks.push({ kind: 'overdue', item: x, date: x.e.announceOn, loss: 0 });
    } else if (s === 'check') {
      tasks.push({ kind: 'check', item: x, date: x.e.announceOn || (x.r && x.r.decidedOn) || t, loss: (x.r && x.r.amount) || 0 });
    } else if (s === 'todo' && x.e.closeOn) {
      const d = diffDays(t, x.e.closeOn);
      if (d >= 0 && d <= 2) tasks.push({ kind: 'close', item: x, date: x.e.closeOn, loss: 0 });
    } else if (s === 'won') {
      const ws = winStep(x.r, x.u, t);
      const loss = x.r.amount ?? 0;
      if (ws === 'claim' && x.r.claimBy && diffDays(t, x.r.claimBy) <= 7) {
        tasks.push({ kind: 'claim', item: x, date: x.r.claimBy, loss });
      } else if (ws === 'review' && x.r.reviewDue && diffDays(t, x.r.reviewDue) <= 7) {
        tasks.push({ kind: 'review', item: x, date: x.r.reviewDue, loss });
      } else if (ws === 'use' && x.r.expiresOn && diffDays(t, x.r.expiresOn) <= 14) {
        tasks.push({ kind: 'use', item: x, date: x.r.expiresOn, loss });
      }
    }
  }
  tasks.sort((a, b) => a.date === b.date ? b.loss - a.loss : (a.date < b.date ? -1 : 1));
  return tasks.slice(0, 6);
}
function nearestAnnounce(list, t) {
  const ups = list.filter(x => {
    const s = stage(x.e, x.r, t);
    return s === 'waiting' && x.e.announceOn && x.e.announceOn >= t;
  }).sort((a, b) => a.e.announceOn.localeCompare(b.e.announceOn));
  return ups[0] || null;
}

/* ============================================================
   쓰기 동작
   ============================================================ */
function materializeSample(item) {
  const id = freshId();
  const now = nowMinutes();
  const e = {
    title: item.e.title, channel: item.e.channel, type: item.e.type,
    days: [...item.e.days], closeOn: item.e.closeOn ?? null, announceOn: item.e.announceOn ?? null,
    link: item.e.link || '', label: item.e.label || S.labels[0] || '나', memo: item.e.memo || '',
    winners: winnersOf(item.e), by: 'user', at: now
  };
  const r = item.r ? Object.assign({}, item.r, { by: 'user', at: now }) : null;
  let u = item.u ? Object.assign({}, item.u, { at: now }) : null;
  const rt = sampleRuntime[item.id];
  if (rt && rt.disclosed) {
    if (!u) u = { receivedOn: null, usedOn: null, reviewedOn: null, disclosed: true, at: now };
    else u.disclosed = true;
  }
  return { id, e, r, u, keys: pickKeys(id) };
}
function writeMaterialized(mat) {
  lsSet('ev:e:' + mat.id, mat.e);
  if (mat.r) lsSet('ev:r:' + mat.id, mat.r);
  if (mat.u) lsSet('ev:u:' + mat.id, mat.u);
}
function beginMutate(item) {
  if (item.isSample) {
    const mat = materializeSample(item);
    const snap = snapshot(mat.keys);
    writeMaterialized(mat);
    return { id: mat.id, e: mat.e, r: mat.r, u: mat.u, snap, mat };
  }
  return { id: item.id, e: item.e, r: item.r, u: item.u, snap: snapshot(pickKeys(item.id)), mat: null };
}
function makeUndo(snap) {
  return function () {
    restoreSnapshot(snap);
    hideToast();
    reload(); render();
  };
}

function doWinStep(item, step) {
  if (!item) return;
  const b = beginMutate(item);
  const u = b.u ? Object.assign({}, b.u) : { receivedOn: null, usedOn: null, reviewedOn: null, disclosed: false };
  const t = day();
  let msg = '';
  if (step === 'claim') { u.receivedOn = t; msg = '받은 것으로 옮겼어요'; }
  else if (step === 'review') { u.reviewedOn = t; msg = '작성한 것으로 옮겼어요'; }
  else if (step === 'use') { u.usedOn = t; msg = '쓴 것으로 옮겼어요'; }
  else return;
  u.at = nowMinutes();
  lsSet('ev:u:' + b.id, u);
  reload(); render();
  showToast(msg, makeUndo(b.snap));
}

function addTodayParticipation(item) {
  if (!item) return;
  const t = day();
  const before = EungmoCards.numbers().total; // 응모를 저장하기 전 누적 건수 (도장 판정용)
  const wasSample = !!item.isSample;
  const b = beginMutate(item);
  if (b.e.days.includes(t)) { showToast('오늘 참여가 이미 적혀 있어요', null); return; }
  const e = Object.assign({}, b.e, { days: [...b.e.days, t].sort(), at: nowMinutes(), by: 'user' });
  lsSet('ev:e:' + b.id, e);
  reload(); render();
  showToast('오늘 응모로 적었어요', makeUndo(b.snap));
  if (!wasSample) EungmoCards.openTier(before); // 50, 100, 500, 1,000건을 넘긴 순간에만 창이 열린다
}

function checkYes(id) {
  const item = findActive(id);
  if (!item || !item.r) return;
  const b = beginMutate(item);
  const r = Object.assign({}, b.r, { confirmed: true, decidedOn: b.r.decidedOn || day(), at: nowMinutes() });
  lsSet('ev:r:' + b.id, r);
  reload(); render();
  showToast('결과를 확정했어요', makeUndo(b.snap));
}

function checkNo(id) {
  const item = findActive(id);
  if (!item || !item.r) return;
  if (item.isSample) return;
  const key = 'ev:r:' + item.id;
  const snap = snapshot([key]);
  lsDel(key);
  reload(); render();
  showToast('결과를 지웠어요', makeUndo(snap));
}

function markLost(id) {
  const item = findActive(id);
  if (!item) return;
  const b = beginMutate(item);
  const r = { outcome: 'lost', decidedOn: day(), confirmed: true, by: 'user', at: nowMinutes() };
  lsSet('ev:r:' + b.id, r);
  reload(); render();
  showToast('낙첨으로 옮겼어요', makeUndo(b.snap));
}

/* 아직 발표 전이라고 확인한 날을 ev:u:{id}.pendingOn에 적는다 (결과 기록은 건드리지 않는다) */
function markNotYet(id) {
  const item = findActive(id);
  if (!item || item.r) return;
  const b = beginMutate(item);
  const u = b.u ? Object.assign({}, b.u) : { receivedOn: null, usedOn: null, reviewedOn: null, disclosed: false };
  u.pendingOn = day();
  u.at = nowMinutes();
  lsSet('ev:u:' + b.id, u);
  reload(); render();
  showToast('아직 발표 전으로 표시했어요', makeUndo(b.snap));
}

function toggleDisclosed(id, checked) {
  const item = findActive(id);
  if (!item) return;
  if (item.isSample) {
    sampleRuntime[id] = Object.assign({}, sampleRuntime[id] || {}, { disclosed: checked });
    render();
    return;
  }
  const key = 'ev:u:' + item.id;
  const u = item.u ? Object.assign({}, item.u) : { receivedOn: null, usedOn: null, reviewedOn: null, disclosed: false };
  u.disclosed = checked;
  u.at = nowMinutes();
  lsSet(key, u);
  reload(); render();
}
