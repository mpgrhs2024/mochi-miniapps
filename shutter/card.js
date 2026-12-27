'use strict';
// 셔터 열어 (12/14) 자랑 그림. 1080×1350 PNG 한 장이다. 오늘의 창고와 도전장에는 무엇이 있었는지 그리지 않는다.
SH.cardArt = card => {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d'); c.scale(3, 3); // 360×450으로 그린다
  begin(c, 1.8); rect(0, 0, 360, 450, '#16222D'); const g = c.createRadialGradient(180, 120, 20, 180, 120, 300); g.addColorStop(0, 'rgba(255,201,60,.24)'); g.addColorStop(1, 'rgba(255,201,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 360, 450);
  SH.signArt(c, 18, 14, .5, '#FFF3CF', '#0B1219'); c.font = '800 13px Pretendard, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = C.sun; c.fillText(card.꼬리표, 342, 31);
  c.save(); c.beginPath(); c.rect(12, 58, 336, 236); c.clip(); c.translate(12, 58); c.scale(336 / 360, 336 / 360); c.translate(0, -38);
  if (card.가림) { const up = card.가림; c.translate(0, 38); SH.frontBack(c, card.st.place, SH.signOf(card.st)); c.save(); c.beginPath(); c.rect(30, 62, 300, 238); c.clip(); const w = c.createLinearGradient(0, 180, 0, 300); w.addColorStop(0, '#E8A93A'); w.addColorStop(1, '#FFE6A0'); c.fillStyle = w; c.fillRect(30, 62, 300, 238); SH.shutterFront(c, up); c.restore(); }
  else { SH.roomArt(c, card.st); SH.stockArt(c, card.st, { open: 7, time: .5 }); for (const it of card.st.items) SH.tagArt(c, it); }
  c.restore(); begin(c, 1.8); r(12, 58, 336, 236, 6, null, 1.4, C.sun);
  t(card.큰글, 180, 326, fitText(c, card.큰글, 330, 34), '#FFF3CF', 0, 900); t(card.작은글, 180, 357, fitText(c, card.작은글, 326, 17), C.sun, 0, 800);
  if (card.막대) { const top = 8, w = 26, x0 = 180 - (w * 7 + 6 * 6) / 2; card.막대.forEach((h, i) => { r(x0 + i * (w + 6), 418 - h * 5.2, w, h * 5.2, 2, i === 6 ? C.sun : '#8FA1AD', .8, '#0B1219'); }); }
  if (card.낱말) { const n = card.낱말.length, w = 76, x0 = 180 - (w * n + 6 * (n - 1)) / 2; card.낱말.forEach((k, i) => { r(x0 + i * (w + 6), 380, w, 34, 6, C.paper, 1); t(k, x0 + i * (w + 6) + w / 2, 397.5, k.length > 3 ? 15 : 18, INK, 0, 900); }); }
  if (card.줄) card.줄.forEach(([a, b, plus], i) => { const x = 14 + i * 67; r(x, 376, 64, 42, 6, '#223241', .8, '#0B1219'); t(a, x + 32, 387, 10.5, '#B4BDC1', 0, 700); t(b, x + 32, 404, fitText(c, b, 58, 14), plus > 0 ? '#FF9A80' : plus < 0 ? '#9CC4FF' : '#F3EAD3', 0, 900); });
  t('값은 모두 게임에서 지어낸 값이에요 · 피클 미니앱', 180, 437, 10.5, '#8FA1AD', 0, 600); return cv;
};
const fitText = (c, text, wide, size) => { c.font = `900 ${size}px Pretendard, sans-serif`; const w = c.measureText(text).width; return w > wide ? size * wide / w : size; };
