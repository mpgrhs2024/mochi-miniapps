/* stages.js: 차례로 푸는 도면 30장. '물건 최소봉투수 볼트종류'이고, 종류는 볼트 번호 차례로 a부터 e까지다.
   최소 봉투 수는 앱의 풀이기와 C로 따로 짠 풀이기가 같은 값을 낸 것만 적었다. */
(function (root) {
  'use strict';
  const BT = root.BT = root.BT || {};
  BT.stages = [
    'sign 2 abab',
    'chair 2 abbaaab',
    'fan 3 ccbabbaa',
    'post 3 bbbcaacac',
    'light 3 ccabcbbaa',
    'nest 3 bcbabcaca',
    'clock 3 aabbaaabccb',
    'cooker 4 cbaabcabcba',
    'radio 4 dcccdcabdaba',
    'boat 5 adccbcaabddb',
    'house 4 bcadacdcdbba',
    'washer 5 cdbbadbacdca',
    'phone 4 dacbbdcaadaca',
    'camera 4 aacbacbbdbcda',
    'rocket 4 aabcabdabdccd',
    'train 4 abcabdbbccacadb',
    'gacha 5 cbcaaadcadbbd',
    'sub 4 dddbacabccbaa',
    'bus 4 badbdcababcdcb',
    'truck 4 aaccabacbbddbd',
    'arcade 5 addcccbaeedbba',
    'robot 5 cbdbdaabbaccd',
    'dino 6 cceabeaddcbba',
    'sewing 5 ccebaceddaabb',
    'copter 6 baeecabdcacdbed',
    'beacon 5 ceebaadacebdcbd',
    'gate 6 dbddacaacbaabcc',
    'piano 6 dbebaccebaedadce',
    'stall 6 bdabbaacedbecdace',
    'turtle 5 edebbaacdcacebda'
  ];
  if (typeof module !== 'undefined') module.exports = BT;
})(typeof window !== 'undefined' ? window : globalThis);
