'use strict';
// 셔터 열어 (10/14) 몰래 입찰의 낱말 암호. 서버가 없어서 창고 번호와 값을 낱말에 담아 친구에게 보낸다.
// 낱말 64개, 하나가 6bit다. 도전장은 네 낱말(24bit), 답장은 다섯 낱말(30bit)이다.
SH.WORDS = '딱지 팽이 구슬 제기 연탄 난로 요강 맷돌 항아리 재봉틀 선풍기 삐삐 전축 라디오 카메라 도시락 보자기 저금통 크레파스 붕어빵 슬러시 오락기 로봇 만화책 축구공 책가방 운동화 고무신 손전등 자전거 기타 피아노 바둑판 장기판 우표 동전 신문 달력 족자 시계 거울 부채 우산 모자 장갑 목도리 단추 바늘 가위 주전자 놋그릇 숟가락 다리미 돗자리 사다리 망치 열쇠 자물쇠 금고 인형 고양이 참새 개구리 호박'.split(' ');
// 적을 수 있는 값 106가지. 0은 안 산다는 뜻이다
SH.PRICES = [0]; for (let v = 1000; v < 10000; v += 1000) SH.PRICES.push(v);
for (const u of [10000, 100000, 1000000]) for (let k = 10; k < 100; k += k < 20 ? 1 : k < 40 ? 2 : 5) SH.PRICES.push(k * u / 10);
SH.duelStorage = n => SH.makeStorage(SH.hash(n, 777), 'mih'[n % 3]);

// 숫자를 섞어 두 자리만 바뀌어도 낱말이 모두 달라지게 한다. 거꾸로 푸는 수는 미리 셈한다
const MIX = 0x2C1B3C6D, BACK = (() => { let x = MIX; for (let i = 0; i < 5; i++) x = Math.imul(x, 2 - Math.imul(MIX, x) | 0); return x; })();
const pack = (n, words) => { const top = 2 ** (words * 6), m = top - 1; let x = (Math.imul(n, MIX) ^ 0x15A4E35) & m; x = (x ^ x >>> 11) & m; const out = []; for (let i = 0; i < words; i++) { out.unshift(SH.WORDS[x & 63]); x >>>= 6; } return out; };
const unpack = list => { const m = 2 ** (list.length * 6) - 1; let x = 0; for (const w of list) x = x << 6 | SH.WORDS.indexOf(w); let y = x; for (let i = 0; i < 4; i++) y = x ^ y >>> 11; return Math.imul((y ^ 0x15A4E35) & m, BACK) & m; };
const proof = (n, a, b) => SH.hash(SH.hash(n, a + 1), b + 7);

SH.dare = (n, a) => pack((n << 14 | a << 7 | proof(n, a, 200) & 127) >>> 0, 4); // 창고 번호 10bit, 값 7bit, 검사 7bit
SH.reply = (n, a, b) => pack((n << 20 | a << 13 | b << 6 | proof(n, a, b) & 63) >>> 0, 5); // 번호 10, 친구 값 7, 내 값 7, 검사 6
// 붙여 넣은 글에서 아는 낱말만 골라 읽는다. "암호"가 있으면 마지막 "암호" 뒤만 본다
SH.readWords = text => {
  const cut = String(text).slice(0, 2000), from = cut.lastIndexOf('암호'), s = from >= 0 ? cut.slice(from + 2) : cut, found = [];
  for (let i = 0; i < s.length;) { let hit = ''; for (const w of SH.WORDS) if (w.length > hit.length && s.startsWith(w, i)) hit = w; if (hit) { found.push(hit); i += hit.length; } else i++; }
  if (found.length !== 4 && found.length !== 5) return { 못읽음: found.length };
  const x = unpack(found), four = found.length === 4, n = four ? x >>> 14 : x >>> 20, a = four ? x >>> 7 & 127 : x >>> 13 & 127, b = four ? -1 : x >>> 6 & 127;
  if (a >= SH.PRICES.length || b >= SH.PRICES.length || (x & (four ? 127 : 63)) !== (proof(n, a, four ? 200 : b) & (four ? 127 : 63))) return { 틀림: true };
  return { n, a, b, 답장: !four };
};
// 많이 적은 사람이 산다. 산 사람이 남기면 이기고, 손해면 진다. 1은 a가, -1은 b가, 0은 비김
SH.judge = (st, a, b) => { const A = SH.PRICES[a], B = SH.PRICES[b]; if (A === B) return { 이긴쪽: 0, 산쪽: 0, 이익: 0 }; const side = A > B ? 1 : -1, gain = st.total - Math.max(A, B); return { 산쪽: side, 이익: gain, 이긴쪽: gain > 0 ? side : gain < 0 ? -side : 0 }; };
