'use strict';
// 한 탕 한 마리 (7/14) 기록 이야기. 판과 내 기록을 짧은 두 문장으로 바꾸고, 받은 문장에서 다시 기록을 읽는다.
// 서버가 없어서 친구에게 보낼 수 있는 것은 글뿐이다. 낱말의 순서를 바꾸면 이미 보낸 이야기가 다른 기록이 되니 바꾸지 않는다.
HT.story = (() => {
  const list = text => text.split(',').map(x => x.trim());
  const WORDS = [
    list(`새벽에, 아침부터, 점심 먹고, 낮잠 자다가, 해 질 녘에, 저녁 전에, 한밤중에, 눈 오는 날, 비 오는 날, 안개 낀 날, 월급날, 월요일부터, 주말마다, 생일에, 방학 첫날, 이사하는 날,
      소풍 전날, 김장하는 날, 장날에, 첫눈 올 때, 보름달 아래, 별 보다가, 목욕하다 말고, 양치하다가, 졸다가, 길을 잃고, 배가 불러서, 심심해서, 부끄러워서, 신이 나서, 깜짝 놀라, 아무도 모르게,
      보란 듯이, 뜬금없이, 하필이면, 어쩌다 보니, 눈을 감고, 콧노래 부르며, 휘파람 불며, 까치발로, 맨발로, 한 발로 서서, 거꾸로 누워, 줄을 서서, 숨을 참고, 하품하며, 재채기하다가, 춤추다가,
      노래하다가, 책 읽다가, 편지 쓰다가, 눈사람 만들다가, 설거지하다가, 빨래 널다가, 청소하다가, 숨바꼭질하다가, 달리기하다가, 낚시하다가, 산책하다가, 기차 타고, 자전거 타고, 썰매 타고, 우산 쓰고, 이불 덮고`),
    list(`졸린, 통통한, 수줍은, 배고픈, 용감한, 느긋한, 꼼꼼한, 엉뚱한, 뽀송한, 눅눅한, 심각한, 우아한, 씩씩한, 다정한, 새침한, 고독한,
      유명한, 수상한, 부지런한, 게으른, 배부른, 키 큰, 키 작은, 털 많은, 수염 난, 볼이 빨간, 눈이 동그란, 목소리 큰, 발이 넓은, 손이 큰, 귀가 얇은, 입이 무거운,
      길 잃은, 잠 깬, 꿈꾸는, 춤추는, 노래하는, 웃는, 삐친, 토라진, 들뜬, 지친, 개운한, 따끈한, 보들보들한, 말랑한, 동글동글한, 반짝이는,
      향기로운, 촉촉한, 이웃집, 앞집, 건너편, 옆 동네, 처음 온, 단골, 막내, 맏이, 초보, 은퇴한, 전설의, 비밀스러운, 평범한, 완벽한`),
    list(`바가지를, 식혜를, 양머리를, 삶은 달걀을, 수건을, 비누를, 샴푸를, 때수건을, 칫솔을, 슬리퍼를, 고무신을, 양말을, 목도리를, 장갑을, 잠옷을, 모자를,
      안경을, 부채를, 우산을, 열쇠를, 지갑을, 달력을, 시계를, 거울을, 빗자루를, 대야를, 물총을, 튜브를, 고무 오리를, 종이배를, 방패연을, 팽이를,
      풍선을, 바람개비를, 비눗방울을, 조약돌을, 솔방울을, 도토리를, 단풍잎을, 눈덩이를, 고드름을, 유자를, 군고구마를, 찐빵을, 호떡을, 붕어빵을, 떡국을, 만두를,
      김밥을, 수박을, 미역을, 조개를, 물고기를, 기타를, 피리를, 장구를, 호루라기를, 베개를, 이불을, 방석을, 의자를, 사다리를, 보물 지도를, 주전자를`),
    list(`굴뚝 위에서, 매점 앞에서, 신발장 옆에서, 탕 속에서, 냉탕에서, 온탕에서, 노천탕에서, 찜질방에서, 불가마에서, 탈의실에서, 평상 위에서, 마루 밑에서, 다락방에서, 지붕 위에서, 장독대에서, 우물가에서,
      대문 앞에서, 골목길에서, 시장에서, 빵집에서, 문방구에서, 분식집에서, 세탁소에서, 이발소에서, 우체국에서, 도서관에서, 박물관에서, 운동장에서, 놀이터에서, 체육관에서, 수영장에서, 버스에서,
      지하철에서, 기차역에서, 공항에서, 등대에서, 바닷가에서, 강가에서, 폭포 밑에서, 징검다리에서, 다리 밑에서, 산꼭대기에서, 대나무 숲에서, 소나무 뒤에서, 동굴에서, 들판에서, 논두렁에서, 과수원에서,
      텃밭에서, 비닐하우스에서, 연못에서, 얼음판에서, 눈밭에서, 구름 위에서, 달나라에서, 꿈속에서, 엘리베이터에서, 계단에서, 옥상에서, 베란다에서, 부엌에서, 냉장고 앞에서, 이불 속에서, 거울 앞에서`),
    list(`잃어버렸다, 찾아냈다, 자랑했다, 숨겼다, 베고 잤다, 끌어안았다, 머리에 얹었다, 세 번 접었다, 돌돌 말았다, 반으로 나눴다, 거꾸로 들었다, 높이 던졌다, 살살 굴렸다, 깨끗이 씻었다, 말끔히 닦았다, 몰래 바꿨다,
      선물했다, 빌려줬다, 돌려줬다, 주문했다, 포장했다, 배달했다, 팔았다, 샀다, 떨어뜨렸다, 주웠다, 발로 밀었다, 구경했다, 그렸다, 사진으로 남겼다, 칭찬했다, 혼냈다,
      달랬다, 간지럽혔다, 친구라고 불렀다, 쓰다듬었다, 재웠다, 깨웠다, 녹였다, 얼렸다, 말렸다, 데웠다, 식혔다, 저울에 달았다, 줄 세웠다, 높이 쌓았다, 무너뜨렸다, 조립했다,
      고쳤다, 망가뜨렸다, 색칠했다, 포기했다, 사랑했다, 의심했다, 기다렸다, 따라갔다, 놓아줬다, 응원했다, 연구했다, 발명했다, 수집했다, 물에 띄웠다, 등에 업었다, 끝까지 지켰다`),
  ];
  const HALF = 0x3FFFFFFF, STAGE = 1900, NAME = '수달이';
  // 30비트 수를 잘 섞는다. 기록이 조금만 달라도 이야기가 완전히 달라진다
  const stir = (x, k) => { x = Math.imul(x ^ x >>> 15, 0x2C1B3C6D + k * 2 | 1); x = Math.imul(x ^ x >>> 12, 0x297A2D39); return (x ^ x >>> 15) & HALF; };

  // no는 판 번호, sec는 걸린 초, hints는 귀띔(3은 세 번 이상), marks는 수달이 앉은 때를 전체의 15분의 몇으로 적은 것 일곱 개
  const lock = ({ no, sec, hints, marks }) => {
    const low = marks.reduce((s, m) => s * 16 + m, 0);                              // 28비트
    const high = no * 16384 + sec * 4 + hints, sum = stir(high ^ stir(low, 5), 7) & 127; // 25비트, 확인용 7비트
    let a = high * 32 + (sum >> 2), b = low * 4 + (sum & 3);                        // 30비트씩 둘
    for (let k = 1; k <= 4; k++) [a, b] = [b, a ^ stir(b, k)];
    return [a, b];
  };
  const open = (a, b) => {
    for (let k = 4; k >= 1; k--) [a, b] = [b ^ stir(a, k), a];
    const high = Math.floor(a / 32), low = Math.floor(b / 4), sum = (a % 32) * 4 + b % 4;
    if ((stir(high ^ stir(low, 5), 7) & 127) !== sum) return null;
    const marks = [24, 20, 16, 12, 8, 4, 0].map(s => low >> s & 15);
    return { no: Math.floor(high / 16384), sec: high >> 2 & 4095, hints: high & 3, marks };
  };

  // run: { day: '2026-12-24' } 또는 { stage: 0 }에 sec, hints, times(수달마다 앉은 초)를 더한 것
  const write = run => {
    const sec = Math.min(4095, Math.max(1, Math.floor(run.sec))), times = run.times.slice().sort((x, y) => x - y).slice(0, -1);
    const marks = Array.from({ length: 7 }, (_, i) => i < times.length ? Math.min(15, Math.round(times[i] / run.sec * 15)) : 15);
    const parts = lock({ no: run.day ? HT.dayNo(run.day) : STAGE + run.stage, sec, hints: Math.min(3, run.hints), marks });
    return parts.map(v => { const w = [24, 18, 12, 6, 0].map((s, i) => WORDS[i][v >> s & 63]); return `${w[0]} ${w[1]} ${NAME} ${w[2]} ${w[3]} ${w[4]}.`; }).join(' ');
  };

  const bare = text => text.replace(/[^가-힣]/g, ''), BARE = WORDS.map(words => words.map(bare));
  // 글자만 남긴 글에서 at번째부터 한 문장을 읽는다
  const sentence = (text, at) => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const k = BARE[i].findIndex(w => text.startsWith(w, at));
      if (k < 0) return null;
      v = v * 64 + k; at += BARE[i][k].length;
      if (i === 1) { if (!text.startsWith(NAME, at)) return null; at += NAME.length; }
    }
    return { v, at };
  };
  // 받은 글 전체에서 이야기를 찾는다. 앞뒤에 다른 말이 있어도 된다
  const read = pasted => {
    const text = bare(String(pasted)).slice(0, 6000);
    for (let i = 0; i < text.length; i++) {
      const one = sentence(text, i), two = one && sentence(text, one.at), run = two && open(one.v, two.v);
      if (!run) continue;
      const day = run.no < STAGE ? HT.dateOf(run.no) : '', stage = day ? -1 : run.no - STAGE;
      if (stage >= HT.STAGES.length || !run.sec) continue;
      const n = (day ? HT.dayBoard(day) : HT.board(HT.STAGES[stage])).n;
      if (run.marks.some((m, i) => i && m < run.marks[i - 1] || i >= n - 1 && m !== 15)) continue;
      return { day, stage, sec: run.sec, hints: run.hints, times: [...run.marks.slice(0, n - 1), 15].map(m => run.sec * m / 15) };
    }
    return null;
  };
  return { write, read, lock, open, WORDS };
})();
