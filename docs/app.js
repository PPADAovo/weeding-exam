import {setAnswer, grade, isFilled, TOTAL, PASS} from './model.js?v=2';
import {btn, icon, esc} from './ui.js';
import {home, study} from './study.js?v=2';
import {exam, numberPanel, visibleNumbers, progress} from './exam.js?v=2';
import {records, certificate} from './records.js?v=2';
import {createRoomClient} from './room-client.js';
import {roomLink, isPrivateRoute, isRoom, homeUrl} from './routes.js';

const $ = sel => document.querySelector(sel);
const main = $('#main'), dialog = $('#dialog');
const inRoom = isRoom(location);
let state = {current:null,index:0,records:[],status:'ok'};
let route = '', view, busy=false;
const views = new Map();
const freshView = (index=0) => ({index, chapter:0, only:false});
const sheet = () => route.startsWith('review-') ? state.records.find(a=>a.number===Number(route.slice(7))) : state.current;
const client = inRoom ? createRoomClient({onStatus:status=>{
  if(!state.user) return;
  state.status=status;
  warning();
  const bar=$('.live-progress');
  if(bar && state.current) bar.innerHTML=progress(state.current,status);
}}) : null;

function warning() {
  const box=$('#warning');
  const messages={
    conflict:'다른 창에서 시험이 바뀌었습니다. 최신 답안을 다시 불러와 주세요.',
    error:'답안을 저장하지 못했습니다. 연결을 확인하고 다시 시도하세요.'
  };
  if(state.status==='expired'){ expire();return; }
  const conflict=state.status==='conflict';
  box.innerHTML=messages[state.status]?`<p>${messages[state.status]} ${btn(conflict?'sync':'retry',conflict?'최신 답안 불러오기':'저장 다시 시도','text-link')}</p>`:'';
  main.inert=busy||conflict;
  if(conflict||state.status==='error'){
    if(dialog.open) dialog.close();
    box.scrollIntoView({block:'start'});
  }
}
function expire(){
  if(dialog.open) dialog.close();
  main.replaceChildren();
  $('#menu').replaceChildren();
  location.reload();
}
async function run(action) {
  if(!client||busy)return;
  busy=true;main.inert=true;$('#menu').inert=true;
  if(dialog.open) dialog.close();
  let success=false;
  try{
    if(action==='logout'){
      await client.logout();
      main.replaceChildren();
      $('#menu').replaceChildren();
      location.replace(homeUrl);
      return;
    }
    if(action==='retry') {await client.flush();return}
    state=action==='sync'?await client.load():await client.finish(action,state);
    views.clear();
    success=true;
  }catch(err){
    if(err.status===401){expire();return;}
    if(!state.user){
      main.innerHTML=`<section class="sheet"><h1>시험을 불러오지 못했어요.</h1>
        <p class="modal-text">인터넷 연결을 확인한 후 다시 시도해 주세요.</p>
        <div class="actions">${btn('sync','다시 시도','btn primary')}<a class="btn" href="${homeUrl}">홈으로</a>${btn('logout','로그아웃','text-link')}</div>
      </section>`;
    }else if(err.status===409||!client.dirty()){
      state.status='conflict';
    }else state.status='error';
  }finally{
    busy=false;$('#menu').inert=false;
    warning();
  }
  if(success) {
    if(action==='reset')go('exam');
    else render();
  }
}
function save(){if(client && state.current?.submittedAt===null)client.change(state)}
window.addEventListener('pagehide',()=>{
  if(!client)return;
  if(client.dirty())client.flush().catch(()=>{});
  main.replaceChildren();
  dialog.replaceChildren();
  $('#menu').replaceChildren();
});
window.addEventListener('pageshow',e=>{if(client&&e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{
  if(client && document.hidden && client.dirty())client.flush().catch(()=>{});
});
function go(to) {
  if(location.hash==='#'+to) render();
  else location.hash=to;
}
function scroll(target) {
  if(target) {
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  } else {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
function header(current) {
  $('#menu').innerHTML = [['home','홈'],['chapters','개념 정리'],['exam','연습시험'],['records',icon('records')+'내 기록']]
    .map(([key,label])=>`<a href="${!inRoom&&isPrivateRoute(key)?roomLink(key):'#'+key}" ${current===key?'aria-current="page"':''}>${label}</a>`).join('') + (state.user?
      btn('logout','로그아웃','account-toggle',`title="${esc(state.user.name)} 님"`):
      `<a class="account-toggle" href="${roomLink('exam')}">로그인</a>`);
}
function render() {
  if(dialog.open) dialog.close();
  const fromStudy=route.startsWith('study-');
  route=location.hash.slice(1)||(inRoom?'exam':'home');
  if(!inRoom && isPrivateRoute(route)){location.replace(roomLink(route));return}
  if(inRoom && (!state.user||busy))return;
  const match=route.match(/^study-(all|[1-9]|1[012])(?:-unit-(\d+)-(\d+))?$/);
  let target, section, title;
  if(match) {
    const n=Number(match[1])||0;
    section='chapters';
    title='개념 정리';
    main.innerHTML=study(n,state);
    if(match[2]) target=document.getElementById('unit-'+match[2]+'-'+match[3]);
  } else if(route==='records' || (route.startsWith('review-') && !sheet())) {
    section='records';title='내 기록';
    main.innerHTML=records(state);
  } else if(route==='exam'||/^review-\d+$/.test(route)) {
    section=route==='exam'?'exam':'records';
    title=sheet().submittedAt===null?'연습시험':'채점 결과';
    const key=sheet().number+'-'+sheet().submittedAt;
    view=views.get(key) || freshView(route==='exam'?state.index:0);
    main.innerHTML=exam(sheet(),view,state.status);
    if(views.has(key) && view.index>=0 && (fromStudy || !sheet().submittedAt)) target=$('#question');
  } else {
    section=route==='chapters'?'chapters':'home';title=section==='home'?'연습시험':'개념 정리';
    main.innerHTML=home(state);
    if(section==='chapters') target=$('#chapters');
  }
  if(!inRoom){
    for (const anchor of main.querySelectorAll('a[href^="#"]')){
      const dest=anchor.hash.slice(1);
      if(isPrivateRoute(dest))anchor.href=roomLink(dest);
    }
  }
  header(section);
  document.title='제초 5급 · '+title;
  warning();
  scroll(target);
}
function modal(title, html, more='', style='') {
  if(dialog.open) dialog.close();
  dialog.className=style;
  dialog.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2>${btn('close',icon('close'),'close','aria-label="닫기"')}</div>${html}${more}`;
  dialog.showModal();
  dialog.scrollTop=0;
}
function guide() {
  modal('응시 안내', `<ul class="guide">
    <li>객관식 120문항 중 무작위로 뽑은 20문항과 주관식 6문항을 풀어요. 시간 제한은 없어요.</li>
    <li>응시와 내 기록 조회에는 Google 로그인이 필요해요. 로그인한 계정으로 답안과 시험 결과를 이어서 볼 수 있어요.</li>
    <li>문항표에서 번호를 눌러 이동하세요. 미응답은 오답으로 채점해요.</li>
    <li>${TOTAL}문항 중 ${PASS}개 이상 맞히면 기념 자격증을 받을 수 있어요.</li>
    <li>제출 후 정답과 해설을 확인하고 새 시험에 다시 도전할 수 있어요.</li>
  </ul>`, `<a class="btn primary wide" href="${roomLink('exam')}">로그인하고 시험 시작</a>`);
}
function confirm(action) {
  const submitting=action==='submit', a=state.current;
  const count=a?TOTAL-grade(a).filled:0;
  const title=submitting?'답안을 제출할까요?':'새 시험을 시작할까요?';
  const message=submitting?
    (count?`미응답 ${count}문항은 오답으로 처리됩니다.`:'모든 문항을 작성했어요.')+' 제출하면 답안을 수정할 수 없어요.':
    (a&&a.submittedAt===null?'풀고 있는 시험의 답안이 지워집니다. ':'제출한 시험은 내 기록에서 다시 볼 수 있어요. ')+
    '객관식 20문항을 새로 뽑고 주관식 6문항을 다시 풉니다.';
  modal(title,`<p class="modal-text">${message}</p>`,
    `<div class="actions">${btn('close','취소','btn','autofocus')}${btn('do-'+action,submitting?'제출하고 채점':'새 시험 시작','btn primary')}</div>`);
}
function redraw(position=false) {
  views.set(sheet().number+'-'+sheet().submittedAt,{...view});
  if(dialog.open) dialog.close();
  main.innerHTML=exam(sheet(),view,state.status);
  if(position) {
    const elem=$('#question')||$('.empty');
    if(elem) {
      elem.focus({preventScroll:true});
      const top=elem.getBoundingClientRect().top;
      const bar=$('.exam-bar');
      if(top<(getComputedStyle(bar).position==='sticky'?bar.offsetHeight+10:0)||top>window.innerHeight*.35)
        elem.scrollIntoView({block:'start'});
    }
  }
}
function move(index,position=true) {
  if(!Number.isInteger(index)||index<0||index>=TOTAL) return;
  view.index=index;
  if(route==='exam' && state.current.submittedAt===null) {
    state.index=index;
    save();
  }
  redraw(position);
}
function filter(chapter,only,origin) {
  const previousIndex=view.index;
  const v={chapter,only,index:-1};
  const list=visibleNumbers(sheet(),v);
  view=v;
  if(list.length) move(list.includes(previousIndex) && !only?previousIndex:list[0],false);
  else redraw();
  if(origin) {
    if(origin.inDialog) modal('문항표',numberPanel(sheet(),view));
    const root=origin.inDialog?dialog:main;
    root.querySelector('[data-filter="'+origin.name+'"]')?.focus({preventScroll:true});
  }
}
function updateAnswer(value) {
  if(route!=='exam'||state.current.submittedAt!==null||view.index<0||state.status==='conflict') return;
  state.current=setAnswer(state.current,view.index,value);
  save();
  // Keep the input node alive through IME composition and pending-only mode.
  $('.live-progress').innerHTML=progress(state.current,state.status);
  $('.side .map-content').outerHTML=numberPanel(state.current,view);
  $('[data-action="clear"]').disabled=!isFilled(state.current.answers[view.index]);
}
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='answer') updateAnswer(el.value);
  else if(el.name==='answer'&&el.checked) updateAnswer(Number(el.value));
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='chapter-select') go('study-'+el.value);
  const origin={name:el.dataset.filter,inDialog:dialog.contains(el)};
  if(origin.name==='only') filter(view.chapter,el.checked,origin);
  if(origin.name==='chapter') filter(Number(el.value),view.only,origin);
});
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link) {
    if(link.hash==='#main'){e.preventDefault();scroll(main);return}
    if(link.hash===location.hash) {e.preventDefault();render()}
    return;
  }
  const button=e.target.closest('button[data-action]');
  if(!button||button.disabled) return;
  const action=button.dataset.action;
  if(action==='close') {dialog.close();return}
  if(['sync','logout','retry'].includes(action)) {run(action);return}
  if(busy)return;
  if(state.status==='conflict') {scroll($('#warning'));return}
  const a=sheet();
  switch(action) {
    case 'guide': guide();break;
    case 'reset': case 'submit': confirm(action);break;
    case 'do-reset': run('reset');break;
    case 'do-submit': if(a===state.current && a?.submittedAt===null) run('submit');break;
    case 'map':modal('문항표',numberPanel(a,view));break;
    case 'move':move(Number(button.dataset.index));break;
    case 'next':case 'prev':{
      const list=visibleNumbers(a,view);
      move(list[list.indexOf(view.index)+(action==='next'?1:-1)]);
      break;
    }
    case 'missing': {
      const index=a.answers.findIndex((v,i)=>!isFilled(v)&&i!==view.index);
      if(index>=0){view=freshView();move(index)} else confirm('submit');
      break;
    }
    case 'clear': updateAnswer(null);redraw();$('#answer')?.focus();break;
    case 'results':window.scrollTo(0,0);main.focus({preventScroll:true});break;
    case 'review-wrong': {
      const only=!view.only;
      const list=visibleNumbers(a,{...freshView(),only});
      view={...freshView(list[0]??0),only};
      redraw();
      scroll($('#question'));
      break;
    }
    case 'clear-filter': filter(0,false);break;
    case 'certificate':{
      const record=[state.current,...state.records].find(r=>r?.number===Number(button.dataset.number));
      if(!record || record.submittedAt===null || !grade(record).passed) return;
      dialog.className='certificate-dialog';
      dialog.innerHTML=certificate(record);
      dialog.showModal();
      break;
    }
    case 'print':window.print();break;
  }
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
});
window.addEventListener('hashchange',render);
if('scrollRestoration' in history) history.scrollRestoration='manual';
if(client) run('sync');
else render();
