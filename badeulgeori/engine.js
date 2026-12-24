'use strict';
// 받을거리: 지원금, 장학금, 환급금을 한곳에 적고 받을 금액을 계산하는 장부
// 바깥 통신이 없고, 기록은 localStorage의 bf: 이름에만 저장한다. 이름, 연락처, 계좌번호는 받지도 저장하지도 않는다.
// ───────── 예시 데이터: 모두 가상이고, 화면에만 쓰며 저장하지 않는다 ─────────
// 날짜는 오늘에서 며칠 뒤(음수는 전), birthYear는 올해에서 몇 년 전인지를 숫자로 적는다
const oneOf=(f,...v)=>({f,v}),ages=(min,max)=>({f:'age',min,max});
const SAMPLE_COND={birthYear:-22,gender:'none',sido:'가온도',sigungu:'한빛시',status:['student_univ','job_seeker'],housing:'alone_rent',homeless:'yes',separateHousehold:'yes',at:-30};
const SAMPLE_CHECKS={
 gov24:{status:'done',found:'yes',lastCheckedAt:-20,resultSummary:'새로 확인할 혜택 2건'},
 hometax:{status:'done',found:'no',lastCheckedAt:-200,resultSummary:'찾아갈 환급금 없음'},
 bokjiro:{status:'later',tries:1,snoozeUntil:7},
 applyhome:{status:'done',found:'no',lastCheckedAt:-12,resultSummary:'지역 모집 공고 없음'},
 kosaf:{status:'done',found:'yes',lastCheckedAt:-40,resultSummary:'신청 기간 확인'},
 work24:{status:'done',found:'yes',lastCheckedAt:-25,resultSummary:'훈련 과정 신청 가능'},
};
const SEED_COLUMNS=['title','org','cat','form','effort','amount','period','checkedAt','rules','docs']; // 그 뒤는 날짜 등 나머지 칸과 내 진행(u)
const SEED={
 s01:['한빛시 청년 월세 지원','한빛시청','house','monthly','docs',{type:'monthly_term',value:200000,months:12},'open',-2,
  [ages(19,34),oneOf('region','가온도 한빛시'),oneOf('homeless','yes'),oneOf('separateHousehold','yes'),oneOf('housing','alone_rent')],
  ['임대차계약서','주민등록등본','월세 이체 내역','소득금액증명'],{openOn:-10,due:5,dueTime:'18:00',conflictGroup:'rent'},{save:true}],
 s02:['가온도 청년 주거비 지원','가온도청','house','cash','docs',{type:'fixed_once',value:1000000},'open',-6,
  [ages(19,39),oneOf('region','가온도'),oneOf('homeless','yes')],['임대차계약서','주민등록등본'],{openOn:-20,due:18,conflictGroup:'rent'}],
 s03:['대학생 생활비 장학금','예시장학재단','edu','cash','docs',{type:'fixed_once',value:1000000},'open',-4,
  [oneOf('status','student_univ','student_grad'),{f:'self',k:'gpa',q:'직전 학기 평점이 3.0 이상인가요?'}],['재학증명서','성적증명서','자기소개서','통장 사본'],
  {openOn:-14,due:2},{stage:'ready',docs:['재학증명서','성적증명서'],a:{gpa:'yes'}}],
 s04:['성적우수 등록금 장학금','예시장학재단','edu','cash','docs',{type:'variable',note:'등록금 전액~일부'},'open',-25,
  [oneOf('status','student_univ')],['성적증명서'],{openOn:-40,due:-8},{stage:'applied',docs:['성적증명서'],appliedOn:-9,resultOn:9}],
 s05:['구직활동 지원금','가온도 일자리센터','job','monthly','auth',{type:'monthly_term',value:300000,months:3},'always',-11,
  [ages(18,34),oneOf('status','job_seeker'),oneOf('incomeBracket','b0','b50','b100')],['구직등록확인증'],{verifyChannel:'work24'}],
 s06:['자격증 응시료 지원','가온도청','job','voucher','easy',{type:'max_cap',value:300000},'fcfs',-3,[ages(19,39),oneOf('region','가온도')],['응시 확인서']],
 s07:['청년 목돈 저축 기여금','예시금융진흥원','asset','monthly','auth',{type:'monthly_term',value:20000,months:24},'upcoming',-9,[ages(19,34)],[],{openOn:24},{save:true}],
 s08:['가온 청년 기숙사 입주','가온도 주거센터','house','goods','visit',{type:'non_cash',note:'주변 시세의 절반 수준'},'open',-3,
  [ages(19,34),{any:[oneOf('status','student_univ'),oneOf('status','job_seeker')]},oneOf('incomeBracket','b0','b50','b100')],['주민등록등본','재학증명서'],{openOn:-3,due:16}],
 s09:['청년 문화 패스','예시문화재단','life','voucher','easy',{type:'fixed_once',value:150000},'open',-100,
  [{f:'birthYear',min:-23,max:-19}],[],{openOn:-120,due:-60},{stage:'done',got:150000,appliedOn:-118,renewOn:40}],
 s10:['시험·증명서 수수료 감면','한빛시청','refund','tax','easy',{type:'discount_tax',value:60000},'always',-72,[oneOf('region','가온도 한빛시'),{not:oneOf('status','founder')}],[]],
 s11:['의료비 초과금 환급','예시건강보험','refund','refund','auth',{type:'variable',note:'조회해야 알 수 있어요'},'always',-15,[{f:'check',v:'nhis'}],[],{verifyChannel:'nhis'}],
 s12:['예비창업 시제품 지원','예시창업센터','biz','cash','docs',{type:'max_cap',value:3000000},'open',-5,[oneOf('status','founder_pre'),oneOf('hasBusinessReg','no')],['사업계획서'],{openOn:-5,due:14}],
 s13:['한빛시 청년 교통비 지원','한빛시청','life','monthly','easy',{type:'monthly_term',value:30000,months:12},'open',-140,
  [ages(19,34),oneOf('region','가온도 한빛시')],[],{openOn:-170,due:-140},{stage:'won',appliedOn:-150,paid:4,got:120000,payOn:0}],
 s14:['겨울방학 단기 연수 지원금','예시교류재단','edu','cash','docs',{type:'fixed_once',value:500000},'open',0,
  [oneOf('status','student_univ')],['재학증명서','연수 계획서'],{openOn:-1,due:11,confirmed:false,by:'assistant'}],
 s15:['1인 가구 안심 물품 지원','한빛시청','care','goods','visit',{type:'non_cash',note:'문 열림 센서 등 물품'},'always',-8,
  [oneOf('region','가온도 한빛시'),{any:[oneOf('housing','alone_rent'),oneOf('housing','alone_jeonse')]}],['신분증'],{evidence:null}],
 s16:['지역 인재 장학금','가온도청','edu','cash','docs',{type:'fixed_once',value:1000000},'open',-30,
  [oneOf('region','가온도'),oneOf('status','student_univ')],['재학증명서','주민등록등본'],{openOn:-45,due:-12},{stage:'review',docs:['재학증명서','주민등록등본'],appliedOn:-14,resultOn:3}],
};
// ───────── 날짜와 id: 마감은 한국 시각이라 기기 시간대를 쓰지 않는다 ─────────
const TZ='Asia/Seoul';
const DAY=new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}),TIME=new Intl.DateTimeFormat('sv-SE',{timeZone:TZ,hour:'2-digit',minute:'2-digit'});
const korDay=d=>DAY.format(new Date(d)); // 2026-12-22
const day=(n=0)=>{const d=new Date();d.setUTCDate(d.getUTCDate()+n);return korDay(d);};
const thisYear=()=>+day().slice(0,4);
const clock=()=>TIME.format(new Date()); // 18:00
const stamp=()=>new Date().toISOString();
const dday=(date,t=day())=>Math.round((Date.parse(date)-Date.parse(t))/864e5);
const isoDay=ms=>new Date(ms).toISOString().slice(0,10);
const addDays=(date,n)=>isoDay(Date.parse(date)+n*864e5);
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s));
const DATES=['openOn','due','checkedAt','appliedOn','resultOn','askOn','payOn','renewOn','lastCheckedAt','snoozeUntil'];
const nextMonth=(date,payDay)=>{ // 31일은 다음 달 말일로 맞춘다
 const y=+date.slice(0,4),m=+date.slice(5,7),last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 return isoDay(Date.UTC(y,m,Math.min(payDay||+date.slice(8),last)));
};
const newId=()=>{ // 261222-kpztr
 const tail=Array.from({length:5},()=>'bcdfghjkmnpqrstvwxyz'[Math.floor(Math.random()*20)]).join('');
 return day().slice(2).replaceAll('-','')+'-'+tail;
};

// ───────── 조건 목록: 질문, 저장 검사, 화면이 이 표 하나를 쓴다. sens 2는 나중에, 3은 공고 안에서만 묻는다 ─────────
const YN={yes:'예',no:'아니요',unknown:'모름'};
const SIDO=['서울','부산','대구','인천','대전','울산','세종','경기','강원','충북','충남','전북','전남광주','경북','경남','제주'];
const BANDS={'15-18':[15,18],'19-24':[19,24],'25-29':[25,29],'30-34':[30,34],'35-39':[35,39],'40-49':[40,49],'50-64':[50,64],'65+':[65,120]};
const COND={
 birthYear:{name:'태어난 해',type:'year',q:'몇 년에 태어났나요?'},
 ageBand:{name:'나이대',type:'band',q:'나이대만 고를게요'},
 gender:{name:'성별',q:'성별을 골라 주세요',opts:{female:'여성',male:'남성',none:'선택 안 함'}},
 sido:{name:'시·도',type:'sido',q:'어느 시·도에 사나요?'},
 sigungu:{name:'시·군·구',type:'sigungu',q:'시·군·구는 어디인가요?'},
 status:{name:'지금 상황',multi:true,q:'지금 상황을 모두 골라 주세요',opts:{student_univ:'대학생',student_grad:'대학원생',job_seeker:'취업 준비',worker:'직장인',freelancer:'프리랜서',founder_pre:'예비창업',founder:'사업 중',parent:'육아 중',senior:'어르신',etc:'해당 없음'}},
 housing:{name:'사는 형태',q:'지금 어디에 사나요?',opts:{alone_rent:'혼자 월세',alone_jeonse:'혼자 전세',with_parents:'부모님 집',dorm:'기숙사',own:'내 집',unknown:'그 밖에·모름'}},
 homeless:{name:'무주택',q:'본인 이름으로 된 집이 있나요?',opts:{yes:'없어요',no:'있어요',unknown:'모름'},say:['본인 집이 없음','본인 집이 있음']},
 rentRange:{name:'월세 구간',q:'한 달 월세가 얼마인가요?',opts:{r0:'월세가 아니에요',r30:'30만 원 이하',r60:'30만~60만 원',r61:'60만 원 초과',unknown:'모름'}},
 separateHousehold:{name:'세대 분리',q:'주민등록이 부모님과 따로 되어 있나요?',opts:YN,say:['부모님과 세대가 분리됨','부모님과 같은 세대']},
 incomeBracket:{name:'소득 구간',sens:2,order:'가구 소득 ',q:'가구 소득이 어느 구간인가요?',opts:{b0:'기초·차상위',b50:'중위 50% 이하',b100:'중위 100% 이하',b150:'중위 150% 이하',b151:'중위 150% 초과',unknown:'모름'}},
 hasHousingAccount:{name:'청약통장',q:'청약통장이 있나요?',opts:YN,say:['청약통장 있음','청약통장 없음']},
 military:{name:'병역',sens:2,q:'병역은 어떤 상태인가요?',opts:{done:'마쳤어요',serving:'복무 중',notyet:'아직이에요',na:'해당 없음',unknown:'모름'}},
 isSmeWorker:{name:'중소기업 재직',q:'중소·벤처기업에 다니나요?',opts:YN,say:['중소·벤처기업 재직','중소·벤처기업 재직이 아님']},
 hasBusinessReg:{name:'사업자등록',q:'사업자등록이 있나요?',opts:YN,say:['사업자등록 있음','사업자등록 없음']},
 studentAidBand:{name:'학자금 지원구간',sens:2,order:'학자금 ',q:'학자금 지원구간이 어디인가요?',opts:{a0:'기초·차상위',a3:'가 구간 (예전 1~3)',a6:'나 구간 (예전 4~6)',a8:'다 구간 (예전 7~8)',a9:'라 구간 (예전 9)',a10:'마 구간 (예전 10)',unknown:'모름'}},
 hasCar:{name:'자동차',q:'본인 이름으로 된 자동차가 있나요?',opts:YN,say:['자동차 있음','자동차 없음']},
 specialHousehold:{name:'가구 유형',sens:3,multi:true,q:'이 공고의 가구 조건에 해당하나요?',opts:{disabled:'장애인',veteran:'국가유공자',single:'한부모',multi:'다자녀',none:'해당 없음'}},
};
const BASIC=Object.keys(COND).slice(0,7),EXTRA=Object.keys(COND).slice(7,-1); // 조건 입력 시트의 일곱 칸, 내 조건에서 답하는 열 칸
const sensOf=k=>COND[k].sens??1;

// ───────── 조회처: cycle은 다시 볼 주기(일), for가 있으면 그 상황인 사람에게만 권한다 ─────────
const CHANNELS=[
 {id:'gov24',name:'정부24 혜택알리미',url:'https://plus.gov.kr',cycle:90,
  why:'여러 기관의 공공서비스를 한 번에 볼 수 있어요',gain:'내 자격 정보로 찾은 공공서비스 목록',todo:'로그인 1회'},
 {id:'hometax',name:'홈택스',url:'https://www.hometax.go.kr',cycle:180,
  why:'찾아가지 않은 환급금은 로그인해야 보여요',gain:'국세 환급금과 장려금 대상 여부',todo:'간편인증 1회'},
 {id:'nhis',name:'국민건강보험공단',url:'https://www.nhis.or.kr',cycle:365,
  why:'의료비 초과금은 조회해야 대상인지 알 수 있어요',gain:'돌려받을 금액이 있는지, 검진 대상인지',todo:'간편인증 1회'},
 {id:'bokjiro',name:'복지로',url:'https://www.bokjiro.go.kr',cycle:90,min:5,
  why:'중앙과 지자체 복지서비스가 모여 있어요',gain:'조건에 맞는 복지서비스와 신청 방법',todo:'서비스 찾기에서 조건 고르기'},
 {id:'applyhome',name:'청약홈·LH',url:'https://www.applyhome.co.kr',cycle:30,
  why:'모집 공고가 수시로 올라와요',gain:'우리 지역 청약과 공공임대 모집 공고',todo:'공고 목록 보기'},
 {id:'kosaf',name:'한국장학재단·학교',url:'https://www.kosaf.go.kr',cycle:180,for:['student_univ','student_grad','parent'],
  why:'국가장학금은 신청 기간이 정해져 있어요',gain:'신청 기간과 내 학자금 지원구간',todo:'기간 확인, 지원구간은 로그인 1회'},
 {id:'work24',name:'고용24',url:'https://www.work24.go.kr',cycle:90,for:['job_seeker','worker','freelancer','parent'],
  why:'취업 지원과 훈련 과정이 모여 있어요',gain:'국민내일배움카드, 취업지원, 실업급여 안내',todo:'훈련 과정 찾기, 신청은 로그인 1회'},
 {id:'kstartup',name:'K-Startup',url:'https://www.k-startup.go.kr',cycle:90,for:['founder_pre','founder','freelancer'],
  why:'창업 지원 공고가 기간을 정해 올라와요',gain:'지금 모집 중인 창업 지원 사업',todo:'공고 목록 보기'},
];
const channelOf=id=>CHANNELS.find(c=>c.id===id);
const DOC_FROM={
 주민등록등본:'정부24',주민등록초본:'정부24',소득금액증명:'홈택스',사업자등록증명:'홈택스',건강보험:'국민건강보험공단',
 가족관계증명:'전자가족관계등록시스템',재학증명:'학교 포털',성적증명:'학교 포털',졸업증명:'학교 포털',
 구직등록:'고용24',임대차계약:'계약할 때 받은 계약서',통장:'은행 앱',
};
const docFrom=name=>Object.entries(DOC_FROM).find(([k])=>name.replaceAll(' ','').includes(k))?.[1]??'';

// ───────── 개인정보 막기: 번호와 이메일 모양의 글자는 저장하지 않는다 ─────────
const PII=[/\d{6}[- ]?\d{7}/,/(^|\D)0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}(\D|$)/,/[^\s@]+@[^\s@]+\.[a-z]{2,}/i,/\d{2,6}-\d{2,6}-\d{2,7}/,/\d{10,}/];
const hasPII=s=>PII.some(r=>r.test(String(s).replace(/\d{4}-\d{2}-\d{2}/g,'')));
const texts=o=>Object.entries(o).flatMap(([k,v])=>['evidence','at'].includes(k)?[]:v&&typeof v==='object'?texts(v):[v]);
const own=(o,k)=>Object.hasOwn(o,k);
const isRecord=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const FITS={
 year:v=>Number.isInteger(v)&&v>=1920&&v<=thisYear(),band:v=>own(BANDS,v),sido:v=>SIDO.includes(v),
 sigungu:v=>/^[가-힣]{1,5}[시군구]( [가-힣]{1,4}구)?$/.test(v),
};
function cleanCond(raw={}){ // 표에 있는 조건과 보기만 남긴다
 const out={};
 for(const[k,d]of Object.entries(COND)){
  const v=raw[k];
  if(v==null)continue;
  if(d.multi){const a=[].concat(v).filter(x=>own(d.opts,x));if(a.length)out[k]=a;}
  else if(d.type?FITS[d.type](v):own(d.opts,v))out[k]=v;
 }
 if(raw.skip)out.skip=Object.fromEntries(Object.entries(raw.skip).filter(([k,v])=>own(COND,k)&&isDate(v)));
 if(raw.at)out.at=raw.at;
 return out;
}

// ───────── 저장소: 기록 하나에 key 하나. 앱을 열 때는 읽기만 한다 ─────────
const VERSION=1;
const KEY=/^bf:(?:[pu]:[a-z0-9-]{3,24}|draft:(?:cond|p:[a-z0-9-]{3,24})|check:[a-z0-9]{3,12}|cond|set:ui|meta|ask|quick)$/;
const allKeys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k?.startsWith('bf:'));
const parse=raw=>{try{return JSON.parse(raw);}catch{return null;}};
function save(key,obj){
 const body=key==='bf:cond'?cleanCond(obj):obj;
 if(!KEY.test(key))return{ok:false,why:'key'};
 if(/:s\d\d$/.test(key))return{ok:false,why:'sample'}; // 예시 공고(s01~s16)는 어떤 경우에도 쓰지 않는다
 if(texts(body).some(hasPII))return{ok:false,why:'pii'};
 if(/\d{13}/.test(body.evidence??''))return{ok:false,why:'url'};
 try{localStorage.setItem(key,JSON.stringify({...body,at:stamp()}));return{ok:true};}
 catch{return{ok:false,why:'full'};}
}
const patch=(key,change)=>save(key,{...parse(localStorage.getItem(key)),...change}); // 다른 기기가 바꾼 칸을 지키려고 쓰기 직전에 다시 읽는다
function slot(s,key){ // 기록이 상태의 어느 칸인지: 'bf:u:261222-kpztr' → [s.u, '261222-kpztr']
 const[,kind,...rest]=key.split(':');
 return['cond','meta','ask','quick'].includes(kind)?[s,kind]:kind==='set'?[s,'ui']:[s[kind],rest.join(':')];
}
function fixDates(v,isDraft){ // 뒤에 시각이 붙은 날짜는 잘라 쓰고, 날짜가 아니면 비운다. 제안이면 그 칸을 뺀다
 for(const k of DATES)if(v[k]!=null){
  const d=String(v[k]).slice(0,10);
  if(isDate(d))v[k]=d;else if(isDraft)delete v[k];else v[k]=null;
 }
}
function readNotice(v,id,x){ // 모양이 틀린 칸은 비우고, 그래도 판별할 수 없으면 오류를 낸다
 if(typeof v.title!=='string')throw 0;
 const p={...v,id,rules:Array.isArray(v.rules)?v.rules:null,docs:[].concat(v.docs??[]).map(String)};
 evaluateMatch(p,{},x);
 amountLabel(p);p.rules?.map(ruleLabel);
 return p;
}
function readDraft(v){ // 제안도 화면에 보이기 전에 모양을 본다
 if(v.rules!=null&&!Array.isArray(v.rules))delete v.rules;
 amountLabel({amount:v.amount});
 v.rules?.map(ruleLabel);
 return v;
}
function load(){
 const s={p:{},u:{},draft:{},check:{},cond:null,ui:{},meta:{},broken:[]},x={c:{},t:day(),now:clock()};
 for(const key of allKeys()){
  const raw=localStorage.getItem(key),v=parse(raw);
  try{
   if(!KEY.test(key)||!isRecord(v))throw 0;
   fixDates(v,key.startsWith('bf:draft'));
   const[box,name]=slot(s,key);
   box[name]=key.startsWith('bf:p:')?readNotice(v,name,x):key==='bf:cond'?cleanCond(v):key==='bf:draft:cond'?{...cleanCond(v),by:v.by}:key.startsWith('bf:draft')?readDraft(v):v;
  }catch{s.broken.push({key,raw});} // 버리지 않고 '읽지 못한 기록'으로 보여 준다
 }
 return s;
}
function withChange(s,changes){ // 저장하지 않고 상태만 바꿔 본다: 예시 화면과 미리보기가 쓴다
 const next=structuredClone(s);
 for(const[key,change]of Object.entries(changes)){
  const[box,name]=slot(next,key);
  if(change)box[name]={...box[name],...change};else delete box[name];
 }
 return next;
}
const scanPII=()=>allKeys().filter(k=>{ // 번호나 이메일 모양이 든 기록의 이름
 const raw=localStorage.getItem(k),v=parse(raw);
 return v?texts(v).some(hasPII):hasPII(raw);
});

// ───────── 자격 판별: 충족, 미충족, 미확인 ─────────
const M='matched',F='failed',U='unknown';
const flip={[M]:F,[F]:M,[U]:U};
const every=r=>r.includes(F)?F:r.includes(U)?U:M;
const some=r=>r.includes(M)?M:r.includes(U)?U:F;
const inRange=([lo,hi],min=0,max=9999)=>lo>=min&&hi<=max?M:hi<min||lo>max?F:U;
function ageRange(c,t){ // 생일을 모르므로 만 나이는 두 값 가운데 하나다
 const y=+t.slice(0,4);
 if(c.birthYear)return[y-c.birthYear-(t.endsWith('12-31')?0:1),y-c.birthYear];
 return c.ageBand?BANDS[c.ageBand]:null;
}
function regionMatch(list,c){ // 앞에서부터 같은 데까지 견준다: 시도 → 시군구 → 일반구
 const me=[c.sido,...(c.sigungu??'').split(' ')].filter(Boolean);
 return some([].concat(list).map(r=>{
  if(r==='전국')return M;
  const want=r.split(' '),n=Math.min(want.length,me.length);
  if(want.slice(0,n).some((w,i)=>w!==me[i]))return F;
  return want.length<=me.length?M:U;
 }));
}
function evalLeaf(rule,{c,a={},checks={},t}){
 const out=(res,key)=>({res,need:res===U?[key]:[]});
 if(!isRecord(rule))return out(U,'rules');
 const mine=(k,want=['yes'])=>!a[k]||a[k]===U?U:want.includes(a[k])?M:F; // 이 공고에서만 쓰는 답
 switch(rule.f){
  case'age':{
   const r=ageRange(c,rule.on??t);
   if(!r)return out(U,'birthYear');
   const base=inRange(r,rule.min,rule.max);
   if(base===M)return out(M);
   const mil=rule.mil&&base===F&&inRange(r,rule.min,rule.max+rule.mil)!==F; // 병역 기간만큼 상한을 늘리는 공고
   if(mil&&(!c.military||c.military===U))return out(U,'military');
   return base===U||(mil&&c.military==='done')?out(mine('age'),'self:age'):out(F);
  }
  case'birthYear':{
   const y=+t.slice(0,4),b=BANDS[c.ageBand];
   const r=c.birthYear?[c.birthYear,c.birthYear]:b?[y-b[1]-1,y-b[0]]:null;
   return out(r?inRange(r,rule.min,rule.max):U,'birthYear');
  }
  case'region':return out(regionMatch(rule.v,c),c.sido?'sigungu':'sido');
  case'check':{ // 조회처에서 확인한 결과는 주기 안에서만 믿는다
   const rec=checks[rule.v],ch=channelOf(rule.v);
   const live=rec?.lastCheckedAt&&ch&&dday(t,rec.lastCheckedAt)<ch.cycle;
   return out(!live||!rec.found?U:rec.found==='yes'?M:F,'check:'+rule.v);
  }
  case'self':return out(mine(rule.k,rule.v),'self:'+rule.k);
  case'specialHousehold':{
   if(a.special)return out(mine('special'),'self:special');
   const s=c.specialHousehold;
   return out(!s?U:[].concat(rule.v).some(v=>s.includes(v))?M:F,'self:special');
  }
  default:{
   if(!own(COND,rule.f)||!Array.isArray(rule.v))return out(U,'rules'); // 모르는 조건은 통과시키지 않는다
   const v=c[rule.f];
   return out(v==null||v===U||v==='none'?U:[].concat(v).some(k=>rule.v.includes(k))?M:F,rule.f);
  }
 }
}
function evalRule(rule,x){
 const kids=rule?.all??rule?.any??(rule?.not?[rule.not]:null);
 if(!Array.isArray(kids))return evalLeaf(rule,x);
 const r=kids.map(k=>evalRule(k,x)),res=r.map(k=>k.res);
 const v=rule.not?flip[res[0]]:rule.all?every(res):some(res);
 return{res:v,need:v===U?[...new Set(r.flatMap(k=>k.need))]:[]};
}
function timing(p,t=day(),now=clock()){ // open, always, fcfs, upcoming, closed
 if(p.period==='closed'||(p.due&&(p.due<t||(p.due===t&&p.dueTime&&now>p.dueTime))))return'closed';
 if(p.openOn>t||(p.period==='upcoming'&&!p.openOn))return'upcoming';
 return p.period==='upcoming'?'open':p.period??(p.due?'open':'always');
}
function evaluateMatch(p,u={},x){
 const when=timing(p,x.t,x.now),known=Array.isArray(p.rules); // 조건을 아직 못 읽은 공고는 통과시키지 않는다
 const rows=known?p.rules.map(rule=>({rule,...evalRule(rule,{...x,a:u.a})})):[];
 const res=u.ok?(u.ok==='yes'?M:F):known?every(rows.map(r=>r.res)):U; // 직접 확인한 답이 먼저다
 const hold=x.held?.[p.conflictGroup],blocked=hold&&hold.id!==p.id?hold:null; // 같은 목적의 지원을 지금 받는 중
 const status=when==='closed'?'closed':blocked||res===F?'ineligible':res===U?'check_needed':when==='upcoming'?'upcoming':'eligible';
 const need=res!==U?[]:known?[...new Set(rows.flatMap(r=>r.need))]:['rules'];
 return{status,timing:when,need,rows,blocked};
}
function freshness(p,t=day()){ // 선착순은 먼저 끝날 수 있어 기준이 짧다
 if(!p.checkedAt)return'old';
 const n=dday(t,p.checkedAt),[warn,old]=p.period==='fcfs'?[14,30]:[60,90];
 return n>=old?'old':n>=warn?'aging':'fresh';
}
const stageOf=u=>u.stage??'none';
const inStage=(u,...list)=>list.includes(stageOf(u));
const NEXT={none:['ready','applied'],ready:['none','applied'],applied:['review','won','rejected'],review:['won','rejected'],won:['done'],done:[],rejected:[]};
function moveStage(p,u,to,extra={},t=day()){ // 저장할 다음 기록. null이면 갈 수 없거나 금액을 먼저 물어야 한다
 if(!NEXT[stageOf(u)].includes(to))return null;
 const n={...u,...extra,stage:to};
 if(to==='applied')n.appliedOn??=t;
 if(to==='won'){
  n.grant??=sureGrant(p);
  if(n.grant===null)return null;
  Object.assign(n,{paid:0,got:0,payDay:n.payOn?+n.payOn.slice(8):null});
 }
 return n;
}
const renewCopy=p=>({...p,period:'upcoming',openOn:null,openMonth:null,due:null,dueTime:null,checkedAt:null});
function lastPay(p,u){ // 월 지급이 끝나는 날
 if(p.amount?.type!=='monthly_term'||!u.payOn)return null;
 let d=u.payOn;
 for(let k=(u.paid??0)+1;k<p.amount.months;k++)d=nextMonth(d,u.payDay);
 return d;
}
function evaluateAll(s,t=day(),now=clock()){
 const list=Object.values(s.p).map(p=>({p,u:s.u[p.id]??{}})),held={};
 for(const{p,u}of list){ // 받는 중이거나 다음 신청일 전인 지원이 겹치는 그룹을 차지한다
  if(p.conflictGroup&&(inStage(u,'won')||(inStage(u,'done')&&u.renewOn>t)))held[p.conflictGroup]={id:p.id,title:p.title,until:u.renewOn??lastPay(p,u)};
 }
 const x={c:s.cond??{},checks:s.check,held,t,now};
 return list.map(({p,u})=>({p,u,m:evaluateMatch(p,u,x),fr:freshness(p,t)}));
}
const isLive=i=>i.p.confirmed&&!i.u.hide;
const isOpen=i=>!['closed','ineligible'].includes(i.m.status);
const rivals=(i,items)=>!i.p.conflictGroup?[]:items.filter(o=>o.p.id!==i.p.id&&isLive(o)&&o.p.conflictGroup===i.p.conflictGroup&&(inStage(o.u,'applied','review','won')||isOpen(o))).map(o=>o.p.title);

// ───────── 금액: 여섯 가지 유형과 중복 수혜 정리 ─────────
function amountOf(p){
 const{type,value,months}=p.amount??{},good=n=>Number.isFinite(n)&&n>0;
 if(type==='variable'||type==='non_cash')return{kind:type,total:0,cap:false};
 if(!['fixed_once','monthly_term','max_cap','discount_tax'].includes(type)||!good(value)||(type==='monthly_term'&&!good(months)))return{kind:'unknown',total:0,cap:false};
 return{kind:type==='discount_tax'?'tax':'sum',total:type==='monthly_term'?value*months:value,cap:type==='max_cap'};
}
function sureGrant(p){ // 선정됐을 때 바로 아는 금액. null이면 실제 금액을 물어야 한다
 const a=amountOf(p);
 return a.kind==='sum'&&!a.cap?a.total:a.kind==='non_cash'||a.kind==='tax'?0:null;
}
function dedupe(rows){ // 그룹마다 1건: 이미 신청한 건이 먼저, 그다음 큰 금액
 const best={},keep=[],drop=[];
 for(const r of[...rows].sort((a,b)=>b.pending-a.pending||b.total-a.total||(a.id<b.id?-1:1))){
  if(r.group&&best[r.group])drop.push({...r,by:best[r.group].id});
  else{keep.push(r);if(r.group)best[r.group]=r;}
 }
 return{keep,drop};
}
const add=rows=>rows.reduce((n,r)=>n+r.total,0);
function calcAmountSummary(items,withNew=false){
 const rows=[],apart={variable:0,non_cash:0,tax:0,unknown:0};
 const s={received:0,coming:0,tax:0,stale:{n:0,total:0},fresh:{n:0,gain:0}};
 for(const{p,u,m,fr}of items){
  const a=amountOf(p),pending=inStage(u,'applied','review');
  if(u.hide||inStage(u,'rejected'))continue;
  if(inStage(u,'won','done')){
   s.received+=u.got??0;
   if(u.stage==='won')s.coming+=Math.max(0,(u.grant??sureGrant(p)??0)-(u.got??0)); // 상한형은 확정액을 적기 전까지 0
   continue;
  }
  if(!pending&&m.status!=='eligible')continue;
  if(!p.confirmed&&!withNew){s.fresh.n++;continue;}
  if(!pending&&fr==='old'){s.stale.n++;s.stale.total+=a.total;continue;}
  if(a.kind!=='sum'){apart[a.kind]++;if(a.kind==='tax')s.tax+=a.total;continue;}
  rows.push({id:p.id,group:p.conflictGroup,total:a.total,cap:a.cap,pending});
 }
 const{keep,drop}=dedupe(rows);
 s.expected=add(keep);
 s.pending=add(keep.filter(r=>r.pending));
 s.before=s.expected-s.pending;
 s.cap=add(keep.filter(r=>r.cap));
 s.gross=add(rows);
 if(!withNew)s.fresh.gain=calcAmountSummary(items,true).expected-s.expected;
 return{...s,apart,keep,drop};
}
const CATS={house:'주거',edu:'장학·교육',job:'취업',asset:'저축·금융',refund:'환급·절세',life:'문화·교통',biz:'창업',care:'복지·건강'};
function byCategory(items){ // 모두 더하면 예상 금액과 같다
 const{keep}=calcAmountSummary(items),cat=Object.fromEntries(items.map(i=>[i.p.id,i.p.cat]));
 return Object.entries(CATS).map(([k,name])=>{const rows=keep.filter(r=>cat[r.id]===k);return{k,name,rows,total:add(rows)};})
  .filter(r=>r.total).sort((a,b)=>b.total-a.total);
}
function dueTimes(p,u,t=day()){ // 들어올 날이 지난 회차 수
 if(p.amount?.type!=='monthly_term')return u.payOn&&u.payOn<=t?1:0;
 let n=0;
 for(let d=u.payOn;d&&d<=t&&(u.paid??0)+n<p.amount.months;d=nextMonth(d,u.payDay))n++;
 return n;
}
function markPaid(p,u,times=1){ // '받았어요'를 눌렀을 때 저장할 다음 기록
 if(p.amount?.type!=='monthly_term')return{...u,stage:'done',got:u.grant??sureGrant(p)??0,payOn:null};
 const n={...u,paid:(u.paid??0)+times,got:(u.got??0)+p.amount.value*times};
 if(n.paid>=p.amount.months)return{...n,stage:'done',payOn:null};
 for(let k=0;k<times&&n.payOn;k++)n.payOn=nextMonth(n.payOn,u.payDay);
 return n;
}

// ───────── 지표, 오늘 할 일, 탭 표시 ─────────
const newList=items=>items.filter(i=>!i.p.confirmed&&!i.u.hide&&isOpen(i));
const dueSoonList=(items,t=day())=>items.filter(i=>isLive(i)&&inStage(i.u,'none','ready')&&['eligible','check_needed'].includes(i.m.status)&&i.p.due&&dday(i.p.due,t)<=7);
function metrics(items,t=day()){
 const by=(...s)=>items.filter(i=>isLive(i)&&inStage(i.u,...s)),is=s=>by('none').filter(i=>i.m.status===s).length;
 return{
  eligible:is('eligible'),check:is('check_needed'),upcoming:is('upcoming'),out:is('ineligible')+is('closed'),
  dueSoon:dueSoonList(items,t).length,doing:by('ready','applied','review').length,got:by('won','done').length,
  unconfirmed:newList(items).length,recheck:by('none','ready').filter(i=>i.fr!=='fresh'&&isOpen(i)).length,
 };
}
function todayActions(items,t=day(),max=4){
 const rows=[];
 for(const i of items.filter(isLive)){
  const{p,u,m}=i,st=stageOf(u),d=p.due?dday(p.due,t):null,start=st==='ready'?'신청하기':'준비 시작';
  const left=(p.docs??[]).filter(k=>!(u.docs??[]).includes(k)).length,ready=inStage(u,'none','ready')&&m.status==='eligible';
  const put=(tier,on,act)=>rows.push({id:p.id,tier,on,act,left});
  const ask=u.askOn??u.resultOn??(u.appliedOn&&addDays(u.appliedOn,14)); // 발표일을 모르면 신청한 지 14일 뒤에 묻는다
  if(inStage(u,'applied','review')&&ask&&ask<=t)put(1,ask,'결과 입력');
  else if(st==='won'&&u.payOn&&u.payOn<=t)put(1,u.payOn,'받았어요');
  else if(st==='ready'&&m.status==='closed')put(1,p.due??t,'신청했나요?');
  else if(ready&&d!==null&&d<=7)put(2,p.due,st==='ready'&&left?'서류 챙기기':start);
  else if(ready&&m.timing==='fcfs')put(3,t,start);
  else if(ready&&m.timing==='open'&&d===null)put(3,t,'마감일 확인');
  else if(ready&&st==='none'&&u.save&&p.openOn&&dday(p.openOn,t)>=-3)put(3,p.openOn,'준비 시작'); // 기다리던 공고가 열렸다
  else if(st==='none'&&m.status==='upcoming'&&!p.openOn&&p.openMonth<=t.slice(0,7))put(3,t,'열렸는지 확인');
  else if(st==='done'&&u.renewOn&&dday(u.renewOn,t)<=14)put(4,u.renewOn,'다시 신청');
 }
 return rows.sort((a,b)=>a.tier-b.tier||(a.on<b.on?-1:a.on>b.on?1:a.id<b.id?-1:1)).slice(0,max);
}
function badges(items,s,t=day()){ // me는 숫자 대신 점
 const now=todayActions(items,t,999).filter(r=>r.tier===1).length;
 const soon=items.filter(({p,u,m})=>!u.hide&&inStage(u,'ready')&&m.status==='eligible'&&p.due&&dday(p.due,t)<=3).length;
 return{find:newList(items).length,doing:now+soon,me:!!s.draft.cond};
}

// ───────── 다음에 물을 질문 하나와, 답한 뒤 달라진 것 ─────────
const waiting=items=>items.filter(i=>isLive(i)&&inStage(i.u,'none','ready')&&i.m.status==='check_needed');
function nextQuestion(items,c={},t=day()){
 const wait=waiting(items);
 return Object.keys(COND).filter(k=>sensOf(k)<3&&c[k]==null&&!(c.skip?.[k]>t)).map(k=>{
  const solo=wait.filter(i=>i.m.need.length===1&&i.m.need[0]===k); // 이 답 하나로 결정되는 공고
  const rows=solo.map(i=>({id:i.p.id,group:i.p.conflictGroup,pending:false,...amountOf(i.p)})).filter(r=>r.kind==='sum');
  return{key:k,decides:solo.map(i=>i.p.id),helps:wait.filter(i=>i.m.need.includes(k)).length,amount:add(dedupe(rows).keep)};
 }).filter(q=>q.helps).sort((a,b)=>b.amount-a.amount||b.decides.length-a.decides.length||b.helps-a.helps||sensOf(a.key)-sensOf(b.key))[0]??null;
}
function diffMatch(before,after){
 const was=Object.fromEntries(before.map(i=>[i.p.id,i.m.status]));
 const moved=after.filter(i=>isLive(i)&&inStage(i.u,'none','ready')&&was[i.p.id]!==i.m.status);
 const ids=s=>moved.filter(i=>i.m.status===s).map(i=>i.p.id);
 return{opened:ids('eligible'),soon:ids('upcoming'),dropped:ids('ineligible'),gain:calcAmountSummary(after).expected-calcAmountSummary(before).expected};
}
function diffText(d,ahead=false){ // ahead면 저장하기 전 미리보기
 const say=(past,next)=>ahead?next:past,out=[];
 if(d.opened.length)out.push(`${d.opened.length}건이 신청 가능으로 ${say('바뀌었어요','바뀌어요')}.`);
 if(d.soon.length)out.push(`${d.soon.length}건은 열리면 신청할 수 있어요.`);
 if(d.dropped.length)out.push(`${d.dropped.length}건은 대상이 아니라서 ${say('정리했어요','정리돼요')}.`);
 if(d.gain)out.push(`예상 금액이 ${won(Math.abs(d.gain))} ${d.gain>0?say('늘었어요','늘어요'):say('줄었어요','줄어요')}.`);
 return out.join(' ')||say('저장했어요. ','')+'지금 담긴 공고의 결과는 그대로예요.';
}
const changeText=(s,change,ahead)=>diffText(diffMatch(evaluateAll(s),evaluateAll(withChange(s,change))),ahead);
function leftOut(a,m){ // 예상 금액에 넣지 않은 것과 그 이유
 const open=a.apart.variable+a.apart.non_cash+a.apart.unknown;
 return[
  a.drop.length&&['겹치는 지원은 하나만 셌어요',`${a.drop.length}건, ${won(add(a.drop))}`],
  m.check&&['조건을 더 확인해야 해요',`${m.check}건`],
  open&&['금액이 아직 정해지지 않았어요',`${open}건`],
  a.stale.n&&['확인한 지 오래됐어요',`${a.stale.n}건`],
 ].filter(Boolean);
}

// ───────── 조회처 상태와 홈에 띄울 한 곳 ─────────
function channelState(ch,rec={},c={},t=day()){
 if(rec.status==='na'||(ch.for&&c.status?.length&&!ch.for.some(s=>c.status.includes(s))))return'hidden';
 if(rec.snoozeUntil>t)return'hold';
 if(!rec.lastCheckedAt)return'none';
 return dday(t,rec.lastCheckedAt)>=ch.cycle?'recheck':'ok';
}
function nextChannel(items,checks,c,t=day()){
 if(!c?.at||korDay(c.at)>=t)return null; // 조건을 적거나 고친 날에는 권하지 않는다. 부탁은 하루에 하나다
 const asked=waiting(items).flatMap(i=>i.m.need);
 const rank=x=>(asked.includes('check:'+x.ch.id)?0:10)+(x.state==='recheck'?0:1);
 return CHANNELS.map(ch=>({ch,state:channelState(ch,checks[ch.id],c,t),tries:checks[ch.id]?.tries??0}))
  .filter(x=>['none','recheck'].includes(x.state)&&x.tries<3).sort((a,b)=>rank(a)-rank(b))[0]??null;
}
function firstChannels(c={},n=4){ // 공고가 아직 없을 때: 내 조건이면 먼저 볼 곳
 const is=(...s)=>s.some(k=>c.status?.includes(k))?2:0;
 const score={
  gov24:1.9,bokjiro:1.5+is('parent','senior'),kosaf:is('student_univ','student_grad'),kstartup:is('founder_pre','founder'),work24:.5+is('job_seeker'),
  hometax:1+is('worker','freelancer','founder'),nhis:.9+is('senior'),applyhome:['alone_rent','alone_jeonse','dorm'].includes(c.housing)?1.7:.8,
 };
 return CHANNELS.filter(ch=>channelState(ch,{},c)!=='hidden').sort((a,b)=>score[b.id]-score[a.id]).slice(0,n);
}
const STATE_NAME={none:'미확인',ok:'최근 확인됨',recheck:'재점검 권장',hold:'보류 중',hidden:'해당 없음'};
const stateName=(state,rec={})=>state==='hold'&&rec.status==='auth'?'인증 대기':STATE_NAME[state];
const checked=(found,resultSummary='',t=day())=>({status:'done',found,lastCheckedAt:t,resultSummary,tries:0,by:'user',snoozeUntil:undefined});
function snooze(rec={},t=day()){ // 나중에: 14일, 60일, 그 뒤로는 홈에서 권하지 않는다
 const tries=(rec.tries??0)+1;
 return{...rec,status:'later',tries,snoozeUntil:addDays(t,[14,60][tries-1]??365)};
}

// ───────── 피클의 제안, 백업, 주소 검사 ─────────
const DRAFTABLE=['title','due','dueTime','openOn','openMonth','period','amount','rules','docs','conflictGroup','evidence'];
const draftDiff=(p,d)=>DRAFTABLE.filter(k=>k in d&&JSON.stringify(d[k])!==JSON.stringify(p[k]??null)).map(k=>({k,from:p[k]??null,to:d[k]}));
function applyDraft(p,d,keys){ // 고른 칸만 반영한다. 자격이 바뀌면 이 공고에서 한 답은 다시 묻는다
 const change={checkedAt:d.checkedAt??p.checkedAt};
 for(const k of keys)change[k]=d[k];
 return{p:change,u:keys.includes('rules')?{ok:undefined,a:undefined}:null};
}
function askState(asked,s,now=stamp()){ // 피클에게 부탁한 뒤: 기다림, 도착, 30분 넘게 소식 없음
 if(!asked)return null;
 const n=[s.p,s.draft,s.check].flatMap(Object.values).filter(r=>r.by==='assistant'&&r.at>asked).length;
 return{state:n?'arrived':Date.parse(now)-Date.parse(asked)<18e5?'waiting':'quiet',n};
}
function safeUrl(s){
 try{
  const u=new URL(s),h=u.hostname;
  if(u.protocol!=='https:'||u.username||u.password)return null;
  const base=CHANNELS.map(c=>new URL(c.url).hostname.replace(/^www\./,''));
  return{href:u.href,host:h,gov:h.endsWith('.go.kr')||h==='gov.kr'||base.some(b=>h===b||h.endsWith('.'+b))};
 }catch{return null;}
}
const inBackup=k=>KEY.test(k)&&!/^bf:(meta|draft|ask|quick)/.test(k);
function mergePreview(file){ // 저장하지 않고 건수만 센다
 const out={add:[],update:[],skip:[],bad:[]};
 for(const[key,v]of Object.entries(file?.data??{})){
  const now=parse(localStorage.getItem(key)),fine=inBackup(key)&&isRecord(v)&&!texts(v).some(hasPII);
  out[!fine?'bad':!now?'add':(v.at??'')>(now.at??'')?'update':'skip'].push(key);
 }
 return out;
}
function applyMerge(file,keys){ // 원래 at을 지켜 저장하고, 용량이 찼으면 몇 건까지 넣었는지 알린다
 let n=0;
 try{for(const k of keys){localStorage.setItem(k,JSON.stringify(k==='bf:cond'?cleanCond(file.data[k]):file.data[k]));n++;}}
 catch{return{ok:false,n};}
 return{ok:true,n};
}
function exportFile(){
 const rows=allKeys().filter(inBackup).map(k=>[k,parse(localStorage.getItem(k))]).filter(([,v])=>v);
 return{app:'bf',v:VERSION,madeOn:day(),data:Object.fromEntries(rows)};
}

// ───────── 판별 결과를 글자로. '만 원' 사이는 줄이 바뀌지 않는 빈칸이다 ─────────
const won=n=>n<10000?n.toLocaleString('ko-KR')+'원':Math.floor(n/10000).toLocaleString('ko-KR')+'만'+(n%10000?'\u00a0'+(n%10000).toLocaleString('ko-KR'):'')+'\u00a0원';
function amountLabel(p){
 const a=p.amount??{},{kind,total}=amountOf(p),out=(main,sub='')=>({main,sub});
 if(kind==='variable'||kind==='non_cash')return out(a.note??(kind==='variable'?'심사 뒤 정해져요':'현물·서비스'));
 if(kind==='unknown')return a.type==='monthly_term'&&a.value>0?out(`월 ${won(a.value)}`,'기간 미확인'):out('금액 미확인');
 if(a.type==='monthly_term')return out(`월 ${won(a.value)}`,`${a.months}개월, 모두 ${won(total)}`);
 if(a.type==='max_cap')return out(`최대 ${won(total)}`,'실제로는 더 적을 수 있어요');
 return out(a.type==='discount_tax'?`연 최대 ${won(total)} 절감`:won(total));
}
const optOf=(k,v)=>COND[k]?.opts?.[v]??v;
function ruleLabel(r){ // 상세 화면의 조건 한 줄
 if(r?.any)return r.any.map(ruleLabel).join(' 또는 ');
 if(r?.all)return r.all.map(ruleLabel).join(', ');
 if(r?.not)return'제외 대상: '+ruleLabel(r.not);
 const d=COND[r?.f],v=[].concat(r?.v??[]);
 switch(r?.f){
  case'age':return r.max==null?`만 ${r.min}세 이상`:r.min==null?`만 ${r.max}세 이하`:`만 ${r.min}~${r.max}세`;
  case'birthYear':return`${r.min}~${r.max}년생`;
  case'region':return v.join(' 또는 ')+' 거주';
  case'check':return`${channelOf(r.v)?.name??r.v} 조회 결과`;
  case'self':return r.q??'공고에 적힌 조건';
 }
 if(!d)return'공고에 적힌 조건';
 if(d.say)return d.say[v[0]==='yes'?0:1];
 if(d.order){const last=String(optOf(r.f,v.at(-1)));return d.order+(v.length<2||last.endsWith('이하')?last:last+' 이하');}
 return v.map(x=>optOf(r.f,x)).join(' 또는 ');
}
const needName=k=>k==='self:age'||k==='age'?'나이':k==='region'?'사는 곳':COND[k]?.name??'공고의 자격';
const ruleName=r=>r?.any||r?.all?[...new Set((r.any??r.all).map(ruleName))].join('·'):r?.not?ruleName(r.not):needName(r?.f);
const leaves=r=>r?.all||r?.any?(r.all??r.any).flatMap(leaves):r?.not?leaves(r.not):[r];
function askOf(key,p){ // need에 든 이름을 질문과 보기로 바꾼다. opts가 null이면 조건 입력 시트를 연다
 if(key==='rules'||key.startsWith('check:'))return null;
 if(COND[key])return{q:COND[key].q,help:'',opts:COND[key].multi?null:COND[key].opts??null};
 const k=key.slice(5),all=(p.rules??[]).flatMap(leaves),f=name=>all.find(r=>r?.f===name);
 if(k==='age')return{q:`신청일에 ${ruleLabel(f('age'))}인가요?`,help:'생일에 따라 달라져요'+(f('age').mil?'. 병역을 마쳤으면 그 기간을 뺀 나이로 답해 주세요':''),opts:YN};
 if(k==='special')return{q:COND.specialHousehold.q,help:'대상: '+[].concat(f('specialHousehold').v).map(v=>optOf('specialHousehold',v)).join(', '),opts:YN};
 return{q:all.find(r=>r?.f==='self'&&r.k===k)?.q??'공고에 적힌 조건에 맞나요?',help:'',opts:YN};
}
const answerChange=(s,key,v,id)=>key.startsWith('self:') // 그 공고에서만 쓰는 답은 bf:u에, 나머지는 bf:cond에
 ?{['bf:u:'+id]:{a:{...s.u[id]?.a,[key.slice(5)]:v}}}:{'bf:cond':{[key]:v}};
function reasonLine({p,u,m}){ // 카드에 쓰는 판별 이유 한 줄
 if(m.status==='closed')return'마감됐어요';
 if(m.blocked)return`지금 받는 지원과 겹쳐요: ${m.blocked.title}`;
 if(u.ok)return u.ok==='yes'?'공고에서 직접 확인했어요':'대상이 아니라고 표시했어요';
 if(m.status==='ineligible')return`${ruleName(m.rows.find(r=>r.res===F).rule)} 조건이 맞지 않아요`;
 if(m.status==='check_needed'){
  const[k]=m.need;
  if(m.need.length>1)return`${m.need.length}가지를 확인해야 해요`;
  return k.startsWith('check:')?`${channelOf(k.slice(6))?.name??'조회처'}에서 조회하면 알 수 있어요`:`${needName(k)}만 확인하면 돼요`;
 }
 const n=p.rules?.length,ok=!n?'자격 조건이 따로 없어요':n===1?'조건이 맞아요':`조건 ${n}개가 모두 맞아요`;
 return m.status==='upcoming'?ok+'. 아직 열리기 전이에요':ok;
}
function cautions(i,items,t=day()){ // 주의할 점. 해당하는 것만 한 줄씩
 const{p,u,m,fr}=i,out=[],put=(k,say)=>out.push({k,say});
 const live=inStage(u,'none','ready')&&isOpen(i),other=live?rivals(i,items):[]; // 이미 신청한 쪽에는 붙이지 않는다
 if(other.length)put('over',`중복 수혜 주의: ${other.join(', ')}`);
 if(live&&fr==='old')put('old',p.checkedAt?'오래된 공고라 합계에서 뺐어요':'공고 원문을 아직 확인하지 않았어요');
 if(live&&fr==='aging')put('old',`확인한 지 ${dday(t,p.checkedAt)}일 지났어요. 최신 공고 확인을 권해요`);
 if(live&&m.timing==='fcfs')put('fast','선착순이라 먼저 끝날 수 있어요');
 if(live&&p.due&&!p.dueTime&&dday(p.due,t)<=1)put('time','마감 시각은 공고에서 확인해 주세요');
 if(!p.evidence)put('src','출처 미입력');
 return out;
}
const NONE='아직 몰라요';
function myValue(r,c,t=day()){ // 상세 화면의 조건 옆에 적는 내 값
 const kids=r?.any??r?.all??(r?.not?[r.not]:null),age=a=>`만 ${[...new Set(a)].join('~')}세`;
 if(Array.isArray(kids))return[...new Set(kids.map(k=>myValue(k,c,t)).filter(Boolean))].join(', ');
 if(r?.f==='age'){const a=ageRange(c,r.on??t);return a?age(a):NONE;}
 if(r?.f==='birthYear')return c.birthYear?`${c.birthYear}년생`:c.ageBand?age(BANDS[c.ageBand]):NONE;
 if(r?.f==='region')return[c.sido,c.sigungu].filter(Boolean).join(' ')||NONE;
 if(!own(COND,r?.f)||r.f==='specialHousehold')return'';
 const v=c[r.f];
 if(v==null||v===U||v==='none')return NONE;
 return COND[r.f].say?COND[r.f].say[v==='yes'?0:1]:[].concat(v).map(k=>optOf(r.f,k)).join(', ');
}

// ───────── 예시의 숫자를 날짜로 바꾸기 ─────────
const toDates=o=>Array.isArray(o)?o.map(toDates):!isRecord(o)?o
 :Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v!=='number'?toDates(v):DATES.includes(k)?day(v):o.f==='birthYear'?thisYear()+v:v]));
function samples(){ // load()와 같은 모양을 돌려준다
 const s={p:{},u:{},draft:{},check:toDates(SAMPLE_CHECKS),ui:{},meta:{},broken:[],sample:true};
 s.cond={...SAMPLE_COND,birthYear:thisYear()+SAMPLE_COND.birthYear,at:day(SAMPLE_COND.at)+'T00:00:00Z'};
 for(const[id,row]of Object.entries(SEED)){
  const[extra,u]=row.slice(SEED_COLUMNS.length),p=Object.fromEntries(SEED_COLUMNS.map((k,i)=>[k,row[i]]));
  s.p[id]=toDates({id,confirmed:true,by:'user',evidence:'https://example.com/'+id,...p,...extra});
  if(u)s.u[id]=toDates(u);
 }
 return s;
}
const showSample=s=>!Object.keys(s.p).length&&!s.cond&&!s.meta.sampleOff&&!s.broken.length;
