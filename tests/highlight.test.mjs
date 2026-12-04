import test from 'node:test';import assert from 'node:assert/strict';
import {blankQuestion,answered,scoreQuestion,practiceSummary,validateBackup} from '../dist/core.mjs';
import {recognizeHighlight,validHighlight,toggleHighlight,highlightView} from '../dist/highlight.mjs';
import {parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {createAttempt} from '../dist/shuffle.mjs';import {toBackup} from '../dist/storage.mjs';
import {validateExamFile,examFromFile} from '../dist/exam-file.mjs';
const question=()=>({...blankQuestion(),type:'highlight',sourceType:'Highlight findings',prompt:'Which two labels are colors?',options:[{label:'A',text:'Blue'},{label:'B',text:'Triangle'},{label:'C',text:'Red'}],selectCount:2,answer:['A','C'],keyStatus:'candidate'});
test('highlight recognition takes counts from instructions, never the answer key',()=>{
 const q=question();assert.equal(recognizeHighlight(q).selectCount,2);assert.equal(recognizeHighlight({...q,prompt:'Mark relevant phrases.'}).selectCount,0);
 assert.equal(recognizeHighlight({...q,sourceType:'HIGHLIGHT 3 findings',prompt:'Highlight three findings.'}).selectCount,3);
 assert.ok(recognizeHighlight({...q,sourceType:'Highlight 3 findings'}).reason);
});
test('highlight refuses missing banks, competing types and printed checked findings',()=>{
 const q=question();assert.ok(recognizeHighlight({...q,options:[]}).reason);assert.equal(recognizeHighlight({...q,sourceType:'Choose one'}),null);
 q.options[0].text='[x] Blue';assert.ok(recognizeHighlight(q).reason);
});
test('printed empty controls and response instructions leave the actual finding intact',()=>{
 const q=question();q.options[0].text='[ ] Blue';q.options[2].text+=' Paper adaptation: highlight the two complete findings, or record their letters.';
 assert.deepEqual(recognizeHighlight(q).options.map(o=>o.text),['Blue','Triangle','Red']);
});
test('highlight toggles preserve selection limits and allow deselection',()=>{
 const q=question();assert.deepEqual(toggleHighlight(q,['A'],'C'),['A','C']);assert.deepEqual(toggleHighlight(q,['A','C'],'B'),['A','C']);assert.deepEqual(toggleHighlight(q,['A','C'],'A'),['C']);assert.deepEqual(toggleHighlight(q,[],'Z'),[]);
});
test('highlight partial answers stay incomplete; exact selected sets score one point',()=>{
 const q={...question(),keyConfirmed:true};assert.equal(answered(q,[]),false);assert.equal(answered(q,['A']),false);assert.equal(scoreQuestion(q,['C','A']),'correct');assert.equal(scoreQuestion(q,['A','B']),'incorrect');assert.equal(scoreQuestion(q,['A']),'unanswered');
 assert.equal(scoreQuestion({...q,answer:['A']},['A','C']),'ungraded');
});
test('unlimited highlighting requires at least one valid finding',()=>{
 const q={...question(),selectCount:0};assert.equal(answered(q,['A']),true);assert.equal(answered(q,['Z']),false);assert.equal(answered(q,['A','A']),false);
});
test('keys remain hidden and markup escaped in highlight controls',()=>{
 const q=question();q.rationale='SECRET KEY';q.options[0].text='<img src=x onerror=alert(1)>';
 const html=highlightView(q,[]);assert.doesNotMatch(html,/SECRET|aria-pressed="true"|<img/);assert.match(html,/&lt;img/);assert.match(highlightView(q,['A']),/aria-pressed="true"/);
});
test('highlight banks are excluded from option shuffle',()=>{const q=question();assert.equal(createAttempt({questions:[q]},{choices:true},()=>0).choiceOrder[q.id],undefined);});
test('missing or conflicting highlight keys do not block practice',()=>{
 const q=question();applyKey([q],parseAnswerKey(['1 A,C','Q1 | Rationale','Answer: A,B']));assert.equal(practiceSummary({questions:[q]}).available.length,1);assert.equal(practiceSummary({questions:[q]}).supplied,0);
});
test('partial highlight backups preserve forward-only settings and reject invalid responses',()=>{
 const q=question(),e={id:'h',title:'Highlight',questions:[q]};e.attempt={...createAttempt(e),allowPrevious:false,answers:{[q.id]:['A']}};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.equal(b.exams[0].attempt.allowPrevious,false);
 for(const value of [['A','A'],['Z'],['A','B','C']]){b.exams[0].attempt.answers[q.id]=value;assert.throws(()=>validateBackup(b),/saved answer/);}
 assert.equal(validHighlight(q,{}),false);
});
test('structured highlight files require explicit selection count and valid complete keys',()=>{
 const q=question(),d={format:'exam-studio-exam',version:1,title:'Highlight',questions:[{id:'q1',type:'highlight',prompt:q.prompt,selectCount:2,choices:q.options.map(o=>({id:o.label,text:o.text})),key:['A','C']}]};
 validateExamFile(d);assert.equal(examFromFile(d).questions[0].selectCount,2);d.questions[0].key=['A'];assert.throws(()=>validateExamFile(d));d.questions[0].key=null;validateExamFile(d);delete d.questions[0].selectCount;assert.throws(()=>validateExamFile(d));
});
