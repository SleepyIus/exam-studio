import test from 'node:test';
import assert from 'node:assert/strict';
import {exportFixture} from './export-fixture.mjs';
import {feedbackState,checkAnswer,answerLocked,scoreExam,validateBackup} from '../dist/core.mjs';
import {buildAttemptReport} from '../dist/attempt-report.mjs';
import {createBackupTransfer,readBackupTransfer,prepareBackupRestore} from '../dist/backup-transfer.mjs';
import {defaultWorkspace} from '../dist/workspace.mjs';
import {toBackup} from '../dist/storage.mjs';

function practice(){
  const exam=exportFixture();
  delete exam.attempt.finishedAt;
  return exam;
}

test('legacy attempts and new attempts with feedback off reveal nothing',()=>{
  const {attempt,questions:[q]}=practice();
  for(const enabled of [undefined,false]){
    attempt.immediateFeedback=enabled;
    assert.equal(feedbackState(q,attempt),'hidden');
    assert.equal(checkAnswer(q,attempt),false);
    assert.equal(answerLocked(q,attempt),false);
  }
});

test('checking one response never reveals other answers or confirms a key',async()=>{
  const e=practice(),a=e.attempt,[first,second]=e.questions;
  a.immediateFeedback=true;
  a.answers[first.id]=['C'];
  assert.equal(feedbackState(first,a),'ready');
  assert.ok(checkAnswer(first,a));
  assert.equal(feedbackState(first,a),'incorrect');
  assert.equal(feedbackState(second,a),'ready');
  assert.equal(first.keyConfirmed,false);
  assert.equal(checkAnswer(first,a),false);
  await assert.rejects(buildAttemptReport(e),/Submit/);
  a.finishedAt=2000;
  assert.equal(checkAnswer(second,a),false);
  const report=await buildAttemptReport(e);
  assert.equal(report.items[0].status,'incorrect');
  assert.match(report.provenance,/locked before submission: 1/);
});

test('all response types use the same grading as submission, including shuffled answers and numeric tolerance',()=>{
  const e=practice(),a=e.attempt;
  a.immediateFeedback=true;
  a.answers.q4='2.509';
  const before=scoreExam(e,a.answers);
  for(const [i,q] of e.questions.entries()){
    assert.ok(checkAnswer(q,a),q.type);
    assert.equal(feedbackState(q,a),'correct',q.type);
    assert.equal(feedbackState(q,a),before.items[i].status);
  }
  assert.deepEqual(scoreExam(e,a.answers),before);
  assert.equal(before.unverified,11);
});

test('partial selections, malformed numbers, and incomplete multi-part responses cannot reveal keys',()=>{
  const e=practice(),a=e.attempt;
  a.immediateFeedback=true;
  a.answers={q3:['A'],q4:'2.5.',q5:{r1:['even']},q6:{g0:['square']},q7:{g0:['circle']},
    q8:{g1:['square']},q9:['C','A'],q10:['A'],q11:{date:'02/31/2026',count:'4'}};
  for(const q of e.questions){
    assert.equal(feedbackState(q,a),'incomplete',q.type);
    assert.equal(checkAnswer(q,a),false);
  }
  assert.equal(a.checkedQuestionIds,undefined);
});

test('missing, conflicting, and disallowed unchecked keys stay ungraded and editable',()=>{
  const e=practice(),a=e.attempt,[q]=e.questions;
  a.immediateFeedback=true;
  for(const item of [{...q,answer:[]},{...q,keyStatus:'supplied-unreadable'},{...q,answer:['X']},q]){
    if(item===q)a.gradingMode='confirmed';
    assert.equal(feedbackState(item,a),'ungraded');
    assert.equal(checkAnswer(item,a),false);
    assert.equal(answerLocked(item,a),false);
  }
  q.keyConfirmed=true;
  assert.ok(checkAnswer(q,a));
  assert.equal(feedbackState(q,a),'correct');
});

test('switching off feedback and restoring a backup keeps the original checked response locked',async()=>{
  const e=practice(),a=e.attempt,[q]=e.questions;
  a.immediateFeedback=true;
  a.allowPrevious=false;
  assert.ok(checkAnswer(q,a));
  a.immediateFeedback=false;
  const transfer=await createBackupTransfer([e],[],defaultWorkspace());
  const {data}=await readBackupTransfer(transfer.text);
  const [copy]=prepareBackupRestore(data,defaultWorkspace(),[]).exams;
  assert.equal(answerLocked(copy.questions[0],copy.attempt),true);
  assert.equal(feedbackState(copy.questions[0],copy.attempt),'locked');
  assert.equal(copy.attempt.allowPrevious,false);
  copy.attempt.immediateFeedback=true;
  assert.equal(feedbackState(copy.questions[0],copy.attempt),'correct');
  assert.equal(feedbackState(copy.questions[1],copy.attempt),'ready');
});

test('backup validation rejects invalid feedback settings and locks',()=>{
  for(const invalid of [{immediateFeedback:'true'},{checkedQuestionIds:'q1'},
    {checkedQuestionIds:['q1','q1']},{checkedQuestionIds:['unknown']},
    {checkedQuestionIds:['q3'],answers:{q3:['A']}},{checkedQuestionIds:['q1'],gradingMode:'confirmed'}]){
    const e=practice();
    Object.assign(e.attempt,invalid);
    assert.throws(()=>validateBackup(toBackup([e])),/feedback setting|checked responses/);
  }
});
