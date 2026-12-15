import test from 'node:test';
import assert from 'node:assert/strict';
import {home,study} from '../docs/study.js';
import {visibleNumbers,exam} from '../docs/exam.js';
import {questions,setAnswer} from '../docs/model.js';
import {newAttempt,answerFor,submit} from '../fixtures/attempts.mjs';
import {certificate,records} from '../docs/records.js';


const start = () => ({current:null, index:0, records:[], chapter:1});
const view = {chapter:0,only:false,index:0};
test('홈, 단원, 전체 보기에 45개 세부 목차 링크와 목적지가 일치한다',()=>{
  const state=start();
  assert.ok(home(state).includes('시험 시작하기'));
  assert.equal(home(state).match(/class="chapter"/g).length,12);
  const all=study(0,state);
  for(let n=1;n<=12;n++){
    const page=study(n,state);
    const links=Array.from(page.matchAll(/href="#study-\d+-(unit-\d+-\d+)"/g));
    assert.ok(links.length>0);
    for(const [,id] of links) {
      assert.ok(page.includes('id="'+id+'"'));
      assert.ok(all.includes('id="'+id+'"'));
      assert.ok(all.includes('href="#study-all-'+id+'"'));
    }
  }
  assert.equal(all.match(/id="unit-/g).length,45);
});
test('문항 해설과 정답 표시는 제출한 시험에서만 보인다',()=>{
  const draft=newAttempt();
  const marked=submit(draft);
  for(const index of [0,20]){
    const pane={...view,index};
    const preview=exam(draft,pane,'ok');
    const result=exam(marked,pane,'ok');
    assert.ok(!preview.includes('class="explain'));
    assert.ok(!preview.includes(marked.items[index].explanation));
    assert.ok(result.includes(marked.items[index].explanation));
  }
});
test('미응답 필터로 단답형을 입력하는 동안 해당 문항이 유지된다',()=>{
  const pending={...view,index:20,only:true};
  const attempt=setAnswer(newAttempt(),20,'예');
  assert.ok(visibleNumbers(attempt,pending).includes(20));
  assert.ok(exam(attempt,pending,'ok').includes('value="예"'));
  assert.ok(!visibleNumbers(attempt,{...pending,index:21}).includes(20));
  assert.ok(!visibleNumbers(submit(setAnswer(attempt,20,answerFor(attempt.items[20]))),pending).includes(20));
});
test('단원 필터와 오답 복습을 결합하고 정답이 모두 맞는 단원의 빈 화면을 처리한다',()=>{
  let a=newAttempt();
  const items=questions(a);
  items.forEach((q,i)=>{ if(q.chapter===1)a=setAnswer(a,i,answerFor(q)) });
  a=submit(a);
  const filter={...view,only:true,chapter:1,index:-1};
  assert.deepEqual(visibleNumbers(a,filter),[]);
  assert.ok(exam(a,filter,'ok').includes('전체 문항 보기'));
  assert.ok(visibleNumbers(a,{...filter,chapter:0}).length>0);
});
test('주관식 문자열은 재열람 시에도 HTML로 실행되지 않는다',()=>{
  const a=setAnswer(newAttempt(),20,'"><br><input>');
  for(const examData of [a,submit(a)]) {
    const html=exam(examData,{...view,index:20},'ok');
    assert.ok(html.includes('&quot;&gt;&lt;br&gt;&lt;input&gt;'));
    assert.ok(!html.includes('<br><input>'));
  }
});
test('16개 정답부터 기록에서 기념 자격증 발급과 인쇄가 가능하다',()=>{
  for(const expected of [15,16]) {
    let a=newAttempt();
    questions(a).slice(0,expected).forEach((q,i)=>{a=setAnswer(a,i,answerFor(q))});
    a=submit(a);
    const html=records({current:a,records:[a]});
    assert.ok(html.includes('#review-1'));
    assert.equal(html.includes('data-action="certificate"'),expected===16);
    assert.equal(certificate(a).includes('data-action="print"'),expected===16);
  }
});
