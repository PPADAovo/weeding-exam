import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomClient, toState} from '../docs/room-client.js';

function sheet(number = 1, submitted = false, revision = 4) {
  const questions = Array.from({length: 26}, (_, i) => ({
    id: i < 20 ? 120 - i : 101 + i, kind: i < 20 ? 'choice' : 'short', position: i + 1,
  }));
  return {
    user: {name: '테스트'},
    attempt: {
      key: 'set-' + number, number, revision, index: 5, status: submitted ? 'submitted' : 'draft',
      submittedAt: submitted ? 1700000000000 + number : null, answers: Array(26).fill(null),
    },
    questions,
    result: submitted ? {
      correct: 0, total: 26,
      questions: questions.map(q => ({...q, correct: q.kind === 'choice' ? 0 : '예시', isCorrect: false, explanation: '해설'})),
    } : null,
  };
}

function server(...steps) {
  const calls = [], statuses = [];
  const client = createRoomClient({
    onStatus: status => statuses.push(status),
    request: async (url, init) => {
      calls.push({url, ...init, body: init.body && JSON.parse(init.body)});
      if (!steps.length) throw new Error('Unexpected request');
      const step = await steps.shift();
      if (step instanceof Error) throw step;
      if (typeof step === 'number') return new Response('error', {status: step});
      if (step instanceof Response) return step;
      return Response.json(step);
    },
  });
  return {client, calls, statuses};
}

test('서버가 배정한 문항 순서와 제출한 회차의 해설을 유지한다', () => {
  const payload = sheet(3);
  payload.history = [sheet(2, true), sheet(1, true)];
  const state = toState(payload);
  assert.deepEqual(state.user, {name: '테스트'});
  assert.equal(state.status, 'ok');
  assert.equal(state.index, 5);
  assert.equal(state.current.key, 'set-3');
  assert.deepEqual(state.current.ids, payload.questions.map(q => q.id));
  assert.equal(state.current.items[0].correct, undefined);
  assert.notEqual(state.current.answers, payload.attempt.answers);
  assert.deepEqual(state.records.map(a => a.number), [2, 1]);
  assert.equal(state.records[0].items[0].explanation, '해설');
  const done = toState({...sheet(3, true), history: payload.history});
  assert.deepEqual(done.records.map(a => a.number), [3, 2, 1]);
  assert.equal(done.records[0], done.current);
  assert.equal(done.current.items[0].isCorrect, false);
  assert.deepEqual(toState(sheet()).records, []);
});

test('로그인하지 않은 응답은 401, 손상된 시험 응답은 502로 구분한다', async () => {
  const {client, statuses} = server({user: null}, {user: {name: '테스트'}}, new Response('<html>'));
  await assert.rejects(client.load(), {status: 401});
  assert.equal(statuses.at(-1), 'expired');
  await assert.rejects(client.load(), {status: 502});
  await assert.rejects(client.load(), {status: 502});
  assert.equal(statuses.at(-1), 'error');
  assert.equal(client.dirty(), false);
});

test('문항과 답안은 26개씩 필요하며 제출한 시험은 전체 채점 결과가 있어야 한다', () => {
  const short = sheet();
  short.questions.pop();
  short.attempt.answers.pop();
  const done = sheet(1, true);
  const wrongCount = {...done, result: {...done.result, correct: 1}};
  for (const payload of [
    short,
    {...done, result: null},
    {...done, result: {total: 26, correct: 0}},
    {...done, result: {...done.result, questions: done.questions}},
    {...done, attempt: {...done.attempt, submittedAt: null}},
    {...sheet(2), history: [{...done, result: null}]},
    wrongCount,
  ]) assert.throws(() => toState(payload), {status: 502});
});

test('연속 편집은 마지막 순간의 사본 한 개로 동일 출처에만 저장한다', async () => {
  const {client, calls, statuses} = server(sheet(), {revision: 5});
  const state = await client.load();
  state.current.answers[20] = '체';
  client.change(state);
  state.current.answers[20] = '체관';
  state.index = 20;
  client.change(state);
  state.current.answers[20] = '다른 입력';
  state.index = 21;
  assert.equal(client.dirty(), true);
  assert.equal(statuses.at(-1), 'saving');
  assert.equal(calls.length, 1);
  await new Promise(resolve => setTimeout(resolve, 330));
  await client.flush();
  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[1].method, 'POST');
  for (const call of calls) {
    assert.equal(call.url, '/api/practice?room=1');
    assert.equal(call.credentials, 'same-origin');
    assert.equal(call.mode, 'same-origin');
    assert.equal(call.cache, 'no-store');
    assert.equal(call.redirect, 'error');
  }
  assert.equal(calls[1].headers['Content-Type'], 'application/json');
  assert.deepEqual(calls[1].body, {
    action: 'save', key: 'set-1', index: 20, revision: 4, answers: Array(26).fill(null).with(20, '체관'),
  });
  assert.equal(client.dirty(), false);
  assert.equal(statuses.at(-1), 'ok');
});

test('저장 요청 도중의 입력도 순서대로 저장하며 두 flush가 같은 작업을 기다린다', async () => {
  const gate = Promise.withResolvers();
  const {client, calls} = server(sheet(), gate.promise, {revision: 6});
  const state = await client.load();
  state.current.answers[0] = 0;
  client.change(state);
  const first = client.flush();
  state.current.answers[0] = 2;
  state.index = 1;
  client.change(state);
  const second = client.flush();
  assert.equal(calls.length, 2);
  assert.ok(client.dirty());
  gate.resolve({revision: 5});
  await Promise.all([first, second]);
  assert.deepEqual(calls.slice(1).map(({body}) => [body.revision, body.answers[0], body.index]), [[4, 0, 5], [5, 2, 1]]);
  assert.equal(client.dirty(), false);
});

test('실패한 저장은 미저장 상태를 유지하고 최신 값으로 재시도한다', async () => {
  const {client, calls, statuses} = server(sheet(), new Error('offline'), 503, {revision: 5});
  const state = await client.load();
  client.change(state);
  await assert.rejects(client.flush(), {status: 0});
  assert.equal(client.dirty(), true);
  assert.equal(statuses.at(-1), 'error');
  state.current.answers[0] = 1;
  client.change(state);
  await assert.rejects(client.flush(), {status: 503});
  assert.equal(client.dirty(), true);
  await client.flush();
  assert.equal(calls.at(-1).body.answers[0], 1);
  assert.equal(calls.at(-1).body.revision, 4);
  assert.equal(client.dirty(), false);
});

test('충돌이나 세션 만료가 발생한 후에는 새 시험에 이전 답안을 덮어쓰지 않는다', async () => {
  for (const status of [409, 401]) {
    const {client, calls, statuses} = server(sheet(), status, sheet(2, false, 10), {revision: 11});
    const state = await client.load();
    state.current.answers[1] = 2;
    client.change(state);
    await assert.rejects(client.flush(), {status});
    assert.equal(statuses.at(-1), status === 409 ? 'conflict' : 'expired');
    assert.ok(client.dirty());
    await assert.rejects(client.flush(), {status});
    await assert.rejects(client.finish('submit', state), {status});
    assert.equal(calls.length, 2);
    const fresh = await client.load();
    assert.equal(fresh.current.key, 'set-2');
    assert.equal(client.dirty(), false);
    client.change(fresh);
    await client.flush();
    assert.equal(calls.at(-1).body.key, 'set-2');
    assert.equal(calls.at(-1).body.revision, 10);
    assert.equal(calls.at(-1).body.answers[1], null);
  }
});

test('제출은 저장을 기다린 후 채점 결과를 불러오고 새 시험은 새 키를 사용한다', async () => {
  const done = sheet(1, true, 6);
  done.attempt.answers[1] = 2;
  const {client, calls} = server(sheet(), {revision: 5}, {revision: 6}, done, {revision: 7}, sheet(2, false, 7));
  const state = await client.load();
  state.current.answers[1] = 2;
  client.change(state);
  const graded = await client.finish('submit', state);
  assert.equal(graded.current.items[1].explanation, '해설');
  client.change(graded);
  assert.equal(client.dirty(), false);
  const next = await client.finish('reset', graded);
  assert.equal(next.current.key, 'set-2');
  assert.deepEqual(calls.map(c => c.body?.action || c.method), ['GET', 'save', 'submit', 'GET', 'reset', 'GET']);
  assert.deepEqual(calls.filter(c => c.body).map(c => c.body.revision), [4, 5, 6]);
  assert.equal(calls[2].body.answers[1], 2);
  assert.equal(calls[4].body.key, 'set-1');
  assert.equal(calls[4].body.index, 5);
});

test('제출에 성공한 뒤 조회에 실패해도 중복으로 제출하지 않는다', async () => {
  const {client, calls, statuses} = server(sheet(), {revision: 5}, 503, sheet(1, true, 5));
  const state = await client.load();
  await assert.rejects(client.finish('submit', state), {status: 503});
  assert.equal(statuses.at(-1), 'conflict');
  await assert.rejects(client.finish('submit', state), {status: 409});
  const refreshed = await client.load();
  assert.equal(refreshed.current.items[0].isCorrect, false);
  assert.deepEqual(calls.map(c => c.method), ['GET', 'POST', 'GET', 'GET']);
});

test('요청이 15초간 멈추면 중단하고 답안을 유지한 채로 재시도할 수 있다', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const {client, calls, statuses} = server(sheet(), new Promise(() => {}), {revision: 5});
  const state = await client.load();
  client.change(state);
  const waiting = client.flush();
  t.mock.timers.tick(15_000);
  await assert.rejects(waiting, {status: 0});
  assert.equal(calls[1].signal.aborted, true);
  assert.equal(statuses.at(-1), 'error');
  assert.ok(client.dirty());
  await client.flush();
  assert.equal(client.dirty(), false);
});

test('로그아웃 시 저장을 먼저 시도하고 충돌 중에도 로그아웃을 허용한다', async () => {
  for (const response of [409, {revision: 5}]) {
    const {client, calls} = server(sheet(), response, {ok: true});
    const state = await client.load();
    client.change(state);
    if (response === 409) await assert.rejects(client.flush(), {status: 409});
    await client.logout();
    assert.equal(calls.length, 3);
    assert.equal(calls.at(-1).url, '/api/auth/logout');
    assert.equal(calls.at(-1).method, 'POST');
    assert.deepEqual(calls.at(-1).body, {});
    assert.equal(client.dirty(), false);
  }
});
