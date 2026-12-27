'use strict';
// 한 탕 한 마리 (14/14) 화면의 흐름. 어떤 판을 열지 정하고, 결과와 창을 보여 준다.
(() => {
  const $ = id => document.getElementById(id), { save, play, sound, card, say, story, scene } = HT, span = card.span;
  const dark = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const el = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };
  const clockOf = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const hintsOf = n => n ? `귀띔 ${n}번` : '귀띔 없이';
  let last = null, wait = 0, shown = '', friend = null, month = null;
  // 잠깐 뒤에 할 일. 그사이 다른 창을 열었으면 그 창을 닫을 때까지 기다린다
  const later = (go, ms) => { wait = setTimeout(() => { if (document.querySelector('dialog[open]')) later(go, 300); else go(); }, ms); };

  // ── 판 열기 ──
  const boardOf = run => run.day ? HT.dayBoard(run.day) : HT.board(HT.STAGES[run.stage]);
  const recordOf = run => run.day ? save.day(run.day) : save.stage(run.stage);
  const nameOf = run => run.lesson !== undefined ? `연습 ${run.lesson + 1}/${HT.LESSONS.length}` : run.day ? HT.dayBoard(run.day).title || `${HT.dayText(run.day)} ${HT.weekday(run.day)}요일` : `${HT.PLACES[Math.floor(run.stage / 10)].name} ${run.stage % 10 + 1}`;
  // run: { day } | { stage } | { lesson }. rival이 있으면 겨루기, fresh면 처음부터 다시
  const open = (run, { rival = null, fresh = false } = {}) => {
    clearTimeout(wait); closeAll();
    const lesson = run.lesson !== undefined, board = lesson ? HT.board(HT.LESSONS[run.lesson]) : boardOf(run);
    const left = !lesson && !rival && !fresh && save.play(run.day ? 'day' : 'stage'), going = left && save.title(left) === save.title(run) ? left : null;
    const old = !lesson && recordOf(run), done = !!old && !going && !rival && !fresh;
    if (old && (fresh || going) && !rival) rival = { name: '지난번', sec: old.sec, times: old.times, hints: old.hints, me: true };
    const state = { ...run, ...(going || {}), from: going && going.from || HT.today(), rival: done ? null : rival };
    if (done) { board.answer = HT.solve(board, 1)[0].map((c, r) => r * board.n + c); Object.assign(state, { seats: board.answer, times: board.answer.map(() => 0), sec: old.sec, hints: old.hints, done: true }); last = pack({ ...run, ...old, board }); }
    const place = lesson || run.day ? 'town' : HT.PLACES[Math.floor(run.stage / 10)].scene;
    scene.set({ scene: place, night: dark(), n: board.n, month: Number((run.day || HT.today()).slice(5, 7)) });
    play.load(state);
    $('what').textContent = nameOf(run) + (lesson ? '' : ` · ${HT.warmth(board)}℃`);
    if (state.rival) {
      const r = state.rival, n = board.n;
      scene.run({ sides: [{ name: '나', wear: play.wearing[0], at: () => play.now.seats.length / n }, { name: r.name, wear: r.me ? play.wearing[0] : 'duck', at: () => play.now.phase === 'done' && play.now.sec >= r.sec ? 1 : r.times.filter(t => t <= play.now.sec && play.now.sec > 0).length / n }] });
    }
    if (done) talk(`${span(old.sec)}, ${hintsOf(old.hints)}. ${run.day === HT.today() ? '새 판은 내일 0시에 열려요.' : '다시 하면 지난번의 나와 겨뤄요.'}`, 'ok');
    else if (!lesson) talk(say.RULE);
  };
  const today = () => open({ day: HT.today() });
  // 김 위의 말. 아직 한 판도 안 풀어 봤으면 쉬운 단계로 가는 길도 보여 준다
  const cover = () => {
    const p = play.now, r = p.rival, s = save.stats();
    $('wipeGo').textContent = p.sec > 0 ? '이어 하기' : r ? '겨루기 시작' : '시작하기';
    $('wipeSub').textContent = p.sec > 0 ? `${p.seats.length ? p.seats.length + '마리 앉힘, ' : '지금까지 '}${span(p.sec)}` : r ? `${r.name} 기록 ${span(r.sec)}` : `${p.day === HT.today() ? '오늘의 판: ' : ''}수달 ${p.n}마리, 물 온도 ${HT.warmth(p.board)}℃${s.days + s.stages ? '' : '\n36℃부터 45℃까지, 뜨거울수록 어려워요'}`;
    $('easy').hidden = !p.day || p.sec > 0 || !!r || p.n < 7 || s.days + s.stages > 0;
  };
  $('easy').onclick = () => open({ stage: 0 });

  // ── 한 줄 말, 시계, 단추 ──
  const talk = (text, tone = '') => {
    const box = $('say'); box.className = 'say ' + tone; box.replaceChildren(...text.match(/[^.!?]+[.!?]*\s*/g).map(x => el('span', {}, x)));
    // 문장마다 한 줄씩 쓴다. 그러면 두 줄을 넘을 때는 이어서 쓴다
    const lines = [...box.children].map(x => Math.round(x.offsetHeight / 20)); if (lines.length > 1 && lines.reduce((a, b) => a + b) > 2) box.classList.add('flow');
  };
  play.tell.say = (text, tone) => {
    const p = play.now, left = p.n - p.seats.length;
    $('hintWord').textContent = p.tip && p.lesson === undefined && p.phase === 'play' ? (p.tip.level === 1 ? '까닭 보기' : say.help(p.tip.step)) : p.lesson !== undefined && p.tip ? say.help(p.tip.step) : '귀띔';
    if (text) talk(text, tone);
    else if (p.phase === 'play') talk(p.seats.length || p.stones.size ? `수달 ${left}마리가 더 앉아야 해요.` : say.RULE);
  };
  play.tell.clock = sec => { const text = clockOf(sec); if (text !== shown) $('clock').textContent = shown = text; };
  play.tell.count = () => { $('undo').disabled = play.now.phase !== 'play' || !play.now.past.length; $('empty').disabled = play.now.phase !== 'play' && play.now.lesson === undefined; };
  play.tell.phase = phase => {
    const lesson = play.now.lesson !== undefined;
    $('wipe').hidden = phase !== 'wait'; $('easy').hidden = true; if (phase === 'wait') { cover(); talk(say.RULE); }
    $('tools').hidden = phase === 'done' && !lesson; $('after').hidden = phase !== 'done' || lesson;
    $('clock').hidden = lesson || !save.setting('clock'); $('hint').disabled = phase !== 'play'; $('emptyWord').textContent = lesson ? '건너뛰기' : '다 지우기'; $('emptyIcon').setAttribute('href', lesson ? '#i-next' : '#i-empty');
    if (phase === 'play' && !lesson) { play.tell.say(''); talk(say.RULE); }
    if (phase === 'done' && !lesson) $('nextWord').textContent = nextStage() < 0 ? '오늘의 판' : play.now.day ? '단계 풀기' : '다음 단계';
    play.tell.count();
  };
  // 아직 안 푼 단계 가운데 열려 있는 첫 판. 단계를 풀고 있었으면 그다음부터 찾는다
  const nextStage = () => {
    const s = save.stats(), from = play.now && play.now.stage >= 0 ? play.now.stage : -1, list = HT.STAGES.map((_, i) => i), free = i => !save.stage(i) && save.unlocked(Math.floor(i / 10), s);
    const after = list.find(i => i > from && free(i)), any = list.find(free);
    return after !== undefined ? after : any !== undefined ? any : -1;
  };
  const goNext = () => { const i = nextStage(); if (i < 0) today(); else open({ stage: i }); };

  $('wipe').onclick = () => play.begin();
  $('undo').onclick = () => play.undo();
  $('hint').onclick = () => play.hint();
  $('empty').onclick = () => { if (play.now.lesson !== undefined) { save.write('seen', true); today(); } else if (play.wipe()) talk('다 지웠어요. 되돌리기를 누르면 그대로 돌아와요.'); };
  $('again').onclick = () => open(key(), { fresh: true });
  $('next').onclick = $('doneNext').onclick = goNext;
  const key = () => play.now.day ? { day: play.now.day } : { stage: play.now.stage };

  // ── 다 풀었을 때 ──
  // 기록 하나를 이야기와 피클이 읽을 값으로 묶는다
  const pack = r => ({ day: r.day || '', stage: r.day ? -1 : r.stage, sec: r.sec, hints: r.hints, times: r.times, board: r.board, text: story.write({ ...r, day: r.day || '' }) });
  const whatOf = r => r.day ? HT.dayText(r.day) + ' 판' : `단계 ${r.stage + 1}번 판`;
  const letterOf = r => `한 탕 한 마리 도전장!\n${whatOf(r)}을 ${span(r.sec)}에 풀었어. ${hintsOf(r.hints)}.\nAI 앱 피클에서 미니앱 「한 탕 한 마리」를 열고, 도전장 칸에 이 글을 통째로 붙여 넣으면 나와 겨룰 수 있어.\n아래 두 문장은 앱이 읽는 내 기록이야. 말이 안 되는 게 맞아.\n${r.text}`;
  // 피클이 읽을 값. 답은 넣지 않는다
  const forPickle = r => {
    const { n, map, tubs } = r.board, abc = 'ABCDEFGH';
    save.write('now', {
      앱: '한 탕 한 마리', 판: save.title(r), 크기: `가로 ${n}칸, 세로 ${n}줄`, 줄: Array.from({ length: n }, (_, i) => map.slice(i * n, i * n + n).map(t => abc[t]).join(' ')),
      탕: Object.fromEntries(tubs.map((x, i) => [abc[i], HT.BATHS[x].name])), 규칙: `글자가 같은 칸은 같은 탕이다. 탕마다, 가로줄마다, 세로줄마다 수달이 꼭 한 마리씩 앉는다. 두 수달은 바로 옆 칸이나 대각선으로 맞닿은 칸에 앉지 못한다.`,
      '답 적는 법': `가로 첫째 줄부터 수달이 앉는 칸 번호(맨 왼쪽이 1)를 숫자 ${n}개로 차례로 적는다.`, 기록: `${span(r.sec)}, ${hintsOf(r.hints)}`, 도전장: r.text,
    });
  };
  play.tell.finish = r => {
    if (r.lesson !== undefined) {
      later(() => {
        if (r.lesson < HT.LESSONS.length - 1) { open({ lesson: r.lesson + 1 }); return; }
        save.write('seen', true); const guest = save.meet();
        $('doneTitle').textContent = '연습 끝!'; $('doneTime').textContent = '이제 온천 손님을 받을 수 있어요';
        news(['추측은 필요 없어요. 모든 판은 까닭만으로 풀려요.', '막히면 귀띔이 어디를 볼지부터 알려 줘요.', guestLine(guest)], 'lesson'); finale(guest);
      }, 2100);
      return;
    }
    // 겨룬 결과는 화면에 보이는 초로 견준다
    const old = save.finish(r), gap = r.rival ? card.whole(r.sec) - card.whole(r.rival.sec) : 0, won = gap < 0; if (won) save.write('wins', save.count('wins') + 1);
    const guest = save.meet(); last = pack(r); forPickle(last);
    const lines = [], stamp = r.fresh && !(old && old.fresh);
    if (r.rival) { const who = r.rival.me ? '지난번 나' : '친구'; lines.push(won ? `${who}보다 <b>${span(-gap)} 먼저</b> 앉았어요.` : gap ? `${who}보다 ${span(gap)} 늦었어요.` : `${who}와 <b>똑같은 시간</b>에 앉았어요.`); }
    if (stamp) { const days = save.streak(); lines.push(`도장판에 오늘 도장을 찍었어요.${days > 1 ? ` <b>${days}일째</b> 이어서 왔어요.` : ''}`); }
    lines.push(guestLine(guest), r.day === HT.today() ? tomorrow() : '');
    later(() => { $('doneTitle').textContent = '만석!'; $('doneTime').textContent = `${span(r.sec)}, ${hintsOf(r.hints)}`; news(lines, r.day ? 'day' : 'stage'); finale(guest); if (stamp) sound.play('stamp'); }, 1900);
  };
  const guestLine = guest => guest ? `새 손님 <b>${guest.name}</b>이 왔어요. ${guest.tell}` : '';
  const tomorrow = () => { const date = HT.dateOf(HT.dayNo(HT.today()) + 1), b = HT.dayBoard(date); return `내일 0시에 <b>${b.title || HT.weekday(date) + '요일'}</b> 판이 열려요. 물 온도는 ${HT.warmth(b)}℃.`; };
  // lines는 앱이 만든 글뿐이다. 받은 글은 여기로 오지 않는다
  const news = (lines, kind) => {
    const lesson = kind === 'lesson', next = $('doneNext'), dare = $('doneDare'), pair = $('donePair');
    $('doneNews').innerHTML = lines.filter(Boolean).map(x => `<li>${x}</li>`).join('');
    // 오늘의 판을 풀면 도전장이, 단계를 풀면 다음 단계가 큰 단추다
    const [first, second] = kind === 'stage' ? [next, dare] : [dare, next]; first.className = 'wide main'; second.className = ''; pair.before(first); pair.append(second);
    dare.textContent = lesson ? '오늘의 판 하러 가기' : kind === 'day' ? '친구에게 도전장 보내기' : '도전장 보내기'; dare.onclick = lesson ? today : () => { closeAll(); openDare(); };
    next.textContent = nextStage() < 0 ? '오늘의 판으로 가기' : kind === 'day' ? '단계 풀러 가기' : '다음 단계 풀기';
    pair.hidden = $('done').querySelector('.plain').hidden = lesson;
  };
  const finale = guest => { show('done'); const wears = play.wearing.slice(); if (guest) wears[Math.floor(wears.length / 2)] = guest.id; card.crowd($('crowd'), wears, Math.min(410, $('done').clientWidth - 32), dark()); };

  // ── 창 ──
  const show = id => { const d = $(id), title = d.querySelector('h2'); if (!d.open) d.showModal(); title.tabIndex = -1; title.focus(); d.scrollTop = 0; };
  const closeAll = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
    d.addEventListener('close', () => { if (d.id === 'done' && play.now.lesson !== undefined && play.now.phase === 'done') today(); });
  });
  // 창을 열면 김을 덮고 시계를 멈춘다
  const pause = play.hold;

  const openStages = () => {
    pause(); const s = save.stats(), here = play.now.stage, first = nextStage(), thumbs = [];
    $('stagesTitle').textContent = `단계 ${s.stages}/60`; $('goToday').hidden = play.now.day === HT.today();
    $('places').replaceChildren(...HT.PLACES.map((p, k) => {
      const free = save.unlocked(k, s), pic = el('canvas'); pic.setAttribute('aria-hidden', 'true'); thumbs.push([pic, p.scene]);
      const doors = el('div', { className: 'doors' }, ...Array.from({ length: 10 }, (_, j) => {
        const i = k * 10 + j, r = save.stage(i), b = el('button', { type: 'button', disabled: !free, className: (r ? 'won' : '') + (i === (here >= 0 ? here : first) ? ' now' : '') }, String(j + 1), el('small', {}, r ? span(r.sec) : `${HT.warmth(HT.board(HT.STAGES[i]))}℃`));
        b.setAttribute('aria-label', `${p.name} ${j + 1}, ${HT.warmth(HT.board(HT.STAGES[i]))}도${r ? `, ${span(r.sec)}에 풀었음` : free ? '' : ', 잠겨 있음'}`); b.dataset.stage = i + 1; b.onclick = () => open({ stage: i }); return b;
      }));
      return el('section', { className: 'place' }, pic, el('div', { className: 'line' }, el('h3', {}, p.name), el('span', {}, free ? `${s.places[k]}/10` : `${HT.PLACES[k - 1].name}에서 ${Math.max(1, 6 - s.places[k - 1])}판 더`)), doors);
    }));
    show('stages'); const w = $('places').clientWidth; thumbs.forEach(([c, name]) => scene.thumb(c, name, dark(), w, 78));
    const goal = $('places').children[Math.floor(Math.max(0, here >= 0 ? here : first) / 10)]; $('stages').scrollTop = here >= 0 || first >= 10 ? goal.offsetTop - 70 : 0;
  };
  $('openStages').onclick = openStages; $('goToday').onclick = today;

  // 도전장
  const COPY = '암호에는 어느 판인지, 걸린 시간, 수달이 앉은 때, 귀띔 수만 들어 있어요. 이름이나 연락처는 없어요.';
  const openDare = () => {
    pause(); $('mineSome').hidden = !last; $('mineNone').hidden = !!last; if (last) $('mineText').value = letterOf(last);
    $('copyNote').textContent = COPY; $('theirText').value = ''; $('theirNote').textContent = ''; $('race').hidden = true;
    const now = board4pickle(), p = save.pickle(); $('pickleSome').hidden = !now; $('checkSome').hidden = !now; $('verdict').textContent = ''; $('pickleText').value = ''; $('pickleBoard').hidden = true;
    $('pickleNote').textContent = now ? `방금 푼 ${now.name}을 피클도 풀 수 있을까요?${p.right + p.wrong ? ` 지금까지 피클은 ${p.right + p.wrong}판 가운데 ${p.right}판을 맞혔어요.` : ''}` : '판을 하나 풀고 나면 같은 판을 피클에게도 풀게 할 수 있어요.';
    if (now) { $('pickleText').placeholder = `칸 번호 ${now.board.n}개`; $('checkNote').textContent = `${now.name}의 답을 받았나요? 칸 번호를 붙여 넣으면 채점해요.`; $('handed').open = false; $('handedText').textContent = handed(); }
    show('dare'); $('mineText').style.height = 'auto'; $('mineText').style.height = $('mineText').scrollHeight + 6 + 'px';
  };
  // 피클이 읽을 값을 화면에서도 그대로 펼쳐 볼 수 있게 한다. 화면에 없는 글을 피클에게 넘기지 않는다
  const handed = () => Object.entries(save.read('now')).map(([k, x]) => `${k}: ${Array.isArray(x) ? '\n' + x.join('\n') : x && typeof x === 'object' ? Object.entries(x).map(p => p.join(' ')).join(', ') : x}`).join('\n');
  // 피클에게 맡긴 판. 값이 깨졌으면 없는 것으로 친다
  const board4pickle = () => { const v = save.read('now'), k = v && typeof v['판'] === 'string' ? save.place(v['판']) : null; return !k || !k.day && k.stage < 0 ? null : { board: boardOf(k), name: whatOf(k) }; };
  $('openDare').onclick = $('sendDare').onclick = () => { if (last) forPickle(last); openDare(); };
  $('copyMine').onclick = () => {
    const box = $('mineText'); let ok = false; box.focus(); box.select(); box.setSelectionRange(0, box.value.length);
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    $('copyNote').textContent = ok ? '복사했어요. 친구에게 보내거나 스토어 댓글에 붙여 넣어 보세요. 붙지 않으면 글을 길게 눌러 복사해 주세요.' : '글을 모두 골라 두었어요. 길게 눌러 복사해 주세요.';
  };
  $('readTheirs').onclick = () => {
    const text = $('theirText').value.trim(), r = story.read(text), early = r && r.day > HT.today(); friend = r && !early ? r : null; $('race').hidden = !friend;
    $('theirNote').textContent = !text ? '받은 글을 먼저 붙여 넣어 주세요.' : early ? '아직 열리지 않은 날의 판이에요.' : friend ? `친구는 ${whatOf(r)}을 ${span(r.sec)}에 풀었어요. ${hintsOf(r.hints)}.` : '암호를 읽지 못했어요. 두 문장이 빠짐없이 들어 있는지 봐 주세요.';
  };
  $('race').onclick = () => { const r = friend; open(r.day ? { day: r.day } : { stage: r.stage }, { rival: { name: '친구', sec: r.sec, times: r.times, hints: r.hints } }); };

  // 피클이 한 말에서 답 숫자 n개를 찾는다. "1줄 4, 2줄 7"처럼 줄 번호가 섞여 있어도 읽는다
  const numbers = (text, n) => {
    const ok = list => list.length === n && list.every(x => x >= 1 && x <= n) ? list : null, plain = text.normalize('NFKC');
    for (const m of plain.matchAll(/\d+(?:[\s,·./|→>-]+\d+)+/g)) { const run = ok((m[0].match(/\d+/g)).map(Number)); if (run) return run; }
    const all = (plain.match(/\d+/g) || []).map(Number), even = all.filter((_, i) => i % 2), odd = all.filter((_, i) => i % 2 === 0);
    if (all.length === n * 2 && odd.every((x, i) => x === i + 1)) return ok(even);
    return ok(all) || (/^\d+$/.test(plain.trim()) ? ok([...plain.trim()].map(Number)) : null);
  };
  // who는 '피클'이나 '친구'. 전적은 피클 것만, 같은 답은 한 번만 센다
  const judged = new Set();
  const judge = who => {
    const { board } = board4pickle(), n = board.n, list = numbers($('pickleText').value, n), p = save.pickle(); $('pickleBoard').hidden = !list;
    if (!list) { $('verdict').textContent = `1부터 ${n}까지의 숫자 ${n}개를 찾지 못했어요. 숫자만 붙여 넣어 주세요.`; return; }
    const cells = list.map((c, r) => r * n + c - 1), pairs = cells.flatMap((a, i) => cells.slice(i + 1).filter(b => HT.clash(board, a, b)).map(b => [a, b])), bad = new Map();
    pairs.forEach(([a, b]) => { const why = HT.why(board, a, b); [a, b].forEach(c => { if (bad.get(c) !== 'mad') bad.set(c, why === 'near' || why === 'tub' ? 'mad' : 'shy'); }); });
    const right = !pairs.length, mark = board.text + list; if (who === '피클' && !judged.has(mark)) save.write('pickle', { 맞힘: p.right + (right ? 1 : 0), 틀림: p.wrong + (right ? 0 : 1) }); if (who === '피클') judged.add(mark);
    const why = right ? '' : HT.why(board, ...pairs[0]), [a, b] = pairs[0] || [], line = x => say.NTH[Math.floor(x / n)];
    $('verdict').textContent = right ? (who === '피클' ? '피클이 맞혔어요. 이번에는 비겼네요!' : '친구가 맞혔어요. 만석이에요!') : `${who === '피클' ? '피클이 틀렸어요!' : '아쉽지만 틀렸어요.'} ${why === 'near' ? `${line(a)} 줄과 ${line(b)} 줄 수달이 맞닿았어요.` : why === 'tub' ? `${say.tub(board, board.map[a])}에 두 마리가 앉았어요.` : `세로 ${say.NTH[a % n]} 줄에 두 마리가 앉았어요.`}${who === '피클' ? ' 당신이 이겼어요.' : ''}`;
    const c = $('pickleBoard'), size = Math.min(300, $('dare').clientWidth - 40), roll = HT.otter.GUESTS; c.hidden = false;
    card.board(HT.ink.fit(c, size, size, 3), board, size, cells.map((x, i) => ({ cell: x, wear: roll[i % roll.length].id, mood: right ? 'joy' : bad.get(x) || 'calm', up: right ? 1 : 0 })), dark());
    sound.play(right ? 'tip' : 'no'); c.scrollIntoView({ block: 'nearest' });
  };
  $('judge').onclick = () => judge('피클'); $('judgeFriend').onclick = () => judge('친구');

  // 그림
  let picture = null;
  // 도전장 창에서 열면 도전장에 적힌 판을, 판에서 열면 지금 판을 그린다
  const openCard = letter => {
    const r = letter || play.now.phase === 'done' ? last : null, { day, stage, board } = r || play.now, title = day ? `${HT.dayText(day)} 오늘의 판${board.title ? ', ' + board.title : ''}` : nameOf({ stage });
    const place = day ? 'town' : HT.PLACES[Math.floor(stage / 10)].scene, wears = [...new Set(play.wearing)];
    const canvas = card.make(HT.board(board.text), title, r, wears, { scene: place, night: false, month: Number((day || HT.today()).slice(5, 7)) }), url = canvas.toDataURL('image/png');
    $('cardImg').src = url; $('cardImg').alt = `안 푼 ${board.n}×${board.n} 판과 규칙이 그려진 그림`; $('cardSave').href = url;
    const raw = atob(url.split(',')[1]), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    try { picture = new File([bytes], 'hantang.png', { type: 'image/png' }); $('cardShare').hidden = !(navigator.canShare && navigator.canShare({ files: [picture] })); } catch { $('cardShare').hidden = true; }
    closeAll(); show('card');
  };
  $('sendCard').onclick = $('doneCard').onclick = () => openCard(false); $('dareCard').onclick = () => openCard(true);
  $('cardShare').onclick = () => { navigator.share({ files: [picture] }).catch(() => {}); };

  // 도장판과 손님
  const drawMonth = () => {
    const [y, m] = month, first = `${y}-${String(m).padStart(2, '0')}-01`, no = HT.dayNo(first), end = HT.dayNo(HT.today()), size = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $('monthWord').textContent = `${y}년 ${m}월`; $('before').disabled = no <= 0; $('after2').disabled = no + size > end;
    const cells = [...'월화수목금토일'].map(x => el('span', {}, x)); for (let i = 0; i < ((no % 7) + 7) % 7; i++) cells.push(el('i'));
    for (let d = 0; d < size; d++) {
      const k = no + d, date = HT.dateOf(k), r = k >= 0 && k <= end ? save.day(date) : null, title = k >= 0 && k <= end ? HT.dayBoard(date).title : '';
      const b = el('button', { type: 'button', disabled: k < 0 || k > end, className: `${r ? (r.fresh ? 'red' : 'pale') : ''}${k === end ? ' today' : ''}${title ? ' feast' : ''}` }, String(d + 1));
      b.setAttribute('aria-label', `${m}월 ${d + 1}일${title ? ' ' + title : ''}${r ? `, ${span(r.sec)}에 풀었음` : ''}`); b.dataset.date = date; b.onclick = () => open({ day: date }); cells.push(b);
    }
    $('days').replaceChildren(...cells);
  };
  const turnMonth = by => { const d = new Date(Date.UTC(month[0], month[1] - 1 + by, 1)); month = [d.getUTCFullYear(), d.getUTCMonth() + 1]; drawMonth(); };
  $('before').onclick = () => turnMonth(-1); $('after2').onclick = () => turnMonth(1);
  $('openBook').onclick = () => {
    pause(); const s = save.stats(), met = save.guests(), days = save.streak(); month = HT.today().split('-').slice(0, 2).map(Number); drawMonth();
    $('stampWord').textContent = `도장 ${s.stamps}개${days > 1 ? `, ${days}일째 이어서` : ''}`; $('guestWord').textContent = `손님 ${met.length}/${HT.otter.GUESTS.length}`; $('guestTell').textContent = '손님을 누르면 이야기를 들려줘요.';
    const pics = []; $('guests').replaceChildren(...HT.otter.GUESTS.map(g => {
      const here = met.includes(g.id), need = save.MEET[g.id], c = el('canvas'); c.setAttribute('aria-hidden', 'true'); pics.push([c, g, here]);
      const b = el('button', { type: 'button', className: here ? '' : 'far' }, c, here ? g.name : need[2]); b.dataset.guest = g.id; b.onclick = () => { $('guestTell').textContent = here ? `${g.name}: ${g.tell}` : `${need[2]} (지금 ${Math.min(need[1], s[need[0]])}/${need[1]})`; b.scrollIntoView({ block: 'nearest' }); }; return b;
    }));
    show('book'); pics.forEach(([c, g, here]) => { const k = HT.ink.fit(c, 76, 70, 3); HT.otter.draw(k, 38, 47, 74, { wear: g.id, mood: 'open' }); if (!here) { k.globalCompositeOperation = 'source-in'; k.fillStyle = dark() ? '#4A5A66' : '#B9B3A2'; k.fillRect(0, 0, 76, 70); } });
  };

  // 설정과 규칙
  const LIST = [['sound', '소리', '돌 놓는 소리와 퐁당 소리'], ['pebble', '못 앉는 칸에 조약돌 놓기', '수달이 앉으면 막힌 칸을 저절로 표시해요'], ['once', '톡 한 번에 앉히기', '막음돌은 손가락으로 그어서 놓아요'], ['clock', '시계 보이기', '꺼도 기록은 남아요'], ['move', '움직임', '끄면 물결과 김이 멈춰요']];
  $('switches').replaceChildren(...LIST.map(([name, title, tell]) => { const b = el('button', { type: 'button', id: 'set-' + name }, el('span', {}, el('b', {}, title), el('small', {}, tell)), el('i')); b.setAttribute('role', 'switch'); b.onclick = () => { save.change(name, !save.setting(name)); fillSetup(); if (name === 'pebble') play.recount(); if (name === 'clock') $('clock').hidden = play.now.lesson !== undefined || !save.setting('clock'); if (name === 'sound') sound.play('stone'); if (name === 'move') still(); play.touch(400); }; return b; }));
  const fillSetup = () => LIST.forEach(([name]) => $('set-' + name).setAttribute('aria-checked', String(save.setting(name))));
  $('openSetup').onclick = () => { pause(); fillSetup(); show('setup'); };
  const openRule = () => {
    pause(); closeAll(); show('rule'); const w = $('rule').clientWidth > 340 ? 132 : 108, night = dark();
    card.small($('rule1'), 'yynyynmmm', [{ cell: 3, wear: 'towel' }, { cell: 2, wear: 'bowl' }], w, 2, night);
    card.small($('rule2'), 'yymyymnnn', [{ cell: 0, wear: 'lamb', mood: 'shy', aim: 1 }, { cell: 2, wear: 'towel', mood: 'shy', aim: -1 }], w, 2, night, true);
    card.small($('rule3'), 'jyyjyymmm', [{ cell: 0, wear: 'bowl', mood: 'mad' }, { cell: 4, wear: 'lamb', mood: 'mad' }], w, 2, night, true);
  };
  $('openRule').onclick = $('setupRule').onclick = openRule;
  $('lessons').onclick = () => open({ lesson: 0 });

  // ── 시작, 멈춤, 크기 ──
  const still = () => document.documentElement.classList.toggle('calm', save.calm());
  const fit = () => { still(); scene.fit(); play.resize(); };
  let sized = 0; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(fit, 60); });
  if (window.matchMedia) { const m = matchMedia('(prefers-color-scheme: dark)'); if (m.addEventListener) m.addEventListener('change', () => { scene.set({ night: dark(), keep: true, n: play.now.n }); fit(); }); }
  const rest = () => { play.hold(); sound.sleep(); };
  // 켜 둔 채 자정을 넘겼으면, 아직 손대지 않은 오늘의 판은 새 날의 판으로 바꾼다
  let seenDay = HT.today();
  const back = () => { const day = HT.today(), p = play.now; if (day !== seenDay && p.day === seenDay && !document.querySelector('dialog[open]') && (p.phase === 'done' || p.phase === 'wait' && !p.seats.length && !p.stones.size)) today(); seenDay = day; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else back(); });
  addEventListener('pagehide', rest); addEventListener('focus', back);
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true, passive: true });
  addEventListener('keydown', e => { if (e.target.closest('input, textarea, dialog')) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); play.undo(); } });

  still();
  if (save.seen() || save.day(HT.today()) || save.play('day') || save.stats().stages) today(); else open({ lesson: 0 });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
