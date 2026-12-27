'use strict';
// 한 탕 한 마리 (8/14) 귀띔과 까닭. 답이 아니라 까닭을 말한다. 문장은 모두 여기에 있다.
HT.say = (() => {
  const NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째'];
  const tub = (board, t) => HT.BATHS[board.tubs[t]].name;
  const unit = (board, u) => u.kind === 'tub' ? tub(board, u.i) : (u.kind === 'row' ? '가로 ' : '세로 ') + NTH[u.i] + ' 줄';
  // 이름은 모두 '탕'이나 '줄'로 끝나서 조사가 언제나 이, 은, 과, 을이다
  const both = list => list.length < 2 ? list[0] : list.slice(0, -1).join(', ') + '과 ' + list[list.length - 1];
  // 가로 첫째 줄, 가로 둘째 줄 -> 가로 첫째, 둘째 줄
  const lines = (board, us) => us.length < 2 ? unit(board, us[0]) : (us[0].kind === 'row' ? '가로 ' : '세로 ') + us.map(u => NTH[u.i]).join(', ') + ' 줄';
  const COUNT = { 2: '두', 3: '세' };
  const RULE = '탕마다, 가로줄마다, 세로줄마다 한 마리씩. 대각선으로도 서로 맞닿으면 안 돼요.';

  // 처음 귀띔: 어디를 볼지만 알려 준다
  const look = (board, step) => {
    if (step.how === 'seat') return '벌써 앉은 수달 가운데 자리가 다른 분이 있어요.';
    if (step.how === 'stone') return '막음돌 하나가 수달 자리를 막고 있어요.';
    if (step.how === 'gift') return '아직 빈 탕을 하나 골라 볼게요.';
    const tubs = step.units.filter(u => u.kind === 'tub'), rest = step.units.filter(u => u.kind !== 'tub');
    if (step.how === 'pack') return `${both(tubs.map(u => unit(board, u)))}을 함께 보세요.`;
    if (step.how === 'fence') return `${lines(board, rest)}을 함께 보세요.`;
    return `${unit(board, step.units[0])}을 잘 보세요.`;
  };
  // 두 번째 귀띔: 까닭. short면 본 것만 말하고 그래서 어떻게 되는지는 뺀다
  const because = (board, step, short) => short ? whole(board, step).split('. ')[0].replace(/\.?$/, '.') : whole(board, step);
  const whole = (board, step) => {
    const all = step.units || [], [u, v] = all, name = u && unit(board, u), tubs = all.filter(x => x.kind === 'tub'), rest = all.filter(x => x.kind !== 'tub');
    if (step.how === 'one') return u.cells.length === 1 ? `${name}은 한 칸뿐이에요.` : `${name}에는 앉을 자리가 한 칸만 남았어요.`;
    if (step.how === 'line') return `${name}의 남은 자리는 모두 ${unit(board, v)}에 있어요. 이 줄의 다른 칸에는 못 앉아요.`;
    if (step.how === 'home') return `${name}에서 앉을 수 있는 곳은 ${unit(board, v)}뿐이에요. ${unit(board, v)}의 다른 칸은 비워 두세요.`;
    if (step.how === 'press') return `표시한 ${step.out.length > 1 ? '칸들' : '칸'}에 앉으면 ${name}에 앉을 자리가 하나도 안 남아요.`;
    if (step.how === 'pack') return `${both(tubs.map(x => unit(board, x)))}의 자리는 모두 ${lines(board, rest)}에 있어요. 이 ${COUNT[tubs.length]} 줄에 다른 탕은 못 앉아요.`;
    if (step.how === 'fence') return `${lines(board, rest)}에서 앉을 곳은 ${both(tubs.map(x => unit(board, x)))}뿐이에요. ${COUNT[tubs.length]} 탕의 나머지는 비워요.`;
    if (step.how === 'dead') return `이대로면 ${name}에 앉을 자리가 없어요.`;
    if (step.how === 'seat') return step.dead ? `이 수달이 여기 있으면 ${unit(board, step.dead)}에 앉을 자리가 없어져요.` : '이 수달은 여기 자리가 아니에요.';
    if (step.how === 'stone') return `${tub(board, board.map[step.cell])}의 이 칸은 비워 두면 안 돼요.`;
    return `${tub(board, board.map[step.seat])}의 이 자리는 맞는 자리예요.`;
  };
  // 세 번째 귀띔: 대신 해 준 일
  const done = (board, step) => {
    if (step.how === 'one' || step.how === 'gift') return `${tub(board, board.map[step.seat])}에 한 마리 앉혔어요.`;
    if (step.how === 'seat') return '잘못 앉은 수달을 내보냈어요.';
    if (step.how === 'stone') return '막음돌을 치웠어요.';
    return `못 앉는 칸 ${step.out.length}개에 막음돌을 놓았어요.`;
  };
  // 두 번째 귀띔까지 본 뒤의 단추 이름
  const help = step => ({ one: '앉혀 주기', gift: '앉혀 주기', seat: '빼 주기', stone: '치워 주기' })[step.how] || '막아 주기';

  // 연습에서 하는 말. 첫 판에서 규칙 세 가지를 하나씩 알려 준다. clean이면 아직 돌을 놓지 않았다
  const teach = (board, step, lesson, count, clean) => {
    if (step.how === 'seat') return `${because(board, step)} 한 번 누르면 나와요.`;
    if (step.how === 'stone') return `${because(board, step)} 막음돌을 치워 주세요.`;
    if (lesson === 0 && !count && step.how === 'one') return `탕마다 수달이 한 마리씩 들어가요. 한 칸뿐인 ${tub(board, board.map[step.seat])}을 톡톡, 두 번 눌러 보세요.`;
    if (lesson === 1 && !count && step.how === 'line' && clean) return `${unit(board, step.units[0])}은 모두 ${unit(board, step.units[1])}이라 이 줄을 꼭 써요. 빗금 친 칸에는 못 앉으니 죽 그어 막아 보세요.`;
    const cheer = !count ? '' : count === board.n - 1 ? '마지막이에요! ' : lesson === 0 && count === 1 ? '같은 줄과 대각선으로 맞닿은 칸은 돌로 막혀요. ' : lesson === 0 && count === 2 ? '가로줄도 세로줄도 한 마리씩이에요. ' : ['좋아요! ', '잘하고 있어요. '][count % 2];
    if (step.how === 'press') return `빗금 친 칸에 앉으면 ${unit(board, step.units[0])}에 앉을 자리가 하나도 안 남아요. 손가락으로 그어 막아 보세요.`;
    return cheer + because(board, step, true) + (step.out ? ' 빗금 친 칸을 그어 막아 보세요.' : '');
  };

  // 저절로 막힌 칸을 눌렀을 때. a는 누른 칸, b는 먼저 앉은 수달
  const NO = {
    tub: ['{탕}에는 벌써 손님이 있어요. 한 탕에 한 마리만 앉아요.', '{탕}은 자리가 찼어요. 한 탕에 한 마리만 앉아요.'],
    line: ['{줄}에는 벌써 한 마리가 있어요. 눈이 마주쳐서 민망해해요.', '{줄}이 찼어요. 한 줄에 한 마리만 앉아요.'],
    near: ['대각선으로 맞닿아서 물이 튀었어요. 맞닿은 칸에는 못 앉아요.', '대각선으로 맞닿아도 안 돼요. 물벼락을 맞고 화가 났어요.'],
  };
  const no = (board, a, b, turn) => {
    const why = HT.why(board, a, b), n = board.n, line = why === 'row' ? { kind: 'row', i: Math.floor(a / n) } : { kind: 'col', i: a % n };
    return (NO[why] || NO.line)[turn % 2].replace('{탕}', tub(board, board.map[a])).replace('{줄}', unit(board, line));
  };
  const cell = (board, c) => `가로 ${Math.floor(c / board.n) + 1}, 세로 ${c % board.n + 1}, ${tub(board, board.map[c])}`;
  return { NTH, RULE, tub, unit, look, because, done, help, teach, no, cell };
})();

// 지금 판에서 알려 줄 것 하나. 틀린 것이 있으면 그것부터, 없으면 다음 한 수
//   { how: 'seat', cell, dead }  답과 다른 수달      { how: 'stone', cell }  답을 막은 막음돌
//   그 밖에는 HT.next와 같다. 추론이 막히면 { how: 'gift', seat }
HT.tip = (board, seats, stones) => {
  const n = board.n, right = (board.answer = board.answer || HT.solve(board, 1)[0].map((c, r) => r * n + c));
  const wrong = seats.filter(s => !right.includes(s));
  if (wrong.length) {
    // 까닭이 가장 빨리 드러나는 수달을 고른다
    const good = seats.filter(s => right.includes(s));
    let best = { how: 'seat', cell: wrong[0], dead: null, long: 99 };
    for (const cell of wrong) {
      const sit = [...good, cell], off = [];
      if (good.some(s => HT.clash(board, s, cell))) { best = { how: 'seat', cell, dead: null, long: 0 }; break; }
      for (let k = 0; k < 40; k++) {
        const step = HT.next(board, sit, HT.open(board, sit, off));
        if (!step) break;
        if (step.how === 'dead') { if (k < best.long) best = { how: 'seat', cell, dead: step.units[0], long: k }; break; }
        if (step.how === 'one') sit.push(step.seat); else off.push(...step.out);
      }
    }
    return best;
  }
  const block = stones.find(s => right.includes(s) && !seats.includes(s));
  if (block !== undefined) return { how: 'stone', cell: block };
  return HT.next(board, seats, HT.open(board, seats, stones)) || { how: 'gift', seat: right.find(s => !seats.includes(s)) };
};
