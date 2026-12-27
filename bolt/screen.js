/* screen.js: 세 화면(오늘, 도면, 기록)과 결과, 공유 카드 창, 날짜가 바뀔 때의 일 */
(function (root) {
  'use strict';
  const BT = root.BT, P = BT.play, S = BT.save, D = BT.draw, $ = id => document.getElementById(id);
  const day = S.day, TOTAL = BT.stages.length, AHEAD = 3; // 아직 못 푼 도면은 앞에서 세 장까지 열려 있다
  const AD_GAP = 90000; // 전면 광고 사이는 적어도 90초
  let tab = 'day', today = day.key(), open = { day: null, list: null }, result = null, plays = 0, asked = false, adAt = 0, sure = 0, guard = 0, held = false, own = null, stale = false; // own은 그날에 연 오늘의 분해
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const stageName = n => BT.plans[BT.stages[n - 1].split(' ')[0]].name;

  /* ---------- 어디까지 풀었나 ---------- */
  function progress() {
    const all = S.stages(), done = all.filter(Boolean).length;
    let next = all.findIndex(r => !r) + 1; // 다 풀었으면 0
    const opened = new Set(); let left = AHEAD;
    all.forEach((r, i) => { if (r || left-- > 0) opened.add(i + 1); });
    return { all, done, next, opened, best: all.filter(r => r && S.grade(r) === 3).length };
  }

  /* ---------- 화면 고르기 ---------- */
  function go(to, key) {
    P.stop(); P.halt();
    if ($('card').open) $('card').close();
    tab = to;
    if (key !== undefined) open[to] = key;
    if (open.list) stay = open.list;
    if (to === 'day') { open.day = open.day || 'd:' + today; if (open.day === 'd:' + today) { own = open.day; stale = false; } }
    document.querySelectorAll('.tabs button').forEach(b => b.dataset.tab === to ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const playing = to === 'day' || (to === 'list' && open.list);
    $('play').hidden = !playing; $('list').hidden = to !== 'list' || !!playing; $('log').hidden = to !== 'log';
    if (playing) enter(open[to]);
    else if (to === 'list') list(); else log();
    root.scrollTo(0, 0);
    dot(); trail();
  }
  /* 오늘 것을 아직 안 풀었으면 '오늘' 옆에 점을 하나 찍는다 */
  function dot() {
    const on = !S.days()[today], b = $('tab-day');
    b.classList.toggle('new', on);
    if (on) b.setAttribute('aria-label', '오늘, 아직 안 푼 도면이 있어요'); else b.removeAttribute('aria-label');
  }

  function enter(key, how) {
    const p = P.puzzle(key), done = !(how && how.fresh) && (p.type === 's' ? S.stage(p.no) : p.type === 'd' ? S.days()[p.day] : null), now = S.now(P.place(key)), going = now && now.key === key && now.moves.length;
    const past = p.type === 'd' && p.day !== today;
    $('over').textContent = p.type === 's' ? '도면 ' + p.no + ' / ' + TOTAL : p.type === 'm' ? '자유 분해 ' + p.no + '장째' : (past ? '지난 분해 · ' : '오늘의 분해 · ') + day.say(p.day) + ' ' + day.week(p.day) + '요일';
    $('name').textContent = p.name;
    mute();
    if (done && !going) {
      P.open(key, { done: true });
      settle({ p, r: done });
    } else {
      P.open(key, Object.assign({ late: past }, how));
      $('work').hidden = false; $('done').hidden = true; $('say').hidden = false; $('stop').hidden = true; $('acts').hidden = false;
      result = null;
    }
  }

  /* ---------- 결과 ---------- */
  const sentence = r => {
    const g = S.grade(r), a = g === 3 ? '여분 봉투 없이 끝냈어요.' : '봉투 ' + (g === 2 ? '한' : '두') + ' 개만 줄이면 명장이에요.';
    if (r.undo + r.hint === 0) return a + (g === 3 ? ' 되돌리기도 안 썼어요.' : '');
    return a + ' ' + [r.undo && '되돌리기 ' + r.undo + '번', r.hint && '힌트 ' + r.hint + '번'].filter(Boolean).join(', ');
  };
  function settle(out, fresh) {
    const { p, r } = out, g = S.grade(r), pr = progress();
    result = out;
    guard = fresh ? performance.now() + 350 : 0;
    $('work').hidden = true; $('say').hidden = true; $('done').hidden = false;
    const st = $('stamp');
    st.textContent = BT.card.GRADE[g]; st.dataset.grade = g; st.classList.toggle('press', !!fresh);
    $('count').innerHTML = '봉투 <b>' + r.runs + '</b>개 <span class="note">최소 ' + r.par + '개</span>';
    $('note').textContent = sentence(r);
    $('strip').innerHTML = BT.card.runs(r.order).map(q => '<span>' + D.icon(q.k).repeat(q.n) + '</span>').join('');
    $('strip').hidden = !r.order;
    $('strip').setAttribute('aria-label', '봉투에 담은 차례: ' + BT.card.runs(r.order).map(q => D.KINDS[q.k].name + ' ' + q.n + '개').join(', '));
    let line = '';
    if (p.type === 'd') {
      const s = S.streak(today), soon = P.puzzle('d:' + day.add(today, 1));
      if (p.day === today) line = (s.now > 1 ? s.now + '일째 이어서 풀었어요. ' : '') + '내일은 볼트 ' + soon.m.n + '개짜리 도면이에요.';
      else line = r.late ? '지난 도면은 이어 풀기에 넣지 않아요.' : '';
      if (fresh && out.kept) line = '오늘 기록은 처음 푼 봉투 ' + out.kept.runs + '개예요.';
    } else if (p.type === 's') {
      if (fresh && out.old && S.better(r, out.old) && r.runs < out.old.runs) line = '지난번보다 봉투 ' + (out.old.runs - r.runs) + '개를 줄였어요.';
      else if (fresh && !out.old && pr.done === TOTAL) line = '도면 ' + TOTAL + '장을 모두 분해했어요!';
      else if (fresh && out.old && r.runs > out.old.runs) line = '지금까지 가장 적게는 봉투 ' + out.old.runs + '개였어요.';
    }
    $('days').textContent = line;
    const to = follow(p, pr);
    $('next').textContent = to.say; $('next').dataset.go = to.key;
    $('best').hidden = r.runs <= r.par;
    ['share', 'again'].forEach(id => $(id).classList.toggle('half', r.runs <= r.par));
    const ad = BT.host.ready('rewarded'); $('best').textContent = '최소 풀이 보기' + (ad ? ' (광고)' : ''); $('best').dataset.ad = ad ? 1 : '';
  }
  /* 다음에 할 판 하나 */
  function follow(p, pr) {
    if (p.type === 's') {
      if (p.no < TOTAL && !pr.all[p.no]) return { key: 's:' + (p.no + 1), say: '다음 도면: ' + stageName(p.no + 1) };
      if (pr.next) return { key: 's:' + pr.next, say: '도면 ' + pr.next + ': ' + stageName(pr.next) };
    } else if (p.type === 'd' && p.day !== today) return { key: 'd:' + today, say: '오늘의 분해 열기' };
    else if (pr.next && p.type === 'd') return { key: 's:' + pr.next, say: '도면 ' + pr.next + ' 풀기: ' + stageName(pr.next) };
    if (p.type !== 'd' && !S.days()[today]) return { key: 'd:' + today, say: '오늘의 분해 열기' };
    return { key: 'm:' + S.more(), say: p.type === 'm' ? '한 장 더 풀기' : '자유 분해 한 장 풀기' };
  }
  function jump(key) { go(key[0] === 'd' ? 'day' : 'list', key); }

  P.onfinish = out => {
    plays++;
    const { p, r } = out, s = S.streak(today), o = { '무엇': p.type === 's' ? '도면 ' + p.no : p.type === 'm' ? '자유 분해 ' + p.no + '장째' : '오늘의 분해 ' + p.day, '물건': p.name, '봉투': r.runs, '최소': r.par, '등급': BT.card.GRADE[S.grade(r)], '되돌리기': r.undo, '힌트': r.hint, '차례': r.order };
    if (s.now) o['이어 푼 날'] = s.now;
    S.putLast(o); dot();
  };
  P.onshow = out => {
    turn(); // 마지막 볼트를 빼는 사이에 자정이 지났을 수 있다
    settle(out, true);
    if (S.grade(out.r) === 3 && plays > 1 && !asked && !out.r.hint) { asked = true; BT.host.review(); }
    // 광고: 첫 판에는 없다. 두 번째 판부터, 결과를 본 뒤에, 나온다고 알리고 나서. 짧은 판이 이어질 때 연달아 나오지 않게 사이를 둔다
    if (plays > 1 && performance.now() >= adAt && BT.host.ready('interstitial')) {
      const mine = out;
      $('adnote').hidden = false;
      setTimeout(() => { $('adnote').hidden = true; if (result !== mine || $('done').hidden || $('card').open || document.hidden) return; adAt = performance.now() + AD_GAP; BT.sound.rest(true); BT.host.show('interstitial', () => BT.sound.rest(false)); }, 1800);
    }
  };

  function best() {
    const out = result, run = () => {
      $('work').hidden = false; $('done').hidden = true; $('say').hidden = false; $('acts').hidden = true; $('stop').hidden = false;
      P.demo(() => settle(out));
    };
    if (!$('best').dataset.ad || !BT.host.ready('rewarded')) return run(); // 단추에 광고라고 적었을 때만 광고를 보여 준다
    BT.sound.rest(true);
    BT.host.show('rewarded', ok => { BT.sound.rest(false); if (ok && result === out) run(); });
  }

  /* ---------- 도면 목록 ---------- */
  const seen = {};
  function thumb(id, line) { const k = id + (line ? '-' : ''); return seen[k] || (seen[k] = D.thumb(BT.rules.read(BT.plans[id]), line)); }
  function list() {
    const pr = progress(), box = $('grid');
    $('list-note').textContent = (pr.done ? pr.done + '장 분해, 명장 ' + pr.best + '장. ' : '') + (pr.opened.size < TOTAL ? '한 장 풀 때마다 다음 도면이 열려요.' : '');
    box.innerHTML = BT.stages.map((s, i) => {
      const n = i + 1, id = s.split(' ')[0], r = pr.all[i], on = pr.opened.has(n), g = r && S.grade(r);
      if (!on) return '<button type="button" class="cell" disabled aria-label="도면 ' + n + ', 아직 잠김"><span class="no">' + n + '</span><span class="lock" aria-hidden="true">?</span><span class="nm">&nbsp;</span></button>';
      return '<button type="button" class="cell' + (n === pr.next ? ' next' : '') + '" data-stage="' + n + '"><span class="no">' + n + '</span>' + (r ? '<span class="gr" data-grade="' + g + '">' + BT.card.GRADE[g] + '</span>' : '') + thumb(id, !r) + '<span class="nm">' + esc(BT.plans[id].name) + '</span></button>';
    }).join('');
    $('more').textContent = S.more() ? '자유 분해 ' + (S.more() + 1) + '장째 풀기' : '아무 도면이나 한 장 풀기';
  }

  /* ---------- 기록 ---------- */
  function log() {
    const all = S.days(), s = S.streak(today, all), pr = progress();
    $('stats').innerHTML = [['이어 푼 날', s.now, '일'], ['가장 길게', s.best, '일'], ['분해한 도면', pr.done, '장'], ['그중 명장', pr.best, '장']].map(([k, v, u]) => '<div><dt>' + k + '</dt><dd>' + v + '<small>' + u + '</small></dd></div>').join('');
    // 이번 주까지 다섯 주. 월요일에 시작한다
    const wd = (day.date(today).getDay() + 6) % 7, first = day.add(today, -wd - 28), [y, m, d] = BT.days.from, birth = day.key(new Date(y, m - 1, d, 12));
    let h = [...'월화수목금토일'].map(c => '<span class="wd">' + c + '</span>').join('');
    for (let i = 0; i < 35; i++) {
      const k = day.add(first, i), r = all[k], n = +k.slice(8), label = n === 1 || i === 0 ? +k.slice(5, 7) + '/' + n : n, g = r && S.grade(r);
      const mark = r ? '<i data-grade="' + g + '"' + (r.late ? ' class="late"' : '') + '>' + BT.card.GRADE[g][0] + '</i>' : '<i class="void"></i>';
      if (k > today || (k < birth && !r)) h += '<span>' + label + mark + '</span>';
      else h += '<button type="button" data-day="' + k + '"' + (k === today ? ' class="today"' : '') + ' aria-label="' + day.say(k) + (r ? ', ' + BT.card.GRADE[g] : ', 아직 안 풂') + '">' + label + mark + '</button>';
    }
    $('cal').innerHTML = h;
    const brag = $('ask-brag'), pick = $('ask-pick');
    if (brag) brag.hidden = !S.last();
    if (pick) pick.hidden = !pr.done;
    sets();
  }
  function sets() {
    const o = S.set();
    for (const [id, on] of [['set-sound', o.sound], ['set-buzz', o.buzz]]) { $(id).setAttribute('aria-checked', on); $(id).lastChild.textContent = on ? '켜짐' : '꺼짐'; }
    $('set-look').lastChild.textContent = { auto: '기기에 맞춤', light: '밝게', dark: '어둡게' }[o.look];
    $('set-look').hidden = BT.PLATFORM_MODE === 'toss';
    $('set-buzz').hidden = BT.PLATFORM_MODE !== 'toss' && typeof navigator.vibrate !== 'function';
    const w = $('set-wipe'), any = S.last() || S.more() || S.stages().some(Boolean) || Object.keys(S.days()).length;
    w.classList.toggle('sure', !!sure); w.lastChild.textContent = sure ? '한 번 더 누르면 모두 지워요' : ''; w.disabled = !any;
    w.lastChild.hidden = !sure;
    $('ver').textContent = '볼트 풀기 ' + BT.VERSION;
  }
  function change(what) {
    const o = S.set();
    if (what === 'look') o.look = { auto: 'light', light: 'dark', dark: 'auto' }[o.look]; else o[what] = !o[what];
    S.putSet(o); apply(); sets();
  }
  function apply() { const o = S.set(); BT.sound.mute(!o.sound); BT.look(o.look); mute(); }
  function mute() {
    const on = S.set().sound;
    $('sound').setAttribute('aria-pressed', on); $('sound').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    $('sound').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13l-4.5 4z"/><path d="' + (on ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'm16 9.5 5 5m0-5-5 5') + '"/></svg>';
  }
  function wipe() {
    if (!sure) { sure = setTimeout(() => { sure = 0; if (tab === 'log') sets(); }, 4000); return sets(); }
    clearTimeout(sure); sure = 0;
    S.wipe(); open = { day: null, list: null }; result = null;
    log();
  }

  /* ---------- 공유 카드 ---------- */
  function card() {
    const { p, r } = result, s = S.streak(today), when = p.type === 'd' ? +p.day.slice(5, 7) + '/' + +p.day.slice(8) + '(' + day.week(p.day) + ')' : '';
    const cells = [p.type === 'd' ? ['날짜', p.day.replace(/-/g, '. ')] : ['도면', p.type === 's' ? p.no + ' / ' + TOTAL : '자유 ' + p.no], ['볼트', p.m.n + '개'], ['판', p.m.plates.length + '장']];
    if (p.type === 'd' && !r.late && p.day === today && s.now > 1) cells.push(['이어 풀기', s.now + '일째']);
    const d = { p, r, m: p.m, kinds: p.kinds, name: p.name, over: $('over').textContent, cells, head: p.type === 'd' ? '오늘의 분해 ' + when : p.type === 's' ? '도면 ' + p.no : '자유 분해' };
    const cv = document.createElement('canvas'), img = $('card-img'), link = $('card-save');
    const put = () => { const url = cv.toDataURL('image/png'); img.src = url; link.href = url; };
    BT.card.draw(cv, d, put); put();
    img.alt = p.name + ' 분해도. 봉투 ' + r.runs + '개, 최소 ' + r.par + '개';
    link.download = 'bolt-' + (p.type === 'd' ? p.day : p.type + p.no) + '.png';
    $('card-copy').dataset.text = BT.card.text(d);
    $('card-say').textContent = '그림을 길게 눌러도 저장할 수 있어요.';
    $('card').showModal(); $('card').scrollTop = 0;
    trail();
  }
  function copy() {
    const t = document.createElement('textarea');
    t.value = $('card-copy').dataset.text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    $('card').append(t); t.select(); t.setSelectionRange(0, t.value.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* 아래에서 알린다 */ }
    t.remove(); $('card-copy').focus({ preventScroll: true });
    $('card-say').textContent = ok ? '글을 복사했어요. 대화창에 붙여 넣으세요.' : '복사가 막혀 있어요. 그림을 저장해서 보내 주세요.';
  }

  /* 토스에서는 뒤로 가기를 토스가 맡고, 앱은 뒤로 가기 단추를 그리지 않는다.
     처음 연 화면(오늘이나 도면)에서 몇 겹 들어왔는지 세어, 한 겹 들어갈 때마다 돌아올 자리를 하나씩 남긴다. 뒤로 가면 한 겹씩 닫고, 처음 연 화면에서 뒤로 가면 앱이 닫힌다.
     자리는 손가락으로 눌러 들어갈 때만 남긴다. 뒤로 간 바로 그때 다시 남긴 자리는 브라우저가 건너뛸 수 있다 */
  let moving = false, home = 'day', stay = 's:1';
  const mark = () => history.state && history.state.bolt || 0;
  const inside = () => tab === 'list' ? !!open.list : tab === 'day' && open.day !== own; // 목록에서 연 도면, 달력에서 연 지난 날
  const depth = () => ($('card').open ? 1 : 0) + (tab === home && inside() === (home === 'list') ? 0 : inside() ? 2 : 1);
  function up() {
    if ($('card').open) $('card').close();
    else if (depth() === 2) { if (tab === 'list') go('list', null); else go('log'); }
    else go(home, home === 'list' ? stay : null);
  }
  function trail() {
    if (BT.PLATFORM_MODE !== 'toss' || moving) return;
    const d = depth();
    for (let n = mark(); n < d;) history.pushState({ bolt: ++n }, '');
    if (d < mark()) { moving = true; setTimeout(() => { moving = false; }, 500); history.go(d - mark()); } // 스스로 돌아왔으면 남은 자리를 거둔다
  }
  function back() {
    if (!moving) { moving = true; while (depth() > mark()) up(); }
    moving = false; trail();
  }

  /* ---------- 날짜 ---------- */
  /* back은 앱을 떠났다가 돌아온 때다 */
  function turn(back) {
    const k = day.key(), g = P.now;
    if (k === today && !(back && stale) || held) return;
    today = k;
    // 풀던 판은 그대로 둔다. 보고 있던 결과도 두고, 떠났다가 돌아온 때에만 새 날의 도면으로 바꾼다.
    // 달력에서 골라 연 지난 날은 건드리지 않는다
    const mine = open.day === own, busy = tab === 'day' && mine && (g.over ? !back : g.moves.length);
    stale = busy && g.over;
    if (mine && !busy) open.day = null;
    if (tab === 'day' && mine && !busy) go('day'); else if (tab === 'log') log();
    else if (result && !$('done').hidden) settle(result);
    dot();
  }

  /* ---------- 잇기 ---------- */
  function start() {
    if (BT.PLATFORM_MODE !== 'pickle') document.querySelectorAll('[data-only="pickle"]').forEach(e => e.remove());
    apply(); P.start();
    document.querySelector('.tabs').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab === 'list') open.list = null;
      if (b.dataset.tab === 'day') open.day = null; // 달력에서 지난 날을 열었어도 '오늘'은 늘 오늘이다
      go(b.dataset.tab);
    });
    $('sound').addEventListener('click', () => { const o = S.set(); o.sound = !o.sound; S.putSet(o); apply(); });
    $('grid').addEventListener('click', e => { const c = e.target.closest('[data-stage]'); if (c) go('list', 's:' + c.dataset.stage); });
    $('more').addEventListener('click', () => go('list', 'm:' + S.more()));
    $('cal').addEventListener('click', e => { const c = e.target.closest('[data-day]'); if (c) go('day', 'd:' + c.dataset.day); });
    const act = (id, f) => $(id).addEventListener('click', () => { if (performance.now() >= guard) f(); });
    act('next', () => jump($('next').dataset.go)); act('share', card); act('best', best);
    act('again', () => { const k = P.now.key; enter(k, { fresh: true }); root.scrollTo(0, 0); });
    $('stop').addEventListener('click', () => { const out = result; P.stop(); P.halt(); settle(out); });
    $('set-sound').addEventListener('click', () => change('sound')); $('set-buzz').addEventListener('click', () => change('buzz'));
    $('set-look').addEventListener('click', () => change('look')); $('set-wipe').addEventListener('click', wipe);
    $('card-close').addEventListener('click', () => $('card').close());
    $('card').addEventListener('close', trail);
    $('card-copy').addEventListener('click', copy);
    $('card-save').addEventListener('click', e => { const a = $('card-save'); if (BT.host.saveImage(a.download, a.href, ok => { $('card-say').textContent = ok ? '그림을 저장했어요.' : '저장하지 못했어요. 그림을 길게 눌러 저장해 주세요.'; })) e.preventDefault(); });
    $('card').addEventListener('click', e => { const r = $('card').getBoundingClientRect(); if (e.target === $('card') && e.clientY < r.top - 2 || e.target === $('card') && e.clientY <= r.bottom && (e.clientX < r.left - 2 || e.clientX > r.right + 2)) $('card').close(); });

    // 누르는 동안에는 날짜가 바뀌어도 화면을 바꾸지 않는다
    let lift = 0;
    root.addEventListener('pointerdown', () => { clearTimeout(lift); held = true; }, true);
    for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, () => { clearTimeout(lift); lift = setTimeout(() => { held = false; turn(); }, 300); }, true);
    if (BT.PLATFORM_MODE === 'toss') root.addEventListener('popstate', back);
    setInterval(turn, 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) turn(true); });
    root.addEventListener('pageshow', () => turn(true));
    root.addEventListener('focus', () => setTimeout(turn, 300, true));

    // 처음 온 사람은 도면 1부터, 다시 온 사람은 오늘의 분해나 다음 도면부터. 풀다 만 판이 있으면 그것부터
    const pr = progress(), days = S.days(), going = where => { const o = S.now(where); return o && P.good(o.key) && o.moves.length ? o.key : null; }, page = going('도면');
    const first = going('오늘') === 'd:' + today ? null : !pr.done && !Object.keys(days).length ? page || 's:1' : !days[today] ? null : page || (pr.next ? 's:' + pr.next : null);
    if (first) { home = 'list'; go('list', first); } else go('day');
  }

  BT.screen = { go, turn, get tab() { return tab; }, get result() { return result; }, get today() { return today; } };
  start();
})(window);
