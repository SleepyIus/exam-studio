import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseExam,parseAnswerKey,applyKey} from '../dist/parser.mjs';
import {hasKey,issuesFor,scoreQuestion} from '../dist/core.mjs';
import {matchMatrixKey} from '../dist/matrix-import.mjs';
const pages=(...lists)=>lists.map(list=>({width:612,height:792,items:list.flatMap((line,i)=>typeof line==='string'?[{text:line,x:42,y:100+i*24,w:510,h:11}]:line.map(cell=>({y:100+i*24,h:11,...cell})))}));
const pipe=(mode='Select one answer in each row.')=>['Question 1 | Matrix',`Classify each number. ${mode}`,'Row | Odd | Even','3 | [ ] | [ ]','4 | [ ] | [ ]'];
const keys=['Answer key','Question 1 matrix key: 3 => Odd','Question 1 matrix key: 4 => Even'];
test('actual synthetic PDF.js geometry preserves both grids and flags the pre-marked grid',()=>{
 const geometry=JSON.parse(fs.readFileSync(new URL('../fixtures/matrix-import.json',import.meta.url)));
 const qs=parseExam(geometry).questions;
 assert.deepEqual(qs.map(q=>q.type),['matrix','matrix','unsupported']);
 assert.deepEqual(qs.slice(0,2).map(q=>q.matrixImportRule),['delimited-grid','aligned-markers']);
 assert.deepEqual(qs[0].matrix.rows.map(r=>r.text),['3','4']);
 assert.deepEqual(qs[1].matrix.columns.map(c=>c.text),['Positive','Even','Odd']);
 assert.deepEqual(qs[0].matrix.key,{r1:['c1'],r2:['c2']});
 assert.deepEqual(qs[1].matrix.key,{r1:['c1','c2'],r2:['c1','c3']});
 assert.match(qs[2].prompt,/3 \| X \| \[ \]/);
 assert.ok(qs.every(q=>!q.reviewed&&!hasKey(q)));
});
test('delimited matrix reconstructs exact rows, columns, prompt and unconfirmed row keys',()=>{const q=parseExam(pages(pipe(),keys)).questions[0];assert.equal(q.type,'matrix');assert.equal(q.matrixImportRule,'delimited-grid');assert.deepEqual(q.matrix.rows.map(r=>r.text),['3','4']);assert.deepEqual(q.matrix.columns.map(c=>c.text),['Odd','Even']);assert.deepEqual(q.matrix.key,{r1:['c1'],r2:['c2']});assert.equal(q.prompt,'Classify each number. Select one answer in each row.');assert.match(q.sourcePrompt,/Row \| Odd/);assert.equal(hasKey(q),false);assert.equal(issuesFor(q).length,0);assert.equal(scoreQuestion({...q,keyConfirmed:true},{r1:['c1'],r2:['c2']}),'correct');});
test('Markdown table separator and leading/trailing pipes are accepted',()=>{const data=pipe();data.splice(3,0,'| --- | :---: | ---: |');data[2]='| Row | Odd | Even |';const q=parseExam(pages(data)).questions[0];assert.equal(q.type,'matrix');assert.equal(q.matrix.rows.length,2);});
test('repeated headers across page breaks preserve one matrix and source pages',()=>{const q=parseExam(pages(pipe().slice(0,4),['Row | Odd | Even','4 | [ ] | [ ]'],keys)).questions[0];assert.equal(q.type,'matrix');assert.deepEqual(q.pages,[1,2]);assert.deepEqual(q.matrix.rows.map(r=>r.text),['3','4']);});
test('numbered row labels do not become question boundaries',()=>{const lines=['1. Complete the matrix. Select one answer in each row.','Row | Odd | Even','1. First | [ ] | [ ]','2. Second | [ ] | [ ]','2. Choose a color.','A. Blue','B. Green'];const exam=parseExam(pages(lines));assert.equal(exam.questions.length,2);assert.equal(exam.questions[0].type,'matrix');assert.deepEqual(exam.questions[0].matrix.rows.map(r=>r.text),['1. First','2. Second']);});
test('aligned marker tables reconstruct multi-selection rows',()=>{const table=[...pipe('Select all that apply in each row.').slice(0,2),[{text:'Row',x:42,w:25},{text:'Odd',x:250,w:25},{text:'Even',x:380,w:28}],[{text:'3',x:42,w:8},{text:'[ ]',x:250,w:15},{text:'[ ]',x:380,w:15}],[{text:'4',x:42,w:8},{text:'[ ]',x:250,w:15},{text:'[ ]',x:380,w:15}]];const q=parseExam(pages(table)).questions[0];assert.equal(q.type,'matrix');assert.equal(q.matrix.mode,'multiple');assert.equal(q.matrixImportRule,'aligned-markers');assert.deepEqual(q.matrix.rows.map(r=>r.text),['3','4']);});
test('multiple-selection explicit row keys preserve all columns',()=>{const q=parseExam(pages(pipe('Select all that apply in each row.'),['Answer key','Question 1 matrix key: 3 => Odd; Even','Question 1 matrix key: 4 => Even'])).questions[0];assert.equal(q.type,'matrix');assert.deepEqual(q.matrix.key.r1,['c1','c2']);});
for(const [name,mutate] of [
 ['missing mode',a=>a[1]='Classify each number in the matrix.'],
 ['conflicting mode',a=>a[1]+=' Select all that apply in each row.'],
 ['pre-marked cells',a=>a[3]='3 | X | [ ]'],
 ['truncated cells',a=>a[3]='3 | [ ]'],
 ['duplicate headings',a=>a[2]='Row | Odd | Odd'],
 ['duplicate rows',a=>a[4]=a[3]],
 ['ambiguous wrapped row',a=>a.splice(4,0,'continuation without cells')]
])test(`ambiguous matrix stays unsupported: ${name}`,()=>{const lines=pipe();mutate(lines);const q=parseExam(pages(lines)).questions[0];assert.equal(q.type,'unsupported');assert.ok(issuesFor(q).length);assert.equal(hasKey(q),false);});
test('incomplete, unknown, repeated and conflicting row keys never become gradable',()=>{for(const rows of [['Question 1 matrix key: 3 => Odd'],['Question 1 matrix key: 3 => Odd','Question 1 matrix key: 4 => Missing'],['Question 1 matrix key: 3 => Odd','Question 1 matrix key: 3 => Even','Question 1 matrix key: 4 => Even'],['1. A',...keys.slice(1)]]){const q=parseExam(pages(pipe(),['Answer key',...rows])).questions[0];assert.equal(q.type,'matrix');assert.deepEqual(q.matrix.key,{});assert.equal(hasKey(q),false);}});
test('matrix keys respect document and section identity',()=>{const a=parseExam(pages(pipe()),{documentId:'doc'}).questions[0],b={...structuredClone(a),id:'b',sectionId:'section b'},other={...structuredClone(a),id:'c',documentId:'other'};a.sectionId='section a';const key=parseAnswerKey(['Section A',...keys.slice(1)],{documentId:'doc'});applyKey([a,b,other],key);assert.deepEqual(a.matrix.key,{r1:['c1'],r2:['c2']});assert.deepEqual(b.matrix.key,{});assert.deepEqual(other.matrix.key,{});});
test('ordinary data tables are not interpreted as answer grids',()=>{const q=parseExam(pages(['Question 1 | Choose one','Read the table and choose a value.','Row | Before | After','First | 5 | 6','A. 5','B. 6'])).questions[0];assert.equal(q.type,'single');assert.equal(q.matrix,undefined);});
