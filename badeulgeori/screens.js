'use strict'; // 화면 네 개와 화면에 쓰는 문구. engine.js 다음에 읽는다
// ════════ 화면에 쓰는 값과 문구 ════════
const $=id=>document.getElementById(id);
const read=()=>{
 const raw=load();
 if(!showSample(raw))return raw;
 const s=samples(); // 예시에도 피클이 적어 둔 제안, 점검, 설정은 보여 준다
 for(const k of['draft','check','ui','meta'])Object.assign(s[k],raw[k]);
 return s;
};
let state=read();
const NO_FILTER={cats:[],forms:[],efforts:[],channels:[],mine:true,panel:null};
const ui={tab:'today',cat:null,prog:'all',find:{...NO_FILTER,tab:'eligible',q:''},me:{}};
const form={cond:{},edit:{},apply:{},pick:{},memo:{},doc:{},note:{},quick:{},receipt:{},err:'',askErr:''}; // 시트에 적던 값. 메모리에만 두어 닫았다 열어도 남는다

const WHY={
 pii:'번호처럼 보이는 글자가 있어요. 지우고 저장해 주세요.',url:'주소에 긴 숫자가 있어 저장할 수 없어요. 공고 목록 주소를 대신 적어 주세요.',
 full:'저장 공간이 부족해요. 백업한 뒤 오래된 공고를 지워 주세요.',readonly:'이 기기에서는 보기만 할 수 있어요. 앱을 새로 받아 주세요.',
};
const PERIOD={open:'기간 모집',always:'상시',fcfs:'선착순',upcoming:'열리기 전',closed:'마감'};
const FORM={cash:'현금',monthly:'월 지급',voucher:'바우처',refund:'환급',goods:'주거·현물',tax:'절세'};
const EFFORT={easy:'간편',docs:'서류',auth:'본인인증',visit:'방문'};
const AMOUNT={fixed_once:'한 번 받는 정액',monthly_term:'월 지급 × 개월 수',max_cap:'최대 금액',variable:'변동 (심사·소득에 따라)',non_cash:'주거·현물·서비스',discount_tax:'세금·수수료 절감'};
const GROUP={rent:'월세·주거비',tuition:'등록금 장학금',living:'생활비 장학금',jobseek:'구직 수당',asset:'목돈 저축',startup:'창업 자금'};
const STAGE={ready:'준비 중',applied:'신청 완료',review:'심사 중',won:'받는 중',done:'수령 완료',rejected:'미선정'};
const STATUS={eligible:'신청 가능',check_needed:'확인 필요',upcoming:'오픈 예정',ineligible:'제외',closed:'마감'};
const DRAFT_NAME={title:'제목',due:'마감일',dueTime:'마감 시각',openOn:'열리는 날',openMonth:'여는 달',period:'시기',amount:'금액',rules:'자격 조건',docs:'서류',conflictGroup:'겹치는 지원',evidence:'출처'};
const NOTICE='<p class="notice">정부나 공공기관이 만든 앱이 아니에요. 최종 판단은 각 기관이 해요.</p>';
const NOT_SAVED='이름, 주민등록번호, 전화번호, 이메일, 상세 주소, 계좌번호, 비밀번호, 인증번호, 서류 파일';
const SAVED_AT='저장하는 곳: 내 피클 계정에 연결된 미니앱 저장소예요. 고른 조건과 기록은 피클이 읽고, 다른 기기에서도 같게 보여요.';

// 시·군·구 (2026년 7월 개편 반영). '수원시:장안구,권선구'는 '수원시 장안구', '수원시 권선구'를 뜻한다
const SIGUNGU=Object.fromEntries(Object.entries({
 서울:'종로구 중구 용산구 성동구 광진구 동대문구 중랑구 성북구 강북구 도봉구 노원구 은평구 서대문구 마포구 양천구 강서구 구로구 금천구 영등포구 동작구 관악구 서초구 강남구 송파구 강동구',
 부산:'중구 서구 동구 영도구 부산진구 동래구 남구 북구 해운대구 사하구 금정구 강서구 연제구 수영구 사상구 기장군',
 대구:'중구 동구 서구 남구 북구 수성구 달서구 달성군 군위군',
 인천:'제물포구 영종구 검단구 미추홀구 연수구 남동구 부평구 계양구 서해구 강화군 옹진군',
 대전:'동구 중구 서구 유성구 대덕구',
 울산:'중구 남구 동구 북구 울주군',
 세종:'세종시',
 경기:'수원시:장안구,권선구,팔달구,영통구 성남시:수정구,중원구,분당구 의정부시 안양시:만안구,동안구 부천시:원미구,소사구,오정구 광명시 평택시 동두천시 안산시:상록구,단원구 고양시:덕양구,일산동구,일산서구 과천시 구리시 남양주시 오산시 시흥시 군포시 의왕시 하남시 용인시:처인구,기흥구,수지구 파주시 이천시 안성시 김포시 화성시:만세구,효행구,병점구,동탄구 광주시 양주시 포천시 여주시 연천군 가평군 양평군',
 강원:'춘천시 원주시 강릉시 동해시 태백시 속초시 삼척시 홍천군 횡성군 영월군 평창군 정선군 철원군 화천군 양구군 인제군 고성군 양양군',
 충북:'청주시:상당구,서원구,흥덕구,청원구 충주시 제천시 보은군 옥천군 영동군 증평군 진천군 괴산군 음성군 단양군',
 충남:'천안시:동남구,서북구 공주시 보령시 아산시 서산시 논산시 계룡시 당진시 금산군 부여군 서천군 청양군 홍성군 예산군 태안군',
 전북:'전주시:완산구,덕진구 군산시 익산시 정읍시 남원시 김제시 완주군 진안군 무주군 장수군 임실군 순창군 고창군 부안군',
 전남광주:'동구 서구 남구 북구 광산구 목포시 여수시 순천시 나주시 광양시 담양군 곡성군 구례군 고흥군 보성군 화순군 장흥군 강진군 해남군 영암군 무안군 함평군 영광군 장성군 완도군 진도군 신안군',
 경북:'포항시:남구,북구 경주시 김천시 안동시 구미시 영주시 영천시 상주시 문경시 경산시 의성군 청송군 영양군 영덕군 청도군 고령군 성주군 칠곡군 예천군 봉화군 울진군 울릉군',
 경남:'창원시:의창구,성산구,마산합포구,마산회원구,진해구 진주시 통영시 사천시 김해시 밀양시 거제시 양산시 의령군 함안군 창녕군 고성군 남해군 하동군 산청군 함양군 거창군 합천군',
 제주:'제주시 서귀포시',
}).map(([sido,list])=>[sido,list.split(' ').flatMap(x=>{const[city,gu]=x.split(':');return gu?gu.split(',').map(g=>`${city} ${g}`):city;})]));

// 2027년 기준 중위소득 100% (월, 원), 1인부터 7인까지. 보건복지부 고시 제2026-157호 (2026. 7. 29.)
const MEDIAN_2027=[2736042,4480645,5718091,6929885,8063019,9129201,10152665];

// 피클에게 부탁하는 버튼: [제목, 피클이 하는 일]. 보내는 문장은 index.html의 #asks에만 있고 여기서 만들거나 바꾸지 않는다
const FINDS='공식 페이지에서 찾은 것을 새 공고로 적어 둬요. 담기 전에는 예상 금액에 넣지 않아요.',LOOKS='로그인 없이 보이는 것만 살펴봐요. 로그인이 나오면 멈추고 알려 줘요.';
const SCHEDULED="알림은 피클의 '예약한 작업'이 보내요. 보낼 때마다 하루 사용량을 쓰고, 그날 사용량을 다 쓰면 새벽 4시까지 건너뛰어요.";
const ASK={
 find:['내 조건에 맞는 혜택 찾기',FINDS],quick:['고른 답으로 지원금 찾기',FINDS],check:['확인할 때가 된 조회처 점검',LOOKS],channel:['조회처 한 곳 점검',LOOKS],
 recheck:['공고 다시 확인','공식 페이지와 견줘 바뀐 칸만 제안으로 적어요. 내가 확인하기 전에는 공고가 바뀌지 않아요.'],
 condFill:['내 조건 채우기','내가 직접 말한 적 있는 것만 적어요. 저장을 누르기 전에는 내 조건이 되지 않아요.'],
 briefWeekly:['주 1회 브리핑',SCHEDULED],briefDaily:['매일 브리핑',SCHEDULED],
 eungmo:['응모통장 찾기','경품 응모와 발표일을 적는 앱이에요. 받을거리와 같은 사람이 만들었어요.'],
};
const linkOf=kind=>$('asks').querySelector(`[data-ask="${kind}"]`),sentence=kind=>linkOf(kind).getAttribute('href').slice(7); // 화면에 보이는 문장과 보내는 문장이 늘 같다

const ICON={
 today:'<rect x="4.5" y="5.5" width="15" height="14" rx="3.5"/><path d="M8 3.5v4M16 3.5v4M4.5 10h15"/>',
 find:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6l4.2 4.2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 progress:'<rect x="5" y="4.5" width="14" height="15" rx="3"/><path d="M8.5 9.2h7M8.5 12.4h7M8.5 15.6h4"/>',
 me:'<path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15"/><g fill="var(--surface)"><circle cx="9" cy="7.5" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="16.5" r="2"/></g>',
 settings:'<path d="M12 3.6l1.1 2 2.3-.4.5 2.3 2.1 1.1-1.1 2.1 1.1 2.1-2.1 1.1-.5 2.3-2.3-.4-1.1 2-1.1-2-2.3.4-.5-2.3-2.1-1.1 1.1-2.1-1.1-2.1 2.1-1.1.5-2.3 2.3.4z"/><circle cx="12" cy="12" r="2.8"/>',
 star:'<path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 9.9l5.4-.8z"/>',
 hide:'<path d="M4 4l16 16M9.5 9.6a3.5 3.5 0 004.9 4.9M6.6 6.7C4.6 8.1 3.2 10 2.8 12c1 4 4.7 6.5 9.2 6.5 1.7 0 3.3-.4 4.6-1.1M10.2 5.6c.6-.1 1.2-.1 1.8-.1 4.5 0 8.2 2.5 9.2 6.5-.2.9-.6 1.8-1.2 2.5"/>',
 check:'<path d="M5 12.6l4.2 4.2L19 7.2"/>',
 help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 114 2c-.9.7-1.6 1.1-1.6 2.3M12 17v.1"/>',
 ban:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
 overlap:'<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
 copy:'<rect x="8.5" y="8.5" width="11" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0013 3.5H6A2.5 2.5 0 003.5 6v9A2.5 2.5 0 006 17.5h2.5"/>',
 receipt:'<path d="M6 3.8h12v16.4l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4zM9 8.5h6M9 12h6"/>',
 chat:'<path d="M4.5 6.5A2.5 2.5 0 017 4h10a2.5 2.5 0 012.5 2.5v7A2.5 2.5 0 0117 16h-4.5L8 19.5V16H7a2.5 2.5 0 01-2.5-2.5z"/>',
 chev:'<path d="M9 5.5l6.5 6.5L9 18.5"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 flag:'<path d="M6 20.5V4.5M6 5h11l-2.2 3.5L17 12H6"/>',
};

// ════════ HTML 조각: 저장된 글자는 꼭 esc를 거쳐 화면에 넣는다 ════════
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const icon=(name,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const attrs=d=>Object.entries(d).map(([k,v])=>v==null?'':` data-${k}="${esc(v)}"`).join('');
const tap=(cls,act,d,html,more='')=>`<button type="button" class="${cls}"${attrs({act,...d})} ${more}>${html}</button>`;
const btn=(label,act,d,cls='',more)=>tap('btn '+cls,act,d,label,more);
const iconBtn=(name,act,d,label,cls='')=>tap('icon-btn '+cls,act,d,icon(name),`aria-label="${esc(label)}"`);
const btns=(...list)=>`<div class="btns">${list.join('')}</div>`;
const between=(a,b='',cls='aux')=>`<div class="row between ${cls}"><span>${a}</span><span>${b}</span></div>`;
const aux=(html,cls='')=>html?`<p class="aux ${cls}">${html}</p>`:'';
const cap=html=>`<p class="cap gap">${html}</p>`;
const two=(a,b='')=>`<span class="col grow"><b>${a}</b><span class="aux">${b}</span></span>`;
const card=(html,cls='')=>`<div class="card ${cls}">${html}</div>`;
const line=(left,right='',act,d)=>{const html=`<span class="grow">${left}</span><span class="val">${right}</span>`;return act?tap('line',act,d,html):`<div class="line">${html}</div>`;};
const section=(title,body,right='')=>body&&`<section><div class="row between head"><h2>${title}</h2>${right}</div>${body}</section>`;
const part=(title,body)=>body&&`<h3>${title}</h3>${body}`;
const empty=(text,...list)=>`<div class="empty">${text}<div class="btns center">${list.join('')}</div></div>`;
const fold=(id,title,body,cls='')=>`<details id="${id}" class="${cls}"><summary>${title}${icon('chev','s down')}</summary>${body}</details>`;
const foldBtn=(label,open,d)=>btn(`${label} ${open?'접기':'보기'}`,'flip',d,'text',`aria-expanded="${!!open}"`);
const choices=(opts,cur,act,d={},cls='')=>`<div class="opts ${cls}">${Object.entries(opts).map(([val,label])=>
 tap(`choice ${val==='unknown'?val:''}`,act,{...d,val},esc(label),`aria-pressed="${[].concat(cur??[]).includes(val)}"`)).join('')}</div>`;
const tabs=(label,list,cur,act)=>`<div class="tabs" role="tablist" aria-label="${label}">${list.map(([val,name,n])=>tap('tab',act,{val},`${name} <i>${n}</i>`,`role="tab" aria-selected="${val===cur}"`)).join('')}</div>`;
const field=(id,label,control,help)=>`<div class="field"><label for="${id}">${label}</label>${control}${help?`<span class="cap">${help}</span>`:''}</div>`;
const input=(id,f,k,more='')=>`<input id="${id}" class="input" data-form="${f}" data-k="${k}" value="${esc(form[f][k])}" ${more}>`;
const select=(id,f,k,opts,blank,more='')=>`<span class="sel"><select id="${id}" class="input" data-form="${f}" data-k="${k}" data-redraw="1" ${more}>${blank?`<option value="">${blank}</option>`:''}${
 (Array.isArray(opts)?opts:Object.entries(opts)).map(([v,name])=>`<option value="${esc(v)}"${String(form[f][k])===String(v)?' selected':''}>${esc(name)}</option>`).join('')}</select>${icon('chev','s down')}</span>`;
const DATE='type="date" min="2000-01-01" max="2099-12-31"',MONTH='type="month" min="2000-01" max="2099-12" pattern="20\\d\\d-\\d\\d"';
const DATE_NAME={due:'마감일',openOn:'열리는 날',openMonth:'열리는 달',appliedOn:'신청일',resultOn:'발표일',payOn:'처음 들어오는 날',renewOn:'다음 신청일'};
const pair=(...list)=>`<div class="pair">${list.join('')}</div>`;
const errText=()=>form.err?`<p class="err" role="alert">${esc(form.err)}</p>`:'';
const foot=(label,act,d)=>`<div class="foot">${errText()}${btn(label,act,d,'primary wide')}</div>`;
const ask=(label,kind,d)=>tap('ask','ask',{kind,...d},`${icon('chat','s')}<span class="grow">${label}</span>${icon('chev','s')}`);

const monthDay=d=>d?`${+d.slice(5,7)}월 ${+d.slice(8,10)}일`:'';
const dLabel=d=>{const n=dday(d);return n===0?'오늘':n===1?'내일':n>0?`D-${n}`:`D+${-n}`;};
const dateD=d=>d?`${monthDay(d)} (${dLabel(d)})`:'미정';
const masked=()=>!!state.ui.hideAmount;
const hm=s=>esc(masked()?String(s).replace(/\d[\d,]*만?(\s\d[\d,]*)?\s?원/g,'••••'):s); // 금액 가리기. 날짜와 건수는 그대로 둔다
const money=n=>`<b class="amt">${hm(won(n))}</b>`;
const num=v=>+String(v??'').replace(/\D/g,'');
const titleOf=id=>esc(state.p[id]?.title??id);
const orgOf=p=>esc(p.org??'기관 미상');
const condOf=()=>state.cond??{};
const draftOf=id=>state.draft['p:'+id];
const caution=(say,k)=>`<span class="caut">${icon({over:'overlap',old:'clock'}[k]??'flag','xs')}<span>${esc(say)}</span></span>`;
const badge=(text,d)=>`<span class="badge ${d==null||d>3?'':d>1?'soon':'now'}">${text}</span>`; // d는 남은 날. 가까울수록 눈에 띈다
function dueBadge(p){
 const t=timing(p),d=p.due?dday(p.due):null;
 if(t==='upcoming')return badge(p.openOn?`${monthDay(p.openOn)} 열림`:p.openMonth?`${+p.openMonth.slice(5,7)}월쯤`:'오픈 예정');
 return t!=='open'&&PERIOD[t]?badge(PERIOD[t]):d===null?badge('마감일 미확인'):badge(d?`D-${d}`:'오늘',d);
}
const amountText=p=>{const a=amountLabel(p);return`<span><b class="amt">${hm(a.main)}</b> <span class="aux">${hm(a.sub)}</span></span>`;};
const reason=(i,text)=>`<span class="reason ${{eligible:'ok',ineligible:'no',closed:'no'}[i.m.status]??''}">${icon({eligible:'check',check_needed:'help',upcoming:'today'}[i.m.status]??'ban','s')}<span>${text}</span></span>`;
const summary=i=>`<span class="title">${esc(i.p.title)}</span>${amountText(i.p)}${reason(i,esc(reasonLine(i)))}`; // 카드에 공통으로 쓰는 제목, 금액, 판별 이유
function srcLine(p){
 const u=p.evidence&&safeUrl(p.evidence);
 return cap(esc((!p.evidence?'출처 미입력':u?u.host.replace(/^www\./,''):'공식 주소인지 확인해 주세요')+(p.checkedAt?` · ${monthDay(p.checkedAt)} 확인`:'')));
}
const incomeHelp=()=>fold('income-help','우리 집 구간 알아보기',`${aux('<b>2027년 기준 중위소득 100% (월)</b>')}${MEDIAN_2027.map((v,k)=>between(`${k+1}인 가구`,`<b>${v.toLocaleString('ko-KR')}원</b>`)).join('')}
${cap('출처: 보건복지부 고시 제2026-157호 (2026. 7. 29.)<br>어림으로 고르고, 정확한 구간은 신청할 때 확인해요.')}`,'aux');
const answers=(a,key,act,d)=>a.opts?choices(a.opts,null,act,{...d,key})+(key==='incomeBracket'?incomeHelp():''):btns(btn('조건 입력하기','open-cond'));
function gainText(items,id){ // 이 공고를 담으면 달라지는 예상 금액
 const gain=calcAmountSummary(items.map(i=>i.p.id===id?{...i,p:{...i.p,confirmed:true}}:i)).expected-calcAmountSummary(items).expected;
 return aux(gain>0?`담으면 예상 금액이 ${hm(won(gain))} 늘어요.`:'담기 전까지는 지표와 예상 금액에 넣지 않아요.','gap');
}
const channelPill=(st,rec)=>`<span class="pill ${st}">${stateName(st,rec)}</span>`;
function askNote(key,quiet='',arrived='결과를 확인해 주세요.',wait='피클에게 부탁했어요. 결과가 적히면 여기에 보여요.'){
 const a=askState(state.ui.asked?.[key],state);
 return a?`<div class="aux gap">${a.state==='waiting'?wait:a.state==='arrived'?`${a.n}건이 도착했어요. ${arrived}`:`아직 결과가 없어요. 채팅에서 확인해 주세요. ${quiet}`}</div>`:'';
}
const askFind=label=>ask(label,'find')+askNote('find',btn('직접 추가하기','open-edit'),btn('확인하기','open-new'));

function receiptOf(items){ // 공유 카드에 넣을 숫자. 넣을 것이 없으면 null
 const s=calcAmountSummary(items),m=metrics(items),todo=items.filter(i=>isLive(i)&&inStage(i.u,'none','ready')&&i.m.status==='eligible'),left=todo.filter(i=>i.p.due).map(i=>dday(i.p.due));
 if(!s.expected&&!m.eligible)return null;
 return{count:s.keep.length+s.drop.length,gross:s.gross,cutCount:s.drop.length,cut:add(s.drop),nearest:left.length?Math.min(...left):null,todo:todo.length,expected:s.expected,eligible:m.eligible,doing:m.doing,check:m.check,received:s.received,sample:!!state.sample,date:day()};
}

// ════════ 오늘 ════════
const header=(main,extra='')=>`<header class="top">${main}${extra}${iconBtn('settings','open-settings',{},'설정')}</header>`;
const titleBar=(text,extra)=>header(`<h1 class="grow">${text}</h1>`,extra);
const banner=(title,note,act,right=icon('chev','s'))=>tap('card lift row wide',act,{},two(title,note)+right);
const PARTS={before:'신청 전',pending:'결과 대기',coming:'들어올 돈',received:'받은 돈'};
function hero(sum,m){
 const max=sum.cap?'최대 ':'',seg=k=>sum[k]?`<i class="${k}" style="flex:${sum[k]}"></i>`:'';
 const row=k=>`<span class="row"><i class="${k}"></i>${PARTS[k]} ${money(sum[k])}</span>`;
 const out=leftOut(sum,m).map(([why,n])=>`<span class="row between"><span>${why}</span><b class="amt">${hm(n)}</b></span>`).join('');
 return tap('hero','open-amounts',{},`
<span class="aux">받을 수 있는 예상 금액 ${state.sample?'<span class="pill">예시</span>':''}</span>
<span class="big">${max&&`<small>${max}</small>`}<span id="hero-num" class="amt">${masked()?'••••':won(sum.expected)}</span></span>
${sum.expected+sum.coming+sum.received?`<span class="bar">${seg('before')}${seg('pending')}<i class="split"></i>${seg('coming')}${seg('received')}</span>
<span class="sums"><span class="cap">예상</span><span class="cap">확정</span>${row('before')}${row('coming')}${row('pending')}${row('received')}</span>`:''}
${out&&`<span class="out"><span class="cap">이 금액에 넣지 않은 것</span>${out}</span>`}`,`aria-label="받을 수 있는 예상 금액 ${max}${hm(won(sum.expected))}. 금액 내역 보기"`);
}
const kpis=m=>`<div class="kpis">${[[STATUS.eligible,m.eligible,'eligible'],[STATUS.check_needed,m.check,'check_needed'],['마감 임박',m.dueSoon,'soon'],['진행 중',m.doing]].map(([name,n,to])=>{
 const got=!to&&m.got?`수령 ${m.got}`:'';
 return tap('kpi',to?'goto-find':'goto',to?{to}:{tab:'progress'},`<b>${n}</b>${name}${got&&`<small>${got}</small>`}`,`aria-label="${name} ${n}건${got&&`, ${got}건`} 보기"`);
}).join('')}</div>`;
function taskWhy({act,left},{p,u,m}){
 const due=p.due?`마감 ${dLabel(p.due)}`:m.timing==='fcfs'?'선착순이라 먼저 끝날 수 있어요':'지금 신청할 수 있어요';
 return{
  '결과 입력':u.resultOn?`발표일이 됐어요 (${monthDay(u.resultOn)})`:'신청한 지 14일이 지났어요',받았어요:dday(u.payOn)<0?`${monthDay(u.payOn)}에 들어올 돈이었어요`:'오늘 들어올 날이에요',
  '신청했나요?':'마감이 지났어요. 신청했는지 알려 주세요','서류 챙기기':`${due} · 서류 ${left}개 남았어요`,'마감일 확인':'마감일을 몰라요. 공고에서 확인해 주세요',
  '열렸는지 확인':'열리는 달이 됐어요','다시 신청':`다음 신청일 ${monthDay(u.renewOn)}`,
 }[act]??due;
}
function tasks(items){
 const list=todayActions(items),next=items.filter(i=>isLive(i)&&inStage(i.u,'none','ready')&&i.p.due&&dday(i.p.due)>=0).map(i=>i.p.due).sort()[0];
 return section('오늘 할 일',list.map(r=>{
  const i=items.find(x=>x.p.id===r.id),d=dday(r.on),mark=r.tier===1?badge('오늘',0):r.tier===2?badge(d?`D-${d}`:'오늘',Math.max(d,2)):badge(r.tier===3?'서둘러':d<2?'곧':`D-${d}`);
  return card(tap('grow col','open-detail',{id:r.id},`<span class="row">${mark}<b>${esc(i.p.title)}</b></span><span class="aux">${taskWhy(r,i)}</span>`)+btn(r.act,'act-do',{id:r.id,do:r.act}),'row');
 }).join('')||empty(`오늘은 챙길 일이 없어요.${next?`<br>가장 가까운 마감은 ${monthDay(next)}이에요.`:''}<br>시간이 남으면 응모 하나 넣어 볼까요?`,btn('응모통장 찾아보기','ask',{kind:'eungmo'},'text')),list.length?`<span class="aux">${list.length}건</span>`:'');
}
function question(items){
 const q=nextQuestion(items,condOf()),a=q&&askOf(q.key);
 return q?section('하나만 여쭤볼게요',card(`<p class="title">${a.q}</p>${aux(q.decides.length?`답하면 정해지는 공고: ${q.decides.map(titleOf).join(', ')}`:`담아 둔 ${q.helps}건의 확인에 도움이 돼요`)}
${answers(a,q.key,'answer')}<div class="row center">${btn('지금은 건너뛰기','skip-q',{key:q.key},'text')}</div>`)):'';
}
function channelCard(items){
 const x=nextChannel(items,state.check,condOf());
 if(!x)return'';
 const{id:ch,name,why,todo,min=3}=x.ch;
 return section('조회처 한 곳',card(`${between(`<b class="title">${name}</b>`,channelPill(x.state,state.check[ch]),'')}${aux(`${why}<br>${todo} · ${min}분쯤`)}${btns(btn('자세히 보기','open-channel',{ch}),btn('나중에','snooze-channel',{ch},'text'))}`));
}
function categories(items){
 const cats=byCategory(items),seg=(cls,list)=>list.length?`<i class="${cls}" style="flex:${add(list)}"></i>`:'';
 return section('분야별 예상 금액',cats.map(({k,name,rows,total})=>tap('cat','toggle-cat',{cat:k},`<span>${name}</span><span class="bar" style="width:${Math.max(4,total/cats[0].total*100)}%">${
  seg('before',rows.filter(r=>!r.pending))}${seg('pending',rows.filter(r=>r.pending))}</span>${money(total)}`,`aria-expanded="${ui.cat===k}" aria-label="${name} ${hm(won(total))}"`)
  +(ui.cat===k?card(rows.map(r=>line(titleOf(r.id)+(r.pending?' <span class="aux">결과 대기</span>':''),money(r.total),'open-detail',{id:r.id})).join('')):'')).join(''),'<span class="aux">누르면 어떤 공고인지 보여요</span>');
}
let askApplied=null,opened=null; // 공고를 열고 돌아오면 '신청했나요?'를 한 번 묻는다
function viewToday(items){
 const top=titleBar(new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long',timeZone:TZ}))+(state.broken.length?banner(`읽지 못한 기록 ${state.broken.length}건`,'눌러서 원문을 보고 지울 수 있어요','open-settings'):'');
 if(!items.length)return top+(state.cond?firstResult():startHere(btn('예시 다시 보기','sample-again',{},'text')));
 const m=metrics(items),sum=calcAmountSummary(items);
 return top+(state.p[askApplied]?card(two('신청했나요?',titleOf(askApplied))+btns(btn('신청했어요','apply-yes',{},'primary'),btn('아직이에요','apply-no',{},'text')),'lift'):'')
  +(state.sample?banner('예시 화면이에요','세 번만 누르면 내가 먼저 볼 곳이 나와요','open-quick','<span class="btn primary">30초 진단</span>'):'')+hero(sum,m)+kpis(m)
  +(receiptOf(items)?btn(`${icon('receipt','s')}영수증 만들기`,'open-receipt',{},'wide'):'')
  +(m.unconfirmed?banner(`피클이 ${m.unconfirmed}건을 찾아 왔어요`,'눌러서 확인하고 담아 보세요','open-new'):'')+tasks(items)+question(items)+channelCard(items)
  +section('피클에게 부탁하기',askFind('내 조건에 맞는 혜택 찾기')+ask('조회처 점검 부탁하기','check')+askNote('check',btn('조회처 보기','goto',{tab:'me'}),btn('확인하기','goto',{tab:'me'})))+categories(items);
}
const startHere=more=>empty('아직 조건이 없어요.<br>세 번만 누르면 먼저 볼 곳이 나와요.',btn('30초 퀵 진단','open-quick',{},'primary'),btn('조건 직접 고르기','open-cond'),more);
const firstResult=()=>season(condOf().status)+card(`<h2>예상 금액은 공고를 담으면 나와요</h2>${aux('피클이 공식 공고에서 내 조건에 맞는 지원을 찾아 적어 둬요.')}${askFind('피클에게 찾아 달라고 하기')}`,'lift')
 +section('이 네 곳부터 확인해 보세요',aux('내 조건으로 먼저 볼 곳 네 곳이에요. 로그인은 공식 사이트에서 직접 해 주세요.')
  +firstChannels(condOf()).map((ch,k)=>tap('card row wide gap','open-channel',{ch:ch.id},`<span class="pill">${k+1}</span>${two(ch.name,ch.why)}${icon('chev','s')}`)).join(''))
 +btns(btn('알고 있는 공고 직접 추가하기','open-edit',{},'wide'),btn('조건 고치기','open-cond',{},'text'));

// ════════ 찾기 ════════
const FILTERS={cats:['분야',CATS,'cat'],forms:['지원 형태',FORM,'form'],efforts:['난이도',EFFORT,'effort'],channels:['조회처',Object.fromEntries(CHANNELS.map(c=>[c.id,c.name])),'verifyChannel']};
const orderBy=(...keys)=>(a,b)=>{for(const k of keys){const x=k(a),y=k(b);if(x!==y)return x<y?-1:1;}return 0;};
const FAR='9999-99-99',dueKey=i=>i.p.due??FAR,idKey=i=>i.p.id;
const SORT={
 eligible:orderBy(dueKey,i=>['open','fcfs','always'].indexOf(i.m.timing),idKey),check_needed:orderBy(i=>i.m.need.length,dueKey,idKey),
 upcoming:orderBy(i=>i.p.openOn??FAR,i=>i.p.openMonth??FAR),out:orderBy(i=>i.m.status==='closed',dueKey),
};
const elsewhere=p=>(p.rules??[]).some(r=>leaves(r).every(x=>x?.f==='region')&&evalRule(r,{c:condOf()}).res===F); // 내 지역이 아닌 것이 확실한 공고
const noticeCard=(i,items)=>card(`<div class="row">${dueBadge(i.p)}<span class="aux grow clip">${orgOf(i.p)}</span>${iconBtn('star','star',{id:i.p.id},i.u.save?'관심 해제':'관심 담기',i.u.save?'on':'')}${iconBtn('hide','hide',{id:i.p.id},'숨기기')}</div>
${tap('col wide','open-detail',{id:i.p.id},summary(i)+cautions(i,items).filter(c=>['over','old'].includes(c.k)).map(c=>caution(c.say,c.k)).join(''))}
${srcLine(i.p)}${i.m.status==='upcoming'&&!i.u.save?btns(btn('열리면 알려 주세요','notify-open',{id:i.p.id})):''}`);
const newCard=(i,items,act,more)=>card(`<div class="row"><span class="pill new">새 공고</span><span class="aux grow clip">${orgOf(i.p)}</span>${dueBadge(i.p)}</div>
${tap('col wide',act,{id:i.p.id},summary(i))}${srcLine(i.p)}${gainText(items,i.p.id)}${btns(btn('담기','accept-new',{id:i.p.id},'primary'),btn('관심 없어요','dismiss-new',{id:i.p.id}),more)}`,'lift');
function searchResults(items){
 const flat=s=>s.replace(/\s+/g,'').toLowerCase(),q=flat(ui.find.q);
 if(!q)return aux('제목, 기관, 서류 이름, 메모에서 찾아요.');
 const list=items.filter(i=>isLive(i)&&flat([i.p.title,i.p.org,...i.p.docs,i.u.memo].join(' ')).includes(q));
 return list.length?section(`검색 결과 ${list.length}건`,list.map(i=>card(tap('col wide','open-detail',{id:i.p.id},`<span class="title">${esc(i.p.title)}</span><span class="aux">${orgOf(i.p)} · ${hm(amountLabel(i.p).main)}</span>${reason(i,STATUS[i.m.status])}`))).join('')):empty(`‘${esc(ui.find.q)}’에 맞는 공고가 없어요.`);
}
function viewFind(items){
 const f=ui.find,m=metrics(items),fresh=newList(items),cards=list=>list.map(i=>noticeCard(i,items)).join('');
 if(f.searching)return header(`<input id="find-q" class="input grow" type="search" data-form="find" data-k="q" placeholder="공고, 기관, 서류, 메모에서 찾기" value="${esc(f.q)}" aria-label="검색">`,iconBtn('x','find-search-close',{},'검색 닫기'))+`<div id="search-res">${searchResults(items)}</div>`;
 const top=titleBar('찾기',iconBtn('find','find-search',{},'검색'));
 if(f.soon){
  const list=dueSoonList(items).sort(orderBy(dueKey,idKey));
  return top+section(`마감 임박 ${list.length}건`,cards(list)||empty('7일 안에 마감되는 공고가 없어요.'),btn('전체 목록','flip',{box:'find',k:'soon'},'text'));
 }
 const all=items.filter(i=>isLive(i)&&inStage(i.u,'none')&&(f.tab==='out'?!isOpen(i):i.m.status===f.tab));
 const list=all.filter(i=>!(f.mine&&elsewhere(i.p))&&Object.entries(FILTERS).every(([g,[,,key]])=>!f[g].length||f[g].includes(i.p[key]))).sort(SORT[f.tab]);
 const chip=(label,on,act,d)=>tap('tab chip',act,d,label,`aria-pressed="${on}"`),clear=cls=>btn('필터 지우기','find-clear-filters',{},cls),hidden=f.tab==='out'?items.filter(i=>i.p.confirmed&&i.u.hide):[];
 return top+tabs('공고 상태',[['eligible',STATUS.eligible,m.eligible],['check_needed',STATUS.check_needed,m.check],['upcoming',STATUS.upcoming,m.upcoming],['out','제외·마감',m.out]],f.tab,'find-tab')
  +`<div class="tabs" aria-label="필터">${chip('내 지역',f.mine,'flip',{box:'find',k:'mine'})}${Object.entries(FILTERS).map(([group,[name]])=>chip(`${name} ${f[group].length||''}`,f[group].length>0,'find-panel',{group})).join('')}</div>`
  +(f.panel?card(`${between(`<b class="title">${FILTERS[f.panel][0]}</b>`,btn('닫기','find-panel',{group:f.panel},'text'),'')}${choices(FILTERS[f.panel][1],f[f.panel],'find-toggle-opt',{group:f.panel})}`):'')
  +(fresh.length?newCard(fresh[0],items,'open-new',btn(`모두 보기${fresh.length>1?` (${fresh.length})`:''}`,'open-new',{},'text')):askState(state.ui.asked?.find,state)?.state==='waiting'?aux('피클이 찾고 있어요'):'')
  +(list.length<all.length?between(`${all.length}건 중 ${list.length}건`,clear('text')):'')
  +(cards(list)||(all.length?empty('이 조건에 맞는 공고가 없어요.',clear()):{
   eligible:empty('지금 신청할 수 있는 공고가 없어요.',m.check?btn(`확인 필요 ${m.check}건 보기`,'find-tab',{val:'check_needed'}):''),
   check_needed:empty('더 확인할 것이 없어요.'),upcoming:empty('기다리는 공고가 없어요.<br>열리는 달만 알아도 적어 둘 수 있어요.'),out:empty('제외되거나 마감된 공고가 없어요.'),
  }[f.tab]))
  +(hidden.length?foldBtn(`숨긴 공고 ${hidden.length}건`,f.hidden,{box:'find',k:'hidden'})+(f.hidden?hidden.map(i=>card(tap('grow','open-detail',{id:i.p.id},two(esc(i.p.title),orgOf(i.p)))+btn('되돌리기','unhide',{id:i.p.id}),'row')).join(''):''):'');
}

// ════════ 진행함 ════════
const steps=(n,on,cls,label)=>n?`<div class="bar thin" role="img" aria-label="${label}">${Array.from({length:n},(_,k)=>`<i class="${on(k)?cls:''}"></i>`).join('')}</div>`:'';
function stageBody({p,u}){
 const id=p.id,next=btns(btn('다음 회차 만들기','open-apply',{id,mode:'renew'})),result=btn('결과 입력','open-apply',{id,mode:'result'},'primary');
 switch(u.stage){
  case'ready':{
   const have=u.docs??[],n=p.docs.length,done=p.docs.filter(d=>have.includes(d)).length;
   return between(`서류 ${done}/${n} 준비됨`,p.due?`마감 ${dLabel(p.due)}`:'마감일 미확인')+steps(n,k=>have.includes(p.docs[k]),'on',`서류 ${n}개 중 ${done}개 준비됨`)
    +p.docs.map(doc=>`<div class="line">${tap('icon-btn','toggle-doc',{id,doc},`<span class="box">${icon('check','s')}</span>`,`role="checkbox" aria-checked="${have.includes(doc)}" aria-label="${esc(doc)} 챙김"`)}<span class="grow">${esc(doc)}</span><span class="cap">${docFrom(doc)}</span>${iconBtn('x','remove-doc',{id,doc},doc+' 지우기')}</div>`).join('')
    +`<div class="row gap">${input('doc-'+id,'doc',id,'type="text" maxlength="24" placeholder="서류 이름" aria-label="서류 추가"')}${btn('추가','add-doc',{id})}</div>${cap('서류 파일은 저장하지 않아요. 챙겼는지만 표시해요.')}`
    +btns(btn('신청했어요','open-apply',{id,mode:'apply'},'primary'),btn('준비 취소','move-stage',{id,to:'none'},'text'));
  }
  case'applied':return between(`신청일 ${monthDay(u.appliedOn)||'-'}`,`발표일 ${dateD(u.resultOn)}`)+btns(result,btn('심사 중으로 옮기기','move-stage',{id,to:'review'}));
  case'review':return between(`발표일 ${dateD(u.resultOn)}`,u.askOn?`다시 물어볼 날 ${monthDay(u.askOn)}`:'')+btns(result);
  case'won':{
   const months=p.amount?.type==='monthly_term'?p.amount.months:0,paid=u.paid??0,times=dueTimes(p,u),got=hm(won(u.got??0));
   return between(months?`${months}회 중 ${paid}회, ${got} 받음`:`지금까지 ${got} 받음`)+steps(months,k=>k<paid,'received',`${months}회 중 ${paid}회 받음`)
    +(u.payOn?between(`다음 입금일 ${dateD(u.payOn)}`):field('pay-'+id,'다음 입금일 미정. 알게 되면 적어 주세요',`<input id="pay-${id}" class="input" ${DATE} data-pay="${id}">`))
    +btns(times>1?btn(`${times}회 모두 받았어요`,'mark-paid',{id,times},'primary')+btn('1회만 받았어요','mark-paid',{id}):btn('받았어요','mark-paid',{id},'primary'));
  }
  case'done':return between('받은 금액',money(u.got??0))+(u.renewOn?between('다음에 신청할 수 있는 날',dateD(u.renewOn)):'')+next;
  default:return aux('선정되지 않았어요')+next;
 }
}
const PROG={all:['전체',...Object.keys(STAGE)],ready:[STAGE.ready,'ready'],applied:[STAGE.applied,'applied'],review:[STAGE.review,'review'],got:['수령·완료','won','done','rejected']};
function viewProgress(items){
 const at=k=>items.filter(i=>isLive(i)&&inStage(i.u,...PROG[k].slice(1))),now=todayActions(items,day(),999).filter(r=>r.tier===1).map(r=>r.id);
 const nextDay=({p,u})=>({ready:p.due,applied:u.askOn??u.resultOn,review:u.askOn??u.resultOn,won:u.payOn}[u.stage]??u.renewOn)??FAR;
 const list=at(ui.prog).sort(orderBy(i=>now.includes(i.p.id)?now.indexOf(i.p.id):999,nextDay,idKey)); // 오늘 처리할 것이 먼저, 그다음 날짜순
 return titleBar('진행함')+tabs('진행 상태',Object.keys(PROG).map(k=>[k,PROG[k][0],at(k).length]),ui.prog,'prog-filter')
  +(list.map(i=>`<div class="card" id="pcard-${i.p.id}"><span class="pill">${STAGE[i.u.stage]}</span>${tap('title tall','open-detail',{id:i.p.id},esc(i.p.title))}${between(orgOf(i.p),hm(amountLabel(i.p).main))}${stageBody(i)}</div>`).join('')
   ||(at('all').length?empty('이 상태의 공고가 없어요.'):empty("아직 준비 중인 공고가 없어요.<br>찾기에서 '준비 시작'을 눌러 보세요.",btn('찾기로 가기','goto',{tab:'find'}))));
}

// ════════ 내 조건 ════════
function viewMe(items){
 const c=state.cond,me=ui.me,bad=me.raw?scanPII():[];
 const saved=card(`<h2>저장되는 것은 이게 전부예요</h2>${aux(`저장하지 않아요: ${NOT_SAVED}.`,'gap')}${aux(SAVED_AT)}${c?btns(btn(me.raw?'원문 접기':'저장된 조건 원문 보기','flip',{box:'me',k:'raw'},'',`aria-expanded="${!!me.raw}"`)):''}
${me.raw?`<pre class="raw">${esc(['bf:cond','bf:quick','bf:ask'].map(k=>localStorage.getItem(k)).filter(Boolean).join('\n')||JSON.stringify(c,null,2))}</pre>${aux(`주민등록번호, 전화번호, 이메일, 계좌번호 모양의 글자 ${bad.length}건<br>이름과 주소를 적는 칸은 없어요.`,'gap')}${bad.map(key=>line(esc(key),btn('열어서 지우기','open-sure',{kind:'record',key}))).join('')}`:''}`);
 if(!c)return titleBar('내 조건')+startHere('')+saved;
 const basic={'태어난 해':myValue({f:'birthYear'},c),'사는 곳':myValue({f:'region'},c),'지금 상황':myValue({f:'status'},c),'사는 형태':c.housing?optOf('housing',c.housing):NONE,성별:optOf('gender',c.gender??'none')};
 const wait=waiting(items),keys=[...EXTRA].sort(orderBy(k=>-wait.filter(i=>i.m.need.includes(k)).length)); // 기다리는 공고가 많은 조건부터
 const answerRow=k=>{
  const open=me.open===k,pick=open?me.pick:null;
  return tap('line','me-toggle',{key:k},`<b class="grow">${COND[k].name}</b><span class="aux clip">${c[k]?optOf(k,c[k]):NONE}</span>${icon('chev',open?'s down':'s')}`,`aria-expanded="${open}"`)
   +(open?choices(COND[k].opts,pick??c[k],'me-pick',{key:k})+(k==='incomeBracket'?incomeHelp():'')+(pick?card(aux(hm(changeText(state,{'bf:cond':{[k]:pick}},true)))+btns(btn('저장','me-save',{key:k,val:pick},'primary'),btn('취소','me-pick',{},'text')),'lift gap'):'<div class="gap"></div>'):'');
 };
 const all=CHANNELS.map(ch=>({ch,rec:state.check[ch.id]??{},st:channelState(ch,state.check[ch.id],c)})),hidden=all.filter(x=>x.st==='hidden');
 return titleBar('내 조건')+card(`${between('<b class="title">기본 정보</b>',btn('고치기','open-cond'),'')}${Object.entries(basic).map(([k,v])=>line(`<span class="aux">${k}</span>`,`<b>${esc(v)}</b>`)).join('')}`)
  +section('내가 고른 조건',card(`<h2>더 알려 주면 정확해져요</h2>${aux("모르면 '모름'으로 두어도 돼요. 답하면 담아 둔 공고의 판별이 바로 바뀌어요.")}${keys.slice(0,me.all?99:6).map(answerRow).join('')}${btn(me.all?'접기':`${keys.length-6}개 더 보기`,'flip',{box:'me',k:'all'},'text')}`))
  +card(`<h2>조회처 점검</h2>${aux('내 조건에 맞는 곳만 보여요. 누르면 왜 필요한지와 확인 방법이 나와요.')}
${all.filter(x=>x.st!=='hidden').map(({ch,rec,st})=>tap('line','open-channel',{ch:ch.id},two(ch.name,rec.lastCheckedAt?`${monthDay(rec.lastCheckedAt)} 확인${rec.resultSummary?' · '+esc(rec.resultSummary):''}`:rec.status==='auth'?'인증 대기 · 공식 사이트에서 직접 확인해 주세요':'아직 확인하지 않았어요')+channelPill(st,rec)+icon('chev','s'))).join('')}
${hidden.length?foldBtn(`숨긴 조회처 ${hidden.length}곳`,me.hidden,{box:'me',k:'hidden'}):''}
${me.hidden?hidden.map(({ch:{id:ch,name},rec})=>`<div class="line">${two(name,rec.status==='na'?'나와 상관없다고 표시했어요':'내 상황과 맞지 않아 보여요')}${rec.status==='na'?btn('되돌리기','channel-restore',{ch}):btn('열기','open-channel',{ch})}</div>`).join(''):''}`)+saved;
}
