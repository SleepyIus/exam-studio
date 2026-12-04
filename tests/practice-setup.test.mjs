import test from 'node:test';
import assert from 'node:assert/strict';
import {blankQuestion,practiceSummary,practiceIssuesFor,hasKey,hasSuppliedKey,scoreExam,validateBackup} from '../dist/core.mjs';
import {createAttempt,attemptQuestions,validateAttemptOrder} from '../dist/shuffle.mjs';
import {toBackup} from '../dist/storage.mjs';
const q=(number=1)=>({...blankQuestion(number),prompt:'Choose a blue label.',options:[{label:'A',text:'Blue'},{label:'B',text:'Green'},{label:'C',text:'Gray'}],answer:['A'],rationale:'The supplied example uses Blue.'});
const exam=questions=>({id:'sample',title:'Synthetic exam',questions,parserVersion:2,coverageReviewed:false,warnings:[],history:[]});
const start=e=>{const selected=practiceSummary(e).available;return {...createAttempt({...e,questions:selected},{choices:true}),questionIds:selected.map(q=>q.id),practiceVersion:1,gradingMode:'supplied'};};
test('unreviewed content can start without revealing or confirming keys',()=>{
 const e=exam([q()]);const before=structuredClone(e);const summary=practiceSummary(e);
 assert.equal(summary.canStart,true);assert.equal(summary.supplied,1);assert.equal(summary.confirmed,0);assert.deepEqual(e,before);assert.equal(hasKey(e.questions[0]),false);
});
test('missing keys allow practice and remain ungraded',()=>{
 const x=q();x.answer=[];const e=exam([x]);e.attempt=start(e);const result=scoreExam(e,{[x.id]:['A']});assert.equal(result.graded,0);assert.equal(result.ungraded,1);assert.equal(result.percent,null);
});
test('supplied-key scores are unverified without mutating review flags',()=>{
 const x=q(),e=exam([x]);e.attempt=start(e);const result=scoreExam(e,{[x.id]:['A']});assert.equal(result.percent,100);assert.equal(result.unverified,1);assert.equal(x.keyConfirmed,false);assert.equal(x.reviewed,false);assert.equal(hasKey(x),false);
});
test('checked-only and legacy attempts do not score unchecked keys',()=>{
 for(const mode of [undefined,'confirmed']){const x=q(),e=exam([x]);e.attempt={...createAttempt(e),...(mode?{gradingMode:mode}:{})};assert.equal(scoreExam(e,{[x.id]:['A']}).graded,0);}
});
test('mixed key states report the unverified portion separately',()=>{
 const a=q(1),b=q(2),c=q(3);a.keyConfirmed=true;c.answer=[];const e=exam([a,b,c]);e.attempt=start(e);const r=scoreExam(e,{[a.id]:['A'],[b.id]:['B']});assert.equal(r.percent,50);assert.equal(r.unverified,1);assert.equal(r.graded,2);assert.equal(r.ungraded,1);
});
for(const type of ['single','multiple','selectN','numeric','matrix'])test(`supplied scoring respects ${type} interaction rules`,()=>{
 const x=q();x.type=type;let response=['A'];
 if(type==='multiple'||type==='selectN'){x.answer=['A','C'];response=['C','A'];x.selectCount=2;}
 if(type==='numeric'){x.options=[];x.answer=[];x.numericAnswer='2.5';response='2.50';}
 if(type==='matrix'){x.options=[];x.answer=[];x.matrix={mode:'multiple',rows:[{id:'r1',text:'One'},{id:'r2',text:'Two'}],columns:[{id:'a',text:'Positive'},{id:'b',text:'Even'}],key:{r1:['a'],r2:['a','b']}};response={r1:['a'],r2:['b','a']};}
 const e=exam([x]);e.attempt=start(e);const r=scoreExam(e,{[x.id]:response});assert.equal(r.correct,1);assert.equal(r.unverified,1);assert.equal(x.keyConfirmed,false);
});
for(const problem of ['missing-choice','too-many','duplicate','unreadable'])test(`invalid supplied key stays ungraded: ${problem}`,()=>{
 const x=q();if(problem==='missing-choice')x.answer=['Z'];if(problem==='too-many')x.answer=['A','B'];if(problem==='duplicate')x.answer=['A','A'];if(problem==='unreadable')x.keyStatus='supplied-unreadable';
 assert.equal(practiceIssuesFor(x).length,0);assert.equal(hasSuppliedKey(x),false);const e=exam([x]);e.attempt=start(e);assert.equal(scoreExam(e,{[x.id]:['A']}).graded,0);
});
test('a partial matrix key allows practice but never grants a score',()=>{
 const x={...q(),type:'matrix',options:[],answer:[],matrix:{mode:'single',rows:[{id:'r1',text:'One'},{id:'r2',text:'Two'}],columns:[{id:'a',text:'Odd'},{id:'b',text:'Even'}],key:{r1:['a']}}};
 const e=exam([x]);assert.equal(practiceSummary(e).canStart,true);e.attempt=start(e);assert.equal(scoreExam(e,{[x.id]:{r1:['a'],r2:['b']}}).graded,0);
});
test('unsupported and incomplete questions stay saved outside the chosen attempt',()=>{
 const a=q(1),b={...q(2),type:'unsupported'},c={...q(3),prompt:''},d=q(4),e=exam([a,b,c,d]);const summary=practiceSummary(e);assert.equal(summary.blocked.length,2);e.attempt=start(e);validateAttemptOrder(e,e.attempt);assert.deepEqual(attemptQuestions(e),[a,d]);assert.equal(e.questions.length,4);assert.equal(scoreExam(e,{[a.id]:['A'],[d.id]:['A']}).graded,2);
});
test('required PDF attachment and no playable questions prevent starting',()=>{
 assert.equal(practiceSummary({...exam([q()]),sourcePdfSpec:{name:'source.pdf'}}).canStart,false);assert.equal(practiceSummary(exam([{...q(),type:'unsupported'}])).canStart,false);assert.equal(practiceSummary(exam([])).canStart,false);
});
test('backup retains subset, grading mode, shuffle and unverified score history',()=>{
 const a=q(),b={...q(2),type:'unsupported'},e=exam([a,b]);e.attempt=start(e);e.attempt.answers[a.id]=['A'];e.history=[{finishedAt:123,graded:1,correct:1,percent:100,unverified:1}];
 const copy=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(copy);assert.deepEqual(copy.exams[0].attempt,e.attempt);assert.equal(scoreExam(copy.exams[0],copy.exams[0].attempt.answers).unverified,1);
});
for(const kind of ['duplicate','unknown','empty','reordered','skipped-answer','position','mode'])test(`reject malformed saved practice: ${kind}`,()=>{
 const a=q(),b={...q(2),type:'unsupported'},c=q(3),e=exam([a,b,c]);e.attempt=start(e);const at=e.attempt;
 if(kind==='duplicate')at.questionIds=[a.id,a.id];if(kind==='unknown')at.questionIds=['missing'];if(kind==='empty')at.questionIds=[];if(kind==='reordered')at.questionIds.reverse();if(kind==='skipped-answer')at.answers[b.id]=['A'];if(kind==='position')at.position=2;if(kind==='mode')at.gradingMode='automatic-confirm';
 assert.throws(()=>validateBackup(JSON.parse(JSON.stringify(toBackup([e])))));
});
