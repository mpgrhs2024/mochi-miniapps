'use strict';
// 한 탕 한 마리 (4/14) 색과 붓. 탕 여덟 가지의 이름과 색, 둥근 탕 모양, 캔버스 도우미

// 글자 하나가 탕 하나다. boards.js와 days.js의 판도 이 글자로 적혀 있다.
//   water 물, deep 짙은 물(무늬와 그림자), lit 밝은 물(물결), tile 물 밖의 가장자리
HT.BATHS = {
  y: { name: '유자탕', water: '#F7C545', deep: '#D9930F', lit: '#FFE79A', word: '#6E4600' },
  n: { name: '냉탕', water: '#62B8E6', deep: '#2C82B8', lit: '#C5EAFB', word: '#0B4A70' },
  j: { name: '장미탕', water: '#F09FB4', deep: '#CC5F7E', lit: '#FFDCE4', word: '#7C1F3B' },
  s: { name: '쑥탕', water: '#7FB868', deep: '#4B8238', lit: '#CDE8BD', word: '#234A15' },
  m: { name: '우유탕', water: '#FBF4E6', deep: '#CDBB98', lit: '#FFFFFF', word: '#5C4A28' },
  c: { name: '숯탕', water: '#66717E', deep: '#38424D', lit: '#A9B4BF', word: '#20272E' },
  l: { name: '라벤더탕', water: '#AD9BE0', deep: '#7662B4', lit: '#E2D9FA', word: '#3D2A78' },
  h: { name: '황토탕', water: '#D18E5C', deep: '#A05E2F', lit: '#F1C9A6', word: '#5A2D0E' },
};
HT.ORDER = 'ynjsmclh';

HT.PAINT = {
  day: { rim: '#FFFDF7', rimEdge: '#C9BBA2', deck: '#C79A6B', deckLine: '#A87C50', ink: '#2B211B', stone: '#CFCDC2', stoneLit: '#F1EFE6', rope: '#E3A44A', no: '#C2351F', steam: '255,255,255' },
  night: { rim: '#E9DEC9', rimEdge: '#8E7B5F', deck: '#5B4130', deckLine: '#432E21', ink: '#1E1713', stone: '#C3C1B6', stoneLit: '#E6E3D8', rope: '#DB9A3E', no: '#D8402A', steam: '255,244,224' },
};

HT.ink = (() => {
  const TAU = Math.PI * 2;
  // 화면 배율에 맞춘 캔버스. 돌려주는 g는 css px로 그린다
  const fit = (canvas, w, h, most = 3) => {
    const k = Math.min(window.devicePixelRatio || 1, most);
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    const g = canvas.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = g.lineCap = 'round';
    return g;
  };
  // 화면에 붙이지 않는 그림판
  const sheet = (w, h, k) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k));
    const g = canvas.getContext('2d');
    g.scale(k, k); g.lineJoin = g.lineCap = 'round';
    return g;
  };
  const oval = (g, x, y, rx, ry = rx, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU); };
  const box = (g, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  // 씨앗이 같으면 언제나 같은 수가 나오는 주사위
  const dice = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  // 탕 하나의 테두리를 한 바퀴씩 따라간 꼭짓점 목록. 안쪽이 언제나 오른손 쪽이다
  const loops = (n, map, tub) => {
    const is = (r, c) => r >= 0 && c >= 0 && r < n && c < n && map[r * n + c] === tub, from = {};
    const add = (r, c, dr, dc) => { (from[r + ',' + c] = from[r + ',' + c] || []).push([dr, dc]); };
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!is(r, c)) continue;
      if (!is(r - 1, c)) add(r, c, 0, 1);
      if (!is(r, c + 1)) add(r, c + 1, 1, 0);
      if (!is(r + 1, c)) add(r + 1, c + 1, 0, -1);
      if (!is(r, c - 1)) add(r + 1, c, -1, 0);
    }
    const found = [];
    for (const start of Object.keys(from)) while (from[start] && from[start].length) {
      let [r, c] = start.split(',').map(Number), way = from[start].pop();
      const points = [], first = way;
      for (;;) {
        const r2 = r + way[0], c2 = c + way[1], key = r2 + ',' + c2;
        if (key === start && !(from[key] || []).length) { if (way[0] !== first[0] || way[1] !== first[1]) points.push([r2, c2, way, first]); break; }
        // 네 갈래에서는 오른쪽으로 꺾어서, 모서리만 닿은 칸이 이어지지 않게 한다
        const list = from[key], right = list.findIndex(([dr, dc]) => dr === way[1] && dc === -way[0]);
        const next = list.splice(right < 0 ? 0 : right, 1)[0];
        if (next[0] !== way[0] || next[1] !== way[1]) points.push([r2, c2, way, next]);
        [r, c] = [r2, c2]; way = next;
        if (key === start && next === first) break;
      }
      found.push(points);
    }
    return found;
  };
  // 테두리에서 gap만큼 안으로 들어간, 모서리가 둥근 길
  const pool = (n, map, tub, cell, gap, round) => {
    const path = new Path2D();
    for (const points of loops(n, map, tub)) {
      const at = points.map(([r, c, a, b]) => [c * cell + gap * (-a[0] - b[0]), r * cell + gap * (a[1] + b[1])]);
      at.forEach((p, i) => {
        const before = at[(i + at.length - 1) % at.length], after = at[(i + 1) % at.length];
        const room = Math.min(Math.hypot(p[0] - before[0], p[1] - before[1]), Math.hypot(p[0] - after[0], p[1] - after[1])) / 2;
        if (!i) path.moveTo((p[0] + before[0]) / 2, (p[1] + before[1]) / 2);
        path.arcTo(p[0], p[1], after[0], after[1], Math.min(round, room));
      });
      path.closePath();
    }
    return path;
  };
  // 안 된다는 표
  const cross = (g, x, y, r) => {
    oval(g, x, y, r * 1.5); g.fillStyle = '#FFFDF7'; g.fill(); g.lineWidth = r * .28; g.strokeStyle = '#3A271C'; g.stroke();
    g.beginPath(); for (const k of [-1, 1]) { g.moveTo(x - r * .7, y - r * .7 * k); g.lineTo(x + r * .7, y + r * .7 * k); } g.lineWidth = r * .5; g.strokeStyle = '#C2351F'; g.stroke();
  };
  return { TAU, fit, sheet, oval, box, dice, pool, loops, cross };
})();
