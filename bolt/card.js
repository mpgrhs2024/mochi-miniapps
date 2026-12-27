/* card.js: 공유 카드 한 장(1080 x 1350)과, 함께 붙여 넣을 글 */
(function (root) {
  'use strict';
  const BT = root.BT, D = BT.draw;
  const W = 1080, H = 1350, TEXT = 'Pretendard, "Pretendard Variable", -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif', NUM = '"Barlow Condensed", "Avenir Next Condensed", ' + TEXT;
  const C = { paper: '#F3F5F6', sheet: '#FBFCFC', ink: '#1F2C36', sub: '#566672', line: '#C5CED5', point: '#4A6378', wood: '#ECDEC6', grain: '#D8C6A6', steel: '#D5DEE5', hatch: '#BECAD3', side: '#8D9BA6', cap: ['#D9A52B', '#B5502D', '#2C8C78', '#2C333B', '#7C4A91'] };
  const GRADE = ['', '견습', '숙련', '명장'];

  function tile(w, h, paint) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); paint(x); return c; }
  function skins(ctx) {
    const wood = turn => {
      const t = tile(turn ? 26 : 64, turn ? 64 : 26, x => {
        x.fillStyle = C.wood; x.fillRect(0, 0, 64, 64);
        if (turn) x.transform(0, 1, 1, 0, 0, 0);
        x.strokeStyle = C.grain; x.lineWidth = 1; x.stroke(new Path2D('M0 5.5C16 3.5 30 8 64 5.5M0 14.5C20 17 40 11.5 64 14.5M0 22C24 20.5 44 24 64 22'));
      });
      return ctx.createPattern(t, 'repeat');
    };
    const steel = ctx.createPattern(tile(11, 11, x => { x.fillStyle = C.steel; x.fillRect(0, 0, 11, 11); x.strokeStyle = C.hatch; x.lineWidth = 1; x.stroke(new Path2D('M-3 14 14-3M-3 3 3-3M8 14 14 8')); }), 'repeat');
    return { wood: wood(false), woodv: wood(true), steel };
  }
  function bolt(ctx, k) {
    const disc = r => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); };
    disc(15); ctx.fillStyle = C.cap[k]; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.stroke();
    disc(11.8); ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = k ? '#FFFFFF' : '#2A2008'; ctx.fill(new Path2D(D.KINDS[k].d));
  }

  /* 분해도. (x, y)는 왼쪽 위, s는 도면 한 칸의 크기 */
  function parts(ctx, m, kinds, x, y, s) {
    const sp = D.spread(m), skin = skins(ctx), k = sp.thick(1), wires = m.plates.map(() => []), tips = [];
    D.axes(m, sp, 1, (from, to, z, next, b) => (next < 0 ? tips[b.i] = [from, to] : wires[next].push([from, to])));
    const wire = l => { ctx.beginPath(); ctx.moveTo(l[0][0], l[0][1]); ctx.lineTo(l[1][0], l[1][1]); ctx.strokeStyle = C.point; ctx.lineWidth = 1; ctx.setLineDash([7, 2.4, 1.6, 2.4]); ctx.stroke(); ctx.setLineDash([]); };
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
    m.plates.forEach((p, z) => {
      const path = new Path2D(D.trace(p.lines)), b = D.boxOf(p.lines);
      wires[z].forEach(wire);
      ctx.save(); ctx.transform(...sp.at(z, 1));
      ctx.save(); ctx.translate(k[0], k[1]); ctx.fillStyle = C.side; ctx.fill(path, 'evenodd'); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.stroke(path); ctx.restore();
      ctx.fillStyle = p.stuff === 's' ? skin.steel : b.h > b.w * 1.1 ? skin.woodv : skin.wood;
      // 무늬 그림은 두 배로 그려 두었으니 반으로 줄여 채운다
      ctx.save(); ctx.clip(path, 'evenodd'); ctx.scale(.5, .5); ctx.fillRect(b.x * 2 - 4, b.y * 2 - 4, b.w * 2 + 8, b.h * 2 + 8); ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke(path); ctx.restore();
      m.bolts.forEach(q => { if (q.z !== z) return; wire(tips[q.i]); ctx.save(); ctx.transform(...sp.at(z, 1, D.AHEAD)); ctx.translate(q.x, q.y); bolt(ctx, kinds[q.i]); ctx.restore(); });
    });
    ctx.restore();
  }

  function runs(order) { const out = []; for (const c of order) { const k = D.KINDS.findIndex(q => q.sign === c), r = out[out.length - 1]; if (r && r.k === k) r.n++; else out.push({ k, n: 1 }); } return out; }

  function paint(cv, d) {
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), r = d.r, grade = BT.save.grade(r);
    const text = (s, x, y, size, o) => { o = o || {}; ctx.font = (o.w || 400) + ' ' + size + 'px ' + (o.f || TEXT); ctx.fillStyle = o.c || C.ink; ctx.textAlign = o.a || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y); return ctx.measureText(s).width; };
    const line = (path, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(new Path2D(path)); };
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.sheet; ctx.fillRect(48, 48, W - 96, H - 96);
    let grid = '';
    for (let x = 48; x < W - 48; x += 41) grid += 'M' + x + ' 48V' + (H - 48);
    for (let y = 48; y < H - 48; y += 41.8) grid += 'M48 ' + y + 'H' + (W - 48);
    ctx.globalAlpha = .3; line(grid, C.line, 1); ctx.globalAlpha = 1;
    line('M34 34H1046V1316H34Z', C.line, 2); line('M48 48H1032V1302H48ZM540 34V48M540 1302V1316M34 675H48M1032 675H1046', C.ink, 3);

    text(d.over, 88, 124, 32, { c: C.sub });
    text(d.name, 86, 204, 72, { w: 700 });
    // 도장
    ctx.save(); ctx.translate(924, 158); ctx.rotate(-.14);
    const ring = (R, w) => { ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.lineWidth = w; };
    ring(74, 5); if (grade === 3) { ctx.fillStyle = C.point; ctx.fill(); } ctx.strokeStyle = C.point; ctx.stroke();
    ring(64, 2); ctx.strokeStyle = grade === 3 ? '#FFFFFF' : C.point; ctx.stroke();
    text(GRADE[grade], 0, 17, 46, { w: 700, a: 'center', c: grade === 3 ? '#FFFFFF' : C.point });
    ctx.restore();

    parts(ctx, d.m, d.kinds, 104, 176, 2.42);

    // 봉투에 담은 차례
    const list = runs(r.order), size = 46, lap = 25, wide = list.reduce((w, q) => w + size + (q.n - 1) * lap + 22, -22), k = Math.min(1, 900 / wide);
    ctx.save(); ctx.translate(88, 1092); ctx.scale(k, k);
    let x = 0;
    for (const q of list) { for (let i = 0; i < q.n; i++) { ctx.save(); ctx.translate(x + size / 2 + i * lap, 0); ctx.scale(size / 33, size / 33); bolt(ctx, q.k); ctx.restore(); } x += size + (q.n - 1) * lap + 22; }
    ctx.restore();
    let at = 88;
    at += text('봉투 ', at, 1184, 42, { w: 700 });
    at += text(String(r.runs), at, 1184, 76, { w: 600, f: NUM }) + 4;
    at += text('개로 끝', at, 1184, 42, { w: 700 }) + 22;
    text(note(r), at, 1184, 30, { c: C.sub });

    // 표제란
    line('M48 1222H1032', C.ink, 2);
    let c = 88;
    for (const [key, val] of d.cells) { text(key, c, 1256, 20, { c: C.sub }); c += Math.max(text(val, c, 1288, 28, { w: 600 }), 60) + 44; }
    text('볼트 풀기', 992, 1282, 34, { w: 700, a: 'right', c: C.point });
  }
  function note(r) {
    if (r.runs > r.par) return '최소 ' + r.par + '개';
    return '여분 봉투 없이' + (r.undo + r.hint === 0 ? ', 되돌리기도 없이' : '');
  }

  /* 글꼴 조각이 늦게 오는 기기가 있어, 쓴 글자를 불러온 뒤 새로 온 것이 있으면 한 번 더 그린다 */
  function draw(cv, d, again) {
    paint(cv, d);
    const f = document.fonts;
    if (!f || !f.load) return;
    const words = d.over + d.name + d.cells.flat().join('') + '봉투개로끝여분최소되돌리기도없이볼트풀기견습숙련명장9876543210,.()', late = new Set([...f].filter(x => x.status !== 'loaded'));
    Promise.all([400, 600, 700].flatMap(w => [f.load(w + ' 32px ' + TEXT, words), f.load(w + ' 32px ' + NUM, words)]))
      .then(got => { if (got.flat().some(x => late.has(x))) { paint(cv, d); again(); } }, () => {});
  }

  function text(d) {
    const r = d.r, seq = runs(r.order).map(q => D.KINDS[q.k].sign.repeat(q.n)).join('｜');
    return '볼트 풀기 ' + d.head + '\n「' + d.name + '」 봉투 ' + r.runs + '개로 끝 (최소 ' + r.par + '개) ' + GRADE[BT.save.grade(r)] + (r.runs === r.par && r.undo + r.hint === 0 ? ', 되돌리기 없이' : '') + '\n' + seq;
  }

  BT.card = { draw, text, runs, note, GRADE, W, H };
})(window);
