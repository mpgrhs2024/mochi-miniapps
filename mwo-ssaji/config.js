/* 어디에서 돌릴 판인지 한 줄로 정한다: 'pickle' | 'toss' | 'web' */
const PLATFORM_MODE = 'pickle';
/* 앱 이름. 이 줄만 고치면 화면, 그림, 복사하는 글이 함께 바뀐다 */
const APP_NAME = '뭐가 진짜 싸지?';

/* 첫 그림을 그리기 전에 화면 종류를 적어 둔다. 토스는 밝은 화면만 쓰고 확대를 막는다 */
(() => {
  const root = document.documentElement;
  root.dataset.platform = PLATFORM_MODE;
  if (PLATFORM_MODE === 'toss') {
    const view = document.querySelector('meta[name=viewport]');
    if (view) view.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  }
  const mq = window.matchMedia('(min-width: 760px)');
  const wide = () => root.classList.toggle('wide', mq.matches || root.hasAttribute('data-wide'));
  wide();
  if (mq.addEventListener) mq.addEventListener('change', wide);
  new MutationObserver(wide).observe(root, { attributes: true, attributeFilter: ['data-wide'] });
})();
