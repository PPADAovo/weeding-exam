import test from 'node:test';
import assert from 'node:assert/strict';
import * as content from '../docs/data.js';
import * as model from '../docs/model.js';
import {answerFor, newAttempt, submit} from '../fixtures/attempts.mjs';

const {TOTAL, PASS, questions, isFilled, grade, setAnswer} = model;

test('공개 모듈에서 학습 자료와 시험지 표시·답안 작성 기능만 제공한다', () => {
  assert.deepEqual(Object.keys(content).sort(), ['chapters', 'studyChapters']);
  assert.deepEqual(Object.keys(model).sort(), ['PASS', 'TOTAL', 'grade', 'isFilled', 'questions', 'setAnswer']);
});

test('개념 정리 12장, 45단원과 113개 항목의 제목과 본문이 모두 있다', () => {
  const {chapters, studyChapters} = content;
  assert.equal(chapters.length, 12);
  assert.deepEqual(studyChapters.map(chapter => chapter.title), chapters);
  const sections = studyChapters.flatMap(chapter => chapter.sections);
  assert.equal(sections.length, 45);
  const concepts = sections.flatMap(section => section.items);
  assert.equal(concepts.length, 113);
  for (const section of sections) assert.ok(section.title.trim() && section.items.length);
  for (const concept of concepts) assert.ok(concept.term.trim() && concept.text.trim());
});

test('서버에서 받은 문항과 순서를 유지하고 답안 작성 시 기존 시험지와 식별자를 보존한다', () => {
  const draft = newAttempt();
  const items = draft.items.map((q,i) => ({...q, id:9000-i}));
  const received = {...draft, ids:items.map(q=>q.id), items};
  assert.equal(questions(received), items);
  const next = setAnswer(received, 0, 1);
  assert.equal(next.items, items);
  assert.equal(next.key, received.key);
  assert.equal(next.number, received.number);
  assert.equal(next.ids, received.ids);
  assert.equal(next.submittedAt, null);
  assert.equal(next.answers[0], 1);
  assert.equal(received.answers[0], null);
});

test('첫 번째 보기 0과 한글 입력 중의 값을 보존하고 빈칸은 미응답으로 처리한다', () => {
  const first = newAttempt();
  const second = setAnswer(first, 0, 0);
  assert.notEqual(first, second);
  assert.equal(first.answers[0], null);
  assert.equal(second.answers[0], 0);
  assert.equal(isFilled(0), true);
  assert.equal(isFilled(null), false);
  assert.equal(isFilled('  '), false);
  const third = setAnswer(second, 20, '체ㄱ ');
  assert.equal(third.answers[20], '체ㄱ ');
  assert.equal(grade(third).filled, 2);
  assert.equal(setAnswer(third, 20, '  ').answers[20], null);
  assert.equal(setAnswer(third, 20, '').answers[20], null);
  assert.equal(setAnswer(third, 0, null).answers[0], null);
});

test('제출 전에는 작성 수만 계산하고 정답 여부를 추측하지 않는다', () => {
  const draft = newAttempt();
  assert.ok(draft.items.every(q => !('correct' in q) && !('isCorrect' in q) && !('explanation' in q)));
  const answered = draft.items.reduce((a,q,i) => setAnswer(a,i,answerFor(q)), draft);
  assert.equal(grade(answered).filled, TOTAL);
  assert.equal(grade(answered).correct, 0);
  assert.equal(grade(answered).passed, false);
  const stale = {...answered, items:submit(answered).items};
  assert.deepEqual(grade(stale).checks, Array(TOTAL).fill(false));
});

test('정답과 작성한 값이 달라도 서버가 반환한 isCorrect만 집계한다', () => {
  const draft = setAnswer(setAnswer(newAttempt(), 0, 1), 20, '표기 변형');
  const marked = submit(draft);
  marked.items[0] = {...marked.items[0], correct:1, isCorrect:false};
  marked.items[20] = {...marked.items[20], correct:'표준 표기', isCorrect:true};
  marked.items[1].isCorrect = 'false';
  delete marked.items[2].isCorrect;
  const stats = grade(marked);
  assert.equal(stats.checks[0], false);
  assert.equal(stats.checks[20], true);
  assert.equal(stats.correct, 1);
  assert.equal(stats.filled, 2);
});

test('미응답도 채점하며 15개 정답은 불합격, 16개부터 합격이다', () => {
  assert.equal(TOTAL, 26);
  assert.equal(PASS, 16);
  let attempt = newAttempt();
  const qs = questions(attempt);
  for (let n = 0; n <= TOTAL; n++) {
    const result = grade(submit(attempt));
    assert.equal(result.correct, n);
    assert.equal(result.filled, n);
    assert.equal(result.total, 26);
    assert.equal(result.passed, n >= 16);
    assert.deepEqual(result.checks, qs.map((_, i) => i < n));
    if (n === 15) assert.equal(result.score, 57.7);
    if (n === 16) assert.equal(result.score, 61.5);
    if (n === 26) assert.equal(result.score, 100);
    if (n < TOTAL) attempt = setAnswer(attempt, n, answerFor(qs[n]));
  }
});

test('제출한 답안은 수정하지 않고 다시 불러온 결과를 같은 점수로 표시한다', () => {
  const draft = setAnswer(newAttempt(), 0, 2);
  const final = submit(draft);
  assert.equal(setAnswer(final, 0, 3), final);
  assert.equal(setAnswer(final, 20, '수정'), final);
  assert.equal(setAnswer(final, 0, null), final);
  assert.deepEqual(grade(JSON.parse(JSON.stringify(final))), grade(final));
});

test('값이나 위치가 유효하지 않은 입력은 기존 답안을 변경하지 않는다', () => {
  const draft = newAttempt();
  for (const [i, v] of [[-1, 1], [1.5, 1], [26, 'x'], [0, -1], [0, 4], [0, '1'], [20, 0], [20, '가'.repeat(201)]]) {
    assert.equal(setAnswer(draft, i, v), draft);
  }
  assert.equal(setAnswer(draft, 20, '가'.repeat(200)).answers[20].length, 200);
});
