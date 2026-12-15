// Synthetic API fixtures for Node tests only. They contain no exam content.
const CHOICES = 20;
const TOTAL = 26;

function draw(previous) {
  const ids = Array.from({length: 120}, (_, i) => i + 1);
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
  return selected.concat([121, 122, 123, 124, 125, 126]);
}

function item(id, i) {
  const choice = i < CHOICES;
  return {
    id, position: i + 1,
    kind: choice ? 'choice' : 'short',
    text: `연습용 예시 ${id}`,
    options: choice ? ['가', '나', '다', '라'] : [],
    context: '',
    chapter: choice ? Math.ceil(id / 10) : i - CHOICES + 1,
    unit: 1,
  };
}

export function newAttempt(previous = null) {
  const ids = draw(previous);
  const number = (previous?.number ?? 0) + 1;
  return {
    ids, key: 'fixture-' + number, number, submittedAt: null,
    answers: Array(TOTAL).fill(null), items: ids.map(item),
  };
}

export function answerFor(q) {
  return q.kind === 'choice' ? q.id % q.options.length : '예시' + q.id;
}

function validAnswer(index, value) {
  if (value === null) return true;
  return index < CHOICES
    ? Number.isInteger(value) && value >= 0 && value < 4
    : typeof value === 'string' && value.length <= 200;
}

export function submit(attempt, submittedAt = 1700000000000) {
  if (attempt.submittedAt !== null) return attempt;
  if (attempt.answers.length !== TOTAL || attempt.items.length !== TOTAL ||
      !attempt.answers.every((answer, i) => validAnswer(i, answer))) {
    throw new Error('Malformed fixture');
  }
  return {
    ...attempt, submittedAt,
    items: attempt.items.map((q, i) => ({
      ...q, correct: answerFor(q), isCorrect: answerFor(q) === attempt.answers[i],
      explanation: `테스트 해설 ${q.id}`,
    })),
  };
}
