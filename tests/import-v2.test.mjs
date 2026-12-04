import test from 'node:test';import assert from 'node:assert/strict';
import{parseExam,parseAnswerKey,applyKey,linesFromPages}from'../dist/parser.mjs';
import{blankQuestion,issuesFor,hasKey,validateBackup}from'../dist/core.mjs';
import{toBackup}from'../dist/storage.mjs';
import{validateRules,validateProfiles,textCorrections,applyTextCorrections,reviewSnapshot,restoreReviewSnapshot,linkContext,contextsFor,coverageFor,cropValid,measureImport}from'../dist/review.mjs';
const pages=(...lists)=>lists.map(list=>({width:612,height:792,items:list.map((v,i)=>({text:typeof v==='string'?v:v.text,x:42,y:100+i*22,w:450,h:11,...(typeof v==='string'?{}:v)}))}));
const simple=(n='1')=>({...blankQuestion(n),prompt:'Choose a color.',options:[{label:'A',text:'Blue'},{label:'B',text:'Green'}],answer:['A'],keyConfirmed:true,reviewed:true,documentId:'doc',sectionId:''});

test('slash headings, checkbox choices and matrix rows retain only genuine questions',()=>{
 const r=parseExam(pages(['Answer sheet','1. ______ 2. ______'],['Practice questions','01 / Select all that apply','Choose the listed colors.','[ ] A. Blue','☐ B. Green','02 / MATRIX - one selection per row','Classify each row.','1. Blue','2. Green','03 / Choose one','Choose a color.','A) Blue','B) Green']));
 assert.deepEqual(r.questions.map(q=>q.number),['01','02','03']);assert.deepEqual(r.questions.map(q=>q.type),['multiple','unsupported','single']);assert.deepEqual(r.questions[0].options.map(o=>o.text),['Blue','Green']);assert.match(r.questions[1].prompt,/2\. Green/);
 assert.ok(r.coverage.some(x=>x.role==='answer-sheet'));assert.equal(new Set(r.coverage.map(x=>x.id)).size,r.coverage.length);
});
test('wrapped numeric text stays inside its prompt',()=>{
 const r=parseExam(pages([{text:'1. A participant joined at age',y:100},{text:'11. Which record is relevant?',y:114}, {text:'A. First',y:140},{text:'B. Second',y:160},{text:'2. Choose a record.',y:190},{text:'A. First',y:215},{text:'B. Second',y:235}]));
 assert.equal(r.questions.length,2);assert.equal(r.questions[0].prompt,'A participant joined at age 11. Which record is relevant?');
});
test('plain zero-padded question numbers support a matrix followed by another question',()=>{
 const r=parseExam(pages(['01 Choose a color.','A. Blue','B. Green','02 Complete the matrix.','1. First row','2. Second row','03 Choose another color.','A. Blue','B. Green']));assert.deepEqual(r.questions.map(q=>q.number),['01','02','03']);assert.equal(r.questions[1].type,'unsupported');
});
test('topic and confidence furniture never become the final choice',()=>{
 const r=parseExam(pages(['Questions','1. Choose.','A. First','B. Second','Confidence: H / M / L','Another topic','Questions 2-3','2. Choose again.','A. First','B. Second']));assert.equal(r.questions[0].options[1].text,'Second');assert.equal(r.questions[1].options[1].text,'Second');
});
test('geometric key cells and rationale headings associate consistently',()=>{
 const r=parseExam(pages(['1. Choose.','A. First','B. Second','2. Choose again.','A. First','B. Second'],[{text:'Answer key and rationales',y:100},{text:'1',x:42,y:140,w:10},{text:'A',x:100,y:140,w:10},{text:'2',x:300,y:140,w:10},{text:'B',x:360,y:140,w:10},{text:'Question 1 - Answer: A',y:180},{text:'The first option matches the supplied example.',y:205},{text:'Question 2 - Answer: B',y:240},{text:'The second option matches the supplied example.',y:265}]));
 assert.deepEqual(r.questions.map(q=>q.answer),[['A'],['B']]);assert.equal(r.questions[0].rationale,'The first option matches the supplied example.');assert.equal(r.questions[1].rationale,'The second option matches the supplied example.');assert.ok(r.questions.every(q=>!q.reviewed&&!hasKey(q)));
});
test('key parser rejects clock times and contents page ranges',()=>{
 const k=parseAnswerKey(['08:15','2-11','10:30','08:15  1. A','2. 10']);assert.equal(k.entries.has('8'),false);assert.equal(k.entries.has('10'),false);assert.equal(k.entries.get('2').numericAnswer,'10');
});
test('plain numbered keys can preserve following explanatory text',()=>{
 const k=parseAnswerKey(['Answer key and rationales','01 B The second label is requested.','The label appears in the example.','02 A First label.']);assert.deepEqual(k.entries.get('1').answer,['B']);assert.match(k.entries.get('1').rationale,/The label appears/);assert.deepEqual(k.entries.get('2').answer,['A']);
});
test('repeated IDs are scoped by document and explicit section',()=>{
 const a={...simple(),sectionId:'section a'},b={...simple(),sectionId:'section b'},other={...simple(),documentId:'other'};
 const key=parseAnswerKey(['Section A','1. B','Section B','1. A'],{documentId:'doc'});applyKey([a,b,other],key);assert.deepEqual(a.answer,['B']);assert.deepEqual(b.answer,['A']);assert.equal(a.keyConfirmed,false);assert.equal(other.keyConfirmed,true);
 const ambiguous=parseAnswerKey(['1. A'],{documentId:'doc'});assert.ok(applyKey([a,b],ambiguous).some(x=>x.includes('exactly one')));assert.ok(!hasKey(a)&&!hasKey(b));
});
test('source coverage accounts for each geometric block including explicit exclusions',()=>{
 const input=pages(['Cover','Question 1','Choose.','A. First','B. Second'],['Notes to exclude','Question 2','Choose again.','A. First','B. Second']);const {lines,ignored}=linesFromPages(input);
 const r=parseExam(input,{questionStartPage:2,ignoreLines:['Notes to exclude']});assert.equal(r.questions.length,1);assert.equal(r.coverage.length,lines.length+ignored.length);assert.equal(new Set(r.coverage.map(x=>x.id)).size,r.coverage.length);assert.ok(r.coverage.some(x=>x.role==='excluded'));assert.ok(r.questions.every(q=>!q.reviewed));
});
test('case updates are preserved separately and never reveal future updates to earlier questions',()=>{
 const r=parseExam(pages(['Case 1: An example','The first observation is blue.','Question 1 | Choose one','Which observation was given?','A. Blue','B. Green','Chart update 2','The later observation is green.','Question 2 | Choose one','Which later observation was given?','A. Blue','B. Green']));assert.equal(r.questions.length,2);assert.match(r.questions[0].context,/first observation/);assert.doesNotMatch(r.questions[0].context,/later observation/);assert.match(r.questions[1].context,/later observation/);assert.equal(r.questions[0].options.at(-1).text,'Green');
});
test('an explicit choice interaction mentioning a grid remains a choice question',()=>{
 const r=parseExam(pages(['Question 1 | Choose one','Which color is shown in the matrix example?','A. Blue','B. Green']));assert.equal(r.questions[0].type,'single');
});
test('explicit date fields are recognized while ambiguous multipart responses remain unresolved',()=>{
 const r=parseExam(pages(['1. Enter the date in MM/DD/YYYY.','Answer: ______','2. Record frequency and duration.','Answer: ______']));assert.deepEqual(r.questions.map(q=>q.type),['fields','unsupported']);assert.ok(r.questions.every(q=>!hasKey(q)));
});
test('layout settings validate ranges and never execute arbitrary patterns',()=>{
 assert.throws(()=>validateRules({questionStartPage:4,questionEndPage:2}));assert.throws(()=>validateRules({keyStartPage:2,questionEndPage:3}));assert.throws(()=>validateRules({numberingStyle:'eval'}));assert.deepEqual(validateRules({ignoreLines:['[a-z]+']} ).ignoreLines,['[a-z]+']);assert.throws(()=>validateProfiles([{id:'x',name:'',rules:{}}]));
});
test('bulk corrections preview without mutation and undo restores confirmations and attempts',()=>{
 const q=simple(),exam={questions:[q],attempt:{answers:{[q.id]:['A']}},warnings:[]};const snap=reviewSnapshot(exam),changes=textCorrections(exam,'Blue','Azure',['options']);assert.equal(q.options[0].text,'Blue');applyTextCorrections(exam,changes);assert.equal(q.options[0].text,'Azure');assert.equal(q.keyConfirmed,false);assert.equal(exam.attempt,null);restoreReviewSnapshot(exam,snap);assert.equal(exam.questions[0].options[0].text,'Blue');assert.equal(exam.questions[0].keyConfirmed,true);assert.ok(exam.attempt);
});
test('stale bulk previews fail before making any edits',()=>{
 const exam={questions:[simple()]},c=textCorrections(exam,'Blue','Azure');exam.questions[0].options[0].text='Changed';assert.throws(()=>applyTextCorrections(exam,c),/Preview/);assert.equal(exam.questions[0].keyConfirmed,true);
});
test('shared-context edits invalidate every linked question and preserve stage isolation',()=>{
 const exam={questions:[simple('1'),simple('2'),simple('3')],contexts:[]};const ids=exam.questions.map(q=>q.id);linkContext(exam,{id:'case',title:'Stage 1',text:'First observation'},ids.slice(0,2));exam.questions.forEach(q=>{q.keyConfirmed=true;q.reviewed=true;});linkContext(exam,{id:'case',title:'Stage 1',text:'Corrected first observation'},[ids[0]]);assert.ok(exam.questions.slice(0,2).every(q=>!q.reviewed&&!hasKey(q)));assert.equal(exam.questions[2].reviewed,true);assert.equal(contextsFor(exam,exam.questions[2]).length,0);
});
test('coverage reassigns deleted-question blocks to visible unassigned material',()=>{
 const e={questions:[],coverage:[{id:'p1-b0',questionId:'removed',role:'question',text:'Retained source'}]};assert.equal(coverageFor(e)[0].role,'unassigned');assert.equal(e.coverage[0].role,'question');
});
test('backup round-trip preserves crops, shared context, coverage and saved profiles',()=>{
 const q=simple();q.exhibits=[{page:1,title:'Chart',rect:[.1,.1,.7,.2]}];q.contextIds=['case'];const e={id:'exam',title:'Synthetic',questions:[q],contexts:[{id:'case',title:'Case',text:'Shared text'}],importSettings:{columns:'single'},coverage:[{id:'p1-b0',questionId:q.id,role:'question',reason:'Question heading',text:'Source',page:1}]};
 const b=JSON.parse(JSON.stringify(toBackup([e],[{id:'layout',name:'Layout',rules:{questionStartPage:1}}])));validateBackup(b);assert.deepEqual(b.exams[0].questions[0].exhibits,q.exhibits);assert.equal(b.layoutProfiles[0].name,'Layout');b.exams[0].questions[0].exhibits[0].rect=[0,0,2,1];assert.throws(()=>validateBackup(b),/crop/);assert.equal(cropValid([0,0,1,.5]),true);assert.equal(cropValid([0,0,0,.5]),false);
});
test('metrics detect incorrect content even when the question count matches',()=>{
 const q=simple(),reference=[{number:'1',prompt:'Different prompt',options:q.options,type:'single',answer:['B']}],r=measureImport([q],reference);assert.equal(r.expected,r.detected);assert.equal(r.fieldMismatches.prompt,1);assert.equal(r.fieldMismatches.answer,1);assert.equal(r.fieldMismatches.options,0);
});
for(const size of [10,13,16])for(const style of ['word','slash','numbered'])test(`synthetic layout variation: ${style}, ${size}px`,()=>{
 const heads=style==='word'?['Question 1 | Choose one','Question 2 | Select two']:style==='slash'?['01 / Choose one','02 / Select two']:['1. Choose one color.','2. Select two colors.'];
 const input=pages([heads[0],'Pick a listed color.','A) Blue','B) Green',heads[1],'Pick two listed colors.','[ ] A. Blue','[ ] B. Green','[ ] C. Gray']);input[0].items.forEach((x,i)=>{x.h=size;x.x=50+(i%4===2?5:0);x.y=100+i*(size+12);});
 const r=parseExam(input);assert.equal(r.questions.length,2);assert.deepEqual(r.questions.map(q=>q.type),['single','selectN']);assert.deepEqual(r.questions[1].options.map(o=>o.text),['Blue','Green','Gray']);assert.ok(r.questions.every(q=>!issuesFor(q).length));
});

test('cover counts and numeric continuations do not override the established heading style',()=>{
 const r=parseExam(pages(['Exam 2','80 original items | Practice version','Questions','1. A container holds','50 units in the example. Choose a label.','A. First','B. Second','2. Choose another label.','A. First','B. Second']));assert.deepEqual(r.questions.map(q=>q.number),['1','2']);assert.match(r.questions[0].prompt,/50 units/);
});
test('bare page numbers are accounted for without contaminating choices',()=>{
 const r=parseExam(pages(['Question 1','Choose.','A. First','B. Second',{text:'1',y:775}],['Question 2','Choose.','A. First','B. Second',{text:'2',y:775}]));assert.deepEqual(r.questions.map(q=>q.options.at(-1).text),['Second','Second']);assert.equal(r.coverage.filter(x=>x.role==='furniture').length,2);
});

test('numeric rationale text and structured keys keep separate identities',()=>{
 const k=parseAnswerKey(['Answer key','01 A 11 units in this example.','02 1. Blue / 2. Green','This explanation belongs to question two.','03 B  04 A']);assert.deepEqual(k.entries.get('1').answer,['A']);assert.equal(k.entries.get('1').rationale,'11 units in this example.');assert.match(k.entries.get('2').unreadable,/Blue/);assert.equal(k.entries.get('2').rationale,'This explanation belongs to question two.');assert.deepEqual(k.entries.get('3').answer,['B']);assert.deepEqual(k.entries.get('4').answer,['A']);
});
