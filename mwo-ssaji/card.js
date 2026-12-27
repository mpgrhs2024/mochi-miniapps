/* 자랑하는 그림 한 장(1080×1350). 재기 결과와 진열대 결과가 같은 가격표 틀을 쓴다 */
const Card = (() => {
  const W = 1080, H = 1350, L = 116, R = W - 116;
  const C = { shelf: '#edeeea', rail: '#dfe1da', tag: '#fcfcfa', ink: '#141416', mute: '#575955', line: '#c6c8c2', red: '#c4161c' };
  const FONT = 'Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  let c, seen = '';

  function text(t, x, y, size, o = {}) {
    let s = size; seen += t;
    const set = () => { c.font = `${o.w || 500} ${s}px ${FONT}`; };
    set();
    while (o.max && s > 16 && c.measureText(t).width > o.max) { s -= 1; set(); }
    c.fillStyle = o.c || C.ink; c.textAlign = o.a || 'left'; c.textBaseline = 'alphabetic';
    c.fillText(t, x, y);
    return c.measureText(t).width;
  }
  const line = (y, x1 = L, x2 = R, w = 2, col = C.line) => { c.fillStyle = col; c.fillRect(x1, y, x2 - x1, w); };
  function dots(x, y, w, h) {
    c.fillStyle = C.ink; const s = 5;
    for (let r = 0; r * s < h; r++) for (let k = r % 2; k * s < w; k += 2) c.fillRect(x + k * s, y + r * s, Math.min(s, w - k * s), Math.min(s, h - r * s));
  }
  // 숫자와 '원'을 한 줄에. 폭에 맞춰 줄이고 끝나는 자리를 돌려준다
  function price(t, x, y, h, max, unit = '원', col = C.ink) {
    const k = Math.min(1, max / (Digit.width(t) / 100 * h + h * 0.36));
    h *= k; c.fillStyle = col;
    const w = Digit.draw(c, t, x, y - h, h);
    text(unit, x + w + h * 0.07, y, h * 0.3, { w: 800, c: col });
    return h;
  }

  function sheet(left, right) {
    const el = document.createElement('canvas'); el.width = W; el.height = H; seen = '';
    c = el.getContext('2d');
    c.fillStyle = C.shelf; c.fillRect(0, 0, W, H);
    c.fillStyle = C.rail; c.fillRect(0, 1130, W, 150); line(1130, 0, W); line(1278, 0, W);
    c.fillStyle = C.tag; c.fillRect(64, 64, W - 128, H - 128);
    c.strokeStyle = C.ink; c.lineWidth = 4; c.strokeRect(64, 64, W - 128, H - 128);
    c.fillStyle = C.red; c.fillRect(66, 66, W - 132, 118);
    text(left, L, 143, 50, { w: 800, c: '#fff', max: 520 }); text(right, R, 141, 36, { w: 600, c: '#fff', a: 'right' });
    return el;
  }
  function foot(right) {
    line(1180);
    text(APP_NAME, L, 1242, 40, { w: 800 }); text(right, R, 1240, 32, { c: C.mute, a: 'right', max: 460 });
  }

  function weigh(s, day) {
    const { items, j, say } = s, w = j.wins[0], tie = j.state === 'tie';
    const el = sheet((s.from ? s.from + ', ' : '') + (tie ? '똑같아요' : '진짜 싼 것'), Store.month(day));
    const it = items[w], what = `${Units.won(it.p)} · ${s.amount(it)}${it.d && it.d !== 'off' ? ' · ' + Price.DEAL[it.d] : ''}`;
    const nameW = text(j.wins.map(s.name).join(', '), L, 278, 68, { w: 800, max: 430 });
    text(what, L + nameW + 26, 276, 34, { c: C.mute, max: R - L - nameW - 26 });
    text(`${say.per}에`, L, 356, 40, { w: 600 });
    price(say.show(j.rows[w]), L, 590, 200, R - L);
    const hook = Price.twist(items, j, s.name);
    const second = j.second && `${s.name(j.second.i)}보다 ${Units.pct((1 - j.best / j.second.unit) * 100)}% 싸요`;
    text(hook || second || '무엇을 사도 같은 값이에요', L, 668, 46, { w: 800, max: R - L });
    const rows = items.map((it, i) => ({ it, i, r: j.rows[i] })).filter(o => o.r), high = 440 / rows.length, k = Math.min(1.5, high / 110);
    let y = 716;
    rows.forEach(({ it, i, r }) => {
      line(y);
      const win = !tie && j.wins.includes(i), mid = y + high * 0.56 - 6;
      const nw = text(s.name(i), L, mid, 32 * k, { w: 700, max: 230 });
      const bits = [Units.won(it.p), s.amount(it), it.d && it.d !== 'off' && it.d !== 'half' ? it.d : '', s.extras(it)].filter(Boolean).join(' · ');
      text(bits, L + nw + 18, mid - 1, 24 * k, { c: C.mute, max: 610 - nw });
      const t = say.show(r), h = 34 * k, tw = Digit.width(t) / 100 * h, won = 24 * k;
      c.fillStyle = win ? C.red : C.ink; Digit.draw(c, t, R - won * 1.1 - tw, mid - h, h); text('원', R, mid, won, { w: 700, a: 'right', c: win ? C.red : C.ink });
      const len = (R - L) * r.unit / j.top;
      if (win) { c.fillStyle = C.red; c.fillRect(L, mid + 14 * k, len, 15 * k); } else dots(L, mid + 14 * k, len, 15 * k);
      y += high;
    });
    foot(hook && second ? second : `${Units.josa(say.per, '으로', '로')} 견줬어요`);
    return el;
  }
  function weighText(s) {
    const { items, j, say } = s;
    const rest = items.map((_, i) => i).filter(i => j.rows[i] && !j.wins.includes(i)).map(i => `${s.name(i)} ${say.show(j.rows[i])}원`);
    return `${s.from ? s.from + ', ' : ''}${say.plain}\n${say.per}에 ${say.show(j.rows[j.wins[0]])}원${rest.length ? ` (${rest.join(', ')})` : ''}\n${APP_NAME}`;
  }

  const MOOD = ['제대로 속았어요', '많이 속았어요', '반은 속았어요', '두 번 속았어요', '한 번 속았어요', '한 번도 안 속았어요'];
  function shelf(s) {
    const el = sheet('오늘의 진열대', `${Store.month(s.day)} ${Store.week(s.day)}요일`);
    text('헛돈', L, 288, 52, { w: 700 });
    price(Units.num(s.w), L, 580, 250, R - L);
    text(MOOD[s.hit], L, 674, 54, { w: 800, c: s.hit === 5 ? C.red : C.ink });
    const gap = 14, w = (R - L - gap * 4) / 5;
    s.m.forEach((m, i) => {
      const x = L + i * (w + gap), y = 730, ok = m === 'ok';
      c.fillStyle = ok ? C.red : C.tag; c.fillRect(x, y, w, w); c.strokeStyle = ok ? C.red : C.ink; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, w - 4, w - 4);
      c.strokeStyle = ok ? '#fff' : C.ink; c.lineWidth = 13; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath();
      if (ok) { c.moveTo(x + w * .27, y + w * .52); c.lineTo(x + w * .44, y + w * .69); c.lineTo(x + w * .74, y + w * .32); }
      else { c.moveTo(x + w * .3, y + w * .3); c.lineTo(x + w * .7, y + w * .7); c.moveTo(x + w * .7, y + w * .3); c.lineTo(x + w * .3, y + w * .7); }
      c.stroke();
      text(s.names[i], x + w / 2, y + w + 42, 27, { w: 600, a: 'center', max: w + 8 });
      text(s.over[i] ? '+' + Units.won(s.over[i]) : '0원', x + w / 2, y + w + 80, 27, { a: 'center', c: C.mute, max: w + 8 });
    });
    line(1022);
    const t = s.t >= 60 ? `${Math.floor(s.t / 60)}분 ${Math.floor(s.t % 60)}초` : `${s.t.toFixed(1)}초`;
    [['맞힌 판', `${s.hit} / 5`], ['걸린 시간', t], ['이어 온 날', `${s.st}일`]].forEach(([a, b], i) => {
      const x = L + i * (R - L) / 3; text(a, x, 1072, 28, { c: C.mute }); text(b, x, 1128, 44, { w: 800, max: 270 });
    });
    foot('내일은 다른 다섯 판');
    return el;
  }
  const shelfText = s => `${APP_NAME} ${Store.month(s.day)} 진열대\n${s.m.map(m => m === 'ok' ? '■' : '□').join('')} 헛돈 ${Units.won(s.w)}\n${s.t >= 60 ? `${Math.floor(s.t / 60)}분 ${Math.floor(s.t % 60)}초` : `${s.t.toFixed(1)}초`}, ${s.st}일째`;

  // 그림에 쓴 글자의 글꼴이 늦게 오면 다시 그리려고, 쓴 글자를 모두 넘기고 기다린다
  function fonts() {
    const t = [...new Set(seen)].join('');
    try { return Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px Pretendard`, t))).then(() => document.fonts.ready).catch(() => 0); } catch (e) { return Promise.resolve(0); }
  }
  return { weigh, weighText, shelf, shelfText, fonts };
})();
