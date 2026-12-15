import {TOTAL} from './model.js?v=2';

const ROOM = '/api/practice?room=1';
const TIMEOUT = 15_000;

function failure(status) {
  const message = {
    401: '로그인이 만료되었습니다. 다시 로그인해 주세요.',
    409: '다른 창에서 시험이 변경되었습니다. 최신 기록을 불러와 주세요.',
    502: '시험 정보를 확인할 수 없어요. 다시 불러와 주세요.',
  }[status] || '시험장과 통신할 수 없어요. 다시 시도해 주세요.';
  return Object.assign(new Error(message), {status});
}

function unpack(payload) {
  const {attempt, questions, result} = payload ?? {};
  if (!attempt || !Number.isSafeInteger(attempt.number) || attempt.number < 1 ||
      typeof attempt.key !== 'string' || !attempt.key ||
      !Array.isArray(attempt.answers) || attempt.answers.length !== TOTAL) {
    throw failure(502);
  }
  const submittedAt = attempt.submittedAt ?? null;
  const done = submittedAt !== null;
  if (done !== (result != null) || (done && !Number.isSafeInteger(submittedAt)) ||
      (attempt.status != null && attempt.status !== (done ? 'submitted' : 'draft'))) {
    throw failure(502);
  }
  const items = done ? result.questions : questions;
  if (!Array.isArray(items) || items.length !== TOTAL || !items.every(q => Number.isInteger(q?.id)) ||
      new Set(items.map(q => q.id)).size !== TOTAL) throw failure(502);
  if (done && (result.total !== TOTAL || result.correct !== items.filter(q => q.isCorrect).length ||
      items.some(q => typeof q.isCorrect !== 'boolean' || q.correct == null || typeof q.explanation !== 'string'))) {
    throw failure(502);
  }
  return {
    ids: items.map(q => q.id), answers: [...attempt.answers], number: attempt.number,
    submittedAt, items, key: attempt.key,
  };
}

export function toState(payload) {
  if (!payload?.user) throw failure(401);
  if (payload.history != null && !Array.isArray(payload.history)) throw failure(502);
  const current = unpack(payload);
  const records = (payload.history ?? []).map(unpack)
    .filter(a => a.submittedAt !== null && a.key !== current.key);
  if (current.submittedAt !== null) records.unshift(current);
  const index = payload.attempt.index;
  return {
    current, records, status: 'ok', user: {name: payload.user.name},
    index: Number.isInteger(index) && index >= 0 && index < current.items.length ? index : 0,
  };
}

function snapshot({current, index}) {
  return {key: current.key, answers: [...current.answers], index};
}

export function createRoomClient({request = fetch, onStatus = () => {}} = {}) {
  let key, revision, timer, pending, saving, blocked;
  let busy = false, committing = false;

  async function exchange(url, body, signal) {
    let response;
    try {
      response = await request(url, {
        mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal,
        ...(body === undefined ? {method: 'GET'} : {
          method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
          keepalive: true,
        }),
      });
    } catch {
      throw failure(0);
    }
    if (!response.ok) throw failure(response.status);
    try {
      return await response.json();
    } catch {
      throw failure(502);
    }
  }

  async function api(url, body) {
    const controller = new AbortController();
    let timeout;
    const deadline = new Promise((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        reject(failure(0));
      }, TIMEOUT);
    });
    try {
      return await Promise.race([exchange(url, body, controller.signal), deadline]);
    } finally {
      clearTimeout(timeout);
    }
  }

  function report(error) {
    if (error.status === 401 || error.status === 409) blocked = error;
    onStatus(error.status === 401 ? 'expired' : blocked?.status === 409 ? 'conflict' : 'error');
  }

  async function refresh() {
    const payload = await api(ROOM);
    const state = toState(payload);
    if (!Number.isSafeInteger(payload.attempt.revision) || payload.attempt.revision < 0) throw failure(502);
    key = state.current.key;
    revision = payload.attempt.revision;
    pending = blocked = null;
    onStatus('ok');
    return state;
  }

  async function post(action, data) {
    if (data.key !== key) throw failure(409);
    const result = await api(ROOM, {action, ...data, revision});
    if (!Number.isSafeInteger(result?.revision) || result.revision <= revision) throw failure(502);
    revision = result.revision;
  }

  function change(state) {
    if (busy || blocked || state.current?.submittedAt !== null) return;
    pending = snapshot(state);
    onStatus('saving');
    clearTimeout(timer);
    timer = setTimeout(() => flush().catch(() => {}), 300);
  }

  async function drain() {
    try {
      onStatus('saving');
      while (pending) {
        const sent = pending;
        await post('save', sent);
        // Input received during the request replaces pending, never the sent snapshot.
        if (pending === sent) pending = null;
      }
      if (!busy) onStatus('ok');
    } catch (error) {
      report(error);
      throw error;
    } finally {
      clearTimeout(timer);
      saving = null;
    }
  }

  async function flush() {
    clearTimeout(timer);
    if (blocked) throw blocked;
    if (!saving && pending) saving = drain();
    await saving;
  }

  // An explicit reload can resolve a stale revision. Never replay the old
  // answers with a newly fetched revision or with another account's session.
  async function run(action, state) {
    if (busy) throw failure(0);
    busy = true;
    try {
      const data = state && snapshot(state);
      if (!blocked || (action !== 'load' && action !== 'logout')) {
        try {
          await flush();
        } catch (error) {
          if (action !== 'logout' || !blocked) throw error;
        }
      }
      if (action === 'logout') {
        await api('/api/auth/logout', {});
        key = revision = pending = blocked = null;
        onStatus('ok');
        return;
      }
      if (action !== 'load') {
        committing = true;
        onStatus('saving');
        await post(action, data);
        // Even if the follow-up GET fails, the server has already committed.
        blocked = failure(409);
        committing = false;
      }
      return await refresh();
    } catch (error) {
      if (error !== blocked) report(error);
      throw error;
    } finally {
      busy = committing = false;
    }
  }

  return {
    load: () => run('load'),
    change, flush,
    async finish(action, state) {
      if (action !== 'submit' && action !== 'reset') throw new TypeError('Invalid exam action');
      return run(action, state);
    },
    logout: () => run('logout'),
    dirty: () => Boolean(pending || committing),
  };
}
