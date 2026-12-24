'use strict';

/* ============================================================
   개발용 원본 — 예시 데이터 (기획서 그대로 복사)
   ============================================================ */
const SEED = [ {title:"무선 이어폰 추첨 이벤트",channel:"naver",type:"draw",days:[-26],closeOn:-12,announceOn:-1,r:{outcome:"won",decidedOn:-1,prize:"무선 이어폰",kind:"parcel",amount:89000,tax:19580,claimBy:3}}, {title:"탄소중립 생활 실천 퀴즈",channel:"public",type:"quiz",days:[-19],closeOn:-11,announceOn:-8,r:{outcome:"won",decidedOn:-8,prize:"커피 모바일 쿠폰",kind:"coupon",amount:4500,expiresOn:6},u:{receivedOn:-7}}, {title:"보습 핸드크림 3종 체험단",channel:"sns",type:"trial",days:[-21],closeOn:-14,announceOn:-11,r:{outcome:"won",decidedOn:-11,prize:"핸드크림 3종 세트",kind:"parcel",amount:null,reviewDue:2},u:{receivedOn:-7}}, {title:"겨울 코디 댓글 이벤트",channel:"musinsa",type:"draw",days:[-40],closeOn:-37,announceOn:-33,r:{outcome:"won",decidedOn:-33,prize:"적립 포인트",kind:"point",amount:10000},u:{receivedOn:-30}}, {title:"친구에게 공유하기 경품 이벤트",channel:"kakao",type:"draw",days:[-48],closeOn:-41,announceOn:-36,r:{outcome:"lost",decidedOn:-36}}, {title:"교통안전 OX 퀴즈",channel:"public",type:"quiz",days:[-44],closeOn:-38,announceOn:-30,r:{outcome:"lost",decidedOn:-30}}, {title:"스토어 찜 고객 감사 이벤트",channel:"naver",type:"draw",days:[-34],closeOn:-27,announceOn:-20,r:{outcome:"lost",decidedOn:-20}}, {title:"디저트 카페 방문 체험단",channel:"sns",type:"trial",days:[-29],closeOn:-25,announceOn:-22,r:{outcome:"lost",decidedOn:-22}}, {title:"동네 서점 스탬프 이벤트",channel:"etc",type:"draw",days:[-60],closeOn:-50,announceOn:-45,r:{outcome:"lost",decidedOn:-45}}, {title:"청년 정책 만족도 설문",channel:"public",type:"survey",days:[-17],closeOn:-10,announceOn:-5,r:{outcome:"lost",decidedOn:-5}}, {title:"채널 추가 감사 추첨",channel:"kakao",type:"draw",days:[-6],closeOn:-3,announceOn:0}, {title:"도서관 이용 실태 설문",channel:"public",type:"survey",days:[0],closeOn:1,announceOn:3}, {title:"매일 한 문제 상식 퀴즈",channel:"kakao",type:"quiz",days:[-2,-1,0],closeOn:null,announceOn:null}, {title:"홈카페 원두 샘플 이벤트",channel:"naver",type:"draw",days:[-15],closeOn:-8,announceOn:-2}, {title:"겨울철 화재 예방 퀴즈",channel:"public",type:"quiz",days:[],closeOn:0,announceOn:9}];

/* ============================================================
   개발용 원본 — 단계와 지표 계산 (기획서 그대로 복사)
   ============================================================ */
// 날짜는 기기 시각 기준 YYYY-MM-DD
const day = (n = 0) => {  const d = new Date();  d.setDate(d.getDate() + n);  return d.toLocaleDateString('sv-SE');};
// 예: 261222-kpztr
const newId = () => {  const abc = 'bcdfghjkmnpqrstvwxyz';  const tail = Array.from({ length: 5 }, () => abc[Math.floor(Math.random() * 20)]).join('');  return day().slice(2).replaceAll('-', '') + '-' + tail;};
// 기록의 단계
function stage(e, r, t = day()) {  if (r && !r.confirmed) return 'check';      // 피클이 찾은 결과, 확인 전
  if (r) return r.outcome;                    // won, lost
  if (!e.days.length) return e.closeOn && e.closeOn < t ? 'missed' : 'todo';
  return e.announceOn && e.announceOn < t ? 'overdue' : 'waiting';}
// 당첨 뒤의 단계
function winStep(r, u, t = day()) {  if (!u?.receivedOn) return 'claim';         // 받을 것
  if (r.kind === 'coupon' && !u.usedOn) return r.expiresOn && r.expiresOn < t ? 'expired' : 'use';
  if (r.reviewDue && !u.reviewedOn) return 'review';
  return 'done';}
function metrics(list, t = day()) {  const all = list.map(x => ({ ...x, s: stage(x.e, x.r, t) }));  const won = all.filter(x => x.s === 'won');  const done = won.length + all.filter(x => x.s === 'lost').length;  const sum = f => won.reduce((a, x) => a + f(x.r), 0);  return {
    joinedToday: all.filter(x => x.e.days.includes(t)).length,
    joined: all.filter(x => x.e.days.length).length,
    pending: all.filter(x => ['waiting', 'overdue', 'check'].includes(x.s)).length,
    won: won.length,
    rate: done >= 10 ? Math.round(won.length / done * 100) : null, // 결과가 10건부터 (그전에는 '집계 중')
    total: sum(r => r.amount ?? 0),
    unknown: won.filter(x => x.r.amount == null).length,
    net: sum(r => (r.amount ?? 0) - (r.tax ?? 0)),
  };
}
/* 제출 주체와 당첨 인원 메모 — 기존 기록에 없어도 안전하게 읽는다 */
function submitterOf(e) { return e && e.by === 'assistant' ? 'assistant' : 'user'; }
function submitterName(e) { return submitterOf(e) === 'assistant' ? '피클 제출' : '직접 제출'; }
function byTagHTML(e) {
  const s = submitterOf(e);
  return '<span class="by-tag ' + s + '">' + (s === 'assistant' ? '피클 제출' : '직접 제출') + '</span>';
}
function winnersOf(e) {
  if (!e) return null;
  let v = e.winners;
  if (typeof v === 'string') v = Number(String(v).replace(/[^0-9]/g, ''));
  if (typeof v !== 'number' || !isFinite(v) || v <= 0) return null;
  return Math.round(v);
}
function pendingDueDate(e) { return (e && (e.announceOn || e.closeOn)) || null; }
/* 발표 확인 대기: 응모했는데 결과 기록이 없고, 발표일(또는 발표일 미정이면 응모 마감)이 지난 건 */
function isDueResult(x, t = day()) {
  if (!x || !x.e || x.r) return false;
  if (!x.e.days || !x.e.days.length) return false;
  const a = x.e.announceOn, c = x.e.closeOn;
  return !!((a && a < t) || (!a && c && c < t));
}
function pendingCheck(x, t = day()) {
  return isDueResult(x, t) && !(x.u && x.u.pendingOn === t);
}
function wasNotYetToday(x, t = day()) {
  return isDueResult(x, t) && !!(x.u && x.u.pendingOn === t);
}
/* 결과 확인율과 실제 당첨률 — 발표일(없으면 응모 마감)이 지난 응모 기준 */
function resultStats(list, t = day()) {
  const applied = list.filter(x => x.e.days && x.e.days.length > 0);
  const due = applied.filter(x => (x.e.announceOn && x.e.announceOn < t) || (!x.e.announceOn && x.e.closeOn && x.e.closeOn < t));
  const confirmed = due.filter(x => x.r && x.r.confirmed);
  const won = confirmed.filter(x => x.r.outcome === 'won');
  const lost = confirmed.filter(x => x.r.outcome === 'lost');
  const checkPend = list.filter(x => x.r && !x.r.confirmed).length;
  return {
    due: due.length,
    checked: confirmed.length,
    checkRate: due.length ? Math.round(confirmed.length / due.length * 100) : null,
    decided: confirmed.length,
    won: won.length,
    lost: lost.length,
    actualRate: confirmed.length >= 10 ? Math.round(won.length / confirmed.length * 100) : null,
    checkPend: checkPend
  };
}
function channelStats(list, t = day()) {
  return CH.map(c => {
    const mine = list.filter(x => x.e.channel === c.id && x.e.days && x.e.days.length > 0);
    const won = mine.filter(x => stage(x.e, x.r, t) === 'won');
    const lost = mine.filter(x => stage(x.e, x.r, t) === 'lost');
    const decided = won.length + lost.length;
    const known = won.filter(x => x.r.amount != null);
    const netSum = known.reduce((a, x) => a + (x.r.amount ?? 0) - (x.r.tax ?? 0), 0);
    return {
      c: c, applied: mine.length, won: won.length, lost: lost.length, decided: decided,
      rate: decided >= 10 ? Math.round(won.length / decided * 100) : null,
      avgNet: known.length ? Math.round(netSum / known.length) : null,
      unknown: won.filter(x => x.r.amount == null).length,
      amt: won.reduce((a, x) => a + (x.r.amount ?? 0), 0),
      // rule of three: 발표 완료 10건 이상, 당첨 0건일 때 3/n 상한(%).
      ruleUpper: (decided >= 10 && won.length === 0) ? Math.round(3 / decided * 1000) / 10 : null
    };
  }).filter(r => r.applied > 0);
}
function fmtPct(n) {
  if (n == null || isNaN(n)) return '';
  return (Number.isInteger(n) ? String(n) : Number(n).toFixed(1)) + '%';
}
// 예시 데이터의 숫자를 날짜로 바꾼다. 저장하지 않고 화면에만 쓴다
const DATES = ['closeOn', 'announceOn', 'decidedOn', 'claimBy', 'expiresOn', 'reviewDue', 'receivedOn'];
const toDates = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) =>  [k, k === 'days' ? v.map(day) : DATES.includes(k) && v !== null ? day(v) : v]));
const samples = SEED.map(({ r, u, ...e }) => ({  e: toDates(e), r: r && { ...toDates(r), confirmed: true }, u: toDates(u),}));

/* ============================================================
   앱 상수
   ============================================================ */
const CH = [
  { id: 'public', name: '공공·설문' },
  { id: 'kakao', name: '카카오' },
  { id: 'musinsa', name: '무신사' },
  { id: 'naver', name: '네이버' },
  { id: 'sns', name: '인스타·SNS' },
  { id: 'etc', name: '기타' }
];
const CH_IDS = CH.map(c => c.id);
const CH_NAME = Object.fromEntries(CH.map(c => [c.id, c.name]));
const TYPES = [
  { id: 'quiz', name: '퀴즈' },
  { id: 'survey', name: '설문' },
  { id: 'draw', name: '추첨' },
  { id: 'trial', name: '체험단' }
];
const TYPE_IDS = TYPES.map(t => t.id);
const TYPE_NAME = Object.fromEntries(TYPES.map(t => [t.id, t.name]));
const KINDS = [
  { id: 'coupon', name: '모바일 쿠폰' },
  { id: 'parcel', name: '택배' },
  { id: 'point', name: '포인트' },
  { id: 'cash', name: '현금' },
  { id: 'visit', name: '방문' }
];
const KIND_IDS = KINDS.map(k => k.id);
const KIND_NAME = Object.fromEntries(KINDS.map(k => [k.id, k.name]));
const STATUS_NAME = { waiting: '발표 대기', overdue: '결과 확인 필요', check: '확인 전', won: '당첨', lost: '낙첨', todo: '응모 전', missed: '못 낸 응모' };
const STATUS_OPTS = [
  { v: '', label: '전체' },
  { v: 'applied', label: '응모함' },
  { v: 'pending', label: '발표 예정' },
  { v: 'waiting', label: '발표 대기' },
  { v: 'due', label: '발표 확인 대기' },
  { v: 'overdue', label: '결과 확인 필요' },
  { v: 'check', label: '확인 전' },
  { v: 'won', label: '당첨' },
  { v: 'lost', label: '낙첨' },
  { v: 'todo', label: '응모 전' },
  { v: 'missed', label: '못 낸 응모' }
];
const PERIOD_OPTS = [
  { v: '', label: '전체' },
  { v: 'today', label: '오늘' },
  { v: 'month', label: '이번 달' },
  { v: '3m', label: '최근 3개월' },
  { v: 'year', label: '올해' }
];
const DEF_GOAL = { perDay: 3, perMonth: null, amountPerMonth: null };
const DEF_FIND = { channels: ['public', 'naver'], want: ['coupon', 'point'], skip: ['parcel'] };
const DEF_LABEL = ['나'];
const DEF_UI = { theme: 'dark', hero: 'all' };
const DEF_META = { v: 1, sampleOff: false, goalAsked: false };
const CURRENT_V = 1;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
