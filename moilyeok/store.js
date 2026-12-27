// 모일역 저장: localStorage에 한글 칸 이름으로 적어서 피클이 그대로 읽을 수 있게 한다.
// 열기만 해서는 적지 않는다. 전화번호, 메일, 긴 번호는 받지 않는다.
//   moilyeok:now       지금 모임. 모임, 모임칸, 인원, 멤버[별명, 출발역, 걸리는시간, 가는길], 정한동네{동네, 역, 제일오래}, 후보동네[동네, 역, 제일오래],
//                      날짜, 시각, 먹고싶은것[], 한사람예산, 전할말, 고른식당, 지난동네[동네, 역, 날짜], 지난동네빼기, 고친때, 안내
//   moilyeok:group:1~6 저장한 모임. 이름, 멤버[별명, 출발역], 지난동네[동네, 역, 날짜], 지난동네빼기, 고친때
"use strict";
const STORE = (() => {
  const NOW = "moilyeok:now", GROUP = "moilyeok:group:", SLOTS = [1, 2, 3, 4, 5, 6];
  // 값을 읽는 데 필요한 설명만 둔다. 피클에게 시키는 말은 화면에 보이는 prompt: 링크에만 적는다
  const NOTE = "걸리는시간은 평일 낮 기준 어림값이에요. 빈 칸은 아직 정하지 않은 것이에요.";
  const two = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  const stamp = () => { const d = new Date(); return today() + " " + two(d.getHours()) + ":" + two(d.getMinutes()); };
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : null; } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const drop = (k) => { try { localStorage.removeItem(k); return true; } catch (e) { return false; } };

  // 글자 칸: 빈칸을 다듬고, 적으면 안 되는 것이 있으면 null
  const clean = (text, max) => {
    const t = String(text || "").replace(/[<>"\\]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
    return /\d[\d\s-]{7,}\d/.test(t) || /\S@\S/.test(t) ? null : t;
  };
  const str = (v, max) => (typeof v === "string" ? clean(v, max) || "" : "");
  const day = (v) => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : "");
  const list = (v) => (Array.isArray(v) ? v : []);
  // 역 이름은 "신림역"처럼 적고, 읽을 때 앱의 이름으로 되돌린다
  const out = (st) => (/[역)]$/.test(st) ? st : st + "역");
  const back = (v, has) => (typeof v !== "string" ? "" : has(v) ? v : v.endsWith("역") && has(v.slice(0, -1)) ? v.slice(0, -1) : "");
  const people = (v, has) => list(v).map((p) => p && { nick: str(p["별명"], 8), st: back(p["출발역"], has) }).filter((p) => p && p.st).slice(0, 6);
  const past = (v, has) => list(v).map((p) => p && { name: str(p["동네"], 20) || p["역"], st: back(p["역"], has), date: day(p["날짜"]) }).filter((p) => p && p.st).slice(-8);
  const pastOut = (a) => a.map((p) => ({ "동네": p.name, "역": out(p.st), "날짜": p.date }));

  const load = (has) => {
    const v = read(NOW);
    if (!v) return null;
    const d = v["정한동네"] || {};
    const who = people(v["멤버"], has);
    return {
      people: who, extra: Math.max(0, Math.min(30, +v["인원"] || 0) - who.length),
      pick: back(d["역"], has), pickName: str(d["동네"], 20),
      date: day(v["날짜"]), time: /^\d\d:\d\d$/.test(v["시각"]) ? v["시각"] : "",
      food: list(v["먹고싶은것"]).filter((x) => typeof x === "string"), money: str(v["한사람예산"], 20), memo: str(v["전할말"], 60), place: str(v["고른식당"], 40),
      past: past(v["지난동네"], has), skip: v["지난동네빼기"] !== false, slot: SLOTS.includes(v["모임칸"]) ? v["모임칸"] : 0, group: str(v["모임"], 12),
      saved: day(String(v["고친때"] || "").slice(0, 10)),
    };
  };
  // s: 앱의 상태, more: 계산한 값 {way(역) → 사람별 시간과 길, spots}
  const save = (s, more) => write(NOW, {
    "앱": "모일역", "안내": NOTE, "모임": s.group, "모임칸": s.slot, "인원": s.people.length + s.extra,
    "멤버": s.people.map((p, i) => Object.assign({ "별명": p.nick, "출발역": out(p.st) }, more.ways[i] || {})),
    "정한동네": more.picked, "후보동네": more.spots,
    "날짜": s.date, "시각": s.time, "먹고싶은것": s.food, "한사람예산": s.money, "전할말": s.memo, "고른식당": s.place,
    "지난동네": pastOut(s.past), "지난동네빼기": s.skip, "고친때": stamp(),
  });

  const groups = (has) => SLOTS.map((n) => ({ n, v: read(GROUP + n) })).filter((g) => g.v && Array.isArray(g.v["멤버"]))
    .map((g) => ({ n: g.n, name: str(g.v["이름"], 12) || "이름 없는 모임", people: people(g.v["멤버"], has), past: past(g.v["지난동네"], has), skip: g.v["지난동네빼기"] !== false }));
  const free = () => SLOTS.find((n) => { try { return localStorage.getItem(GROUP + n) === null; } catch (e) { return false; } });
  const saveGroup = (n, g) => write(GROUP + n, {
    "이름": g.name, "멤버": g.people.map((p) => ({ "별명": p.nick, "출발역": out(p.st) })), "지난동네": pastOut(g.past), "지난동네빼기": g.skip, "고친때": stamp(),
  });
  const dropGroup = (n) => drop(GROUP + n);
  const wipe = () => [NOW].concat(SLOTS.map((n) => GROUP + n)).map(drop).every(Boolean);
  return { load, save, groups, free, saveGroup, dropGroup, wipe, clean, today, out };
})();
