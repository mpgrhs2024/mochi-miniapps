/* 돌리는 곳에 따라 달라지는 일: 그림 내보내기, 떨림, 광고, 리뷰 요청.
   토스의 SDK는 감싸는 쪽이 window.AIT에 넣어 준다. 없으면 모두 조용히 넘어간다 */
const Plat = (() => {
  const toss = PLATFORM_MODE === 'toss';
  const kit = () => toss && window.AIT || {};
  // 지원하는지 물었을 때 오류가 나도 못 쓰는 것으로 본다
  const can = fn => typeof fn === 'function' && (typeof fn.isSupported !== 'function' || !!safe(() => fn.isSupported()));
  const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
  const quiet = p => { if (p && typeof p.catch === 'function') p.catch(() => {}); };
  const rec = () => Store.get('toss') || {};

  // 화면 아래에 겹치는 탭의 높이. style.css의 --tab 한 곳에서 정한다
  const tab = () => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--tab'), 10) || 0;

  function haptic(type) { const k = kit(); if (can(k.haptic)) quiet(safe(() => k.haptic({ type }))); }

  // 광고 하나를 미리 불러 두고, 보여 준 뒤에 다시 부른다. 못 불러오면 다음 판이 끝날 때 다시 해 본다
  function slot(name) {
    let ready = false, busy = false, on = false;
    const id = () => (kit().ads || {})[name];
    function load() {
      const k = kit();
      if (ready || busy || !id() || !can(k.loadFullScreenAd)) return;
      busy = true;
      safe(() => k.loadFullScreenAd({ options: { adGroupId: id() }, onEvent: e => { if (e && e.type === 'loaded') { ready = true; busy = false; } }, onError: () => { busy = false; } }));
    }
    // 끝나면 done을 꼭 한 번만 부른다: 'earned' 보상을 받음, 'closed' 보다가 닫음, 'none' 광고가 뜨지 않음.
    // 5초 동안 아무 소식이 없으면 '그냥 넘어가기'를 stuck에 건넨다. 여기서 저절로 넘어가면 안 된다:
    // 안드로이드는 광고를 닫을 때 소식이 한꺼번에 와서, 광고 뒤에서 판이 시작돼 버린다
    function show(done, stuck) {
      const k = kit(); if (on) return;
      if (!ready || !can(k.showFullScreenAd)) return done('none');
      let got = 'closed', over = false; ready = false; on = true;
      const end = how => { if (over) return; over = true; on = false; clearTimeout(wait); done(how); setTimeout(load, 1500); };
      const fail = () => end(got === 'earned' ? got : 'none'), wait = setTimeout(() => stuck(fail), 5000);
      try { k.showFullScreenAd({ options: { adGroupId: id() }, onEvent: e => {
        const t = e && e.type; clearTimeout(wait);
        if (t === 'userEarnedReward') got = 'earned';
        if (t === 'dismissed') end(got);
        if (t === 'failedToShow') fail();
      }, onError: fail }); } catch (e) { fail(); }
    }
    return { load, show, ready: () => ready };
  }
  const reward = slot('reward'), full = slot('full');

  // 한 판을 끝냈거나 수첩에 적었을 때 부른다. 첫 번째에는 불러만 두고, 두 번째부터 보여 줄 수 있다(true)
  const runs = () => Number(rec().runs) || 0;
  function played() {
    if (!toss) return false;
    const t = rec(); t.runs = Math.min(9999, runs() + 1); Store.set('toss', t);
    const ok = t.runs >= 2 && full.ready();
    reward.load(); full.load();
    return ok;
  }

  // 최고 기록이나 헛돈 0원처럼 기분 좋은 순간에만, 한 번 열 때 한 번, 30일에 한 번
  let asked = false;
  function review() {
    const k = kit(), t = rec(), now = Store.today();
    if (asked || !can(k.requestReview) || (t.asked && Store.move(String(t.asked), 30) > now)) return;
    asked = true; t.asked = now; Store.set('toss', t);
    setTimeout(() => quiet(safe(() => k.requestReview())), 900);
  }

  // 배너는 수첩 맨 아래에 하나만, 두 번째부터 붙인다. 채울 광고가 없으면 자리째 치우고 다시 부르지 않는다
  let bar = null;
  function banner(host) {
    const k = kit(), id = (k.ads || {}).banner;
    if (bar || !id || runs() < 2 || !can(k.attachBanner)) return;
    bar = document.createElement('div'); bar.style.height = '96px'; host.append(bar);
    const gone = () => bar.remove();
    try { k.attachBanner(id, bar, { theme: 'light', callbacks: { onNoFill: gone, onAdFailedToRender: gone } }); } catch (e) { gone(); }
  }

  // 그림을 이 기기에 넣는 길. 토스는 SDK로, 나머지는 내려받기 주소로
  function save(url, name) {
    const k = kit();
    if (!can(k.saveBase64)) return false;
    quiet(safe(() => k.saveBase64({ data: url.slice(url.indexOf(',') + 1), fileName: name, mimeType: 'image/png' })));
    return true;
  }
  // 기기의 공유 창. 쓸 수 있을 때만 단추를 보인다
  function sharer(url, name, text) {
    const k = kit();
    if (can(k.sendMessage)) return () => quiet(safe(() => k.sendMessage({ message: text })));
    if (toss || !navigator.canShare || typeof File !== 'function') return null;
    const file = safe(() => {
      const raw = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return new File([bytes], name, { type: 'image/png' });
    });
    if (!file || !safe(() => navigator.canShare({ files: [file] }))) return null;
    return () => quiet(safe(() => navigator.share({ files: [file], text })));
  }

  // 칸에 든 글을 복사한다. 토스는 SDK로, 나머지는 글을 골라서. 됐는지를 done에 건넨다
  function copy(field, done) {
    const pick = () => { field.focus({ preventScroll: true }); field.select(); field.setSelectionRange(0, field.value.length); return !!safe(() => document.execCommand('copy')); };
    const k = kit();
    if (!can(k.setText)) return done(pick());
    new Promise(ok => ok(k.setText(field.value))).then(() => done(true), () => done(pick()));
  }
  // 복사해 둔 글을 한 번에 가져오는 길은 토스에만 있다. 나머지는 손으로 붙여 넣는다
  const paste = () => can(kit().getText) ? () => new Promise(ok => ok(kit().getText())) : null;

  // 토스의 웹 저장값은 오래 열지 않으면 지워질 수 있어서, 앱이 꺼져도 남는 토스 저장소에 사본을 하나 둔다.
  // 웹 저장값이 비어 있으면 사본으로 되살린 뒤에 시작한다. 0.7초 안에 답이 없으면 그냥 시작하고, 늦게 와도 빈 이름은 채운다.
  // 사본을 읽어 보기 전에는 덮어쓰지 않는다
  function keep(begin) {
    const k = kit(); let on = false, wait = 0;
    const go = () => { if (!on) { on = true; begin(); } };
    if (!can(k.getItem) || !can(k.setItem)) return go();
    const write = () => { clearTimeout(wait); wait = 0; quiet(safe(() => k.setItem('jinssa', JSON.stringify(Store.dump())))); };
    const later = () => { clearTimeout(wait); wait = setTimeout(write, 1000); };
    const live = () => {
      Store.watch(later);
      document.addEventListener('visibilitychange', () => { if (document.hidden && wait) write(); });
      window.addEventListener('pagehide', () => { if (wait) write(); });
    };
    if (Store.keys('').length) { live(); return go(); }
    setTimeout(go, 700);
    new Promise(ok => ok(k.getItem('jinssa'))).then(text => { Store.fill(safe(() => JSON.parse(text))); live(); if (on) later(); go(); }, go);
  }

  return { tab, haptic, reward, full, played, review, banner, save, sharer, copy, paste, keep };
})();
