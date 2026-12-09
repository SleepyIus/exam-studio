import {isGrouped} from './response-groups.mjs';
// Pure review operations: no network, models, evaluation code or private sample data.
export function validateRules(input={}){
 const rules={columns:input.columns||'auto',numberingStyle:input.numberingStyle||'auto',ignoreLines:input.ignoreLines||[]};
 if(!['auto','single'].includes(rules.columns)||!['auto','word','slash','numbered','plain'].includes(rules.numberingStyle))throw Error('Choose a supported layout rule.');
 for(const field of ['questionStartPage','questionEndPage','keyStartPage']){
  const v=input[field];if(v!==undefined&&v!==null&&v!==''){if(!Number.isInteger(Number(v))||Number(v)<1||Number(v)>250)throw Error('Page numbers must be between 1 and 250.');rules[field]=Number(v);}
 }
 if(rules.questionStartPage&&rules.questionEndPage&&rules.questionStartPage>rules.questionEndPage)throw Error('The last question page must follow the first.');
 if(rules.keyStartPage&&rules.questionEndPage&&rules.keyStartPage<=rules.questionEndPage)throw Error('For a separate trailing key, its first page must follow the last question page.');
 if(!Array.isArray(rules.ignoreLines)||rules.ignoreLines.length>50||rules.ignoreLines.some(x=>typeof x!=='string'||x.length>300))throw Error('Use at most 50 short, exact text lines to exclude.');
 rules.ignoreLines=rules.ignoreLines.map(x=>x.trim()).filter(Boolean);return rules;
}
export function validateProfiles(profiles){
 if(!Array.isArray(profiles)||profiles.length>40)throw Error('Too many saved layout rules.');
 return profiles.map(p=>{if(typeof p.id!=='string'||typeof p.name!=='string'||!p.name.trim()||p.name.length>80)throw Error('Invalid saved layout name.');return {id:p.id,name:p.name,rules:validateRules(p.rules)};});
}
export function textCorrections(exam,find,replacement,fields=['options']){
 if(typeof find!=='string'||!find||find.length>1000||typeof replacement!=='string'||replacement.length>2000)throw Error('Enter a short exact text fragment to replace.');
 const allowed=new Set(['prompt','options','context','rationale']);if(!fields.length||fields.some(f=>!allowed.has(f)))throw Error('Choose a text field.');
 const changes=[];
 for(const q of exam.questions)for(const field of fields){
  const parts=field==='options'?(isGrouped(q)?q.groups.flatMap(g=>g.choices.map((c,index)=>({value:c.text,index,groupId:g.id}))):q.options.map((o,index)=>({value:o.text,index}))):[{value:q[field]||'',index:null}];
  for(const part of parts)if(part.value.includes(find))changes.push({questionId:q.id,number:q.number,field,index:part.index,...(part.groupId?{groupId:part.groupId}:{}),before:part.value,after:part.value.split(find).join(replacement)});
 }return changes;
}
export function applyTextCorrections(exam,changes){
 for(const c of changes){const q=exam.questions.find(q=>q.id===c.questionId);if(!q)throw Error('A question changed. Preview corrections again.');const before=c.field==='options'?(c.groupId?q.groups?.find(g=>g.id===c.groupId)?.choices[c.index]?.text:q.options[c.index]?.text):q[c.field];if(before!==c.before)throw Error('The text changed. Preview corrections again.');}
 for(const c of changes){const q=exam.questions.find(q=>q.id===c.questionId);if(c.field==='options')(c.groupId?q.groups.find(g=>g.id===c.groupId).choices[c.index]:q.options[c.index]).text=c.after;else q[c.field]=c.after;q.reviewed=false;q.keyConfirmed=false;q.matrixRowsIndependent=false;}
 if(changes.length)exam.attempt=null;
}
export function reviewSnapshot(exam){return structuredClone(Object.fromEntries(['extraction','questions','instructions','warnings','unassigned','coverage','coverageCounts','importSettings','contexts','attempt','parserVersion','pageCount','coverageReviewed'].map(k=>[k,exam[k]])));}
export function restoreReviewSnapshot(exam,snapshot){Object.assign(exam,structuredClone(snapshot));}
export function cropValid(rect){return Array.isArray(rect)&&rect.length===4&&rect.every(Number.isFinite)&&rect[0]>=0&&rect[1]>=0&&rect[2]>=.01&&rect[3]>=.01&&rect[0]+rect[2]<=1.000001&&rect[1]+rect[3]<=1.000001;}
export function exhibitsFor(q){return q.exhibits|| (q.exhibitPage?[{page:q.exhibitPage,title:'Source exhibit',rect:q.exhibitCrop||[0,0,1,1]}]:[]);}
export function contextsFor(exam,q){return (exam.contexts||[]).filter(c=>(q.contextIds||[]).includes(c.id));}
export function linkContext(exam,context,questionIds){
 if(!questionIds.length||questionIds.some(id=>!exam.questions.some(q=>q.id===id)))throw Error('Select existing questions for the shared information.');
 exam.contexts??=[];const existing=exam.contexts.find(c=>c.id===context.id);if(existing)Object.assign(existing,context);else exam.contexts.push(context);
 for(const q of exam.questions)if(questionIds.includes(q.id)||(q.contextIds||[]).includes(context.id)){q.contextIds=[...new Set([...(q.contextIds||[]),context.id])];q.reviewed=false;q.keyConfirmed=false;q.matrixRowsIndependent=false;}
 exam.attempt=null;
}
export function coverageFor(exam){
 const ids=new Set(exam.questions.map(q=>q.id));return (exam.coverage||[]).map(c=>c.questionId&&!ids.has(c.questionId)?{...c,role:'unassigned',reason:'The associated question was removed. Reassign or acknowledge this block.'}:c);
}
export function measureImport(questions,reference){
 // Reference contains synthetic expected fields; no correctness is inferred from counts.
 let missing=0,extra=0;const fields={prompt:0,options:0,type:0,answer:0,rationale:0};
 for(const ref of reference){const candidates=questions.filter(q=>q.number===ref.number&&(ref.sectionId===undefined||q.sectionId===ref.sectionId));if(candidates.length!==1){missing++;continue;}for(const key of Object.keys(fields))if(Object.hasOwn(ref,key)&&JSON.stringify(candidates[0][key])!==JSON.stringify(ref[key]))fields[key]++;}
 extra=questions.filter(q=>!reference.some(r=>r.number===q.number&&(r.sectionId===undefined||r.sectionId===q.sectionId))).length;
 return {expected:reference.length,detected:questions.length,missingOrAmbiguous:missing,extra,fieldMismatches:fields};
}
