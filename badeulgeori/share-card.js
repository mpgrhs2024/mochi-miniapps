'use strict';
// 받을거리와 응모통장이 똑같이 쓰는 공유 카드 (1080×1350 PNG)
// 숫자와 정해 둔 말만 받는다. 공고, 이벤트, 상표, 사람 이름을 넣는 칸은 일부러 만들지 않았다. 저장하거나 보내지도 않는다
// 쓰는 법: ShareCard.png(ShareCard.year({ entered: 124, decided: 86, wins: 4, amount: 48000, date: '2026-12-31' }))
const ShareCard = (() => {
  const LOOK = {
    badeul: { name: '받을거리', bg: '#8BF0C8', ink: '#0F1E26', sub: '#405860', stamp: '#0A5C41', note: '심사와 조건에 따라 달라져요.\n정부나 공공기관이 만든 앱이 아니에요.' },
    eungmo: { name: '응모통장', bg: '#FF8A75', ink: '#12212E', sub: '#465B6C', stamp: '#BF3527', note: '제세공과금을 빼기 전 금액이에요.\n당첨을 보장하는 앱이 아니에요.' },
  };
  const FONT = 'Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const whole = v => Math.max(0, Math.round(Number(v) || 0));
  const comma = v => whole(v).toLocaleString('ko-KR'), count = v => comma(v) + '건', won = v => comma(v) + '원';
  const man = v => { const n = whole(v), rest = n % 1e4; return n < 1e4 ? won(n) : `${comma((n - rest) / 1e4)}만${rest ? ' ' + comma(rest) : ''} 원`; };
  const korean = d => { const [y, m, dd] = String(d).split('-').map(Number); return `${y}년 ${m}월${dd ? ` ${dd}일` : ''}`; };

  // ───────── 칭호: 50, 100, 500, 1,000건 ─────────
  const TIERS = [[50, '새내기', '통장 첫 장을\n채웠어요.'], [100, '단골', '이 정도면\n단골이죠.'], [500, '고수', '이제 고르는 눈이\n생겼어요.'], [1000, '장인', '천 번을\n채웠어요.']];
  function tierOf(total) { // 265 → { level: 2, at: 100, name: '단골', next: 500, left: 235 }
    const n = whole(total), level = TIERS.filter(([at]) => n >= at).length, [at = 0, name = '', say = ''] = TIERS[level - 1] ?? [], next = TIERS[level]?.[0] ?? null;
    return { level, at, name, say, next, left: next === null ? 0 : next - n };
  }
  const newTier = (before, after) => tierOf(after).level > tierOf(before).level ? tierOf(after) : null; // 방금 넘긴 칭호. 없으면 null
  const cardYear = today => { const y = +today.slice(0, 4), md = today.slice(5); return md >= '12-20' ? y : md <= '01-10' ? y - 1 : null; }; // 12월 20일부터 1월 10일까지만 연말 결산을 권한다
  const stampOf = total => { const t = tierOf(total); return t.level ? { top: comma(t.at) + '건', big: t.name, level: t.level } : { top: '첫 도장까지', big: count(t.left), level: 0 }; };

  // ───────── 카드 네 가지: 숫자를 받아 카드에 적을 말로 바꾼다 ─────────
  const base = (app, kind, v) => ({ app, name: LOOK[app].name, kind, date: korean(v.date), sample: !!v.sample, note: LOOK[app].note });
  function receipt(v) { // 받을거리 영수증
    const hide = !!v.hide || !whole(v.expected), when = v.nearest == null ? (v.todo ? '상시 모집' : '모두 신청함') : v.nearest <= 0 ? '오늘' : `D-${v.nearest}`, last = ['가장 빠른 마감', when];
    return { ...base('badeul', '영수증', v), label: hide ? '내 조건으로 골라 보니' : '받을 수 있는 예상 금액', big: hide ? (whole(v.eligible) ? `신청 후보 ${count(v.eligible)}` : `진행 중 ${count(v.doing)}`) : `최대 ${man(v.expected)}`,
      rows: hide ? [['조건을 더 볼 지원', count(v.check)], ['겹쳐서 뺀 지원', count(v.cutCount)], last]
        : [[`금액이 나온 지원 ${count(v.count)}`, man(v.gross)], v.cutCount ? [`겹쳐서 뺀 지원 ${count(v.cutCount)}`, `−${man(v.cut)}`] : ['겹쳐서 뺀 지원', '없어요'], last],
      line: v.cutCount ? '겹치는 지원은\n하나만 셌어요.' : v.nearest != null && v.nearest <= 3 ? '3일 안에 마감되는\n지원이 있어요.' : v.received && !hide ? `${man(v.received)}은\n벌써 받았어요.` : v.todo ? '급한 것부터\n하나씩 넣어 볼게요.' : '이제 결과만\n기다리면 돼요.',
      stamp: { top: '', big: '예상', level: 2 } };
  }
  function year(v) { // 응모통장 결산표. year를 주면 그 해, 없으면 지금까지. total은 칭호를 정하는 누적 건수
    const total = whole(v.total ?? v.entered), t = tierOf(total), wins = whole(v.wins), decided = whole(v.decided);
    return { ...base('eungmo', '결산표', v), label: !v.year ? '지금까지 넣은 응모' : String(v.date).startsWith(v.year) ? '올해 넣은 응모' : `${v.year}년에 넣은 응모`, big: count(v.entered),
      rows: [['결과가 나온 응모', count(decided)], ['당첨', count(wins) + (wins && decided >= 10 ? `, ${+(wins / decided * 100).toFixed(1)}%` : '')], ['받은 혜택', won(v.amount)]],
      line: v.milestone && t.level ? t.say : !whole(v.entered) ? '첫 응모를\n기다리고 있어요.' : !wins ? `아직 0건이에요.\n그래도 ${comma(v.entered)}번 넣었어요.` : t.next ? `${t.level ? '다음' : '첫'} 도장까지\n${count(t.left)} 남았어요.` : '도장을 모두\n모았어요.',
      stamp: stampOf(total) };
  }
  const PRIZE = { coupon: '모바일 쿠폰', parcel: '택배 선물', point: '포인트', cash: '현금', visit: '방문 체험' };
  const NTH = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  function win(v) { // 당첨 영수증. entered와 wins는 이번 것까지 더한 수. waited는 응모한 날부터 당첨을 안 날까지
    const wins = Math.max(1, whole(v.wins));
    return { ...base('eungmo', '당첨 영수증', { ...v, date: String(v.date).slice(0, 7) }), label: '이번에 받은 것', big: PRIZE[v.kind] ?? '선물', // 날짜는 달까지만 적는다
      rows: [['금액', v.amount == null ? '확인 전' : won(v.amount)], ['기다린 날', v.waited == null ? '기록 없음' : whole(v.waited) ? `${comma(v.waited)}일` : '당일'], ['지금까지 당첨', `${comma(wins)}번`]],
      line: `${comma(v.entered)}번 넣어서\n${NTH[wins - 1] ? NTH[wins - 1] + ' 번째' : comma(wins) + '번째'}예요.`, stamp: { top: '', big: '당첨', level: 2 } };
  }
  function goal(v) { // 도전 기록. 연재 글에 붙이는 카드
    const t = tierOf(v.entered), left = Math.max(0, whole(v.goal) - whole(v.entered));
    return { ...base('eungmo', `${count(v.goal)} 도전`, v), label: '지금까지 넣은 응모', big: count(v.entered), rows: [['목표', count(v.goal)], ['남은 응모', count(left)], ['다음 도장까지', t.next ? count(t.left) : '다 모았어요']],
      line: left ? `${count(v.goal)}까지\n기록해 볼게요.` : '목표를\n채웠어요.', stamp: stampOf(v.entered), note: '당첨을 보장하는 앱이 아니에요.' };
  }

  // ───────── 그리기 ─────────
  function drawStamp(x, cx, cy, r, color, { top, big, level }) { // level 0은 아직 없음, 1 테 하나, 2 테 둘, 3 속 채움, 4 톱니
    x.save(); x.translate(cx, cy); x.rotate(-0.2); x.strokeStyle = x.fillStyle = color;
    const ring = (rad, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, rad, 0, Math.PI * 2); x.stroke(); };
    if (level >= 4) {
      x.beginPath();
      for (let i = 0; i <= 48; i++) { const a = Math.PI * i / 24, q = r * (i % 2 ? .93 : 1.05); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      x.closePath(); x.fill();
    } else if (level === 3) { x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill(); }
    else { if (!level) x.setLineDash([r * .16, r * .12]); ring(r * .97, r * .06); x.setLineDash([]); }
    if (level >= 3) x.strokeStyle = x.fillStyle = '#FFFFFF';
    if (level >= 2) ring(r * .84, r * .025);
    const put = (s, size, weight, y) => { x.font = `${weight} ${size}px ${FONT}`; x.fillText(s, 0, y, r * 1.56); };
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    put(big, r * (big.length > 2 ? .42 : .56), 800, top ? r * .33 : r * .2);
    if (top) put(top, r * .27, 700, -r * .3);
    x.restore();
  }
  function draw(cv, d) {
    const c = LOOK[d.app], L = 148, R = 932;
    cv.width = 1080; cv.height = 1350;
    const x = cv.getContext('2d');
    const text = (s, px, py, size, weight, color, { align = 'left', space = -0.01, max = R - L } = {}) => { // 자리보다 길면 글자를 줄인다
      x.textAlign = align; x.fillStyle = color;
      do { x.font = `${weight} ${size}px ${FONT}`; if ('letterSpacing' in x) x.letterSpacing = size * space + 'px'; } while (x.measureText(s).width > max && --size > 18);
      x.fillText(s, px, py);
      return x.measureText(s).width;
    };
    const rule = (y, w, dash = []) => { x.strokeStyle = dash.length ? c.sub : c.ink; x.lineWidth = w; x.setLineDash(dash); x.beginPath(); x.moveTo(L, y); x.lineTo(R, y); x.stroke(); x.setLineDash([]); };
    x.fillStyle = c.bg; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = '#FFFFFF'; x.beginPath(); // 종이: 위는 둥글고 아래는 뜯긴 모양
    x.moveTo(84, 124); x.arcTo(84, 84, 124, 84, 40); x.lineTo(956, 84); x.arcTo(996, 84, 996, 124, 40); x.lineTo(996, 1156);
    for (let i = 0; i < 24; i++) x.arc(977 - i * 38, 1156, 13, 0, Math.PI, true);
    x.lineTo(84, 1156); x.closePath(); x.fill();
    text(d.name, L, 184, 54, 800, c.ink, { max: 380 }); text(d.kind, R, 184, 42, 700, c.ink, { align: 'right', max: 380 });
    text(d.date, L, 238, 32, 500, c.sub, { max: 560 });
    if (d.sample) text('예시', R, 238, 32, 700, c.stamp, { align: 'right' });
    rule(276, 5);
    text(d.label, L, 356, 40, 600, c.sub);
    text(d.big, L - 5, 492, 148, 800, c.ink, { space: -0.03, max: (R - L) * 1.01 });
    d.rows.forEach(([a, b], i) => { const y = 604 + i * 82, w = text(b, R, y, 46, 700, c.ink, { align: 'right', max: 460 }); text(a, L, y, 40, 500, c.sub, { max: R - L - w - 28 }); });
    rule(822, 3, [10, 10]);
    d.line.split('\n').forEach((s, i) => text(s, L, 914 + i * 62, 48, 700, c.ink, { max: 530 }));
    drawStamp(x, 806, 942, 104, c.stamp, d.stamp);
    d.note.split('\n').forEach((s, i) => text(s, L, 1062 + i * 42, 30, 500, c.sub));
    text(`피클 미니앱 ‘${d.name}’`, 540, 1250, 46, 800, c.ink, { align: 'center', max: 912 });
    text('큰돈은 받을거리, 잔돈은 응모통장', 540, 1306, 34, 600, c.ink, { align: 'center', max: 912 });
  }
  const png = d => { const cv = document.createElement('canvas'); draw(cv, d); return cv.toDataURL('image/png'); };
  const alt = d => [`${d.name} ${d.kind}`, `${d.label} ${d.big}`, ...d.rows.map(r => r.join(' ')), d.line.replace('\n', ' ')].join('. '); // 화면을 읽어 주는 기능이 쓰는 설명
  const fonts = () => Promise.all([500, 600, 700, 800].map(w => document.fonts?.load(`${w} 40px Pretendard`, '가1'))).catch(() => {}); // 글꼴이 늦게 와도 카드가 그 글꼴로 나오게 기다린다
  return { receipt, year, win, goal, draw, png, alt, fonts, tierOf, newTier, cardYear };
})();
