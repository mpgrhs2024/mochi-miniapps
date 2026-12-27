// 친구에게 보낼 글, 피클이 읽을 값, 카드 두 장. 어디에도 구운 순서를 적지 않는다
function tally(g) { const c = { y: 0, o: 0, w: 0, b: 0 }; for (const b of g.bakes) c[b.r > 0 ? (b.fire === 'strong' ? 'o' : 'y') : b.r < 0 ? 'b' : 'w']++; return c; }
const formName = n => n === TOP ? `+15 ${SECRET}` : n ? `+${n} ${STAGES[n][0]}` : '반죽';
const endName = info => info.kind === 'num' ? '이 번호의 끝' : '오늘 불의 끝';
// 조심할 불: 가장 높은 단계에서 태운 번호
const beware = burns => burns.reduce((a, b) => b.n > a.n ? b : a).turn;
function shareText(t) {
  const { g, info } = t, c = tally(g), n = g.best, same = `${info.kind === 'num' ? '이 번호는' : '오늘은'} 모두 같은 불이야.`;
  return [
    `스무 번만 굽자 ${info.label} ${FILLS[info.fi][0]}`,
    `${n === TOP ? `+15 ${SECRET}이 들어 있었다` : n ? formName(n) : '빈 접시'} (${endName(info)} +${limit(g.us)})`,
    '🟨'.repeat(c.y) + '🟧'.repeat(c.o) + '⬜'.repeat(c.w) + '⬛'.repeat(c.b) + (g.left ? ` 남긴 불 ${g.left}번` : ''),
    '태운 불 ' + (g.burns.length ? g.burns.map(burnText).join(', ') : '없음'),
    g.burns.length ? `${same} ${beware(g.burns)}번째를 조심해.` : same,
    '피클 미니앱 스토어에서 스무 번만 굽자를 찾아 이 글을 그대로 붙여 넣어 봐.',
  ].join('\n');
}
// 피클이 읽을 값. 앞으로 나올 불길과 +15의 정체는 적지 않는다
function writeNow(t) {
  const { g, info } = t, last = Tomb.read()[0], told = [...new Map(t.reports.flat().map(b => [burnText(b), b])).values()].sort((a, b) => a.turn - b.turn), say = f => { const [p, q] = oddsNow(t, f); return `성공 ${p}%, 탈 확률 ${q}%`; };
  const v = { '판': info.text, '속': FILLS[info.fi][0], [endName(info)]: '+' + limit(g.us), '끝났는지': g.done ? '끝남' : '굽는 중', '지금 단계': g.done ? '없음' : formName(g.n), '남은 불': g.left, '담은 단계': g.plate.map(p => p.n).sort((a, b) => b - a).map(formName), '태운 불': g.burns.map(burnText), '친구가 태운 불': told.map(burnText) };
  if (!g.done) v['지금 확률'] = g.n < 3 ? { '굽기': say('weak') } : { '약불': say('weak'), '센불': say('strong') };
  else { v['기록'] = g.best ? formName(g.best) : '빈 접시'; v['친구에게 보낼 글'] = shareText(t); }
  if (last) v['방금 탄 붕어빵'] = { '이름': formName(last.n), '속': FILLS[last.fi][0], '태운 불': `${last.turn}번째`, '고른 불': FIRE[last.fire], '탈 확률': `${last.pct}%`, '묘비명': last.line };
  Store.set('now', v);
}

const FONT = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif';
// 웹 글꼴은 글자 묶음마다 따로 온다. canvas에 쓴 글자가 덜 왔으면 받아 온 뒤에 again을 한 번 부른다
let inked = ''; // 카드에 적은 글자
function whenType(text, again) { const F = document.fonts, late = new Set(); if (!F || !F.load || !F.forEach) return; F.forEach(f => { if (f.status !== 'loaded') late.add(f); }); if (late.size) Promise.all([700, 800, 900].map(w => F.load(`${w} 40px Pretendard`, text))).then(a => { if (a.flat().some(f => late.has(f))) again(); }, again); }
const type = (c, s, x, y, size, w, col, align = 'left') => { inked += s; c.font = `${w} ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); return c.measureText(s).width; };
// 한 줄에 안 들어가면 두 줄의 길이가 가장 비슷한 곳에서 나눈다
function wrap(c, s, size, w, max) { c.font = `${w} ${size}px ${FONT}`; const len = q => c.measureText(q).width; if (len(s) <= max) return [s]; const p = s.split(' '), cut = p.slice(1).map((_, i) => [p.slice(0, i + 1).join(' '), p.slice(i + 1).join(' ')]); return cut.length ? cut.reduce((a, b) => Math.max(...b.map(len)) < Math.max(...a.map(len)) ? b : a) : [s]; }
const light = h => { const [r, g, b] = hex(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
// 그리는 동안만 장면 상태를 바꾼다
function posing(o, f) { const keep = { ...S }; Object.assign(S, { burnt: null, bake: 0, after: null, calm: 1, look: [-.25, .1], strong: 0 }, o); try { return f(); } finally { Object.assign(S, keep); } }
function nameplate(c, x, y, k, night) { inked += '스무 번만 굽자'; const keep = S.night; S.night = night; c.drawImage(handle(k), x - 75 * k, y, 150 * k, 38 * k); S.night = keep; }

// 오늘의 붕어빵 카드. 바탕은 그날의 속 색이고, 달을 물었거나 별자리가 됐으면 밤하늘이다. hide면 못 본 모습이라 윤곽만 나온다
function breadCard(t, hide) {
  const { g, info } = t, v = makeCanvas(1080, 1350), c = v.getContext('2d'), n = g.best, dark = !!REST(n)[3], base = FILLS[info.fi][1], L = dark ? 0 : light(base), ink = L > .32 ? '#2B1E14' : '#FFF6E3', c4 = tally(g);
  if (dark) posing({ night: 1 }, () => { c.save(); c.scale(3.36, 3.36); sky(c, 322, 402, 1, 0); c.restore(); });
  else { c.fillStyle = base; c.fillRect(0, 0, 1080, 1350); c.fillStyle = L > .32 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.07)'; c.beginPath(); c.arc(540, 760, 610, 0, 7); c.fill(); }
  type(c, info.kind === 'num' ? info.text : `${info.text} ${info.week}요일`, 64, 94, 42, 700, ink); type(c, `${FILLS[info.fi][0]} 속`, 1016, 94, 42, 700, ink, 'right');
  const name = n === TOP ? `${SECRET}이 들어 있었다` : n ? STAGES[n][0] : '빈 접시'; const y = 256;
  if (n) { const w = type(c, `+${n}`, 58, y, 168, 900, ink); let z = 92; c.font = `900 ${z}px ${FONT}`; while (c.measureText(name).width > 1016 - 88 - w && z > 44) c.font = `900 ${--z}px ${FONT}`; type(c, name, 88 + w, y - 6, z, 900, ink); } else type(c, name, 60, y, 150, 900, ink);
  posing({ n, fi: info.fi, night: 0, px: 2.7, split: -9999 }, () => { c.save(); c.translate(540 - 195 * 3.36, 292); c.scale(3.36, 3.36); drawDish(c, 390, 238, { px: 2.7, bare: 1, stiff: 1, plain: 1, shade: hide && n > 0 }); c.restore(); });
  const all = [...'y'.repeat(c4.y), ...'o'.repeat(c4.o), ...'w'.repeat(c4.w), ...'b'.repeat(c4.b)], s = 40, gap = (952 - s * 20) / 19;
  all.forEach((k, i) => { const x = 64 + i * (s + gap); c.fillStyle = { y: '#F0C44C', o: '#E8702A', w: '#FFFDF6', b: '#1B1310' }[k]; c.strokeStyle = k === 'b' && L <= .32 ? '#C9B8A0' : '#2B1E14'; c.lineWidth = 4; c.beginPath(); roundBox(c, x, 1112, s, s, 7); c.fill(); c.stroke(); });
  type(c, `${endName(info)} +${limit(g.us)}${g.left ? `, 남긴 불 ${g.left}번` : ''}`, 64, 1210, 38, 800, ink);
  // 많이 태웠으면 글자를 줄이고, 그래도 넘치면 두 줄로 적는다
  const list = g.burns.map(burnText), burns = '태운 불 ' + (list.join(', ') || '없음'), wide = z => { c.font = `700 ${z}px ${FONT}`; return c.measureText(burns).width > 952; }; let z = 38; while (wide(z) && z > 31) z--;
  const long = wide(z), half = Math.ceil(list.length / 2); if (!long) type(c, burns, 64, 1262, z, 700, ink); else { type(c, `태운 불 ${list.slice(0, half).join(', ')},`, 64, 1246, z, 700, ink); type(c, list.slice(half).join(', '), 64, 1282, z, 700, ink); }
  nameplate(c, long ? 885 : 540, 1284, 1.75, dark ? 1 : 0); return v;
}
// 묘비 카드. 눈 오는 밤, 작은 묘비 하나
function tombCard(b, hide) {
  const v = makeCanvas(1080, 1350), c = v.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, '#0C0F1E'); g.addColorStop(1, '#262C49'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.2 + pick(i) * .55})`; c.beginPath(); c.arc(pick(i + 100) * 1080, pick(i + 200) * 760, 1 + pick(i + 300) * 2.2, 0, 7); c.fill(); }
  const hill = (y, a, b2, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(260, y - a, 520, y - a, 700, y - a * .5); c.bezierCurveTo(860, y - b2, 980, y - b2, 1080, y - a * .3); c.lineTo(1080, 1350); c.lineTo(0, 1350); c.fill(); };
  hill(905, 60, 20, '#5C678F'); const lit = c.createLinearGradient(0, 900, 0, 1350); lit.addColorStop(0, '#E9EDF8'); lit.addColorStop(1, '#9AA5C6'); hill(985, 46, 60, lit);
  // 타 버린 붕어빵은 눈에 반쯤 묻혔다
  posing({ n: b.n, fi: b.fi, night: 1, px: 2.2 }, () => { iron || prepare(2); c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(1080, 0); c.lineTo(1080, 1085); c.bezierCurveTo(900, 1050, 780, 1106, 640, 1092); c.bezierCurveTo(420, 1070, 240, 1112, 0, 1084); c.closePath(); c.clip(); const [fx, fy, fs, fr] = b.n === 11 ? [400, 930, 2.05, 0] : b.n > 11 ? [318, 930, 1.56, -.08] : [300, 968, 1.7, -.12]; putForm(c, b.n, fx, fy, fs, hide ? { px: 2.2, shade: '#0B0A0E', stiff: 1, r: fr } : { px: 2.2, burnt: 1, stiff: 1, r: fr }); c.restore(); for (let i = 0; i < 9; i++) { const k = i / 9; puff(c, 330 + Math.sin(k * 7) * 34 + k * 40, 850 - k * 380, 40 + 74 * k, .34 * (1 - k), 0, i); } });
  const heap = c.createLinearGradient(0, 1070, 0, 1124); heap.addColorStop(0, '#EDF0FA'); heap.addColorStop(1, 'rgba(226,231,245,0)'); c.fillStyle = heap; c.beginPath(); c.moveTo(-20, 1124); c.bezierCurveTo(60, 1062, 170, 1074, 232, 1086); c.bezierCurveTo(300, 1060, 392, 1064, 440, 1090); c.bezierCurveTo(490, 1078, 540, 1090, 570, 1124); c.closePath(); c.fill();
  c.fillStyle = 'rgba(70,82,122,.4)'; c.beginPath(); c.ellipse(775, 1100, 230, 24, 0, 0, 7); c.fill();
  // 묘비
  const px = 3.1, st = makeCanvas(112 * px, 142 * px), k = st.getContext('2d'); k.scale(px, px); k.px = px; k.night = 0;
  add(k, [0, 0, 112, 142], FREE, { ramp: 'stone', round: 4, puff: 10, emboss: 5, soft: .5, brown: .62, blot: .26, edge: .06, gloss: .04, pore: .8, shadow: [.42, .46, .6], shape: q => q.fill(p2('M7 142V54C7 16 30 5 56 5C82 5 105 16 105 54V142Z')), lines: q => { q.strokeStyle = '#484848'; q.lineWidth = 2.4; q.stroke(p2('M14 142V56C14 24 34 12.5 56 12.5C78 12.5 98 24 98 56V142')); } });
  k.textAlign = 'center'; const T = (s, y, w, z) => { inked += s; k.fillStyle = 'rgba(255,255,255,.35)'; k.font = `${w} ${z}px ${FONT}`; k.fillText(s, 56, y + .7); k.fillStyle = '#231E1C'; k.fillText(s, 56, y); };
  T('+' + b.n, 52, 900, 36); let z = 14; k.font = `900 ${z}px ${FONT}`; while (k.measureText(STAGES[b.n][0]).width > 80) k.font = `900 ${z -= .5}px ${FONT}`; T(STAGES[b.n][0], 74, 900, z); T(`${b.turn}번째 불, ${FIRE[b.fire]}`, 95, 700, 10.5); T(`탈 확률 ${b.pct}%`, 110, 700, 10.5);
  c.save(); c.translate(775, 1103); c.scale(1.25, 1.25); c.translate(-760, -1103); c.drawImage(st, 586, 662, 348, 441); c.fillStyle = '#F6F8FE'; c.beginPath(); c.moveTo(560, 1112); c.bezierCurveTo(600, 1064, 650, 1064, 690, 1084); c.bezierCurveTo(740, 1056, 800, 1058, 840, 1082); c.bezierCurveTo(880, 1062, 930, 1070, 962, 1112); c.closePath(); c.fill(); c.beginPath(); c.moveTo(603, 742); c.bezierCurveTo(630, 672, 700, 660, 760, 660); c.bezierCurveTo(824, 660, 892, 674, 918, 742); c.bezierCurveTo(900, 716, 870, 722, 850, 704); c.bezierCurveTo(820, 718, 790, 694, 756, 706); c.bezierCurveTo(716, 694, 690, 722, 664, 712); c.bezierCurveTo(640, 726, 620, 720, 603, 742); c.fill(); c.restore();
  for (let i = 0; i < 150; i++) { const r = 2 + pick(i + 11) * 6.5; c.fillStyle = `rgba(255,255,255,${.35 + pick(i + 21) * .6})`; c.beginPath(); c.arc(pick(i + 500) * 1080, pick(i + 700) * 1180, r, 0, 7); c.fill(); }
  // 있었던 일만 적는다
  const lines = wrap(c, b.line, 86, 900, 950), soft = c.createLinearGradient(0, 90, 0, 430); for (const [q, a] of [[0, 0], [.25, .82], [.75, .82], [1, 0]]) soft.addColorStop(q, `rgba(17,21,40,${a})`); c.fillStyle = soft; c.fillRect(0, 90, 1080, 340); lines.forEach((s, i) => type(c, s, 540, 260 + (i - (lines.length - 1) / 2) * 106, 86, 900, '#FFF3DA', 'center'));
  type(c, `탈 확률은 ${b.pct}%였다.`, 540, 260 + (lines.length - 1) * 53 + 92, 46, 700, '#C9CFE4', 'center');
  type(c, b.day, 64, 1296, 38, 700, '#3A4262'); nameplate(c, 860, 1238, 2.1, 1); return v;
}
