'use strict'; // 30초 퀵 진단과 지금 급한 것 하나. sheets.js 다음에 읽는다
// ════════ 지금 급한 것 하나: 마감이 지나면 저절로 다음 것으로 바뀌고, 다 지나면 사라진다 ════════
const SEASON={ // 한국장학재단 첫 화면(www.kosaf.go.kr)에서 확인한 날짜. 다음 학기에는 이 표만 바꾼다
 who:'student_univ',seenOn:'2026-12-24',url:'https://www.kosaf.go.kr',
 steps:[{due:'2027-01-07',time:'18:00',title:'국가장학금 1차 신청',note:'신청한 뒤 가구원 동의까지 마쳐야 심사를 받아요.'},{due:'2027-01-14',time:'18:00',title:'국가장학금 서류와 가구원 동의',note:'1차에 신청한 사람만 해당돼요.'}],
};
function season(status){
 const step=[].concat(status??[]).includes(SEASON.who)&&SEASON.steps.find(x=>x.due>day()||(x.due===day()&&clock()<x.time));
 if(!step)return'';
 const weekday=new Date(step.due+'T12:00:00+09:00').toLocaleDateString('ko-KR',{weekday:'long',timeZone:TZ});
 return card(`<div class="row">${badge(dLabel(step.due),0)}<b class="title grow">${step.title}</b></div>${aux(`${monthDay(step.due)} ${weekday} 오후 ${step.time.slice(0,2)-12}시까지<br>${step.note}`)}
${cap(`${monthDay(SEASON.seenOn)}에 한국장학재단에서 확인한 날짜예요.`)}${btns(btn('공식 사이트 열기','ask-open',{url:SEASON.url,site:1}))}`,'lift');
}

// ════════ 30초 퀵 진단: 세 번만 고르면 급한 것 하나와 먼저 볼 곳 세 곳이 나온다. 버튼을 누르기 전에는 저장하지 않는다 ════════
const QUICK_JOB={student_univ:'대학생',job_seeker:'취업 준비 중',worker:'직장인',freelancer:'프리랜서',founder_pre:'창업 준비 중',founder:'사업 중',parent:'학부모·육아 중',etc:'그 밖에'};
const QUICK=[
 {k:'age',q:'나이대를 골라 주세요',note:'생년월일은 묻지 않아요.',foot:'누르면 바로 다음으로 넘어가요.',opts:{'15-18':'18세 이하','19-24':'19~24세','25-29':'25~29세','30-34':'30~34세','35-39':'35~39세','40+':'40세 이상'}},
 {k:'job',q:'지금 어떤 상황인가요?',note:'가장 가까운 것 하나만 골라 주세요.',foot:'소득과 직장 이름은 묻지 않아요.',opts:QUICK_JOB},
 {k:'sido',q:'어디에 살고 있나요?',note:'시·도까지만 물어요. 건너뛰어도 돼요.',foot:'시·군·구와 주소는 묻지 않아요.',opts:Object.fromEntries(SIDO.map(s=>[s,s])),cls:'four'},
];
const quickSay=()=>{const{age,job,sido}=form.quick;return[`만 ${QUICK[0].opts[age]}`,QUICK_JOB[job],sido].filter(x=>x&&x!==QUICK_JOB.etc);};
const quickCond=()=>{ // 내 조건에 넣을 수 있는 답만 옮긴다. '40세 이상'과 '그 밖에'는 어느 칸인지 알 수 없어 비워 둔다
 const{age,job,sido}=form.quick;
 return{...(own(BANDS,age)&&{ageBand:age}),...(job!=='etc'&&{status:[job]}),...(sido&&{sido})};
};
SHEETS.quick=()=>{
 const{step=0,job}=form.quick,x=QUICK[step];
 if(x)return['30초 퀵 진단',`<div class="steps" role="img" aria-label="세 가지 중 ${step+1}번째">${QUICK.map((_,i)=>`<i class="${i<=step?'on':''}"></i>`).join('')}<b>${step+1}/${QUICK.length}</b></div>
<h3 class="ask-q">${x.q}</h3>${aux(x.note)}${choices(x.opts,null,'quick-pick',{k:x.k},'large '+(x.cls??''))}
${x.k==='sido'?btn('건너뛰기','quick-pick',{k:'sido',val:''},'wide'):''}<div class="row between">${step?btn('이전','quick-back',{},'text'):'<span></span>'}${cap(x.foot)}</div>`];
 return[job==='etc'?'이것부터 보세요':`${QUICK_JOB[job]}${job==='freelancer'?'라면':job==='student_univ'||job==='worker'?'이면':'이라면'} 이것부터 보세요`,`${season(job)}
${part('먼저 볼 곳 3곳',firstChannels(quickCond(),3).map(ch=>tap('line','ask-open',{url:ch.url,site:1},two(ch.name,ch.why)+icon('chev','s'))).join(''))}
${aux(`${esc(quickSay().join(', '))} 조건으로 찾아요.`,'gap')}${btns(btn('피클에게 지원금 찾아 달라고 하기','quick-ask',{},'primary wide'),btn('이 답으로 내 조건 채우기','quick-fill',{},'wide'))}
${cap('버튼을 누르기 전에는 고른 답을 저장하지 않아요.')}<div class="row center">${btn('다시 고르기','quick-again',{},'text')}</div>`];
};
PREPARE.quick=()=>{form.quick={};};

let quickAt=0;
const QUICK_ACTIONS={
 'quick-pick':({k,val})=>{ // 빠르게 두 번 누르면 다음 질문까지 눌리지 않게 0.3초 쉰다
  if(performance.now()-quickAt<300)return;
  quickAt=performance.now();
  Object.assign(form.quick,{[k]:val,step:(form.quick.step??0)+1});
  drawSheet(true);
 },
 'quick-back':()=>{form.quick.step--;drawSheet(true);},
 'quick-again':()=>{form.quick={};drawSheet(true);},
 'quick-ask':()=>{ // 피클이 읽을 답을 적고, 내 조건이 아직 없으면 고른 답으로 시작한다
  if(!canWrite())return;
  const done=save('bf:quick',{'방금 고른 답':quickSay().join(', '),'적을 곳':'bf:p:','적는 법':'assistant-guide의 새 공고 형식'});
  if(!done.ok)return toast(WHY[done.why]??'저장하지 못했어요');
  if(state.sample)state=load();
  if(!state.cond&&Object.keys(quickCond()).length&&!commit({'bf:cond':quickCond()}))return;
  openSheet('ask',{kind:'quick'});
 },
 'quick-fill':()=>{
  const picked=quickCond();
  openSheet('cond',{},true);
  if(form.cond.birthYear)delete picked.ageBand; // 태어난 해를 이미 적었으면 나이대는 필요 없다
  if(picked.sido&&picked.sido!==form.cond.sido)form.cond.sigungu='';
  Object.assign(form.cond,picked,{quick:true,dirty:true});
  drawSheet(true);
 },
};
