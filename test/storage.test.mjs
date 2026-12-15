import test from 'node:test';
import assert from 'node:assert/strict';
import {newAttempt, setAnswer, submit, TOTAL} from '../docs/model.js';
import {createStore} from '../docs/storage.js';

function memory() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
  };
}
const empty = () => ({current: null, index: 0, records: [], chapter: 1});
const draft = () => ({
  ...empty(), current: setAnswer(newAttempt(), 20, '체관'), index: TOTAL - 1, chapter: 12,
});

test('빈 저장소 읽기는 기본값을 반환하고 저장소를 수정하지 않는다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  assert.ok(store.key.includes('weeding-exam'));
  assert.deepEqual(store.read(), {...empty(), status: 'ok'});
  assert.equal(storage.getItem(store.key), null);
  assert.equal(store.changed(), false);
  assert.equal(store.write({...empty(), chapter: 0}), 'ok');
  assert.equal(store.read().chapter, 0);
});

test('새로고침하면 답안과 마지막 문제, 학습한 장이 복원된다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  const state = draft();
  assert.equal(store.write({...state, status: 'unavailable'}), 'ok');
  assert.equal(store.changed(), false);
  assert.deepEqual(JSON.parse(storage.getItem(store.key)), state);
  const second = createStore(() => storage);
  assert.deepEqual(second.read(), {...state, status: 'ok'});
});

test('현재 제출본과 최근 제출 30건을 최신순으로 보존하고 입력 배열은 수정하지 않는다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  let current = null;
  const records = [];
  for (let n = 1; n <= 35; n++) {
    current = submit(newAttempt(current), 1700000000000 + n);
    records.push(current);
  }
  assert.equal(store.write({...empty(), current, records}), 'ok');
  const restored = store.read();
  assert.equal(records.length, 35);
  assert.equal(records[0].number, 1);
  assert.deepEqual(restored.current, current);
  assert.deepEqual(restored.records, [...records].reverse().slice(0, 30));
  assert.equal(restored.status, 'ok');
});

test('다른 탭에 저장된 답안과 삭제를 감지하고 변경된 값을 덮어쓰지 않는다', () => {
  const storage = memory();
  const a = createStore(() => storage);
  const b = createStore(() => storage);
  a.read();
  b.read();
  const first = draft();
  assert.equal(a.write(first), 'ok');
  assert.equal(b.changed(), true);
  assert.equal(b.write(draft()), 'conflict');
  assert.equal(b.changed(), true);
  assert.deepEqual(b.read(), {...first, status: 'ok'});
  assert.equal(b.changed(), false);
  assert.equal(b.write({...first, index: 3}), 'ok');
  assert.equal(a.write(first), 'conflict');
  assert.equal(a.read().index, 3);
  storage.removeItem(a.key);
  assert.equal(a.changed(), true);
  assert.equal(a.write(first), 'conflict');
  assert.equal(storage.getItem(a.key), null);
  assert.deepEqual(a.read(), {...empty(), status: 'ok'});
});

test('손상된 JSON은 자동으로 덮어쓰지 않고 다음 저장에서 복구한다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  for (const raw of ['{', 'null', '[]', '{}', '123', '']) {
    storage.setItem(store.key, raw);
    assert.deepEqual(store.read(), {...empty(), status: 'damaged'});
    assert.equal(store.changed(), false);
    assert.equal(storage.getItem(store.key), raw);
  }
  assert.equal(store.write(draft()), 'ok');
  assert.equal(store.read().status, 'ok');
});

test('잘못된 시험, 미제출 이력, 범위를 벗어난 번호만 제외하고 정상 데이터는 복구한다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  const current = newAttempt();
  const saved = submit(current);
  storage.setItem(store.key, JSON.stringify({
    current: {...current, ids: [1]}, records: [null, current, saved, {}], index: TOTAL, chapter: 13,
  }));
  assert.deepEqual(store.read(), {...empty(), records: [saved], status: 'damaged'});
  storage.setItem(store.key, JSON.stringify({current, records: null, index: -1, chapter: 1.5}));
  assert.deepEqual(store.read(), {...empty(), current, status: 'damaged'});
});

test('브라우저가 저장소 접근을 차단해도 예외를 던지거나 답안을 바꾸지 않는다', () => {
  function denied() { throw new Error('SecurityError'); }
  for (const getStorage of [denied, () => null, () => ({getItem: denied})]) {
    const store = createStore(getStorage);
    const state = draft();
    assert.deepEqual(store.read(), {...empty(), status: 'unavailable'});
    assert.equal(store.changed(), false);
    assert.equal(store.write(state), 'unavailable');
    assert.equal(state.current.answers[20], '체관');
  }
});

test('저장 용량 초과 후 이전 데이터 보호와 재시도가 가능하다', () => {
  const storage = memory();
  const store = createStore(() => storage);
  const oldState = draft();
  const latest = {...oldState, current: setAnswer(oldState.current, 20, '체관부')};
  assert.equal(store.write(oldState), 'ok');
  const save = storage.setItem;
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(store.write(latest), 'unavailable');
  assert.equal(store.changed(), false);
  assert.deepEqual(JSON.parse(storage.getItem(store.key)), oldState);
  storage.setItem = save;
  assert.equal(store.write(latest), 'ok');
  assert.deepEqual(store.read(), {...latest, status: 'ok'});
});

test('접근이 복구되었을 때 읽지 못한 기존 기록을 보호한다', () => {
  const storage = memory();
  let blocked = true;
  const store = createStore(() => blocked ? null : storage);
  const original = draft();
  storage.setItem(store.key, JSON.stringify(original));
  assert.equal(store.read().status, 'unavailable');
  blocked = false;
  assert.equal(store.write(draft()), 'conflict');
  assert.deepEqual(store.read(), {...original, status: 'ok'});
});
