import test from 'node:test';import assert from 'node:assert/strict';
import {parseExam,parseAnswerKey,applyKey,linesFromPages} from '../dist/parser.mjs';
import {practiceSummary,hasSuppliedKey,scoreExam} from '../dist/core.mjs';
import {matchIndexedMatrixKey} from '../dist/matrix-import.mjs';
import {actualTextItems} from '../dist/pdf-text.mjs';
const page=(...lists)=>lists.map(list=>({width:612,height:792,items:list.flatMap((l,i)=>Array.isArray(l)?l.map(c=>({y:100+i*24,h:11,...c})):[{text:typeof l==='string'?l:l.text,x:44,y:100+i*24,w:400,h:11,...(typeof l==='string'?{}:l)}])}));
const simple=['1 Choose a color.','A Blue','B Green','2 Choose another color.','A Red','B Yellow'];
for(const title of ['ANSWER KEY With rationales · read after finishing','Answer Key & Rationales: Color quiz','Answers with Rationales','Answer key & topic profile'])test(`complete file boundary ${title}`,()=>{
 const r=parseExam(page(simple,[title,'1 B 2 A','1 ANSWER B','Green was requested.','2 ANSWER A','Red was requested.']));
 assert.equal(r.questions.length,2);assert.deepEqual(r.questions.map(q=>q.answer),[['B'],['A']]);assert.deepEqual(r.questions.map(q=>q.rationale),['Green was requested.','Red was requested.']);assert.ok(r.questions.every(q=>q.sourceStart.page===1&&!q.keyConfirmed));
});
test('answer-section-only input never becomes practice questions',()=>{
 const e=parseExam(page(['ANSWER KEY With rationales','1. A CALCULATION · APPLICATION','The answer is 2 + 3 = 5.','2. B CLASSIFICATION · UNDERSTAND','Second explanation.']));assert.equal(e.questions.length,0);assert.equal(practiceSummary(e).canStart,false);
});
test('letter A in a stem and a numeric continuation are not boundaries',()=>{
 const e=parseExam(page(['1 UNDERSTAND',{text:'A box contains',x:42},{text:'20 labels. Choose one.',x:42},{text:'A Blue',x:54},{text:'B Green',x:54},'2 TAKE ACTION','Choose again.',{text:'A Red',x:54},{text:'B Yellow',x:54}]));
 assert.equal(e.questions.length,2);assert.equal(e.questions[0].prompt,'A box contains 20 labels. Choose one.');assert.equal(e.questions[0].options.length,2);assert.equal(e.questions[1].options[1].text,'Yellow');
});
test('format badge above a number belongs to the next item',()=>{
 const e=parseExam(page(['1 Choose a color.','A Blue','B Green',{text:'SLIDE 4 SELECT ALL THAT APPLY',y:200,h:7},{text:'2',y:203,h:10},{text:'Choose the listed colors.',y:220},{text:'A Blue',y:244},{text:'B Green',y:268}]));
 assert.equal(e.questions[0].options[1].text,'Green');assert.equal(e.questions[1].type,'multiple');assert.equal(e.questions[1].prompt,'Choose the listed colors.');
});
for(const stop of ['STOP','Done? Turn the page to check your answers.'])test(`separator prevents choice contamination: ${stop}`,()=>{
 const e=parseExam(page(simple,[stop,'Continue when ready.'],['Answer key','1 B 2 A']));assert.equal(e.questions[1].options[1].text,'Yellow');assert.deepEqual(e.questions[1].answer,['A']);
});
test('larger topic headings across pages do not join choices',()=>{
 const e=parseExam(page(['1. Choose.','A. Blue','B. Green',{text:'Geometry',h:16}],['2. Choose a shape.','A. Square','B. Circle']));assert.equal(e.questions[0].options[1].text,'Green');assert.equal(e.questions[1].prompt,'Choose a shape.');
});
test('repeated count headers do not create columns or join the last option',()=>{
 const e=parseExam(page([{text:'20 Questions',x:520,y:30,w:70},...simple],[{text:'20 Questions',x:520,y:30,w:70},'3 Choose again.','A Purple','B Gray']));assert.equal(e.questions.length,3);assert.deepEqual(e.columnPages,[]);assert.equal(e.questions[1].options[1].text,'Yellow');
});
test('compact table keys allow one space without reading prose as key pairs',()=>{
 const k=parseAnswerKey(['Answer key','1 B 11 C 21 A, D * 31 D','2 B 12 A 22 B 32 C','3 A child carries 4 B labels.']);assert.equal(k.entries.size,9);assert.deepEqual(k.entries.get('21').answer,['A','D']);assert.equal(k.entries.has('4'),false);
});
test('nested numbered examples inside a rationale cannot replace early keys',()=>{
 const k=parseAnswerKey(['Answer key','1 C 2 B','Question 7 | Matrix','Answer: 1:A; 2:B','1. A box contains blue labels.','2. A box contains green labels.']);assert.deepEqual(k.entries.get('1').answer,['C']);assert.deepEqual(k.entries.get('2').answer,['B']);assert.match(k.entries.get('7').rationale,/2\. A box/);
});
test('unreadable supplied keys retain their rationale without becoming usable',()=>{
 const e=parseExam(page(simple,['Answer key','Question 1 - Answer: alpha or beta','A supplied explanation.']));assert.equal(e.questions[0].rationale,'A supplied explanation.');assert.equal(hasSuppliedKey(e.questions[0]),false);
});
test('numeric units require the same explicit requested unit',()=>{
 for(const [prompt,usable] of [['How many mL are needed? Calculate the amount.',true],['How many mg are needed? Calculate the amount.',false],['Calculate using 5 mL in the example.',false]]){
  const e=parseExam(page(['1. '+prompt],['Answer key','1 5 mL']));assert.equal(hasSuppliedKey(e.questions[0]),usable);assert.equal(e.questions[0].numericAnswer,usable?'5':'');
 }
});
test('an explicitly printed case range reaches all its questions and stops at the next case',()=>{
 const e=parseExam(page(['Unfolding case | Q1-Q3','The first observation is blue.','Question 1 | Choose one','Choose.','A. Blue','B. Green','Question 2 | Choose one','Choose again.','A. Blue','B. Green','Chart update 2','A later observation is green.','Question 3 | Choose one','Choose now.','A. Blue','B. Green','Question 4 | Choose one','Choose independently.','A. Blue','B. Green']));
 assert.equal(e.questions[0].context,e.questions[1].context);assert.doesNotMatch(e.questions[0].context,/later/);assert.match(e.questions[2].context,/later/);assert.equal(e.questions[3].context,'');
});
test('raised bubble labels and superscripts retain character order',()=>{
 const p=page(['1 Choose a label.']);p[0].items.push({text:'A First',x:54,y:140,h:10,w:60},{text:'B',x:54,y:161,h:8,w:5},{text:'K',x:70,y:164,h:10,w:7},{text:'+',x:77,y:160,h:8,w:5},{text:'label',x:86,y:164,h:10,w:30});
 const q=parseExam(p).questions[0];assert.deepEqual(q.options.map(o=>o.text),['First','K+ label']);
});
const glyph=(str,x=10,y=100,width=8)=>({str,transform:[10,0,0,10,x,y],width,height:10,fontName:'synthetic'});
test('ActualText uses the authored string and preserves surrounding space geometry',()=>{
 const input=[glyph('A'),{type:'beginMarkedContentProps',actualText:'a'},glyph(' ',18,100,6),glyph('\ue02c',24),glyph(' ',32,100,4),{type:'endMarkedContent'},glyph('label',36,100,25)];
 const out=actualTextItems(input);assert.equal(out.map(i=>i.str).join(''),'A a label');assert.equal(out[2].transform[4],24);assert.equal(out[2].width,8);
});
test('nested ActualText and Unicode replacements are preserved exactly',()=>{
 const out=actualTextItems([{type:'beginMarkedContentProps',actualText:'café'},{type:'beginMarkedContent'},glyph('bad'),{type:'endMarkedContent'},{type:'endMarkedContent'}]);assert.equal(out[0].str,'café');
});
test('unclosed or multiline replacement spans are not guessed',()=>{
 assert.equal(actualTextItems([{type:'beginMarkedContentProps',actualText:'guess'},glyph('original')])[0].str,'original');
 const out=actualTextItems([{type:'beginMarkedContentProps',actualText:'guess'},glyph('first',10,100),glyph('second',10,80),{type:'endMarkedContent'}]);assert.equal(out.map(i=>i.str).join(' '),'first second');
});
test('unresolved private-use glyphs block practice until corrected',()=>{
 const e=parseExam(page(['1. Choose the \ue012 label.','A. Blue','B. Green']));assert.equal(practiceSummary(e).canStart,false);e.questions[0].prompt='Choose the first label.';assert.equal(practiceSummary(e).canStart,true);
});
const bank=['Question 1 | Multiple-response matrix','Mark each applicable column for each number.','Columns A. Odd / B. Positive','1. Three [ A ] [ B ]','2. Two [ A ] [ B ]'];
test('labeled response banks reconstruct exact rows and complete compact keys',()=>{
 const q=parseExam(page(bank,['Answer key','1 1: AB 2: B'])).questions[0];assert.equal(q.type,'matrix');assert.equal(q.matrix.mode,'multiple');assert.deepEqual(q.matrix.rows.map(r=>r.text),['1. Three','2. Two']);assert.deepEqual(q.matrix.columns.map(c=>c.text),['Odd','Positive']);assert.deepEqual(q.matrix.key,{r1:['c1','c2'],r2:['c2']});assert.equal(hasSuppliedKey(q),true);assert.equal(q.keyConfirmed,false);
});
for(const bad of ['1: A','1: A 1: B','1: A 2: C','1: A 2: BB','garbage 1: A 2: B'])test(`incomplete or ambiguous local matrix key rejected: ${bad}`,()=>{
 const q=parseExam(page(bank)).questions[0];assert.equal(matchIndexedMatrixKey(q.matrix,bad,{allowOrdinalColumns:true}),null);
});
test('wrapped printed bank controls remain one row, while missing controls are rejected',()=>{
 const good=[...bank.slice(0,3),'1. Three [ A ] [','B ]','2. Two [ A ] [ B ]'];assert.equal(parseExam(page(good)).questions[0].type,'matrix');
 good[4]='unreadable';assert.equal(parseExam(page(good)).questions[0].type,'unsupported');
});
const binary=['1. Mark whether each value is odd or even.',[{text:'Pairing',x:44,w:70},{text:'Odd',x:300,w:30},{text:'Even',x:430,w:40}],[{text:'A. Three',x:44,w:75},{text:'[ ]',x:327,w:15},{text:'[ ]',x:462,w:15}],[{text:'B. Two',x:44,w:70},{text:'[ ]',x:327,w:15},{text:'[ ]',x:462,w:15}]];
test('binary grids without the word matrix cannot turn into single-choice questions',()=>{
 const q=parseExam(page(binary,['Answer key','1. A=Odd, B=Even (GRID-1)','Each value is classified.'])).questions[0];assert.equal(q.type,'matrix');assert.deepEqual(q.matrix.key,{r1:['c1'],r2:['c2']});assert.equal(q.rationale,'Each value is classified.');assert.equal(q.matrix.mode,'single');
});
test('a visible grid with ambiguous instructions stays blocked',()=>{
 const data=structuredClone(binary);data[0]='1. Consider this table.';const e=parseExam(page(data));assert.equal(e.questions[0].type,'unsupported');assert.equal(practiceSummary(e).canStart,false);
});
test('conflicting binary grid directions stay blocked',()=>{
 const data=structuredClone(binary);data[0]+=' Select all that apply in each row.';assert.equal(parseExam(page(data)).questions[0].type,'unsupported');
});
test('linked condition/action/monitor banks stay unsupported',()=>{
 const e=parseExam(page(['1. Select the condition, two actions, and two parameters to monitor.','Most likely condition - select 1','[ ] First','Immediate actions - select 2','[ ] Second']));assert.equal(e.questions[0].type,'unsupported');
});
test('complete synthetic PDF fixture preserves authored text, choices, keys and explanations',async()=>{
 const {readFile}=await import('node:fs/promises');const pages=JSON.parse(await readFile(new URL('../fixtures/complete-layouts.json',import.meta.url),'utf8'));const e=parseExam(pages);
 assert.equal(e.questions.length,3);assert.deepEqual(e.questions.map(q=>q.type),['single','multiple','single']);assert.equal(e.questions[2].prompt,'Choose the named label. The source label is amber');assert.deepEqual(e.questions.map(q=>q.answer),[['B'],['A','C'],['A']]);assert.equal(practiceSummary(e).supplied,3);assert.ok(e.questions.every(q=>q.sourceStart.page===1&&q.rationale&&!q.keyConfirmed));
});

test('matrix letter keys require printed column labels or a recognized labeled bank',()=>{
 const m={mode:'single',rows:[{id:'r1',text:'1. Item'}],columns:[{id:'c1',text:'Expected'},{id:'c2',text:'Report'}]};
 assert.equal(matchIndexedMatrixKey(m,'1: A'),null);
 assert.deepEqual(matchIndexedMatrixKey(m,'1: Expected'),{r1:['c1']});
 assert.deepEqual(matchIndexedMatrixKey(m,'1: A',{allowOrdinalColumns:true}),{r1:['c1']});
});

for(const line of ['Question 1 Answer:B','1 ANSWER B','Q1 Correct Answer: B'])test(`explicit answer labels retain colon/spacing variants: ${line}`,()=>{
 assert.deepEqual(parseAnswerKey(['Answer key',line]).entries.get('1').answer,['B']);
});
