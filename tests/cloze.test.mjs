import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseExam,parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {recognizeCloze} from '../dist/cloze-import.mjs';
import {practiceSummary,issuesFor,hasKey,hasSuppliedKey,scoreExam,answered,validateBackup} from '../dist/core.mjs';
import {validGroupedResponse,blankGroups} from '../dist/response-groups.mjs';
import {groupGrid,groupEditor} from '../dist/response-group-view.mjs';
import {toBackup} from '../dist/storage.mjs';import {extractionRecord} from '../dist/pdf-geometry.mjs';
import {validateExamFile,examFromFile} from '../dist/exam-file.mjs';import {createAttempt} from '../dist/shuffle.mjs';
import {textCorrections,applyTextCorrections,reviewSnapshot,restoreReviewSnapshot} from '../dist/review.mjs';
const pages=()=>JSON.parse(fs.readFileSync(new URL('../fixtures/cloze.json',import.meta.url)));
const exam=()=>{const p=pages();return {id:'cloze',title:'Cloze',...parseExam(p),extraction:extractionRecord(p)};};
const nth=(e,n)=>e.questions[n-1];

test('synthetic PDF imports numbered, single, statement, and horizontal cloze blanks',()=>{
 const e=exam();assert.deepEqual(e.questions.map(q=>q.type),['cloze','cloze','cloze','cloze','single','unsupported','cloze','cloze']);
 assert.equal(nth(e,1).prompt,'The blue label is a [1]. The triangle has [2] sides.');
 assert.deepEqual(nth(e,1).groups.map(g=>g.choices.map(c=>c.text)),[['color','shape','number'],['two','three','four']]);
 assert.equal(nth(e,2).groups.length,1);
 assert.deepEqual(nth(e,3).groups.map(g=>g.prompt),['Blank 1: The first letter of blue is _____.','Blank 2: The first letter of green is _____']);
 assert.deepEqual(nth(e,4).groups.map(g=>g.choices.map(c=>c.text)),[['Blue','Triangle','Square'],['Red','Triangle','Green']]);
 assert.equal(nth(e,5).prompt,'Choose the final label.');assert.deepEqual(nth(e,5).options.map(o=>o.text),['Final','Initial']);
});
test('numbered, named and positional keys preserve each blank and source rationale',()=>{
 const e=exam();for(const n of [1,3,4])assert.deepEqual(nth(e,n).groupKey,{blank1:['A'],blank2:['B']});
 assert.deepEqual(nth(e,2).groupKey,{blank1:['A']});assert.equal(nth(e,1).rationale,'Blue is a color and a triangle has three sides.');
 assert.equal(nth(e,8).rationale,'This source key conflicts with the quick key.');assert.ok(e.questions.every(q=>!q.rationale.includes('appendix')));
});
test('one-blank quick-key conflicts stay ungraded instead of trusting a later key',()=>{
 const e=exam();assert.deepEqual(nth(e,8).groupKey,{});assert.equal(nth(e,8).keyStatus,'supplied-unreadable');assert.equal(hasSuppliedKey(nth(e,8)),false);
 assert.equal(practiceSummary(e).available.length,7);assert.equal(practiceSummary(e).supplied,5);assert.deepEqual(nth(e,7).groupKey,{});
});
test('completion and exact-match grading require every blank, with supplied keys unverified',()=>{
 const e=exam(),qs=practiceSummary(e).available;e.attempt=createAttempt({...e,questions:qs});Object.assign(e.attempt,{gradingMode:'supplied',practiceVersion:1,questionIds:qs.map(q=>q.id)});
 const answers={};for(const q of qs)answers[q.id]=q.type==='cloze'?structuredClone(q.groupKey):q.answer;
 let s=scoreExam(e,answers);assert.equal(s.correct,5);assert.equal(s.unverified,5);assert.equal(s.ungraded,2);
 const q=nth(e,1);answers[q.id]={blank1:['A']};assert.equal(answered(q,answers[q.id]),false);assert.equal(scoreExam(e,answers).items.find(r=>r.id===q.id).status,'unanswered');
 answers[q.id].blank2=['C'];assert.equal(scoreExam(e,answers).items.find(r=>r.id===q.id).status,'incorrect');
 assert.equal(hasKey(q),false);q.keyConfirmed=true;assert.equal(hasKey(q),true);
});
test('drop-down controls start blank, escape source text, and never read the supplied key in practice',()=>{
 const q=nth(exam(),1),html=groupGrid(q);assert.equal((html.match(/<select /g)||[]).length,2);assert.doesNotMatch(html,/value="[A-Z]" selected|Blue is a color and|<input/);
 assert.match(groupGrid(q,{blank1:['B']}),/value="B" selected/);assert.match(groupGrid(q,{blank1:['B']}),/class="cloze-selection">B. shape/);
 q.groups[0].prompt='<script>example</script>';assert.ok(groupGrid(q).includes('&lt;script&gt;example&lt;/script&gt;'));assert.doesNotMatch(groupGrid(q),/<script>/);
 assert.doesNotMatch(groupEditor(q,false),/Supplied answer key|data-group-field="mode"/);
});
test('one blank is valid for cloze but not for linked decisions or bow-ties',()=>{
 const q=nth(exam(),2);assert.deepEqual(issuesFor(q),[]);assert.ok(issuesFor({...q,type:'linked'}).length);assert.ok(issuesFor({...q,type:'bowtie'}).length);
 q.groups[0].mode='multiple';assert.ok(issuesFor(q).length);assert.equal(blankGroups('cloze').length,1);
});
test('blank and choice order remain fixed under choice and matrix shuffling',()=>{
 const e=exam(),before=JSON.stringify(e.questions);const a=createAttempt(e,{choices:true,matrixRows:true},()=>0);for(const q of e.questions.filter(q=>q.type==='cloze'))assert.equal(a.choiceOrder[q.id],undefined);assert.equal(JSON.stringify(e.questions),before);
});
test('partial drop-down responses survive validated backup export/restore',()=>{
 const e=exam(),q=nth(e,1);e.attempt={...createAttempt({...e,questions:[q]}),gradingMode:'supplied',practiceVersion:1,questionIds:[q.id],answers:{[q.id]:{blank1:['B']}}};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.deepEqual(b.exams[0].attempt.answers[q.id],{blank1:['B']});
 b.exams[0].attempt.answers[q.id].blank2=['A','B'];assert.throws(()=>validateBackup(b),/saved answer/);
});
test('unknown, duplicate and cross-blank selections cannot produce a valid response',()=>{
 const q=nth(exam(),1);q.groups[1].choices=q.groups[1].choices.map(c=>({...c,id:'second-'+c.id}));
 for(const value of [{missing:['A']},{blank1:['A','A']},{blank1:['second-A']},{blank2:['A']}])assert.equal(validGroupedResponse(q.groups,value),false);
});
test('optional JSON supports one blank, rejects multiple selection and incomplete keys',()=>{
 const q=nth(exam(),2),data={format:'exam-studio-exam',version:1,title:'Single blank',questions:[{id:'q1',type:'cloze',prompt:q.prompt,groups:q.groups,key:q.groupKey}]};
 validateExamFile(data);const e=examFromFile(data);assert.equal(hasSuppliedKey(e.questions[0]),true);assert.equal(hasKey(e.questions[0]),false);
 data.questions[0].key={};assert.throws(()=>validateExamFile(data),/key/);data.questions[0].key=null;validateExamFile(data);
 data.questions[0].groups[0].mode='multiple';assert.throws(()=>validateExamFile(data),/single/);
});
test('bulk corrections and undo preserve blank identity and reset confirmation',()=>{
 const e=exam(),snapshot=reviewSnapshot(e),q=nth(e,1);q.keyConfirmed=true;const changes=textCorrections(e,'color','hue',['options']);applyTextCorrections(e,changes);
 assert.equal(q.groups[0].choices[0].text,'hue');assert.deepEqual(q.groupKey,{blank1:['A'],blank2:['B']});assert.equal(q.keyConfirmed,false);restoreReviewSnapshot(e,snapshot);assert.equal(nth(e,1).groups[0].choices[0].text,'color');
});
const recognize=(texts,type='Cloze - one selection per blank')=>recognizeCloze({id:'q1',sourceType:type,prompt:''},texts.map((text,i)=>({text,questionId:'q1',role:'question',page:1,x:44,y:50+i*20})));
for(const [name,lines]of [
 ['missing bank',['Choose [1] and [2].','Blank 1','A. Blue','B. Red']],
 ['unreferenced bank',['Choose [1].','Blank 1','A. Blue','B. Red','Blank 2','A. Triangle','B. Square']],
 ['duplicate blank',['Choose [1].','Blank 1','A. Blue','B. Red','Blank 1','A. Triangle','B. Square']],
 ['duplicate option',['Choose [1].','Blank 1','A. Blue','A. Red']],
 ['multiple selection',['Choose [1].','Blank 1 • choose 2','A. Blue','B. Red']]
])test(`ambiguous cloze stays unresolved: ${name}`,()=>assert.ok(recognize(lines).reason));
test('a cloze label alone does not guess a selection rule, but explicit per-bank rules work',()=>{
 assert.ok(recognize(['Choose [1].','Blank 1','A. Blue','B. Red'],'Cloze').reason);
 assert.equal(recognize(['Choose [1].','Blank 1','Select 1','A. Blue','B. Red'],'Cloze').type,'cloze');
});
test('attached keys and repeated numbers retain section/document boundaries',()=>{
 const a=nth(exam(),1),b=structuredClone(a);a.documentId=b.documentId='doc';a.sectionId='section a';b.sectionId='section b';
 applyKey([a,b],parseAnswerKey(['1 1:B; 2:A'],{sectionId:'section a',documentId:'doc'}));assert.deepEqual(a.groupKey,{blank1:['B'],blank2:['A']});assert.deepEqual(b.groupKey,{blank1:['A'],blank2:['B']});
});
test('a single cloze blank accepts a plain-letter key without inventing other blanks',()=>{
 const q=nth(exam(),2);q.documentId='doc';applyKey([q],parseAnswerKey(['2 B'],{documentId:'doc'}));assert.deepEqual(q.groupKey,{blank1:['B']});
});
