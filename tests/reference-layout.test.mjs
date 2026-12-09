import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseExam,parseAnswerKey,linesFromPages} from '../dist/parser.mjs';
import {practiceSummary,hasSuppliedKey} from '../dist/core.mjs';
import {inlineVectorExhibit,inlineTableExhibit} from '../dist/inline-exhibit.mjs';
const pages=(...lists)=>lists.map((list,i)=>({page:i+1,width:612,height:792,items:list.map((text,j)=>({text:typeof text==='string'?text:text.text,x:44,y:100+j*24,w:400,h:11,...(typeof text==='object'?text:{})}))}));
const basic=['1. Choose a label.','A. Blue','B. Green'];

test('introductory blueprint rows are source furniture, not questions',()=>{
 const e=parseExam(pages(['Practice blueprint','Area','Items','1. Labels','20','2. Shapes','20','Directions','Choose one answer.'],['Answer Sheet','1 A B'],['Questions 1-2',...basic,'2. Choose a shape.','A. Square','B. Circle']));
 assert.deepEqual(e.questions.map(q=>q.number),['1','2']);assert.equal(practiceSummary(e).available.length,2);
 assert.ok(e.coverage.filter(l=>l.page===1).every(l=>l.role==='section'));
});
test('a question with its own choices can follow a blueprint without a section heading',()=>{
 const e=parseExam(pages(['Exam blueprint','1. Labels','20'],basic));assert.equal(e.questions.length,1);assert.equal(e.questions[0].prompt,'Choose a label.');
});
test('blueprint mentioned inside a question is preserved',()=>{
 const e=parseExam(pages(['1. Inspect this title.','Practice blueprint','A. Blue','B. Green']));assert.match(e.questions[0].prompt,/Practice blueprint/);
});
test('small graph values cannot terminate the current question as topic headings',()=>{
 const e=parseExam(pages(['1. Inspect the counts.',{text:'First label',h:10}, {text:'12',x:450,h:8},{text:'Second label',h:10},{text:'3',x:260,h:8},{text:'0',x:200,h:7},'Which count is larger?','A. First','B. Second']));
 assert.equal(e.questions.length,1);assert.match(e.questions[0].prompt,/First label 12 Second label 3 0 Which count/);assert.equal(e.questions[0].options.length,2);
});
test('explicit competency metadata is separated from a supplied key',()=>{
 const e=parseExam(pages(basic,['Answers and Rationales','1. Color','Correct answer: B | Competency 3','A. Incorrect - Blue.','B. Correct - Green.','Quick Answer Key','1 B']));
 assert.deepEqual(e.questions[0].answer,['B']);assert.equal(hasSuppliedKey(e.questions[0]),true);assert.match(e.questions[0].rationale,/A\. Incorrect/);assert.equal(e.questions[0].keyConfirmed,false);
});
test('unknown suffixes and conflicting supplied keys stay ungraded',()=>{
 for(const [value,quick] of [['A | maybe B','1 A'],['A | Competency 2','1 B']]){
  const e=parseExam(pages(basic,['Answers and Rationales','1. Color','Correct answer: '+value,'Explanation.','Quick Answer Key',quick]));assert.equal(hasSuppliedKey(e.questions[0]),false);
 }
});
test('a final explicit key resumes after references without importing reference text',()=>{
 const k=parseAnswerKey(['Answers and Rationales','1. Color','Correct answer: A | Competency 1','First explanation.','Competency Review Map','1. Unrelated outline','Sources and Authoring Notes','Reference material.','Quick Answer Key','1 A 2 B']);
 assert.equal(k.entries.size,2);assert.equal(k.entries.get('1').rationale,'First explanation.');assert.deepEqual(k.entries.get('2').answer,['B']);assert.ok(!k.entries.get('1').conflict);
});
const fixture=JSON.parse(fs.readFileSync(new URL('../fixtures/reference-layout.json',import.meta.url)));
// This fixture declares one reading column; geometry is still extracted by PDF.js.
const settings={columns:'single'};
test('complete synthetic PDF keeps reference layouts and all-choice rationales',()=>{
 const e=parseExam(fixture,settings);assert.equal(e.questions.length,3);assert.equal(practiceSummary(e).supplied,3);
 const [one,graph,table]=e.questions;assert.equal(one.options.length,2);assert.equal(graph.options.length,2);assert.equal(table.options.length,2);
 assert.equal(graph.exhibits?.length,1);assert.equal(table.exhibits?.[0].title,'Source table');
 assert.match(graph.prompt,/Which count is larger/);assert.doesNotMatch(graph.prompt,/LABEL COUNTS|Number of labels/);
 assert.doesNotMatch(table.prompt,/statement starts|own column/);
 for(const q of e.questions){assert.match(q.rationale,new RegExp('Source explanation for item '+q.number));assert.match(q.rationale,new RegExp('Source distractor explanation for item '+q.number));assert.doesNotMatch(q.rationale,/Reference-only|Labels/);}
});
function sourceBlocks(pageNumber,number){
 const lines=linesFromPages(fixture,settings).lines.filter(b=>b.page===pageNumber);return lines.slice(lines.findIndex(b=>b.text.startsWith(number+'.')));
}
for(const kind of ['graph','table']){
 const index=kind==='graph'?2:3,blocks=sourceBlocks(index+1,index),recognize=kind==='graph'?inlineVectorExhibit:inlineTableExhibit;
 test(`${kind} crop refuses incomplete or unknown source content`,()=>{
  const page=structuredClone(fixture[index]);assert.ok(recognize(page,blocks));
  page.graphics.warnings=['Incomplete'];assert.equal(recognize(page,blocks),null);page.graphics.warnings=[];
  const crop=recognize(page,blocks).ref.rect;page.items.push({text:'Unassociated key',displayBox:[crop[0]*612+5,crop[1]*792+5,20,8],sourceIds:['unknown']});assert.equal(recognize(page,blocks),null);
 });
 test(`${kind} crop stays above answer choices`,()=>{
  const crop=recognize(fixture[index],blocks).ref.rect,choice=blocks.find(b=>b.text.startsWith('A.'));
  assert.ok((crop[1]+crop[3])*792<choice.displayBox[1]);
 });
}
test('aligned lines without filled bars do not establish a bar plot',()=>{
 const page=structuredClone(fixture[2]);page.graphics.marks=[];assert.equal(inlineVectorExhibit(page,sourceBlocks(3,2)),null);
});
test('a reference-table crop requires its reading preamble and a following question',()=>{
 const blocks=structuredClone(sourceBlocks(4,3));blocks[0].text='3. A table-like interactive layout.';assert.equal(inlineTableExhibit(fixture[3],blocks),null);
});
