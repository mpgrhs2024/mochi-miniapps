/* config.js: 어디에 올리는지 정하고, 그곳의 기능을 잇는 자리를 둔다. 가장 먼저 읽힌다. */
(function (root) {
  'use strict';
  const BT = root.BT = root.BT || {};
  BT.PLATFORM_MODE = 'pickle'; // 'pickle' | 'toss' | 'web'
  BT.VERSION = '1.0';

  /* 바깥 기능을 잇는 자리다. 잇지 않으면 모두 없는 것으로 보고 그냥 지나간다.
     광고는 ready(종류)가 true일 때만 부른다. done은 끝났거나 뜨지 못했을 때 꼭 한 번 부른다.
     rewarded의 done(true)는 보상을 받을 만큼 끝까지 봤다는 뜻이다. */
  BT.host = {
    ready() { return false; },                    // 'interstitial' 또는 'rewarded'
    show(kind, done) { done(false); },
    review() {},                                  // 만족한 순간에만 불린다. 떴는지는 묻지 않는다
    haptic(kind) {                                // 'tick', 'drop', 'done', 'no'
      const ms = { tick: 8, drop: 14, done: [12, 60, 24], no: [6, 40, 6] }[kind];
      if (typeof navigator.vibrate === 'function') try { navigator.vibrate(ms); } catch (e) { /* 막힌 기기 */ }
    },
    saveImage() { return false; },                // (이름, data 주소, 끝나면 부를 것)을 받아 저장을 맡았으면 true
    keep() {}                                     // (저장 이름, 글 또는 null). 저장값을 한 벌 더 적어 둘 곳이 있으면 적는다
  };

  const html = document.documentElement;
  html.dataset.mode = BT.PLATFORM_MODE;
  if (BT.PLATFORM_MODE === 'toss') {
    const view = document.querySelector('meta[name="viewport"]');
    if (view) view.content += ', maximum-scale=1, user-scalable=no';
    document.addEventListener('gesturestart', e => e.preventDefault());
  }

  /* 화면 밝기. 토스에서는 늘 밝게 둔다. */
  const dark = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
  BT.look = function (want) {
    if (want) BT.look.want = want;
    const w = BT.look.want || 'auto';
    const on = BT.PLATFORM_MODE !== 'toss' && (w === 'dark' || (w === 'auto' && !!dark && dark.matches));
    html.dataset.look = on ? 'dark' : 'light';
  };
  if (dark && dark.addEventListener) dark.addEventListener('change', () => BT.look());
  BT.look('auto');

  /* 초점 테두리는 자판을 쓸 때만 보인다. */
  root.addEventListener('keydown', () => html.classList.add('keys'), true);
  root.addEventListener('pointerdown', () => html.classList.remove('keys'), true);
})(window);
