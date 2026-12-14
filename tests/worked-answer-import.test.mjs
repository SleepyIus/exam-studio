import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExam} from '../dist/parser.mjs';
import {hasSuppliedKey,practiceSummary} from '../dist/core.mjs';

const pages=(...lists)=>lists.map((list,i)=>({
 page:i+1,width:612,height:792,
 items:list.map((text,j)=>({text,x:44,y:100+j*22,w:400,h:11}))
}));
const testPage=[
 'Part 1 · The Test','Ch 1 · Shapes','Question 1','Which shape has three sides?','A. A square','B. A triangle',
 'Ch 2 · Colors','Question 2','Which color is listed first?','A. Red','B. Blue'
];
const keyPage=[
 'Part 2 · Answer Key with Rationales','For each question: compare your choice','with the explanation below.',
 'Quick-glance answer grid','1. B  2. A',
 'Ch 1 · Shapes','Question 1','Which shape has','three sides?','3 Correct answer: B. A','triangle',
 'Rationale for each option','A. A square has four sides.','B. A triangle has three.','Key takeaway','Count the sides.'
];
const nextPage=[
 'Ch 2 · Colors','Question 2','Which color is listed first?','✓ Correct answer: A. Red',
 'Rationale for each option','A. Red appears first.','B. Blue appears second.','Key takeaway','Read in order.'
];

test('a numbered answer section with repeated stems and a grid stays out of practice',()=>{
 const exam=parseExam(pages(testPage,keyPage,nextPage));
 const [one,two]=exam.questions,summary=practiceSummary(exam);
 assert.equal(exam.questions.length,2);
 assert.equal(summary.available.length,2);
 assert.equal(summary.supplied,2);
 assert.equal(summary.confirmed,0);
 assert.deepEqual(exam.warnings,[]);
 assert.deepEqual(one.options.map(o=>o.text),['A square','A triangle']);
 assert.deepEqual(two.options.map(o=>o.text),['Red','Blue']);
 assert.deepEqual(one.answer,['B']);
 assert.deepEqual(two.answer,['A']);
 assert.equal(one.rationale,'A. A square has four sides.\nB. A triangle has three.\nKey takeaway\nCount the sides.');
 assert.equal(two.rationale,'A. Red appears first.\nB. Blue appears second.\nKey takeaway\nRead in order.');
 assert.ok(exam.questions.every(q=>q.keySourcePage===2&&q.pages.join()==='1'));
 assert.ok(exam.coverage.filter(b=>b.page>1).every(b=>b.role==='key'&&!b.questionId));
});

test('a worked answer can supply the key without a grid when the stem and choice match',()=>{
 const exam=parseExam(pages(testPage,['Section II — Answer Key',...nextPage]));
 assert.equal(exam.questions.length,2);
 assert.equal(hasSuppliedKey(exam.questions[0]),false);
 assert.deepEqual(exam.questions[1].answer,['A']);
 assert.equal(exam.questions[1].keyConfirmed,false);
});

test('a disagreement between the grid and worked answer leaves only that question ungraded',()=>{
 for(const [from,to] of [
  ['1. B  2. A','1. A  2. A'],['Which shape has','Which object has'],
  ['triangle','circle'],['3 Correct answer: B. A','Correct answer: unclear']
 ]){
  const exam=parseExam(pages(testPage,keyPage.map(s=>s===from?to:s),nextPage));
  assert.equal(hasSuppliedKey(exam.questions[0]),false,from);
  assert.deepEqual(exam.questions[0].answer,[]);
  assert.ok(exam.questions[0].issues.length);
  assert.deepEqual(exam.questions[1].answer,['A']);
 }
});

test('real question sections with repeated numbers remain separate',()=>{
 const exam=parseExam(pages(['Part 1: Shapes','Question 1','Which shape?','A. Circle','B. Triangle',
  'Part 2: Colors','Question 1','Which color?','A. Red','B. Blue']));
 assert.deepEqual(exam.questions.map(q=>q.prompt),['Which shape?','Which color?']);
 assert.notEqual(exam.questions[0].identity,exam.questions[1].identity);
});

test('a chapter reference inside an option is retained',()=>{
 const exam=parseExam(pages(['Question 1','What should you read?','A. Read','Chapter 2: Colors','B. Read the introduction.']));
 assert.equal(exam.questions[0].options[0].text,'Read Chapter 2: Colors');
});

test('a checkmark or an explanation alone cannot supply an answer',()=>{
 const review=nextPage.filter(s=>!s.includes('Correct answer:'));
 const exam=parseExam(pages(testPage,['Part B: Answer Key',...review,'✓ A. Red']));
 assert.equal(exam.questions.length,2);
 assert.equal(practiceSummary(exam).supplied,0);
});

test('a grid introduction does not swallow a conflicting numbered entry',()=>{
 const exam=parseExam(pages(testPage,['Part 2 | Answer Key','For each question: read the key.',
  '1. A','Answer grid','1. B  2. A']));
 assert.equal(hasSuppliedKey(exam.questions[0]),false);
 assert.deepEqual(exam.questions[1].answer,['A']);
});
