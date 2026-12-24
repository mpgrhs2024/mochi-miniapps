// 인쇄 도구. 초록 잉크 하나로 찍고, 색판이 선에서 살짝 어긋난다. 빨강은 진짜 위험에만 빗금과 함께 덧찍는다.
'use strict';
const INKS = {
  light: { paper: '#F6F0DE', ink: '#1E3A2A', green: '#2B6E4F', red: '#B8301F', soft: '#5A6B5C', tofu: '#FFFDF6', edge: '#1E3A2A', on: '#FFFDF6' },
  dark: { paper: '#16211B', ink: '#EFE9D6', green: '#7CC49C', red: '#FF8069', soft: '#A9B7A9', tofu: '#FFFDF6', edge: '#0F1813', on: '#16211B' },
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
for (const k in INKS) {                             // 초록 잉크를 옅게 찍은 정도. t1이 가장 옅다
  const p = INKS[k]; p.name = k;
  [.07, .15, .27, .42, .62].forEach((t, i) => { p['t' + (i + 1)] = mix(p.paper, p.green, k === 'dark' ? t * .8 + .03 : t); });
  p.ground = k === 'dark' ? '#2C5A45' : p.green; p.groundTop = k === 'dark' ? '#4E8A6B' : mix(p.green, p.paper, .42);
  p.steel = k === 'dark' ? '#33493E' : mix(p.paper, p.green, .22); p.lit = k === 'dark' ? '#FFF7D9' : '#FFFFFF';
}
let g = null, K = INKS.light, calm = false;         // 지금 그리는 붓, 잉크, 움직임 줄이기

const at = (x, y, f) => { g.save(); g.translate(x, y); f(); g.restore(); };
const rr = (x, y, w, h, r) => { const q = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); };
const poly = (pts, shut = true) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (shut) g.closePath(); };
const oval = (x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
const arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); };
const fill = c => { g.fillStyle = c; g.fill(); };
const line = (w = 2, c = K.ink) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const seg = (x0, y0, x1, y1, w = 2, c = K.ink) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); line(w, c); };
// 색판은 선보다 오른쪽 아래로 조금 밀려 찍힌다
function print(path, color, w = 2, c = K.ink, off = 1.1) {
  g.save(); g.translate(off, off * .8); path(); fill(color); g.restore();
  path(); line(w, c);
}
function screenDots(path, level, color = K.green) { // 망점. 네 단계로 짙어진다
  g.save(); path(); g.clip(); g.fillStyle = tone('d' + level + color, (q, s) => {
    const r = [0, .55, .8, 1.08, 1.4][level] * s; q.fillStyle = color;
    for (const [x, y] of [[1, 1], [3, 3]]) { q.beginPath(); q.arc(x * s, y * s, r, 0, 7); q.fill(); }
  }, 4); g.fillRect(-2000, -2000, 5000, 5000); g.restore();
}
// 진짜 위험: 빨강 바탕에 종이색 빗금. 색을 빼도 빗금으로 알아본다
function danger(path, w = 2) {
  path(); fill(K.red);
  g.save(); path(); g.clip(); g.fillStyle = tone('h' + K.name, (q, s) => {
    q.strokeStyle = K.paper; q.lineWidth = 1.7 * s; q.beginPath();
    for (const d of [-6, 0, 6]) { q.moveTo((d - 1) * s, 7 * s); q.lineTo((d + 7) * s, -1 * s); } q.stroke();
  }, 6); g.fillRect(-2000, -2000, 5000, 5000); g.restore();
  path(); line(w);
}
const tones = {};
function tone(key, draw, size) {
  const m = g.getTransform(), s = Math.max(1, Math.min(6, Math.hypot(m.a, m.b))), q = Math.round(s * 4) / 4, id = key + q;
  if (!tones[id]) {
    const c = document.createElement('canvas'); c.width = c.height = Math.round(size * q); draw(c.getContext('2d'), c.width / size);
    tones[id] = [c, c.width / size];
  }
  const [c, r] = tones[id], p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix([1 / r, 0, 0, 1 / r, 0, 0]));
  return p;
}

// 두부체: 네모난 획으로 짠 한글. 글꼴 파일 없이 어느 기기에서나 같은 모양으로 찍는다
const JAMO = {
  ㄱ: ['00 10 11'], ㄴ: ['00 01 11'], ㄷ: ['10 00 01 11'], ㄹ: ['00 10 15 05 01 11'], ㅁ: ['00 10 11 01 00'], ㅂ: ['00 01 11 10', '05 15'],
  ㅅ: ['50 53 01', '53 11'], ㅇ: ['o'], ㅈ: ['00 10', '50 53 01', '53 11'], ㅊ: ['30 70', '03 13', '53 56 01', '56 11'], ㅋ: ['00 10 11', '05 15'],
  ㅌ: ['10 00 01 11', '05 15'], ㅍ: ['00 10', '01 11', '30 31', '70 71'], ㅎ: ['30 70', '03 13', 'u'],
  ㅏ: ['20 21', '25 15'], ㅑ: ['20 21', '23 13', '27 17'], ㅓ: ['80 81', '05 85'], ㅕ: ['80 81', '03 83', '07 87'], ㅣ: ['50 51'],
  ㅐ: ['00 01', '10 11', '05 15'], ㅔ: ['50 51', '10 11', '05 55'], ㅒ: ['00 01', '10 11', '03 13', '07 17'], ㅖ: ['50 51', '10 11', '03 53', '07 57'], ㅗ: ['50 51', '01 11'], ㅛ: ['20 21', '80 81', '01 11'], ㅜ: ['00 10', '50 51'], ㅠ: ['00 10', '20 21', '80 81'], ㅡ: ['05 15'],
  0: ['o'], 1: ['02 50 51'], 2: ['00 10 15 05 01 11'], 3: ['00 10 11 01', '05 15'], 4: ['00 05 15', '70 71'], 5: ['10 00 05 15 11 01'], 6: ['10 00 01 11 15 05'], 7: ['02 00 10 51'], 8: ['00 10 11 01 00', '05 15'], 9: ['15 05 00 10 11 01'], '!': ['50 56', '59 51'],
};
const HEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', MID = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', TAIL = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const DUO = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' }, PAIR = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
const BARS = { ㄹ: 3, ㅌ: 3, ㅎ: 3.4, ㅊ: 2.8, ㅋ: 3, ㅂ: 2.7, ㅍ: 2, ㅁ: 2, ㄷ: 2, ㅇ: 2.1, 2: 3, 3: 3, 5: 3, 6: 3, 8: 3, 9: 3 }, POSTS = { ㅍ: 2.6, ㅠ: 2, ㅛ: 2, ㅐ: 2, ㅔ: 2.4, ㅒ: 2, ㅖ: 2.4 };
const digit = q => q === '1' ? 1 : +q / 10;         // '15'는 (1, .5). 0과 1은 끝, 2~9는 열로 나눈 자리
function jamo(k, x0, y0, x1, y1, out) {
  if (DUO[k]) { const w = (x1 - x0) * .4; jamo(DUO[k][0], x0, y0, x0 + w, y1, out); jamo(DUO[k][1], x1 - w, y0, x1, y1, out); return; }
  const thin = Math.min(1, (y1 - y0) / ((BARS[k] || 1.5) - 1) / .3, (x1 - x0) / ((POSTS[k] || (k === 'ㅅ' || k === 'ㅈ' || k === 'ㅊ' ? 1.7 : 1.6)) - 1) / .3); // 빽빽한 자리에서는 획을 가늘게
  const add = s => { s.w = Math.max(.5, thin); out.push(s); };
  for (const s of JAMO[k] || []) {
    if (s === 'o' || s === 'u') { const t = s === 'u' ? y0 + (y1 - y0) * .5 : y0; add({ o: [(x0 + x1) / 2, (t + y1) / 2, (x1 - x0) / 2, (y1 - t) / 2] }); continue; }
    add(s.split(' ').map(p => [x0 + (x1 - x0) * digit(p[0]), y0 + (y1 - y0) * digit(p[1])]));
  }
}
const cuts = {};
function cut(ch) {                                  // 글자 하나를 획으로. 값은 [획들, 너비]
  if (cuts[ch]) return cuts[ch];
  const out = [], code = ch.charCodeAt(0) - 0xAC00; let w = 1;
  if (code >= 0 && code < 11172) {
    const h = HEAD[Math.floor(code / 588)], m = MID[Math.floor(code / 28) % 21], t = TAIL[code % 28], low = t !== ' ', [a, b] = PAIR[m] || '';
    if (b) { jamo(h, .04, 0, .56, low ? .32 : .46, out); jamo(a, 0, low ? .42 : .58, .64, low ? .56 : .92, out); jamo(b, .76, -.04, 1.02, low ? .6 : 1.02, out); }
    else if ('ㅗㅛㅜㅠㅡ'.includes(m)) { jamo(h, .13, 0, .87, low ? .33 : .5, out); jamo(m, 0, low ? .45 : .62, 1, low ? .6 : 1.02, out); }
    else { jamo(h, .03, 0, .54, low ? .48 : .95, out); jamo(m, .64, -.04, 1.02, low ? .56 : 1.02, out); }
    if (low) jamo(t, .14, .7, .98, 1.04, out);
  } else if (JAMO[ch]) { w = ch === '!' ? .2 : ch === '1' ? .34 : .6; jamo(ch, 0, 0, w, 1, out); } else w = ch === ' ' ? .3 : .2;
  return cuts[ch] = [out, w];
}
const letterWidth = (text, size, gap = .3) => [...text].reduce((a, ch) => a + (cut(ch)[1] + gap) * size, -gap * size);
function strokes(text, x, y, size, gap, wide, color) {
  g.strokeStyle = color;
  for (const ch of text) {
    const [out, w] = cut(ch);
    for (const s of out) {
      g.beginPath();
      if (s.o) { const [cx, cy, rx, ry] = s.o; g.ellipse(x + cx * size, y + cy * size, rx * size, ry * size, 0, 0, Math.PI * 2); }
      else s.forEach(([px, py], i) => i ? g.lineTo(x + px * size, y + py * size) : g.moveTo(x + px * size, y + py * size));
      g.lineWidth = wide(s.w); g.stroke();
    }
    x += (w + gap) * size;
  }
}
// 가운데 맞춤으로 찍는다. x, y는 글자 덩어리의 가운데
function letters(text, x, y, size, { color = K.tofu, rim = K.edge, weight = .175, out = .085, gap = .3, off = .035 } = {}) {
  const w = letterWidth(text, size, gap); g.save(); g.translate(x - w / 2, y - size / 2); g.lineCap = 'square'; g.lineJoin = 'miter'; g.miterLimit = 3;
  if (rim) strokes(text, 0, 0, size, gap, k => (weight * k + out * 2) * size, rim);
  strokes(text, off * size, off * size * .8, size, gap, k => weight * k * size + size * .012, color); g.restore();
}
// 벽과 표지판의 글. 화면에서 14px보다 작아지지 않는다. zoom은 화면 px / 방 px
let zoom = 1.2;
const FACE = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
function wrap(text, wide, font) {                   // 낱말 사이에서만 줄을 바꾼다. 줄바꿈 글자가 있으면 거기서도 바꾼다
  g.font = font; const all = []; for (const part of text.split('\n')) { const out = ['']; for (const w of part.split(' ')) { const t = (out[out.length - 1] + ' ' + w).trim(); if (g.measureText(t).width > wide && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; } all.push(...out); }
  return all;
}
function words(text, x, y, { size = 13, wide = 300, color = K.ink, bold = 800, align = 'center', gap = 1.32 } = {}) {
  const s = Math.max(size, 14.2 / zoom), font = `${bold} ${s}px ${FACE}`, rows = wrap(text, wide, font);
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; rows.forEach((r, i) => g.fillText(r, x, y + i * s * gap));
  return rows.length * s * gap;
}
