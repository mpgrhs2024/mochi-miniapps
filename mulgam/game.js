'use strict';
// 물감 한 방울 (11/13) 한 판의 흐름: 첫 화면 → 색 보기 → 섞기 → 맞춰 보기 → 그림일기
const $ = id => document.getElementById(id);
const make = (tag, name = '', text = '') => { const e = document.createElement(tag); e.className = name; e.textContent = text; return e; };
MG.dye = drops => MG.css(MG.mix(drops));
MG.DYE = [0, 1, 2, 3, 4].map(p => MG.dye([0, 1, 2, 3, 4].map(i => (i === p ? 1 : 0))));   // 물감 하나만 짰을 때의 색
MG.ON = ['#111', '#111', '#fff', '#111', '#fff'];                                          // 그 위에 쓰는 글자색
MG.tint = (page, answers) => { const colors = Array(5).fill(null); page.rounds.forEach((r, i) => { if (answers[i]) colors[r.part] = MG.dye(answers[i]); }); return colors; };
MG.goals = page => MG.tint(page, page.rounds.map(r => r.goal));
MG.SKY = ['맑음', '흐림', '비', '눈', '바람'];

MG.game = (() => {
  const stage = MG.stage, NAME = ['토끼', '거북이'];
  // page 지금 쪽, mine 그림에 남은 답, both 둘이 할 때 두 사람의 답, drops 떨어뜨린 물감 번호(떨어뜨린 차례대로), fresh 일기장을 열어 보기 전까지 새로 찾은 엉뚱한 이름 수
  let page = null, mine = [], both = null, turn = 0, who = 0, drops = [], step = 'home', run = 0, fresh = 0, clock = 0;
  const guard = act => { const mark = run; return () => { if (mark === run) act(); }; };   // 그만두면 뒤늦은 동작은 버린다
  const later = (ms, act) => setTimeout(guard(act), ms);
  const part = () => MG.PICS[page.id].parts[page.rounds[turn].part];
  const tomorrow = day => new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
  const tally = list => [0, 1, 2, 3, 4].map(p => list.filter(v => v === p).length);
  const say = (text, pop = false) => { $('say').textContent = text; $('say').classList.toggle('pop', pop); };
  const cue = (name, text) => { $('cue').hidden = !name; $('cue-name').textContent = name || ''; $('cue-text').textContent = text || ''; };
  const pool = () => (page.ink ? [3, 4] : [0, 1, 2, 3, 4]);   // 이 쪽에서 쓰는 물감
  const lock = on => { $('btn-set').disabled = on; };          // 색을 보는 동안 창을 열면 색을 놓치므로 설정 단추를 잠근다
  const badge = () => { $('log-new').textContent = fresh ? `새 발견 ${fresh}` : '모은 그림'; $('log-new').classList.toggle('on', fresh > 0); };

  // 화면 바꾸기
  const screen = name => {
    const done = name === 'done', play = name === 'play', home = !play && page.day === MG.day();
    $('app').dataset.screen = name; $('app').classList.toggle('ink', Boolean(page.ink));
    $('home').hidden = name !== 'home'; $('play').hidden = !play; $('done').hidden = !done; $('menu').hidden = play || !home; $('start').hidden = name !== 'home';
    $('btn-back').hidden = home; $('title').hidden = play; $('steps').hidden = !play; $('date').hidden = play;
    for (const id of ['cue', 'timer', 'tag-a', 'tag-b', 'tag-c', 'compare', 'stamp', 'grid', 'peek', 'where', 'soon']) $(id).hidden = true;
    $('sheet').classList.toggle('diary', done); $('lost').hidden = MG.canSave || play;
    lock(false); badge(); dated(); scrollTo(0, 0);
  };
  const dated = () => { // 종이 맨 위 줄: 날짜와 날씨, 그림 제목
    const left = page.pair ? '짝꿍이랑' : page.day ? MG.dayText(page.day) : `연습장 ${page.no}쪽`, rec = page.day && MG.dayOf(page.day), sky = rec && MG.SKY[rec.날씨];
    $('date').replaceChildren(make('span', '', left + (sky ? ' · ' + sky : '')), make('span', '', (page.ink ? '수묵화 ' : '') + `「${MG.PICS[page.id].day}」`));
  };
  const mark = (top, num, kind) => { $('stamp-top').textContent = top; $('stamp-num').textContent = num; $('stamp').className = `stamp ${kind}${top.length > 5 ? ' tall' : ''}`; $('stamp').hidden = false; };
  const steps = () => $('steps').replaceChildren(...MG.SIZES.map((n, i) => { const li = make('li', i < turn ? 'past' : i === turn ? 'on' : '', i + 1); if (i === turn) li.setAttribute('aria-current', 'step'); if (i < turn) li.style.setProperty('--dye', MG.dye(mine[i])); return li; }));
  const picture = text => $('stage').setAttribute('aria-label', text);

  // ── 첫 화면 ──
  const home = () => {
    run++; stage.finish(); cancelAnimationFrame(clock);
    const day = MG.day(), rec = MG.dayOf(day), ink = rec && rec.본 ? Boolean(rec.수묵) : Boolean(MG.setting().수묵);
    page = { ...MG.dayPage(day, ink), ink }; mine = rec ? rec.답.map(MG.count) : []; both = null; step = 'home';
    if (rec && rec.끝 && mine.length === 5) return paper(false);
    screen('home');
    stage.show(page.id, { colors: MG.tint(page, mine) }); picture(`연필로만 그린 오늘의 그림, ${MG.PICS[page.id].day}`);
    $('start-text').textContent = rec && rec.본 ? '이어서 하기' : '눌러서 시작';
  };
  // ── 한 판 시작 ── 하던 기록이 있으면 이어서 한다. 이미 본 색은 다시 보여 주지 않는다.
  const begin = next => {
    run++; stage.finish(); page = next; both = page.pair ? [[], []] : null;
    const rec = page.pair ? null : page.day ? MG.dayOf(page.day) : MG.bookOf(), same = rec && !rec.끝 && (page.day || rec.쪽 === page.no) && Boolean(rec.수묵) === Boolean(page.ink);
    mine = same ? rec.답.map(MG.count) : []; turn = mine.length;
    if (stage.id !== page.id || step !== 'home') stage.show(page.id, { colors: MG.tint(page, mine) });
    if (turn === 5) finish(true); else round(same && rec.본 > turn);
  };
  const round = seen => {
    const n = turn + 2, name = part().name; step = 'ready'; drops = []; who = turn % 2;
    screen('play'); steps(); slots(); wells(false); button(`물감 ${n}방울이면 이 색이 돼요`, false); lock(true);
    $('where').hidden = !page.no || Boolean(page.pair); $('where').textContent = `연습장 ${page.no}쪽`;
    say(seen ? `${name} 색은 아까 보여 줬어요` : page.pair ? `둘이 함께 ${name} 색을 봐 두세요` : `${name} 색을 잘 봐 두세요`);
    cue(name, seen ? '' : `${MG.look(n)}초만 보여 줘요`); picture(`크게 본 ${name}`);
    stage.go(page.rounds[turn].part, guard(() => (seen ? mix(true) : later(500, look))));
  };
  // 색 보기. 보는 순간 '봤음'을 적어 둔다.
  const look = () => {
    if (document.hidden) { step = 'wait'; return; }
    step = 'look'; if (!page.pair) MG.keep(page, turn ? { 본: turn + 1 } : { 본: 1, 답: [], 끝: 0 });
    const time = MG.look(turn + 2) * 1000; MG.sound.look();
    stage.drip(MG.dye(page.rounds[turn].goal), null, guard(() => {
      if (step !== 'look') return;
      const start = performance.now(); $('timer').hidden = false;
      const tick = () => {
        const left = time - (performance.now() - start); if (step !== 'look') return;
        if (left <= 0) return wash();
        $('timer-num').textContent = Math.ceil(left / 1000); $('timer-bar').style.setProperty('--left', (left / time * 360).toFixed(1) + 'deg'); clock = requestAnimationFrame(tick);
      };
      tick();
    }));
  };
  const wash = () => { step = 'wash'; $('timer').hidden = true; MG.sound.wash(); stage.wipe(guard(() => mix())); };
  // 보는 도중에 앱을 떠나면 색을 바로 가린다. 돌아왔을 때는 섞기부터 이어진다.
  const hide = () => {
    if (step === 'look') { cancelAnimationFrame(clock); $('timer').hidden = true; step = 'wash'; stage.show(page.id, { area: page.rounds[turn].part, colors: MG.tint(page, mine) }); mix(true); }
  };
  const back = () => { // 돌아왔을 때나 켜 둔 채 자정이 지났을 때: 날이 바뀌었으면 새 그림을 편다
    if (step === 'wait') look();
    else if ((step === 'home' && page.day !== MG.day()) || (step === 'done' && page.day && !page.old && page.seen !== MG.day())) home();
  };

  // ── 섞기 ──
  const mix = seen => {
    step = 'mix'; drops = []; cue(); slots(); wells(true); lock(false);
    say(page.pair ? `${NAME[who]} 차례예요. ${MG.josa(NAME[1 - who], '는')} 고개를 돌려 주세요` : seen ? `아까 본 ${part().name} 색을 떠올려 보세요` : `${part().name} 색을 똑같이 만들어 보세요`); left();
  };
  const left = () => { const more = turn + 2 - drops.length; button(more ? `방울 ${more}개 더` : '다 칠했어요', !more); };
  const button = (text, on) => { $('next').textContent = text; $('next').disabled = !on; };
  const wells = on => { $('wells').classList.toggle('off', !on); for (const b of $('wells').children) b.setAttribute('aria-disabled', !on); $('wells').hidden = $('slots').hidden = false; };
  const slots = last => $('slots').replaceChildren(...Array.from({ length: turn + 2 }, (_, i) => {
    const paint = drops[i]; if (paint === undefined) return make('span', 'slot');
    const b = make('button', 'slot full' + (i === last ? ' new' : ''), MG.PAINT[paint][0]); b.type = 'button';
    b.style.setProperty('--dye', MG.DYE[paint]); b.style.setProperty('--on', MG.ON[paint]); b.setAttribute('aria-label', MG.PAINT[paint] + ' 한 방울 빼기'); b.onclick = () => lift(i); return b;
  }));
  const add = paint => {
    if (step !== 'mix' || !pool().includes(paint)) return;
    if (drops.length === turn + 2) { say('칸이 다 찼어요. 방울을 누르면 빠져요'); $('slots').classList.remove('full'); void $('slots').offsetWidth; $('slots').classList.add('full'); return; }
    drops.push(paint); MG.sound.drop(paint); stage.drip(MG.dye(tally(drops)), MG.DYE[paint]); slots(drops.length - 1); left();
    if (!page.pair && turn === 0 && drops.length === 1 && !MG.read('sum')) say('놓은 방울을 누르면 빠져요');   // 처음 하는 사람에게만
  };
  const lift = i => {
    if (step !== 'mix' || i < 0) return;
    drops.splice(i, 1); MG.sound.lift(); stage.drip(drops.length ? MG.dye(tally(drops)) : null, null); slots(); left();
  };
  const next = () => {
    if (step === 'mix' && drops.length === turn + 2) {
      if (page.pair) {
        both[who][turn] = tally(drops);
        if (!both[1 - who][turn]) { // 다음 사람에게 넘긴다. 앞 사람의 색은 씻어 낸다.
          step = 'hand'; who = 1 - who; wells(false); drops = []; slots(); button('잠깐만요', false); stage.wipe(guard(() => MG.hand(`${NAME[who]}에게 넘겨 주세요`, `${MG.josa(NAME[1 - who], '가')} 만든 색은 씻어 냈어요. 방금 본 ${part().name} 색을 떠올려 보세요.`, `${NAME[who]} 시작하기`, guard(() => mix())))); return;
        }
        mine[turn] = both[closer()][turn];
      } else mine[turn] = tally(drops);
      reveal();
    } else if (step === 'shown') {
      cue(); for (const id of ['tag-a', 'tag-b', 'tag-c', 'stamp']) $(id).hidden = true;
      stage.set(MG.dye(mine[turn])); turn++; step = 'ready'; button('…', false);
      if (turn === 5) finish(true); else stage.go(null, guard(() => later(260, round)));
    }
  };

  const closer = () => { // 둘 가운데 그림에 남길 색: 맞힌 방울이 많은 쪽, 같으면 눈으로 더 가까운 쪽
    const goal = page.rounds[turn].goal, near = both.map(a => MG.hits(goal, a[turn]) * 1000 - MG.far(MG.eye(MG.mix(goal)), MG.eye(MG.mix(a[turn]))));
    return near[1] > near[0] ? 1 : 0;
  };

  // ── 맞춰 보기 ──
  const dots = (label, answer, goal, end) => { // 한 줄: 이름, 방울들(맞은 것은 진하게), 끝에 붙는 것
    const p = make('p'), rest = goal.slice(); p.append(make('b', '', label));
    answer.forEach((n, paint) => { for (let i = 0; i < n; i++) { const hit = rest[paint]-- > 0, d = make('i', 'dot' + (hit ? '' : ' off'), MG.PAINT[paint][0]); d.style.setProperty('--dye', MG.DYE[paint]); d.style.setProperty('--on', MG.ON[paint]); if (!hit) d.title = '다른 방울'; p.append(d); } });
    p.setAttribute('role', 'img'); p.setAttribute('aria-label', `${label === '나' ? '내 색' : label}: ` + answer.map((n, i) => (n ? `${MG.PAINT[i]} ${n}방울` : '')).filter(Boolean).join(', '));
    p.append(end); return p;
  };
  const label = (tags, at) => { // 나뉜 색 아래의 이름표. 칠할 곳이 좁아도 서로 겹치거나 종이 밖으로 나가지 않게 벌려 놓는다.
    const wide = $('stage').clientWidth, all = ['tag-a', 'tag-b', 'tag-c'].map($), on = all.slice(0, tags.length);
    all.forEach((e, i) => { e.hidden = !tags[i]; e.textContent = tags[i] || ''; });
    const w = on.map(e => e.offsetWidth), want = on.map((e, i) => (at.left + (at.right - at.left) * (i + 0.5) / on.length) * wide), x = want.slice(), mean = list => list.reduce((a, b) => a + b) / list.length;
    for (let i = 1; i < x.length; i++) x[i] = Math.max(x[i], x[i - 1] + (w[i - 1] + w[i]) / 2 + 5);
    const last = x.length - 1, back = mean(want) - mean(x), end = Math.min(back, wide - 6 - w[last] / 2 - x[last]), move = Math.max(end, 6 + w[0] / 2 - x[0]);
    on.forEach((e, i) => { e.style.left = (x[i] + move) / wide * 100 + '%'; });
  };
  const patch = answer => { const i = make('i', 'mix'); i.style.background = MG.dye(answer); return i; };
  const reveal = () => {
    step = 'reveal'; const begun = performance.now(), r = page.rounds[turn], n = turn + 2, goal = r.goal, hits = MG.hits(goal, mine[turn]), pic = part();
    let call = null;
    if (!page.pair) { call = MG.collect(page.id, r, mine[turn]); if (call.fresh) fresh++; MG.keep(page, { 본: turn + 1, 답: mine.map(a => a.join('')) }); }
    $('slots').hidden = $('wells').hidden = true; $('compare').hidden = false; cue(); button('…', false); say('원래 색은…');
    const list = page.pair ? [both[0][turn], goal, both[1][turn]] : [goal, mine[turn]], same = list.every(a => a.join() === goal.join());
    const at = stage.split(list.map(MG.dye), same, guard(() => later(450 - (performance.now() - begun), () => { // 움직임을 줄인 기기에서도 두 번 톡톡 눌러 결과를 건너뛰지 않게 잠깐은 둔다
      step = 'shown'; button(turn < 4 ? '다음 색 보기' : '그림일기 완성하기', true); $('next').focus();   // 작은 화면에서는 단추가 보이게 조금 내려간다
      if (page.pair) {
        const [a, b] = both.map(v => MG.hits(goal, v[turn])), who = NAME[closer()], best = Math.max(a, b);
        say(same ? `둘 다 딱! ${pic.name} 색 그대로예요` : both[0][turn].join() === both[1][turn].join() ? '둘이 똑같이 섞었어요' : best === n ? `${MG.josa(who, '가')} 딱 맞혔어요. 이 색이 남아요` : a === b ? `${a}방울씩! 눈으로 더 가까운 ${who} 색이 남아요` : `${MG.josa(who, '가')} 더 비슷해요. 이 색이 남아요`);
        MG.sound.score(best); return;
      }
      say(same ? `딱! ${pic.name} 색 그대로예요` : `${MG.josa(call.name, '가')} 됐어요!`, true); MG.sound.score(hits);
      if (same) { MG.sound.exact(hits); mark('딱!', '', 'exact hit'); } else if (call.fresh) mark('새 발견', '도감에 쏙', 'fresh hit');
    })));
    const tags = page.pair ? [NAME[0], '원래', NAME[1]] : same ? ['원래 색 = 내 색'] : ['원래 색', '내 색'];
    label(tags, at);
    const sum = list => list.reduce((s, a, i) => s + MG.hits(page.rounds[i].goal, a), 0), most = (turn + 1) * (turn + 4) / 2, near = MG.brink(pic, goal);
    const word = n - hits === 1 ? '한 방울 차이였어요!' : n > hits ? `${n}방울 중 ${hits}방울 맞았어요.` : near ? `한 방울만 달랐으면 ${MG.josa(near.name, '가')} 될 뻔했어요!` : `${n}방울을 모두 맞혔어요!`;
    const gain = make('p', 'gain'); gain.append(make('span', '', word), make('b', '', `지금까지 ${sum(mine)}/${most}`));
    $('compare').classList.toggle('two', Boolean(page.pair));
    $('compare').replaceChildren(...(page.pair
      ? [dots('원래', goal, goal, patch(goal)), ...both.map((a, i) => dots(NAME[i], a[turn], goal, make('b', 'end', `${MG.hits(goal, a[turn])}/${n}`))), make('p', 'gain', `지금까지 ${NAME[0]} ${sum(both[0])} : ${sum(both[1])} ${NAME[1]}`)]
      : [dots('원래', goal, mine[turn], patch(goal)), dots('나', mine[turn], goal, patch(mine[turn])), gain]));
  };

  // ── 그림일기 ──
  const finish = isNew => {
    step = 'done'; if (!page.pair) MG.finish(page, mine);
    if (!isNew) return paper(false);
    say('그림일기를 쓰는 중이에요'); stage.go(null, guard(() => stage.fade({ done: 1 }, guard(() => paper(true)), 900)), { colors: MG.tint(page, mine) });
  };
  const paper = write => { // 완성한 쪽을 보여 준다. write가 참이면 글씨를 한 자씩 쓰고 도장을 찍는다.
    step = 'done'; screen('done'); page.seen = MG.day(); const today = page.day === page.seen, next = today ? MG.PICS[MG.picOf(tomorrow(page.day))].day : '';
    if (!write) stage.show(page.id, { colors: MG.tint(page, mine), done: 1 });
    const score = MG.score(page.rounds, mine), rank = MG.rank(score), text = MG.diary(page, mine), two = page.pair ? both.map(a => MG.score(page.rounds, a)) : null;
    const grid = $('grid');
    picture(`내가 칠한 그림, ${MG.PICS[page.id].day}`);
    grid.replaceChildren(...MG.grid(text).flatMap(row => Array.from({ length: MG.COLS }, (_, i) => row[i] || '')).map((c, i) => { const s = make('span', '', c.trim()); s.style.setProperty('--i', i); return s; }));
    grid.setAttribute('aria-label', text.trim()); grid.classList.toggle('write', write); grid.hidden = $('peek').hidden = false;
    $('done-line').textContent = two ? `${NAME[0]} ${two[0]} : ${two[1]} ${NAME[1]}` : `${today ? '오늘의' : page.day ? '이날의' : '이번'} 별명은 ${rank.name}!`;
    $('done-more').textContent = two ? '더 비슷한 색만 모아 함께 그린 그림이에요' : MG.boostTip(MG.boost(page.rounds, mine));
    $('soon').hidden = !next; $('soon-name').textContent = `「${next}」`;
    $('make-letter').hidden = Boolean(two); $('again').hidden = Boolean(page.day); $('again').textContent = two ? '한 판 더 겨루기' : '연습장 한 쪽 더';
    const hit = () => { mark(two ? (two[0] === two[1] ? '비겼어요' : NAME[two[0] > two[1] ? 0 : 1] + ' 승') : rank.stamp, two ? two.join(':') : score + '/20', write ? 'hit' : ''); if (write) MG.sound.stamp(); };
    if (write && !matchMedia('(prefers-reduced-motion: reduce)').matches) later(400 + text.length * 26, hit); else hit();
  };
  const view = (old, answers) => { run++; stage.finish(); page = old; mine = answers; both = null; paper(false); };   // 지난 일기 펴 보기
  const peek = on => stage.fade({ colors: on ? MG.goals(page) : MG.tint(page, mine) }, null, 160);

  const seen = () => { const n = fresh; fresh = 0; badge(); return n; };   // 일기장을 열면 '새 발견' 표시를 지운다

  return { home, dated, begin, view, label, add, lift, next, hide, back, peek, pool, seen, get step() { return step; }, get page() { return page; }, get mine() { return mine; }, get both() { return both; }, get count() { return drops.length; } };
})();
