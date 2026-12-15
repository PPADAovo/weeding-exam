// The API supplies the current paper and, after submission, its marking.
export const TOTAL = 26;
export const PASS = 16;

export function questions(attempt) {
  return attempt.items;
}

export function isFilled(value) {
  return typeof value === 'string' ? value.trim().length > 0 : Number.isInteger(value);
}

function validAnswer(item, value) {
  if (!item) return false;
  if (value === null) return true;
  if (item.kind === 'choice') {
    return Number.isInteger(value) && value >= 0 && value < item.options.length;
  }
  return item.kind === 'short' && typeof value === 'string' && value.length <= 200;
}

export function setAnswer(attempt, index, value) {
  if (attempt?.submittedAt !== null || !Number.isInteger(index) || index < 0 || index >= TOTAL) return attempt;
  if (!validAnswer(attempt.items[index], value)) return attempt;
  const answers = [...attempt.answers];
  answers[index] = isFilled(value) ? value : null;
  return {...attempt, answers};
}

export function grade(attempt) {
  const submitted = attempt.submittedAt != null;
  const checks = questions(attempt).map(item => submitted && item.isCorrect === true);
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
