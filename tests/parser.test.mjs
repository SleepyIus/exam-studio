import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseExam,parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {blankQuestion,issuesFor,scoreQuestion,scoreExam,validateBackup} from '../dist/core.mjs';
import {toBackup,decodeSource} from '../dist/storage.mjs';

const fixture=name=>JSON.parse(fs.readFileSync(new URL('../fixtures/'+name+'.json',import.meta.url)));
const page=lines=>[{width:612,height:792,items:lines.map((s,i)=>({text:typeof s==='string'?s:s.text,x:typeof s==='string'?42:s.x,y:100+i*22,w:260,h:11}))}];

test('sample PDF produces all four types, exact text and correct key associations',()=>{
 const r=parseExam(fixture('sample-exam'));assert.equal(r.questions.length,6);
 assert.deepEqual(r.questions.map(q=>q.type),['single','multiple','selectN','numeric','single','single']);
 assert.deepEqual(r.questions.map(q=>q.answer),[['B'],['A','C'],['A','C'],[],['D'],[]]);
 assert.equal(r.questions[3].numericAnswer,'60');assert.equal(r.questions[3].prompt,'Calculate 12 multiplied by 5. Enter a numeric answer.');
 assert.equal(r.questions[5].options[3].text,'Another comfortable place');assert.equal(r.questions[2].selectCount,2);
 assert.ok(r.questions.every(q=>q.reviewed===false&&q.keyConfirmed===false));
 assert.ok(r.questions.every(q=>issuesFor(q).length===0));
});
test('two columns read down each column, with a separate key page',()=>{
 const r=parseExam(fixture('two-column'));assert.equal(r.questions.length,4);assert.deepEqual(r.questions.map(q=>q.number),['1','2','3','4']);
 assert.deepEqual(r.questions[0].options.map(x=>x.text),['A','B','C','D']);assert.deepEqual(r.questions[2].answer,['A','C']);assert.equal(r.questions[3].numericAnswer,'10');assert.deepEqual(r.columnPages,[1]);
});
test('wrapped option spanning pages preserves text without running headers',()=>{
 const r=parseExam(fixture('page-break'));assert.equal(r.questions.length,1);assert.equal(r.questions[0].options[0].text,'This answer begins here and continues on the following page without losing text.');assert.deepEqual(r.questions[0].pages,[1,2]);assert.deepEqual(r.questions[0].answer,['A']);
});
test('inline choices split into separate answer controls',()=>{
 const q=parseExam(fixture('inline-choices')).questions[0];assert.deepEqual(q.options.map(x=>x.text),['1','2','3','5']);assert.deepEqual(q.answer,['B']);
});
test('indented numbered steps stay inside a question',()=>{
 const r=parseExam(page(['1. Read the following steps and choose an answer.',{text:'1. Open the book.',x:70},{text:'2. Read the page.',x:70},'A. First step','B. Second step','2. Which letter comes first?','A. A','B. B']));assert.equal(r.questions.length,2);assert.match(r.questions[0].prompt,/2\. Read the page/);
});
test('standalone question headings and different punctuation are recognized',()=>{
 const r=parseExam(page(['Question 1','Which option is first?','A) First','B) Second','Q2: Which option is second?','a. First','b. Second','3) Calculate 1 plus 1.']));
 assert.deepEqual(r.questions.map(q=>q.number),['1','2','3']);assert.equal(r.questions[0].prompt.trim(),'Which option is first?');assert.equal(r.questions[2].type,'numeric');
});
test('advanced formats are explicitly blocked from the prototype player',()=>{
 const q=parseExam(page(['1. Complete the bow-tie diagram.','A. Choice one','B. Choice two'])).questions[0];assert.equal(q.type,'unsupported');assert.ok(issuesFor(q).length);
});
test('duplicate keys and unknown question references never silently become confirmed answers',()=>{
 const q=blankQuestion(1);q.prompt='Question';q.options=[{label:'A',text:'One'},{label:'B',text:'Two'}];
 const key=parseAnswerKey(['1. A','1. B','99. C']);const warnings=applyKey([q],key);assert.deepEqual(q.answer,[]);assert.ok(q.issues.some(x=>x.includes('Conflicting')));assert.ok(warnings.some(x=>x.includes('99')));
});
test('a conflicting replacement key invalidates previous confirmation',()=>{
 const q={...blankQuestion(),prompt:'Choose.',options:[{label:'A',text:'One'},{label:'B',text:'Two'}],answer:['A'],reviewed:true,keyConfirmed:true};
 applyKey([q],parseAnswerKey(['1. A','1. B']));assert.equal(q.keyConfirmed,false);assert.equal(q.reviewed,false);assert.equal(scoreQuestion(q,['A']),'ungraded');
});
test('a key referring to a missing choice fails validation',()=>{
 const q=parseExam(page(['1. Choose.','A. One','B. Two','Correct answer: D'])).questions[0];assert.ok(issuesFor(q).some(x=>x.includes('missing choice')));
});
test('blank scanned document creates a manual-entry warning',()=>{
 const r=parseExam([{width:612,height:792,items:[]}]);assert.equal(r.questions.length,0);assert.ok(r.warnings.some(x=>x.includes('no readable text')));
});
test('all-or-nothing, unanswered, and ungraded scores are distinct',()=>{
 const q=blankQuestion();q.prompt='Select all that apply.';q.type='multiple';q.options=[{label:'A',text:'One'},{label:'B',text:'Two'},{label:'C',text:'Three'}];q.answer=['A','C'];q.keyConfirmed=true;
 assert.equal(scoreQuestion(q,['C','A']),'correct');assert.equal(scoreQuestion(q,['A']),'incorrect');assert.equal(scoreQuestion(q,[]),'unanswered');assert.equal(scoreQuestion({...q,keyConfirmed:false},['A','C']),'ungraded');
 const r=scoreExam({questions:[q,{...q,id:'unknown',keyConfirmed:false}]},{[q.id]:['A','C']});assert.equal(r.percent,100);assert.equal(r.graded,1);assert.equal(r.ungraded,1);
});
test('numeric grading handles zeros, decimal equivalence, tolerance, and invalid values',()=>{
 const q={...blankQuestion(),type:'numeric',prompt:'Calculate.',numericAnswer:'0',keyConfirmed:true};assert.equal(scoreQuestion(q,'0.0'),'correct');assert.equal(scoreQuestion(q,''),'unanswered');assert.equal(scoreQuestion(q,'abc'),'unanswered');
 q.numericAnswer='2.5';q.tolerance=.1;assert.equal(scoreQuestion(q,'2.6'),'correct');assert.equal(scoreQuestion(q,'2.7'),'incorrect');
});
test('backup round trip preserves source bytes and answer metadata',()=>{
 const e={id:'exam',title:'Example',questions:[blankQuestion()],source:{name:'test.pdf',bytes:new Uint8Array([0,4,150,255])}};const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.deepEqual(decodeSource(b.exams[0].source).bytes,e.source.bytes);assert.equal(b.exams[0].questions[0].reviewed,false);
});
test('malformed backup data is rejected before storage',()=>{
 assert.throws(()=>validateBackup({format:'other'}));const q=blankQuestion();const b={format:'exam-studio',version:1,exams:[{title:'X',questions:[q,{...q}]}]};assert.throws(()=>validateBackup(b),/Duplicate/);
});
test('backup exhibit references cannot contain executable markup',()=>{
 const q={...blankQuestion(),exhibitPage:'<img src=x onerror=alert(1)>'};assert.throws(()=>validateBackup({format:'exam-studio',version:1,exams:[{title:'X',questions:[q]}]}),/exhibit/);
});
test('backups retain valid attempt progress and reject unknown answer references',()=>{
 const q=blankQuestion(),e={title:'Progress',questions:[q],attempt:{answers:{[q.id]:['A']},flags:[q.id],position:0,startedAt:100},history:[{finishedAt:200,correct:1,graded:1,percent:100}]};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.deepEqual(b.exams[0].attempt,e.attempt);assert.deepEqual(b.exams[0].history,e.history);
 b.exams[0].attempt.answers.unknown=['B'];assert.throws(()=>validateBackup(b),/saved answer/);
});
test('draft backups allow unfinished numeric settings but cannot become graded',()=>{
 const q={...blankQuestion(),type:'numeric',prompt:'Enter a number.',numericAnswer:'1',tolerance:NaN,keyConfirmed:false};
 const b=JSON.parse(JSON.stringify(toBackup([{title:'Draft',questions:[q]}])));validateBackup(b);assert.ok(issuesFor(b.exams[0].questions[0]).length);
});
