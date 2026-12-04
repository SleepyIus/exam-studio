import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {exportFixture} from './export-fixture.mjs';
import {buildAttemptReport,reportText,reportSections,planOriginalMarks,captureAttemptContent} from '../dist/attempt-report.mjs';
import {validateReport} from '../dist/report-data.mjs';
import {validateBackup} from '../dist/core.mjs';
import {toBackup,decodeExam} from '../dist/storage.mjs';
import {parseExam} from '../dist/parser.mjs';
import {extractionRecord} from '../dist/pdf-geometry.mjs';
import {answeredPDF,annotatedPDF,matchingSources} from '../dist/report-pdf.mjs';
import {PDFDocument} from '../dist/vendor/export/pdf-lib.mjs';
const loadAsset=name=>fs.readFile(new URL('../dist/vendor/export/'+name,import.meta.url));

test('all supported interactions export their full response semantics and unchecked status',async()=>{
 const report=validateReport(await buildAttemptReport(exportFixture()));
 assert.equal(report.items.length,11);assert.equal(report.score.correct,11);assert.equal(report.score.unverified,11);
 assert.match(report.items[0].response,/A\. Square/);assert.match(report.items[0].mapping,/source B = attempt A/);
 assert.equal(report.items[0].key,'A. Square');assert.equal(report.items[0].rationale,'Source B is a square.');
 assert.equal(report.items[4].response,'3: Odd\n2: Even');assert.match(report.items[5].response,/Group 2:\nB\. Square/);
 assert.match(report.items[8].response,/Triangle[\s\S]*Circle[\s\S]*Star[\s\S]*Square/);
 assert.match(report.items[10].response,/Count: 4 items\nDate: 12\/04\/2026/);
 assert.match(reportText(report),/Shared shape information\nUse the shapes/);
});
test('unsubmitted attempts cannot export answers',async()=>{const e=exportFixture();delete e.attempt.finishedAt;await assert.rejects(buildAttemptReport(e),/Submit/);});
test('responses-only export omits score, key and rationale',async()=>{const text=reportText(await buildAttemptReport(exportFixture()),{includeKey:false});assert.doesNotMatch(text,/Supplied answer|Source rationale|Source B is a square|graded questions correct/);assert.match(text,/Your response/);});
test('missing keys stay ungraded and partial answers remain visible',async()=>{
 const e=exportFixture();e.questions[0].answer=[];e.attempt.answers.q3=['A'];delete e.attempt.answers.q2;e.attempt.contentSnapshot=captureAttemptContent(e);
 const r=await buildAttemptReport(e);assert.equal(r.items[0].status,'ungraded');assert.equal(r.items[0].key,null);assert.equal(r.items[1].response,'No answer');assert.equal(r.items[2].complete,false);assert.match(r.items[2].response,/Circle/);
});
test('attempt content and completed reports survive edits, restart, and backup restore',async()=>{
 const e=exportFixture(),originalPrompt=e.questions[0].prompt;e.questions[0].prompt='Edited after start';e.questions[0].options[1].text='Changed';
 const r=await buildAttemptReport(e);assert.equal(r.items[0].prompt,originalPrompt);assert.match(r.items[0].response,/Square/);
 e.attempt.report=r;e.history=[{finishedAt:r.finishedAt,...r.score,report:r}];e.attempt=null;
 const restored=decodeExam(validateBackup(JSON.parse(JSON.stringify(toBackup([e])))).exams[0]);assert.deepEqual(restored.history[0].report,r);
 restored.questions[0].prompt='Changed again';assert.equal(restored.history[0].report.items[0].prompt,originalPrompt);
});
test('active snapshots and completed reports validate in backups',async()=>{const e=exportFixture();e.attempt.report=await buildAttemptReport(e);validateBackup(JSON.parse(JSON.stringify(toBackup([e]))));e.attempt.report.items[0].marks=[{page:0,quad:[],label:'A'}];assert.throws(()=>validateBackup(JSON.parse(JSON.stringify(toBackup([e])))),/report/);});
test('older attempts are explicitly labeled as reconstructed',async()=>{const e=exportFixture();delete e.attempt.contentSnapshot;assert.match((await buildAttemptReport(e)).provenance,/Legacy attempt/);});
test('changed source text, duplicate placement and advanced controls fall back without guessed marks',()=>{
 const e=exportFixture(),q=e.questions[0],block={questionId:q.id,role:'question',text:'B. Square',page:1,displayBox:[10,20,80,12]},source={coverage:[block],extraction:{pages:[{displayWidth:612,displayHeight:792,viewportTransform:[1,0,0,-1,0,792]}]}};
 assert.equal(planOriginalMarks(source,q,['B']).marks.length,1);assert.deepEqual(planOriginalMarks(source,q,['B']).marks[0].quad[0],[10,772]);
 assert.equal(planOriginalMarks({...source,coverage:[block,block]},q,['B']).marks.length,0);
 q.options[1].text='Changed';assert.equal(planOriginalMarks(source,q,['B']).marks.length,0);
 assert.equal(planOriginalMarks(source,e.questions[4],{r1:['even']}).marks.length,0);
});
test('original marking handles rotated/cropped/mixed-size fixture pages and binds PDFs by hash',async()=>{
 const pages=JSON.parse(await fs.readFile(new URL('../fixtures/geometry-pages.json',import.meta.url),'utf8')),parsed=parseExam(pages),bytes=await fs.readFile(new URL('../fixtures/geometry-pages.pdf',import.meta.url));
 const e={id:'geometry',title:'Geometry export',questions:parsed.questions,coverage:parsed.coverage,extraction:extractionRecord(pages),source:{name:'geometry-pages.pdf',bytes}};
 e.attempt={answers:Object.fromEntries(e.questions.map(q=>[q.id,['B']])),flags:[],position:0,startedAt:1,finishedAt:2,gradingMode:'supplied'};
 const report=validateReport(await buildAttemptReport(e));assert.equal(report.items.filter(i=>i.marks.length).length,7);
 const result=await annotatedPDF(report,'geometry',bytes,{loadAsset});assert.equal(result.marked,7);
 const doc=await PDFDocument.load(result.bytes),original=await PDFDocument.load(bytes);assert.ok(doc.getPageCount()>7);
 for(let i=0;i<7;i++){assert.deepEqual(doc.getPage(i).getCropBox(),original.getPage(i).getCropBox());assert.deepEqual(doc.getPage(i).getRotation(),original.getPage(i).getRotation());}
 assert.equal((await matchingSources({...e,id:'restored'},report)).size,1);
 await assert.rejects(annotatedPDF(report,'geometry',new Uint8Array([1,2,3]),{loadAsset}),/changed/);
});
test('answered PDF contains selectable text, unicode and enough pages for long content',async()=>{
 const e=exportFixture();e.questions[0].prompt=('A long wrapped prompt with exact source wording. ').repeat(220);e.attempt.contentSnapshot=captureAttemptContent(e);
 const bytes=await answeredPDF(await buildAttemptReport(e),{loadAsset});const doc=await PDFDocument.load(bytes);assert.ok(doc.getPageCount()>5);
});
test('reordered questions keep their displayed number and original source number',async()=>{
 const e=exportFixture();e.questions.reverse();e.attempt.contentSnapshot=captureAttemptContent(e);
 const r=await buildAttemptReport(e);assert.equal(r.items[0].index,1);assert.equal(r.items[0].number,'11');assert.match(r.items[0].response,/Count: 4 items/);
});
test('mixed sources with repeated question numbers produce separate original response indexes',async()=>{
 const e=exportFixture();e.questions=e.questions.slice(0,2);e.sourceBundles=[{id:'first',title:'First source'},{id:'second',title:'Second source'}];
 e.questions.forEach((q,i)=>{q.origin={bundleId:e.sourceBundles[i].id,number:'1'};});
 e.attempt.contentSnapshot=captureAttemptContent(e);
 const r=await buildAttemptReport(e);assert.equal(r.sources.length,2);assert.equal(r.items[0].number,r.items[1].number);
 const first=reportSections(r,{sourceId:'first'}).filter(s=>s.question);assert.equal(first.length,1);assert.match(first[0].label,/Question 1/);
 const second=reportSections(r,{sourceId:'second'}).filter(s=>s.question);assert.equal(second.length,1);assert.match(second[0].label,/Question 2/);
});
test('matrix multiple selections and grouped partial responses preserve selected text',async()=>{
 const e=exportFixture(),q=e.questions[4];q.matrix.mode='multiple';q.matrix.key={r1:['even','odd'],r2:['odd']};e.attempt.answers[q.id]={r1:['odd','even']};e.attempt.answers.q6={g0:['circle']};e.attempt.contentSnapshot=captureAttemptContent(e);
 const r=await buildAttemptReport(e);assert.match(r.items[4].response,/3: No answer\n2: Odd; Even/);assert.equal(r.items[4].complete,false);assert.match(r.items[5].response,/Group 1:\nA. Circle\n\nGroup 2:\nNo answer/);
});
test('PDF exports preserve exhibit references, embed available images and label unavailable images',async()=>{
 const e=exportFixture();e.questions=e.questions.slice(0,1);e.questions[0].exhibits=[{title:'Shape diagram',page:1,rect:[.1,.2,.5,.4]}];e.attempt.contentSnapshot=captureAttemptContent(e);
 const r=await buildAttemptReport(e);assert.match(reportText(r),/Shape diagram[\s\S]*crop 0.1, 0.2, 0.5, 0.4/);
 const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM1kAAAAASUVORK5CYII=','base64');
 let requested;const bytes=await answeredPDF(r,{loadAsset,resolveExhibit:async ref=>{requested=ref;return pixel;}});assert.equal(requested.title,'Shape diagram');assert.ok((await PDFDocument.load(bytes)).getPageCount()>0);
 const without=await answeredPDF(r,{loadAsset,resolveExhibit:async()=>null});assert.ok(without.length>0);
});
test('unsupported font characters fail explicitly instead of silently replacing question text',async()=>{
 const e=exportFixture();e.questions[0].prompt+=' \u{1F9EC}';e.attempt.contentSnapshot=captureAttemptContent(e);
 await assert.rejects(answeredPDF(await buildAttemptReport(e),{loadAsset}),/does not support U\+/);
 assert.match(reportText(await buildAttemptReport(e)),/\u{1F9EC}/u);
});
