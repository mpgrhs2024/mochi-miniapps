/* 웹 배포용 다리 스크립트 — 피클 앱 전용 prompt: 링크를 일반 브라우저에서 무해하게 막는다.
   앱 본체의 동작과 저장값에는 손대지 않는다. */
(function () {
  'use strict';
  var NOTE_ID = 'pickle-web-note';
  var hideTimer = null;

  function note() {
    var el = document.getElementById(NOTE_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = NOTE_ID;
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.textContent = '피클 앱 전용 기능입니다';
      el.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:calc(22px + env(safe-area-inset-bottom, 0px))',
        'transform:translate(-50%, 8px)', 'z-index:2147483647',
        'padding:10px 18px', 'border-radius:999px',
        'background:rgba(24,26,30,.94)', 'color:#fff',
        'font:500 13px/1.4 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif',
        'letter-spacing:-.01em', 'white-space:nowrap', 'pointer-events:none',
        'box-shadow:0 6px 22px rgba(0,0,0,.22)', 'opacity:0',
        'transition:opacity .18s ease, transform .18s ease'
      ].join(';');
      document.body.appendChild(el);
    }
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, 0)';
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%, 8px)';
    }, 1900);
  }

  function promptLink(target) {
    if (!target || !target.closest) return null;
    return target.closest('a[href^="prompt:" i], area[href^="prompt:" i]');
  }

  function block(e) {
    if (promptLink(e.target)) {
      e.preventDefault(); // 기본 이동만 막는다. 앱 자체의 클릭 처리는 그대로 둔다.
      note();
    }
  }

  document.addEventListener('click', block, true);
  document.addEventListener('auxclick', block, true);
})();
