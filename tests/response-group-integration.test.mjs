import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseExam} from '../dist/parser.mjs';
import {applyGroupedKeys,recognizeGroups} from '../dist/group-import.mjs';
import {practiceSummary,hasKey,hasSuppliedKey,scoreExam,answered,validateBackup,issuesFor} from '../dist/core.mjs';
import {toBackup} from '../dist/storage.mjs';
import {examFromFile,validateExamFile} from '../dist/exam-file.mjs';
import {createAttempt,shufflePlan} from '../dist/shuffle.mjs';
import {groupGrid,groupEditor,groupAnswer} from '../dist/response-group-view.mjs';
import {applyTextCorrections,textCorrections,reviewSnapshot,restoreReviewSnapshot} from '../dist/review.mjs';
import {extractionRecord} from '../dist/pdf-geometry.mjs';
import {analyzeLayout} from '../dist/layout.mjs';
const pages=()=>JSON.parse(fs.readFileSync(new URL('../fixtures/response-groups.json',import.meta.url)));
const exam=()=>{const source=pages();return {id:'groups',title:'Response groups',...parseExam(source),extraction:extractionRecord(source)};};
const nth=(e,n)=>e.questions[n-1];

test('actual synthetic PDF extraction separates banks, preserves exact text, and protects the next question',()=>{
 const source=pages();source.forEach(p=>p.layout=analyzeLayout(p));const e=parseExam(source);
 assert.deepEqual(e.questions.map(q=>q.type),['linked','linked','bowtie','single','bowtie','bowtie','linked','unsupported','linked']);
 assert.equal(nth(e,1).prompt,'Choose a color, then its first letter.');
 assert.deepEqual(nth(e,1).groups.map(g=>g.choices.map(c=>c.text)),[['Blue','Green','Red'],['B','G']]);
 assert.equal(nth(e,2).groups[0].mode,'multiple');
 assert.deepEqual(nth(e,3).groups.map(g=>g.choices.map(c=>c.text)),[['Read the blue label','Read the green label','Discard the red label'],['Blue and green','Red only','No labels'],['Blue label count','Green label count','Red label count']]);
 assert.equal(nth(e,4).prompt,'Which label follows the three banks?');
 assert.deepEqual(nth(e,4).options,[{label:'A',text:'Final'},{label:'B',text:'Initial'}]);
 assert.deepEqual(nth(e,5).groups.map(g=>g.choices.map(c=>c.label)),[['C1','C2','C3'],['I1','I2','I3'],['M1','M2','M3']]);
 assert.deepEqual(nth(e,6).groups.map(g=>g.mode),['selectN','single','selectN']);
});
test('positional, named, numbered-prefix, and wrapped keys associate all banks exactly',()=>{
 const e=exam();
 assert.deepEqual(nth(e,1).groupKey,{g1:['A'],g2:['A']});
 assert.deepEqual(nth(e,2).groupKey,{g1:['A','B'],g2:['A']});
 for(const n of [3,6])assert.deepEqual(nth(e,n).groupKey,{g1:['A','B'],g2:['A'],g3:['A','B']});
 assert.deepEqual(nth(e,5).groupKey,{g1:['C1'],g2:['I1','I2'],g3:['M1','M2']});
 assert.equal(nth(e,6).rationale,'All three named banks agree with the quick key.');
 assert.equal(nth(e,9).rationale,'This explicit key conflicts with the quick key.');
 assert.ok(e.questions.every(q=>!q.rationale.includes('Appendix text')));
});
test('missing keys, conflicting keys, and uncertain bank instructions preserve content and stay ungraded',()=>{
 const e=exam(),s=practiceSummary(e);assert.equal(s.available.length,8);assert.equal(s.supplied,6);
 assert.equal(nth(e,8).type,'unsupported');
 for(const n of [7,9]){assert.deepEqual(nth(e,n).groupKey,{});assert.equal(hasSuppliedKey(nth(e,n)),false);assert.equal(nth(e,n).type,'linked');}
 assert.equal(nth(e,9).keyStatus,'supplied-unreadable');
});
test('default practice controls and editor do not reveal keys or explanations',()=>{
 const e=exam(),q=nth(e,1);const markup=groupGrid(q)+groupEditor(q,false);
 assert.doesNotMatch(markup,/checked|Blue starts|Supplied key|group-key-/);
 assert.match(groupGrid(q,q.groupKey,true),/checked/);
 assert.ok(q.groups.every(g=>markup.includes(g.prompt)));
 const escaped={...q,groups:structuredClone(q.groups)};escaped.groups[0].prompt='<script>bad</script>';
 assert.ok(groupGrid(escaped).includes('&lt;script&gt;bad&lt;/script&gt;'));
});
test('supplied grouped keys produce unverified scores, with exact-match and partial-response handling',()=>{
 const e=exam(),s=practiceSummary(e);e.attempt={gradingMode:'supplied',questionIds:s.available.map(q=>q.id)};
 const answers={};for(const q of s.available)answers[q.id]=q.groups?structuredClone(q.groupKey):q.answer;
 assert.deepEqual(Object.fromEntries(Object.entries(scoreExam(e,answers)).filter(([k])=>k!=='items')),{graded:6,correct:6,percent:100,ungraded:2,unverified:6});
 const q=nth(e,3);answers[q.id].g1=['A'];assert.equal(answered(q,answers[q.id]),false);assert.equal(scoreExam(e,answers).items.find(i=>i.id===q.id).status,'unanswered');
 answers[q.id].g1=['A','C'];assert.equal(scoreExam(e,answers).items.find(i=>i.id===q.id).status,'incorrect');
 assert.equal(hasKey(q),false);q.keyConfirmed=true;assert.equal(hasKey(q),true);
});
test('response groups keep their original order when choice shuffle is requested',()=>{
 const e=exam(),plan=shufflePlan(e,{choices:true,matrixRows:true});assert.ok(plan.choices.every(q=>!q.groups));
 const before=JSON.stringify(e.questions);const p=createAttempt(e,{choices:true,matrixRows:true});
 assert.equal(JSON.stringify(e.questions),before);assert.ok(!Object.keys(p.choiceOrder).some(id=>e.questions.find(q=>q.id===id)?.groups));
});
test('saved partial group responses survive backup restore and invalid references fail',()=>{
 const e=exam(),q=nth(e,3);e.attempt={practiceVersion:1,startedAt:1,position:0,flags:[],gradingMode:'supplied',answers:{[q.id]:{g1:['B'],g2:['A']}},questionIds:[q.id]};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);
 assert.deepEqual(b.exams[0].attempt.answers[q.id],{g1:['B'],g2:['A']});
 assert.equal(answered(q,b.exams[0].attempt.answers[q.id]),false);
 b.exams[0].attempt.answers[q.id].g3=['missing'];assert.throws(()=>validateBackup(b),/saved answer/);
});
test('blank group editor drafts remain exportable but unavailable for practice',()=>{
 const e=exam(),q=nth(e,1);q.groups[0].choices[0].text='';q.groupKey={};
 const b=JSON.parse(JSON.stringify(toBackup([e])));validateBackup(b);assert.ok(issuesFor(q).length);
});
test('structured JSON accepts grouped interactions and rejects partial or misdirected keys',()=>{
 const e=exam(),data={format:'exam-studio-exam',version:1,title:'Synthetic groups',questions:[1,3,5].map(n=>{const q=nth(e,n);return{id:'q'+n,type:q.type,prompt:q.prompt,groups:q.groups,key:q.groupKey};})};
 validateExamFile(data);const imported=examFromFile(data);assert.ok(imported.questions.every(q=>!hasKey(q)&&hasSuppliedKey(q)));
 assert.deepEqual(imported.questions[1].groupKey,data.questions[1].key);
 delete data.questions[1].key.g3;assert.throws(()=>validateExamFile(data),/key|every/);
 data.questions[1].key=null;validateExamFile(data);
 data.questions[0].groups[1].id=data.questions[0].groups[0].id;assert.throws(()=>validateExamFile(data),/group|Complete/);
});
test('bulk text corrections preserve separate group identities and can be undone',()=>{
 const e=exam(),q=nth(e,1),snapshot=reviewSnapshot(e),changes=textCorrections(e,'Blue','Azure',['options']);
 assert.ok(changes.some(c=>c.questionId===q.id&&c.groupId==='g1'));
 applyTextCorrections(e,changes);assert.equal(q.groups[0].choices[0].text,'Azure');assert.equal(q.groups[1].choices[0].text,'B');
 assert.deepEqual(q.groupKey,{g1:['A'],g2:['A']});assert.equal(q.keyConfirmed,false);
 assert.throws(()=>applyTextCorrections(e,changes),/changed/);restoreReviewSnapshot(e,snapshot);assert.equal(nth(e,1).groups[0].choices[0].text,'Blue');
});
test('duplicate source numbers do not assign group keys without a unique section',()=>{
 const q=nth(exam(),1),a={...structuredClone(q),id:'a',sectionId:'A'},b={...structuredClone(q),id:'b',sectionId:'B'};
 applyGroupedKeys([a,b],[{text:'1 A / A',page:1}]);assert.deepEqual(a.groupKey,{});assert.deepEqual(b.groupKey,{});
 applyGroupedKeys([a,b],[{text:'1 A / A',page:1,sectionId:'A'},{text:'1 B / B',page:2,sectionId:'B'}]);assert.deepEqual(a.groupKey,{g1:['A'],g2:['A']});assert.deepEqual(b.groupKey,{g1:['B'],g2:['B']});
});
test('rationale list numbers and later question headers do not overwrite grouped keys',()=>{
 const q=nth(exam(),1);applyGroupedKeys([q],[{text:'1 A / A'},{text:'Question 8 | Arrange labels'},{text:'1. B / B'},{text:'2. Sort labels'}]);assert.deepEqual(q.groupKey,{g1:['A'],g2:['A']});assert.equal(q.rationale,'Blue starts with B.');
});
test('group answers show text from each selected bank instead of merging repeated labels',()=>{
 const q=nth(exam(),1);assert.equal(groupAnswer(q,{g1:['A'],g2:['B']}),'First decision:\nA. Blue\n\nSecond decision:\nB. G');
});
test('inline question headings retain their first prompt line',()=>{
 const texts=['1. Complete the bow-tie for the printed labels.','Condition - select 1','A. Blue','B. Green','Actions - select 2','A. Read','B. Sort','Monitor - select 2','A. Count','B. Check'];
 const q={id:'inline',sourceType:'',prompt:texts[0]};const c=texts.map((text,i)=>({text,page:1,y:i*20,x:40,questionId:q.id,role:'question'}));
 const r=recognizeGroups(q,c);assert.equal(r.prompt,'Complete the bow-tie for the printed labels.');assert.equal(r.groups.length,3);
});
test('horizontal banks continuing onto another page remain unresolved instead of dropping content',()=>{
 const p=pages(),e=parseExam(p),q=nth(e,3),coverage=structuredClone(e.coverage);
 coverage.push({questionId:q.id,role:'question',text:'D. A continued choice',page:3,x:44,y:40,sourceIds:[]});
 assert.match(recognizeGroups(q,coverage,p).reason,/another page/);
});
test('attached grouped keys use the same key pipeline and document identity restrictions',async()=>{
 const {parseAnswerKey,applyKey}=await import('../dist/parser.mjs');const q=nth(exam(),1);q.documentId='exam-a';q.groupKey={};
 applyKey([q],parseAnswerKey(['1 A / B'],{documentId:'exam-b'}));assert.deepEqual(q.groupKey,{});
 applyKey([q],parseAnswerKey(['1 A / B'],{documentId:'exam-a'}));assert.deepEqual(q.groupKey,{g1:['A'],g2:['B']});
});
test('untrusted key names are literal labels, not regular expressions',()=>{
 const q=nth(exam(),5);applyGroupedKeys([q],[{text:'5 (: C1 | I: I1,I2 | M: M1,M2'}]);assert.deepEqual(q.groupKey,{});assert.equal(hasSuppliedKey(q),false);
});
test('legal group IDs overlapping Object properties display no inherited responses',()=>{
 const q=nth(exam(),1);q.groups[0].id='toString';q.groups[1].id='valueOf';q.groupKey={};
 assert.doesNotThrow(()=>groupGrid(q));assert.doesNotMatch(groupGrid(q),/checked/);
 assert.match(groupAnswer(q,{}),/No answer/);
 const inherited=Object.create({toString:['A'],valueOf:['A']});assert.doesNotMatch(groupGrid(q,inherited),/checked/);
});
