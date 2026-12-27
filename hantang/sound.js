'use strict';
// 한 탕 한 마리 (10/14) 소리. 파일 없이 그 자리에서 만든다. 손이 닿은 뒤에만 켜지고, 소리를 못 내는 기기에서는 조용히 이어진다.
HT.sound = (() => {
  let box = null, out = null, hiss = null;
  const Maker = window.AudioContext || window.webkitAudioContext;
  const wake = () => {
    if (!Maker || !HT.save.setting('sound')) return;
    try {
      if (!box) {
        box = new Maker(); out = box.createGain(); out.gain.value = .5; out.connect(box.destination);
        hiss = box.createBuffer(1, Math.floor(box.sampleRate * .5), box.sampleRate);
        const d = hiss.getChannelData(0), roll = HT.ink.dice(7); for (let i = 0; i < d.length; i++) d[i] = roll() * 2 - 1;
      }
      if (box.state === 'suspended') box.resume().catch(() => {});
    } catch { box = null; }
  };
  const sleep = () => { if (box && box.state === 'running') box.suspend().catch(() => {}); };

  // 음 하나: 높이 a에서 b로, 길이 len초
  const tone = (at, a, b, len, loud, shape = 'sine') => {
    const o = box.createOscillator(), g = box.createGain(), t = box.currentTime + at;
    o.type = shape; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .03);
  };
  // 물소리: 거른 잡음
  const wash = (at, from, to, len, loud) => {
    const s = box.createBufferSource(), f = box.createBiquadFilter(), g = box.createGain(), t = box.currentTime + at;
    s.buffer = hiss; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len + .02);
  };
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const KINDS = {
    stone: () => { tone(0, 920, 610, .055, .28, 'triangle'); },
    lift: () => { tone(0, 520, 760, .05, .16, 'triangle'); },
    // 퐁당. step번째로 앉을수록 뒤따르는 등불 소리가 높아진다
    seat: step => { tone(0, 420, 130, .15, .5); wash(.03, 1500, 500, .24, .22); tone(.12, 260, 620, .07, .12); tone(.16, SCALE[step % 8], SCALE[step % 8], .5, .14); },
    leave: () => { wash(0, 600, 1500, .16, .14); tone(0, 180, 380, .1, .2); },
    no: () => { tone(0, 330, 300, .09, .22, 'triangle'); tone(.1, 250, 215, .13, .22, 'triangle'); },
    tip: () => { tone(0, 784, 784, .12, .14); tone(.09, 1046.5, 1046.5, .2, .14); },
    steam: () => { wash(0, 900, 3200, .45, .16); },
    friend: () => { tone(0, 392, 330, .12, .1); },
    win: () => { [0, 2, 3, 4, 5, 4, 5, 7].forEach((k, i) => { tone(i * .11, SCALE[k], SCALE[k], .5, .2); tone(i * .11, SCALE[k] / 2, SCALE[k] / 2, .4, .1, 'triangle'); }); for (let i = 0; i < 7; i++) tone(.15 + i * .13, 240 + i * 24, 480 + i * 40, .08, .14); wash(.1, 500, 1800, 1, .08); },
    stamp: () => { tone(0, 150, 70, .12, .5); wash(0, 1200, 300, .07, .2); },
  };
  const play = (name, step = 0) => {
    if (!HT.save.setting('sound')) return;
    wake();
    if (box && box.state !== 'closed') try { KINDS[name](step); } catch { /* 소리가 안 나도 게임은 이어진다 */ }
  };
  return { wake, sleep, play };
})();
