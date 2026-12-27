// 빵 굽는 그림 도구. 윤곽과 무늬를 높이로 쌓고 빛을 비춰, 밀가루와 무쇠처럼 보이게 한다
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const p2 = d => new Path2D(d);

// 자리마다 늘 같은 얼룩. 언제 그려도, 결과가 무엇이어도 같다
const GRAIN = (() => { const a = new Float32Array(4096); let s = 77; for (let i = 0; i < 4096; i++) { s = Math.imul(s, 1103515245) + 12345 & 0x7fffffff; a[i] = (s >> 8 & 1023) / 1023; } return a; })();
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = GRAIN[(xi & 63) + (yi & 63) * 64], b = GRAIN[(xi + 1 & 63) + (yi & 63) * 64], c = GRAIN[(xi & 63) + (yi + 1 & 63) * 64], d = GRAIN[(xi + 1 & 63) + (yi + 1 & 63) * 64];
  return (a + (b - a) * su) * (1 - sv) + (c + (d - c) * su) * sv;
}
// 네모 흐리기를 가로와 세로로 두 번씩
function blur(a, w, h, r) {
  r = Math.round(r); if (r < 1) return a;
  const t = new Float32Array(a.length), d = 1 / (2 * r + 1), row = new Float32Array(w);
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) {
      const o = y * w, first = a[o], last = a[o + w - 1]; let s = first * r; for (let i = 0; i <= r; i++) s += i < w ? a[o + i] : last;
      for (let x = 0; x < w; x++) { t[o + x] = s * d; s += (x + r + 1 < w ? a[o + x + r + 1] : last) - (x >= r ? a[o + x - r] : first); }
    }
    // 세로는 한 줄씩 통째로 더하고 빼서 기억 장치를 차례로 읽는다
    const end = (h - 1) * w; for (let x = 0; x < w; x++) row[x] = t[x] * r; for (let i = 0; i <= r; i++) { const o = i < h ? i * w : end; for (let x = 0; x < w; x++) row[x] += t[o + x]; }
    for (let y = 0; y < h; y++) { const o = y * w, p = y + r + 1 < h ? o + (r + 1) * w : end, q = y >= r ? o - r * w : 0; for (let x = 0; x < w; x++) { a[o + x] = row[x] * d; row[x] += t[p + x] - t[q + x]; } }
  }
  return a;
}

// 구워진 정도에 따른 색띠. 0은 흰 반죽, 1은 거의 탄 갈색
const ramp = stops => { const o = new Float32Array(768), s = stops.map(([t, c]) => [t, hex(c)]); for (let i = 0; i < 256; i++) { const t = i / 255; let k = 1; while (k < s.length - 1 && s[k][0] < t) k++; const [a, p] = s[k - 1], [b, q] = s[k]; o.set(mix(p, q, clamp((t - a) / (b - a))), i * 3); } return o; };
const RAMP = {
  crust: ramp([[0, '#FFF6E0'], [.14, '#FCEBC0'], [.3, '#F7D48C'], [.45, '#EDB457'], [.58, '#DD9233'], [.7, '#C2701F'], [.82, '#974C15'], [.93, '#64300F'], [1, '#3A1C0A']]),
  iron: ramp([[0, '#6A625E'], [.5, '#413936'], [1, '#231E1C']]),
  ironN: ramp([[0, '#5F637C'], [.5, '#383A49'], [1, '#191A22']]),
};

/* 높이 그림 하나. W×H는 pixel, o.scale은 한 칸의 pixel. o.shape는 윤곽, o.lines는 무늬(밝으면 솟고 어두우면 파인다),
   o.paint가 있으면 색을 직접 칠한다. round는 가장자리 둥글기, puff는 두툼함, dome은 배의 볼록함, emboss는 무늬 깊이, brown은 구운 정도 */
function relief(W, H, o) {
  W = Math.max(2, Math.round(W)); H = Math.max(2, Math.round(H));
  const s = o.scale, n = W * H, out = makeCanvas(W, H), m = out.getContext('2d', { willReadFrequently: true }), view = o.view || (k => k.scale(s, s));
  const read = f => { const k = makeCanvas(W, H).getContext('2d', { willReadFrequently: true }); f(k); return k.getImageData(0, 0, W, H).data; }, start = k => { k.lineCap = k.lineJoin = 'round'; view(k); };
  start(m); m.fillStyle = m.strokeStyle = '#fff'; o.shape(m); m.setTransform(1, 0, 0, 1, 0, 0);
  const img = m.getImageData(0, 0, W, H), px = img.data;
  const dd = o.lines && read(k => { k.fillStyle = '#808080'; k.fillRect(0, 0, W, H); start(k); o.lines(k); });
  const pp = o.paint && read(k => { start(k); o.paint(k); });
  const al = new Float32Array(n), base = new Float32Array(n), det = new Float32Array(n), ht = new Float32Array(n);
  for (let i = 0; i < n; i++) { al[i] = base[i] = px[i * 4 + 3] / 255; if (dd) det[i] = (dd[i * 4] - 128) / 127; }
  const dm = o.dome ? blur(base.slice(), W, H, 30 * s) : null;
  blur(base, W, H, (o.round ?? 9) * s); if (dd) blur(det, W, H, (o.soft ?? .7) * s);
  const R = (o.puff ?? 26) * s, D = (o.emboss ?? 7) * s, Q = (o.dome || 0) * s, sink = o.sink ? -1 : 1;
  for (let i = 0; i < n; i++) { const b = clamp((base[i] - .2) / .8), e = 1 - (1 - b) * (1 - b); base[i] = b; ht[i] = (Math.sqrt(e) * R + (dm ? dm[i] * Q : 0) + det[i] * D * (o.flat ? 1 : .3 + .7 * b)) * sink; }
  const low = blur(ht.slice(), W, H, 5 * s), cav = 1 / (5 * s);
  const L = RAMP[o.ramp || 'crust'], bread = !o.ramp && !pp, night = o.night, brown = o.brown ?? .5, blot = o.blot ?? .22, edge = o.edge ?? .12, gloss = o.gloss ?? .16, pore = o.pore ?? (bread ? .5 : 0), ox = o.ox || 0, oy = o.oy || 0;
  // 낮에는 왼쪽 위의 해가, 밤에는 틀 아래의 불이 비춘다. moon은 달빛
  const A = o.moon ? [-.8, -.12, .58] : night ? [.05, .8, .6] : [-.44, -.6, .67], B = night ? [-.35, -.7, .62] : [.55, .5, .67];
  const Ac = o.moon ? [.86, .84, .72] : night ? [1.04, .76, .48] : [.66, .65, .62], Bc = night ? [.2, .25, .42] : [.16, .13, .1], Am = night ? [.32, .29, .33] : [.52, .5, .49];
  const sh = o.shadow || (bread ? [.66, .4, .2] : [.5, .46, .46]);
  // 큰 얼룩은 네 점마다 재고 사이를 잇는다
  const G = 4, gw = Math.ceil(W / G) + 2, gh = Math.ceil(H / G) + 2, spot = new Float32Array(gw * gh); for (let j = 0, n = 0; j < gh; j++) for (let i = 0; i < gw; i++, n++) { const X = i * G / s + ox, Y = j * G / s + oy; spot[n] = noise(X / 38 + 3, Y / 33) * .62 + noise(X / 14, Y / 14 + 9) * .38; }
  const toast = o.toast ?? .4, shine = night ? Ac : [1, 1, 1], tone = (v, l, k, sp) => { l = l < 0 ? 0 : l > 1.35 ? 1.35 : l; return v * (l < 1 ? l + (1 - l) * sh[k] * .5 : l) + sp * shine[k]; };
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    if (!al[i]) continue;
    let nx = (ht[x ? i - 1 : i] - ht[x < W - 1 ? i + 1 : i]) / 2, ny = (ht[y ? i - W : i] - ht[y < H - 1 ? i + W : i]) / 2, nz = 1.2;
    const q = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= q; ny *= q; nz *= q;
    const a = Math.max(0, nx * A[0] + ny * A[1] + nz * A[2]), b = Math.max(0, nx * B[0] + ny * B[1] + nz * B[2]), c = clamp((ht[i] - low[i]) * cav * .5, -.5, .5), p = i * 4;
    let r0, g0, b0;
    if (pp && pp[p + 3] > 8) { r0 = pp[p]; g0 = pp[p + 1]; b0 = pp[p + 2]; }
    else {
      const X = x / s + ox, Y = y / s + oy, gi = (y >> 2) * gw + (x >> 2), u = (x & 3) / 4, v = (y & 3) / 4, big = (spot[gi] * (1 - u) + spot[gi + 1] * u) * (1 - v) + (spot[gi + gw] * (1 - u) + spot[gi + gw + 1] * u) * v;
      let t = brown + (big - .5) * blot * 2 + c * toast + (base[i] - .6) * .12 - (1 - base[i]) * edge + (noise(X * .8, Y * .8) - .5) * .05;
      if (pore) { const h = noise(X / 2.6 + 20, Y / 2.6 + 5); if (h > .8) t += (h - .8) * pore; }
      const g = Math.round(clamp(t) * 255) * 3; r0 = L[g]; g0 = L[g + 1]; b0 = L[g + 2];
    }
    const ao = 1 + c * .55, sp = gloss ? Math.pow(a, 22) * gloss * 255 : 0;
    px[p] = tone(r0, (Am[0] + a * Ac[0] + b * Bc[0]) * ao, 0, sp); px[p + 1] = tone(g0, (Am[1] + a * Ac[1] + b * Bc[1]) * ao, 1, sp); px[p + 2] = tone(b0, (Am[2] + a * Ac[2] + b * Bc[2]) * ao, 2, sp); px[p + 3] = al[i] * 255;
  }
  m.putImageData(img, 0, 0);
  return out;
}
// 다 그린 그림을 숯으로 만든다. 갈라진 틈에만 불씨가 조금 남는다
function char(img) {
  const c = makeCanvas(img.width, img.height), k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(img, 0, 0);
  const d = k.getImageData(0, 0, c.width, c.height), p = d.data, s = c.width / 410;
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const x = (i / 4) % c.width / s, y = Math.floor(i / 4 / c.width) / s, l = (p[i] * .4 + p[i + 1] * .45 + p[i + 2] * .15) / 255, q = noise(x / 5, y / 5) * .6 + noise(x / 1.7, y / 1.7) * .4, crack = Math.abs(noise(x / 11 + 40, y / 11) - .5) < .014 ? 1 : 0, v = 9 + Math.pow(l, 2.3) * 132 * (.35 + q); p[i] = crack ? 112 : v * 1.04 + 3; p[i + 1] = crack ? 42 : v * .95; p[i + 2] = crack ? 22 : v * .92; }
  k.putImageData(d, 0, 0); return c;
}
