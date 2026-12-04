import test from 'node:test';
import assert from 'node:assert/strict';
import {blankQuestion,answered,scoreQuestion,practiceSummary,validateBackup} from '../dist/core.mjs';
import {fieldValue,completeFields,validFieldResponse,fieldsView,fieldsMatch} from '../dist/entry-fields.mjs';
import {recognizeFields,readFieldKey} from '../dist/entry-import.mjs';
import {parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {createAttempt} from '../dist/shuffle.mjs';
import {toBackup} from '../dist/storage.mjs';
import {validateExamFile,examFromFile} from '../dist/exam-file.mjs';
const make=()=>({...blankQuestion(),type:'fields',prompt:'Enter the frequency in minutes and duration in whole seconds.',options:[],fields:[{id:'frequency',label:'Frequency',kind:'number',unit:'minutes'},{id:'duration',label:'Duration',kind:'integer',unit:'seconds'}],fieldKey:{frequency:'3.5',duration:'70'},keyStatus:'candidate'});
test('entry recognition requires explicit field instructions without a competing choice bank',()=>{
 const q=make();assert.deepEqual(recognizeFields(q),q.fields);assert.equal(recognizeFields({...q,options:[{label:'A',text:'Choice'}]}),null);
 assert.equal(recognizeFields({...q,prompt:'Calculate a value.'}),null);assert.equal(recognizeFields({...q,prompt:'Enter a date as MM/DD/YYYY.'})[0].kind,'date');assert.equal(recognizeFields({...q,prompt:'Update the GTPAL record.'}).length,5);
});
test('field keys use printed values only and refuse incomplete values or added interpretation',()=>{
 const q=make();assert.deepEqual(readFieldKey(q.fields,'Frequency 3.5 minutes; duration 70 seconds'),q.fieldKey);
 for(const raw of ['3.5;70','Frequency 3.5 minutes','Frequency 3.5 minutes; duration 70 seconds or 80 seconds'])assert.equal(readFieldKey(q.fields,raw),null);
 const f=recognizeFields({...q,prompt:'Update the GTPAL record.'});assert.deepEqual(readFieldKey(f,'G3 T1 P1 A1 L2'),{G:'3',T:'1',P:'1',A:'1',L:'2'});assert.equal(readFieldKey(f,'G3 T1 P1 A1'),null);
});
test('date responses use calendar validation and equivalent month/day padding',()=>{
 const f={kind:'date'};assert.equal(fieldValue(f,'2/29/2028'),'02/29/2028');for(const s of ['02/29/2027','02/29/1900','13/01/2027','04/31/2027','2027-07-27','7/27/27','1/1/0000'])assert.equal(fieldValue(f,s),null);assert.equal(fieldValue(f,'02/29/2000'),'02/29/2000');
});
test('numeric fields preserve format rules and compare equivalent numbers',()=>{
 const q=make();assert.equal(fieldsMatch(q,{frequency:'3.50',duration:'070'}),true);assert.equal(fieldsMatch(q,{frequency:'3.5 minutes',duration:'70'}),false);assert.equal(fieldValue({kind:'integer'},'70.1'),null);assert.equal(fieldValue({kind:'number'},'1e2'),null);
});
test('multi-field scoring requires every field and awards one exact-match point',()=>{
 const q={...make(),keyConfirmed:true};assert.equal(answered(q,{frequency:'3.5'}),false);assert.equal(scoreQuestion(q,{frequency:'3.5'}),'unanswered');assert.equal(scoreQuestion(q,q.fieldKey),'correct');assert.equal(scoreQuestion(q,{frequency:'4',duration:'70'}),'incorrect');assert.equal(scoreQuestion({...q,fieldKey:{frequency:'3.5'}},q.fieldKey),'ungraded');
});
test('missing/conflicting entry keys do not block practice or borrow a nearby key',()=>{
 const q=make();applyKey([q],parseAnswerKey(['1 Frequency 3.5 minutes; duration 70 seconds','Q1 | Explanation','Answer: Frequency 4 minutes; duration 70 seconds']));assert.equal(practiceSummary({questions:[q]}).supplied,0);assert.equal(practiceSummary({questions:[q]}).available.length,1);
});
test('field views hide keys, escape labels and permit partial drafts',()=>{
 const q=make();q.fields[0].label='<script>bad</script>';const html=fieldsView(q,{});assert.doesNotMatch(html,/<script>|value="3.5"|value="70"/);assert.match(html,/&lt;script/);assert.equal(validFieldResponse(q.fields,{duration:'unfinished'}),true);assert.equal(completeFields(q.fields,{duration:'unfinished'}),false);assert.equal(validFieldResponse(q.fields,{extra:'1'}),false);
});
test('field IDs overlapping inherited properties do not read inherited responses',()=>{
 const q=make();q.fields[0].id='toString';assert.doesNotThrow(()=>fieldsView(q,{}));assert.equal(completeFields(q.fields,{}),false);assert.doesNotMatch(fieldsView(q,{}),/function toString/);
});
test('partial field answers survive backup and forward-only navigation',()=>{
 const q=make(),e={id:'fields',title:'Fields',questions:[q]};e.attempt={...createAttempt(e),allowPrevious:false,answers:{[q.id]:{frequency:'3.',duration:''}}};const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.equal(b.exams[0].attempt.allowPrevious,false);b.exams[0].attempt.answers[q.id].extra='1';assert.throws(()=>validateBackup(b),/saved answer/);
});
test('structured fields enforce unique IDs and complete optional keys',()=>{
 const q=make(),d={format:'exam-studio-exam',version:1,title:'Fields',questions:[{id:'q',type:'fields',prompt:q.prompt,fields:q.fields,key:q.fieldKey}]};validateExamFile(d);assert.deepEqual(examFromFile(d).questions[0].fieldKey,q.fieldKey);d.questions[0].key={};assert.throws(()=>validateExamFile(d));d.questions[0].key=null;validateExamFile(d);d.questions[0].fields[1].id='frequency';assert.throws(()=>validateExamFile(d));
});
