// 비밀 재료와 오늘의 방. 낱말의 순서는 바꾸지 않는다. 바꾸면 이미 보낸 암호가 다른 방이 된다.
'use strict';
const FOODS = ('감자 고구마 당근 양파 대파 마늘 생강 고추 호박 오이 배추 토란 깻잎 버섯 콩나물 시금치 ' +
  '사과 포도 수박 참외 딸기 자두 살구 매실 유자 레몬 국수 만두 김밥 떡국 라면 된장 ' +
  '식초 설탕 소금 후추 참깨 새우 홍합 굴비 멸치 문어 꽃게 우유 치즈 버터 달걀 보리 ' +
  '찹쌀 팥죽 식혜 약과 송편 경단 호두 땅콩 연근 누룽지 미역 다시마 도토리묵 가래떡 고사리 토마토').split(' ');
const mark = (r, k, c, y) => (r * 5 + k * 3 + c * 7 + y) % 8;      // r는 방 번호 - 1, k는 함정, c는 칸, y는 줄

function toFoods(room, k, c, y) {
  const r = room - 1, v = r * 16384 + k * 2048 + c * 128 + y * 8 + mark(r, k, c, y);
  const s = (v * 40503 + 12345) % 262144;
  return [FOODS[s >> 12], FOODS[s >> 6 & 63], FOODS[s & 63]];
}
function fromText(text) {                                          // 붙여 넣은 글 전체를 받는다
  let t = text.split('비밀 재료').pop(), got = [];
  while (t && got.length < 3) {
    const w = FOODS.find(f => t.startsWith(f));
    if (w) got.push(FOODS.indexOf(w));
    t = t.slice(w ? w.length : 1);
  }
  if (got.length < 3) return null;
  const s = got[0] * 4096 + got[1] * 64 + got[2];
  const v = (s - 12345 + 262144) % 262144 * 227207 % 262144;
  const r = v >> 14, k = v >> 11 & 7, c = v >> 7 & 15, y = v >> 3 & 15;
  return r < 12 && y < 12 && (v & 7) === mark(r, k, c, y) ? { room: r + 1, k, c, y } : null;
}
const PLANT = [1, 2, 4, 6, 7, 8, 10, 11];           // 함정을 심을 수 있는 방
function plots(room) {                              // 심을 수 있는 칸. 빈칸이면서 바로 아래가 막힌 칸
  const map = gridOf(room), out = [], full = (c, r) => map[r] >> c & 1;
  for (let y = 2; y < 11; y++) for (let c = 0; c < 14; c++) if (!full(c, y) && full(c, y + 1) && !(y === room.at[1] && Math.abs(c - room.at[0]) < 2)) out.push([c, y]);
  return out;
}
function readGift(text) {                           // 붙여 넣은 글을 읽고, 정말 심을 수 있는 자리인지도 본다
  const q = fromText(String(text || '')); if (!q || !PLANT.includes(q.room)) return null;
  return plots(ROOMS[q.room - 1]).some(([c, y]) => c === q.c && y === q.y) ? q : null;
}
// 오늘의 방 60개. [방, 함정, 칸, 줄]. 자동 플레이어로 미리 검사한 것만 있다
const DAYS = [
  [6, 6, 12, 9], [7, 4, 13, 4], [11, 6, 12, 9], [6, 4, 10, 9], [7, 6, 13, 4], [4, 5, 13, 9], [11, 6, 13, 9], [10, 4, 4, 9], [4, 5, 12, 9], [6, 4, 9, 9], [11, 0, 13, 9], [2, 7, 9, 9],
  [1, 6, 12, 9], [4, 0, 13, 9], [10, 1, 13, 9], [11, 4, 12, 9], [8, 3, 12, 9], [7, 6, 4, 9], [6, 0, 12, 9], [1, 3, 11, 9], [7, 4, 7, 9], [10, 2, 3, 9], [2, 0, 13, 9], [6, 3, 13, 9],
  [11, 1, 13, 9], [7, 0, 6, 9], [8, 7, 6, 9], [2, 5, 12, 9], [1, 7, 9, 9], [8, 3, 13, 9], [2, 7, 8, 9], [1, 0, 13, 9], [11, 1, 12, 9], [8, 2, 11, 9], [6, 0, 13, 9], [1, 5, 13, 9],
  [2, 1, 13, 9], [4, 2, 7, 9], [7, 5, 7, 9], [10, 2, 11, 9], [2, 6, 12, 9], [4, 1, 13, 9], [8, 7, 9, 9], [10, 5, 4, 9], [1, 4, 12, 9], [8, 0, 12, 9], [11, 3, 13, 9], [1, 2, 12, 9],
  [10, 1, 12, 9], [2, 4, 12, 9], [4, 7, 6, 9], [10, 6, 11, 9], [6, 5, 10, 9], [4, 4, 12, 9], [10, 5, 3, 9], [8, 0, 13, 9], [6, 5, 12, 9], [7, 3, 13, 4], [4, 6, 12, 9], [1, 2, 13, 9],
];
const DAY_MS = 864e5, dayKey = ms => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);     // 한국 날짜
const dayNo = key => { const d = Math.round((Date.parse(key) - Date.parse('2027-01-01')) / DAY_MS); return (d % 60 + 60) % 60 + 1; };
const dayGift = key => { const [room, k, c, y] = DAYS[dayNo(key) - 1]; return { room, k, c, y }; };
