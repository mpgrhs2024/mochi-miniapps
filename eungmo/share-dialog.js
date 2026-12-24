'use strict';
// 공유 카드를 보여 주고 저장하는 창. share-card.js 다음에 읽는다
// 쓰는 법: ShareCard.open(ShareCard.year({ ... }), { title: '2026 결산표', file: 'eungmo-card.png', caption: '함께 올릴 글' })
ShareCard.open = (() => {
  let box, img, save, head, note;
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  function build() {
    head = el('h2', { id: 'sc-title', tabIndex: -1 });
    img = el('img', { className: 'sc-paper', width: 1080, height: 1350 });
    save = el('a', { className: 'sc-main', textContent: '그림 저장' });
    note = el('textarea', { className: 'sc-text', readOnly: true, rows: 2, ariaLabel: '함께 올릴 글' });
    const copy = el('button', { type: 'button', className: 'sc-sub', textContent: '글 복사' }), shut = el('button', { type: 'button', className: 'sc-sub', textContent: '닫기' });
    copy.onclick = () => { note.select(); note.setSelectionRange(0, note.value.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 막혀 있으면 글을 길게 눌러 복사한다 */ } copy.textContent = ok ? '복사했어요' : '글을 길게 눌러 주세요'; };
    shut.onclick = () => box.close();
    box = el('dialog', { className: 'sc-box' }, head, img, save, el('p', { className: 'sc-note', textContent: '이벤트 이름, 주최사, 쿠폰 번호는 넣지 않았어요. 저장이 안 되면 그림을 길게 눌러 주세요.' }), note, el('div', { className: 'sc-row' }, copy, shut));
    box.setAttribute('aria-labelledby', 'sc-title');
    box.addEventListener('click', e => { if (e.target === box) box.close(); }); // 바깥을 누르면 닫힌다
    box.addEventListener('close', () => { copy.textContent = '글 복사'; img.removeAttribute('src'); });
    document.body.append(box);
  }
  return (data, { title = data.kind, file = 'eungmo-card.png', caption = '' } = {}) => {
    if (!box) build();
    const show = () => { const src = ShareCard.png(data); img.src = src; save.href = src; };
    head.textContent = title;
    img.alt = ShareCard.alt(data);
    save.download = file;
    note.value = caption;
    note.hidden = !caption;
    show();
    if (!box.open) box.showModal();
    box.scrollTop = 0;
    head.focus({ preventScroll: true });
    ShareCard.fonts().then(() => { if (box.open) show(); }); // 글꼴이 늦게 오면 다시 그린다
  };
})();
