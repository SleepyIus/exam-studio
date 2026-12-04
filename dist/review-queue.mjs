import {issuesFor} from './core.mjs';
import {coverageFor} from './review.mjs';
export function reviewQueue(exam){
 const queue=[];
 exam.questions.forEach((q,index)=>{
  const errors=issuesFor(q);
  if(errors.length)queue.push({id:q.id,kind:'question',index,page:q.pages[0]||1,priority:0,label:`Question ${q.number}: ${errors[0]}`});
  else if(!q.reviewed)queue.push({id:q.id,kind:'question',index,page:q.pages[0]||1,priority:q.issues.length?1:2,label:`Question ${q.number}: ${q.issues[0]||'Optional: check this question and its supplied key.'}`});
 });
 if(exam.parserVersion>=2&&!exam.coverageReviewed){
  for(const c of coverageFor(exam).filter(c=>c.role==='unassigned'))queue.push({id:c.id,kind:'block',page:c.page,priority:1,label:`Page ${c.page}: unassigned text — ${c.text.slice(0,90)}`});
  queue.push({id:'source-coverage',kind:'coverage',priority:3,label:'Confirm source coverage after checking all pages.'});
 }
 return queue.sort((a,b)=>a.priority-b.priority);
}
// Geometry is optional in older backups; never invent an exact source location.
export function sourceBoxes(exam,questionId,blockId,page){
 return coverageFor(exam).filter(c=>c.page===page&&(blockId?c.id===blockId:c.questionId===questionId)&&[c.x,c.y,c.w,c.h].every(Number.isFinite)&&c.w>0&&c.h>0).map(c=>c.displayBox?{x:c.displayBox[0],y:c.displayBox[1],w:c.displayBox[2],h:c.displayBox[3]}:{x:c.x,y:Math.max(0,c.y-c.h),w:c.w,h:c.h*1.35});
}
