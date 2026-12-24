'use strict';
// 공유 카드를 보여 주고 저장하는 창. share-card.js 다음에 읽는다
// 쓰는 법: ShareCard.open(ShareCard.year({ ... }), { title: '2026 결산표', file: 'eungmo-card.png', caption: '함께 올릴 글' })
ShareCard.open = (() => {
  let box, img, save, head, note, copy, fresh = 0; // fresh는 막 열린 0.6초 동안만 0이 아니다
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  function build() {
    head = el('h2', { id: 'sc-title', tabIndex: -1 });
    img = el('img', { className: 'sc-paper', width: 1080, height: 1350 });
    save = el('a', { className: 'sc-main', textContent: '그림 저장' });
    note = el('textarea', { className: 'sc-text', readOnly: true, rows: 2, ariaLabel: '함께 올릴 글' });
    copy = el('button', { type: 'button', className: 'sc-sub', textContent: '글 복사' });
    const shut = el('button', { type: 'button', className: 'sc-sub', textContent: '닫기' });
    copy.onclick = () => { note.select(); note.setSelectionRange(0, note.value.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 막혀 있으면 글을 길게 눌러 복사한다 */ } copy.textContent = ok ? '복사했어요' : '글을 길게 눌러 주세요'; };
    shut.onclick = () => box.close();
    box = el('dialog', { className: 'sc-box' }, head, img, save, el('p', { className: 'sc-note', textContent: '이벤트 이름, 주최사, 쿠폰 번호는 넣지 않았어요. 저장이 안 되면 그림을 길게 눌러 주세요.' }), note, el('div', { className: 'sc-row' }, copy, shut));
    box.setAttribute('aria-labelledby', 'sc-title');
    box.addEventListener('click', e => { // 창의 위나 옆 바깥을 누르면 닫힌다. 창 안의 빈 곳, 창 아래(피클의 탭을 누르려던 손), 막 열린 순간에는 닫지 않는다
      const r = box.getBoundingClientRect(), side = e.clientX < r.left || e.clientX > r.right;
      if (e.target === box && !fresh && (e.clientY < r.top || (side && e.clientY <= r.bottom))) box.close();
    });
    box.addEventListener('close', () => { if (box.open) return; copy.textContent = '글 복사'; img.removeAttribute('src'); save.removeAttribute('href'); }); // close는 한 박자 늦게 온다. 그사이 다시 열렸으면 그림을 지우지 않는다
  }
  return (data, { title = data.kind, file = 'eungmo-card.png', caption = '' } = {}) => {
    if (!box) build();
    if (!box.isConnected) { box.removeAttribute('open'); document.body.append(box); } // 앱이 화면을 통째로 다시 그려 창이 떨어져 나갔을 때도 열린다
    const show = () => { const src = ShareCard.png(data); img.src = src; save.href = src; };
    head.textContent = title;
    img.alt = ShareCard.alt(data);
    save.download = file;
    note.value = caption;
    note.hidden = copy.hidden = !caption;
    copy.textContent = '글 복사';
    show();
    if (!box.open) box.showModal();
    clearTimeout(fresh);
    fresh = setTimeout(() => { fresh = 0; }, 600);
    box.scrollTop = 0;
    head.focus({ preventScroll: true });
    ShareCard.fonts().then(() => { if (box.open) show(); }); // 글꼴이 늦게 오면 다시 그린다
  };
})();
