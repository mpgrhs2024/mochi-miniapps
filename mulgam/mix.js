'use strict';
// 물감 한 방울 (1/13) 물감 섞기, 색 재기, 날짜, 오늘의 쪽 만들기. 화면은 모른다.
const MG = {};

// 다섯 물감. 방울 수는 언제나 이 순서로 적는다: '21000'은 빨강 둘, 노랑 하나.
MG.PAINT = ['빨강', '노랑', '파랑', '하양', '검정'];
MG.SIZES = [2, 3, 4, 5, 6];   // 그림 한 장의 다섯 색에 드는 방울 수. 모두 더하면 20방울이다.
MG.look = n => 7 - n;         // 색을 보여 주는 초. 방울이 하나 늘 때마다 1초 줄어든다.

// ── 물감 섞기 ──
// 진짜 물감처럼 섞이게 빛의 파장 16칸(400~700nm)마다 흡수와 산란의 비를 더한다(쿠벨카-뭉크 방식).
// 물감 곡선은 이 앱을 위해 새로 정한 숫자이고, 한 방울의 세기가 비슷하게 느껴지도록 물감마다 무게를 달리했다.
const INK = [
  [1.511, 1.103, 1.109, 1.575, 2.63, 3.979, 4.771, 4.78, 3.406, 0.8315, 0.061, 0.005725, 0.002787, 0.002524, 0.002497, 0.002494],
  [10.11, 10.1, 10.03, 9.467, 6.178, 1.258, 0.07598, 0.009608, 0.004702, 0.004267, 0.004221, 0.004216, 0.004215, 0.004215, 0.004215, 0.004215],
  [0.6145, 0.2013, 0.06408, 0.03554, 0.06767, 0.2277, 0.7232, 1.896, 3.665, 4.918, 5.307, 5.252, 4.487, 2.442, 1.186, 0.9336],
  Array(16).fill(0.003173),
  Array(16).fill(2.229),
];
const POWER = [0.5, 1.6, 0.6, 5, 0.22];
const LIGHT = [ // 파장마다 화면의 빨강, 초록, 파랑에 보태는 몫
  [0.0008, 0.0214, 0.0527, -0.002, -0.0638, -0.1303, -0.1788, -0.1117, 0.0786, 0.2935, 0.4122, 0.3603, 0.1892, 0.063, 0.0134, 0.0016],
  [-0.001, -0.0174, -0.0472, -0.0216, 0.0432, 0.1288, 0.2499, 0.2996, 0.2418, 0.1359, 0.0296, -0.02, -0.0172, -0.0049, 0, 0.0004],
  [0.01, 0.1222, 0.3642, 0.3919, 0.1815, 0.0451, -0.01, -0.0311, -0.0312, -0.0229, -0.0121, -0.0048, -0.0017, -0.0007, -0.0003, -0.0001],
];
// 방울 수 다섯 개를 화면 색 [빨강, 초록, 파랑] 0~255로
MG.mix = drops => {
  let power = 0;
  for (let i = 0; i < 5; i++) power += drops[i] * POWER[i];
  const line = [0, 0, 0];
  for (let k = 0; k < 16; k++) {
    let ks = 0;
    for (let i = 0; i < 5; i++) ks += drops[i] * INK[i][k];
    ks /= power;
    const back = 1 + ks - Math.sqrt(ks * ks + 2 * ks);
    for (let c = 0; c < 3; c++) line[c] += back * LIGHT[c][k];
  }
  return line.map(v => {
    v = Math.min(1, Math.max(0, v));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  });
};
MG.count = text => [...text].map(Number);
MG.css = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
MG.rgb = css => [1, 3, 5].map(i => parseInt(css.slice(i, i + 2), 16));
// 두 답에서 같은 방울이 몇 개인지
MG.hits = (a, b) => a.reduce((sum, v, i) => sum + Math.min(v, b[i]), 0);

// ── 색 재기 ── 눈에 보이는 차이와 비슷한 자(OKLab)로 잰다. [밝기, 붉은 쪽, 노란 쪽] × 100
MG.eye = rgb => {
  const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.05144599 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.08830246 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [21.04542553 * l + 79.3617785 * m - 0.40720468 * s, 197.79984951 * l - 242.8592205 * m + 45.05937099 * s, 2.59040371 * l + 78.27717662 * m - 80.8675766 * s];
};
// 두 색의 거리. 색조 차이가 밝기 차이보다 눈에 잘 띄어서 두 배로 친다.
MG.far = (a, b) => Math.hypot(a[0] - b[0], 2 * (a[1] - b[1]), 2 * (a[2] - b[2]));
MG.vivid = eye => Math.hypot(eye[1], eye[2]);

// ── 날짜와 쪽 ── 한국 날짜로 하루에 한 장. 서버 없이 누구에게나 같은 문제가 나온다.
MG.day = (now = +new Date()) => new Date(now + 9 * 3600000).toISOString().slice(0, 10);
const FIRST = Date.UTC(2026, 11, 24), DAY = 86400000;
MG.nth = day => Math.round((Date.parse(day + 'T00:00:00Z') - FIRST) / DAY);   // 첫날부터 며칠째인지
// 계절마다 나오는 그림 번호(words.js의 순서). 눈 온 날은 겨울에만, 바다는 여름에만 나온다.
const SEASON = [
  [6, 7, 8, 1, 3, 9, 2, 4, 0, 11],       // 12, 1, 2월
  [10, 13, 3, 11, 7, 4, 2, 1],           // 3, 4, 5월
  [5, 11, 3, 7, 4, 2, 1],                // 6, 7, 8월
  [12, 10, 3, 11, 7, 4, 8, 2, 1, 9],     // 9, 10, 11월
];
// 첫날부터 하루씩 세어, 그 계절 그림 가운데 가장 오래전에 나온 것을 고른다. 떡국은 1월 1일에 꼭 나오고 12월에는 쉰다.
MG.picOf = day => {
  const last = Array(14).fill(-99);
  let id = 0;
  for (let d = 0, end = Math.max(0, MG.nth(day)); d <= end; d++) {
    const at = new Date(FIRST + d * DAY).toISOString().slice(5, 10);
    const list = SEASON[Math.floor(Number(at.slice(0, 2)) % 12 / 3)].filter(v => v || at < '12');
    id = at === '01-01' ? 0 : list.reduce((a, b) => (last[b] < last[a] ? b : a));
    last[id] = d;
  }
  return id;
};
// 글자를 씨앗으로 하는 주사위(FNV-1a → mulberry32). 같은 글자면 어느 기기에서나 같은 값이 나온다.
MG.dice = text => {
  let h = 0x811C9DC5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return () => {
    h = (h + 0x6D2B79F5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// 그림의 다섯 곳에 방울 2, 3, 4, 5, 6개짜리 문제를 하나씩 나눠 준다. [{ part, goal }] 다섯 개를 방울이 적은 것부터 돌려준다.
// ink가 참이면 수묵화다. 하양과 검정만 쓴다.
MG.sheet = (seed, id, ink) => {
  const dice = MG.dice(seed), pick = list => list[Math.floor(dice() * list.length)], parts = MG.PICS[id].parts;
  const goals = (part, n) => ink ? MG.INK[n] : part.goals.filter(g => MG.count(g).reduce((a, b) => a + b) === n);
  const ways = [];
  const share = used => {
    if (used.length === 5) { ways.push(used); return; }
    parts.forEach((part, i) => { if (!used.includes(i) && goals(part, used.length + 2).length) share([...used, i]); });
  };
  share([]);
  return pick(ways).map((i, k) => ({ part: i, goal: MG.count(pick(goals(parts[i], k + 2))) }));
};
MG.INK = { 2: ['00011'], 3: ['00021', '00012'], 4: ['00031', '00022', '00013'], 5: ['00041', '00032', '00023', '00014'], 6: ['00051', '00042', '00033', '00024', '00015'] };
MG.dayPage = (day, ink) => ({ day, id: MG.picOf(day), rounds: MG.sheet('mulgam ' + day, MG.picOf(day), ink) });
MG.bookPage = (no, ink) => { const id = Math.floor(MG.dice('page ' + no)() * 14); return { no, id, rounds: MG.sheet('sheet ' + no, id, ink) }; };
