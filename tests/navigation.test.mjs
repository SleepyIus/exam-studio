import test from 'node:test';
import assert from 'node:assert/strict';
import {allowsPrevious,canNavigateAttempt,blankQuestion,validateBackup,scoreExam} from '../dist/core.mjs';
import {createAttempt,attemptQuestions} from '../dist/shuffle.mjs';
import {toBackup} from '../dist/storage.mjs';

function fixture(allowPrevious){
 const questions=Array.from({length:4},(_,i)=>({...blankQuestion(i+1),prompt:'Choose the blue label.',options:[{label:'A',text:'Blue'},{label:'B',text:'Green'}],answer:['A']}));
 const exam={id:'navigation-fixture',title:'Synthetic navigation exam',questions,history:[]};
 // Keep a source question outside the attempt to exercise subset position handling.
 const selected={...exam,questions:[questions[0],questions[2],questions[3]]};
 exam.attempt={...createAttempt(selected,{choices:true}),practiceVersion:1,questionIds:selected.questions.map(q=>q.id),gradingMode:'supplied',...(allowPrevious===undefined?{}:{allowPrevious})};
 return exam;
}

test('legacy and enabled attempts retain previous and question-list navigation',()=>{
 for(const attempt of [{position:2},{position:2,allowPrevious:true}]){
  assert.equal(allowsPrevious(attempt),true);
  for(let i=0;i<5;i++)assert.equal(canNavigateAttempt(attempt,i,5),true);
 }
});
test('forward-only navigation rejects earlier questions and skipping ahead at every position',()=>{
 for(let position=0;position<5;position++)for(let target=0;target<5;target++){
  assert.equal(canNavigateAttempt({position,allowPrevious:false},target,5),target===position||target===position+1);
 }
});
test('navigation rejects out-of-range and non-integer destinations in either mode',()=>{
 for(const allowPrevious of [true,false])for(const target of [-1,3,1.5,NaN,Infinity,'1',null]){
  assert.equal(canNavigateAttempt({position:1,allowPrevious},target,3),false);
 }
 assert.equal(canNavigateAttempt(undefined,0,3),false);
});
for(const mode of [undefined,true,false])test(`backup preserves navigation setting and subset position: ${mode??'legacy'}`,()=>{
 const exam=fixture(mode);exam.attempt.position=1;exam.attempt.answers[exam.questions[0].id]=['A'];
 const copy=validateBackup(JSON.parse(JSON.stringify(toBackup([exam])))).exams[0];
 assert.deepEqual(copy.attempt,exam.attempt);
 const selected=attemptQuestions(copy);
 assert.equal(selected.length,3);assert.equal(copy.questions.length,4);
 assert.equal(selected[copy.attempt.position].id,exam.questions[2].id);
 assert.equal(canNavigateAttempt(copy.attempt,0,selected.length),mode!==false);
 assert.equal(canNavigateAttempt(copy.attempt,2,selected.length),true);
});
test('forward-only attempts retain responses and grade the complete selected attempt',()=>{
 const exam=fixture(false),selected=attemptQuestions(exam),original=structuredClone(exam.questions);
 for(let i=0;i<selected.length;i++){
  assert.equal(canNavigateAttempt(exam.attempt,i,selected.length),true);exam.attempt.position=i;
  exam.attempt.answers[selected[i].id]=['A'];
 }
 const result=scoreExam(exam,exam.attempt.answers);
 assert.equal(result.percent,100);assert.equal(result.graded,3);assert.equal(result.unverified,3);
 assert.deepEqual(exam.questions,original);
 assert.equal(canNavigateAttempt(exam.attempt,0,selected.length),false);
});
test('backup rejects malformed navigation settings rather than silently enabling previous',()=>{
 for(const value of ['false',0,1,null,{},[]]){
  const exam=fixture(value);
  assert.throws(()=>validateBackup(JSON.parse(JSON.stringify(toBackup([exam])))),/previous-question setting/);
 }
});
