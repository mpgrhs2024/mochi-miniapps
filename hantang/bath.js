'use strict';
// 한 탕 한 마리 (6/14) 탕과 물. 색을 못 가려도 구분되게 탕마다 무늬가 다르다.
HT.bath = (() => {
  const { TAU, oval, box, dice, pool } = HT.ink;

  // 무늬 하나씩. (x, y)에 크기 s(한 칸)로 그린다. p는 탕의 색, d는 주사위
  const MOTIF = {
    y(g, x, y, s, p, d) { // 유자: 반으로 자른 단면
      const r = s * (.085 + d() * .035);
      oval(g, x, y, r); g.fillStyle = p.deep; g.fill(); oval(g, x, y, r * .8); g.fillStyle = p.lit; g.fill();
      g.beginPath(); const a = d() * TAU; for (let i = 0; i < 4; i++) { const t = a + i * Math.PI / 4; g.moveTo(x + Math.cos(t) * r * .7, y + Math.sin(t) * r * .7); g.lineTo(x - Math.cos(t) * r * .7, y - Math.sin(t) * r * .7); }
      g.lineWidth = s * .016; g.strokeStyle = p.deep; g.stroke();
    },
    n(g, x, y, s, p, d) { // 냉탕: 물결 두 줄
      for (const [dx, dy] of [[0, 0], [s * .06, s * .075]]) { g.beginPath(); g.moveTo(x - s * .13 + dx, y + dy); g.quadraticCurveTo(x - s * .065 + dx, y - s * .06 + dy, x + dx, y + dy); g.quadraticCurveTo(x + s * .065 + dx, y + s * .06 + dy, x + s * .13 + dx, y + dy); g.lineWidth = s * .035; g.strokeStyle = dy ? p.deep : p.lit; g.globalAlpha = dy ? .55 : 1; g.stroke(); g.globalAlpha = 1; }
    },
    j(g, x, y, s, p, d) { // 장미: 꽃잎
      const r = s * .085, a = d() * TAU;
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.5, r * .3, -r, -r * 1.1, 0, -r * .5); g.bezierCurveTo(r, -r * 1.1, r * 1.5, r * .3, 0, r); g.fillStyle = p.deep; g.fill(); g.beginPath(); g.moveTo(0, r * .7); g.quadraticCurveTo(-r * .1, 0, 0, -r * .35); g.lineWidth = s * .018; g.strokeStyle = p.lit; g.stroke(); g.restore();
    },
    s(g, x, y, s, p, d) { // 쑥: 갈래 잎
      g.save(); g.translate(x, y); g.rotate(d() * TAU); g.fillStyle = p.deep;
      for (const [a, l] of [[0, .13], [-.8, .1], [.8, .1]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, s * .03); g.quadraticCurveTo(-s * .045, -s * l * .5, 0, -s * l); g.quadraticCurveTo(s * .045, -s * l * .5, 0, s * .03); g.fill(); g.restore(); }
      g.restore();
    },
    m(g, x, y, s, p, d) { // 우유: 감기는 무늬
      const a = d() * TAU; g.beginPath(); for (let t = 0; t <= 14; t++) { const q = a + t * .62, r = s * (.02 + t * .0072); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r, y + Math.sin(q) * r * .8); }
      g.lineWidth = s * .034; g.strokeStyle = p.deep; g.globalAlpha = .8; g.stroke(); g.globalAlpha = 1;
    },
    c(g, x, y, s, p, d) { // 숯: 까만 토막과 반짝이
      g.save(); g.translate(x, y); g.rotate(d() * Math.PI); box(g, -s * .1, -s * .038, s * .2, s * .076, s * .02); g.fillStyle = p.deep; g.fill(); g.beginPath(); g.moveTo(-s * .06, -s * .012); g.lineTo(s * .045, -s * .012); g.lineWidth = s * .018; g.strokeStyle = p.lit; g.stroke(); g.restore();
    },
    l(g, x, y, s, p, d) { // 라벤더: 알갱이가 달린 줄기
      g.save(); g.translate(x, y); g.rotate((d() - .5) * 1.4); g.beginPath(); g.moveTo(0, s * .12); g.lineTo(0, -s * .04); g.lineWidth = s * .02; g.strokeStyle = p.deep; g.stroke(); g.fillStyle = p.deep;
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { oval(g, side * s * (.03 - i * .004), -s * (.0 + i * .034), s * .021, s * .024); g.fill(); }
      g.restore();
    },
    h(g, x, y, s, p, d) { // 황토: 고인 진흙의 결
      for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y, s * (.045 + i * .042), s * (.026 + i * .026), 0, .2 + i * .3, TAU * .86 + i * .2); g.lineWidth = s * .023; g.strokeStyle = p.deep; g.stroke(); }
    },
  };

  // 움직이지 않는 바탕을 한 번만 그린다. bare면 마루를 빼고 탕만 그린다. 돌려주는 pools는 탕마다의 물 모양
  const paint = (g, board, cell, night, bare) => {
    const { n, map, tubs } = board, look = night ? HT.PAINT.night : HT.PAINT.day, full = n * cell, pools = [];
    const rim = Math.max(1, cell * .022), wet = Math.max(3.4, cell * .098), round = cell * .3;
    if (!bare) { g.fillStyle = look.deck; g.fillRect(-20, -20, full + 40, full + 40); }
    tubs.forEach((letter, t) => {
      const p = HT.BATHS[letter], d = dice(t * 977 + n * 31 + map.indexOf(t)), outer = pool(n, map, t, cell, rim, round * 1.15), inner = pool(n, map, t, cell, wet, round);
      pools[t] = inner;
      g.save(); g.translate(0, cell * .03); g.fillStyle = look.rimEdge; g.fill(outer, 'evenodd'); g.restore();
      g.fillStyle = look.rim; g.fill(outer, 'evenodd');
      g.save(); g.clip(inner, 'evenodd');
      g.fillStyle = p.water; g.fillRect(0, 0, full, full);
      // 칸 사이의 타일 줄. 물 밑으로 비친다
      g.strokeStyle = p.deep; g.lineWidth = Math.max(1.3, cell * .032); g.globalAlpha = .85; g.beginPath();
      map.forEach((v, i) => {
        if (v !== t) return;
        const r = Math.floor(i / n), c = i % n;
        if (c < n - 1 && map[i + 1] === t) { g.moveTo((c + 1) * cell, (r + .08) * cell); g.lineTo((c + 1) * cell, (r + .92) * cell); }
        if (r < n - 1 && map[i + n] === t) { g.moveTo((c + .08) * cell, (r + 1) * cell); g.lineTo((c + .92) * cell, (r + 1) * cell); }
      });
      g.stroke(); g.globalAlpha = 1;
      map.forEach((v, i) => {
        if (v !== t) return;
        const x = i % n * cell, y = Math.floor(i / n) * cell;
        for (const [px, py] of [[.24, .24], [.77, .76]]) MOTIF[letter](g, x + (px + (d() - .5) * .07) * cell, y + (py + (d() - .5) * .07) * cell, cell, p, d);
      });
      // 위쪽 벽 그늘과 아래쪽 물빛
      g.lineWidth = cell * .16; g.strokeStyle = p.deep; g.globalAlpha = .38; g.save(); g.translate(0, -cell * .02); g.stroke(inner); g.restore();
      g.globalAlpha = 1; g.restore();
      g.lineWidth = Math.max(1, cell * .028); g.strokeStyle = p.word; g.globalAlpha = .55; g.stroke(inner); g.globalAlpha = 1;
    });
    return pools;
  };

  // 막음돌. mine이면 내가 놓은 것(새끼줄로 묶은 돌), 아니면 앉은 수달 때문에 저절로 놓인 조약돌
  const stone = (g, x, y, cell, mine, look, pop = 1) => {
    if (pop <= 0) return;
    g.save(); g.translate(x, y); g.scale(pop, pop);
    const r = cell * (mine ? .22 : .1), w = Math.max(1.2, cell * (mine ? .034 : .026));
    oval(g, 0, r * .42, r * 1.1, r * .8); g.fillStyle = 'rgba(30,22,18,.26)'; g.fill();
    oval(g, 0, 0, r, r * .86, -.1); g.fillStyle = look.stone; g.fill();
    oval(g, -r * .2, -r * .3, r * .55, r * .3, -.3); g.fillStyle = look.stoneLit; g.fill();
    if (mine) {
      g.save(); oval(g, 0, 0, r, r * .86, -.1); g.clip();
      for (const [color, wide] of [[look.ink, .115], [look.rope, .066]]) { g.beginPath(); g.moveTo(-r * .85, -r * .75); g.lineTo(r * .85, r * .75); g.moveTo(r * .85, -r * .75); g.lineTo(-r * .85, r * .75); g.lineWidth = cell * wide; g.strokeStyle = color; g.stroke(); }
      g.restore();
    }
    oval(g, 0, 0, r, r * .86, -.1); g.lineWidth = w; g.strokeStyle = look.ink; g.stroke();
    g.restore();
  };

  // 김 한 가닥. t는 0(물 위)에서 1(사라짐)
  const puff = (g, x, y, size, t, tint, power = 1) => {
    const a = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * power;
    if (a <= .01) return;
    const r = size * (.3 + t * .5), shade = g.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, `rgba(${tint},${a})`); shade.addColorStop(.5, `rgba(${tint},${a * .45})`); shade.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = shade; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return { paint, stone, puff, MOTIF };
})();
