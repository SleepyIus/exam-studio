import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExam,parseAnswerKey} from '../dist/parser.mjs';
import {hasSuppliedKey} from '../dist/core.mjs';

const pages=(...lists)=>lists.map(list=>({width:612,height:792,items:list.map((line,i)=>({x:44,y:100+i*22,w:400,h:11,...(typeof line==='string'?{text:line}:line)}))}));
const simple=(n=1)=>[`Question ${n} | Choose one`,'Choose the blue label.','A. Blue','B. Green'];

test('rationale headings with a period retain identity and every option explanation',()=>{
 const key=parseAnswerKey(['Answer key','001 A 002 B','001. Correct answer: A','A. Correct. Blue is requested.','B. Not selected. Green differs.','002. Correct answer: B','A. Not selected.','B. Correct.']);
 assert.equal(key.entries.get('1').rationale,'A. Correct. Blue is requested.\nB. Not selected. Green differs.');
 assert.equal(key.entries.get('2').rationale,'A. Not selected.\nB. Correct.');
 assert.ok([...key.entries.values()].every(e=>!e.conflict));
});

test('numbered steps in an explicit rationale never overwrite unrelated question keys',()=>{
 const key=parseAnswerKey(['Answer key','1 C 2 B 3 A','Question 8 | Arrange all steps','Correct response: B > A > C','1. B - Prepare the labels.','2. A - Sort the labels.','3. C - Store the labels.']);
 assert.deepEqual([1,2,3].map(n=>key.entries.get(String(n)).answer),[['C'],['B'],['A']]);
 assert.ok([...key.entries.values()].every(e=>!e.conflict));
 assert.match(key.entries.get('8').rationale,/3\. C - Store/);
});

test('numeric continuation prose remains with its explicit rationale',()=>{
 const key=parseAnswerKey(['Answer key','14 B 18 A 20 C','Question 14 | Calculation example','Key: B','A. Incorrect. A unit comparison is needed.','20 units is the amount for the complete interval.','B. Correct. Use the stated interval.','18 labels is a separate example.','C. Incorrect. The intervals differ.','Question 18 | Another item','Key: A','Its own explanation.','Question 20 | Final item','Key: C','The final explanation.']);
 assert.match(key.entries.get('14').rationale,/20 units.*\nB\. Correct.*\n18 labels/);
 assert.equal(key.entries.get('18').rationale,'Its own explanation.');
 assert.equal(key.entries.get('20').rationale,'The final explanation.');
});

test('blueprint tracker starts after the final rationale',()=>{
 const key=parseAnswerKey(['Question 1 - Answer: A','The source explanation.','Blueprint skills and review tracker','Separate study planning.']);
 assert.equal(key.entries.get('1').rationale,'The source explanation.');
});

for(const label of ['Arrange all steps','Ordered response'])test(`explicit ordered sequence uses ordered controls: ${label}`,()=>{
 const q=parseExam(pages([`Question 1 | ${label}`,'Arrange the label steps.','A. Prepare','B. Store'])).questions[0];
 assert.equal(q.type,'ordering');
});
test('sequence instructions in a plain-numbered prompt use ordered controls',()=>{
 const q=parseExam(pages(['1. Identify the sequence. Place the steps in the selected order of performance. Use all the steps.','A. Prepare','B. Store'])).questions[0];
 assert.equal(q.type,'ordering');
});
test('the word placenta and ordinary orders do not imply an ordered interaction',()=>{
 const q=parseExam(pages(['1. A source paragraph mentions placenta. Which orders appear in the list?','A. First order','B. Second order'])).questions[0];
 assert.equal(q.type,'single');
});
for(const blank of ['Answer(s): ______','Select all that apply. Answer: ______'])test(`printed response line stays out of choices: ${blank}`,()=>{
 const e=parseExam(pages([...simple(),blank]));assert.equal(e.questions[0].options[1].text,'Green');
});

for(const [prompt,key,expected] of [
 ['A solution contains 2 mg/mL. What volume is required? Round to the nearest tenth.','1.2 mL','1.2'],
 ['Enter a whole-number percentage.','25 percent','25'],
 ['The plan uses units/kg/hr and the solution is 50 units in 50 mL. What pump rate is required?','2 mL/hr','2'],
 ['The plan uses 1 unit per 5 g. What total dose follows this order?','6 units','6'],
 ['Enter the total score from this record.','12 points','12'],
 ['The record states 3 L/min. Which value should be recorded?','3 L/min','3'],
 ['The example mentions 3 L/min. Enter a whole-number percentage.','3 L/min',''],
 ['Calculate using 5 mL in the example.','5 mL',''],
 ['How many mg are needed? Calculate the amount.','5 mL',''],
])test(`unit-bearing key respects the requested quantity: ${prompt}`,()=>{
 const q=parseExam(pages(['Question 1 | NUMERIC ENTRY',prompt],['Answer key',`1 ${key}`])).questions[0];
 assert.equal(q.numericAnswer,expected);assert.equal(hasSuppliedKey(q),!!expected);
});

test('case headings inside a numbered item preserve its own prompt and options',()=>{
 const e=parseExam(pages(['Question 1 | Select a specified number','Case 1 | Item 1 of 2','Case 1 - Initial assessment',
  {text:'Observation: blue',tableId:'t1'},'Select TWO labels.','A. Blue','B. Green','C. Red',
  'Question 2 | Choose one','Case 1 | Item 2 of 2','Case 1 - Update',{text:'Observation: green',tableId:'t2'},'Choose the later label.','A. Blue','B. Green',...simple(3)]));
 assert.equal(e.questions[0].prompt,'Select TWO labels.');assert.equal(e.questions[0].type,'selectN');
 assert.equal(e.questions[0].options.length,3);assert.match(e.questions[0].context,/Observation: blue/);
 assert.equal(e.questions[1].prompt,'Choose the later label.');assert.match(e.questions[1].context,/Observation: green/);
 assert.equal(e.questions[2].context,'');assert.equal(e.questions[2].options.length,2);
});
test('an inline exhibit cannot reset an explicit case range or swallow the question',()=>{
 const e=parseExam(pages(['Unfolding case | Q1-Q3','The initial label is blue.','Question 1 | HIGHLIGHT 1 finding',
  'Exhibit at 17:15: Highlight the changed label.','A. Blue','B. Green','Answer: ____',...simple(2),...simple(3),...simple(4)]));
 assert.match(e.questions[0].prompt,/Exhibit at 17:15/);assert.equal(e.questions[0].options.length,2);
 assert.ok(e.questions.slice(0,3).every(q=>q.context.includes('initial label is blue')));assert.equal(e.questions[3].context,'');
});
test('a lettered case stage remains separate from the preceding question choices',()=>{
 const e=parseExam(pages([...simple(),'Answer(s): ____','Case A | 0900 - Initial assessment','The label is blue.',...simple(2),...simple(3)],
  ['Case A | 1100 - Update','The label becomes green.',...simple(4)],simple(5)));
 assert.equal(e.questions[0].options[1].text,'Green');assert.match(e.questions[1].context,/label is blue/);
 assert.equal(e.questions[1].context,e.questions[2].context);assert.match(e.questions[3].context,/label becomes green/);
 assert.doesNotMatch(e.questions[1].context,/becomes green/);assert.equal(e.questions[4].context,'');
});
test('numbering gaps after a sequence do not swallow later full question banks',()=>{
 const e=parseExam(pages(['Questions','6. Place the steps in order.','A. Prepare','B. Store','Order: ____ → ____','8. Choose the blue label.','A. Blue','B. Green','9. Choose the red label.','A. Red','B. Green']));
 assert.deepEqual(e.questions.map(q=>q.number),['6','8','9']);assert.equal(e.questions[0].type,'ordering');
 assert.deepEqual(e.questions[0].options.map(o=>o.text),['Prepare','Store']);assert.equal(e.questions[1].prompt,'Choose the blue label.');
});
test('same named case retains earlier authored material without answers or future stages',()=>{
 const e=parseExam(pages(['Question 1 | Highlight','Case A | Initial assessment','The initial label is blue.','A. Blue','B. Green','Answer: A',
 'Question 2 | Choose one','Case A | Analyze findings','Use the preceding assessment.','A. First','B. Second','Answer: B',
 'Question 3 | Choose one','Case A | Update','The label is now green.','A. First','B. Second',...simple(4)]));
 assert.match(e.questions[1].context,/initial label is blue/);assert.doesNotMatch(e.questions[1].context,/Answer:|now green/);
 assert.equal(e.questions[3].context,'');assert.ok(e.questions.every(q=>!('localCase'in q)));
});
test('cover instructions mentioning a later question do not establish question numbering',()=>{
 const e=parseExam(pages(['How to use this exam','The answer key starts after','Question 80.','Read every question.'],
 ['1. Choose the blue label.','○ A. Blue','○ B. Green','2. Choose the green label.','○ A. Blue','○ B. Green'],
 ['Answer key','1. A  2. B','Question 1 — Answer: A','Blue is requested.','Question 2 — Answer: B','Green is requested.']));
 assert.deepEqual(e.questions.map(q=>q.number),['1','2']);assert.deepEqual(e.questions.map(q=>q.answer),[['A'],['B']]);
 assert.equal(e.questions[0].rationale,'Blue is requested.');assert.deepEqual(e.questions[0].options.map(o=>o.text),['Blue','Green']);
});
test('compact supplied letter keys and later rationales agree without conflicts',()=>{
 const key=parseAnswerKey(['Answer key','1. ABC *  2. D','Question 1 — Answer: A, B, C','The source explanation.']);
 assert.deepEqual(key.entries.get('1').answer,['A','B','C']);assert.ok(!key.entries.get('1').conflict);
 assert.equal(key.entries.get('1').rationale,'The source explanation.');
});
test('slash-separated case stages preserve their page-scoped history',()=>{
 const e=parseExam(pages(['CASE 1 / STAGE 1','The initial label is blue.',...simple(1),...simple(2)],
 ['CASE 1 / STAGE 2','The label becomes green.',...simple(3),...simple(4)],simple(5)));
 assert.match(e.questions[1].context,/initial label is blue/);assert.match(e.questions[2].context,/initial label is blue/);assert.match(e.questions[2].context,/becomes green/);
 assert.doesNotMatch(e.questions[0].context,/becomes green/);assert.equal(e.questions[4].context,'');
});
test('numbered topic headings followed by explicit answers bind their own rationale',()=>{
 const key=parseAnswerKey(['Answer key','1 D 2 A','Rationales | Label examples','1. Expected label changes','Correct answer: D','D. Correct. The source explanation.','2. Label sequence','Correct answer: A','A. Correct. A different explanation.']);
 assert.equal(key.entries.get('1').rationale,'D. Correct. The source explanation.');assert.equal(key.entries.get('2').rationale,'A. Correct. A different explanation.');
 assert.ok([...key.entries.values()].every(e=>!e.conflict));
});
test('a final choice before a new-page question range stays with its question',()=>{
 const e=parseExam(pages([...simple(1),'C. Red','D. Amber'],['Questions 2-3',...simple(2),...simple(3)]));
 assert.equal(e.questions[0].options.length,4);assert.equal(e.questions[0].options[3].text,'Amber');
});
test('named rationale sections do not contaminate the preceding explanation',()=>{
 const key=parseAnswerKey(['Question 1 - Answer: A','The first explanation.','Rationales | New section','2. Another topic','Correct answer: B','The next explanation.']);
 assert.equal(key.entries.get('1').rationale,'The first explanation.');assert.equal(key.entries.get('2').rationale,'The next explanation.');
});
test('case stages in the top margin are retained even when only their digits vary',()=>{
 const e=parseExam(pages([{text:'CASE 1 / STAGE 1',y:67},'The initial label is blue.',...simple(1)],
 [{text:'CASE 1 / STAGE 2',y:67},'The later label is green.',...simple(2)]));
 assert.match(e.questions[0].context,/initial label is blue/);assert.match(e.questions[1].context,/later label is green/);
});
test('unsupported source-tagged keys isolate their explanations from playable neighbors',()=>{
 const key=parseAnswerKey(['1. A (LABEL-001)','Why: First explanation.','2. B -> A -> C (LABEL-002)','Why: Sequence explanation.','3. Problem B; Actions A,C; Monitor B,D (LABEL-003)','Why: Linked explanation.']);
 assert.equal(key.entries.get('1').rationale,'First explanation.');assert.equal(key.entries.get('2').rationale,'Sequence explanation.');assert.equal(key.entries.get('3').rationale,'Linked explanation.');
 assert.ok(key.entries.get('2').unreadable);assert.ok(key.entries.get('3').unreadable);
});
test('complete synthetic PDF preserves banks, case tables, keys and rationale boundaries',async()=>{
 const fs=await import('node:fs');const e=parseExam(JSON.parse(fs.readFileSync(new URL('../fixtures/import-boundaries.json',import.meta.url))));
 assert.deepEqual(e.questions.map(q=>q.type),['unsupported','single','selectN','single','numeric','single']);
 assert.equal(e.questions[1].options.length,2);assert.equal(e.questions[2].prompt,'Select TWO labels from this record.');
 assert.deepEqual(e.questions[2].options.map(o=>o.text),['Blue','Green','Red']);
 assert.match(e.questions[2].context,/initial label is blue/);assert.doesNotMatch(e.questions[2].context,/later label/);assert.match(e.questions[3].context,/initial label is blue/);assert.match(e.questions[3].context,/later label is green/);
 assert.equal(e.questions[4].numericAnswer,'25');assert.equal(e.questions[5].rationale,'A. Correct. Blue is requested.\nB. Incorrect. Green differs.');
});
