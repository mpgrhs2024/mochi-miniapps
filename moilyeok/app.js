// 모일역 화면: 출발역을 고르면 동네 세 곳과 사람별 시간을 그리고, 정한 동네를 피클에게 넘길 모임 정보로 적는다.
"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const h = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k === "on") e.addEventListener("click", v);
      else if (k === "css") Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b));
      else e.setAttribute(k, v);
    });
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const FOOD = ["한식", "고기", "중식", "일식", "양식", "술집", "카페", "아무거나"];
  const MONEY = ["1만 원대", "2만 원대", "3만 원대", "5만 원 이상", "상관없음"];
  const MAX = 6;
  // 사람들이 많이 찾는 역을 찾기 결과 앞에 둔다
  const busy = new Set([...document.querySelectorAll(".stop")].map((b) => b.dataset.st).concat(MOIL.spots.map((p) => p.station)));
  const names = MOIL.names().sort((a, b) => busy.has(b) - busy.has(a)), known = new Set(names), has = (s) => known.has(s);
  const fresh = () => ({ people: [], extra: 0, pick: "", pickName: "", date: "", time: "", food: [], money: "", memo: "", place: "", past: [], skip: true, slot: 0, group: "", saved: "" });
  let S = STORE.load(has) || fresh();
  let R = null, canSave = true;

  const min = (sec) => Math.round(sec / 60);
  const long = (sec) => { const m = min(sec), a = Math.floor(m / 60), b = m % 60; return a ? a + "시간" + (b ? " " + b + "분" : "") : b + "분"; };
  const stName = (s) => { const t = s.replace(/\(.*\)/, ""); return t.endsWith("역") ? t : t + "역"; };
  // 받침에 맞춰 조사를 붙인다
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

  // 열린 창은 맨 위 층에 그려져 바깥의 알림을 덮는다. 창이 열려 있으면 그 창 안의 알림 칸에 띄운다
  let toastTimer = 0;
  const hush = () => { clearTimeout(toastTimer); document.querySelectorAll(".toast.on").forEach((e) => e.classList.remove("on")); };
  const toast = (t) => {
    const e = document.querySelector("dialog[open] .toast") || $("toast");
    hush(); e.textContent = t; e.classList.add("on"); toastTimer = setTimeout(hush, 4200);
  };

  /* 길을 말로 */
  const wayText = (legs) => {
    if (!legs.length) return "같은 역이라 바로 만나요";
    const out = [];
    legs.forEach((l, i) => {
      if (l.walk) return;
      const w = legs[i - 1], same = w && legs[i - 2] && legs[i - 2].name === l.name;
      out.push(w ? `${w.at}에서 ${same ? "다른 " + l.name + " 열차로 " : ""}갈아타고(${min(w.sec)}분) ${same ? "" : l.name + " "}${min(l.sec)}분` : `${l.from}에서 ${l.name} ${min(l.sec)}분`);
    });
    return out.join(", ") + ", " + legs[legs.length - 1].to + " 도착";
  };
  const legsOf = (i, st) => MOIL.from(S.people[i].st).legs(st);
  const allCards = () => (R ? R.spots.concat(R.wide || []) : []);
  const pickedCard = () => {
    if (!S.pick || S.people.length < 2) return null;
    const c = allCards().find((x) => x.station === S.pick);
    if (c) return c;
    const times = S.people.map((p) => MOIL.from(p.st).time(S.pick));
    return { station: S.pick, name: S.pickName || S.pick, times, max: Math.max(...times) };
  };

  const save = () => {
    const d = pickedCard(), brief = (c) => ({ "동네": c.name, "역": STORE.out(c.station), "제일오래": "약 " + min(c.max) + "분" });
    S.pickName = d ? d.name : "";
    S.saved = STORE.today();
    canSave = STORE.save(S, {
      picked: d ? brief(d) : null,
      spots: R ? R.spots.map(brief) : [],
      ways: d ? S.people.map((p, i) => ({ "걸리는시간": "약 " + min(d.times[i]) + "분", "가는길": wayText(legsOf(i, d.station)) })) : [],
    });
    if (canSave && S.slot) {
      const g = STORE.groups(has).find((x) => x.n === S.slot);
      if (g) STORE.saveGroup(S.slot, Object.assign(g, { past: S.past, skip: S.skip }));
    }
    return canSave;
  };

  /* 사람 */
  const nextNick = () => {
    const used = new Set(S.people.map((p) => p.nick));
    if (!used.has("나")) return "나";
    for (let i = 1; ; i++) if (!used.has("친구 " + i)) return "친구 " + i;
  };
  const compute = () => {
    R = S.people.length > 1 ? MOIL.pick(S.people.map((p) => p.st), S.skip ? S.past.map((p) => p.st) : []) : null;
  };
  const changed = () => {
    compute();
    if (S.pick && !allCards().some((c) => c.station === S.pick)) { S.pick = ""; S.place = ""; }
  };
  const addPerson = (st, nick) => {
    if (S.people.length >= MAX) { toast("여섯 명까지 고를 수 있어요."); return false; }
    S.people.push({ nick: nick || nextNick(), st });
    changed(); save(); render(true);
    if (S.people.length === 2) { toTop(); toLead(); }
    return true;
  };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toTop = () => scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  // 누른 단추가 사라질 때 자판과 화면 읽기가 길을 잃지 않게 제목으로 옮긴다
  const toLead = () => { const a = document.activeElement; if (!a || a === document.body || !a.getClientRects().length) $("lead").focus({ preventScroll: true }); };
  const goTo = (el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 20, behavior: calm() ? "auto" : "smooth" });

  /* 그리기 */
  const badges = (st, full) => MOIL.linesAt(st).map((l) => h("b", { class: "badge l-" + l.k }, full || /^\d$/.test(l.short) ? (/^\d$/.test(l.short) ? l.short : l.name) : l.short));

  const lane = (c, i, scale, room) => {
    const p = S.people[i], sec = c.times[i], legs = legsOf(i, c.station), px = (s) => (s / scale) * room;
    const fits = (l) => px(l.sec) > [...l.short].reduce((w, ch) => w + (ch > "~" ? 12.5 : 8), 16);
    const run = h("div", { class: "run", css: { width: Math.max(0, (sec / scale) * 100).toFixed(2) + "%" } },
      ...legs.slice().reverse().map((l) => h("span", { class: l.walk ? "leg walk" : "leg l-" + MOIL.base(l.id), css: { flex: l.sec + " 0 0px" } }, l.walk || !fits(l) ? "" : l.short)));
    return h("li", { class: "lane" + (min(sec) === min(c.max) && sec > 0 ? " longest" : "") },
      h("div", { class: "track", role: "img", "aria-label": wayText(legs) }, run),
      h("div", { class: "name" }, h("span", {}, p.nick), h("b", {}, min(sec) + "분")));
  };

  const card = (c, scale, room) => {
    const on = S.pick === c.station;
    const btn = h("button", { type: "button", class: "btn", "aria-pressed": on, on: () => choose(c) }, on ? "여기로 정했어요" : "여기로 정하기");
    return h("section", { class: "spot" + (on ? " picked" : ""), "data-st": c.station },
      h("div", { class: "sign" },
        h("div", {}, h("h3", {}, c.name), h("p", { class: "where" }, stName(c.station), ...badges(c.station, true))),
        h("p", { class: "worst" }, "제일 오래", h("strong", {}, min(c.max) + "분"))),
      h("div", { class: "lanes" }, h("i", { class: "hub", "aria-hidden": "true" }), h("ul", {}, ...S.people.map((p, i) => lane(c, i, scale, room)))),
      h("div", { class: "acts" }, btn,
        h("details", { class: "way" }, h("summary", {}, "가는 길 보기"),
          h("ul", {}, ...S.people.map((p, i) => h("li", {}, h("b", {}, p.nick), " " + wayText(legsOf(i, c.station))))))));
  };

  const lead = () => {
    const n = S.people.length;
    if (!n) return ["출발역 두 개를 눌러 주세요", "제일 오래 걸리는 사람이 덜 억울한 동네를 골라요."];
    if (n === 1) return ["한 명 더 눌러 주세요", "같은 역에서 같이 출발하면 그 역을 한 번 더 눌러요."];
    const b = R.spots[0];
    if (!b) return ["뺄 동네를 줄여 주세요", "남은 동네가 없어요."];
    if (b.max === 0) return [`모두 ${stName(b.station)}에서 출발해요`, "그 동네가 제일 가까워요. 조금 움직여도 좋으면 아래 동네도 있어요."];
    const m = R.mean;
    return [`제일 오래 걸려도 약 ${long(b.max)}`,
      m.max - b.max >= 300 ? `평균만 보고 고르면 ${m.name}. 그러면 누군가는 ${long(m.max)} 걸려요.`
        : b.max >= 5400 ? "서로 멀리 살아서, 제일 나은 곳을 골라도 오래 걸려요." : "제일 오래 걸리는 사람의 시간이 짧은 순서예요."];
  };

  const renderPeople = () => {
    const n = S.people.length;
    $("people").hidden = !n;
    $("people").replaceChildren(
      ...S.people.map((p, i) => h("li", {}, h("button", { type: "button", "aria-label": `${p.nick} ${p.st}, 고치기`, on: () => openPicker(i) }, h("span", {}, p.nick), " " + p.st))),
      ...(n > 1 && n < MAX ? [h("li", {}, h("button", { type: "button", id: "add", class: "more", on: () => openPicker(-1) }, "출발역 더하기"))] : []));
    document.querySelectorAll(".stop").forEach((b) => {
      const k = S.people.filter((p) => p.st === b.dataset.st).length;
      b.classList.toggle("on", k > 0);
      b.firstElementChild.textContent = k > 1 ? k : "";
      b.setAttribute("aria-label", `${b.dataset.st}, 여기서 출발하는 사람 더하기${k ? `, 지금 ${k}명` : ""}`);
    });
  };

  const renderSpots = (isNew) => {
    const box = $("spots"), cards = allCards();
    if (!cards.length) { box.replaceChildren(); return; }
    const scale = Math.max(60, ...cards.map((c) => c.max));
    const side = innerWidth >= 600 ? [42, 120] : [34, innerWidth < 360 ? 84 : 92];
    const room = box.clientWidth + side[0] - side[1] - 12 - 15;
    box.classList.toggle("fresh", !!isNew);
    box.replaceChildren(...R.spots.map((c) => card(c, scale, room)),
      ...(R.wide ? [h("div", { class: "outside" }, h("p", {}, "번화가가 아니어도 되면 더 가까운 역이 있어요. 가게는 적을 수 있어요.")), card(R.wide, scale, room)] : []));
  };

  const renderPast = () => {
    $("past").hidden = !S.past.length;
    $("skip").checked = S.skip;
    $("pastList").replaceChildren(...S.past.map((p) => h("li", {}, h("button", {
      type: "button", "aria-label": p.name + " 목록에서 지우기",
      on: () => { S.past = S.past.filter((x) => x !== p); changed(); save(); render(true); toast(josa(p.name, "을", "를") + " 다시 추천에 넣었어요."); },
    }, p.name + " ✕"))));
  };

  const chips = (id, list, isOn, tap) => $(id).replaceChildren(...list.map((t) => h("button", { type: "button", "aria-pressed": isOn(t), on: () => { tap(t); save(); renderPlan(); const b = [...$(id).children].find((x) => x.textContent === t); if (b) b.focus({ preventScroll: true }); } }, t)));
  const renderPlan = () => {
    const c = pickedCard();
    $("plan").hidden = !c;
    if (!c) return;
    $("planTitle").textContent = c.name + "에서 모여요";
    const set = (id, v) => { if (document.activeElement !== $(id)) $(id).value = v; };
    set("fDate", S.date); set("fTime", S.time); set("fMemo", S.memo); set("fPlace", S.place);
    $("nNow").textContent = S.people.length + S.extra + "명";
    $("nLess").disabled = S.extra <= 0;
    chips("fFood", FOOD, (t) => S.food.includes(t), (t) => { S.food = S.food.includes(t) ? S.food.filter((x) => x !== t) : S.food.concat(t); });
    chips("fMoney", MONEY, (t) => S.money === t, (t) => { S.money = S.money === t ? "" : t; });
    $("book").classList.toggle("wait", !S.place);
    $("bookHint").textContent = S.place ? `${S.place}. 전화하기 전에 먼저 물어봐 달라고 적어 두었어요.` : "마음에 든 식당을 먼저 적어 주세요. 전화하기 전에 먼저 물어봐 달라고 적어 두었어요.";
  };

  const render = (isNew) => {
    const go = S.people.length > 1, [a, b] = lead();
    document.body.className = go ? "go" : "start";
    $("lead").textContent = a; $("sub").textContent = b;
    $("board").hidden = go; $("result").hidden = !go;
    renderPeople(); renderPast(); renderSpots(isNew); renderPlan();
  };

  const choose = (c) => {
    const off = S.pick === c.station;
    if (!off && S.pick) S.place = "";
    S.pick = off ? "" : c.station;
    save(); render(false);
    const b = document.querySelector(`.spot[data-st="${c.station}"] .btn`);
    if (b) b.focus({ preventScroll: true });
    if (!off) goTo($("plan"));
  };

  /* 역 찾기 */
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const cho = (t) => [...t].map((c) => { const k = c.charCodeAt(0) - 44032; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join("");
  const norm = (t) => t.toLowerCase().replace(/[\s.·()]/g, "");
  const bare = (t) => (t.length > 1 && t.endsWith("역") ? t.slice(0, -1) : t);
  const index = names.map((s) => ({ s, k: bare(norm(s)), c: cho(bare(norm(s))), also: "" }));
  const byName = {}; index.forEach((x) => { byName[x.s] = x; });
  const extra = Object.entries(MOIL.old).map(([a, b]) => ({ s: b, k: norm(a), c: cho(norm(a)), also: "예전 이름 " + a }))
    .concat(MOIL.spots.filter((p) => norm(p.name) !== byName[p.station].k).map((p) => ({ s: p.station, k: norm(p.name), c: cho(norm(p.name)), also: p.name })));
  const search = (text) => {
    const q = bare(norm(text));
    if (!q) return [];
    const key = /^[ㄱ-ㅎ]+$/.test(q) ? "c" : "k", out = [], seen = new Set();
    [(x) => x[key] === q, (x) => x[key].startsWith(q), (x) => x[key].includes(q)].forEach((ok) => index.concat(extra).forEach((x) => {
      if (ok(x) && !seen.has(x.s)) { seen.add(x.s); out.push(x); }
    }));
    return out.slice(0, 20);
  };
  let editing = -1;
  const renderHits = () => {
    const q = $("query").value, hits = search(q);
    $("found").textContent = !q.trim() ? (editing >= 0 ? `지금은 ${stName(S.people[editing].st)}에서 출발해요. 바꾸려면 역 이름을 적어 주세요.` : "초성만 적어도 찾아요.")
      : hits.length ? "" : "그런 역이 없어요. 수도권 전철역 이름을 적어 주세요.";
    $("hits").replaceChildren(...hits.map((x) => h("li", {}, h("button", { type: "button", on: () => takeStation(x.s) },
      h("span", {}, stName(x.s), x.also ? h("small", {}, " " + x.also) : null), h("span", { class: "badges" }, ...badges(x.s, false))))));
  };
  const readNick = () => {
    const t = STORE.clean($("nick").value, 8);
    if (t === null) toast("전화번호나 메일은 적지 않아요. 별명만 적어 주세요.");
    return t;
  };
  const takeStation = (st) => {
    const nick = readNick();
    if (nick === null) return;
    if (editing < 0) { if (addPerson(st, nick)) { $("picker").close(); toLead(); } return; }
    Object.assign(S.people[editing], { st, nick: nick || S.people[editing].nick });
    changed(); save(); render(true); $("picker").close(); toLead();
  };
  const openPicker = (i) => {
    if (i < 0 && S.people.length >= MAX) { toast("여섯 명까지 고를 수 있어요."); return; }
    editing = i;
    $("pickerTitle").textContent = i < 0 ? "출발역 찾기" : S.people[i].nick + " 고치기";
    $("nick").value = i < 0 ? "" : S.people[i].nick;
    $("nick").placeholder = i < 0 ? `실명 말고 별명. 비우면 ${nextNick()}` : "실명 말고 별명";
    $("query").value = ""; $("editActs").hidden = i < 0;
    renderHits(); hush(); $("picker").showModal();
    if (i < 0) $("query").focus();
  };

  /* 되묻기 */
  let yes = null;
  const sure = (text, label, f) => { $("sureText").textContent = text; $("sureYes").textContent = label; yes = f; $("sure").showModal(); $("sureNo").focus(); };

  /* 저장한 모임 */
  const who = (g) => g.people.map((p) => `${p.nick} ${p.st}`).join(", ");
  const renderGroups = () => {
    const list = STORE.groups(has), can = S.people.length > 1;
    $("saveForm").hidden = !can; $("groupsEmpty").hidden = !!list.length || can;
    $("groupList").replaceChildren(...list.map((g) => {
      const mine = g.n === S.slot, same = mine && who(g) === who(S);
      return h("li", {}, h("h3", {}, g.name), h("p", {}, who(g) + (g.past.length ? `. 다녀온 동네 ${g.past.map((p) => p.name).join(", ")}` : "")),
        h("div", { class: "acts" },
          same ? h("p", { class: "using" }, "지금 쓰는 모임이에요") : h("button", { type: "button", class: "btn", on: () => loadGroup(g) }, mine ? "저장한 멤버로 되돌리기" : "불러오기"),
          h("button", { type: "button", class: "btn plain", "aria-label": g.name + " 지우기", on: () => sure(`‘${g.name}’ 모임을 지울까요? 다녀온 동네 기록도 같이 지워져요.`, "지우기", () => {
            STORE.dropGroup(g.n); if (mine) { S.slot = 0; S.group = ""; save(); } renderGroups(); toast("모임을 지웠어요.");
          }) }, "지우기")));
    }));
  };
  const loadGroup = (g) => {
    S = Object.assign(fresh(), { people: g.people.map((p) => ({ ...p })), past: g.past, skip: g.skip, slot: g.n, group: g.name });
    changed(); save(); render(true); $("groups").close(); toTop(); toast(josa(g.name, "을", "를") + " 불러왔어요.");
  };
  const storeGroup = (n, name) => {
    if (!STORE.saveGroup(n, { name, people: S.people, past: S.past, skip: S.skip })) { toast("이 화면에서는 저장이 안 돼요. 피클 앱에서 열어 주세요."); return; }
    S.slot = n; S.group = name; save(); renderGroups(); $("groups").close(); toast(josa(name, "을", "를") + " 저장했어요. 다음엔 ‘저장한 모임’에서 바로 불러와요.");
  };
  const openGroups = (toSave) => { renderGroups(); $("groupName").value = S.group; hush(); $("groups").showModal(); if (toSave) $("groupName").focus(); };

  const went = () => {
    const c = pickedCard();
    if (!c) return;
    S.past = S.past.filter((p) => p.st !== c.station).concat({ name: c.name, st: c.station, date: S.date || STORE.today() }).slice(-8);
    Object.assign(S, { skip: true, pick: "", place: "", date: "", time: "" });
    changed(); save(); $("back").hidden = true; render(true); toTop(); toast(josa(c.name, "을", "를") + " 다음 추천에서 뺐어요.");
  };

  /* 이어 붙이기 */
  document.querySelectorAll(".stop").forEach((b) => b.addEventListener("click", () => addPerson(b.dataset.st, "")));
  $("find").addEventListener("click", () => openPicker(-1));
  $("query").addEventListener("input", renderHits);
  $("query").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); const x = search($("query").value)[0]; if (x) takeStation(x.s); } });
  $("saveNick").addEventListener("click", () => { const t = readNick(); if (t === null) return; if (t) S.people[editing].nick = t; save(); render(false); $("picker").close(); });
  $("dropOne").addEventListener("click", () => { S.people.splice(editing, 1); changed(); save(); render(true); $("picker").close(); toLead(); });
  $("openGroups").addEventListener("click", () => openGroups(false));
  $("openSave").addEventListener("click", () => openGroups(true));
  $("saveForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = STORE.clean($("groupName").value, 12);
    if (!name) { toast(name === null ? "전화번호나 메일은 적지 않아요." : "모임 이름을 적어 주세요."); $("groupName").focus(); return; }
    const old = STORE.groups(has).find((g) => g.name === name);
    if (old) { if (old.n === S.slot) storeGroup(old.n, name); else sure(`‘${name}’ 모임이 이미 있어요. 지금 멤버로 바꿀까요?`, "바꾸기", () => storeGroup(old.n, name)); return; }
    const n = STORE.free();
    if (n) storeGroup(n, name); else toast(STORE.groups(has).length ? "모임은 여섯 개까지 저장돼요. 하나를 지운 뒤 다시 눌러 주세요." : "이 화면에서는 저장이 안 돼요. 피클 앱에서 열어 주세요.");
  });
  $("clear").addEventListener("click", () => sure("고른 출발역과 모임 정보를 비울까요? 저장한 모임은 그대로 있어요.", "비우기", () => { S = fresh(); changed(); save(); render(false); toTop(); toLead(); }));
  $("wipe").addEventListener("click", () => sure("저장한 모임과 모임 정보를 모두 지울까요? 되돌릴 수 없어요.", "모두 지우기", () => { const ok = STORE.wipe(); S = fresh(); changed(); render(false); toTop(); toast(ok ? "모두 지웠어요." : "이 화면에서는 저장한 것이 없어요."); }));
  $("sureNo").addEventListener("click", () => $("sure").close());
  $("sureYes").addEventListener("click", () => { $("sure").close(); const f = yes; yes = null; if (f) f(); });
  $("skip").addEventListener("change", () => { S.skip = $("skip").checked; changed(); save(); render(true); });
  $("fDate").addEventListener("change", () => { S.date = $("fDate").value; save(); });
  $("fTime").addEventListener("change", () => { S.time = $("fTime").value; save(); });
  $("nLess").addEventListener("click", () => { S.extra = Math.max(0, S.extra - 1); save(); renderPlan(); });
  $("nMore").addEventListener("click", () => { S.extra = Math.min(30 - S.people.length, S.extra + 1); save(); renderPlan(); });
  const field = (id, key, max) => $(id).addEventListener("change", () => {
    const t = STORE.clean($(id).value, max);
    if (t === null) { $(id).value = S[key]; toast("전화번호나 메일은 적지 않아요."); return; }
    S[key] = t; save(); renderPlan();
  });
  field("fMemo", "memo", 60); field("fPlace", "place", 40);
  $("fPlace").addEventListener("input", () => $("book").classList.toggle("wait", !$("fPlace").value.trim()));
  $("went").addEventListener("click", went); $("backYes").addEventListener("click", went);
  $("backNo").addEventListener("click", () => { Object.assign(S, { pick: "", place: "", date: "", time: "" }); save(); $("back").hidden = true; render(false); });
  document.querySelectorAll(".ask").forEach((a) => a.addEventListener("click", (e) => {
    if (a.id === "book" && !S.place) { e.preventDefault(); toast("마음에 든 식당 이름을 먼저 적어 주세요."); $("fPlace").focus(); return; }
    if (!save()) toast("이 화면에서는 저장이 안 돼서 피클이 모임 정보를 못 읽어요. 피클 앱에서 열어 주세요.");
  }));
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); }));
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; renderSpots(false); } });

  /* 열 때: 읽기만 한다 */
  compute(); render(false);
  const past = S.date || S.saved;
  if (S.pick && past && past < STORE.today()) { $("back").hidden = false; $("backText").textContent = `지난번 ${pickedCard().name} 모임은 다녀왔나요?`; }
  $("fDate").min = STORE.today();
})();
