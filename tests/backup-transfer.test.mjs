import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createBackupTransfer,readBackupTransfer,prepareBackupRestore,COPY_BACKUP_LIMIT} from '../dist/backup-transfer.mjs';
import {toBackup,decodeExam} from '../dist/storage.mjs';
import {defaultWorkspace,addCourse} from '../dist/workspace.mjs';
import {exportFixture} from './export-fixture.mjs';
import {makeCustomExam,questionRef,sourceForQuestion} from '../dist/question-bank.mjs';
import {buildAttemptReport} from '../dist/attempt-report.mjs';
import {annotatedPDF,matchingSources} from '../dist/report-pdf.mjs';
import {PDFDocument} from '../dist/vendor/export/pdf-lib.mjs';
const bytes=async name=>new Uint8Array(await fs.readFile(new URL('../fixtures/'+name,import.meta.url)));
const loadAsset=name=>fs.readFile(new URL('../dist/vendor/export/'+name,import.meta.url));

test('copyable backup retains source/key PDFs, completed reports, progress and organization',async()=>{
 const e=exportFixture(),workspace=defaultWorkspace();addCourse(workspace,'Nursing');e.organization={...workspace.active};
 e.source={name:'sample-exam.pdf',bytes:await bytes('sample-exam.pdf')};e.keySource={name:'answer-key.pdf',bytes:await bytes('answer-key.pdf')};
 e.attempt.report=await buildAttemptReport(e);e.history=[{finishedAt:e.attempt.finishedAt,...e.attempt.report.score,report:e.attempt.report}];
 const transfer=await createBackupTransfer([e],[],workspace),read=await readBackupTransfer(transfer.text),restored=prepareBackupRestore(read.data,defaultWorkspace(),[]).exams[0];
 assert.equal(read.verified,true);assert.equal(transfer.summary.pdfs.length,2);assert.equal(transfer.summary.withoutOriginal,0);
 assert.deepEqual(restored.source.bytes,e.source.bytes);assert.deepEqual(restored.keySource.bytes,e.keySource.bytes);
 assert.deepEqual(restored.attempt,e.attempt);assert.deepEqual(restored.history,e.history);assert.notEqual(restored.id,e.id);
 assert.equal((await matchingSources(restored,restored.attempt.report)).size,1);
 const sourceId=restored.attempt.report.sources[0].id;
 const output=await annotatedPDF(restored.attempt.report,sourceId,restored.source.bytes,{loadAsset});
 assert.ok((await PDFDocument.load(output.bytes)).getPageCount()>(await PDFDocument.load(e.source.bytes)).getPageCount());
});
test('custom-exam backup retains every bundled PDF and question-source association',async()=>{
 const a=exportFixture(),b=exportFixture();b.id='second';a.questions=a.questions.slice(0,1);b.questions=b.questions.slice(1,2);delete a.attempt;delete b.attempt;
 a.source={name:'sample-exam.pdf',bytes:await bytes('sample-exam.pdf')};b.source={name:'geometry-pages.pdf',bytes:await bytes('geometry-pages.pdf')};
 const custom=makeCustomExam([a,b],[questionRef(a.id,a.questions[0].id),questionRef(b.id,b.questions[0].id)],{title:'Combined',organization:defaultWorkspace().active});
 const transfer=await createBackupTransfer([custom],[],defaultWorkspace()),{data}=await readBackupTransfer(transfer.text),restored=prepareBackupRestore(data,defaultWorkspace(),[]).exams[0];
 assert.equal(transfer.summary.pdfs.length,2);assert.equal(transfer.summary.withoutOriginal,0);
 assert.deepEqual(sourceForQuestion(restored,restored.questions[0]).source.bytes,a.source.bytes);
 assert.deepEqual(sourceForQuestion(restored,restored.questions[1]).source.bytes,b.source.bytes);
 assert.deepEqual(restored.questions.map(q=>q.origin),custom.questions.map(q=>q.origin));
});
test('transfer check rejects truncated text, altered PDF bytes, or a removed attachment',async()=>{
 const e=exportFixture();e.source={name:'sample.pdf',bytes:new Uint8Array([37,80,68,70,45,49])};
 const {text}=await createBackupTransfer([e],[],defaultWorkspace());
 await assert.rejects(readBackupTransfer(text.slice(0,-12)),/incomplete/);
 for(const change of [data=>data.exams[0].source.base64='JVBERi0y',data=>data.exams[0].source=null,data=>data.exams[0].attempt.answers.q1=['A']]){
  const data=JSON.parse(text);change(data);await assert.rejects(readBackupTransfer(JSON.stringify(data)),/changed during transfer/);
 }
 const pretty=JSON.stringify(JSON.parse(text),null,2);assert.equal((await readBackupTransfer('\uFEFF'+pretty)).verified,true);
});
test('legacy file backups still restore; missing originals are reported honestly',async()=>{
 const e=exportFixture(),old=toBackup([e],[],defaultWorkspace());
 const result=await readBackupTransfer(JSON.stringify(old));assert.equal(result.verified,false);assert.equal(result.summary.pdfs.length,0);assert.equal(result.summary.withoutOriginal,1);
 const restored=prepareBackupRestore(result.data,defaultWorkspace(),[]).exams[0];assert.deepEqual(restored.attempt,e.attempt);
 old.exams[0].source={name:'broken.pdf',base64:'A'};await assert.rejects(readBackupTransfer(JSON.stringify(old)));
});
test('large backups require file transfer without removing original PDF data',async()=>{
 const e=exportFixture();e.source={name:'large-synthetic.pdf',bytes:new Uint8Array(8*1024*1024).fill(37)};
 const transfer=await createBackupTransfer([e],[],defaultWorkspace());assert.ok(transfer.bytes>COPY_BACKUP_LIMIT);assert.equal(transfer.canCopy,false);
 const {data}=await readBackupTransfer(transfer.text);assert.deepEqual(decodeExam(data.exams[0]).source.bytes,e.source.bytes);
});
test('export fails clearly when an attachment has no stored bytes',async()=>{
 const e=exportFixture();e.source={name:'missing.pdf'};await assert.rejects(createBackupTransfer([e],[],defaultWorkspace()),/PDF data.*missing/);
});
test('preparing restored copies preserves the existing workspace and input backup',async()=>{
 const e=exportFixture(),workspace=defaultWorkspace();const transfer=await createBackupTransfer([e],[],workspace),{data}=await readBackupTransfer(transfer.text);
 const before=structuredClone(data),previous=structuredClone(workspace);prepareBackupRestore(data,workspace,[]);
 assert.deepEqual(workspace,previous);assert.deepEqual(data,before);
});
