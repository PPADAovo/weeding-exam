import {grade, TOTAL, PASS} from './model.js?v=2';
import {icon, btn, esc, num, date} from './ui.js';

function draftRow(attempt) {
  const {filled} = grade(attempt);
  return `<section class="record-draft">
    <div>
      <h2>제${esc(attempt.number)}회 응시 중</h2>
      <progress aria-label="작성한 답안" value="${filled}" max="${TOTAL}"></progress>
      <span>${filled} / ${TOTAL}문항 작성</span>
    </div>
    <a class="btn primary" href="#exam">${icon('edit')}이어서 풀기</a>
  </section>`;
}

function resultRow(attempt) {
  const {correct, score, passed} = grade(attempt);
  const number = esc(attempt.number);
  const label = `제${number}회`;
  const day = date(attempt.submittedAt);
  return `<li class="record-row">
    <a class="record-review" href="#review-${number}">
      <span><strong>${label}</strong><time datetime="${day}">${day}</time></span>
      <span><strong>${score.toFixed(1)}점</strong><small>${TOTAL}문항 중 ${correct}문항 정답</small></span>
      <span class="record-mark${passed ? ' passed' : ''}">${passed ? '합격' : '불합격'}</span>
      <span class="record-link">해설 보기</span>
    </a>
    ${passed ? btn('certificate', icon('award')+'기념 자격증', 'btn small',
      `data-number="${number}" aria-haspopup="dialog" aria-label="${label} 기념 자격증 보기"`) : ''}
  </li>`;
}

export function records({current, records: history}) {
  const draft = current?.submittedAt === null;
  const start = `<a class="btn primary" href="#exam">${icon('edit')}시험 시작하기</a>`;
  return `<section class="sheet record-sheet">
    <div class="record-heading">
      <h1>내 기록</h1>
      ${current ? btn('reset', '새 시험 시작', draft ? 'btn small' : 'btn primary small') : history.length ? start : ''}
    </div>
    ${draft ? draftRow(current) : ''}
    ${history.length ? `<ol class="record-list" aria-label="채점 기록, 최신순">
      ${history.map(resultRow).join('')}
    </ol>` : `<div class="record-empty">
      <img src="${new URL('./grass.svg',import.meta.url).href}" alt="" width="60" height="54">
      <h2>아직 채점한 시험이 없어요</h2>
      <p>시험을 제출하면 점수와 해설을 여기에서 다시 볼 수 있어요.</p>
      ${current ? '' : start}
    </div>`}
    <p class="record-note">${icon('info')}<span>로그인한 계정의 최근 채점 기록을 최대 30회까지 확인할 수 있어요.
      ${TOTAL}문항 중 ${PASS}문항 이상 맞히면 기념 자격증을 받을 수 있어요.</span></p>
  </section>`;
}

export function certificate(attempt) {
  const close = btn('close', '닫기');
  const result = attempt?.submittedAt == null ? null : grade(attempt);
  if (!result?.passed) {
    return `<h2 id="modal-title">기념 자격증</h2>
      <p>${TOTAL}문항 중 ${PASS}문항 이상 맞히면 자격증을 받을 수 있어요.</p>${close}`;
  }
  const {correct, score} = result;
  const day = date(attempt.submittedAt);
  return `<article class="award">
    <h2 id="modal-title">기념 자격증</h2>
    <div class="award-card">
      <img class="award-crest" src="${new URL('./grass.svg',import.meta.url).href}" alt="" width="48" height="42">
      <div class="award-title"><strong>제초</strong>5급</div>
      <div class="award-photo">
        <img src="${new URL('./grass.svg',import.meta.url).href}" alt="" width="84" height="74">
        <span>응시번호</span><strong>${num(esc(attempt.number))}</strong>
      </div>
    </div>
    <p class="award-score">합격 · ${score.toFixed(1)}점</p>
    <p>${TOTAL}문항 중 ${correct}문항 정답 · <time datetime="${day}">${day}</time> 발급</p>
    <p class="award-note">팬메이드 기념 자격증입니다. 공식 작품 및 국가자격증과 관련이 없습니다.</p>
  </article>
  <div class="actions award-actions">
    ${btn('print', icon('print')+'인쇄 · PDF 저장', 'btn primary')}${close}
  </div>`;
}
