/* ① 과일 11단계, 드롭 확률, 시드 난수 */

// 논리 좌표. 화면 크기와 상관없이 물리는 늘 이 좌표에서 계산한다. (단위 px)
const BOARD = { W: 360, H: 600, dangerY: 112, floorY: 592, spawnY: 56 };

// r 반지름, d 밀도, e 반발, mu 마찰, pts 이 과일 두 알이 합쳐질 때의 점수, season 제철 달(시작, 끝)
// color: hi 하이라이트, body 본체, low 그림자, mark 무늬, stem 꼭지, face 얼굴 선
const FRUITS = [
  { lv: 1,  id: 'mulberry',    name: '오디',   r: 14, d: 1.00, e: 0.18, mu: 0.42, pts: 1,  season: [5, 6],
    color: { hi: '#B48ABD', body: '#66346F', low: '#36183F', mark: '#8A5596', stem: '#7D9A4C', face: '#FFF3E0' } },
  { lv: 2,  id: 'cherry',      name: '앵두',   r: 18, d: 0.96, e: 0.20, mu: 0.30, pts: 3,  season: [6, 7],
    color: { hi: '#FBB3A6', body: '#DB3A34', low: '#8F1C24', mark: '#AF2830', stem: '#7A8F3A', face: '#FFF3E0' } },
  { lv: 3,  id: 'maesil',      name: '매실',   r: 23, d: 0.92, e: 0.18, mu: 0.34, pts: 6,  season: [5, 7],
    color: { hi: '#DDEAA6', body: '#93B548', low: '#557A2A', mark: '#6E9636', stem: '#7A6238', face: '#2A2D3A' } },
  { lv: 4,  id: 'apricot',     name: '살구',   r: 29, d: 0.88, e: 0.16, mu: 0.36, pts: 10, season: [6, 7],
    color: { hi: '#FDDDA6', body: '#F0A04B', low: '#C2662A', mark: '#E2683F', stem: '#7A5A34', face: '#2A2D3A' } },
  { lv: 5,  id: 'plum',        name: '자두',   r: 35, d: 0.84, e: 0.14, mu: 0.32, pts: 15, season: [7, 8],
    color: { hi: '#E193AF', body: '#A62F5B', low: '#5E1538', mark: '#D9AFC8', stem: '#5F7A35', face: '#FFF3E0' } },
  { lv: 6,  id: 'fig',         name: '무화과', r: 42, d: 0.80, e: 0.10, mu: 0.42, pts: 21, season: [9, 10],
    color: { hi: '#C4BEE0', body: '#6F5F9C', low: '#3E3465', mark: '#9A8DC2', stem: '#7C9A4A', face: '#FFF3E0' } },
  { lv: 7,  id: 'yuja',        name: '유자',   r: 50, d: 0.76, e: 0.10, mu: 0.44, pts: 28, season: [11, 12],
    color: { hi: '#FDF2A8', body: '#F0C62E', low: '#B7870F', mark: '#CF9C18', stem: '#4F7F3A', face: '#2A2D3A' } },
  { lv: 8,  id: 'pomegranate', name: '석류',   r: 58, d: 0.72, e: 0.08, mu: 0.40, pts: 36, season: [9, 12],
    color: { hi: '#F9AF9C', body: '#DC5548', low: '#8E2530', mark: '#B53C38', stem: '#6C8C3F', face: '#FFF3E0' } },
  { lv: 9,  id: 'pear',        name: '배',     r: 67, d: 0.68, e: 0.08, mu: 0.42, pts: 45, season: [8, 10],
    color: { hi: '#F6E2B0', body: '#D4A862', low: '#94682E', mark: '#A67A3B', stem: '#6A4B2A', face: '#2A2D3A' } },
  { lv: 10, id: 'melon',       name: '참외',   r: 75, d: 0.64, e: 0.06, mu: 0.38, pts: 55, season: [6, 8],
    color: { hi: '#FFF3B0', body: '#F6CB2F', low: '#BD8710', mark: '#FFFBEA', stem: '#7D9A45', face: '#2A2D3A' } },
  { lv: 11, id: 'watermelon',  name: '수박',   r: 85, d: 0.60, e: 0.05, mu: 0.40, pts: 66, season: [6, 8],
    color: { hi: '#B6D898', body: '#559F50', low: '#1F5A35', mark: '#1D4D33', stem: '#5D7A38', face: '#FFF3E0' } },
];
for (const f of FRUITS) f.mass = f.d * f.r * f.r / 196; // 오디 한 알 = 1
const MAX_LV = FRUITS.length;

// 드롭 확률. 주머니(bag)에 든 10알을 섞어 하나씩 꺼내므로 10수마다 비율이 정확히 맞는다.
const DROP_POOL = [
  { until: 25,       bag: [3, 3, 2, 1, 1] }, // 6~25수   1~5단계 30 30 20 10 10 %
  { until: Infinity, bag: [2, 2, 2, 2, 2] }, // 26수부터 모두 20 %
];
// 첫 5수는 세 묶음 가운데 하나. 어느 묶음이든 5수 안에 네 번 합칠 수 있다.
const OPENINGS = [[1, 1, 2, 3, 4], [1, 2, 1, 3, 4], [2, 1, 1, 3, 4]];

// 32비트 시드 난수. 같은 시드는 어느 기기에서나 같은 순서를 낸다.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 글자를 32비트 정수로 (FNV-1a)
function hash32(text) {
  let h = 0x811C9DC5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

// 오늘 날짜. 기기 시간대와 상관없이 한국 시각 자정에 바뀐다.
function todayKST(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
const dailySeed = (date) => hash32('wm-daily-v1:' + date);
const randomSeed = () => (Math.random() * 4294967296) >>> 0;

// n번째 수에 나올 과일은 시드와 순서로만 정해진다. 상자 상태를 보지 않으므로 모두에게 같다.
function createDropper(seed) {
  const rnd = mulberry32(seed);
  const queue = OPENINGS[Math.floor(rnd() * OPENINGS.length)].slice();
  let count = 0;
  function refill() {
    const phase = DROP_POOL.find((p) => count + 1 <= p.until);
    const bag = [];
    phase.bag.forEach((n, i) => { for (let k = 0; k < n; k++) bag.push(i + 1); });
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    queue.push(...bag);
  }
  return {
    next() { if (!queue.length) refill(); count++; return queue.shift(); },
    get count() { return count; },
  };
}
