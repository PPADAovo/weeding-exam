import {chapters} from './data.js?v=2';
import {grade, questions, TOTAL, PASS, isFilled} from './model.js?v=2';
import {btn, esc, icon, num} from './ui.js';

export function visibleNumbers(a, view) {
  const {checks} = grade(a);
  return questions(a).flatMap((q,i)=>{
    if(view.chapter && q.chapter!==view.chapter) return [];
    if(!view.only || (a.submittedAt!==null ? !checks[i] : !isFilled(a.answers[i]) || i===view.index)) return [i];
    return [];
  });
}

function options(q,answer,done) {
  return q.options.map((text,j)=>{
    const selected = answer===j;
    const mark = done ? (j===q.correct?'good':selected?'bad':'') : '';
    return `<label class="option ${mark}">
      <input type="radio" name="answer" value="${j}" ${selected?'checked':''} ${done?'disabled':''}>
      <span class="option-no">${j+1}</span>
      <span>${esc(text.trim())}</span>
      ${mark?icon(mark==='good'?'check':'close'):''}
    </label>`;
  }).join('');
}
function questionPane(a,view,items,list,stats) {
  const done = a.submittedAt!==null;
  const i = view.index, q = items[i];
  const at = list.indexOf(i);
  if(at<0) return `<section class="sheet empty">
    <h2>${done?'이 조건에 해당하는 문항이 없어요.':'이 범위의 답안을 모두 작성했어요.'}</h2>
    ${btn('clear-filter','전체 문항 보기')}</section>`;
  const short = q.kind==='short', answer = a.answers[i];
  const correct = stats.checks[i];
  const explanation = done ? `<section class="explain ${correct?'good':'bad'}">
    <h3>${!isFilled(answer)?'미응답':correct?'맞았어요':'틀렸어요'} · 정답 ${short?esc(q.correct):(q.correct+1)+'번'}</h3>
    <p>${esc(q.explanation)}</p>
    <a class="text-link" href="#study-${q.chapter}-unit-${q.chapter}-${q.unit}">${icon('book')}관련 개념 보기</a>
  </section>` : '';
  const input = short ? `<label class="short" for="answer">내 답안</label>
    <input class="answer" id="answer" type="text" maxlength="200" autocomplete="off"
    value="${esc(answer??'')}" ${done?'readonly':'placeholder="핵심 용어나 계산 결과를 입력하세요"'}>
    ${done?'':'<p class="muted">띄어쓰기, 쉼표 차이와 등록된 동의어는 정답으로 인정해요.</p>'}` : options(q,answer,done);
  let next;
  if (at+1<list.length) next = btn('next','다음 문제','btn primary');
  else if(!done && stats.filled<TOTAL && a.answers.some((v,k)=>!isFilled(v)&&k!==i))
    next = btn('missing','미응답으로 이동','btn primary');
  else if(!done) next = btn('submit','제출하기','btn primary');
  else next = btn('results','결과 보기','btn primary');
  return `<article class="sheet question" tabindex="-1" id="question">
    <div class="q-tags"><b>${short?'주관식':'객관식'}</b><span>${num(q.chapter)}장 · ${esc(chapters[q.chapter-1])}</span></div>
    <fieldset><legend><span>${num(q.position)}.</span> ${esc(q.text)}</legend>
    ${!short&&q.context?`<div class="context">${esc(q.context)}</div>`:''}
    <div class="choices">${input}</div></fieldset>
    ${explanation}
    <div class="pager">
      ${btn('prev','이전 문제','btn',at===0?'disabled':'')}
      ${done?'':btn('clear','답안 지우기','text-link',isFilled(answer)?'':'disabled')}
      ${next}
    </div>
  </article>`;
}

export function numberPanel(a,view) {
  const list=visibleNumbers(a,view), done=a.submittedAt!==null;
  const stats=grade(a), items=questions(a);
  const section = (title,start,end) => {
    const numbers=items.slice(start,end).map((q,k)=>{
      const i=start+k;
      const status=done?(stats.checks[i]?'good':'bad'):isFilled(a.answers[i])?'filled':'';
      const label=!isFilled(a.answers[i])?'미응답':done?(stats.checks[i]?'정답':'오답'):'작성함';
      return btn('move',i+1,`cell ${status}`,
        `data-index="${i}" aria-label="${i+1}번 ${label}" ${i===view.index?'aria-current="step"':''} ${list.includes(i)?'':'disabled'}`);
    }).join('');
    return `<h3>${title}</h3><div class="cells">${numbers}</div>`;
  };
  return `<div class="map-content">
    <select data-filter="chapter" aria-label="시험 단원 선택">
      <option value="0">전체 단원</option>
      ${chapters.map((title,i)=>items.some(q=>q.chapter===i+1)?
        `<option value="${i+1}" ${view.chapter===i+1?'selected':''}>${num(i+1)}. ${esc(title)}</option>`:'').join('')}
    </select>
    <label class="switch"><input type="checkbox" data-filter="only" ${view.only?'checked':''}>${done?'오답·미응답만 보기':'미응답만 보기'}</label>
    ${section('객관식',0,20)}${section('주관식',20,TOTAL)}
    <p class="muted">${view.only||view.chapter?`선택 범위 · ${list.length}문항`:done?'초록색은 정답, 붉은색은 오답·미응답이에요.':'답을 작성한 번호는 초록색으로 표시돼요.'}</p>
    ${done?btn('reset','새 시험 시작','btn wide'):btn('submit',icon('clip')+'답안 제출','btn primary wide')}
  </div>`;
}
export function progress(a,status) {
  const {filled}=grade(a);
  return `<div class="progress-label"><strong>${filled} / ${TOTAL}문항 작성</strong><span role="status">${status==='ok'?'계정에 저장됨':status==='saving'?'저장 중…':'저장 확인 필요'}</span></div>
    <progress max="${TOTAL}" value="${filled}" aria-label="답안 작성률"></progress>`;
}
export function exam(a,view,status) {
  const done=a.submittedAt!==null, stats=grade(a);
  const list=visibleNumbers(a,view);
  return `<section class="test-page">
    <div class="test-title">
      <h1>제${a.number}회 ${done?'채점 결과':'연습시험'}</h1>
      ${done?'<a class="text-link" href="#records">내 기록</a>':btn('reset','새 시험 시작','text-link')}
    </div>
    ${done?`<section class="result sheet">
      <div><h2>${stats.passed?'합격':'불합격'} · ${stats.score.toFixed(1)}점</h2>
        <p>정답 ${stats.correct}개 · 오답 ${stats.filled-stats.correct}개 · 미응답 ${TOTAL-stats.filled}개</p>
        <p class="muted">${TOTAL}문항 중 ${PASS}개 이상 맞히면 합격입니다.</p></div>
      <div class="actions">
        ${stats.passed?btn('certificate',icon('award')+'기념 자격증','btn primary',`data-number="${a.number}"`):''}
        ${stats.correct<TOTAL?btn('review-wrong',view.only?'전체 해설 보기':'오답 복습') : ''}
        ${btn('reset','다시 풀기','btn mobile')}
      </div>
    </section>`:''}
    <div class="exam-bar">
      ${!done?`<div class="live-progress">${progress(a,status)}</div>`:`<strong>${view.only?'오답 복습':'정답과 해설'}</strong>`}
      ${btn('map',icon('tile')+'문항표','btn small mobile')}
      ${done?'':btn('submit','제출','btn small primary mobile')}
    </div>
    ${view.chapter||view.only?`<div class="active-filter"><span>${view.chapter?view.chapter+'장':'전체 단원'} · ${view.only?(done?'오답·미응답':'미응답'):'전체 문항'}</span>${btn('clear-filter','필터 해제','text-link')}</div>`:''}
    <div class="test-layout">
      ${questionPane(a,view,questions(a),list,stats)}
      <aside class="sheet side"><h2>${icon('tile')}문항표</h2>${numberPanel(a,view)}</aside>
    </div>
    <p class="muted note">분류학습원 문제는 보호 대상이 없는 조건입니다. 약제 시간과 희석 조건은 연습용 가정입니다. 법령 기준일은 2026-11-04입니다.</p>
  </section>`;
}
