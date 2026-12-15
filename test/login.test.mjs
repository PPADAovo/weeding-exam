import test from 'node:test';
import assert from 'node:assert/strict';
import {roomLink,isRoom,isPrivateRoute,homeUrl} from '../docs/routes.js';
import * as studyData from '../docs/data.js';
import * as model from '../docs/model.js';
import {home} from '../docs/study.js';

test('비공개 화면의 직접 주소와 내 기록은 모두 고정된 로그인 서버를 사용한다',()=>{
  for(const route of ['exam','records','review-1','review-37']){
    assert.equal(isPrivateRoute(route),true);
    const url=new URL(roomLink(route));
    assert.equal(isRoom(url),true);
    assert.equal(url.hash,'#'+route);
    assert.equal(url.protocol,'https:');
    assert.equal(url.pathname,'/room');
    assert.equal(url.search,'');
    assert.equal(url.origin,'https://weeding-exam-paper-1104.lwh7310.chatgpt.site');
  }
  for(const publicPage of ['home','chapters','study-all','study-4','study-1-unit-1-1']){
    assert.equal(isPrivateRoute(publicPage),false);
  }
  assert.equal(isRoom(new URL(homeUrl)),false);
  assert.equal(isRoom(new URL('https://example.org/room')),false);
  assert.equal(roomLink('https://example.org/'),roomLink('exam'));
});
test('공개 학습 화면에는 Google 로그인 안내만 있고 시험 출제와 자체 채점 자료는 없다',()=>{
  const html=home({current:null});
  assert.match(html,/Google 로그인/);
  assert.doesNotMatch(html,/로그인 없이|답안 제출|다시 풀기/);
  assert.deepEqual(Object.keys(studyData).sort(),['chapters','studyChapters']);
  assert.equal('newAttempt' in model,false);
  assert.equal('submit' in model,false);
});
