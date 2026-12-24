'use strict'; // 그리기, 누르는 동작, 저장. 맨 마지막에 읽는다
// ════════ 그리기 ════════
const calm=matchMedia('(prefers-reduced-motion: reduce)'),bright=matchMedia('(prefers-color-scheme: light)');
const mark=el=>el.id?'#'+CSS.escape(el.id):Object.entries(el.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join('');
function paint(box,html){ // 다시 그려도 보던 위치, 펼친 칸, 누르던 버튼이 그대로 남는다
 const now=document.activeElement,spot=box.contains(now)?mark(now):'',y=box.scrollTop,open=[...box.querySelectorAll('details[open]')].map(d=>d.id);
 box.innerHTML=html;
 for(const id of open)box.querySelector('#'+id)?.setAttribute('open','');
 box.scrollTop=y;
 if(spot&&(now.tagName==='BUTTON'||matchMedia('(pointer: fine)').matches))box.querySelector(spot)?.focus({preventScroll:true});
}
let shown=null; // 직전에 보인 예상 금액. 바뀌면 숫자가 넘어간다
function countUp(to){
 const el=$('hero-num'),from=shown,start=performance.now();
 shown=to;
 if(el&&from!==null&&from!==to&&!masked()&&!calm.matches)requestAnimationFrame(function step(now){
  const p=Math.min(1,Math.max(0,now-start)/500);
  el.textContent=won(Math.round(from+(to-from)*(1-(1-p)**3)));
  if(p<1&&el.isConnected)requestAnimationFrame(step);
 });
}
function applyTheme(){
 const pick=state.ui.theme??'dark';
 document.documentElement.dataset.theme=pick==='light'||(pick==='system'&&bright.matches)?'light':'dark';
}
function renderAll(){
 const items=evaluateAll(state),b=badges(items,state);
 applyTheme();
 paint($('view'),{today:viewToday,find:viewFind,progress:viewProgress,me:viewMe}[ui.tab](items)+NOTICE);
 if(ui.tab==='today')countUp(calcAmountSummary(items).expected);
 const item=(tab,name,n,label)=>tap('tab-item','goto',{tab},`${icon(tab)}${name}${n?`<em aria-label="${label}">${n===true?'':n}</em>`:''}`,ui.tab===tab?'aria-current="page"':'');
 $('tabbar').innerHTML=`<div>${item('today','오늘')}${item('find','찾기',b.find,`새 공고 ${b.find}건`)}${tap('tab-item','open-edit',{},`<span class="plus">${icon('plus')}</span>`,'aria-label="공고 추가"')}${
  item('progress','진행함',b.doing,`처리할 일 ${b.doing}건`)}${item('me','내 조건',b.me,'피클이 적어 둔 조건 제안이 있어요')}</div>`;
 drawSheet();
}
let toastTimer,undoLast=null;
function toast(msg,{note,undo=null,chat}={}){ // 되돌리기는 5초 동안만
 undoLast=undo;
 $('toast').innerHTML=`<span class="grow">${esc(msg)}${note?`<br><span class="cap">${note}</span>`:''}</span>${chat?btn('채팅으로도 받기','open-settings',{},'text'):''}${undo?btn('되돌리기','toast-undo',{},'text'):''}`;
 $('toast').classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(hideToast,undo?5000:3000);
}
const hideToast=()=>{$('toast').classList.remove('show');undoLast=null;};

// ════════ 시트 여닫기: 뒤로 가기, 바깥 누르기, 아래로 쓸기, Esc로 닫는다 ════════
const sheets=[];
let opener='';
function openSheet(name,data={},swap=false){
 form.err='';
 PREPARE[name]?.(data);
 if(sheets.length)sheets.at(-1).y=$('sheet-body').scrollTop;else opener=mark(document.activeElement);
 if(swap)sheets.pop();
 sheets.push({name,data});
 try{history[swap?'replaceState':'pushState']({bf:sheets.length},'');}catch{ /* 막힌 환경에서도 시트는 열린다 */ }
 showSheet();
}
function closeSheet(n=1){
 const back=sheets.length&&history.state?.bf===sheets.length;
 dropTo(sheets.length-n);
 if(back)history.go(-n);
}
function dropTo(depth){
 if(depth<0||depth>=sheets.length)return;
 sheets.length=depth;
 form.err='';
 showSheet();
}
function drawSheet(fresh){
 if(!sheets.length)return;
 const{name,data,y=0}=sheets.at(-1),[title,body]=SHEETS[name](data),box=$('sheet-body');
 if(fresh)box.innerHTML='';
 $('sheet').dataset.sheet=name;
 $('asks').hidden=name!=='ask'||!!form.askErr;
 for(const a of $('asks').children)a.hidden=a.dataset.ask!==data.kind;
 $('sheet-title').textContent=title;
 paint(box,body+(['sure','ask'].includes(name)?'':`<div class="row center">${btn('닫기','close-sheet',{},'text')}</div>`));
 if(!fresh)return;
 if(name==='edit'&&data.id)$('ed-more').open=true;
 box.scrollTop=y;
 $('sheet-title').focus({preventScroll:true});
 if(name==='copy'){$('copy-text').focus();$('copy-text').select();}
}
function showSheet(){
 const root=$('sheet-root'),open=sheets.length>0;
 $('shell').inert=open;
 if(open){root.hidden=false;drawSheet(true);requestAnimationFrame(()=>root.classList.toggle('open',sheets.length>0));return;}
 root.classList.remove('open');
 setTimeout(()=>{root.hidden=!sheets.length;},calm.matches?0:260);
 if(opener)document.querySelector(opener)?.focus({preventScroll:true});
}
let dragY=null;
const sheetEl=$('sheet'),quiet={passive:true};
sheetEl.addEventListener('touchstart',e=>{
 const body=$('sheet-body'),free=!body.contains(e.target)||(body.scrollTop<=0&&!e.target.closest('input,select,textarea'));
 dragY=free&&e.touches.length===1?e.touches[0].clientY:null;
},quiet);
sheetEl.addEventListener('touchmove',e=>{
 if(dragY===null)return;
 const dy=e.touches[0].clientY-dragY;
 if(dy<0)dragY=null; // 위로 밀기 시작하면 내용을 스크롤하는 것으로 본다
 sheetEl.style.cssText=dy>0?`transition:none;transform:translateY(${dy}px)`:'';
},quiet);
for(const type of['touchend','touchcancel'])sheetEl.addEventListener(type,e=>{
 const far=dragY!==null&&type==='touchend'&&e.changedTouches[0].clientY-dragY>90;
 dragY=null;
 sheetEl.style.cssText='';
 if(far)closeSheet();
},quiet);
addEventListener('popstate',()=>dropTo(history.state?.bf??0));
addEventListener('keydown',e=>{
 if(!sheets.length)return;
 if(e.key==='Escape'){e.preventDefault();closeSheet();}
 if(e.key!=='Tab')return; // Tab은 시트 안에서만 돈다
 const list=[...sheetEl.querySelectorAll('button,a,input,select,textarea,summary')].filter(el=>!el.disabled&&el.offsetParent),now=document.activeElement;
 if(now===(e.shiftKey?list[0]:list.at(-1))||(e.shiftKey&&now===$('sheet-title'))){e.preventDefault();list.at(e.shiftKey?-1:0).focus();}
});
const view=window.visualViewport;
view?.addEventListener('resize',()=>{ // 키보드가 올라오면 시트도 올리고, 적던 칸을 보이게 한다
 const el=document.activeElement,kb=/INPUT|TEXTAREA/.test(el?.tagName)?Math.round(innerHeight-view.height-view.offsetTop):0,up=kb>80;
 document.documentElement.style.setProperty('--kb',(up?kb:0)+'px');
 if(up&&sheets.length)el.scrollIntoView({block:'center'});
});

// ════════ 저장: 모든 쓰기는 commit 하나를 거친다 ════════
let sampleNoted=false,sent=false; // sent는 방금 피클에게 보내기를 눌렀는지
const reload=()=>{state=read();renderAll();};
function canWrite(){
 const meta=parse(localStorage.getItem('bf:meta'))??{};
 if(meta.v>VERSION){toast(WHY.readonly);return false;} // 다른 기기의 앱이 더 새것이면 읽기만 한다
 if(meta.v==null&&allKeys().some(k=>/^bf:(cond|p:)/.test(k)))save('bf:meta',{...meta,v:VERSION,history:meta.history??[]});
 return true;
}
function commit(changes,msg,opt={}){ // changes는 { key: 바뀐 칸 }. null이면 그 기록을 지운다
 if(!canWrite())return false;
 const demo=state.sample&&!changes['bf:set:ui'],old=state,raws=Object.keys(changes).map(k=>[k,localStorage.getItem(k)]); // 예시에서는 설정만 저장하고 나머지는 화면에서만 바꾼다
 const undo=()=>{
  if(!demo)for(const[k,raw]of raws)if(raw===null)localStorage.removeItem(k);else localStorage.setItem(k,raw);
  state=old.sample?old:read();
  renderAll();
 };
 if(!demo)for(const[key,change]of Object.entries(changes)){
  const done=change?patch(key,change):localStorage.removeItem(key);
  if(done&&!done.ok){undo();toast(WHY[done.why]??'저장하지 못했어요');return false;}
 }
 state=state.sample?withChange(state,changes):read();
 if(msg)toast(msg,{...opt,undo,note:demo&&!sampleNoted?'예시에서 바뀐 내용은 저장하지 않아요':''});
 if(demo)sampleNoted=true;
 renderAll();
 return true;
}
const saveU=(id,change,msg,opt)=>commit({['bf:u:'+id]:change},msg,opt);
const saveP=(id,change,msg)=>commit({['bf:p:'+id]:change},msg);
const saveUi=(change,msg)=>commit({'bf:set:ui':change},msg);
const saveCheck=(ch,change,msg)=>commit({['bf:check:'+ch]:change},msg);
const fail=msg=>{form.err=msg;drawSheet();};
function badDate(){ // 연도가 이상하거나 반만 적은 날짜가 있으면 저장하지 않고 알린다
 const el=sheetEl.querySelector('[type=date]:invalid, [type=month]:invalid');
 if(el)fail(`${DATE_NAME[el.dataset.k]}을 다시 확인해 주세요.`);
 return!!el;
}

function saveCond(){
 const change=condChange(),first=state.sample||!state.cond;
 if(change.sigungu&&!FITS.sigungu(change.sigungu))return fail('시·군·구로 끝나는 이름을 적어 주세요 (예: 한빛시)');
 if(!BASIC.some(k=>k!=='gender'&&change[k]))return fail('한 가지 이상 골라 주세요.');
 if(state.sample)state=load(); // 예시를 끝내고 내 기록으로 넘어간다
 if(!commit({'bf:cond':change,'bf:draft:cond':null},'조건을 저장했어요'))return;
 form.cond={};
 closeSheet(sheets.length);
 if(first)go('today');
}
function saveEdit({id}){
 const f=form.edit,old=state.p[id],other=state.p[f.rival],word=k=>String(f[k]??'').trim()||null,list=k=>(word(k)??'').split(/[,，]|또는/).map(x=>x.trim()).filter(Boolean);
 const limit=k=>word(k)?num(f[k]):undefined,value=num(f.value),region=list('region'),evidence=word('evidence');
 if(!word('title'))return fail('제목을 적어 주세요.');
 if(!f.cat)return fail('분야를 골라 주세요.');
 if(badDate())return;
 if(evidence&&!/^https:\/\//i.test(evidence))return fail('공고 주소는 https로 시작하는 주소를 적어 주세요.');
 const texts=['title','org','docs','region','note','ageMin','ageMax'].map(word).join(' ');
 if(hasPII(texts))return fail(WHY.pii);
 const age={...f.age,f:'age',min:limit('ageMin'),max:limit('ageMax')};
 const rules=[age.min??age.max?age:null,region.length&&{f:'region',v:region},f.statuses.length&&{f:'status',v:f.statuses},f.income&&{f:'incomeBracket',v:INCOME[f.income]},...f.rest].filter(Boolean);
 const group=f.rival===f.rivalWas?old?.conflictGroup??null:other?other.conflictGroup??old?.conflictGroup??'g'+newId().slice(-4):null; // 둘 다 그룹이 없으면 두 공고만의 이름을 새로 짓는다
 const key=id||newId(),changes={['bf:p:'+key]:{
  title:word('title'),org:word('org'),cat:f.cat,form:f.form,effort:f.effort,period:f.period,openOn:word('openOn'),openMonth:word('openMonth'),due:word('due'),dueTime:old?.dueTime??null,
  amount:f.type==='variable'||f.type==='non_cash'?{type:f.type,note:word('note')}:!value?null:{type:f.type,value,...(f.type==='monthly_term'&&{months:num(f.months)||null})},
  conflictGroup:group,rules:f.free?[]:rules.length?rules:null,docs:list('docs'),verifyChannel:old?.verifyChannel??null,evidence,checkedAt:day(),confirmed:true,by:'user',
 }};
 if(other&&group!==(other.conflictGroup??null))changes['bf:p:'+other.id]={conflictGroup:group};
 if(state.sample&&!id)state=load(); // 내 공고를 처음 적으면 예시를 끝낸다
 if(commit(changes,id?'공고를 고쳤어요':'공고를 추가했어요')){form.edit={};closeSheet();}
}
const done=ok=>{if(ok){form.apply={};closeSheet();}};
function saveApply({id}){
 const f=form.apply,at=f.resultOn||null,next=moveStage(state.p[id],state.u[id]??{},'applied',{appliedOn:f.appliedOn||day(),resultOn:at});
 if(badDate())return;
 if(!next)return fail('지금 단계에서는 신청 완료로 옮길 수 없어요.');
 askApplied=null;
 done(saveU(id,next,`신청 완료로 옮겼어요. ${at?monthDay(at)+'에':'14일 뒤에'} 결과를 물어볼게요`));
}
function saveResult({id}){
 const f=form.apply,p=state.p[id],u=state.u[id]??{},grant=num(f.grant);
 if(f.choice==='later')return done(saveU(id,{askOn:addDays(day(),7)},'아직 몰라요. 7일 뒤에 다시 물어볼게요'));
 if(f.choice==='rejected')return done(saveU(id,moveStage(p,u,'rejected'),'미선정으로 기록했어요. 다음 회차를 준비해 보세요'));
 if(!grant&&sureGrant(p)!==0)return fail('실제 받을 금액을 적어 주세요.');
 if(badDate())return;
 done(saveU(id,moveStage(p,u,'won',{grant,payOn:f.payOn||null,...(f.renewOn&&{renewOn:f.renewOn})}),'받는 중으로 옮겼어요. 입금일이 되면 알려 드려요'));
}
function saveRenew({id}){
 const f=form.apply,key=newId();
 if(badDate())return;
 if(!f.openOn&&!f.openMonth)return fail('열리는 날이나 달을 하나 적어 주세요.');
 done(saveP(key,{...renewCopy(state.p[id]),id:key,openOn:f.openOn||null,openMonth:f.openOn?null:f.openMonth,confirmed:true,by:'user',checkedAt:day()},'다음 회차를 만들었어요. 지난 수령 기록은 그대로 남아 있어요'));
}
function copyText(text){ // 복사가 막혀 있으면 길게 눌러 복사하는 글상자를 연다
 const box=Object.assign(document.createElement('textarea'),{value:text,readOnly:true});
 box.style.cssText='position:fixed;top:0;opacity:0';
 document.body.append(box);
 box.select();
 box.setSelectionRange(0,text.length);
 let ok=false;
 try{ok=document.execCommand('copy');}catch{ /* 아래에서 글상자를 연다 */ }
 box.remove();
 if(ok)toast('복사했어요');else openSheet('copy',{text});
}
function backup(){
 const file=exportFile();
 if(!Object.keys(file.data).length)return toast('아직 내 기록이 없어요');
 const a=Object.assign(document.createElement('a'),{download:`받을거리-백업-${day()}.json`,href:URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))});
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 toast('백업 파일을 만들었어요');
}
async function readBackup(input){
 const text=await input.files[0]?.text().catch(()=>null),data=parse(text);
 form.restore=text===null?{err:'파일을 읽지 못했어요'}:data?.app!=='bf'||!isRecord(data.data)?{err:'받을거리 백업 파일이 아니에요'}
  :!Object.keys(data.data).length?{err:'넣을 기록이 없어요'}:{...mergePreview(data),file:data};
 drawSheet();
}

// ════════ 누르는 동작: 버튼의 data-act가 아래 이름이다. open-으로 시작하면 그 이름의 시트를 연다 ════════
const go=tab=>{ui.tab=tab;ui.find.searching=false;renderAll();scrollTo(0,0);};
const setUi=(box,change)=>{Object.assign(box,change);renderAll();};
const setForm=(f,k,v)=>{form[f][k]=v;form[f].dirty=true;form.err='';drawSheet();};
const toggle=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
const move=(id,to,msg)=>{const next=moveStage(state.p[id],state.u[id]??{},to);if(next)saveU(id,next,msg);};
const closeIfDone=()=>{if(sheets.at(-1)?.name==='new'&&!newList(evaluateAll(state)).length)closeSheet();};

const ACTIONS={
 goto:d=>go(d.tab),
 'goto-find':({to})=>{closeSheet(sheets.length);Object.assign(ui.find,NO_FILTER,{soon:to==='soon',hidden:false,q:''},to!=='soon'&&{tab:to});go('find');},
 flip:({box,k})=>{const o={find:ui.find,me:ui.me,form}[box];setUi(o,{[k]:!o[k]});},
 'toggle-cat':d=>setUi(ui,{cat:ui.cat===d.cat?null:d.cat}),
 'close-sheet':()=>closeSheet(),
 'ask-open':({url,site,ask})=>{
  const u=safeUrl(url);
  if(u?.host==='example.com')toast('예시 공고라 열 수 있는 페이지가 없어요');
  else if(u)openSheet('sure',{kind:'open',url:u.href,site,ask});
  else toast('공식 주소인지 확인해 주세요');
 },
 'ext-open':()=>{opened=sheets.at(-1).data.ask;setTimeout(()=>closeSheet(sheets.length),30);},
 'confirm-yes':({kind,id,key})=>{
  if(kind==='sample'){patch('bf:meta',{v:VERSION,sampleOff:true});reload();openSheet('cond',{},true);return;}
  closeSheet(kind==='record'?1:sheets.length);
  if(kind==='notice'){commit({['bf:p:'+id]:null,['bf:u:'+id]:null,['bf:draft:p:'+id]:null},'지웠어요');return;}
  for(const k of kind==='all'?allKeys():[key])localStorage.removeItem(k);
  reload();
  toast(kind==='all'?'모든 기록을 지웠어요':'기록을 지웠어요');
 },
 'toast-undo':()=>{const undo=undoLast;hideToast();undo?.();},
 'sample-again':()=>{patch('bf:meta',{v:VERSION,sampleOff:false});closeSheet(sheets.length);reload();toast('예시 화면을 다시 켰어요');},

 'act-do':({id,do:what})=>{ // 오늘 할 일의 버튼
  const link=state.p[id].evidence,mode={'결과 입력':'result','신청했나요?':'apply','다시 신청':'renew'}[what];
  if(what==='받았어요')ACTIONS['mark-paid']({id});
  else if(what==='준비 시작')ACTIONS['start-ready']({id});
  else if(what==='서류 챙기기'){ui.prog='all';go('progress');$('pcard-'+id)?.scrollIntoView({block:'center'});}
  else if(what==='신청하기'&&safeUrl(link))ACTIONS['ask-open']({url:link,ask:id});
  else if(mode)openSheet('apply',{id,mode});else openSheet('detail',{id});
 },
 'apply-yes':()=>{const id=askApplied;askApplied=null;renderAll();openSheet('apply',{id,mode:'apply'});},
 'apply-no':()=>{askApplied=null;renderAll();toast('알겠어요. 나중에 신청할 수 있어요');},
 answer:({key,val,id})=>{const change=answerChange(state,key,val,id);commit(change,changeText(state,change));},
 'skip-q':({key})=>commit({'bf:cond':{skip:{...state.cond?.skip,[key]:addDays(day(),14)}}},'14일 동안 다시 묻지 않아요'),

 'find-search':()=>{setUi(ui.find,{searching:true,soon:false});$('find-q').focus();},
 'find-search-close':()=>setUi(ui.find,{searching:false,q:''}),
 'find-tab':d=>setUi(ui.find,{tab:d.val,hidden:false}),
 'find-panel':d=>setUi(ui.find,{panel:ui.find.panel===d.group?null:d.group}),
 'find-toggle-opt':d=>setUi(ui.find,{[d.group]:toggle(ui.find[d.group],d.val)}),
 'find-clear-filters':()=>setUi(ui.find,NO_FILTER),
 star:({id})=>{const on=!state.u[id]?.save;saveU(id,{save:on},on?'관심에 담았어요':'관심을 뺐어요');},
 hide:({id})=>{if(saveU(id,{hide:true},'숨겼어요. 제외·마감 맨 아래에서 되돌릴 수 있어요'))closeSheet();},
 unhide:({id})=>saveU(id,{hide:false},'다시 보여 드려요'),
 'notify-open':({id})=>saveU(id,{save:true},'관심에 담았어요. 열린 날부터 3일 동안 오늘 할 일에 올려요',{chat:true}),
 'accept-new':({id})=>{if(saveP(id,{confirmed:true,by:'user'},'담았어요. 오늘 화면과 지표에 반영돼요'))closeIfDone();},
 'dismiss-new':({id})=>{if(saveU(id,{hide:true},'관심 없음으로 숨겼어요'))closeIfDone();},
 'accept-all-new':()=>{
  const fit=newList(evaluateAll(state)).filter(i=>i.m.status==='eligible');
  if(commit(Object.fromEntries(fit.map(i=>['bf:p:'+i.p.id,{confirmed:true,by:'user'}])),`${fit.length}건을 담았어요`))closeSheet();
 },
 'new-later':()=>{if(++sheets.at(-1).data.idx<newList(evaluateAll(state)).length)drawSheet(true);else closeSheet();},

 'prog-filter':d=>setUi(ui,{prog:d.val}),
 'start-ready':({id})=>{const n=state.p[id].docs.length;move(id,'ready',`준비 중으로 옮겼어요${n?`. 서류 ${n}개를 챙겨 주세요`:''}`);},
 'move-stage':({id,to})=>move(id,to,to==='none'?'준비를 취소했어요. 체크한 서류는 남아 있어요':'심사 중으로 옮겼어요'),
 'mark-paid':({id,times=1})=>{const u=state.u[id],next=markPaid(state.p[id],u,+times);saveU(id,next,`${won(next.got-(u.got??0))}을 받은 돈에 더했어요`);},
 'toggle-doc':({id,doc})=>{const docs=toggle(state.u[id]?.docs??[],doc);saveU(id,{docs},docs.includes(doc)?`${doc} 챙겼어요`:`${doc} 체크를 풀었어요`);},
 'add-doc':({id})=>{
  const name=String(form.doc[id]??'').trim();
  if(!name)return toast('서류 이름을 적어 주세요');
  if(saveP(id,{docs:[...new Set([...state.p[id].docs,name])]},'서류 목록에 더했어요')){form.doc[id]='';renderAll();}
 },
 'remove-doc':({id,doc})=>{const rest=list=>(list??[]).filter(x=>x!==doc);commit({['bf:p:'+id]:{docs:rest(state.p[id].docs)},['bf:u:'+id]:{docs:rest(state.u[id]?.docs)}},'서류 목록에서 뺐어요');},
 'save-apply':saveApply,'save-result':saveResult,'save-renew':saveRenew,'result-choice':d=>setForm('apply','choice',d.val),

 'me-toggle':d=>setUi(ui.me,{open:ui.me.open===d.key?null:d.key,pick:null}),
 'me-pick':d=>setUi(ui.me,{pick:condOf()[d.key]===d.val?null:d.val}),
 'me-save':d=>{Object.assign(ui.me,{open:null,pick:null});ACTIONS.answer(d);},
 'cond-status':d=>setForm('cond','status',toggle(form.cond.status,d.val)),'cond-set':d=>setForm('cond',d.k,d.val),'cond-save':saveCond,
 'snooze-channel':({ch})=>{const next=snooze(state.check[ch]);saveCheck(ch,next,['14일 뒤에 다시 권해요','60일 뒤에 다시 권해요'][next.tries-1]??'홈에서는 더 권하지 않아요. 내 조건에는 남아 있어요');},
 'channel-result':({ch,found})=>{if(saveCheck(ch,checked(found,String(form.note[ch]??'').trim()),found==='yes'?'받을 것이 있어요로 저장했어요':'없어요로 저장했어요'))setForm('note',ch,'');},
 'channel-na':({ch})=>{if(saveCheck(ch,{status:'na'},'숨긴 조회처로 옮겼어요. 내 조건 맨 아래에서 되돌릴 수 있어요'))closeSheet();},
 'channel-restore':({ch})=>saveCheck(ch,{status:'later',snoozeUntil:null,tries:0},'다시 보여 드려요'),

 'set-ok':({id,ok})=>saveU(id,{ok},ok==='yes'?'공고에서 대상이라고 확인했어요':'공고에서 대상이 아니라고 확인했어요'),
 'clear-ok':({id})=>saveU(id,{ok:undefined,a:undefined},'직접 답한 결과를 지웠어요'),
 'save-memo':({id})=>{const memo=form.memo[id]??state.u[id]?.memo??'';if(hasPII(memo))return fail(WHY.pii);form.err='';if(saveU(id,{memo},'메모를 저장했어요'))delete form.memo[id];},
 'apply-draft':({id})=>{
  const d=draftOf(id),keys=draftDiff(state.p[id],d).map(x=>x.k).filter(k=>form.pick[k]!==false),next=applyDraft(state.p[id],d,keys);
  if(!keys.length)toast('반영할 칸을 하나 이상 골라 주세요');
  else commit({['bf:p:'+id]:next.p,...(next.u&&{['bf:u:'+id]:next.u}),['bf:draft:p:'+id]:null},'제안을 반영했어요');
 },
 'discard-draft':({id})=>commit({['bf:draft:p:'+id]:null},'제안을 버렸어요'),
 'edit-status':d=>setForm('edit','statuses',toggle(form.edit.statuses,d.val)),'save-edit':saveEdit,
 'copy-url':d=>copyText(state.p[d.id].evidence),'copy-raw':d=>copyText(localStorage.getItem(d.key)??''),'copy-prompt':d=>copyText(sentence(d.kind)),

 'set-theme':d=>saveUi({theme:d.val},'화면 밝기를 바꿨어요'),
 'toggle-hideamt':()=>{const on=!masked();saveUi({hideAmount:on},on?'금액 가리기를 켰어요':'금액 가리기를 껐어요');},
 'brief-off':()=>saveUi({brief:'off'},'알림 부탁을 껐어요'),
 backup,'restore-cancel':()=>{form.restore=null;drawSheet();},
 'merge-apply':()=>{
  const r=form.restore,keys=[...r.add,...r.update];
  if(!keys.length)return toast('새로 넣거나 바꿀 기록이 없어요');
  if(!canWrite())return;
  const res=applyMerge(r.file,keys);
  form.restore=null;
  reload();
  toast(res.ok?`${res.n}건을 합쳤어요`:`저장 공간이 부족해 ${res.n}건까지만 넣었어요`);
 },
 ask:d=>{ // 보내기 전에 문장을 보여 준다. 예시 화면에서는 고른 조건이 없으니 퀵 진단부터 한다
  if(!state.sample||['condFill','eungmo'].includes(d.kind))return openSheet('ask',d);
  openSheet('quick');
  toast('세 가지만 먼저 골라 주세요. 그 답으로 피클에게 부탁해요');
 },
 'prompt-click':({ask:kind})=>{ // 링크는 피클이 처리하고, 앱은 언제 부탁했는지만 적어 둔다
  sent=true;
  if(['condFill','eungmo'].includes(kind))return;
  const when={briefWeekly:'weekly',briefDaily:'daily'}[kind];
  saveUi({asked:{...state.ui.asked,[askKey({...sheets.at(-1).data,kind})]:stamp()},...(when&&{brief:when})});
 },
 ...QUICK_ACTIONS,
 'receipt-hide':()=>{form.receipt.hide=!(form.receipt.hide??masked());drawSheet();},
 'copy-caption':({hide})=>{
  const r=receiptOf(evaluateAll(state));
  copyText(hide||!r.expected?`받을거리로 정리해 보니 신청해 볼 게 ${r.eligible||r.doing}건이에요. 확정된 건 아니에요.`:`받을거리로 정리해 보니 최대 ${won(r.expected).replaceAll('\u00a0',' ')}.${r.cutCount?' 겹치는 건 뺐고,':''} 확정된 돈은 아니에요.`);
 },
};
addEventListener('click',e=>{
 const el=e.target.closest?.('[data-act]');
 if(!el)return;
 if(!state.sample)state=read(); // 다른 기기에서 바뀐 것이 있을 수 있어 누를 때마다 다시 읽는다
 const{act,...d}=el.dataset;
 if(act.startsWith('open-'))openSheet(act.slice(5),d);else ACTIONS[act](d,e);
});
function onField({type,target:el}){
 const{form:f,k,redraw,pay}=el.dataset,v=el.type==='checkbox'?el.checked:el.value,end=type==='change';
 if(end&&el.id==='restore-file')readBackup(el);
 if(end&&pay&&v){if(el.matches(':invalid'))toast('다음 입금일을 다시 확인해 주세요');else saveU(pay,{payOn:v,payDay:+v.slice(8)},'다음 입금일을 적었어요');}
 if(f==='find'){ui.find.q=v;$('search-res').innerHTML=searchResults(evaluateAll(state));return;}
 if(!f)return;
 if(f==='cond'&&end&&v&&k==='birthYear')form.cond.ageBand='';
 if(f==='cond'&&end&&v&&k==='ageBand')form.cond.birthYear='';
 if(f==='cond'&&end&&k==='sido')form.cond.sigungu='';
 if(redraw&&end)return setForm(f,k,v);
 form[f][k]=v;
 form[f].dirty=true;
}
for(const type of['input','change'])addEventListener(type,onField);
document.addEventListener('visibilitychange',()=>{ // 화면으로 돌아오면 다시 읽는다
 if(document.hidden)return;
 if(opened)[askApplied,opened]=[opened,null];
 if(sent&&sheets.at(-1)?.name==='ask')closeSheet(sheets.length); // 채팅에 다녀왔으면 부탁 시트를 닫는다
 sent=false;
 if(!state.sample||!showSample(load()))state=read();
 renderAll();
});
bright.addEventListener('change',applyTheme);
addEventListener('storage',reload);
try{history.replaceState({bf:0},'');}catch{ /* 새로고침 뒤 남은 시트 기록을 지운다 */ }
renderAll();
ShareCard.fonts().then(()=>{paperKey='';if(sheets.at(-1)?.name==='receipt')drawSheet();}); // 글꼴이 늦게 오면 영수증을 다시 그린다
