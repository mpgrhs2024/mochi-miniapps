'use strict';
// 셔터 열어 (9/14) 저장과 소리. 이름은 모두 shut:으로 시작하고, 앱을 열기만 해서는 아무것도 적지 않는다.
SH.store = {
  spare: {}, // 저장이 막힌 곳에서는 켜 둔 동안만 기억한다
  get(key, or = null) { let raw; try { raw = localStorage.getItem('shut:' + key); } catch (e) { raw = this.spare[key]; } if (raw == null) raw = this.spare[key]; if (raw == null) return or; try { return JSON.parse(raw); } catch (e) { return or; } },
  set(key, value) { const raw = JSON.stringify(value); try { localStorage.setItem('shut:' + key, raw); delete this.spare[key]; } catch (e) { this.spare[key] = raw; } },
  drop(key) { delete this.spare[key]; try { localStorage.removeItem('shut:' + key); } catch (e) { /* 지울 것이 없다 */ } },
  wipe() { this.spare = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith('shut:')) localStorage.removeItem(k); } catch (e) { /* 지울 것이 없다 */ } },
};
const S = SH.store;

// 설정
SH.setup = () => ({ 소리: true, 천천히: false, 차분히: false, 화면: '자동', ...S.get('설정', {}) });

// 도감: {물건: [보통을 본 수, 진짜를 본 수, 내가 산 수]}
SH.dex = () => S.get('도감', {});
SH.learn = (st, mine) => { const dex = SH.dex(), fresh = []; for (const it of st.items) { const row = dex[it.id] || [0, 0, 0], k = it.real ? 1 : 0; if (!row[0] && !row[1]) fresh.push(it.id); row[k] = Math.min(999, row[k] + 1); if (mine) row[2] = Math.min(999, row[2] + 1); dex[it.id] = row; } S.set('도감', dex); return fresh; };
SH.stars = (dex = SH.dex()) => { const two = SH.IDS.filter(id => SH.GOODS[id].갈림); return `${two.filter(id => SH.knows(dex, id, true)).length}/${two.length}`; }; // 값나가는 쪽까지 본 물건
SH.knows = (dex, id, real) => { const row = dex[id]; return !!row && row[real ? 1 : 0] > 0; };

// 별일 도장
SH.MARKS = {
  첫낙찰: ['첫 낙찰', '창고를 처음으로 샀어요'], 본전딱: ['본전 딱', '산 값과 판 값이 거의 같았어요'], 열배: ['열 배', '산 값의 열 배로 팔았어요'],
  야옹: ['야옹 낙찰', '고양이가 창고를 샀어요. 돈은 없대요'], 상자고양이: ['상자에서 야옹', '산 상자에서 고양이가 나왔어요'], 어처구니: ['어처구니', '손잡이 없는 맷돌을 샀어요'],
  천구백: ['1998', '1998년 동전을 찾았어요'], 못난달: ['못난 보름달', '이은 자국이 있는 달항아리를 찾았어요'], 민수야: ['민수야 미안해', '“민수 거” 공을 민수 앞에서 샀어요'],
  구경: ['구경만 실컷', '한 바퀴 내내 하나도 안 샀어요'], 싹쓸이: ['싹쓸이', '한 바퀴에 다섯 곳을 모두 샀어요'], 빈틈없이: ['빈틈없이', '세 곳 넘게 사서 모두 남겼어요'],
};
SH.mark = names => { const have = S.get('도장', []), fresh = names.filter(n => !have.includes(n)); if (fresh.length) S.set('도장', have.concat(fresh)); return fresh; };

// ── 소리 ── 손이 닿은 뒤에만 만들고, 소리를 못 내는 기기에서는 조용히 넘어간다
SH.sound = {
  ctx: null, on: true,
  wake() { // 누를 때마다 부른다
    if (!this.on) return; const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    try { if (!this.ctx) { this.ctx = new Ctx(); this.out = this.ctx.createGain(); this.out.gain.value = .5; this.out.connect(this.ctx.destination); const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = Math.imul(s, 48271) % 2147483647; d[i] = s / 1073741824 % 1; } this.hiss = b; } if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); } catch (e) { this.ctx = null; }
  },
  tone(f, at, len, { type = 'triangle', loud = .3, to = f } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t0); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t0 + len); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(loud, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + len); o.connect(g); g.connect(this.out); o.start(t0); o.stop(t0 + len + .02); },
  noise(at, len, f, loud = .3, q = 1) { const c = this.ctx, b = c.createBufferSource(), g = c.createGain(), w = c.createBiquadFilter(), t0 = c.currentTime + at; b.buffer = this.hiss; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; g.gain.setValueAtTime(loud, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + len); b.connect(w); w.connect(g); g.connect(this.out); b.start(t0, (f % 97) / 100, len + .05); },
  play(name, k = 0) { if (!this.on || !this.ctx || this.ctx.state !== 'running') return; try { this[name](k); } catch (e) { /* 소리가 안 나도 놀이는 이어진다 */ } },
  shutter() { for (let i = 0; i < 9; i++) { this.noise(i * .045, .05, 900 + i % 3 * 500, .3, 2); this.tone(95 + i % 2 * 25, i * .045, .05, { type: 'square', loud: .06 }); } this.noise(.42, .12, 260, .5); },
  drop() { for (let i = 0; i < 5; i++) this.noise(i * .04, .05, 1300 - i * 150, .28, 2); this.tone(90, .2, .22, { type: 'sine', loud: .6, to: 45 }); this.noise(.2, .12, 220, .6); },
  click() { this.noise(0, .02, 3200, .35, 3); this.tone(1400, 0, .02, { type: 'square', loud: .06 }); },
  see(k) { this.tone(660 + k * 60, 0, .06, { type: 'sine', loud: .16 }); },
  look() { this.tone(880, 0, .07, { type: 'sine', loud: .2 }); this.tone(1320, .06, .12, { type: 'sine', loud: .2 }); },
  bid(k) { this.tone(300 + Math.min(k, 24) * 14, 0, .1, { loud: .34 }); this.noise(0, .03, 1800, .22, 2); },
  mine(k) { this.tone(440 + Math.min(k, 24) * 16, 0, .12, { loud: .36 }); this.tone(660 + Math.min(k, 24) * 24, .05, .14, { loud: .24 }); },
  call(k) { this.tone(210 + k * 30, 0, .1, { type: 'sine', loud: .5, to: 150 }); this.noise(0, .03, 900, .4); },
  sold() { this.tone(190, 0, .16, { type: 'sine', loud: .7, to: 90 }); this.noise(0, .05, 1100, .6); this.tone(190, .16, .2, { type: 'sine', loud: .7, to: 80 }); this.noise(.16, .06, 900, .6); },
  out(k) { this.tone(392 + k * 65, 0, .09, { loud: .3 }); this.tone(588 + k * 98, .04, .12, { type: 'sine', loud: .2 }); },
  roll() { for (let i = 0; i < 14; i++) this.noise(i * .07, .04, 420, .08 + i * .014, 1.5); },
  even() { this.tone(130, 0, .16, { type: 'sine', loud: .8, to: 60 }); this.noise(0, .05, 500, .5); this.tone(784, .08, .25, { type: 'sine', loud: .22 }); },
  good() { [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(f, i * .085, .3, { loud: .26 }); }); this.noise(.34, .3, 6000, .06); },
  bad() { [392, 349, 311, 262].forEach((f, i) => this.tone(f, i * .16, .26, { loud: .24, to: f * .97 })); },
  meow() { this.tone(620, 0, .16, { type: 'sawtooth', loud: .1, to: 940 }); this.tone(940, .16, .28, { type: 'sawtooth', loud: .1, to: 480 }); },
  tick(k) { this.noise(0, .018, k ? 2600 : 2000, .16, 6); },
  rustle() { this.noise(0, .09, 1500, .16, .8); this.noise(.13, .1, 1200, .2, .8); this.noise(.28, .07, 1700, .14, .8); },
};
