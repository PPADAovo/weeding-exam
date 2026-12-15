import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chapters, studyChapters, practiceQuestions, shortQuestions, matchesShort,
} from '../docs/data.js';
import {
  TOTAL, PASS, newAttempt, questions, isFilled, grade, validAttempt, setAnswer, submit,
} from '../docs/model.js';

test('12장, 45단원, 113개 개념과 모든 문항의 단원 연결이 일치한다', () => {
  assert.equal(chapters.length, 12);
  assert.deepEqual(studyChapters.map(chapter => chapter.title), chapters);
  const sections = studyChapters.flatMap(chapter => chapter.sections);
  assert.equal(sections.length, 45);
  assert.equal(sections.flatMap(section => section.items).length, 113);
  for (const q of [...practiceQuestions, ...shortQuestions]) {
    assert.ok(studyChapters[q.chapter - 1]?.sections[q.unit - 1], String(q.id));
  }
});

test('객관식 120개와 단답형 6개에 중복이나 빠진 정답, 지문, 해설이 없다', () => {
  assert.equal(practiceQuestions.length, 120);
  assert.equal(shortQuestions.length, 6);
  const all = [...practiceQuestions, ...shortQuestions];
  assert.deepEqual(all.map(q => q.id), Array.from({length: 126}, (_, i) => i + 1));
  assert.equal(new Set(all.map(q => q.text.trim())).size, 126);
  for (const q of all) {
    assert.ok(q.text.trim() && q.explanation.trim(), String(q.id));
    if ([13, 116].includes(q.id)) assert.ok(q.context.trim());
  }
  for (const [i, q] of practiceQuestions.entries()) {
    assert.equal(q.chapter, Math.floor(i / 10) + 1);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options.map(option => option.trim())).size, 4);
    assert.ok(Number.isInteger(q.correct) && q.options[q.correct]?.trim(), String(q.id));
  }
  for (const q of shortQuestions) assert.ok(matchesShort(q.correct, q.accepted));
});

test('매회 객관식 20개를 중복 없이 뽑고 단답형 6개를 고정 순서로 붙인다', () => {
  let attempt = null;
  for (let n = 1; n <= 100; n++) {
    attempt = newAttempt(attempt);
    assert.ok(validAttempt(attempt));
    assert.equal(attempt.number, n);
    assert.equal(attempt.submittedAt, null);
    assert.deepEqual(attempt.answers, Array(26).fill(null));
    assert.equal(new Set(attempt.ids).size, 26);
    assert.deepEqual(attempt.ids.slice(20), [121, 122, 123, 124, 125, 126]);
    const qs = questions(attempt);
    assert.equal(qs.length, 26);
    for (const [i, q] of qs.entries()) {
      assert.equal(q.id, attempt.ids[i]);
      assert.equal(q.kind, i < 20 ? 'choice' : 'short');
      assert.equal(q.position, i + 1);
      assert.ok(q.text && q.explanation);
    }
  }
});

test('같은 난수로 재추첨해도 객관식 전체가 직전 세트와 같지 않다', t => {
  t.mock.method(globalThis.crypto, 'getRandomValues', array => array.fill(0));
  const first = submit(setAnswer(newAttempt(), 0, 1));
  const next = newAttempt(first);
  assert.ok(next.ids.slice(0, 20).some(id => !first.ids.includes(id)));
  assert.equal(next.number, 2);
  assert.equal(next.submittedAt, null);
  assert.ok(next.answers.every(v => v === null));
  assert.ok(validAttempt(next));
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

test('단답형은 등록 동의어와 유니코드, 대소문자, 띄어쓰기, 쉼표 차이를 허용한다', () => {
  let attempt = newAttempt();
  const examples = ['체관부', '동계 일년생 잡초', '종자 은행', '１,１４８ M²', '390 분', '접촉성'];
  for (const [i, value] of examples.entries()) attempt = setAnswer(attempt, 20 + i, value);
  assert.deepEqual(grade(attempt).checks.slice(20), Array(6).fill(true));
  assert.equal(grade(setAnswer(attempt, 23, '1,148분')).correct, 5);
  assert.equal(grade(setAnswer(attempt, 20, '물관')).checks[20], false);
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
    if (n < TOTAL) attempt = setAnswer(attempt, n, qs[n].correct);
  }
});

test('제출 후 답안이나 제출 시각을 덮어쓰지 않으며 저장한 시험을 복원할 수 있다', () => {
  const draft = setAnswer(newAttempt(), 0, 2);
  const final = submit(draft, 1700000000000);
  assert.equal(draft.submittedAt, null);
  assert.equal(final.submittedAt, 1700000000000);
  assert.equal(setAnswer(final, 0, 3), final);
  assert.equal(submit(final, 1710000000000), final);
  const saved = JSON.parse(JSON.stringify(final));
  assert.ok(validAttempt(saved));
  assert.deepEqual(grade(saved), grade(final));
});

test('값이나 위치가 유효하지 않은 입력은 기존 답안을 변경하지 않는다', () => {
  const draft = newAttempt();
  for (const [i, v] of [[-1, 1], [1.5, 1], [26, 'x'], [0, -1], [0, 4], [0, '1'], [20, 0], [20, '가'.repeat(201)]]) {
    assert.equal(setAnswer(draft, i, v), draft);
  }
  assert.equal(setAnswer(draft, 20, '가'.repeat(200)).answers[20].length, 200);
});

test('손상된 저장 데이터, 다른 시험 형식, 잘못된 문항 번호와 답안을 거부한다', () => {
  const draft = newAttempt();
  const {ids, answers} = draft;
  const invalid = [
    null, undefined, 0, 'abc', {}, [], {number: 0}, {number: 1.5}, {number: '1'},
    {submittedAt: '어제'}, {submittedAt: -1}, {submittedAt: NaN}, {submittedAt: Infinity},
    {ids: null}, {ids: ids.slice(1)}, {ids: ids.with(0, ids[1])}, {ids: ids.with(0, 127)},
    {ids: ids.with(20, 122).with(21, 121)}, {ids: ids.with(0, 121).with(20, ids[0])},
    {answers: {}}, {answers: Array(26)}, {answers: answers.slice(0, 25)}, {answers: answers.with(0, 4)},
    {answers: answers.with(0, '0')}, {answers: answers.with(21, 0)}, {answers: answers.with(25, 'x'.repeat(201))},
  ];
  for (const entry of invalid) {
    const candidate = entry && typeof entry === 'object' && Object.keys(entry).length ? {...draft, ...entry} : entry;
    assert.equal(validAttempt(candidate), false, JSON.stringify(entry));
  }
});
