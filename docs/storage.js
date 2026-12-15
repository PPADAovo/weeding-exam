import {TOTAL, validAttempt} from './model.js';
import {chapters} from './data.js';

const KEY = 'weeding-exam:practice-mixed26:v1';
const MAX_RECORDS = 30;

function empty(status) {
  return {current: null, index: 0, records: [], chapter: 1, status};
}

function recent(records) {
  return [...records].sort((a, b) => b.submittedAt - a.submittedAt).slice(0, MAX_RECORDS);
}

function restore(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return empty('damaged');
  const state = empty('ok');
  if (data.current === null || validAttempt(data.current)) state.current = data.current;
  else state.status = 'damaged';

  if (Number.isInteger(data.index) && data.index >= 0 && data.index < TOTAL) {
    if (state.current) state.index = data.index;
  } else state.status = 'damaged';
  if (Number.isInteger(data.chapter) && data.chapter >= 0 && data.chapter <= chapters.length) {
    state.chapter = data.chapter;
  } else state.status = 'damaged';

  if (Array.isArray(data.records)) {
    const submitted = data.records.filter(a => validAttempt(a) && a.submittedAt !== null);
    if (submitted.length !== data.records.length) state.status = 'damaged';
    state.records = recent(submitted);
  } else state.status = 'damaged';
  return state;
}

export function createStore(getStorage = () => window.localStorage) {
  // Keep the exact saved string, including null for a missing key. A failed
  // write must not advance this baseline or hide a change made in another tab.
  let snapshot = null;

  function read() {
    try {
      snapshot = getStorage().getItem(KEY);
    } catch {
      return empty('unavailable');
    }
    if (snapshot === null) return empty('ok');
    try {
      return restore(JSON.parse(snapshot));
    } catch {
      return empty('damaged');
    }
  }

  function write(state) {
    try {
      const {status, ...saved} = restore(state);
      if (status !== 'ok') return 'unavailable';
      const next = JSON.stringify(saved);
      const storage = getStorage();
      if (storage.getItem(KEY) !== snapshot) return 'conflict';
      if (next !== snapshot) storage.setItem(KEY, next);
      snapshot = next;
      return 'ok';
    } catch {
      return 'unavailable';
    }
  }

  function changed() {
    try {
      return getStorage().getItem(KEY) !== snapshot;
    } catch {
      return false;
    }
  }

  return {read, write, changed, key: KEY};
}
