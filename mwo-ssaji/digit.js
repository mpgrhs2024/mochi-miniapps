/* 가격표 숫자. 글꼴에 기대지 않고 선으로 직접 그려, 어느 기기에서나 같은 모양이 나온다 */
const Digit = (() => {
  const W = 52, GAP = 11, H = 100, PEN = 17;
  // 높이 100 안에서 선의 가운데를 따라간 길. 위아래로 넘치게 그은 선은 잘라 끝을 반듯하게 만든다
  const PATH = {
    0: 'M26 8.5A17.5 17.5 0 0 1 43.5 26V74A17.5 17.5 0 0 1 8.5 74V26A17.5 17.5 0 0 1 26 8.5Z',
    1: 'M31 110V-10M31 7L11 26',
    2: 'M8.5 32V26A17.5 17.5 0 0 1 43.5 26V29C43.5 39 40 45 35 54L15.5 91.5H50',
    3: 'M8.5 30V26A17.5 17.5 0 0 1 43.5 26V29.5A17.5 17.5 0 0 1 26 47H19M26 47A17.5 17.5 0 0 1 43.5 64.5V74A17.5 17.5 0 0 1 8.5 74V70',
    4: 'M32 -10L12.5 69.5H52M37 38V110',
    5: 'M48 8.5H13V54M13 50C16 43 20 40 26 40A17.5 17.5 0 0 1 43.5 57.5V74A17.5 17.5 0 0 1 8.5 74V70',
    6: 'M35 -10L10 54M43.5 74A17.5 17.5 0 0 1 8.5 74V61A17.5 17.5 0 0 1 43.5 61Z',
    7: 'M3 8.5H40.5L17.5 110',
    8: 'M26 46.5C16 46.5 10 41 10 31V24.5A16 16 0 0 1 42 24.5V31C42 41 36 46.5 26 46.5C15 46.5 8.5 53 8.5 63V74A17.5 17.5 0 0 0 43.5 74V63C43.5 53 37 46.5 26 46.5Z',
    9: 'M17 110L42 46M8.5 26A17.5 17.5 0 0 1 43.5 26V39A17.5 17.5 0 0 1 8.5 39Z'
  };
  // 1은 홀쭉해서 자리를 덜 준다
  const adv = ch => ch === ',' || ch === '.' ? 17 : ch === '-' ? 34 : ch === '1' ? 37 : W;
  const off = ch => ch === '1' ? -4 : 0;
  const width = t => [...t].reduce((x, ch) => x + adv(ch) + GAP, -GAP);

  // HTML에 넣을 그림. min을 주면 그 너비로 자리를 잡아, 나란히 선 가격표의 글자 크기가 같아진다.
  // won은 뒤에 붙는 '원'의 크기(숫자 높이를 100으로 볼 때)
  function svg(text, min = 0, won = 0) {
    let x = 0, out = '';
    for (const ch of text) {
      if (ch === ',') out += `<path d="M${x} 83h17v17l-7 15h-10l5 -15h-5z"/>`;
      else if (ch === '.') out += `<path d="M${x} 83h17v17h-17z"/>`;
      else if (ch === '-') out += `<path d="M${x} 44h34v15h-34z"/>`;
      else out += `<svg x="${x + off(ch)}" width="${W}" height="${H}"><path class="s" d="${PATH[ch]}"/></svg>`;
      x += adv(ch) + GAP;
    }
    if (won) out += `<text x="${x - 3}" y="99" font-size="${won}">원</text>`;
    const w = Math.max(min, x - GAP) + won;
    return `<svg class="digit" viewBox="0 0 ${w} ${H}" preserveAspectRatio="xMinYMax meet" style="--w:${(w / H).toFixed(3)}" aria-hidden="true">${out}</svg>`;
  }

  // 그림판에 그린다. y는 글자 윗선이고, 쓴 너비를 돌려준다
  function draw(ctx, text, x, y, h) {
    const k = h / H;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineWidth = PEN; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.strokeStyle = ctx.fillStyle;
    let at = 0;
    for (const ch of text) {
      if (ch === ',') ctx.fill(new Path2D(`M${at} 83h17v17l-7 15h-10l5 -15h-5z`));
      else if (ch === '.') ctx.fillRect(at, 83, 17, 17);
      else if (ch === '-') ctx.fillRect(at, 44, 34, 15);
      else { ctx.save(); ctx.translate(at + off(ch), 0); ctx.beginPath(); ctx.rect(-4, 0, W + 8, H); ctx.clip(); ctx.stroke(new Path2D(PATH[ch])); ctx.restore(); }
      at += adv(ch) + GAP;
    }
    ctx.restore();
    return (at - GAP) * k;
  }

  return { svg, draw, width, PEN };
})();
