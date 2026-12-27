/* 심마니 퀴즈: 날짜, 문제 고르기, 답 알아보기, 점수. 화면은 건드리지 않는다. */
const CORE = (() => {
 "use strict";
 const TIERS = ["토끼풀", "냉이", "도라지", "더덕", "산삼"], POINT = { 빈손: 0, 토끼풀: 10, 냉이: 25, 도라지: 45, 더덕: 70, 산삼: 100 };
 const RANK = [[400, "큰심마니"], [300, "심마니"], [200, "약초꾼"], [100, "나물꾼"], [0, "구경꾼"]];

 /* 날짜: 어느 나라에서 열어도 한국 시각으로 센다. clock은 그날 0시부터 센 초이고 자정을 넘기면 86400보다 커진다 */
 const DAY = 86400, korea = () => Date.now() / 1000 + 9 * 3600, text = sec => new Date(sec * 1000).toISOString().slice(0, 10), start = day => Date.parse(day + "T00:00:00Z") / 1000;
 const today = () => text(korea()), move = (day, n) => text(start(day) + n * DAY), clock = day => korea() - start(day);
 const label = day => +day.slice(5, 7) + "월 " + +day.slice(8) + "일";

 /* 산: 2027년 1월 1일이 산 1이다. 정답표 파일을 더하면 저절로 늘어난다 */
 const hills = () => Math.max(...TABLE.map(q => +q.id.slice(1, 3)));
 const hill = (day, n = hills()) => ((start(day) - start("2027-01-01")) / DAY % n + n) % n + 1;
 const find = id => TABLE.find(q => q.id == id);
 const five = day => [1, 2, 3, 4, 5].map(n => "s" + ("0" + hill(day)).slice(-2) + "-" + n);

 /* 답 다듬기 1: NFKC로 합치고 글자와 숫자만 남긴다. 숫자는 한글로 읽는다 (3.1절 → 삼일절) */
 const plain = s => String(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]|[\u119e\u318d]/gu, "").replace(/\d/g, d => "영일이삼사오육칠팔구"[d]).normalize("NFC");
 const code = c => { const n = c.charCodeAt() - 44032; return n >= 0 && n < 11172 ? n : -1; };
 /* 2: 소리가 같아 헷갈리는 ㅐㅒㅔㅖ, ㅙㅚㅞ를 하나로 본다. 한 글자 답은 게와 개처럼 뜻이 갈리니 그대로 둔다 */
 const blend = s => s.replace(/[가-힣]/g, c => { const n = code(c), v = n / 28 % 21 | 0; return String.fromCharCode(44032 + n + 28 * ([1, 3, 5, 7].includes(v) ? 1 - v : v == 10 || v == 15 ? 11 - v : 0)); });
 /* 3: 어느 문제에서나 같은 말로 치는 표기. 앞의 말을 뒤의 말로 바꿔 견준다 */
 const SAME = "오뎅>어묵,계란>달걀,쇠고기>소고기,까스>가스,자장>짜장,찌게>찌개,육계장>육개장,떡뽁이>떡볶이,떡복이>떡볶이,떡볶기>떡볶이,만두국>만둣국,순대국>순댓국,모밀>메밀,케익>케이크,케잌>케이크,도너츠>도넛,도나스>도넛,도너스>도넛,고로케>크로켓,고로께>크로켓,모듬>모둠,소세지>소시지,초콜렛>초콜릿,초컬릿>초콜릿,쪼꼬>초코,쪼코>초코,까르보>카르보,카라멜>캐러멜,마끼아또>마키아토,마끼야또>마키아토,까페>카페,카스테라>카스텔라,낫또>낫토,라테>라떼,쥬스>주스,후라이>프라이,바베큐>바비큐,쭈꾸미>주꾸미,사우르스>사우루스,할매>할머니,할배>할아버지,에어콘>에어컨,렌지>레인지,로보트>로봇,가디건>카디건,티비>텔레비전,티브이>텔레비전,테레비>텔레비전,tv>텔레비전".split(",").map(v => blend(v).split(">"));
 const fold = s => s.length < 2 ? s : SAME.reduce((t, [a, b]) => t.split(a).join(b), blend(s)), clean = s => fold(plain(s));
 const split = s => (s || "").split(",").map(v => v.trim()).filter(Boolean);
 /* 끝말만 같고 뜻은 딴 말. base로 받지 않는다 (해파리는 파리가 아니다) */
 const FAKE = split("해파리,이파리,잔나비,가오리,꽃봉오리,회오리,탐관오리,족제비,수제비,정수리,술고래,와이파이,스파이,캔버스,용의자,오줌싸개,맞장구,물장구,승승장구,바로미터,아폴로,인테리어,눈도장,소화전,얼기설기,아이스크림,파라솔,월드컵,산사태,눈사태,야구팬,독수공방,애간장,마스코트,눈보라,한가위,테니스코트,기저귀케이크").map(clean);
 /* 자음과 모음으로 풀어 딱 하나만 다른가 (바뀜, 빠짐, 더함) */
 const loose = s => [...s].map(c => { const n = code(c); return n < 0 ? c : "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[n / 588 | 0] + String.fromCharCode(12623 + n % 588 / 28) + " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"[n % 28].trim(); }).join("");
 function near(a, b) {
  a = loose(a); b = loose(b);
  if (a.length > b.length) [a, b] = [b, a];
  if (a == b || b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] == b[i]) i++;
  return b.slice(i + 1) == a.slice(a.length == b.length ? i + 1 : i);
 }
 /* 한 등급의 답: [대표 표기, 다른 표기…]. (참치/치즈)김밥은 참치김밥,치즈김밥으로 푼다. end는 표에서 빼고 적은 끝말이고, 끝말이 안 붙는 표기는 마침표로 끝난다 */
 const unfold = s => s.replace(/([^,|()]*)\((.+?)\)([^,|()]*)/g, (m, a, list, b) => list.split("/").map(v => a + v + b).join());
 const names = (q, tier) => split(unfold(q.a[tier])).map(one => one.split("|").map(n => n.endsWith(".") ? n.slice(0, -1) : n + (q.end || "")));
 /* 결과 화면에 보여 줄 산삼. show가 수면 산삼 줄 맨 앞에서 그만큼이다 */
 const shown = q => q.show > 0 ? names(q, "산삼").slice(0, q.show).map(n => n[0]) : split(q.show);
 /* 문제 하나의 찾아보기. drop은 답 끝에서 빼고 쳐도 되는 말이다. 두 글자 이상 남을 때만 (오리온자리 → 오리온) */
 const books = {};
 function book(q) {
  if (books[q.id]) return books[q.id];
  const key = new Map(), no = new Map(), short = [], cut = clean(q.drop || "");
  TIERS.forEach(tier => names(q, tier).forEach(all => {
   const hit = { 답: all[0], 등급: tier };
   all.map(clean).forEach(n => { key.set(n, hit); if (cut && n.endsWith(cut) && n.length > cut.length + 1) short.push([n.slice(0, -cut.length), hit]); });
  }));
  Object.keys(q.no).forEach(k => k.split("|").forEach(n => no.set(clean(n), q.no[k])));
  short.forEach(([n, hit]) => { if (!key.has(n) && !no.has(n)) key.set(n, hit); });
  const [tail, head, base] = [(q.tail || "") + ",입니다,이요,요", q.head, q.base].map(v => split(v).map(clean).sort((a, b) => b.length - a.length));
  return books[q.id] = { key, no, tail, head, base };
 }
 /* 답 알아보기. used는 이미 캔 답, mine은 직접 인정한 답, asked는 이 문제에서 이미 되물었는지
  돌려주는 결: 빈칸, 맞음, 캔자리, 아님(이유), 혹시, 없음 */
 function judge(q, input, used, mine, asked) {
  const b = book(q), word = plain(input), full = fold(word), forms = [full, word];
  if (!word) return { 결: "빈칸" };
  /* tail과 head: 앞뒤에 붙어 있으면 떼고도 찾아보는 말 (강남역 → 강남, 눈이요 → 눈) */
  b.tail.forEach(t => [full, word].forEach(w => { if (w.length > t.length && w.endsWith(t)) forms.push(w.slice(0, -t.length)); }));
  b.head.forEach(t => forms.slice().forEach(w => { if (w.length > t.length && w.startsWith(t)) forms.push(w.slice(t.length)); }));
  const done = h => ({ 결: used.includes(h.답) ? "캔자리" : "맞음", 답: h.답, 등급: h.등급 });
  const right = forms.find(w => b.key.has(w)), own = mine.find(a => forms.includes(clean(a))), wrong = forms.find(w => b.no.has(w));
  if (right) return done(b.key.get(right));
  if (own) return done({ 답: own, 등급: "도라지" });
  if (wrong) return { 결: "아님", 이유: b.no.get(wrong) };
  /* base: 앞에 다른 말이 붙어도 그 답으로 보는 말 (엔진덮개 → 덮개) */
  const root = b.base.find(t => forms.every(w => !FAKE.includes(w)) && forms.some(w => w.length > t.length && w.endsWith(t)));
  if (root) return done(b.key.get(root));
  /* 같은 답의 두 표기를 이어 쓴 것 (태조 이성계) */
  for (let i = 1; i < full.length; i++) { const h = b.key.get(full.slice(0, i)); if (h && h == b.key.get(full.slice(i))) return done(h); }
  const found = new Set();
  if (!asked) forms.forEach(w => { if (w.length > 1) b.key.forEach((hit, k) => { if (near(w, k)) found.add(hit); }); });
  if (found.size != 1) return { 결: "없음" };
  const r = done([...found][0]);
  return r.결 == "맞음" ? { ...r, 결: "혹시" } : r;
 }
 const rank = sum => RANK.find(r => sum >= r[0])[1], rare = tier => TIERS.indexOf(tier);

 return { TIERS, POINT, LIMIT: 30, today, move, clock, label, hill, hills, find, five, clean, shown, names, judge, rank, rare };
})();
