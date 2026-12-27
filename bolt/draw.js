/* draw.js: 도면을 그린다. 판, 볼트 머리, 숨은선, 표제란, 작은 그림, 그리고 다 푼 뒤의 분해도.
   규칙은 모른다. 무엇이 어디에 있는지는 rules.js가 셈한 값을 받는다. */
(function (root) {
  'use strict';
  const BT = root.BT, NS = 'http://www.w3.org/2000/svg';

  /* 볼트 다섯 가지. 색을 구별하기 어려워도 머리의 홈 모양으로 알 수 있다. */
  const KINDS = [
    { name: '일자', sign: '－', d: 'M-8.4-2.1h16.8v4.2h-16.8z' },
    { name: '십자', sign: '＋', d: 'M-8.2-2.1h6.1v-6.1h4.2v6.1h6.1v4.2h-6.1v6.1h-4.2v-6.1h-6.1z' },
    { name: '네모', sign: '■', d: 'M-5.6-5.6h11.2v11.2h-11.2z' },
    { name: '세모', sign: '▲', d: 'M0-8.2 7.6 5h-15.2z' },
    { name: '별', sign: '★', d: 'M0-9 2.35-3.24 8.56-2.78 3.8 1.24 5.29 7.28 0 4 -5.29 7.28 -3.8 1.24 -8.56-2.78 -2.35-3.24z' }
  ];

  const n1 = v => Math.round(v * 10) / 10;

  function make(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  function trace(lines) {
    return lines.map(c => 'M' + c.map(([x, y]) => n1(x) + ' ' + n1(y)).join('L') + 'Z').join('');
  }

  function boxOf(lines) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of lines[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* 나뭇결과 쇠의 빗금. 도면에서 재료를 나타내는 방법 그대로다. */
  function stuffs(defs, id) {
    const wood = (key, turn) => {
      const p = make('pattern', { id: id + key, width: 64, height: 26, patternUnits: 'userSpaceOnUse', patternTransform: turn ? 'rotate(90)' : null }, defs);
      make('rect', { width: 64, height: 26, class: 'f-wood' }, p);
      make('path', { d: 'M0 5.5C16 3.5 30 8 64 5.5M0 14.5C20 17 40 11.5 64 14.5M0 22C24 20.5 44 24 64 22', class: 'l-wood' }, p);
    };
    wood('wood', false); wood('woodv', true);
    const s = make('pattern', { id: id + 'steel', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    make('rect', { width: 8, height: 8, class: 'f-steel' }, s);
    make('path', { d: 'M0 0V8', class: 'l-steel' }, s);
  }

  function skin(p, id) {
    if (p.stuff === 's') return 'url(#' + id + 'steel)';
    const b = boxOf(p.lines);
    return 'url(#' + id + (b.h > b.w * 1.1 ? 'woodv' : 'wood') + ')';
  }

  /* 볼트 머리 하나. (0, 0)이 가운데다. */
  function head(kind, parent, extra) {
    const g = make('g', Object.assign({ class: 'bolt k' + kind }, extra), parent);
    make('circle', { r: 15, class: 'cap' }, g);
    make('circle', { r: 11.8, class: 'rim' }, g);
    make('path', { d: KINDS[kind].d, class: 'slot' }, g);
    return g;
  }

  /* 화면의 글 옆에 쓰는 작은 볼트 */
  function icon(kind) {
    return '<svg class="bolt k' + kind + '" viewBox="-16.5 -16.5 33 33" aria-hidden="true"><circle r="15" class="cap"/><circle r="11.8" class="rim"/><path class="slot" d="' + KINDS[kind].d + '"/></svg>';
  }

  /* 도면 한 장. info.cells는 표제란에 적을 [이름, 값]들 */
  function board(host, m, kinds, info) {
    host.textContent = '';
    const id = 'b' + (board.count = (board.count || 0) + 1) + '-';
    const svg = make('svg', { viewBox: '-8 -8 376 416', class: 'sheet', 'aria-hidden': 'true', focusable: 'false' }, host);
    stuffs(make('defs', {}, svg), id);
    make('rect', { x: -8, y: -8, width: 376, height: 416, class: 'paper' }, svg);
    let grid = '';
    for (let v = 20; v < 360; v += 20) grid += 'M' + v + '-1.5V401.5';
    for (let v = 20; v < 400; v += 20) grid += 'M-1.5 ' + v + 'H361.5';
    make('path', { d: grid, class: 'grid' }, svg);
    const vals = {};
    block(make('g', { class: 'block' }, svg), info, vals);

    const parts = make('g', { class: 'parts' }, svg), ghosts = make('g', { class: 'ghosts' }, svg), marks = make('g', { class: 'marks' }, svg);
    const view = { svg, id, vals, parts, ghosts, marks, plates: [], bolts: [], hid: [], rings: [] };
    m.plates.forEach((p, z) => {
      const d = trace(p.lines), g = make('g', { class: 'plate' }, parts);
      make('path', { d, class: 'drop', transform: 'translate(0 2.6)' }, g);
      make('path', { d, class: 'body', fill: skin(p, id) }, g);
      const line = make('path', { d, class: 'edge' }, ghosts);
      view.plates.push({ g, line });
      m.bolts.forEach(b => {
        if (b.z !== z) return;
        const at = 'translate(' + b.x + ' ' + b.y + ')';
        view.bolts[b.i] = head(kinds[b.i], parts, { transform: at, 'data-bolt': b.i });
      });
    });
    m.bolts.forEach(b => {
      const at = 'translate(' + b.x + ' ' + b.y + ')';
      const h = make('g', { class: 'hid k' + kinds[b.i], transform: at }, ghosts);
      make('circle', { r: 14 }, h);
      make('path', { d: KINDS[kinds[b.i]].d }, h);
      view.hid[b.i] = h;
      view.rings[b.i] = make('circle', { r: 19.5, class: 'ring', cx: b.x, cy: b.y }, marks);
    });
    frame(svg);
    return view;
  }

  /* 테두리 두 줄. 바깥을 종이색으로 덮어서 떨어지는 판이 테두리 안에서만 보인다. */
  function frame(svg) {
    make('path', { d: 'M-8-8H368V408H-8ZM-1.5-1.5V401.5H361.5V-1.5Z', class: 'cover' }, svg);
    make('path', { d: 'M-6-6H366V406H-6Z', class: 'hair' }, svg);
    make('path', { d: 'M-1.5-1.5H361.5V401.5H-1.5ZM180-6V-1.5M180 401.5V406M-6 200H-1.5M361.5 200H366', class: 'frame' }, svg);
  }

  function block(g, info, vals) {
    const cells = info.cells, w = 46, x0 = 361.5 - w * cells.length, y0 = 371.5;
    let d = 'M' + x0 + ' 401.5V' + y0 + 'H361.5';
    cells.forEach(([k, v], i) => {
      const x = x0 + i * w;
      if (i) d += 'M' + x + ' ' + y0 + 'V401.5';
      make('text', { x: x + 5, y: y0 + 10.5, class: 'key' }, g).textContent = k;
      (vals[k] = make('text', { x: x + 5, y: y0 + 24, class: 'val' }, g)).textContent = v;
    });
    make('path', { d, class: 'hair' }, g);
  }

  /* 판 하나를 돌리거나 내린 자리. pin을 가운데로 deg만큼 돌고 (dx, dy)만큼 옮긴다. */
  function move(plate, deg, pin, dx, dy, fade) {
    const t = (dx || dy ? 'translate(' + n1(dx) + ' ' + n1(dy) + ')' : '') + (deg ? 'rotate(' + Math.round(deg * 100) / 100 + ' ' + n1(pin[0]) + ' ' + n1(pin[1]) + ')' : '');
    plate.g.setAttribute('transform', t);
    plate.line.setAttribute('transform', t);
    plate.g.style.opacity = fade == null ? '' : fade;
  }

  /* 분해도: 물건을 비스듬히 보고, 판을 앞뒤 차례대로 한 축 위에 벌려 놓는다.
     t가 0이면 정면, 1이면 다 벌린 모습이다. 판 하나의 변환 행렬을 돌려준다. */
  function spread(m) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of m.plates) { const b = boxOf(p.lines); x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.h); }
    // 겹치지 않는 판끼리는 같은 층에 둔다
    const level = [];
    m.plates.forEach((p, z) => {
      const b = boxOf(p.lines);
      let l = 0;
      for (let q = 0; q < z; q++) { const c = boxOf(m.plates[q].lines); if (b.x < c.x + c.w && c.x < b.x + b.w && b.y < c.y + c.h && c.y < b.y + b.h) l = Math.max(l, level[q] + 1); }
      level.push(l);
    });
    const floors = Math.max(...level) + 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const A = .52, B = -.2, UP = -.2, w = (x1 - x0) * A, h = (y1 - y0) - (x1 - x0) * B;
    const step = floors > 1 ? Math.max(24, Math.min(66, (346 - w * .84) / (floors - .4))) : 0, far = step * (floors - .4);
    const s = Math.min(.96, (346 - far) / w, (352 + far * UP) / h);
    return {
      floors, step, UP,
      /* 판 z를 축을 따라 앞으로 ahead칸 더 내민 자리의 변환 행렬 */
      at(z, t, ahead) {
        const k = (level[z] - (floors - .6) / 2 + (ahead || 0)) * step * t, a = 1 + (A * s - 1) * t, b = B * s * t, d = 1 + (s - 1) * t;
        return [a, b, 0, d, cx + (180 - cx) * t + k - a * cx, cy + (186 - cy) * t + k * UP - b * cx - d * cy];
      },
      /* 판의 두께로 보이게 밑에 깔 그림의 자리 */
      thick(t) { const dx = -5 * t / (A * s * t + 1 - t); return [dx, 2.6 * (1 - t) + (5 * -UP * t - B * s * t * dx) / (1 + (s - 1) * t)]; }
    };
  }

  const matrix = M => 'matrix(' + M.map(v => Math.round(v * 1000) / 1000).join(' ') + ')';
  const put = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];

  /* 볼트가 지나는 축. 판과 판 사이에서만 보이도록 앞 판 바로 뒤에 그린다. */
  function axes(m, sp, t, add) {
    m.bolts.forEach(b => {
      const on = m.plates.filter(p => p.pins >> b.i & 1).map(p => p.z);
      on.forEach((z, i) => {
        const from = put(sp.at(z, t), b.x, b.y), to = i + 1 < on.length ? put(sp.at(on[i + 1], t), b.x, b.y) : put(sp.at(z, t, AHEAD), b.x, b.y);
        add(from, to, z, i + 1 < on.length ? on[i + 1] : -1, b);
      });
    });
  }
  const AHEAD = .5;

  /* 화면의 도면을 분해도로 벌린다. t가 0이면 정면이다. */
  function explode(view, m, t) {
    const sp = view.sp || (view.sp = spread(m)), k = sp.thick(t);
    if (!view.axes) {
      view.axes = [];
      axes(m, sp, 1, (from, to, z, next, b) => {
        const l = make('path', { d: 'M' + from.map(n1).join(' ') + 'L' + to.map(n1).join(' '), class: 'axis' });
        view.parts.insertBefore(l, next < 0 ? view.bolts[b.i] : view.plates[next].g);
        view.axes.push(l);
      });
    }
    view.svg.classList.toggle('open', t > 0);
    for (const l of view.axes) l.style.opacity = t < .8 ? 0 : (t - .8) * 5;
    m.plates.forEach((p, z) => {
      const g = view.plates[z].g;
      g.style.opacity = '';
      g.setAttribute('transform', matrix(sp.at(z, t)));
      g.firstChild.setAttribute('transform', 'translate(' + n1(k[0]) + ' ' + n1(k[1]) + ')');
    });
    m.bolts.forEach(b => {
      const g = view.bolts[b.i];
      g.style.opacity = ''; g.style.display = '';
      g.setAttribute('transform', matrix(sp.at(b.z, t, AHEAD)) + ' translate(' + b.x + ' ' + b.y + ')');
    });
  }

  /* 목록에 쓰는 작은 그림. line이면 선만 그린다. */
  function thumb(m, line) {
    let s = '<svg viewBox="0 -4 360 380" class="thumb' + (line ? ' thin' : '') + '" aria-hidden="true">';
    for (const p of m.plates) s += '<path d="' + trace(p.lines) + '" class="' + (p.stuff === 'w' ? 'f-wood' : 'f-steel') + '"/>';
    return s + '</svg>';
  }

  BT.draw = { KINDS, AHEAD, make, trace, boxOf, icon, board, move, spread, axes, explode, thumb };
})(typeof window !== 'undefined' ? window : globalThis);
