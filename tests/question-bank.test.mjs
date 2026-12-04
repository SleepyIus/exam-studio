import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultWorkspace,addCourse,addBlock,ensureActive,locationOf,restoreWorkspace,validateWorkspace} from '../dist/workspace.mjs';
import {bankRows,questionRef,questionUnits,expandQuestionSelection,pickShortSession,duplicateCandidates,makeCustomExam,sourceForQuestion} from '../dist/question-bank.mjs';
import {blankQuestion,validateBackup,practiceSummary,scoreExam} from '../dist/core.mjs';
import {toBackup,decodeExam} from '../dist/storage.mjs';
import {examFromFile} from '../dist/exam-file.mjs';
import {createAttempt} from '../dist/shuffle.mjs';
const q=(n,more={})=>({...blankQuestion(n),prompt:'Choose the first letter.',options:[{label:'A',text:'Alpha'},{label:'B',text:'Beta'}],answer:['A'],...more});
const exam=(id,qs=[q(1),q(2)])=>({id,title:id,questions:qs,contexts:[],history:[],source:{name:id+'.pdf',bytes:new Uint8Array([37,80,68,70,45])}});
const snapshot=(e,ids=e.questions.map(q=>q.id))=>makeCustomExam([e],ids.map(id=>questionRef(e.id,id)),{title:'Copy',organization:defaultWorkspace().active});
test('current block is the default, with independent opt-ins for older and archived material',()=>{
 const w=defaultWorkspace(),legacy=exam('legacy');addCourse(w,'Nursing');const e1=exam('Exam 1');e1.organization={...w.active};addBlock(w,w.active.courseId,'Exam 2');const e2=exam('Exam 2');e2.organization={...w.active};const old=exam('archived');old.organization={...w.active};old.archived=true;e2.questions[1].bankArchived=true;
 assert.equal(bankRows([legacy,e1,e2,old],w).length,1);
 assert.equal(bankRows([legacy,e1,e2,old],w,{otherBlocks:true}).length,5);
 assert.equal(bankRows([legacy,e1,e2,old],w,{archived:true}).length,4);
 const custom=snapshot(e2);assert.equal(bankRows([custom],w,{otherBlocks:true,archived:true}).length,0);
});
test('archiving the active block returns to Inbox, and does not silently select an older block',()=>{
 const w=defaultWorkspace();const c=addCourse(w,'Nursing');addBlock(w,c.id,'Exam 2');c.blocks[1].archived=true;ensureActive(w);assert.deepEqual(w.active,locationOf({}));assert.doesNotThrow(()=>validateWorkspace(w));assert.throws(()=>addCourse(w,'Nursing'));
});
test('restoring organization gives copies new identifiers without changing existing blocks',()=>{
 const w=defaultWorkspace();addCourse(w,'Nursing');const before=structuredClone(w),r=restoreWorkspace(w,w);assert.deepEqual(w,before);assert.equal(r.workspace.courses.length,4);assert.notDeepEqual(r.map.get(w.active.courseId+'\n'+w.active.blockId),w.active);
});
test('shared cases remain grouped and future updates stay with the original stage',()=>{
 const e=exam('case',[q(1,{contextIds:['intro'],context:'Stage 1 only'}),q(2,{contextIds:['intro'],context:'Stage 2 update'}),q(3)]);e.contexts=[{id:'intro',title:'History',text:'Initial facts'}];const selected=expandQuestionSelection(e,[e.questions[1].id]);assert.deepEqual(selected,e.questions.slice(0,2).map(q=>q.id));const copy=snapshot(e,[e.questions[1].id]);assert.equal(copy.questions.length,2);assert.equal(copy.questions[0].context,'Stage 1 only');assert.equal(copy.questions[1].context,'Stage 2 update');assert.equal(copy.contexts.length,1);assert.notEqual(copy.contexts[0].id,'intro');assert.ok(copy.questions.every(q=>q.contextIds[0]===copy.contexts[0].id));
});
test('explicit ranges, previous-question links, and case updates group within source/section boundaries',()=>{
 const e=exam('case',[q(1,{context:'Questions 1–3'}),q(2),q(3),q(4,{sectionId:'new',prompt:'Use the previous question.'})]);assert.deepEqual(questionUnits(e).map(g=>g.length),[3,1]);
 const staged=exam('stage',[1,2,3].map(n=>q(n,{context:`CASE UPDATE • ${n} OF 3\n${n} new facts`})));assert.deepEqual(questionUnits(staged).map(g=>g.length),[3]);
});
test('short sessions choose whole groups and preserve source order',()=>{
 const e=exam('short',[q(1,{bankGroup:'case'}),q(2,{bankGroup:'case'}),q(3,{bankGroup:'case'}),q(4)]);assert.deepEqual(pickShortSession(e,e.questions.map(q=>q.id),2,()=>.999),e.questions.slice(0,3).map(q=>q.id));assert.deepEqual(pickShortSession(e,[e.questions[0].id,e.questions[3].id],2,()=>.999),[e.questions[3].id]);
});
test('custom exams preserve source bytes, coverage, keys, references and exhibits independently',()=>{
 const e=exam('original');e.questions[0].exhibits=[{title:'Diagram',page:1,rect:[0,0,.5,.5]}];e.questions[0].sourceReference='Source section';e.questions[0].rationale='Alpha is first.';e.coverage=[{id:'block',page:1,text:'Choose the first letter.',role:'question',reason:'test',questionId:e.questions[0].id}];const copy=snapshot(e,[e.questions[0].id]),cq=copy.questions[0];assert.equal(cq.keyConfirmed,false);assert.deepEqual(cq.answer,['A']);assert.equal(cq.rationale,e.questions[0].rationale);assert.deepEqual(cq.exhibits,e.questions[0].exhibits);assert.equal(copy.sourceBundles[0].coverage[0].questionId,cq.id);assert.equal(sourceForQuestion(copy,cq).source.name,'original.pdf');e.questions[0].prompt='Changed';e.source.bytes[0]=0;e.archived=true;assert.equal(cq.prompt,'Choose the first letter.');assert.equal(copy.sourceBundles[0].source.bytes[0],37);
 const backup=JSON.parse(JSON.stringify(toBackup([copy],[],defaultWorkspace())));validateBackup(backup);const restored=decodeExam(backup.exams[0]);assert.deepEqual(restored.sourceBundles[0].source.bytes,copy.sourceBundles[0].source.bytes);assert.deepEqual(restored.questions,copy.questions);
});
test('multiple sources with identical question numbers retain separate source/key associations',()=>{
 const a=exam('a',[q(1)]),b=exam('b',[q(1,{answer:['B']})]);const copy=makeCustomExam([a,b],[questionRef(a.id,a.questions[0].id),questionRef(b.id,b.questions[0].id)],{title:'Mix',organization:defaultWorkspace().active});assert.equal(copy.sourceBundles.length,2);assert.equal(sourceForQuestion(copy,copy.questions[1]).source.name,'b.pdf');assert.deepEqual(copy.questions.map(q=>q.answer),[['A'],['B']]);validateBackup(toBackup([copy]));
 const retake=snapshot(copy,[copy.questions[1].id]);assert.equal(retake.questions[0].origin.examId,'b');assert.equal(sourceForQuestion(retake,retake.questions[0]).source.name,'b.pdf');validateBackup(toBackup([retake]));
});
test('missing required PDFs remain blocking after copying; malformed provenance and recursive bundles are rejected',()=>{
 const e=exam('missing');e.source=null;e.sourcePdfSpec={name:'missing.pdf'};const copy=snapshot(e);assert.equal(practiceSummary(copy).missingSource,true);const backup=toBackup([copy]);backup.exams[0].questions[0].origin.bundleId='wrong';assert.throws(()=>validateBackup(backup),/source reference/);const b=toBackup([copy]);b.exams[0].sourceBundles[0].sourceBundles=[];assert.throws(()=>validateBackup(b),/bundle/);
});
test('duplicates are flagged without merging or choosing between different keys',()=>{
 const a=exam('a',[q(1)]),b=exam('b',[q(1,{answer:['B']})]),w=defaultWorkspace(),rows=bankRows([a,b],w);assert.equal(duplicateCandidates(rows).size,2);const mixed=makeCustomExam([a,b],rows.map(r=>r.ref),{title:'Keep both'});assert.equal(mixed.questions.length,2);
});
test('strikeouts do not affect scoring, choice order or backup recovery',()=>{
 const e=exam('strikes');e.attempt={...createAttempt(e,{choices:true}),gradingMode:'supplied',strikeouts:{[e.questions[0].id]:['A']}};e.attempt.answers[e.questions[0].id]=['A'];assert.equal(scoreExam(e,e.attempt.answers).correct,1);const b=toBackup([e]);validateBackup(b);assert.deepEqual(b.exams[0].attempt.strikeouts,e.attempt.strikeouts);b.exams[0].attempt.strikeouts[e.questions[0].id]=['Z'];assert.throws(()=>validateBackup(b),/strikeouts/);
});
for(const file of ['ordering.exam.json','response-groups.exam.json','cloze.exam.json','entry-fields.exam.json'])test('snapshot and backup preserve '+file,()=>{
 const e=examFromFile(JSON.parse(fs.readFileSync(new URL('../fixtures/'+file,import.meta.url))));const copy=snapshot(e);const b=toBackup([copy]);validateBackup(b);assert.deepEqual(copy.questions.map(({id,origin,contextIds,bankGroup,...q})=>q),e.questions.map(({id,origin,contextIds,bankGroup,...q})=>q));
});

test('snapshot source overlays receive the selected question records and never fail on missing coverage',async()=>{
 const {sourceBoxes}=await import('../dist/review-queue.mjs');const e=exam('overlay');const copy=snapshot(e),q=copy.questions[0],source=sourceForQuestion(copy,q);assert.equal(source.questions.length,2);assert.deepEqual(sourceBoxes(source,q.id,null,1),[]);
 e.coverage=[{id:'block',page:1,text:'Question',role:'question',reason:'test',questionId:e.questions[0].id,x:10,y:20,w:30,h:10}];const c=snapshot(e);assert.equal(sourceBoxes(sourceForQuestion(c,c.questions[0]),c.questions[0].id,null,1).length,1);
});
