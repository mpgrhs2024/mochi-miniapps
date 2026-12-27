/* 단위, 숫자 모양, 조사 */
const Units = (() => {
  // 단위마다 [무엇을 재는지, 작은 단위로 몇 배인지]
  const UNIT = { g: ['w', 1], kg: ['w', 1000], ml: ['v', 1], L: ['v', 1000], 개: ['n', 1], 장: ['n', 1], m: ['l', 1] };
  const SMALL = { w: 'g', v: 'ml', n: '개', l: 'm' };
  const BIG = { w: 'kg', v: 'L' };
  // 기준 단위. 맨 앞이 처음 값이고, 누를 때마다 다음 것으로 넘어간다
  const BASE = {
    w: [[100, '100g'], [1000, '1kg'], [10, '10g']],
    v: [[10, '10ml'], [100, '100ml'], [1000, '1L']],
    n: [[1, '1개'], [10, '10개'], [100, '100개']],
    l: [[1, '1m'], [10, '10m'], [100, '100m']]
  };
  // 이만큼(0.05%)보다 덜 다르면 같은 값으로 본다
  const TIE = 0.0005;

  const two = n => Math.round(n * 100) / 100;

  function num(n, d = 0) {
    const [int, dot] = Math.abs(n).toFixed(d).split('.');
    return (n < 0 ? '-' : '') + int.replace(/\B(?=(\d{3})+$)/g, ',') + (dot ? '.' + dot : '');
  }
  const won = n => num(Math.round(n)) + '원';

  // 용량. 1000이 넘고 소수 둘째 자리로 딱 떨어지면 큰 단위로 적는다
  function amount(q, dim) {
    q = two(q);
    const big = BIG[dim];
    if (big && q >= 1000 && Math.abs(two(q / 1000) * 1000 - q) < 1e-6) return trim(two(q / 1000)) + big;
    return trim(q) + SMALL[dim];
  }
  const trim = n => num(n, Number.isInteger(n) ? 0 : Number.isInteger(two(n * 10)) ? 1 : 2);

  // 나란히 놓을 단가들의 소수 자릿수. 다른 값이 같은 글자로 보이면 한 자리 늘린다
  function places(list) {
    const min = Math.min(...list);
    let d = min >= 100 ? 0 : min >= 10 ? 1 : 2;
    const clash = () => list.some((a, i) => list.some((b, j) =>
      j > i && Math.abs(a - b) > TIE * Math.min(a, b) && a.toFixed(d) === b.toFixed(d)));
    while (d < 2 && clash()) d++;
    return d;
  }

  // 하나만 보일 때 쓰는 단가. 28.0은 28로 적는다
  const lone = v => num(v, places([v])).replace(/\.0+$/, '');

  // 몇 % 싼지. 공짜가 아니면 100%라고 하지 않고, 1%가 안 되면 소수로 적는다
  const pct = p => p >= 1 ? Math.min(99, Math.round(p)) : Math.max(0.1, Math.round(p * 10) / 10);

  // 받침: 0 없음, 1 있음, 2 ㄹ
  function tail(word) {
    const s = String(word).replace(/[\s)\]}'"’”.,!?~]+$/, '');
    if (/\d\s*k?g$/i.test(s)) return 1;
    if (/\d\s*(ml|l|m)$/i.test(s)) return 0;
    const c = s.slice(-1), n = c.charCodeAt(0);
    if (n >= 0xac00 && n <= 0xd7a3) { const t = (n - 0xac00) % 28; return t === 8 ? 2 : t ? 1 : 0; }
    if (/\d/.test(c)) return '178'.includes(c) ? 2 : '036'.includes(c) ? 1 : 0;
    return /[lr]/i.test(c) ? 2 : /[mn]/i.test(c) ? 1 : 0;
  }
  // josa('2번', '이', '가') → '2번이'
  function josa(word, yes, no) {
    const t = tail(word);
    return word + (t === 0 || (t === 2 && yes === '으로') ? no : yes);
  }

  return { UNIT, SMALL, BASE, TIE, two, num, won, amount, places, lone, pct, josa };
})();
