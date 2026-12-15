import {practiceQuestions, shortQuestions, matchesShort} from './data.js';

const CHOICES = 20;
export const TOTAL = CHOICES + shortQuestions.length;
export const PASS = 16;

const bank = new Map([
  ...practiceQuestions.map(q => [q.id, {...q, kind: 'choice'}]),
  ...shortQuestions.map(q => [q.id, {...q, kind: 'short'}]),
]);

function draw(previous) {
  const ids = practiceQuestions.map(q => q.id);
  const word = new Uint32Array(1);
  for (let i = ids.length - 1; i > 0; i--) {
    // Avoid bias when the number of remaining options does not divide 2^32.
    const limit = Math.floor(2 ** 32 / (i + 1)) * (i + 1);
    do { crypto.getRandomValues(word); } while (word[0] >= limit);
    const j = word[0] % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const selected = ids.slice(0, CHOICES);
  if (previous && selected.every(id => previous.ids.includes(id))) {
    selected[CHOICES - 1] = ids[CHOICES];
  }
  return selected.concat(shortQuestions.map(q => q.id));
}

export function newAttempt(previous = null) {
  return {
    ids: draw(previous),
    answers: Array(TOTAL).fill(null),
    number: (previous?.number ?? 0) + 1,
    submittedAt: null,
  };
}

export function questions(attempt) {
  return attempt.ids.map((id, i) => ({...bank.get(id), position: i + 1}));
}

export function isFilled(value) {
  return typeof value === 'string' ? value.trim().length > 0 : Number.isInteger(value);
}

function validAnswer(index, value) {
  if (value === null) return true;
  return index < CHOICES
    ? Number.isInteger(value) && value >= 0 && value < 4
    : typeof value === 'string' && value.length <= 200;
}

function validTime(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
}

export function validAttempt(a) {
  if (!a || !Number.isSafeInteger(a.number) || a.number < 1) return false;
  if (a.submittedAt !== null && !validTime(a.submittedAt)) return false;
  if (!Array.isArray(a.ids) || a.ids.length !== TOTAL || new Set(a.ids).size !== TOTAL) return false;
  if (!Array.isArray(a.answers) || a.answers.length !== TOTAL) return false;
  for (let i = 0; i < TOTAL; i++) {
    if (!validAnswer(i, a.answers[i])) return false;
    if (i < CHOICES) {
      if (bank.get(a.ids[i])?.kind !== 'choice') return false;
    } else if (a.ids[i] !== shortQuestions[i - CHOICES].id) return false;
  }
  return true;
}

export function setAnswer(attempt, index, value) {
  if (attempt.submittedAt !== null || !Number.isInteger(index) || index < 0 || index >= TOTAL) return attempt;
  if (!validAnswer(index, value)) return attempt;
  const answers = [...attempt.answers];
  answers[index] = isFilled(value) ? value : null;
  return {...attempt, answers};
}

export function submit(attempt, now = Date.now()) {
  if (attempt.submittedAt !== null || !validTime(now)) return attempt;
  return {...attempt, submittedAt: now};
}

export function grade(attempt) {
  const checks = attempt.ids.map((id, i) => {
    const q = bank.get(id);
    const answer = attempt.answers[i];
    return q.kind === 'short' ? matchesShort(answer, q.accepted) : answer === q.correct;
  });
  const correct = checks.filter(Boolean).length;
  return {
    correct,
    total: TOTAL,
    score: Math.round(correct * 1000 / TOTAL) / 10,
    passed: correct >= PASS,
    filled: attempt.answers.filter(isFilled).length,
    checks,
  };
}
