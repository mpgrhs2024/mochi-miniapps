'use strict';
// 열딱지 (5/7) 손맛: 딱지가 떨어지고, 종잇조각이 튀고, 판이 살짝 흔들린다.
TP.fx = (() => {
  const PAD = 56; let side = PAD;
  const canvas = document.getElementById('fx'), board = document.getElementById('board'), cells = document.getElementById('cells'), g = canvas.getContext('2d');
  let bits = [], size = 0, calm = false, dirty = false;

  // 판보다 위아래로 56px, 양옆으로는 화면 끝까지만 넓은 투명한 그림판 (가로로 넘치지 않게)
  const fit = (cell, room) => {
    size = cell; side = Math.max(0, Math.min(PAD, Math.floor(room)));
    const w = cell * TP.W + side * 2, h = cell * TP.H + PAD * 2, scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.style.left = -side + 'px'; canvas.style.top = -PAD + 'px';
    g.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const add = (x, y, color, power, life) => {
    const turn = Math.random() * Math.PI * 2, push = power * (0.4 + Math.random() * 0.6);
    bits.push({ x: x + side, y: y + PAD, vx: Math.cos(turn) * push, vy: Math.sin(turn) * push - power * 0.5, r: size * (0.06 + Math.random() * 0.07), a: turn, spin: (Math.random() - 0.5) * 14, life, left: life, color });
  };
  const spot = c => [(c % TP.W + 0.5) * size, (Math.floor(c / TP.W) + 0.5) * size];

  // 한 번 그린다. 아직 움직이는 조각이 있으면 true
  const step = dt => {
    if (!bits.length) { if (dirty) { g.clearRect(0, 0, canvas.width, canvas.height); dirty = false; } return false; }
    g.clearRect(0, 0, canvas.width, canvas.height); dirty = true;
    bits = bits.filter(b => (b.left -= dt) > 0);
    for (const b of bits) {
      b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
      g.save(); g.globalAlpha = Math.min(1, b.left / b.life * 1.6); g.translate(b.x, b.y); g.rotate(b.a);
      g.fillStyle = b.color; g.fillRect(-b.r, -b.r, b.r * 2, b.r * 1.5); g.restore();
    }
    return true;
  };

  // 딱지 하나가 떨어져 나간다
  const peel = (tile, i) => {
    // 떨어지는 사이 새 판이 펼쳐졌으면 새 숫자를 지우지 않는다
    const gone = () => { if (tile.parentNode.classList.contains('open')) tile.hidden = true; tile.style.zIndex = ''; };
    if (!tile.animate) return gone();
    tile.style.zIndex = 5;
    const side = Math.random() < 0.5 ? -1 : 1, run = calm
      ? tile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })
      : tile.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1.08)', opacity: 1 },
        { transform: `translate(${side * 6}px,-16px) rotate(${side * 14}deg) scale(1.2)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${side * 26}px,34px) rotate(${side * 70}deg) scale(.45)`, opacity: 0 },
      ], { duration: 400, delay: i * 22, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' });
    run.onfinish = () => { gone(); run.cancel(); };
  };

  // 떠오르다 사라지는 글자
  const word = (text, x, y, kind) => {
    board.querySelectorAll('.word').forEach(old => old.remove());
    const el = document.createElement('span');
    el.className = 'word ' + kind; el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px';
    board.appendChild(el);
    const bye = () => el.remove();
    if (!el.animate) return void setTimeout(bye, 600);
    el.animate([
      { transform: 'translate(-50%,-30%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-60%) scale(1.1)', opacity: 1, offset: 0.25 },
      { transform: `translate(-50%,${calm ? -60 : -150}%) scale(1)`, opacity: 0 },
    ], { duration: 760, easing: 'ease-out' }).onfinish = bye;
  };

  const shake = power => {
    if (calm || !cells.animate) return;
    const p = Math.min(1.5 + power * 0.5, 5);
    cells.animate([[0, 0], [-p, p * 0.6], [p, -p * 0.5], [-p * 0.5, p * 0.3], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), { duration: 150 });
    // 안드로이드에서만 울린다. 아이폰에는 이 기능이 없다.
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* 없어도 된다 */ }
  };

  return {
    fit, step, peel, word, shake, spot,
    set(value) { calm = !value; },
    burst(list, colors) { if (!calm) list.forEach((c, i) => { const [x, y] = spot(c); for (let k = 0; k < 6; k++) add(x, y, colors[i], size * 5, 0.55); }); },
    // 합이 10인 동안 테두리에서 반짝인다
    spark([l, t, r, b]) {
      if (calm) return;
      const w = (r - l + 1) * size, h = (b - t + 1) * size, p = Math.random() * 2 * (w + h);
      const [x, y] = p < w ? [p, 0] : p < w + h ? [w, p - w] : p < 2 * w + h ? [p - w - h, h] : [0, p - 2 * w - h];
      add(l * size + x, t * size + y, Math.random() < 0.5 ? '#FFFFFF' : '#FFD84D', size * 1.6, 0.35);
    },
    party() { if (!calm) for (let i = 0; i < 130; i++) add(Math.random() * size * TP.W, Math.random() * size * 4, TP.COLORS[1 + i % 5], size * 9, 1.4); },
  };
})();
