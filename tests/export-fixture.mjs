import {blankQuestion} from '../dist/core.mjs';
import {createAttempt} from '../dist/shuffle.mjs';
import {captureAttemptContent} from '../dist/attempt-report.mjs';

// Deliberately non-clinical. Covers each supported response shape without using
// any of the user's practice documents or answers.
export function exportFixture() {
  const basic=type=>({...blankQuestion(),type,prompt:'Choose the requested shape.',options:['Circle','Square','Triangle','Star'].map((text,i)=>({label:String.fromCharCode(65+i),text})),answer:['B'],rationale:'Source B is a square.',pages:[1],keyConfirmed:false});
  const questions=['single','multiple','selectN','numeric','matrix','linked','bowtie','cloze','ordering','highlight','fields'].map(basic);
  questions.forEach((q,i)=>{q.id='q'+(i+1);q.number=String(i+1);});
  questions[1].answer=['A','C'];questions[2].answer=['A','B'];questions[2].selectCount=2;
  Object.assign(questions[3],{options:[],answer:[],prompt:'Enter the value 2.5.',numericAnswer:'2.5',tolerance:.01});
  Object.assign(questions[4],{prompt:'Classify each number.',options:[],answer:[],matrixRowsIndependent:true,matrix:{mode:'single',rows:[{id:'r1',text:'2'},{id:'r2',text:'3'}],columns:[{id:'even',text:'Even'},{id:'odd',text:'Odd'}],key:{r1:['even'],r2:['odd']}}});
  for(const [i,count] of [[5,2],[6,3],[7,2]])Object.assign(questions[i],{prompt:i===7?'The first shape is [blank 1] and the second is [blank 2].':'Choose a shape for each group.',options:[],answer:[],groups:Array.from({length:count},(_,j)=>({id:'g'+j,prompt:'Group '+(j+1),mode:'single',choices:[{id:'circle',label:'A',text:'Circle'},{id:'square',label:'B',text:'Square'}]})),groupKey:Object.fromEntries(Array.from({length:count},(_,j)=>['g'+j,['square']]))});
  questions[8].prompt='Put the shapes in the supplied order.';questions[8].answer=['C','A','D','B'];
  questions[9].prompt='Highlight two requested shapes.';questions[9].selectCount=2;questions[9].answer=['A','D'];
  Object.assign(questions[10],{prompt:'Enter the date and count.',options:[],answer:[],fields:[{id:'count',label:'Count',kind:'integer',unit:'items'},{id:'date',label:'Date',kind:'date',unit:''}],fieldKey:{count:'4',date:'12/04/2026'}});
  const exam={id:'synthetic-export',title:'Answered export checks',questions,contexts:[{id:'shared',title:'Shared shape information',text:'Use the shapes supplied for this stage.'}],history:[],instructions:'Synthetic practice. μg, m², ±, ≥, ≤, → and SpO₂ are symbol checks.'};
  questions[0].contextIds=['shared'];questions[0].context='Stage one only.';
  const attempt=exam.attempt={...createAttempt(exam,{choices:true,matrixRows:true},()=>0,1000),gradingMode:'supplied',finishedAt:2000};
  attempt.answers=Object.fromEntries(questions.map(q=>[q.id,q.type==='numeric'?'2.5':q.type==='matrix'?q.matrix.key:q.type==='fields'?q.fieldKey:q.groups?q.groupKey:q.answer]));
  attempt.answers=structuredClone(attempt.answers);attempt.flags=[questions[0].id];attempt.contentSnapshot=captureAttemptContent(exam);
  return exam;
}
