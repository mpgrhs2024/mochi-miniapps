/* 심마니 퀴즈: 화면 동작과 저장
 1. prompt: 링크의 href는 바꾸지 않는다. 보이기와 숨기기만 한다.
 2. 앱을 열기만 해서는 저장하지 않는다. 저장하기 직전에 다시 읽고, 끝난 날은 덮어쓰지 않는다.
 3. 표본첩과 이미 캔 자리는 날마다의 기록에서 계산한다. 따로 저장하지 않는다. */
(() => {
 "use strict";
 const C = CORE, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
 const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt() + ";");
 const show = (s, on) => { $(s).hidden = !on; }, say = (s, t) => { $(s).textContent = t; }, draw = (s, h) => { $(s).innerHTML = h; };
 const Q = q => C.find(q.번호) || { q: "", rule: "" }, paint = t => ` class="t${C.rare(t)}"`, focus = s => $(s).focus({ preventScroll: true });
 let day = C.today(), rec = null, view = "", from = "home", asked = false, seen = "", sure = false, ready = 0;

 /* 저장: 막혀 있으면 이번에 열어 둔 동안만 기억한다 */
 const memory = {};
 function store(work) {
  try { return work(localStorage); } catch (e) { show("#shut", true); }
 }
 const read = key => store(s => JSON.parse(s.getItem("simma:" + key))) || memory[key] || null;
 function write(key, value) {
  memory[key] = value;
  store(s => { s.setItem("simma:" + key, JSON.stringify(value)); show("#shut", false); });
 }
 const keys = () => [...new Set(Object.keys(memory).concat(store(s => Array.from({ length: s.length }, (_, i) => s.key(i)).filter(k => k.startsWith("simma:")).map(k => k.slice(6))) || []))];
 const days = () => keys().filter(k => /^day:\d{4}-\d\d-\d\d$/.test(k)).map(k => k.slice(4)).sort();
 function save(force) {
  const old = read("day:" + day);
  if (old && old.끝 && !force) rec = old; else write("day:" + day, rec);
 }
 const conf = read("set") || {};
 const last = () => rec && rec.문제[rec.문제.length - 1];
 const left = () => rec.느긋하게 ? 1 : C.LIMIT - (C.clock(day) - last().연때);
 const best = r => r.문제.filter(q => q.답).sort((a, b) => b.점수 - a.점수)[0];
 /* 같은 문제에서 전에 캔 답과 결과 화면에서 본 산삼 */
 const used = id => days().filter(d => d != day).flatMap(d => (read("day:" + d).문제 || []).filter(q => q.번호 == id).flatMap(q => [q.답, q.본산삼])).filter(Boolean);
 const mine = id => (read("my") || {})[id] || [];

 /* 화면 바꾸기 */
 function go(name) {
  if (["home", "end"].includes(view)) from = view;
  view = document.body.dataset.view = name;
  $$("main > section").forEach(s => { s.hidden = s.id != name; });
  scrollTo(0, 0);
 }

 /* 첫 화면 */
 function home() {
  day = seen = C.today(); rec = read("day:" + day);
  /* 자정을 넘겨 풀던 판은 10분 안에 돌아오면 이어서 푼다 */
  const y = C.move(day, -1), old = read("day:" + y);
  if (!rec && old && !old.끝 && old.문제.length && C.clock(y) - old.문제[old.문제.length - 1].연때 < 600) { day = y; rec = old; }
  if (rec && rec.끝) return end();
  if (rec && last() && !last().등급) return left() > 0 ? question() : settle("빈손", "", true);
  go("home");
  const n = rec ? rec.문제.length : 0, past = days().filter(d => d < day && best(read("day:" + d))).pop();
  say("#today", C.label(day) + "의 산");
  say("#start", n ? "이어서 캐기" : "오늘의 산으로");
  say("#startSay", n ? n + "문제를 풀었어요. " + (5 - n) + "문제 남았어요." : "다섯 문제, " + (conf.느긋하게 ? "시계 없이 느긋하게" : "문제마다 30초"));
  show("#lesson", !past); show("#again", past);
  if (!past) return;
  let run = 0; for (let d = C.move(day, -1); days().includes(d); d = C.move(d, -1)) run++;
  const b = best(read("day:" + past)), q = Q(b).q, name = (past == C.move(day, -1) ? "어제" : C.label(past)) + "의 뿌리";
  say("#streak", run ? "오늘 가면 " + (run + 1) + "일째예요" : "다시 오셨네요");
  draw("#past", ART.svg(b.등급) + `<div class="label"><p>${name}</p><h3>${esc(b.답)}</h3><p>${esc(q)}</p><p class="tier t${C.rare(b.등급)}">${LETTER.svg(b.등급)}<span>${b.점수}점</span></p></div>`);
  say("#pastCard", name + " 카드 만들기");
  $("#pastCard").onclick = () => card(name, "", CARD.past({ 제목: name, 답: b.답, 문제: q, 등급: b.등급, 점수: b.점수, 날: C.label(past) }));
 }
 $$(".bed").forEach((bed, i) => {
  const button = bed.firstChild, hole = bed.lastChild, name = button.dataset.try, k = 74 / 84;
  hole.innerHTML = ART.svg(name) + '<div class="dirt">' + ART.soil(i) + "</div>";
  hole.firstChild.style.top = 92 - (ART.TALL[name] + 6) * k + "px";
  button.onclick = () => {
   bed.classList.add("open");
   hole.lastChild.style.transform = "translateY(" + (ART.LONG[name] * k + 10) + "px)";
   if (name == "산삼") $("#lessonShout").classList.add("on");
   if ($$(".open").length == 2) say("#lessonSay", "남들이 안 쓸 답일수록 뿌리가 길어요.");
  };
 });

 /* 문제 열기: 누른 그 순간부터 시계가 간다 */
 function open() {
  if (!rec || (rec.끝 && day != C.today()) || !rec.문제.length) {
   day = C.today();
   rec = read("day:" + day) || { 느긋하게: !!conf.느긋하게, 문제: [] };
  } else {
   const old = read("day:" + day);
   if (old && (old.끝 || old.문제.length > rec.문제.length)) rec = old;
  }
  if (rec.끝) return end();
  if (!last() || last().등급) {
   if (rec.문제.length == 5) return finish();
   rec.문제.push({ 번호: C.five(day)[rec.문제.length], 연때: Math.floor(C.clock(day) * 10) / 10 });
   save();
  }
  question();
 }
 function question() {
  const q = Q(last()), n = rec.문제.length;
  asked = false; go("ask");
  say("#askNo", n + "번째 문제, " + q.lv); say("#askQ", q.q); say("#askRule", q.rule); say("#reply", ""); box.value = "";
  draw("#garden", [0, 1, 2, 3, 4].map(i => {
   const t = (rec.문제[i] || {}).등급 || "싹";
   return `<div${i == n - 1 ? ' class="now"' : ""} style="--sink:${(ART.LONG[t] + 8) * 66 / 84}px">${ART.svg(t)}</div>`;
  }).join(""));
  $("#wick").style.transition = "none"; tick(); focus("#box");
 }
 function tick() {
  if (view == "home" && seen != C.today()) home();
  if (view == "end") show("#newDay", day != C.today());
  if (view != "ask") return;
  const s = Math.max(0, Math.min(C.LIMIT, left())), n = Math.ceil(s - .01), slow = rec.느긋하게;
  say("#askTime", slow ? "느긋하게" : n + "초");
  $("#askTime").classList.toggle("soon", !slow && n <= 10);
  $("#wick").style.transform = "scaleX(" + (slow ? 1 : s / C.LIMIT) + ")";
  $("#wick").style.transition = "";
  if (left() > 0) return;
  /* 시간이 다 됐을 때 칸에 적어 둔 답이 맞으면 인정한다 */
  const id = last().번호, r = C.judge(Q(last()), box.value, used(id), mine(id), true);
  if (r.결 == "맞음") settle(r.등급, r.답); else settle("빈손", "");
 }
 setInterval(tick, 200);
 document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
 addEventListener("pageshow", tick);

 /* 답 내기. 한글을 조합하는 중에 누른 Enter는 조합이 끝난 뒤 한 번만 낸다 */
 const box = $("#box");
 let mixing = false, waiting = false, ghost = "", ghostTill = 0;
 box.addEventListener("compositionstart", () => { mixing = true; });
 box.addEventListener("compositionend", () => { mixing = false; if (waiting) { waiting = false; setTimeout(submit, 0); } });
 box.addEventListener("input", () => { if (ghost && performance.now() < ghostTill && box.value == ghost) box.value = ""; });
 $("#form").addEventListener("submit", e => {
  e.preventDefault();
  if (!mixing) return submit();
  waiting = true; setTimeout(() => { if (waiting) { waiting = mixing = false; submit(); } }, 80);
 });
 function submit() {
  if (view != "ask") return;
  if (left() <= 0) return tick();
  const q = last(), text = box.value.trim(), r = C.judge(Q(q), text, used(q.번호), mine(q.번호), asked), reply = $("#reply");
  if (r.결 == "맞음") return settle(r.등급, r.답);
  ghost = text.slice(-1); ghostTill = performance.now() + 150; box.value = "";
  if (r.결 == "혹시") {
   asked = true;
   reply.innerHTML = `<button class="line-btn">혹시 <b>${esc(r.답)}</b>인가요?</button>`;
   reply.firstChild.onclick = () => settle(r.등급, r.답);
   return;
  }
  if (r.결 == "없음") {
   const m = q.못받은답 = q.못받은답 || [], t = text.slice(0, 30).replace(/\d{7,}/g, "");
   if (!m.includes(t) && m.length < 5) { m.push(t); save(); }
  }
  reply.textContent = { 빈칸: "답을 적어 주세요.", 아님: r.이유, 캔자리: "지난번에 캔 자리예요. 다른 답을 찾아보세요." }[r.결] || "아직 정답표에 없는 답이에요: " + text.slice(0, 30);
 }
 $("#skip").onclick = () => settle("빈손", "");

 /* 답이 정해진 순간. look은 이미 지난 문제를 보여 주기만 할 때 */
 function settle(tier, answer, look) {
  if (last().등급) return;
  Object.assign(last(), { 답: answer, 등급: tier, 점수: C.POINT[tier] });
  if (!look) save();
  box.blur(); go("dug");
  const n = rec.문제.length, k = ART.LONG[tier], h = k + ART.TALL[tier] + 14, win = tier == "산삼";
  say("#dugNo", n + "번째 문제: " + Q(last()).q);
  draw("#dugShout", win ? LETTER.svg("심봤다!") : ""); show("#dugShout", win);
  say("#dugAnswer", answer || "캔 답이 없어요");
  draw("#dugTier", LETTER.svg(tier)); $("#dugTier").className = "t" + C.rare(tier);
  say("#dugPoint", C.POINT[tier] + "점");
  draw("#plant", ART.svg(tier));
  $("#plant").style.cssText = `--deep:${k / h * 100}%;--long:${(.3 + k / 260).toFixed(2)}s;--size:${h / 380 * 100}%`;
  $("#dug").className = conf.움직임줄이기 || matchMedia("(prefers-reduced-motion: reduce)").matches ? "" : "move";
  say("#next", n < 5 ? "다음 문제 열기" : "오늘의 표본지 보기");
  ready = performance.now() + 300; focus("#next");
 }
 $("#start").onclick = open;
 $("#next").onclick = () => { if (performance.now() > ready) open(); };
 $("#newDay").onclick = () => { rec = null; open(); };

 /* 결과 */
 function finish() {
  rec.문제.forEach(q => {
   const gone = used(q.번호).concat(q.답);
   q.본산삼 = C.shown(Q(q)).find(a => !gone.includes(a)) || "";
  });
  rec.끝 = true; save(true); note(); end();
 }
 const sum = () => rec.문제.reduce((n, q) => n + q.점수, 0);
 const missed = () => rec.문제.flatMap((q, i) => (q.못받은답 || []).map(a => [q, a, i]));
 /* 피클이 읽을 값 */
 function note() {
  if (rec && rec.끝) write("now", {
   날짜: day, 점수: sum(), 이름: C.rank(sum()), 등급: rec.문제.map(q => q.등급), 느긋하게: rec.느긋하게 ? "예" : "아니요", "직접 인정": rec.직접인정 || 0,
   "인정되지 않은 답": missed().map(([q, a]) => ({ 문제: Q(q).q, 기준: Q(q).rule, 답: a }))
  });
 }
 $$('a[href^="prompt:"]').forEach(a => a.addEventListener("click", note));

 function end() {
  go("end");
  const s = sum(), miss = missed();
  draw("#five", rec.문제.map(q => `<div>${ART.svg(q.등급, true)}<b${paint(q.등급)}>${LETTER.svg(q.등급)}</b></div>`).join(""));
  say("#endDay", C.label(day) + "의 산"); say("#endSum", s + "점"); draw("#endName", LETTER.svg(C.rank(s)));
  say("#endNote", [rec.느긋하게 && "느긋하게", rec.직접인정 && "직접 인정 " + rec.직접인정 + "개"].filter(Boolean).join(", "));
  draw("#endList", rec.문제.map(q => `<li><p>${esc(Q(q).q)}</p><p><b>${esc(q.답 || "빈손")}</b> <span${paint(q.등급)}>${q.답 ? q.등급 + " " : ""}${q.점수}점</span></p>${q.본산삼 ? `<p class="fine">산에 남아 있던 산삼: ${esc(q.본산삼)}</p>` : ""}</li>`).join(""));
  show("#missBox", miss.length);
  draw("#missList", miss.map(([q, a, i]) => `<li><p>${esc(Q(q).q)}</p><p><b>${esc(a)}</b></p>${mine(q.번호).includes(a) ? '<p class="fine">맞는 답으로 넣었어요.</p>' : `<button class="text" data-n="${i}" data-a="${esc(a)}">맞는 답으로 넣기</button>`}</li>`).join(""));
  $$("#missList button").forEach(b => { b.onclick = () => admit(rec.문제[b.dataset.n], b.dataset.a); });
  tick();
 }
 /* 직접 인정: 빈손이던 문제만 도라지 45점으로 바뀐다 */
 function admit(q, a) {
  write("my", { ...read("my"), [q.번호]: mine(q.번호).concat(a) });
  if (!q.답) { Object.assign(q, { 답: a, 등급: "도라지", 점수: C.POINT.도라지 }); rec.직접인정 = (rec.직접인정 || 0) + 1; save(true); }
  const y = scrollY; note(); end(); scrollTo(0, y);
 }

 /* 카드 */
 function card(title, text, drawing) {
  go("card"); say("#cardTitle", title); focus("#cardTitle");
  show("#cardSave", false); show("#cardText", text); $("#shareText").value = text; $("#cardImg").removeAttribute("src");
  drawing.then(url => { $("#cardImg").src = $("#cardSave").href = url; $("#cardImg").alt = title + " 카드"; show("#cardSave", true); });
 }
 $("#todayCard").onclick = () => {
  const s = sum(), 날 = C.label(day), 이름 = C.rank(s), 등급 = rec.문제.map(q => q.등급), more = $("#endNote").textContent;
  const count = [...C.TIERS].reverse().concat("빈손").filter(t => 등급.includes(t)).map(t => t + " " + 등급.filter(x => x == t).length).join(" · ");
  card("오늘의 표본지", `심마니 퀴즈 ${날}\n${count}\n${s}점, ${이름}${more && ` (${more})`}`, CARD.today({ 날, 등급, 점수: s, 이름, 알림: more }));
 };
 $("#shareText").onclick = $("#shareText").onfocus = e => e.target.setSelectionRange(0, e.target.value.length);

 /* 표본첩 */
 $("#openBook").onclick = () => {
  const list = days().reverse().flatMap(d => read("day:" + d).문제.filter(q => C.rare(q.등급) > 2).map(q => [d, q])), n = t => list.filter(v => v[1].등급 == t).length;
  go("book"); focus("#book h2");
  say("#bookSay", list.length ? `지금까지 산삼 ${n("산삼")}뿌리, 더덕 ${n("더덕")}뿌리를 캤어요.` : "아직 비어 있어요. 더덕이나 산삼을 캐면 여기에 붙어요.");
  draw("#album", list.map(([d, q]) => `<li>${ART.svg(q.등급)}<div><b>${esc(q.답)}</b><p>${esc(Q(q).q)}</p><p class="fine"><span${paint(q.등급)}>${q.등급}</span> ${d.replace(/-/g, ".")}</p></div></li>`).join(""));
 };

 /* 설정 */
 function settings() {
  [["#slow", "느긋하게"], ["#still", "움직임줄이기"]].forEach(([s, k]) => {
   $(s).setAttribute("aria-checked", !!conf[k]);
   $(s).onclick = () => { conf[k] = !conf[k]; write("set", conf); settings(); };
  });
  document.body.classList.toggle("still", !!conf.움직임줄이기);
  const r = read("day:" + C.today());
  say("#slowSay", r && r.문제.length ? "오늘 판은 이미 시작했어요. 바꾸면 내일부터 적용돼요." : "시계 없이 풀어요. 결과 카드에 “느긋하게”라고 적혀요.");
  say("#wipe", sure ? "한 번 더 누르면 모두 지워요" : "기록 지우기");
 }
 $("#openSet").onclick = () => { sure = false; settings(); go("set"); focus("#set h2"); };
 $("#wipe").onclick = () => {
  if (sure) {
   keys().filter(k => k != "set").forEach(k => { delete memory[k]; store(s => s.removeItem("simma:" + k)); });
   rec = null; from = "home"; say("#wipeSay", "모두 지웠어요.");
  }
  sure = !sure; settings();
 };
 const close = () => { if (from == "end" && rec && rec.끝 && day == C.today()) end(); else home(); };
 $$("[data-close]").forEach(b => { b.onclick = close; });
 addEventListener("keydown", e => { if (e.key == "Escape" && ["book", "card", "set"].includes(view)) close(); });

 /* 시작 */
 draw("#brand", LETTER.svg("심마니 퀴즈")); draw("#lessonShout", LETTER.svg("심봤다!"));
 draw("#meadow", ART.soil(3)); draw("#front", ART.soil(4)); say("#source", SOURCE);
 settings(); home();
})();
