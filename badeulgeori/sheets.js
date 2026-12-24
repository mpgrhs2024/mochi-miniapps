'use strict'; // 아래에서 올라오는 시트의 내용. screens.js 다음에 읽는다
// ════════ 시트 열 개: 각 함수는 [제목, 내용]을 돌려준다 ════════
const INCOME={b0:['b0'],b50:['b0','b50'],b100:['b0','b50','b100'],b150:['b0','b50','b100','b150']};
function condChange(){ // 비운 칸은 undefined로 두어 저장된 값도 지운다. 내 조건에서 따로 답한 것은 건드리지 않는다
 const f=form.cond,v={...f,birthYear:+f.birthYear,sigungu:f.sigungu==='직접'?f.custom.trim():f.sigungu,status:f.status.length?f.status:''};
 return Object.fromEntries(BASIC.map(k=>[k,v[k]||undefined]));
}
function draftValue(k,v){
 if(v==null||!String(v))return'없음';
 if(k==='amount'){const a=amountLabel({amount:v});return a.main+(a.sub&&` (${a.sub})`);}
 return k==='rules'?v.map(ruleLabel).join(', '):k==='docs'?[].concat(v).join(', '):({period:PERIOD,conflictGroup:GROUP}[k]??{})[v]??String(v);
}
function draftCard(p,d){
 const diff=draftDiff(p,d),id=p.id;
 return card(diff.length?`<h2>바뀐 내용 ${diff.length}가지</h2>${diff.map(({k,from,to})=>`<label class="tick"><input type="checkbox" data-form="pick" data-k="${k}" ${form.pick[k]===false?'':'checked'}>${two(DRAFT_NAME[k],`${esc(draftValue(k,from))} → <b>${esc(draftValue(k,to))}</b>`)}</label>`).join('')}
${btns(btn('골라서 반영하기','apply-draft',{id},'primary'),btn('버리기','discard-draft',{id},'text'))}`:aux('피클이 확인했지만 바뀐 내용은 없어요.')+btns(btn('제안 지우기','discard-draft',{id},'text')),'lift');
}

const askKey=({kind,id,ch})=>({quick:'find',channel:'check:'+ch,recheck:'recheck:'+id,briefWeekly:'brief',briefDaily:'brief'})[kind]??kind; // 언제 부탁했는지 적는 이름
let paperKey='',paper=null;
function receiptPaper(v){ // 숫자가 그대로면 그려 둔 그림을 다시 쓴다
 const key=JSON.stringify(v);
 if(key!==paperKey){const d=ShareCard.receipt(v);paper={src:ShareCard.png(d),alt:ShareCard.alt(d)};paperKey=key;}
 return paper;
}

const SHEETS={
 cond(){
  const f=form.cond,real=state.cond&&!state.sample,tag=k=>f.filled.includes(k)?' <span class="pill new">피클이 채운 값</span>':'';
  const pick=(k,label,opts,more)=>field('cond-'+k,label+tag(k),select('cond-'+k,'cond',k,opts,'선택 안 함',more));
  const years=Array.from({length:thisYear()-1943},(_,i)=>thisYear()-14-i).map(y=>[y,`${y}년`]);
  return['조건 입력',`${aux('이름, 전화번호, 자세한 주소는 묻지 않아요. 모르는 칸은 비워 두어도 돼요.')}
${f.quick?card(two('방금 고른 답을 넣어 뒀어요','태어난 해와 사는 형태까지 고르면 더 정확해요'),'lift'):f.filled.length?card(two('피클이 채운 값이에요','확인하고 저장을 눌러야 내 조건이 돼요'),'lift'):''}${ask('피클이 아는 정보로 채우기','condFill')}
${pair(pick('birthYear','태어난 해',years),pick('ageBand','나이대',Object.entries(BANDS).map(([k,b])=>[k,`만 ${b.join('~')}세`])))}
<p class="cap up">생일은 묻지 않아요. 연도를 밝히기 싫으면 나이대만 골라도 돼요.</p>
${pair(pick('sido','사는 곳 (시·도)',SIDO.map(s=>[s,s])),pick('sigungu','시·군·구',[...(SIGUNGU[f.sido]??[]).map(s=>[s,s]),['직접','직접 입력']],f.sido?'':'disabled'))}
${f.sigungu==='직접'?field('cond-custom','시·군·구 직접 입력',input('cond-custom','cond','custom','type="text" placeholder="예: 한빛시"'),'시·군·구로 끝나는 이름만 저장돼요.'):''}
<p class="cap up">시·도만 골라도 돼요. 그러면 시·군·구 공고는 '확인 필요'로 남아요.</p>
<p class="label">지금 상황 (여러 개 고를 수 있어요)${tag('status')}</p>${choices(COND.status.opts,f.status,'cond-status')}
<p class="label gap">사는 형태${tag('housing')}</p>${choices(COND.housing.opts,f.housing,'cond-set',{k:'housing'})}
${fold('cond-gender',`성별 (선택)${tag('gender')}`,aux("성별이 조건인 공고만 '확인 필요'가 돼요. 기본값은 '선택 안 함'이에요.")+choices(COND.gender.opts,f.gender,'cond-set',{k:'gender'}),'gap')}
${real&&Object.keys(state.p).length?aux(`저장하면: ${hm(changeText(state,{'bf:cond':condChange()},true))}`,'gap'):''}${foot(real?'저장':'첫 결과 보기','cond-save')}`];
 },

 detail({id}){
  const items=evaluateAll(state),i=items.find(x=>x.p.id===id);
  if(!i)return['혜택 상세',aux('공고를 찾을 수 없어요.')];
  const{p,u,m}=i,link=p.evidence&&safeUrl(p.evidence),st=stageOf(u),can=m.status==='eligible',need=m.need.filter(k=>k!=='rules'),draft=draftOf(id);
  const same=p.conflictGroup?[i,...items.filter(o=>isLive(o)&&o.p.conflictGroup===p.conflictGroup&&o!==i)]:[],totals=same.map(o=>amountOf(o.p).total),most=Math.max(...totals);
  return['혜택 상세',`${draft?draftCard(p,draft):''}
<div class="row"><span class="pill">${STATUS[m.status]}</span><span class="aux grow">${orgOf(p)}</span>${dueBadge(p)}</div>
<p class="title gap">${esc(p.title)}</p>${amountText(p)}${aux(`마감 ${p.due?`${monthDay(p.due)} ${esc(p.dueTime)} (${dLabel(p.due)})`:'미확인'}<br>${esc(reasonLine(i))}`)}${cap('내가 답한 내용으로 본 결과예요. 최종 판단은 기관이 해요.')}
${btns(link?btn('공고 열기','ask-open',{url:link.href,ask:st==='ready'?id:null},'primary'):'',can&&st==='none'?btn('준비 시작','start-ready',{id}):'',
    can&&st==='ready'?btn('신청했어요','open-apply',{id,mode:'apply'}):'',m.status==='upcoming'&&!u.save?btn('열리면 알려 주세요','notify-open',{id}):'')}
${part('자격 판별 내역',!p.rules?aux('공고의 자격 조건을 아직 다 읽지 못했어요. 공고에서 직접 확인하거나 피클에게 확인을 부탁해 주세요.'):m.rows.map(({rule,res})=>{
    const[name,cls,text]={[M]:['check','ok','충족'],[F]:['ban','no','미충족'],[U]:['help','','미확인']}[res],mine=myValue(rule,condOf());
    return`<div class="line"><span class="reason ${cls}">${icon(name,'s')}</span>${two(esc(ruleLabel(rule)),mine&&`내 값: ${esc(mine)}`)}<span class="cap">${text}</span></div>`;
   }).join('')||aux('자격 조건이 따로 없어요.'))}
${part('확인할 질문',need.filter(k=>!k.startsWith('check:')).slice(0,2).map(k=>{const a=askOf(k,p);return card(`<b>${esc(a.q)}</b>${aux(esc(a.help))}${answers(a,k,'answer',{id})}`);}).join(''))}
${part('조회해서 알 수 있어요',need.filter(k=>k.startsWith('check:')).map(k=>btn(`${channelOf(k.slice(6))?.name??'조회처'} 조회 요청`,'open-channel',{ch:k.slice(6)})).join(' '))}
${m.status==='check_needed'?card(`<b>공고에서 직접 확인했어요</b>${btns(btn('대상이에요','set-ok',{id,ok:'yes'}),btn('대상이 아니에요','set-ok',{id,ok:'no'}))}`,'gap'):''}
${u.ok||Object.keys(u.a??{}).length?btn('직접 답한 결과 지우기','clear-ok',{id},'text'):''}
${part('겹치는 공고',same.length>1?card(same.map((o,k)=>line(esc(o.p.title),totals[k]?money(totals[k]):`<b>${hm(amountLabel(o.p).main)}</b>`)).join('')
    +aux(`함께 받을 수 없어 예상 금액에는 하나만 넣어요. ${totals.every(t=>t===most)?'금액은 같아요.':`금액이 더 큰 쪽: ${esc(same[totals.indexOf(most)].p.title)}`}`,'warn')):'')}
${m.blocked?caution(`지금 받는 지원과 겹쳐요: ${m.blocked.title}${m.blocked.until?` (${monthDay(m.blocked.until)}까지)`:''}`,'over'):''}
${part('준비 서류',p.docs.length?card(p.docs.map(d=>line(esc(d),`<span class="aux">${docFrom(d)}</span>`)).join('')):'')}${u.resultOn?between('발표 예정일',dateD(u.resultOn)):''}
<div class="gap"></div>${field('memo-'+id,'메모 (160자)',`<textarea id="memo-${id}" class="input" maxlength="160" data-form="memo" data-k="${id}" placeholder="예: 등본은 3개월 안에 뗀 것">${esc(form.memo[id]??u.memo)}</textarea>`,'이름이나 연락처는 적지 말아 주세요.')}
${errText()}${btn('메모 저장','save-memo',{id})}${part('주의할 점',cautions(i,items).map(c=>caution(c.say,c.k)).join(''))}
${part('출처',card(link?`${aux(esc(p.evidence))}${link.gov?'':caution('공공기관 주소가 아니에요. 공식 주소인지 확인해 주세요.')}${cap(p.checkedAt?`${monthDay(p.checkedAt)}에 확인했어요.`:'확인일을 모르는 공고예요.')}${btns(btn('주소 복사','copy-url',{id}))}`
    :aux(p.evidence?'주소가 https 공고 페이지가 아니에요. 공식 주소인지 확인해 주세요.':'출처 미입력')+btns(btn('출처 고치기','open-edit',{id}))))}
${part('피클에게',ask('피클에게 다시 확인 부탁하기','recheck',{id})+askNote('recheck:'+id,'',"위의 '바뀐 내용'을 확인해 주세요.",'피클이 확인하고 있어요'))}
${btns(btn('고치기','open-edit',{id}),btn('숨기기','hide',{id}),btn('지우기','open-sure',{kind:'notice',id},'text warn'))}`];
 },

 edit({id}){
  const f=form.edit,text=(k,label,hint,help,kind='type="text"')=>field('ed-'+k,label,input('ed-'+k,'edit',k,`${kind} placeholder="${hint}"`),help);
  const number=(k,label,hint)=>text(k,label,hint,'','type="text" inputmode="numeric"'),date=(k,label,kind=DATE)=>text(k,label,'','',kind);
  const pick=(k,label,opts,blank,help)=>field('ed-'+k,label,select('ed-'+k,'edit',k,opts,blank),help);
  return[id?'공고 고치기':'공고 추가',`${aux(id?'저장하면 이 기기와 다른 기기의 장부에 바로 반영돼요.':'꼭 필요한 건 제목과 분야 두 가지예요. 나머지는 비워 두어도 돼요.')}
${text('title','제목 *','예: 한빛시 청년 월세 지원','','type="text" maxlength="60"')}${pair(pick('cat','분야 *',CATS,'골라 주세요'),date('due','마감일'))}
${text('evidence','공고 주소','https://...','기관 공식 페이지 주소예요. 없으면 비워 둬요.','type="url" inputmode="url"')}
${fold('ed-more','상세 조건',`${pair(text('org','기관','예: 한빛시청','','type="text" maxlength="30"'),pick('effort','난이도',EFFORT))}${pair(pick('form','지원 형태',FORM),pick('type','금액 유형',AMOUNT))}
${f.type==='variable'||f.type==='non_cash'?text('note','짧은 설명',f.type==='variable'?'예: 등록금 전액~일부':'예: 문 열림 센서 등 물품','','type="text" maxlength="30"')
     :f.type==='monthly_term'?pair(number('value','월 금액 (원)','예: 200000'),number('months','개월 수','예: 12')):number('value',{max_cap:'최대 금액 (원)',discount_tax:'연 절감 금액 (원)'}[f.type]??'금액 (원)','예: 1000000')}
${pair(pick('period','시기',PERIOD),date('openOn','열리는 날'))}${date('openMonth','열리는 달 (날을 모를 때만)',MONTH)}${pair(number('ageMin','나이 최소 (만)','예: 19'),number('ageMax','나이 최대 (만)','예: 34'))}
${text('region','지역','예: 경북 포항시 (여러 곳은 쉼표로)','전국 공고면 비워 두세요.')}
<p class="label">지금 상황 (여러 개)</p>${choices(COND.status.opts,f.statuses,'edit-status')}<div class="gap"></div>
${pick('income','소득 구간',Object.keys(INCOME).map(k=>[k,COND.incomeBracket.opts[k]]),'상관없음 / 모름')}${text('docs','서류','예: 재학증명서, 성적증명서','서류 이름만 쉼표로 구분해 적어요. 파일은 저장하지 않아요.')}
${pick('rival','함께 받을 수 없는 공고',Object.values(state.p).filter(p=>p.id!==id).map(p=>[p.id,p.title+(GROUP[p.conflictGroup]?` (${GROUP[p.conflictGroup]})`:'')]),'없음','고르면 두 공고에 같은 겹침 표시가 붙어요.')}
<label class="tick"><input type="checkbox" data-form="edit" data-k="free" ${f.free?'checked':''}><b>자격 조건이 따로 없어요</b></label>
${cap("자격을 비워 두면 '확인 필요'로 저장돼요. 조건이 없다고 분명할 때만 위를 체크해 주세요.")}`)}${foot('저장','save-edit',{id})}`];
 },

 new(s){
  const items=evaluateAll(state),list=newList(items),fit=list.filter(i=>i.m.status==='eligible').length;
  s.idx=Math.max(0,Math.min(s.idx??0,list.length-1));
  return['새 공고 확인',list.length?`${aux(`${s.idx+1} / ${list.length}`)}${fit>1?btn(`조건 맞는 것 모두 담기(${fit}건)`,'accept-all-new',{},'wide'):''}<div class="gap"></div>
${newCard(list[s.idx],items,'open-detail',btn('나중에','new-later',{},'text'))}`:aux('확인할 새 공고가 없어요.')];
 },

 amounts(){
  const items=evaluateAll(state),s=calcAmountSummary(items),m=metrics(items),a=s.apart,wait=s.keep.filter(r=>r.pending).length;
  const row=(n,name,why,value,act,d)=>n?line(`${name}<br><span class="aux">${why}</span>`,value,act,d):'';
  const left=s.drop.map(d=>row(1,titleOf(d.id),`겹쳐서 '${titleOf(d.by)}'만 셌어요`,money(d.total),'open-detail',{id:d.id})).join('')
   +row(m.check,'조건을 더 확인할 공고','답하면 넣을 수 있어요',`${m.check}건`,'goto-find',{to:'check_needed'})+row(s.fresh.n,`아직 확인하지 않은 공고 ${s.fresh.n}건`,'담으면 늘어나요',money(s.fresh.gain),'open-new')
   +row(a.variable+a.unknown,'심사 뒤 정해지는 지원','금액이 정해지면 넣어요',`${a.variable+a.unknown}건`)+row(a.non_cash,'주거·현물','돈으로 받지 않아요',`${a.non_cash}건`)
   +row(a.tax,`절세 ${a.tax}건`,'아끼는 돈이라 따로 더해요',money(s.tax))+row(s.stale.n,'오래돼서 뺀 것','최신 공고를 확인해 주세요',`${s.stale.n}건`);
  return['금액 내역',`${part('예상',card(line(`신청 전 ${s.keep.length-wait}건`,money(s.before))+line(`결과 대기 ${wait}건`,money(s.pending))+line(`<b>합계${s.cap?' (최대)':''}</b>`,`<b>${s.cap?'최대 ':''}</b>${money(s.expected)}`)
   +(s.cap?aux(`이 가운데 최대 금액으로만 알려진 것 ${money(s.cap)}`):'')))}${part('확정',card(line('들어올 돈',money(s.coming))+line('받은 돈',money(s.received))))}
${part('합계에 넣지 않은 것',card(`${left||aux('합계에서 뺀 공고가 없어요.')}${foldBtn(`중복을 빼기 전 ${hm(won(s.gross))}`,form.gross,{box:'form',k:'gross'})}
${form.gross?[...s.keep,...s.drop].map(r=>between(titleOf(r.id)+(r.by?' (겹쳐서 뺌)':''),money(r.total))).join(''):''}`))}
${m.dueSoon||m.recheck?cap(`마감 임박 ${m.dueSoon}건 · 재확인 권장 ${m.recheck}건`):''}${receiptOf(items)?btn('영수증 만들기','open-receipt',{},'wide'):''}`];
 },

 channel({ch:id}){
  const ch=channelOf(id),rec=state.check[id]??{},d={ch:id},fact=(q,a)=>aux(`<b>${q}</b><br>${a}`,'gap');
  if(!ch)return['조회 요청',aux('조회처를 찾을 수 없어요.')];
  return[ch.name,`${between('내 점검 상태',channelPill(channelState(ch,rec,condOf()),rec))}${rec.status==='auth'?caution('인증 대기 상태예요. 공식 사이트에서 직접 확인해 주세요.'):''}
${card(fact('왜 필요한가요',ch.why)+fact('무엇을 알 수 있나요',ch.gain)+fact('무엇을 하나요',`${ch.todo}, ${ch.min??3}분쯤`)+fact('안 해도 되나요?','네, 다른 혜택은 그대로 볼 수 있어요.'),'gap')}
${rec.lastCheckedAt?aux(`지난 확인: ${monthDay(rec.lastCheckedAt)} · ${{yes:'받을 것이 있어요',no:'없어요'}[rec.found]??'결과 모름'}${rec.resultSummary?' · '+esc(rec.resultSummary):''}`):''}
${btn('공식 사이트에서 직접 확인하기','ask-open',{url:ch.url,site:1},'primary wide')}<div class="gap"></div>${ask('피클에게 점검 부탁하기','channel',d)}${askNote('check:'+id)}
${part('확인한 결과',input('note-'+id,'note',id,'type="text" maxlength="30" placeholder="20자 안팎 요약 (예: 신청 기간 확인)" aria-label="확인 결과 요약"')
    +btns(btn('받을 것이 있어요','channel-result',{...d,found:'yes'}),btn('없어요','channel-result',{...d,found:'no'}))+btns(btn('나중에 하기','snooze-channel',d,'text'),btn('나와 상관없는 곳이에요','channel-na',d,'text')))}`];
 },

 apply({id,mode}){
  const p=state.p[id],f=form.apply,date=(k,label,kind=DATE)=>field('ap-'+k,label,input('ap-'+k,'apply',k,kind));
  if(!p)return['신청·결과 입력',aux('공고를 찾을 수 없어요.')];
  const sure=sureGrant(p),head=`<p class="title">${esc(p.title)}</p>`;
  if(mode==='apply')return['신청했어요',`${head}${date('appliedOn','신청일')}${date('resultOn','발표일 (모르면 비워 두세요)')}${cap('발표일을 비우면 신청한 지 14일 뒤에 결과를 여쭤봐요.')}${foot('저장','save-apply',{id})}`];
  if(mode==='renew')return['다음 회차 만들기',`${head}${aux('지난 수령 기록은 그대로 남고, 날짜를 비운 새 공고가 만들어져요.')}${date('openOn','열리는 날')}${date('openMonth','또는 여는 달',MONTH)}
${cap("열리는 날이나 달을 적으면 그때 '열렸는지 확인'이 오늘 할 일에 올라요.")}${foot('다음 회차 만들기','save-renew',{id})}`];
  return['결과 입력',`${head}<p class="label">결과가 어떻게 됐나요?</p>${choices({won:'선정됐어요',rejected:'선정되지 않았어요',later:'아직 몰라요'},f.choice,'result-choice',{},'one')}<div class="gap"></div>${{
   won:()=>field('ap-grant','받을 금액 (원)',input('ap-grant','apply','grant','type="text" inputmode="numeric" placeholder="예: 1000000"'),sure===0?'돈이 아닌 지원이라 0원으로 두면 돼요.':sure?'정액은 금액을 채워 뒀어요. 실제와 다르면 고쳐 주세요.':'상한형·변동형은 실제 받을 금액을 적어야 저장돼요.')
    +date('payOn','처음 들어오는 날 (모르면 비워 두세요)')+date('renewOn','다음에 다시 신청할 수 있는 날 (선택)')+foot('저장','save-result',{id}),
   rejected:()=>foot('선정되지 않았어요로 저장','save-result',{id}),later:()=>cap('발표일을 그대로 두고 7일 뒤에 다시 여쭤봐요.')+foot('아직 몰라요로 저장','save-result',{id}),
  }[f.choice]?.()??''}`];
 },

 settings(){
  const{theme='dark',brief:on='off'}=state.ui,r=form.restore,block=(title,note,body)=>part(title,`${aux(note)}<div class="gap"></div>${body}`);
  return['설정',`${part('화면 밝기',choices({dark:'어둡게',light:'밝게',system:'기기 설정'},theme,'set-theme',{},'three'))}
<div class="row gap">${two('금액 가리기','남에게 화면을 보일 때 숫자를 점으로 바꿔요')}${tap('switch','toggle-hideamt',{},'<i></i>',`role="switch" aria-checked="${masked()}" aria-label="금액 가리기"`)}</div>
${block('알림 부탁','채팅으로 브리핑을 부탁해요. 기본은 주 1회예요.',`${ask('주 1회 브리핑 부탁하기','briefWeekly')}${ask('매일로 부탁하기','briefDaily')}${on==='off'?'':between(`지금 설정: ${on==='weekly'?'주 1회':'매일'}`,btn('끄기','brief-off',{},'text'))}`)}
${block('백업과 복원','공고, 진행, 조건, 점검, 설정을 파일 하나로 담아요. 제안과 버전 기록은 빼요.',`${btns(btn('파일로 저장','backup'),'<label class="btn" for="restore-file">백업 파일 고르기</label><input type="file" id="restore-file" accept="application/json,.json">')}
${r?.err?`<p class="err">${r.err}</p>`:r?card(aux(`새로 넣을 것 ${r.add.length}건, 바꿀 것 ${r.update.length}건, 그대로 둘 것 ${r.skip.length}건, 읽지 못한 것 ${r.bad.length}건`)+btns(btn('합치기','merge-apply',{},'primary'),btn('취소','restore-cancel',{},'text')),'gap'):''}`)}
${block('처음 화면','세 번만 누르면 지금 급한 것과 먼저 볼 곳이 나와요. 이미 저장한 조건은 바뀌지 않아요.',btn('30초 퀵 진단 해 보기','open-quick',{},'wide'))}
${block('함께 쓰는 앱','큰돈은 받을거리, 잔돈은 응모통장.<br>작은 선물은 응모통장에서 챙겨요. 같은 사람이 만들었어요.',ask('응모통장 찾아보기','eungmo'))}
${part('예시와 초기화',btns(state.sample?btn('예시 비우기','open-sure',{kind:'sample'}):state.cond||Object.keys(state.p).length?'':btn('예시 다시 보기','sample-again'),btn('전체 초기화','open-sure',{kind:'all'},'text warn')))}
${state.broken.length?block(`읽지 못한 기록 ${state.broken.length}건`,'형식이 깨진 기록은 버리지 않고 여기 남겨 뒀어요. 원문을 보고 복사하거나 지울 수 있어요.',state.broken.map(({key,raw})=>
    card(`<p class="cap">${esc(key)}</p><pre class="raw">${esc(raw)}</pre>${btns(btn('복사','copy-raw',{key}),btn('지우기','open-sure',{kind:'record',key},'text warn'))}`)).join('')):''}
${cap(`${SAVED_AT} ${NOT_SAVED}은 저장하지 않아요.`)}${NOTICE}`];
 },

 ask({kind,id,ch}){ // 보내는 링크는 시트 아래 #asks에 있는 고정 링크다. 여기서는 무엇을 보내는지 알려 준다
  const[title,note]=ASK[kind],what=kind==='recheck'?titleOf(id):kind==='channel'?channelOf(ch)?.name:'',ready=!form.askErr;
  return['피클에게 부탁하기',`<p class="title">${title}</p>${what?`<p><b>${what}</b></p>`:''}${aux(note)}
${ready?`${between('<b>채팅으로 보낼 문장</b>',btn('복사','copy-prompt',{kind},'text'),'')}<p class="say">${esc(sentence(kind))}</p>
${askNote(askKey({kind,id,ch}))}${cap('눌러도 채팅으로 넘어가지 않으면 피클 앱에서 열거나, 문장을 복사해 채팅에 붙여 넣어 주세요.')}`:`<p class="err gap">${form.askErr}</p>`}`];
 },

 receipt(){
  const r=receiptOf(evaluateAll(state)),hide=form.receipt.hide??masked();
  if(!r)return['영수증 만들기',aux('담아 둔 공고가 없어 만들 것이 없어요.')];
  const paper=receiptPaper({...r,hide});
  return['내 받을거리 영수증',`<img class="paper" src="${paper.src}" alt="${esc(paper.alt)}" width="1080" height="1350">
<a class="btn primary wide" href="${paper.src}" download="badeulgeori-receipt.png">그림 저장</a>
${cap('이름, 지역, 공고 이름은 넣지 않았어요. 저장이 안 되면 그림을 길게 눌러 주세요.')}
${r.expected&&(r.eligible||r.doing)?`<div class="row gap">${two('금액 빼기','금액 대신 신청 후보가 몇 건인지 보여 줘요')}${tap('switch','receipt-hide',{},'<i></i>',`role="switch" aria-checked="${hide}" aria-label="금액 빼기"`)}</div>`:''}
${r.sample?card(`${aux("예시로 만든 영수증이라 '예시' 표시가 붙어요. 내 공고를 담으면 내 금액으로 바뀌어요.")}${btns(btn('30초 퀵 진단','open-quick'))}`,'gap'):btns(btn('함께 올릴 글 복사','copy-caption',{hide:hide?1:null}))}`];
 },

 sure({kind,id,key,url,site}){
  const[title,text,yes,look='danger']={
   notice:['공고를 지울까요?',`${titleOf(id)}\n서류 체크와 메모도 함께 지워져요.`,'지우기'],record:['이 기록을 지울까요?',`${esc(key)}\n지우면 되돌릴 수 없어요.`,'지우기'],
   sample:['예시를 비울까요?','예시 화면을 끄고 내 조건을 입력해요.','예시 비우기','primary'],open:[site?'공식 사이트를 열까요?':'공고를 열까요?',`${esc(url&&safeUrl(url).host)}\n로그인과 신청은 공식 사이트에서 직접 해 주세요.`],
   all:['모든 기록을 지울까요?',`공고 ${Object.keys(state.p).length}건, 진행 ${Object.values(state.u).filter(u=>!inStage(u,'none')).length}건, 조건, 점검 기록, 설정이 지워져요.\n다른 기기에서도 사라져요.`,'지우기'],
  }[kind];
  return[title,`<p class="confirm">${text}</p>${kind==='all'?btn('먼저 백업하기','backup',{},'wide'):''}<div class="btns even">${btn('그만두기','close-sheet')}${
   yes?btn(yes,'confirm-yes',{kind,id,key},look):`<a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener" data-act="ext-open">열기</a>`}</div>`];
 },

 copy:({text})=>['글 복사',`${aux('길게 눌러 복사해 주세요.')}<textarea id="copy-text" class="input" rows="8" readonly aria-label="복사할 글">${esc(text)}</textarea>`],
};

const PREPARE={ // 시트를 열 때 넣어 둘 첫 값. 적던 것이 있으면 그대로 이어 쓴다
 cond(){
  const mode=state.cond&&!state.sample?'edit':'first',d=state.draft.cond??{},c={...(mode==='edit'&&state.cond),...d},known=!c.sigungu||SIGUNGU[c.sido]?.includes(c.sigungu);
  if(!form.cond.dirty||form.cond.mode!==mode)form.cond={mode,birthYear:'',ageBand:'',sido:'',housing:'',status:[],gender:'none',...c,sigungu:known?c.sigungu??'':'직접',custom:known?'':c.sigungu,filled:BASIC.filter(k=>d[k]!=null)};
 },
 edit({id}){
  if(form.edit.dirty&&form.edit.id===id)return;
  const p=state.p[id]??{},a=p.amount??{},rules=p.rules??[],top=f=>rules.find(r=>r?.f===f); // 바깥에 있는 조건만 칸으로 옮긴다
  const age=top('age'),region=top('region'),status=top('status'),income=top('incomeBracket'),level=Object.keys(INCOME).find(k=>income&&String(INCOME[k])===String(income.v));
  const rival=Object.values(state.p).find(o=>o.id!==id&&p.conflictGroup&&o.conflictGroup===p.conflictGroup)?.id??'';
  form.edit={...p,...a,id,form:p.form??'cash',effort:p.effort??'docs',period:p.period??'open',type:a.type??'fixed_once',ageMin:age?.min,ageMax:age?.max,region:region&&[].concat(region.v).join(', '),statuses:status?[].concat(status.v):[],income:level??'',
   docs:p.docs?.join(', '),rival,rivalWas:rival,free:!!p.rules&&!rules.length,age,rest:rules.filter(r=>![age,region,status,level&&income].includes(r))}; // 칸이 없는 조건은 그대로 둔다
 },
 apply({id,mode}){
  if(!form.apply.dirty||form.apply.id!==id||form.apply.mode!==mode)form.apply={id,mode,appliedOn:day(),resultOn:state.u[id]?.resultOn,grant:state.p[id]&&sureGrant(state.p[id])};
 },
 ask({kind,id,ch}){ // 고른 공고와 조회처는 bf:ask에 적어 둔다. 문장에는 '방금 고른'이라고만 쓴다
  const note={recheck:{'방금 고른 공고':'bf:p:'+id,'적을 곳':'bf:draft:p:'+id},channel:{'방금 고른 조회처':channelOf(ch)?.name,주소:channelOf(ch)?.url,'적을 곳':'bf:check:'+ch}}[kind];
  const done=!note?{ok:true}:canWrite()?save('bf:ask',note):{why:'readonly'};
  form.askErr=done.ok?'':WHY[done.why]??'저장하지 못했어요';
 },
 receipt(){form.receipt={};},
 detail(){form.pick={};},
 settings(){form.restore=null;},
};
