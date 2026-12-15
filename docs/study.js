import {studyChapters as chapters} from './data.js?v=2';
import {references} from './references.js';
import {chapterArt} from './chapter-art.js';
import {icon, btn, esc, num, refs} from './ui.js';

export function examLabel(attempt) {
  if (!attempt) return '시험 시작하기';
  return attempt.submittedAt === null ? '이어서 풀기' : '결과와 해설 보기';
}
export function home(state) {
  const attempt = state.current;
  const draft = attempt && attempt.submittedAt === null;
  return `<section class="hero">
    <div class="hero-copy">
      <p class="kicker"><span></span>필기시험 대비</p>
      <h1><em>제초 5급</em> 연습시험</h1>
      <p class="hero-info">객관식 20문항 <b>+</b> 주관식 6문항 <i></i> 시간 제한 없음</p>
      <div class="actions">
        <a class="btn primary" href="#exam">${icon(draft?'edit':attempt?'clip':'edit')}${examLabel(attempt)}</a>
        ${attempt ? btn('reset','새 시험 시작') : btn('guide',icon('info')+'응시 안내')}
      </div>
      ${!attempt?'<p class="resume">시험과 내 기록은 Google 로그인 후 이용할 수 있어요.</p>':''}
      ${draft?`<p class="resume">${attempt.answers.filter(v=>v!==null).length} / 26문항 작성 · ${state.index+1}번부터 이어서 풀 수 있어요.</p>`:''}
    </div>
    <img class="cover" width="460" height="300" src="${new URL('./book.svg', import.meta.url).href}" alt="제초 검정 5급 교재와 연필">
  </section>
  <section id="chapters" tabindex="-1">
    <div class="section-head">
      <h2>${icon('bookmark')}개념 정리</h2>
      <span class="count">12장 · 45개 단원</span>
      <a href="#study-all" class="text-link">${icon('book')}전체 펼쳐 보기</a>
    </div>
    <nav class="catalog" aria-label="개념 목차">
      ${chapters.map((c,i)=>`<a href="#study-${i+1}" class="chapter">
        <span class="art">${chapterArt(i+1)}</span>
        <span><small>제${num(i+1)}장</small><strong>${esc(c.title)}</strong></span>
      </a>`).join('')}
    </nav>
  </section>
  ${refs(references)}`;
}
function chapterHTML(c,n,all) {
  const unitLink = m => `#study-${all?'all':n}-unit-${n}-${m}`;
  return `<article class="lesson sheet" id="chapter-${n}">
    <header><div class="art">${chapterArt(n)}</div>
      <div><small>제${num(n)}장 · ${c.sections.length}개 단원</small>
      <h2>${esc(c.title)}</h2></div>
    </header>
    <nav class="units" aria-label="${n}장 세부 목차">
      ${c.sections.map((s,i)=>`<a href="${unitLink(i+1)}">${i+1}. ${esc(s.title)}</a>`).join('')}
    </nav>
    ${c.sections.map((s,i)=>`<section id="unit-${n}-${i+1}" tabindex="-1">
      <h3><span>${num(n)}-${i+1}</span>${esc(s.title)}</h3>
      <dl>${s.items.map(item=>`<div><dt>${esc(item.term)}</dt><dd>${esc(item.text)}</dd></div>`).join('')}</dl>
    </section>`).join('')}
    ${[...c.tips,...c.examples].map((item,i)=>`<aside class="${i<c.tips.length?'tip':'example'}"><strong>${esc(item.title)}</strong><p>${esc(item.text)}</p></aside>`).join('')}
  </article>`;
}
export function study(n,state) {
  return `<div class="reader"><div class="reading-toolbar">
    <a class="text-link" href="#chapters">${icon('list')}목차</a>
    <h1 class="sr">제초 5급 개념 정리</h1>
    <select id="chapter-select" aria-label="학습할 장">
      <option value="all">전체 펼쳐 보기</option>
      ${chapters.map((c,i)=>`<option value="${i+1}" ${n===i+1?'selected':''}>${num(i+1)}. ${esc(c.title)}</option>`).join('')}
    </select>
    <a class="btn primary small" href="#exam">${examLabel(state.current)}</a>
  </div>
  ${chapters.map((c,i)=>!n||i+1===n?chapterHTML(c,i+1,!n):'').join('')}
  <nav class="pager" aria-label="장 이동">
    ${n>1?`<a class="btn" href="#study-${n-1}">이전 장</a>`:'<a class="btn" href="#chapters">목차로</a>'}
    <span>${n?n+' / 12장':'전체 12장'}</span>
    ${n&&n<12?`<a class="btn" href="#study-${n+1}">다음 장</a>`:`<a class="btn primary" href="#exam">${examLabel(state.current)}</a>`}
  </nav>${refs(references)}</div>`;
}
