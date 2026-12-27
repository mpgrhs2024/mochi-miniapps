'use strict';
// 한 탕 한 마리 (13/14) 작은 그림들: 친구에게 보내는 판 그림, 결과의 단체 사진, 규칙 그림, 피클의 답
HT.card = (() => {
  const { box, oval, sheet, cross } = HT.ink, LINE = '#3A271C', TITLE = '"Do Hyeon", Pretendard, sans-serif', BODY = 'Pretendard, sans-serif';

  // 글을 폭에 맞춰 줄여서 쓴다
  const text = (g, words, x, y, size, color, most, font = TITLE, weight = 400, align = 'center') => {
    g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
    do { g.font = `${weight} ${size}px ${font}`; size -= 1; } while (g.measureText(words).width > most && size > 10);
    g.fillText(words, x, y);
  };
  // 걸린 시간은 시계처럼 초 아래를 버린다. 말로 적을 때 1분이 안 되면 초만
  const whole = sec => Math.max(1, Math.floor(sec)), span = sec => { const s = whole(sec); return s < 60 ? `${s}초` : s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분`; };

  // 판 하나를 (0, 0)에서 side 크기로 그린다. seats: [{ cell, wear, mood, aim }]
  const board = (g, b, side, seats = [], night = false, bare = false) => {
    const cell = side / b.n; HT.bath.paint(g, b, cell, night, bare);
    seats.slice().sort((x, y) => x.cell - y.cell).forEach(s => HT.otter.draw(g, (s.cell % b.n + .5) * cell, (Math.floor(s.cell / b.n) + .5) * cell, cell, { mood: s.mood || 'calm', wear: s.wear, aim: s.aim || 1, water: true, lit: HT.BATHS[b.tubs[b.map[s.cell]]].lit, up: s.up || 0 }));
  };

  // 안 푼 판과 규칙 한 줄. 답은 어디에도 그리지 않는다. 손님은 판의 순서와 상관없이 세운다
  const make = (b, title, record, wears, scene) => {
    const W = 1080, H = 1350, g = sheet(W, H, 1), side = 820, x = (W - side) / 2, y = 318;
    g.save(); g.scale(2.4, 2.4); HT.scene.paint(g, W / 2.4, 250 / 2.4 + 16, { ...scene, bare: true }); g.restore();
    g.fillStyle = '#C79A6B'; g.fillRect(0, 236, W, H); g.fillStyle = '#B08456'; for (let line = 292; line < H; line += 58) g.fillRect(0, line, W, 5); g.fillStyle = LINE; g.fillRect(0, 232, W, 8);
    box(g, 60, 36, W - 120, 158, 30); g.fillStyle = '#FFFDF7'; g.fill(); g.lineWidth = 7; g.strokeStyle = LINE; g.stroke();
    text(g, '탕마다 수달 한 마리', W / 2, 114, 72, '#B93427', W - 190);
    text(g, '가로줄마다, 세로줄마다 한 마리. 대각선으로도 맞닿으면 안 돼요', W / 2, 166, 33, '#22302E', W - 180, BODY, 700);
    const tag = `${title} · ${HT.warmth(b)}℃`; g.font = `400 36px ${TITLE}`; const wide = g.measureText(tag).width + 60;
    box(g, W / 2 - wide / 2, 206, wide, 58, 18); g.fillStyle = '#F2B735'; g.fill(); g.lineWidth = 6; g.stroke(); text(g, tag, W / 2, 247, 36, '#2B1C10', wide - 40);
    for (let c = 0; c < b.n; c++) { const cx = x + (c + .5) * side / b.n; oval(g, cx, y - 22, 19); g.fillStyle = '#C79A6B'; g.fill(); text(g, String(c + 1), cx, y - 11, 32, '#3A271C', 60, BODY, 800); }
    g.save(); g.translate(x, y); board(g, b, side, [], false, true); g.restore();
    const base = y + side + 34;
    g.fillStyle = '#FFFDF7'; g.fillRect(0, base, W, H - base); g.fillStyle = LINE; g.fillRect(0, base - 4, W, 7);
    // 따뜻한 물에 나란히 앉은 손님 세 분
    const crew = wears.slice(0, 3), long = crew.length * 112 + 24;
    box(g, 32, base + 84, long, 62, 22); g.fillStyle = '#7CC4E4'; g.fill(); g.lineWidth = 6; g.strokeStyle = LINE; g.stroke();
    crew.forEach((wear, i) => HT.otter.draw(g, 100 + i * 112, base + 88 + i % 2 * 4, 122, { mood: 'joy', wear, up: i === 1 ? 1 : 0, water: true, lit: '#E6F7FF' }));
    const left = 32 + long + 34, room = W - left - 40;
    text(g, record ? `나는 ${span(record.sec)}, ${record.hints ? `귀띔 ${record.hints}번` : '귀띔 없이'}. 너는?` : '이 판, 같이 풀자', left, base + 56, 48, '#B93427', room, TITLE, 400, 'left');
    text(g, `윗줄부터 앉을 칸 번호 ${b.n}개를 보내 줘`, left, base + 96, 32, '#22302E', room, BODY, 700, 'left');
    text(g, '예) 3, 1, 4 … 몇 분 걸렸는지도 알려 줘', left, base + 131, 27, '#22302E', room, BODY, 600, 'left');
    text(g, 'AI 앱 피클의 미니앱, 한 탕 한 마리', left, base + 163, 24, '#55645F', room, BODY, 700, 'left');
    return g.canvas;
  };

  // 결과 창의 단체 사진
  const crowd = (canvas, wears, width, night) => {
    const n = wears.length, size = Math.min(76, width / (n * .78 + .3)), h = size * 1.18, g = HT.ink.fit(canvas, width, h, 3), step = size * .78, left = (width - step * (n - 1)) / 2;
    box(g, 2, h * .62, width - 4, h * .38 - 2, 12); g.fillStyle = night ? '#25607E' : '#8CCDEA'; g.fill();
    wears.forEach((wear, i) => HT.otter.draw(g, left + i * step, h * .56 + (i % 2) * 3, size, { mood: 'joy', wear, up: i % 2 ? 0 : 1, water: true, lit: '#E6F7FF' }));
  };
  // 규칙 그림. 네모 판의 위쪽만 잘라서 보여 준다
  const small = (canvas, map, seats, width, rows, night, bad) => {
    const b = HT.board(map), cell = width / b.n, g = HT.ink.fit(canvas, width, cell * rows, 3); board(g, b, width, seats, night);
    if (bad) { const [p, q] = seats.map(s => [(s.cell % b.n + .5) * cell, (Math.floor(s.cell / b.n) + .5) * cell]); cross(g, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, cell * .17); }
  };
  return { make, crowd, small, board, span, whole };
})();
