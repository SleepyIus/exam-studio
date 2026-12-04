import test from 'node:test';import assert from 'node:assert/strict';
import {recognizeMatrix,matchIndexedMatrixKey} from '../dist/matrix-import.mjs';
import {circlePath} from '../dist/empty-control.mjs';import {drawingEvidence} from '../dist/pdf-evidence.mjs';
function table(header='Finding / action',mode='Select all that apply in each row.'){
 const contents=[[header,'A. First wrapped heading','B. Second heading'],['1. First item','[ ]','[ ]'],['2. Second item','[ ]','[ ]']];
 const cells=contents.flatMap((row,r)=>row.map((text,c)=>({row:r,column:c,box:[c*100,100+r*30,100,30],text,marked:false,sourceIds:['r'+r+'c'+c]})));
 const q={id:'q',sourceType:'Matrix',type:'unsupported',prompt:'Classify each item.'};
 const coverage=[{questionId:'q',role:'question',text:'Question 1 | Matrix',sourceIds:['h'],page:1},{questionId:'q',role:'question',text:q.prompt,sourceIds:['p'],page:1},...cells.map(c=>({questionId:'q',role:'question',text:c.text,sourceIds:[...c.sourceIds],tableId:'t',page:1})),{questionId:'q',role:'question',text:mode,sourceIds:['mode'],page:1}];
 const pages=[{page:1,items:[],tables:[{id:'t',rows:3,columns:3,cells,reliable:true}]}];return {q,coverage,pages};
}
test('vector matrices retain wrapped headings and read explicit instructions after their rows',()=>{
 for(const heading of ['Finding / action','Finding / statement','Finding / proposed plan','Measurement']){const t=table(heading);const r=recognizeMatrix(t.q,t.coverage,t.pages);assert.equal(r.matrix.mode,'multiple');assert.equal(r.matrix.columns[0].text,'A. First wrapped heading');assert.equal(r.matrix.rows.length,2);assert.doesNotMatch(r.prompt,/First item|wrapped heading/);}
});
test('one-column and one-or-more-columns wording defines different row modes',()=>{
 for(const [text,mode]of [['One column per row.','single'],['One or more columns may be selected in each row.','multiple']]){const t=table('Finding / action',text);assert.equal(recognizeMatrix(t.q,t.coverage,t.pages).matrix.mode,mode);}
});
test('new matrix headings never bypass conflicting modes or populated cells',()=>{
 const t=table('Measurement','One column per row. Select all that apply in each row.');assert.ok(recognizeMatrix(t.q,t.coverage,t.pages).reason);
 t.coverage.at(-1).text='One column per row.';t.pages[0].tables[0].cells[4].marked=true;assert.match(recognizeMatrix(t.q,t.coverage,t.pages).reason,/mark/);
});
test('unknown headings and tables crossing question boundaries remain unresolved',()=>{
 const t=table('Mystery');assert.ok(recognizeMatrix(t.q,t.coverage,t.pages).reason);t.pages[0].tables[0].cells[0].text='Finding';t.pages[0].tables[0].cells[1].sourceIds.push('unrelated');assert.match(recognizeMatrix(t.q,t.coverage,t.pages).reason,/boundaries/);
});
test('compact row-letter keys remain scoped and require every row once',()=>{
 const t=table('Measurement','One column per row.'),m=recognizeMatrix(t.q,t.coverage,t.pages).matrix;
 assert.deepEqual(matchIndexedMatrixKey(m,'1A, 2B | Reasoning task: Compare'),{r1:['c1'],r2:['c2']});
 for(const text of ['1A','1A, 1B','1A, 2Z','1A, 2B, 3A'])assert.equal(matchIndexedMatrixKey(m,text),null);
});
test('printed Requires prefix can be omitted only for one unique matching column',()=>{
 const matrix={mode:'single',rows:[{id:'r1',text:'A. One'}],columns:[{id:'c1',text:'Expected'},{id:'c2',text:'Requires follow-up'}]};assert.deepEqual(matchIndexedMatrixKey(matrix,'A=Follow-up'),{r1:['c2']});matrix.columns.push({id:'c3',text:'Requires Follow-up'});assert.equal(matchIndexedMatrixKey(matrix,'A=Follow-up'),null);
});
const circle=()=>[0,14,10,2,14,12.209139,12.209139,14,10,14,2,7.790861,14,6,12.209139,6,10,2,6,7.790861,7.790861,6,10,6,2,12.209139,6,14,7.790861,14,10,4];
test('only a full four-quarter cubic circle qualifies as an empty control path',()=>{
 assert.equal(circlePath(circle()),true);const changed=circle();changed[4]=12;assert.equal(circlePath(changed),false);assert.equal(circlePath(circle().slice(0,-8)),false);assert.equal(circlePath([...circle(),0,1,1]),false);
});
test('filled circle, dashed circle and arbitrary curves remain possible response marks',()=>{
 const OPS={constructPath:1,stroke:2,fill:3,setDash:4},page={page:1,readingTransform:[1,0,0,1,0,0],viewportTransform:[1,0,0,1,0,0]};
 const build=(paint,dashed=false)=>drawingEvidence({fnArray:dashed?[4,1]:[1],argsArray:[...(dashed?[[[2,2],0]]:[]),[paint,[circle()],[6,6,14,14]]]},OPS,page);
 assert.equal(build(2).marks[0].emptyControl,true);assert.equal(build(3).marks[0].emptyControl,undefined);assert.equal(build(2,true).marks[0].emptyControl,undefined);
});
