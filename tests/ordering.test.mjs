import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {extractionRecord} from '../dist/pdf-geometry.mjs';
import {parseExam,parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {validOrder,completeOrder,changeOrder,orderAnswer} from '../dist/ordering.mjs';
import {readSequence,rankedSequence,recognizeOrdering} from '../dist/ordering-import.mjs';
import {orderingView} from '../dist/ordering-view.mjs';
import {answered,scoreQuestion,scoreExam,practiceSummary,hasSuppliedKey,issuesFor,validateBackup} from '../dist/core.mjs';
import {createAttempt} from '../dist/shuffle.mjs';import {toBackup} from '../dist/storage.mjs';
import {validateExamFile,examFromFile} from '../dist/exam-file.mjs';
import {reviewSnapshot,restoreReviewSnapshot,textCorrections,applyTextCorrections} from '../dist/review.mjs';
const exam=()=>{const pages=JSON.parse(fs.readFileSync(new URL('../fixtures/ordering.json',import.meta.url)));return {id:'ordering',title:'Ordering',...parseExam(pages),extraction:extractionRecord(pages)};};
const question=()=>exam().questions[0];
test('complete PDF retains all ten records across mixed heading styles',()=>{
 const e=exam();assert.deepEqual(e.questions.map(q=>q.number),Array.from({length:10},(_,i)=>String(i+1)));
 assert.deepEqual(e.questions.map(q=>q.type),['ordering','ordering','ordering','ordering','ordering','ordering','ordering','ordering','unsupported','single']);
 assert.deepEqual(e.questions[1].options.map(o=>o.text),['Four','One','Three','Two']);assert.deepEqual(e.questions[2].options.map(o=>o.text),['Three','One','Two']);
 assert.equal(e.questions[1].rationale,'The counts progress from one to four.');assert.equal(e.questions[9].rationale,'Sequencing describes arranging steps.');
});
test('arrow, hyphen, comma and ranked keys keep positional meaning',()=>{
 const e=exam();assert.deepEqual(e.questions.slice(0,3).map(q=>q.answer),[['B','A','C'],['B','D','C','A'],['B','C','A']]);assert.deepEqual(e.questions[5].answer,['B','C','A']);
 assert.equal(practiceSummary(e).available.length,9);assert.equal(practiceSummary(e).supplied,5);
});
test('conflicting, partial and absent keys remain ungraded without blocking usable steps',()=>{
 const e=exam();for(const i of [3,4,6,7]){assert.deepEqual(e.questions[i].answer,[]);assert.equal(hasSuppliedKey(e.questions[i]),false);}assert.equal(practiceSummary(e).blocked.length,1);
});
test('adding, moving and removing steps never changes their source labels or text',()=>{
 const q=question(),snapshot=structuredClone(q.options);let a=[];for(const l of ['A','B','C'])a=changeOrder(q.options,a,'add',l);
 a=changeOrder(q.options,a,'up','B');assert.deepEqual(a,['B','A','C']);a=changeOrder(q.options,a,'down','A');assert.deepEqual(a,['B','C','A']);
 a=changeOrder(q.options,a,'remove','C');assert.deepEqual(a,['B','A']);assert.deepEqual(q.options,snapshot);
});
test('invalid moves, duplicate additions and unknown labels cannot corrupt a response',()=>{
 const q=question();for(const [action,label] of [['up','A'],['down','B'],['add','A'],['add','Z'],['remove','Z']])assert.deepEqual(changeOrder(q.options,['A','B'],action,label),['A','B']);
 for(const v of [['A','A'],['Z'],{A:1},null,['A','B','C','D']])assert.equal(validOrder(q.options,v),false);
});
test('no printed order counts as an answer until the user places every step',()=>{
 const q=question();assert.equal(answered(q,undefined),false);assert.equal(answered(q,[]),false);assert.equal(answered(q,['A','B']),false);assert.equal(answered(q,['A','B','C']),true);
});
test('the same labels in a different order score incorrect',()=>{
 const q={...question(),keyConfirmed:true};assert.equal(scoreQuestion(q,['B','A','C']),'correct');assert.equal(scoreQuestion(q,['A','B','C']),'incorrect');assert.equal(scoreQuestion(q,['B','A']),'unanswered');
 assert.equal(scoreQuestion({...q,answer:['B','A']},['B','A','C']),'ungraded');
});
test('supplied sequence scoring is unverified and preserves keyless items',()=>{
 const e=exam(),qs=practiceSummary(e).available;e.attempt={...createAttempt({...e,questions:qs}),practiceVersion:1,questionIds:qs.map(q=>q.id),gradingMode:'supplied'};
 const answers=Object.fromEntries(qs.map(q=>[q.id,q.answer]));const s=scoreExam(e,answers);assert.equal(s.correct,5);assert.equal(s.unverified,5);assert.equal(s.ungraded,4);
});
test('results describe user order rather than printed choice order',()=>assert.equal(orderAnswer(question(),['C','B','A']),'1. C. Green\n2. B. Red\n3. A. Blue'));
test('practice controls reveal no key and provide accessible non-drag actions',()=>{
 const q=question();const html=orderingView(q);assert.match(html,/No steps placed yet/);assert.doesNotMatch(html,/sequence-list|requested labels\./);assert.match(html,/aria-label="Add step A"/);
 const partial=orderingView(q,['B','A']);assert.match(partial,/Move up step A/);assert.match(partial,/Move down step B/);assert.match(partial,/Remove step B/);assert.ok(partial.indexOf('B. Red')<partial.indexOf('A. Blue'));
 q.options[0].text='<script>unsafe</script>';assert.match(orderingView(q),/&lt;script&gt;unsafe/);assert.doesNotMatch(orderingView(q),/<script>/);
});
test('choice shuffle settings never reorder the source step bank',()=>{
 const e=exam(),a=createAttempt(e,{choices:true},()=>0);for(const q of e.questions.filter(q=>q.type==='ordering'))assert.equal(a.choiceOrder[q.id],undefined);
});
test('partial order and forward-only setting survive backup validation',()=>{
 const e=exam(),q=e.questions[0];e.attempt={...createAttempt({...e,questions:[q]}),practiceVersion:1,questionIds:[q.id],gradingMode:'supplied',allowPrevious:false,answers:{[q.id]:['C','A']}};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.deepEqual(b.exams[0].attempt.answers[q.id],['C','A']);assert.equal(b.exams[0].attempt.allowPrevious,false);
 b.exams[0].attempt.answers[q.id]=['A','A'];assert.throws(()=>validateBackup(b),/saved answer/);
});
test('optional structured files accept complete sequences or null, rejecting partial keys',()=>{
 const q=question(),d={format:'exam-studio-exam',version:1,title:'Order',questions:[{id:'q1',type:'ordering',prompt:q.prompt,choices:q.options.map(o=>({id:o.label,text:o.text})),key:['B','A','C']}]};
 validateExamFile(d);const e=examFromFile(d);assert.deepEqual(e.questions[0].answer,['B','A','C']);assert.equal(e.questions[0].keyConfirmed,false);
 for(const k of [['A','B'],['A','A','C'],['A','B','Z']]){d.questions[0].key=k;assert.throws(()=>validateExamFile(d));}d.questions[0].key=null;validateExamFile(d);
});
test('source corrections and undo preserve ordered identity',()=>{
 const e=exam(),before=reviewSnapshot(e);e.questions[0].keyConfirmed=true;applyTextCorrections(e,textCorrections(e,'Blue','Azure',['options']));assert.equal(e.questions[0].keyConfirmed,false);assert.deepEqual(e.questions[0].answer,['B','A','C']);restoreReviewSnapshot(e,before);assert.equal(e.questions[0].options[0].text,'Blue');
});
test('order recognition refuses subset tasks and respects explicit basic question types',()=>{
 const q=question();assert.ok(recognizeOrdering({...q,prompt:'Select two of the steps in order.'}).reason);assert.equal(recognizeOrdering({...q,sourceType:'Choose one'}),null);
 assert.ok(recognizeOrdering({...q,options:[...q.options,q.options[0]]}).reason);
});
test('sequence parsing never treats marked correct choices or prose as a key',()=>{
 const q=question();for(const raw of ['A. Correct.','First A, then B','A > B','A > A > C','A > B > Z'])assert.equal(readSequence(raw,q.options),null);
 for(const raw of ['B -> A -> C','B → A → C','B-A-C','B, A, C','Ordered response B > A > C'])assert.deepEqual(readSequence(raw,q.options),['B','A','C']);
});
test('ranked rationales require unique consecutive ranks for every step',()=>{
 const q=question();assert.deepEqual(rankedSequence('1. B - First\n2. A - Second\n3. C - Third',q.options),['B','A','C']);
 assert.equal(rankedSequence('A. Correct\nB. Correct\nC. Correct',q.options),undefined);
 assert.equal(rankedSequence('A. Step 1 - First\nB. Step 1 - Duplicate\nC. Step 3 - Third',q.options),null);
});
test('quick and detailed order conflicts remain ungraded even with equal label sets',()=>{
 const q=question();applyKey([q],parseAnswerKey(['1 B>A>C','Q1 | Detail','Answer: A>B>C']));assert.deepEqual(q.answer,[]);assert.equal(q.keyStatus,'supplied-unreadable');
});
test('later numbered explanation lines never become quick sequence keys',()=>{
 const q=question();applyKey([q],parseAnswerKey(['1 B>A>C','Q8 | Matrix','Answer: row keys','1. A description of a row.','Q9 | Other item','Answer: B']));assert.deepEqual(q.answer,['B','A','C']);
});
test('attached keys preserve document and section boundaries',()=>{
 const a=question(),b=structuredClone(a),c=structuredClone(a);a.sectionId='a';b.sectionId='b';c.documentId='other';c.sectionId='a';
 applyKey([a,b,c],parseAnswerKey(['1 C>B>A'],{sectionId:'a',documentId:a.documentId}));assert.deepEqual(a.answer,['C','B','A']);assert.deepEqual(b.answer,['B','A','C']);assert.deepEqual(c.answer,['B','A','C']);
 applyKey([a,b],parseAnswerKey(['1 A>B>C'],{documentId:a.documentId}));assert.deepEqual(a.answer,[]);assert.deepEqual(b.answer,[]);
});
test('malformed replacement keys clear an earlier supplied sequence',()=>{
 const q=question();applyKey([q],parseAnswerKey(['1 A>B']));assert.equal(hasSuppliedKey(q),false);assert.deepEqual(q.answer,[]);assert.equal(issuesFor(q).length,0);
});
