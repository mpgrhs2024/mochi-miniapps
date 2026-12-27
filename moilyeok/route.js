// 모일역 계산: 역마다 가장 빠른 길(다익스트라)을 구하고, 제일 오래 걸리는 사람의 시간이 가장 짧은 동네를 고른다.
// 시간 = 첫 열차를 탄 뒤 도착역에 내릴 때까지. 갈아타는 걷기와 기다리기는 넣고, 첫 열차 기다리기와 역까지 걷기는 뺀다.
"use strict";
const MOIL = (() => {
  const L = {}, chains = [], walks = {}, spots = [], old = {};
  const base = (l) => (/^\d/.test(l) ? l[0] : l === "gs" ? "gj" : l);
  // 같은 노선의 다른 행선(인천행과 신창행, 하남행과 마천행), 급행과 완행은 같은 승강장에서 갈아탄다
  const SAME = { "1i1s": 1, "5h5m": 1, "99e": 1 };
  const WALK = 210, WALK_GTX = 360, FEWER = 60;

  const line = (id, name, short, wait, text, oneWay) => {
    L[id] = L[id] || { id, name, short, wait };
    const t = text.trim().split(/\s+/), seq = [], sec = [];
    t.forEach((x, i) => (i % 2 ? sec.push(+x) : seq.push(x)));
    chains.push({ id, seq, sec, oneWay: !!oneWay });
  };
  const swap = (text) => text.trim().split("|").forEach((r) => {
    const [s, a, b, t] = r.trim().split(" ");
    walks[s + a + "," + b] = walks[s + b + "," + a] = +t;
  });
  const spot = (text) => text.trim().split("|").forEach((r) => {
    const [s, ...n] = r.trim().split(" ");
    spots.push({ station: s, name: n.join(" ") });
  });

  const alias = (text) => text.trim().split("|").forEach((r) => { const [a, b] = r.trim().split(" "); old[a] = b; });

  let node, edges, at;
  const build = () => {
    if (node) return;
    node = []; edges = []; at = {};
    const key = {};
    const get = (s, l) => {
      const k = s + "," + l;
      if (key[k] === undefined) { key[k] = node.length; node.push([s, l]); edges.push([]); (at[s] = at[s] || []).push(key[k]); }
      return key[k];
    };
    chains.forEach((c) => c.sec.forEach((t, i) => {
      const a = get(c.seq[i], c.id), b = get(c.seq[i + 1], c.id);
      edges[a].push([b, t, 0]);
      if (!c.oneWay) edges[b].push([a, t, 0]);
    }));
    Object.keys(at).forEach((s) => at[s].forEach((a, i) => at[s].slice(i + 1).forEach((b) => {
      const x = node[a][1], y = node[b][1], A = base(x), B = base(y);
      let t = SAME[x + y] || SAME[y + x] ? 0 : walks[s + x + "," + y];
      if (t === undefined) t = walks[s + A + "," + B];
      if (t === undefined) t = x === "ga" || y === "ga" ? WALK_GTX : WALK;
      edges[a].push([b, t + L[y].wait, 1]);
      edges[b].push([a, t + L[x].wait, 1]);
    })));
  };

  // 한 역에서 모든 역까지. 비슷하게 걸리면 덜 갈아타는 길을 고르려고 고를 때만 한 번에 1분을 더한다
  const memo = {};
  const from = (s) => {
    build();
    if (memo[s]) return memo[s];
    if (!at[s]) return null;
    const n = node.length, cost = new Array(n).fill(Infinity), real = new Array(n).fill(0), prev = new Array(n).fill(-1), change = new Array(n).fill(0);
    const heap = [];
    const push = (d, v) => {
      let i = heap.push([d, v]) - 1;
      while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let m = i; const l = 2 * i + 1, r = l + 1;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    at[s].forEach((v) => { cost[v] = 0; push(0, v); });
    while (heap.length) {
      const [d, v] = pop();
      if (d > cost[v]) continue;
      edges[v].forEach(([w, t, x]) => {
        const c = d + t + (x ? FEWER : 0);
        if (c < cost[w]) { cost[w] = c; real[w] = real[v] + t; prev[w] = v; change[w] = x; push(c, w); }
      });
    }
    const end = (z) => at[z] && at[z].reduce((m, v) => (cost[v] < cost[m] ? v : m), at[z][0]);
    const time = (z) => (at[z] ? real[end(z)] : Infinity);
    const legs = (z) => {
      const out = []; let v = end(z);
      while (prev[v] >= 0) {
        const p = prev[v], t = real[v] - real[p], head = out[0];
        if (change[v]) out.unshift({ walk: true, at: node[v][0], sec: t });
        else if (head && head.id === node[v][1]) { head.from = node[p][0]; head.sec += t; }
        else out.unshift({ id: node[v][1], name: L[node[v][1]].name, short: L[node[v][1]].short, from: node[p][0], to: node[v][0], sec: t });
        v = p;
      }
      return out;
    };
    return (memo[s] = { station: s, time, legs });
  };

  const APART = 480;
  // starts: 출발역 이름들, skip: 뺄 역 이름들
  const pick = (starts, skip) => {
    const runs = starts.map(from), no = new Set(skip || []);
    const rate = (s) => {
      const t = runs.map((r) => r.time(s)), max = Math.max(...t), avg = t.reduce((a, b) => a + b, 0) / t.length;
      return { station: s, times: t, max, avg, gap: max - Math.min(...t), score: max + avg / 5 };
    };
    const all = spots.map((p) => Object.assign(rate(p.station), { name: p.name })).sort((a, b) => a.score - b.score);
    const list = all.filter((p) => !no.has(p.station)), got = [];
    [APART, 0].forEach((gap) => list.forEach((p) => {
      if (got.length < 3 && !got.includes(p) && got.every((g) => from(g.station).time(p.station) >= gap)) got.push(p);
    }));
    got.sort((a, b) => Math.round(a.max / 60) - Math.round(b.max / 60) || a.avg - b.avg);
    const mean = all.slice().sort((a, b) => a.avg - b.avg)[0];
    const wide = Object.keys(at).map(rate).sort((a, b) => a.score - b.score)[0];
    return { spots: got, mean, wide: got[0] && got[0].max - wide.max >= 600 ? Object.assign(wide, { name: wide.station + "역 근처", out: true }) : null };
  };
  const names = () => { build(); return Object.keys(at); };
  // 화면에 보일 노선 이름. 행선이 여럿이어도 한 번만
  const linesAt = (s) => {
    build();
    const seen = [];
    (at[s] || []).forEach((v) => { const k = base(node[v][1]); if (!seen.includes(k)) seen.push(k); });
    return seen.map((k) => {
      const l = L[k] || L[k + "i"] || L[k + "h"];
      return { k, name: l.name, short: l.short };
    });
  };
  return { line, swap, spot, alias, from, pick, names, linesAt, base, spots, old };
})();
