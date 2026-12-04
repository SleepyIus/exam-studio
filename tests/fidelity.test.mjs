import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExam,parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {hasKey} from '../dist/core.mjs';
const pages=(...lists)=>lists.map(list=>({width:612,height:792,items:list.map((item,i)=>({text:typeof item==='string'?item:item.text,x:44,y:100+i*24,w:460,h:11,...(typeof item==='string'?{}:item)}))}));
const question=['Question 1 | Choose one','Choose the blue label.','A. Blue','B. Green','Answer: ______'];
for(const heading of ['Scoring and answer key','Answer key | 1-20','Answer key · 1–40','Rationales for every response'])test(`answer-section boundary: ${heading}`,()=>{
 const result=parseExam(pages(question,[heading,'Review 1 | Color labels','Answer: A','A. Blue matches the request.','B. Green is a different label.']));
 assert.equal(result.questions.length,1);const q=result.questions[0];
 assert.deepEqual(q.options,[{label:'A',text:'Blue'},{label:'B',text:'Green'}]);assert.equal(q.type,'single');
 assert.deepEqual(q.answer,['A']);assert.equal(q.keySourcePage,2);assert.equal(q.rationale,'A. Blue matches the request.\nB. Green is a different label.');assert.ok(!hasKey(q));
 assert.ok(result.coverage.filter(c=>c.page===2).every(c=>c.role==='key'));
});
test('a prompt discussing the answer key is not a section heading',()=>{
 const result=parseExam(pages(['Question 1 | Choose one','Answer key labels are printed in which color?','A. Blue','B. Green']));
 assert.equal(result.questions[0].prompt,'Answer key labels are printed in which color?');assert.equal(result.questions[0].options.length,2);
});
for(const right of ['A, C','B & D','A / C'])test(`multi-column keys cannot become rationale text: ${right}`,()=>{
 const key=parseAnswerKey(['Answer key',`1 C  21 ${right}`,'01 / Choose one • C','The source explanation belongs to one.']);
 assert.deepEqual(key.entries.get('1').answer,['C']);assert.deepEqual(key.entries.get('21').answer,right.match(/[A-H]/g));
 assert.equal(key.entries.get('1').rationale,'The source explanation belongs to one.');assert.equal(key.entries.get('21').rationale,'');
});
test('a single table key does not absorb scoring instructions as a rationale',()=>{
 const key=parseAnswerKey(['Answer key','1. A','Practice scoring','One point for a complete response.']);
 assert.equal(key.entries.get('1').rationale,'');assert.ok(key.unmatched.some(x=>x.text==='Practice scoring'));
});
test('separate geometric key cells retain both columns',()=>{
 const key=parseAnswerKey([{text:'1',page:1,y:120,x:44},{text:'C',page:1,y:120,x:95},{text:'21',page:1,y:120,x:320},{text:'A, C',page:1,y:120,x:370}]);
 assert.deepEqual(key.entries.get('1').answer,['C']);assert.deepEqual(key.entries.get('21').answer,['A','C']);assert.equal(key.entries.get('1').rationale,'');
});
test('unreadable review answers cannot inherit a neighboring key or rationale',()=>{
 const key=parseAnswerKey(['Rationales for every response','Review 1 | First item','Answer: A','First explanation.','Review 2 | Structured item','Answer: row 1 blue; row 2 green','Second explanation.','Review 3 | Last item','Answer: B','Third explanation.']);
 assert.deepEqual(key.entries.get('1').answer,['A']);assert.equal(key.entries.get('1').rationale,'First explanation.');
 assert.equal(key.entries.get('2').answer,undefined);assert.equal(key.entries.get('2').rationale,'Second explanation.');assert.ok(key.entries.get('2').unreadable);
 assert.deepEqual(key.entries.get('3').answer,['B']);assert.equal(key.entries.get('3').rationale,'Third explanation.');
});
test('conflicting review and table keys remain ungraded',()=>{
 const q=parseExam(pages(question)).questions[0];const key=parseAnswerKey(['Answer key','1. B','Review 1 | Labels','Answer: A','Supplied explanation.']);
 applyKey([q],key);assert.deepEqual(q.answer,[]);assert.ok(!hasKey(q));assert.match(q.issues.join(' '),/Conflicting/);
});
for(const value of ['1:C; 2:A; 3:B','R1: A+B; R2: C','B > C > A','B, D | B | A, C','5 mL'])test(`structured table value keeps its own identity: ${value}`,()=>{
 const key=parseAnswerKey([{text:'14 B, C',page:1,y:120,x:44},{text:`34 ${value}`,page:1,y:120,x:320},'Question 14 - Answer: B, C','The source explanation belongs to fourteen.']);
 assert.deepEqual([...key.entries.keys()],['14','34']);assert.deepEqual(key.entries.get('14').answer,['B','C']);assert.equal(key.entries.get('14').rationale,'The source explanation belongs to fourteen.');assert.equal(key.entries.get('34').unreadable,value);
});
for(const heading of ['Sources and clinical notes','Source map','Blueprint and coverage'])test(`end matter cannot join a rationale: ${heading}`,()=>{
 const key=parseAnswerKey(['Question 1 - Answer: A','Supplied explanation.',heading,'Separate reference information.']);assert.equal(key.entries.get('1').rationale,'Supplied explanation.');
});
test('inline structured answers never generate global keys from their row numbers',()=>{
 const key=parseAnswerKey(['Answer key','1. A','2. B','3. C','Question 8 | Matrix','Answer: 1:C; 2:A; 3:B','Each numbered row refers only to item eight.']);
 assert.deepEqual([...key.entries.keys()],['1','2','3','8']);assert.deepEqual([1,2,3].map(n=>key.entries.get(String(n)).answer),[['A'],['B'],['C']]);assert.equal(key.entries.get('8').unreadable,'1:C; 2:A; 3:B');
});
test('a source ID after a key separator is not an extra answer bank',()=>{
 const key=parseAnswerKey(['1. A | color-example','Supplied explanation.','2. B (LABEL-002)','Second explanation.']);
 assert.deepEqual(key.entries.get('1').answer,['A']);assert.equal(key.entries.get('1').rationale,'Supplied explanation.');assert.deepEqual(key.entries.get('2').answer,['B']);
});
test('a table key following a rationale starts a fresh table state',()=>{
 const key=parseAnswerKey(['Question 1 - Answer: A','First explanation.','2. B','Reading the key','Separate scoring instructions.','Question 2 - Answer: B','Second explanation.']);
 assert.equal(key.entries.get('2').rationale,'Second explanation.');
});
test('synthetic PDF snapshot preserves questions, keys and complete rationale bodies',async()=>{
 const {readFile}=await import('node:fs/promises');const input=JSON.parse(await readFile(new URL('../fixtures/fidelity-exam.json',import.meta.url),'utf8'));
 const result=parseExam(input);assert.equal(result.questions.length,3);
 assert.deepEqual(result.questions.map(q=>q.type),['single','multiple','single']);
 assert.deepEqual(result.questions.map(q=>q.answer),[['A'],['A','C'],['B']]);
 assert.deepEqual(result.questions.map(q=>q.rationale),['Blue is the requested label.','Both 2 and 4 are even.','Square is the requested shape.']);
 assert.equal(result.questions[2].options.at(-1).text,'Square');assert.ok(result.questions.every(q=>!hasKey(q)&&!q.reviewed));
 assert.ok(result.warnings.some(w=>w.includes('99')));
});
