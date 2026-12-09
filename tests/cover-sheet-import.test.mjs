import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseExam,parseAnswerKey} from '../dist/parser.mjs';
import {hasSuppliedKey,practiceSummary} from '../dist/core.mjs';
import {questionUnits} from '../dist/question-bank.mjs';
import {inlineVectorExhibit} from '../dist/inline-exhibit.mjs';
import {reviewSnapshot,restoreReviewSnapshot} from '../dist/review.mjs';

const pages=(...lists)=>lists.map((list,index)=>({page:index+1,width:612,height:792,items:list.map((line,i)=>({text:typeof line==='string'?line:line.text,x:44,y:100+i*24,w:400,h:11,...(typeof line==='string'?{}:line)}))}));
const cover=['Practice test','ANSWER SHEET','01','02','03'];
const questions=['01 Choose the blue label.','A. Blue','B. Green','02 Count the labels.','Answer __________ units'];

test('a blank cover answer sheet ends at a real plain-numbered question',()=>{
 const e=parseExam(pages(cover,questions,['Exam 1 answer key','01 A','02 4 units']));
 assert.deepEqual(e.questions.map(q=>q.number),['01','02']);
 assert.deepEqual(e.questions.map(q=>q.type),['single','numeric']);
 assert.deepEqual(e.questions[0].answer,['A']);assert.equal(e.questions[1].numericAnswer,'4');
 assert.equal(practiceSummary(e).supplied,2);
 assert.ok(e.coverage.filter(b=>b.page===1&&/^0/.test(b.text)).every(b=>b.role==='answer-sheet'));
 assert.ok(e.questions.every(q=>q.sourceStart.page===2&&!q.keyConfirmed));
});

test('bare answer-sheet numbers cannot borrow choices from the following page',()=>{
 const e=parseExam(pages(cover,['Choose one.','A. Blue','B. Green']));
 assert.equal(e.questions.length,0);
});

test('an answer-sheet instruction cannot borrow choices from a later question',()=>{
 const e=parseExam(pages(['ANSWER SHEET','01 Write your initials.','02 Choose the blue label.','A. Blue','B. Green']));
 assert.deepEqual(e.questions.map(q=>q.number),['02']);
});

for(const title of ['Exam 2 answer key','Quiz 3 answer key','Test 1 answer key'])test(`prefixed key boundary: ${title}`,()=>{
 const e=parseExam(pages(['1. Choose.','A. Blue','B. Green'],[title,'1 B','Rationales · Color','01 B | Explanation','The requested label is green.','Sources and scope','Reference text.']));
 assert.equal(e.questions.length,1);assert.deepEqual(e.questions[0].answer,['B']);
 assert.match(e.questions[0].rationale,/requested label is green/);assert.doesNotMatch(e.questions[0].rationale,/Reference text|Sources/);
});

test('ordinary sentences mentioning an answer key stay question text',()=>{
 const e=parseExam(pages(['1. Find the title.','Exam 1 answer key is the title printed on the card.','A. Blue','B. Green']));
 assert.match(e.questions[0].prompt,/answer key is the title/);assert.equal(e.questions[0].options.length,2);
});

for(const unit of ['gtt/min','tablets','mL/hr'])test(`printed response unit retained and matched: ${unit}`,()=>{
 const e=parseExam(pages(['01 Enter the requested amount.',`Answer __________ ${unit}`],['Exam 1 answer key',`01 2.5 ${unit}`,'Rationales · Amount',`01 2.5 ${unit} | Calculation`,'The supplied result is 2.5.']));
 const q=e.questions[0];assert.equal(q.type,'numeric');assert.match(q.prompt,/Answer __________/);
 assert.equal(q.numericAnswer,'2.5');assert.equal(hasSuppliedKey(q),true);assert.match(q.rationale,/supplied result/);
});

test('a conflicting unit or conflicting duplicate key remains ungraded',()=>{
 for(const keys of [['01 2 mg'],['01 2 mL','Rationales · Amount','01 3 mL | Calculation']]){
  const e=parseExam(pages(['01 Enter the requested amount.','Answer __________ mL'],['Exam 1 answer key',...keys]));
  assert.equal(hasSuppliedKey(e.questions[0]),false);assert.equal(e.questions[0].numericAnswer,'');
 }
 assert.equal(parseAnswerKey(['Answer key','01 2 mL | Calculation','A step contains 3 mg.']).entries.size,1);
});

test('titled cases preserve only earlier stages, including across repeated page headings',()=>{
 const heading='Case 1 · Changing colors';
 const e=parseExam(pages([heading,'Use the newest findings.','01 The label starts blue.','A. Blue','B. Green','02 Now it is green.','A. Green','B. Blue'],[heading,'Use the newest findings.','03 Now it is red.','A. Red','B. Blue','Case 2 · Separate labels','04 A new label is white.','A. White','B. Blue'],['Exam 1 answer key','01 A','02 A','03 A','04 A']));
 assert.doesNotMatch(e.questions[0].context,/green|red|white/);
 assert.match(e.questions[1].context,/label starts blue/);assert.doesNotMatch(e.questions[1].context,/Now it is red/);
 assert.match(e.questions[2].context,/Now it is green/);assert.doesNotMatch(e.questions[2].context,/white/);
 assert.doesNotMatch(e.questions[3].context,/label starts blue|Now it is/);
 assert.deepEqual(questionUnits(e).map(group=>group.length),[3,1]);
 assert.ok(e.questions.every(q=>!q.context.includes('answer key')));
});

function plot(){
 const lines=Array.from({length:15},(_,i)=>({a:[60+i*8,150],b:[60+i*8,190],displayA:[60+i*8,150],displayB:[60+i*8,190],reliable:true}));
 const page={page:1,width:612,height:792,displayWidth:612,displayHeight:792,graphics:{lines,warnings:[]}};
 const block=(id,text,x,y,w=150)=>({id,text,x,y,end:x+w,h:11,page:1,displayBox:[x,y-9,w,11]});
 return {page,blocks:[block('stem','1. Inspect this plot.',44,110),block('axis','0 s',60,202,12),block('choice','A. Blue',44,238),block('choice2','B. Green',44,262)]};
}
test('inline plot crop retains axis labels and excludes answer choices',()=>{
 const {page,blocks}=plot(),result=inlineVectorExhibit(page,blocks);
 assert.ok(result);assert.deepEqual([...result.axisIds],['axis']);
 const [x,y,w,h]=result.ref.rect;assert.ok(x>=0&&y>=0&&x+w<=1&&y+h<229/792);
 assert.ok((y+h)*792>=204);assert.equal(result.ref.page,1);
});
test('inline plot crops use rotated display coordinates',()=>{
 const {page,blocks}=plot();page.displayWidth=792;page.displayHeight=612;
 const rotate=([x,y])=>[792-y,x];
 for(const edge of page.graphics.lines){edge.displayA=rotate(edge.a);edge.displayB=rotate(edge.b);}
 for(const b of blocks){const [x,y,w,h]=b.displayBox;b.displayBox=[792-y-h,x,h,w];}
 const result=inlineVectorExhibit(page,blocks);assert.ok(result);
 const [x,y,w,h]=result.ref.rect;
 assert.ok(x*792>570);assert.ok(y*612<60);assert.ok((x+w)*792<650);assert.ok((y+h)*612>170);
 assert.deepEqual([...result.axisIds],['axis']);
});
for(const reason of ['incomplete','table','cross-page','too-small','overlaps-choice','unassociated-text'])test(`uncertain plot is not attached: ${reason}`,()=>{
 const {page,blocks}=plot();
 if(reason==='incomplete')page.graphics.warnings=['Drawing limit reached'];
 if(reason==='table')blocks[1].tableId='table';
 if(reason==='cross-page')blocks[1].page=2;
 if(reason==='too-small')page.graphics.lines=page.graphics.lines.slice(0,2);
 if(reason==='overlaps-choice')blocks[2].displayBox=[50,180,200,20];
 if(reason==='unassociated-text')page.items=[{text:'Answer: B',sourceIds:['unrelated'],displayBox:[80,170,80,11]}];
 assert.equal(inlineVectorExhibit(page,blocks),null);
});

test('complete cover-sheet PDF fixture preserves figures, case stages, keys and units',async()=>{
 const fixture=JSON.parse(await readFile(new URL('../fixtures/cover-sheet.json',import.meta.url),'utf8'));
 const e=parseExam(fixture);
 assert.equal(e.questions.length,5);assert.equal(practiceSummary(e).supplied,5);
 assert.equal(e.instructions,'Each small horizontal box represents 0.04 seconds.');
 const original=reviewSnapshot(e);e.instructions='Changed';restoreReviewSnapshot(e,original);assert.equal(e.instructions,original.instructions);
 assert.deepEqual(e.questions.map(q=>q.type),['single','numeric','single','single','single']);
 assert.equal(e.questions[1].numericAnswer,'2');assert.match(e.questions[1].prompt,/units/);
 assert.equal(e.questions[2].exhibits.length,1);assert.doesNotMatch(e.questions[2].prompt,/0 s/);
 assert.deepEqual(e.questions[3].exhibits,e.questions[2].exhibits);
 assert.equal(e.questions[4].exhibits,undefined);assert.equal(e.questions[4].context,'Case 2 · Another label');
 assert.doesNotMatch(e.questions[2].context,/Now the label/);assert.match(e.questions[3].context,/Inspect this plot/);
 assert.deepEqual(questionUnits(e).map(g=>g.length),[1,1,2,1]);
 assert.ok(e.questions.every(q=>q.rationale&&!q.keyConfirmed));
 const unrelated=structuredClone(fixture);unrelated[0].items.find(i=>i.text.startsWith('Each small')).text='Each small box identifies answer A.';
 assert.equal(parseExam(unrelated).instructions,undefined);
});
