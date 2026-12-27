'use strict';
// 한 탕 한 마리 (5/14) 수달. 한 칸을 100으로 보고 그린다. 가운데가 (0, 0)이고 물은 y = 20에서 시작한다.
HT.otter = (() => {
  const { TAU, oval, box } = HT.ink;
  const FUR = '#94643F', DARK = '#6B4329', CREAM = '#F8E7CC', NOSE = '#35241C', LINE = '#3A271C', PINK = '#F08C7C', WHITE = '#FFFDF6';

  const line = (g, w) => { g.lineWidth = w; g.strokeStyle = LINE; g.stroke(); };
  const fill = (g, color, w) => { g.fillStyle = color; g.fill(); if (w) line(g, w); };

  // 넓적하고 정수리가 낮은 머리
  const skull = g => {
    g.beginPath(); g.moveTo(0, -37);
    g.bezierCurveTo(20, -38, 32, -28, 34, -13);
    g.bezierCurveTo(36, 3, 24, 13, 0, 13);
    g.bezierCurveTo(-24, 13, -36, 3, -34, -13);
    g.bezierCurveTo(-32, -28, -20, -38, 0, -37);
    g.closePath();
  };

  // 손님마다 다른 차림. 머리 위에 그린다
  const WEAR = {
    towel(g, w) { g.save(); g.translate(1, -38); g.rotate(-.05); box(g, -17, -9, 34, 12, 5); fill(g, WHITE, w); g.beginPath(); g.moveTo(-17, -3); g.lineTo(17, -3); g.lineWidth = w * .8; g.strokeStyle = '#D9513C'; g.stroke(); g.restore(); },
    lamb(g, w) {
      g.beginPath(); g.moveTo(-31, -17); g.bezierCurveTo(-30, -44, 30, -44, 31, -17); g.bezierCurveTo(16, -26, -16, -26, -31, -17); g.closePath(); fill(g, '#F6B8C0', w);
      for (const s of [-1, 1]) { oval(g, s * 33, -21, 12, 12); fill(g, '#F6B8C0', w); g.beginPath(); g.arc(s * 33, -21, 6, 0, TAU * .8); line(g, w * .8); }
    },
    bowl(g, w) { g.beginPath(); g.moveTo(-27, -27); g.bezierCurveTo(-25, -52, 25, -52, 27, -27); g.closePath(); fill(g, '#F6C93C', w); box(g, -32, -30, 64, 7, 3.5); fill(g, '#F6C93C', w); g.beginPath(); g.moveTo(-15, -39); g.quadraticCurveTo(-11, -44, -4, -45); g.lineWidth = w * 1.1; g.strokeStyle = '#FFF0B0'; g.stroke(); },
    yuzu(g, w) { oval(g, 0, -45, 13, 12); fill(g, '#F9BE2E', w); g.beginPath(); g.moveTo(1, -57); g.quadraticCurveTo(12, -66, 19, -58); g.quadraticCurveTo(11, -53, 1, -57); fill(g, '#5E9C46', w * .8); for (const [x, y] of [[-5, -47], [3, -42], [6, -49]]) { oval(g, x, y, 1.3); g.fillStyle = '#C98210'; g.fill(); } },
    egg(g, w) { for (const [x, y, t] of [[-9, -42, -.25], [9, -42, .25]]) { oval(g, x, y, 9, 11, t); fill(g, '#C98B62', w); oval(g, x - 3, y - 4, 2, 3, t); g.fillStyle = '#E9BE9D'; g.fill(); } },
    duck(g, w) { g.beginPath(); g.moveTo(-15, -44); g.bezierCurveTo(-19, -34, 15, -31, 17, -44); g.quadraticCurveTo(8, -45, 4, -45); g.closePath(); fill(g, '#FFD23F', w); oval(g, -2, -52, 9, 8.5); fill(g, '#FFD23F', w); g.beginPath(); g.moveTo(-10, -53); g.lineTo(-18, -50); g.lineTo(-10, -47); g.closePath(); fill(g, '#F0803C', w * .8); oval(g, -4, -54, 1.6); g.fillStyle = LINE; g.fill(); },
    perm(g, w) { const curls = [[-28, -22], [-26, -34], [-15, -43], [0, -46], [15, -43], [26, -34], [28, -22]]; curls.forEach(([x, y]) => { oval(g, x, y, 10, 10); fill(g, '#4A3A44', w); }); curls.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4.5, .4, TAU * .75); g.lineWidth = w * .7; g.strokeStyle = '#8C7583'; g.stroke(); }); g.beginPath(); g.moveTo(-26, -28); g.bezierCurveTo(-14, -42, 14, -42, 26, -28); g.bezierCurveTo(12, -31, -12, -31, -26, -28); g.fillStyle = '#4A3A44'; g.fill(); },
    cap(g, w) { g.beginPath(); g.moveTo(-32, -20); g.bezierCurveTo(-33, -52, 33, -52, 32, -20); g.bezierCurveTo(16, -28, -16, -28, -32, -20); g.closePath(); fill(g, '#5DB7C9', w); for (const [x, y] of [[-17, -33], [1, -41], [18, -33]]) { for (let i = 0; i < 5; i++) { oval(g, x + Math.cos(i * TAU / 5) * 4, y + Math.sin(i * TAU / 5) * 4, 2.8); g.fillStyle = WHITE; g.fill(); } oval(g, x, y, 2.2); g.fillStyle = '#F6C93C'; g.fill(); } },
    leaf(g, w) { g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(-1, -44, 1, -48); line(g, w); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(1, -47); g.bezierCurveTo(s * 4, -62, s * 22, -60, s * 21, -52); g.bezierCurveTo(s * 15, -44, s * 6, -44, 1, -47); fill(g, '#7DB85C', w); } },
    flower(g, w) { const petals = [[-26, -28, '#F29BB0'], [-14, -37, '#FFFDF6'], [0, -41, '#F6C93C'], [14, -37, '#FFFDF6'], [26, -28, '#F29BB0']]; petals.forEach(([x, y, color]) => { for (let i = 0; i < 5; i++) { oval(g, x + Math.cos(i * TAU / 5 - 1.57) * 5, y + Math.sin(i * TAU / 5 - 1.57) * 5, 4.4); fill(g, color, w * .5); } oval(g, x, y, 2.8); g.fillStyle = '#C9702B'; g.fill(); }); },
    chief(g, w) { box(g, -20, -50, 40, 15, 4); fill(g, '#B83A2C', w); box(g, -25, -39, 50, 7, 3.5); fill(g, '#2E2A3A', w); g.beginPath(); g.moveTo(-19, -42); g.lineTo(19, -42); g.lineWidth = w; g.strokeStyle = '#F6C93C'; g.stroke(); },
    glasses() {},
    baby(g, w) { g.beginPath(); g.moveTo(-1, -36); g.bezierCurveTo(-8, -50, 6, -54, 9, -46); g.bezierCurveTo(10, -41, 3, -41, 3, -45); line(g, w * 1.1); },
  };
  const FACE = {
    glasses(g, w) { for (const s of [-1, 1]) { oval(g, s * 15, -16, 10.5, 9.5); g.fillStyle = 'rgba(255,255,255,.82)'; g.fill(); line(g, w * .9); g.beginPath(); g.moveTo(s * 15 - 5, -13); g.lineTo(s * 15 + 1, -21); g.lineWidth = w * .8; g.strokeStyle = '#C6D6DC'; g.stroke(); } g.beginPath(); g.moveTo(-4.5, -17); g.lineTo(4.5, -17); line(g, w * .9); },
    baby(g, w) { oval(g, 0, 3, 7.5, 6); fill(g, '#8FD0E8', w * .8); oval(g, 0, 3, 3); fill(g, WHITE, w * .7); },
    chief(g, w) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(s * 6, -7, s * 15, -4, s * 17, -9); g.bezierCurveTo(s * 17, 2, s * 7, 4, 0, 0); fill(g, DARK, w * .5); } },
  };

  const eyes = (g, mood, w, look) => {
    for (const s of [-1, 1]) {
      const x = s * 16, y = -16;
      g.beginPath();
      if (mood === 'calm') g.arc(x, y - 1, 4.6, .25, Math.PI - .25);
      else if (mood === 'joy') g.arc(x, y + 3, 5, Math.PI + .25, -.25);
      else if (mood === 'mad') { g.moveTo(x + s * 4, y - 4.5); g.lineTo(x - s * 3.5, y); g.lineTo(x + s * 4, y + 4.5); }
      else {
        const aim = mood === 'shy' ? look : 0;
        oval(g, x + aim * 2.4, y, 3.9, 4.6); g.fillStyle = NOSE; g.fill();
        oval(g, x + aim * 2.4 + 1.3, y - 1.7, 1.3); g.fillStyle = WHITE; g.fill();
        continue;
      }
      line(g, w * 1.25);
    }
  };
  const mouth = (g, mood, w) => {
    g.beginPath();
    if (mood === 'joy') { g.moveTo(-6, -1); g.quadraticCurveTo(0, 0, 6, -1); g.quadraticCurveTo(4, 9, 0, 9); g.quadraticCurveTo(-4, 9, -6, -1); fill(g, '#A8402F', w * .8); return; }
    if (mood === 'mad') { g.moveTo(-7, 4); g.quadraticCurveTo(-3.5, 0, 0, 3.5); g.quadraticCurveTo(3.5, 7, 7, 3); }
    else { g.moveTo(-7, 0); g.quadraticCurveTo(-3.5, 5, 0, .5); g.quadraticCurveTo(3.5, 5, 7, 0); }
    line(g, w * .9);
  };

  // x, y는 칸의 가운데, size는 한 칸의 크기. sink는 물에 잠긴 깊이(0이 보통, 1이면 코까지)
  // look: { mood, wear, aim, sink, tilt, up(손 들기 0~1), water(물 색), wet(물 그림을 뺄지) }
  const draw = (g, x, y, size, look = {}) => {
    const { mood = 'calm', wear = 'towel', aim = 1, sink = 0, tilt = 0, up = 0, water, lit = '#FFFFFF' } = look, k = size / 100, dim = g.globalAlpha;
    const w = Math.max(2.9, 1.25 / k), small = wear === 'baby' ? .86 : 1;
    g.save(); g.translate(x, y); g.scale(k, k);
    if (water) { oval(g, 0, 27, 35, 12); g.fillStyle = 'rgba(40,25,20,.2)'; g.fill(); }
    g.save();
    if (water) { g.beginPath(); g.rect(-90, -140, 180, 160); g.ellipse(0, 20, 33, 9, 0, 0, Math.PI); g.clip(); }
    g.translate(0, 1 + sink * 17); g.rotate(tilt); g.scale(small, small);

    // 몸통과 손
    g.beginPath(); g.moveTo(-24, 2); g.bezierCurveTo(-34, 16, -34, 30, -31, 46); g.lineTo(31, 46); g.bezierCurveTo(34, 30, 34, 16, 24, 2); g.closePath(); fill(g, FUR, w);
    oval(g, 0, 32, 18, 22); fill(g, CREAM);
    for (const s of [-1, 1]) {
      g.save();
      if (up > 0) {
        g.translate(s * 26, 14); g.rotate(s * (.35 + up * .5)); box(g, -6.5, -30 * up - 4, 13, 26 + 8 * up, 6.5); fill(g, FUR, w);
      } else { oval(g, s * 13, 15, 7.5, 6, s * -.3); fill(g, FUR, w); g.beginPath(); g.moveTo(s * 13 - 2, 18); g.lineTo(s * 13 - 2, 20.5); g.moveTo(s * 13 + 2, 18); g.lineTo(s * 13 + 2, 20.5); line(g, w * .6); }
      g.restore();
    }
    // 귀, 머리, 얼굴
    for (const s of [-1, 1]) { oval(g, s * 28, -28, 8, 7.5); fill(g, FUR, w); oval(g, s * 28, -27, 3.8, 3.4); fill(g, DARK); }
    skull(g); fill(g, FUR, w);
    g.save(); skull(g); g.clip();
    oval(g, -12, -34, 20, 7, -.2); g.fillStyle = 'rgba(255,232,200,.18)'; g.fill();
    for (const s of [-1, 1]) { oval(g, s * 12.5, 2, 17, 13.5); g.fillStyle = CREAM; g.fill(); }
    oval(g, 0, 9, 16, 9); g.fill();
    g.restore();
    for (const s of [-1, 1]) {
      oval(g, s * 24.5, -4.5, mood === 'shy' ? 7 : 5.6, mood === 'shy' ? 4.6 : 3.6); g.fillStyle = PINK; g.globalAlpha = dim * (mood === 'shy' ? .95 : .62); g.fill(); g.globalAlpha = dim;
      g.beginPath(); for (const [dy, end] of [[-1, -4], [2.5, 3]]) { g.moveTo(s * 27, dy); g.lineTo(s * 41, end); } g.lineWidth = w * .55; g.strokeStyle = LINE; g.stroke();
    }
    mouth(g, mood, w);
    g.beginPath(); g.moveTo(-7.5, -9.5); g.bezierCurveTo(-6.5, -13.5, 6.5, -13.5, 7.5, -9.5); g.bezierCurveTo(8, -5.5, 3, -2, 0, -2); g.bezierCurveTo(-3, -2, -8, -5.5, -7.5, -9.5); fill(g, NOSE);
    oval(g, -2.6, -10, 2.2, 1.1); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    eyes(g, mood, w, aim);
    if (FACE[wear]) FACE[wear](g, w);
    if (WEAR[wear]) WEAR[wear](g, w);
    if (mood === 'shy') { g.beginPath(); g.moveTo(35, -34); g.bezierCurveTo(30, -26, 40, -26, 35, -34); fill(g, '#BFE6F5', w * .7); }
    g.restore();

    // 몸이 물에 잠긴 자리
    if (water) {
      g.beginPath(); g.ellipse(0, 20, 34, 9.5, 0, -.12, Math.PI + .12); g.lineWidth = 3.4; g.strokeStyle = lit; g.stroke();
      g.beginPath(); g.ellipse(0, 23, 44, 13, 0, .35, Math.PI - .35); g.lineWidth = 2.4; g.globalAlpha = dim * .65; g.stroke(); g.globalAlpha = dim;
    }
    g.restore();
  };

  // 손님 열세 분. 만나는 때는 save.js의 MEET에 있다
  const GUESTS = [
    { id: 'towel', name: '수건 수달', tell: '수건은 머리에 얹어야 제맛이래요.' },
    { id: 'leaf', name: '새싹 수달', tell: '오래 앉아 있었더니 싹이 났어요.' },
    { id: 'bowl', name: '바가지 수달', tell: '바가지는 물 뜨는 데 쓰는 게 아니래요.' },
    { id: 'lamb', name: '양머리 수달', tell: '양머리 접는 데 삼십 분 걸렸어요.' },
    { id: 'yuzu', name: '유자 수달', tell: '유자탕에서 하나 슬쩍했어요.' },
    { id: 'glasses', name: '안경 수달', tell: '김이 서려서 아무것도 안 보여요.' },
    { id: 'egg', name: '달걀 수달', tell: '맥반석 달걀은 머리로 데워야 한대요.' },
    { id: 'cap', name: '수영모 수달', tell: '여기서 수영하면 안 되는 건 알아요.' },
    { id: 'perm', name: '뽀글이 수달', tell: '파마가 풀릴까 봐 고개를 안 숙여요.' },
    { id: 'duck', name: '오리 수달', tell: '오리는 손님 수에 안 넣어 줬어요.' },
    { id: 'flower', name: '꽃 수달', tell: '장미탕에서 꽃을 주웠대요.' },
    { id: 'baby', name: '아기 수달', tell: '혼자 온천에 온 건 처음이에요.' },
    { id: 'chief', name: '지배인 수달', tell: '사실 여기 주인이에요. 쉬는 날이래요.' },
  ];
  return { draw, GUESTS, LINE, FUR, CREAM };
})();
