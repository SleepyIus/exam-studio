import test from 'node:test';
import assert from 'node:assert/strict';
import {blankQuestion,scoreQuestion,scoreExam,validateBackup} from '../dist/core.mjs';
import {choiceShuffleBlock,matrixShuffleBlock,shufflePlan,createAttempt,displayChoices,displayMatrixRows,sourceLabelMap,validateAttemptOrder} from '../dist/shuffle.mjs';
import {toBackup} from '../dist/storage.mjs';
import {textCorrections,applyTextCorrections,linkContext} from '../dist/review.mjs';
const choice=(type='single')=>({...blankQuestion(),prompt:'Choose the requested shapes.',type,options:['Circle','Triangle','Square','Pentagon'].map((text,i)=>({label:String.fromCharCode(65+i),text})),answer:type==='single'?['C']:['A','C'],keyConfirmed:true,reviewed:true});
const matrix=(mode='single')=>({...blankQuestion(),type:'matrix',prompt:'Classify each number.',options:[],matrixRowsIndependent:true,matrix:{mode,rows:[{id:'two',text:'2'},{id:'three',text:'3'},{id:'four',text:'4'}],columns:[{id:'even',text:'Even'},{id:'positive',text:'Positive'},{id:'odd',text:'Odd'}],key:mode==='single'?{two:['even'],three:['odd'],four:['even']}:{two:['positive','even'],three:['positive','odd'],four:['positive','even']}},keyConfirmed:true,reviewed:true});
const exam=(questions=[choice()])=>({id:'exam',title:'Synthetic shuffle checks',questions});
const backup=e=>JSON.parse(JSON.stringify(toBackup([e])));
const settings={choices:true,matrixRows:true};
for(const type of ['single','multiple','selectN'])test(`${type}: all 24 permutations preserve answers and source content`,()=>{
 const q=choice(type),e=exam([q]),original=JSON.stringify(e),orders=new Set();
 for(let a=0;a<4;a++)for(let b=0;b<3;b++)for(let c=0;c<2;c++){
  const draws=[(a+.1)/4,(b+.1)/3,(c+.1)/2];
  const attempt=createAttempt(e,settings,()=>draws.shift(),100);
  const displayed=displayChoices(q,attempt);orders.add(displayed.map(o=>o.label).join(''));
  assert.deepEqual(displayed.map(o=>o.displayLabel),['A','B','C','D']);
  const chosen=displayed.filter(o=>['Square',...(type==='single'?[]:['Circle'])].includes(o.text)).map(o=>o.label);
  assert.equal(scoreQuestion(q,chosen),'correct');
  assert.equal(scoreQuestion(q,[displayed.find(o=>o.text==='Triangle').label]),'incorrect');
  validateAttemptOrder(e,attempt);assert.equal(JSON.stringify(e),original);
 }
 assert.equal(orders.size,24);
});
test('default setup creates a source-order attempt without changing earlier attempts',()=>{
 const e=exam();e.attempt={answers:{[e.questions[0].id]:['B']},flags:[],position:0,startedAt:1};
 const before=structuredClone(e.attempt),a=createAttempt(e,{},()=>0,2);
 assert.deepEqual(a.choiceOrder,{});assert.equal(a.shuffle.choices,false);assert.equal(a.shuffle.matrixRows,false);
 assert.deepEqual(e.attempt,before);assert.deepEqual(displayChoices(e.questions[0],a).map(o=>o.label),['A','B','C','D']);
});
test('unkeyed and unconfirmed questions may shuffle but never become graded',()=>{
 for(const change of [q=>q.answer=[],q=>q.keyConfirmed=false]){const q=choice();change(q);const a=createAttempt(exam([q]),settings,()=>0);assert.ok(a.choiceOrder[q.id]);assert.equal(scoreQuestion(q,['C']),'ungraded');}
});
for(const phrase of ['All of the above','None of the below','Both A and C','A and C','Options A and C only','Use option B.','Use OPTION B.','Use choice 2.','The second option','The previous answer'])test(`keeps dependent wording fixed: ${phrase}`,()=>{
 const q=choice();q.options[3].text=phrase;assert.ok(choiceShuffleBlock(q));assert.deepEqual(createAttempt(exam([q]),settings).choiceOrder,{});
});
test('scans prompt, supporting text, exam instructions and linked context for dependencies',()=>{
 for(const where of ['prompt','context','instructions','shared']){const q=choice(),e=exam([q]);if(where==='instructions')e.instructions='Refer to option A.';else if(where==='shared'){q.contextIds=['shared'];e.contexts=[{id:'shared',title:'Context',text:'Refer to option A.'}];}else q[where]='Refer to option A.';assert.ok(choiceShuffleBlock(q,e));}
});
test('rationale label references do not block shuffle and have an explicit source mapping',()=>{
 const q=choice();q.rationale='C is correct because it names a square.';const a=createAttempt(exam([q]),settings,()=>0);
 assert.deepEqual(displayChoices(q,a).map(o=>o.label),['B','C','D','A']);assert.equal(displayChoices(q,a).find(o=>o.label==='C').displayLabel,'B');
 assert.match(sourceLabelMap(q,a),/source C = attempt B/);assert.equal(q.rationale,'C is correct because it names a square.');
});
test('common scales, ranges, manual locks and attached exhibits retain source order',()=>{
 for(const texts of [['Never','Sometimes','Always'],['Mild','Moderate','Severe'],['Yes','No'],['0–10 days','11–20 days']]){const q=choice();q.options=texts.map((text,i)=>({label:String.fromCharCode(65+i),text}));assert.match(choiceShuffleBlock(q),/scale|ranges/);}
 for(const change of [q=>q.keepOptionOrder=true,q=>q.exhibitPage=1,q=>q.exhibits=[{page:1,title:'Labeled exhibit',rect:[0,0,1,1]}]]){const q=choice();change(q);assert.ok(choiceShuffleBlock(q));}
});
test('ordinary words and numeric answer choices are not mistaken for ordering instructions',()=>{
 const q=choice();q.prompt='Give an answer a reader can verify.';assert.equal(choiceShuffleBlock(q),'');q.options=['1','3','5'].map((text,i)=>({label:String.fromCharCode(65+i),text}));assert.equal(choiceShuffleBlock(q),'');
});
for(const mode of ['single','multiple'])test(`matrix ${mode}: row shuffle preserves columns, row keys and exact scoring`,()=>{
 const q=matrix(mode),e=exam([q]),before=structuredClone(q),a=createAttempt(e,settings,()=>0);
 assert.deepEqual(displayMatrixRows(q,a).map(r=>r.id),['three','four','two']);assert.deepEqual(q,before);
 const response=Object.fromEntries(displayMatrixRows(q,a).map(r=>[r.id,[...q.matrix.key[r.id]].reverse()]));
 assert.equal(scoreQuestion(q,response),'correct');delete response.two;assert.equal(scoreQuestion(q,response),'unanswered');
 assert.deepEqual(q.matrix.columns.map(c=>c.id),['even','positive','odd']);assert.deepEqual(a.choiceOrder,{});
});
test('matrices require explicit independence and still block detected sequences',()=>{
 const q=matrix();delete q.matrixRowsIndependent;assert.match(matrixShuffleBlock(q),/confirmed independent/);assert.deepEqual(createAttempt(exam([q]),settings).matrixRowOrder,{});
 q.matrixRowsIndependent=true;q.prompt='Put these events in chronological order.';assert.match(matrixShuffleBlock(q),/sequence/);assert.deepEqual(createAttempt(exam([q]),settings).matrixRowOrder,{});
});
test('shuffle toggles operate independently and never change question/case order',()=>{
 const q=choice(),m=matrix(),n={...choice(),type:'numeric',numericAnswer:'2'},e=exam([q,n,m]);q.contextIds=['stage1'];m.contextIds=['stage2'];e.contexts=[{id:'stage1',title:'First',text:'First stage.'},{id:'stage2',title:'Later',text:'Later stage.'}];
 const before=structuredClone(e),a=createAttempt(e,{choices:true},()=>0),b=createAttempt(e,{matrixRows:true},()=>0);
 assert.deepEqual(Object.keys(a.choiceOrder),[q.id]);assert.deepEqual(a.matrixRowOrder,{});assert.deepEqual(b.choiceOrder,{});assert.deepEqual(Object.keys(b.matrixRowOrder),[m.id]);assert.deepEqual(e,before);
 assert.equal(shufflePlan(e,settings).unchanged,1);
});
test('reload/backup keeps exact permutations, responses, flags, and result scores',()=>{
 const e=exam([choice('multiple'),matrix('multiple')]);e.attempt=createAttempt(e,settings,()=>0,123);
 e.attempt.answers={[e.questions[0].id]:['C','A'],[e.questions[1].id]:{two:['positive','even'],three:['positive','odd'],four:['positive','even']}};
 e.attempt.flags=[e.questions[1].id];e.attempt.position=1;e.attempt.finishedAt=456;
 const b=backup(e);validateBackup(b);const restored=b.exams[0];assert.deepEqual(restored,{...e,source:null,keySource:null});
 assert.equal(scoreExam(restored,restored.attempt.answers).correct,2);
 for(const q of restored.questions){assert.deepEqual(q.type==='matrix'?displayMatrixRows(q,restored.attempt):displayChoices(q,restored.attempt),q.type==='matrix'?displayMatrixRows(q,e.attempt):displayChoices(q,e.attempt));}
});
test('legacy attempts and backups remain in original order',()=>{
 const q=choice(),m=matrix(),e=exam([q,m]);delete m.matrixRowsIndependent;
 e.attempt={answers:{[q.id]:['C']},flags:[],position:0,startedAt:100};validateBackup(backup(e));
 assert.deepEqual(displayChoices(q,e.attempt).map(o=>o.label),['A','B','C','D']);assert.deepEqual(displayMatrixRows(m,e.attempt),m.matrix.rows);
});
test('retakes use independent orders without overwriting the previous attempt',()=>{
 const e=exam([choice(),matrix()]),first=createAttempt(e,settings,()=>0,1),copy=structuredClone(first),next=createAttempt(e,settings,()=>.99,2);
 assert.notDeepEqual(next.choiceOrder,first.choiceOrder);assert.notDeepEqual(next.matrixRowOrder,first.matrixRowOrder);assert.deepEqual(first,copy);
});
for(const [name,mutate] of [
 ['missing choice',a=>a.choiceOrder[Object.keys(a.choiceOrder)[0]].pop()],
 ['duplicate choice',a=>a.choiceOrder[Object.keys(a.choiceOrder)[0]]=['A','A','C','D']],
 ['foreign choice',a=>a.choiceOrder[Object.keys(a.choiceOrder)[0]][0]='Z'],
 ['foreign question',a=>a.choiceOrder.unknown=['A','B']],
 ['missing map',a=>delete a.choiceOrder],
 ['missing settings',a=>delete a.shuffle],
 ['wrong version',a=>a.shuffle.version=2],
 ['wrong toggle',a=>a.shuffle.choices='yes'],
 ['disabled shuffle with orders',a=>a.shuffle.choices=false],
 ['missing row',a=>a.matrixRowOrder[Object.keys(a.matrixRowOrder)[0]].pop()],
 ['duplicate row',a=>a.matrixRowOrder[Object.keys(a.matrixRowOrder)[0]]=['two','two','four']],
 ['foreign row',a=>a.matrixRowOrder[Object.keys(a.matrixRowOrder)[0]][0]='missing'],
 ['array map',a=>a.choiceOrder=[]],
 ['missing eligible order',a=>a.choiceOrder={}]
])test(`rejects malformed saved shuffle: ${name}`,()=>{const e=exam([choice(),matrix()]);e.attempt=createAttempt(e,settings,()=>0);mutate(e.attempt);assert.throws(()=>validateBackup(backup(e)),/shuffle/);});
test('backup rejects invalid per-question shuffle flags',()=>{for(const field of ['keepOptionOrder','matrixRowsIndependent']){const q=choice();q[field]='true';assert.throws(()=>validateBackup(backup(exam([q]))),/shuffle/);}});
test('bulk content edits and shared information edits clear matrix independence',()=>{
 const q=matrix(),e=exam([q]);const changes=textCorrections(e,'number','value',['prompt']);applyTextCorrections(e,changes);assert.equal(q.matrixRowsIndependent,false);
 q.matrixRowsIndependent=true;linkContext(e,{id:'shared',title:'Case',text:'Changed context.'},[q.id]);assert.equal(q.matrixRowsIndependent,false);
});

test('synthetic browser fixture validates and gives the intended shuffle eligibility',async()=>{
 const {readFile}=await import('node:fs/promises');const {examFromFile}=await import('../dist/exam-file.mjs');
 const e=examFromFile(JSON.parse(await readFile(new URL('../fixtures/shuffle-workflow.exam.json',import.meta.url))));
 let plan=shufflePlan(e,settings);assert.equal(plan.choices.length,5);assert.equal(plan.matrices.length,0);
 e.questions[4].matrixRowsIndependent=true;e.questions[5].matrixRowsIndependent=true;e.questions[8].keepOptionOrder=true;
 plan=shufflePlan(e,settings);assert.equal(plan.choices.length,4);assert.equal(plan.matrices.length,2);assert.equal(plan.unchanged,3);
});
test('all 26 supported choice labels remain unique after relabeling',()=>{
 const q=choice();q.options=Array.from({length:26},(_,i)=>({label:String.fromCharCode(65+i),text:'Item '+(i+1)}));q.answer=['Z'];
 const a=createAttempt(exam([q]),settings,()=>0);const shown=displayChoices(q,a);assert.equal(new Set(shown.map(o=>o.displayLabel)).size,26);assert.equal(shown.at(-1).displayLabel,'Z');assert.equal(scoreQuestion(q,[shown.find(o=>o.text==='Item 26').label]),'correct');
});
test('a one-row matrix stays fixed even when independence is confirmed',()=>{const q=matrix();q.matrix.rows=q.matrix.rows.slice(0,1);assert.match(matrixShuffleBlock(q),/Fewer than two/);});
