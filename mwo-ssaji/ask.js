/* 피클에게 부탁하기 전에, 피클이 읽을 값을 한글 이름으로 적어 둔다. 토스와 웹 판에서는 이 파일을 뺀다 */
(() => {
  const pages = () => Book.all().slice(0, 20).map(b => ({ 이름: b.n, 최저단가: Book.unit(b.best), 그때산값: Book.what(b.best), 적은날: Store.month(b.best.t) }));

  function note(e) {
    if (!e.target.closest('a[data-now]')) return;
    const s = Weigh.state(), out = { 적은날: Store.month(Store.today()) };
    if (!s.demo && s.j.n) {
      if (s.from) out.상품이름 = s.from;
      out.기준 = s.say.per; out.결과 = s.say.plain;
      out.상품 = s.items.map((it, i) => s.j.rows[i] && { 이름: s.name(i), 가격: Units.won(it.p), 용량과개수: s.amount(it), 행사: it.d ? (it.d === 'off' ? it.r + '% ' : '') + Price.DEAL[it.d] : '없음', 쿠폰: Units.won(it.k), 배송비: Units.won(it.s), 단가: `${s.say.per}에 ${s.say.show(s.j.rows[i])}원` }).filter(Boolean);
    }
    out.수첩 = pages();
    // 못 적었으면 피클이 옛 값을 읽게 되니 부탁을 멈춘다
    if (!Store.set('now', out) && e.type === 'click') { e.preventDefault(); App.toast('저장할 자리가 없어서 지금은 부탁할 수 없어요'); }
  }
  // 한 번이라도 부탁했으면, 수첩이 바뀔 때마다 읽을 값도 맞춰 둔다
  function sync() { const o = Store.get('now'); if (o) Store.set('now', { ...o, 수첩: pages() }); }

  document.addEventListener('pointerdown', note, true);
  document.addEventListener('click', note, true);
  document.addEventListener('bookchange', sync);
})();
