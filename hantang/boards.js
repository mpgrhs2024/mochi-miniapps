'use strict';
// 한 탕 한 마리 (2/14) 판 자료와 날짜. 판 하나는 글자를 왼쪽 위부터 한 줄씩 이어 적은 것이다.
// 글자가 같은 칸은 같은 탕이다: y 유자탕, n 냉탕, j 장미탕, s 쑥탕, m 우유탕, c 숯탕, l 라벤더탕, h 황토탕
// 모든 판은 답이 하나이고, logic.js의 추론만으로 끝까지 풀린다. (만들 때 시험했다)

// 처음 하는 사람을 위한 판 셋. 한 판에 한 가지만 가르친다
HT.LESSONS = [
  'jnnnnjnnnncymmmccmmmcccmm',
  'yychhmmchhmmhhhmmlllmmlll',
  'mmcyymmyyymmyyymmsnnmssnn',
];
// 단계 60판. 열 판이 온천 하나다
HT.STAGES = [
  'yyyllyyymmyyymmnnsmmnnmmm',
  'yyyssyyynncyynnmmnnnmmnnn',
  'syyyysyyyymmcyymmmmnmmmmn',
  'cmmmmmmmmmyyynnyyynnyyyss',
  'hnyyynnyyynnyyynnmccnnmcc',
  'jnnmmnnnmmnnnmmyyymmyyycc',
  'yynnnjyynnnnyynnnnyyshhhyyshhhymmhhh',
  'yymmmmyymmmmyymmmsyyynnncyynnncjjnnn',
  'llmyyyllyyyyjjyyyyjjjnncjjjcccjjjccc',
  'cccjnnncccynnnccyynnnccyynnncyyyynsmyyyyssmmmllss',
  'ccjnnnyyjnnnyyynnnyymmmmyymmmmyyssmm',
  'yyllmmyyymmmyyymmmyyymmhssssshssssnn',
  'syyyyysyyyyymmycccmmccccnnncccnnnjjc',
  'cjjjjjcjjjjjnnyyyynnyyyynnsmyynnsmmy',
  'yyyyyysyyyyysnnccmnnnhhmnnnhhhnnhhhh',
  'yyyynnyyysnnyyysnnymmmnncccccjcccccj',
  'hhhhnnhhhhnsmmccysmmccyymmmyyymmmyyy',
  'jjccccjjccccjnncccnnyymmnnyymmnnssmm',
  'nnnnjjnnnnyyssnnyyhmmnyyhmmmyymmmmyy',
  'llllyyysllllyyyyllnnnyynhnnnnnnnhnnnnnnnhmnnnccnmmmmmcjjmmmmmcjj',
  'ssnnnnmmnnnnmmnnnjmyycjjccccjjccccjj',
  'nnssmmnnnmmmyyymmmyyymmmyyycccyyccjj',
  'jjnncccnnnncccnnnncccynnmmccyssshhhssshhhhsshhhhh',
  'mmmyyssmmmnnssmmmnsssmhhhlllcchhlllcchhlllcchhlll',
  'llsmmnnllssnnnllyynnnlljynnnjjjjnncjjjjcccjjjjccc',
  'mmmnnnnmmmnnjjmmmmyyjsmmmcccshhhccchhhhccchhhhccc',
  'ssssllyssssyyysssyyyynnnyyyyjjnmmmmccmmmmmcccmmmm',
  'sssssssssjshhhssjnhhhyyynhhhyyyymmlyyyllllyyyllll',
  'mmmcjyymmmcjyymmmcyyymmnnnsshhnnnsshhhhssshhhhsss',
  'nnnjjjjjnnyyjjjjnyyyjjjjssyycjylsmyyyyylmmyyyyylmmmyyyhhmmmmmhhh',
  'jjnnnnnjccnnnnyyyynnhyyyymhhyyyymhhssssshhsssssss',
  'nnnnyyycnnnnyychhnnyyhhhnnyyhhhllyyhhhlmmyhhssmmm',
  'hmmllllhmmllllmmmllllmmssyyjmnnnnyjmnnnnjjnnnnnjj',
  'mmyyyyymmmyyyymmmyyycmmmnncchmmnnjjhlnnnjjlljjjjj',
  'mmmmmllmmmmlllsmmmlllsyymlllsyynnjjyyyjjjjyyccjjj',
  'jjjccmmjjjnnmmjjjnsshjjnnhhhnnnnhhhyyynhhhyyynhhh',
  'mhhhsssmhhhsssmmmhsssmmmnnyymmmyyyylmmyyyjllyyyyj',
  'yysmmmmyyssmmmynnnmmmjjjcmmhjjjcchhjjjccccjjjcccc',
  'yyyyyssyyyymmnyjjnnnnjjjnnnnjjjnnnhccccchhcccccch',
  'jjjlllhhjjyyyyhhjyyynnnncyysnnnncyyssnnncyyynnnnccyyyynnccmmmnnn',
  'hhhhhhhsshhhhhsssncccsssncccsssyyycsmmyyyysmmyyjj',
  'mmmnnnlmmmhlllmmmhlllmmmllllccmyylyjjyyyyyjjyyyyy',
  'mmmyyjjmmcccjjmmcnnjjhhhnnjjhhhhnllhhhllllhhhllll',
  'jjnnmsssjjnnmssscccmmsssccmmmssshhmmmmsshhmmmyyyhhllmyyyhhlllyyy',
  'jjyyyynnjllmmmnnlllmmmnnllmmmmnncccmmsshccchmhhhccchhhhhccchhhhh',
  'sssmmmhhsssmmmhnssmmmmlnyyyyyylncccyyynncccjjnnncccjjjnncccjjjnn',
  'jlnnnnnnjlnnnnnsllhnnnnshhhcyyyshhhcymmmccccymmmccccymmmccccmmmm',
  'ssnnnnnchsnnnnnchnnnnnyclllllyyclllllyymlllyyyymljjyyymmjjjyyymm',
  'smmmmmccsmmmmmcchhmmmycchmmyyycynnnyyyyynnnnyyyynnnnjjlynnnnjjll',
  'jlyyssssllysssssllymmsssllmmmmmnlmmmmmmnhmmmmmmchhhhcccchhhhcccc',
  'jjnccccmjlnccccmylnnnnmmynnnnnmmynnnnsmmyyyyssmmyyyyshmmyyyyshmm',
  'lnnjcccclnnjjccchhnnnccchhnnnyychhhnnnnnhhhssssshhhssssshmmmssss',
  'nnnnnjjlnssnnnllsssnnnlysssnyyyysssmyyyysssmmccchhhhhccchhhhhccc',
  'jjnnnnccjjjnnncmjjnnnnmmjjnnnmmmyyyysmmmyyyssmmmyyyyshhmyyyyllll',
  'slllljjjsllllyynsllllnnnslhhhnnnmmhhhnnnmmhhhncnmmhhhcccmmmhcccc',
  'njjjccccnjjjccchnjjyccchnllyymmmnnlyyysmnnlyssssnnnsssssnnnsssss',
  'ssssllllsssyylllsssyyyylssnnnlllssnnnnnhjjjjcchhjjjjjchhjjjjjcmm',
  'jjymmmmmccymmmmmccyymmmsyyynnmmsyyynnhhsylllnnnsllllnnnnlllllnnn',
  'nnnmccccnnnmccccnnmmcccchnmmyycchhmyyyyjssmyyyjjssyyyyjlssssyyjl',
  'sssmmmmsssymmmsssymmmnyyyyymncyyylmncyjyllncjjjll',
];
// 특별한 날에는 탕 하나가 그림 모양이 된다. day는 달-날이고, 해마다 날짜가 바뀌는 날은 해까지 적는다
HT.SPECIAL = [
  { day: '12-24', title: '크리스마스 전날', map: 'nnnnnnccnnnjjjccnnnjjjccllsjjjcclljjjjccljjjjjyyhjjjjmyyhhhmmmyy' },
  { day: '12-25', title: '크리스마스', map: 'ccccjnnncccssnnncccssnnnyyssssnnmyssssnnmssssssnlllsshhnlllllhhh' },
  { day: '12-31', title: '한 해의 마지막 날', map: 'hhccmmmmhhcyymmmhhyyyymmhnyyyymmnnyyyysmjyyyyyyljjjyyllljjjjllll' },
  { day: '01-01', title: '새해 첫날', map: 'mmmcccccmmmyycccmmyyyyccsyyyyyyjnyyyyyyjnnyyyyllnnnyyhllnnnnhhll' },
  { day: '02-14', title: '밸런타인데이', map: 'shhhllyysjjhljjysjjjjjjynjjjjjjynnjjjjccnnnjjcccmmccccccmmcccccc' },
  { day: '03-14', title: '화이트데이', map: 'hhhmsssshhhssssshjhsssjnljjjjjjnljjjjjjnljccccjcyyccccccyccccccc' },
  { day: '04-05', title: '식목일', map: 'cchhhhmmcsshhssmyssshssnyyssssjnyllsjjjnlllsjjjjlllsjjjjlllljjjj' },
  { day: '05-05', title: '어린이날', map: 'jjjjccccjjjyycccjjyyyyccnyyyyyymssyyyylmsssyyllmssssylhhssssyyhh' },
  { day: '05-08', title: '어버이날', map: 'hhssyyyyhjsjjyjlhjjjjjjlcjjjjjjlccjjjjllnnnjjlllnnnjllllnnnjjllm' },
  { day: '10-09', title: '한글날', map: 'yyyymmmmyynnnnnhyyyyysnhjynnnnnhjjnllllhjjnnnnnhjjjjjcccjjjjjccc' },
  { day: '10-31', title: '핼러윈', map: 'nnnsyyyynnnhyyyynnnhyyyynhhhhhhyjhhhhhhljhhhhhhljjhhhhmljjjcccmm' },
  { day: '2027-05-26', title: '세계 수달의 날', map: 'jjjjccmmjhjhhchmjhjhhchljhhhhhhlnhhhhhhynnhhhhyynnssyyyynnssyyyy' },
  { day: '2028-05-31', title: '세계 수달의 날', map: 'njjjjjjjnhjhhchjnhjhhchjmhhhhhhjmhhhhhhlmmhhhhllmmssyyllmmssyyll' },
  { day: '2027-02-07', title: '설날', map: 'hhhsslllhjjsjjllnnjjjlllnjjjjjjlmjjjjjjymjjjjjjymmmmmcyymmmmmyyy' },
  { day: '2028-01-27', title: '설날', map: 'lnnnyyyyljjnjjyylljjjyyysjjjjjjysjjjjjjysjjjjjjmshhhhhcmshhhhhcc' },
  { day: '2027-09-15', title: '추석', map: 'cccccmmhcccyymmmnnyyyymmnyyyyyymnyyyyyysjjyyyyssjjlyysssjjlllsss' },
  { day: '2028-10-03', title: '추석', map: 'jjjjccccjjjyycccjjyyyyccnyyyyyyhnyyyyyyhnsyyyyllsssyymllsssssmml' },
];
HT.PLACES = [
  { name: '동네 목욕탕', scene: 'town' }, { name: '산골 온천', scene: 'mount' }, { name: '눈꽃 온천', scene: 'snow' },
  { name: '대숲 온천', scene: 'bamboo' }, { name: '바닷가 온천', scene: 'sea' }, { name: '구름 온천', scene: 'cloud' },
];

// 글자로 적은 판을 풀 수 있는 모양으로 바꾼다
HT.board = text => {
  const tubs = [...new Set(text)], map = [...text].map(x => tubs.indexOf(x)), n = tubs.length;
  return { n, map, tubs, text };
};
// 물 온도. 쉬운 판은 36도, 어려운 추론이 많을수록 45도에 가까워진다. 한 번 잰 판은 다시 재지 않는다
const WARM = new Map();
HT.warmth = board => {
  if (!WARM.has(board.text)) WARM.set(board.text, 36 + Math.round(9 * (1 - Math.exp((board.n - HT.heat(HT.walk(board))) / 24))));
  return WARM.get(board.text);
};

// 날짜는 언제나 한국 시각이다. 2026년 12월 21일 월요일이 0번째 날
const DAY = 86400000, pad = x => String(x).padStart(2, '0');
HT.dayNo = date => { const [y, m, d] = date.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 11, 21)) / DAY); };
HT.dateOf = no => { const t = new Date(Date.UTC(2026, 11, 21) + no * DAY); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
HT.today = () => { const t = new Date(new Date().getTime() + 9 * 3600000); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
HT.dayText = date => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
HT.weekday = date => '월화수목금토일'[((HT.dayNo(date) % 7) + 7) % 7];

// 그날의 판. 특별한 날이 아니면 월요일부터 일요일까지 물이 점점 뜨거워진다. 364일 뒤에 한 바퀴 돈다
HT.dayBoard = date => {
  const special = HT.SPECIAL.find(x => x.day === date || x.day === date.slice(5));
  const no = HT.dayNo(date), size = HT.DAYS.length;
  return { ...HT.board(special ? special.map : HT.DAYS[((no % size) + size) % size]), title: special ? special.title : '' };
};
