import {validateSourceGeometry} from './extraction-data.mjs';
import {validateAttemptOrder,attemptQuestions} from './shuffle.mjs';
import {validMatrix,validMatrixResponse,completeMatrix,matrixIssues,matrixMatches} from './matrix.mjs';
import {cropValid,validateRules,validateProfiles} from './review.mjs';
export const TYPES = {single:'Multiple choice',multiple:'Select all that apply',selectN:'Select a number',numeric:'Numeric answer',matrix:'Matrix / grid',unsupported:'Needs manual setup'};
export const uid = () => globalThis.crypto.randomUUID();
export function blankQuestion(number = 1) {
  return {id:uid(),number:String(number),type:'single',prompt:'',context:'',options:[{label:'A',text:''},{label:'B',text:''}],answer:[],numericAnswer:'',tolerance:0,selectCount:2,rationale:'',pages:[],issues:[],reviewed:false,keyConfirmed:false};
}
export function issuesFor(q) {
  const issues=[];
  const visibleText=[q.prompt,q.context,...(q.options||[]).map(o=>o.text),...(q.matrix?.rows||[]).map(r=>r.text),...(q.matrix?.columns||[]).map(c=>c.text)].join(' ');
  if(/[\uE000-\uF8FF\uFFFD]/.test(visibleText))issues.push('Some text could not be read. Compare this question with the source and correct it.');
  if(!q.prompt.trim()) issues.push('Question text is empty.');
  if(q.type==='unsupported') issues.push('Choose a supported format, or leave this question for later.');
  if(q.type==='matrix') issues.push(...matrixIssues(q.matrix));
  if(q.type!=='numeric' && q.type!=='matrix' && q.type!=='unsupported') {
    if(q.options.length<2) issues.push('Add at least two choices.');
    if(q.options.some(o=>!o.text.trim())) issues.push('A choice is empty.');
    if(new Set(q.options.map(o=>o.label)).size!==q.options.length) issues.push('Choice labels are duplicated.');
    if(q.answer.some(a=>!q.options.some(o=>o.label===a))) issues.push('An answer key refers to a missing choice.');
    if(new Set(q.answer).size!==q.answer.length) issues.push('The answer key contains a duplicate choice.');
    if(q.type==='single' && q.answer.length>1) issues.push('Multiple correct choices are set for a single-answer question.');
    if(q.type==='selectN' && (!Number.isInteger(q.selectCount)||q.selectCount<1||q.selectCount>q.options.length)) issues.push('The required selection count is invalid.');
    if(q.type==='selectN' && q.answer.length && q.answer.length!==q.selectCount) issues.push('The answer key does not match the required selection count.');
  }
  if(q.type==='numeric') {
    if(q.numericAnswer!=='' && !isFiniteNumber(q.numericAnswer)) issues.push('The numeric answer is invalid.');
    if(!Number.isFinite(q.tolerance)||q.tolerance<0) issues.push('Tolerance must be a nonnegative number.');
  }
  return issues;
}
export function isFiniteNumber(v) {return typeof v==='number'?Number.isFinite(v):typeof v==='string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v.trim()) && Number.isFinite(Number(v));}
export function hasKey(q) {return q.keyConfirmed && (q.type==='matrix'?completeMatrix(q.matrix,q.matrix?.key):q.type==='numeric'?isFiniteNumber(q.numericAnswer):q.answer.length>0) && issuesFor(q).length===0;}
export function hasSuppliedKey(q){return (q.keyConfirmed||q.keyStatus!=='supplied-unreadable')&&hasKey({...q,keyConfirmed:true});}
export function keyForAttempt(q,attempt){return hasKey(q)||(attempt?.gradingMode==='supplied'&&hasSuppliedKey(q));}
export function allowsPrevious(attempt){return attempt?.allowPrevious!==false;}
export function canNavigateAttempt(attempt,target,total){
  if(!attempt||!Number.isInteger(target)||target<0||target>=total)return false;
  return allowsPrevious(attempt)||target===attempt.position||target===attempt.position+1;
}
// Content readiness is separate from checking or revealing the answer key.
export function practiceIssuesFor(q) {
  return issuesFor({...q,answer:[],numericAnswer:'',tolerance:0,...(q.type==='matrix'?{matrix:{...q.matrix,key:{}}}:{})});
}
export function practiceSummary(exam) {
  const available=[],blocked=[];
  for(const q of exam.questions){const issues=practiceIssuesFor(q);if(issues.length)blocked.push({question:q,issues});else available.push(q);}
  const missingSource=!!exam.sourcePdfSpec&&!exam.source;
  return {available,blocked,missingSource,canStart:available.length>0&&!missingSource,
    supplied:available.filter(hasSuppliedKey).length,confirmed:available.filter(hasKey).length};
}
export function answered(q,v) {return q.type==='matrix'?completeMatrix(q.matrix,v):q.type==='numeric'?isFiniteNumber(v):Array.isArray(v)&&v.length>0;}
export function scoreQuestion(q,v) {
  if(!hasKey(q)) return 'ungraded';
  if(!answered(q,v)) return 'unanswered';
  if(q.type==='matrix') return matrixMatches(q.matrix,v)?'correct':'incorrect';
  if(q.type==='numeric') return Math.abs(Number(v)-Number(q.numericAnswer))<=q.tolerance+Number.EPSILON*Math.max(1,Math.abs(Number(q.numericAnswer)))*4?'correct':'incorrect';
  return v.length===q.answer.length && new Set(v).size===v.length && q.answer.every(a=>v.includes(a))?'correct':'incorrect';
}
export function scoreExam(exam,answers) {
  const questions=attemptQuestions(exam),items=questions.map(q=>({id:q.id,status:scoreQuestion({...q,keyConfirmed:keyForAttempt(q,exam.attempt)},answers[q.id])}));
  const graded=items.filter(x=>x.status!=='ungraded').length;
  const correct=items.filter(x=>x.status==='correct').length;
  const unverified=questions.filter(q=>!hasKey(q)&&keyForAttempt(q,exam.attempt)).length;
  return {items,graded,correct,percent:graded?Math.round(correct/graded*100):null,ungraded:items.length-graded,unverified};
}
export function validateBackup(data) {
  if(data?.format!=='exam-studio'||data.version!==1||!Array.isArray(data.exams)||data.exams.length>100) throw Error('This is not a supported Exam Studio backup.');
  if(data.layoutProfiles!==undefined)validateProfiles(data.layoutProfiles);
  for(const e of data.exams) {
    if(typeof e.title!=='string'||!e.title.trim()||!Array.isArray(e.questions)||e.questions.length>500) throw Error('An exam in this backup is invalid.');
    if(new Set(e.questions.map(q=>q.id)).size!==e.questions.length) throw Error('Duplicate question IDs in backup.');
    for(const q of e.questions) {
      if(typeof q.id!=='string'||!Object.hasOwn(TYPES,q.type)||typeof q.prompt!=='string'||typeof q.rationale!=='string'||typeof q.context!=='string'||!Array.isArray(q.options)||q.options.length>26||!Array.isArray(q.answer)||!Array.isArray(q.pages)||!Array.isArray(q.issues)) throw Error('A question in this backup is invalid.');
      if(q.options.some(o=>typeof o.label!=='string'||typeof o.text!=='string')||q.answer.some(a=>typeof a!=='string')||q.issues.some(a=>typeof a!=='string')||q.pages.some(p=>!Number.isInteger(p)||p<1)) throw Error('Invalid question data in backup.');
      if(!['string','number'].includes(typeof q.numericAnswer)||typeof q.keyConfirmed!=='boolean'||typeof q.reviewed!=='boolean'||!(q.tolerance===null||Number.isFinite(q.tolerance))||!(q.selectCount===null||Number.isInteger(q.selectCount))) throw Error('Invalid answer settings in backup.');
      for(const field of ['keepOptionOrder','matrixRowsIndependent'])if(q[field]!==undefined&&typeof q[field]!=='boolean')throw Error('Invalid question shuffle setting in backup.');
      if((q.type==='matrix'||q.matrix!==undefined)&&!validMatrix(q.matrix))throw Error('Invalid matrix settings in backup.');
      if(q.contextIds!==undefined&&(!Array.isArray(q.contextIds)||q.contextIds.some(id=>typeof id!=='string'||!e.contexts?.some(c=>c.id===id))))throw Error('Invalid shared information reference.');
      if(q.exhibits!==undefined&&(!Array.isArray(q.exhibits)||q.exhibits.length>20||q.exhibits.some(x=>!Number.isInteger(x.page)||x.page<1||x.page>250||typeof x.title!=='string'||!cropValid(x.rect))))throw Error('Invalid exhibit crop in backup.');
      if(q.exhibitCrop!==undefined&&!cropValid(q.exhibitCrop))throw Error('Invalid exhibit crop in backup.');
      for(const key of ['documentId','sectionId','sectionTitle','identity','sourceType','keyStatus','sourceReference','sourceQuestionId','sourcePrompt','matrixImportRule'])if(q[key]!==undefined&&typeof q[key]!=='string')throw Error('Invalid source identity.');
      if(q.exhibitPage!==undefined&&(!Number.isInteger(q.exhibitPage)||q.exhibitPage<1)) throw Error('Invalid exhibit page in backup.');
    }
    if(e.instructions!==undefined&&(typeof e.instructions!=='string'||e.instructions.length>10000))throw Error('Invalid exam instructions.');
    if(e.importFormat!==undefined&&e.importFormat!=='exam-studio-exam')throw Error('Invalid exam file format.');
    if(e.structuredSource!==undefined&&(!e.structuredSource||typeof e.structuredSource.name!=='string'||typeof e.structuredSource.text!=='string'||e.structuredSource.text.length>10*1024*1024))throw Error('Invalid original exam file.');
    if(e.sourcePdfSpec!=null&&(!e.sourcePdfSpec||typeof e.sourcePdfSpec.name!=='string'||(e.sourcePdfSpec.sha256!==undefined&&!/^[a-fA-F0-9]{64}$/.test(e.sourcePdfSpec.sha256))))throw Error('Invalid source PDF reference.');
    if(e.importSettings!==undefined)validateRules(e.importSettings);
    if(e.contexts!==undefined&&(!Array.isArray(e.contexts)||e.contexts.length>100||new Set(e.contexts.map(c=>c.id)).size!==e.contexts.length||e.contexts.some(c=>typeof c.id!=='string'||typeof c.title!=='string'||typeof c.text!=='string')))throw Error('Invalid shared information in backup.');
    if(e.coverage!==undefined&&(!Array.isArray(e.coverage)||e.coverage.length>100000||e.coverage.some(c=>typeof c.id!=='string'||typeof c.text!=='string'||typeof c.role!=='string'||typeof c.reason!=='string'||!Number.isInteger(c.page)||c.page<1||c.page>250||!(c.questionId===null||typeof c.questionId==='string'))))throw Error('Invalid source coverage data.');
    validateSourceGeometry(e);
    for(const s of [e.source,e.keySource].filter(Boolean)) if(typeof s.name!=='string'||typeof s.base64!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(s.base64)) throw Error('Invalid PDF data in backup.');
    const ids=new Set(e.questions.map(q=>q.id)), a=e.attempt;
    if(a!=null) {
      if(a.allowPrevious!==undefined&&typeof a.allowPrevious!=='boolean')throw Error('Invalid saved previous-question setting in backup.');
      if(a.gradingMode!==undefined&&!['confirmed','supplied'].includes(a.gradingMode))throw Error('Invalid saved grading mode in backup.');
      if(!a.answers||typeof a.answers!=='object'||Array.isArray(a.answers)||!Array.isArray(a.flags)||a.flags.some(id=>!ids.has(id))||!Number.isInteger(a.position)||a.position<0||a.position>=e.questions.length||!Number.isFinite(a.startedAt)||(a.finishedAt!==undefined&&!Number.isFinite(a.finishedAt))) throw Error('Invalid saved attempt in backup.');
      validateAttemptOrder(e,a);
      const selectedIds=new Set(attemptQuestions(e).map(q=>q.id));
      if(a.position>=selectedIds.size||a.flags.some(id=>!selectedIds.has(id)))throw Error('Invalid saved attempt selection in backup.');
      for(const [id,value] of Object.entries(a.answers)) {
        const q=e.questions.find(q=>q.id===id);
        if(!q||!selectedIds.has(id)||(q.type==='matrix'?!validMatrixResponse(q.matrix,value):q.type==='numeric'?typeof value!=='string':!Array.isArray(value)||value.some(label=>!q.options.some(o=>o.label===label)))) throw Error('Invalid saved answer in backup.');
      }
    }
    if(e.history!==undefined&&(!Array.isArray(e.history)||e.history.length>20||e.history.some(h=>!Number.isFinite(h.finishedAt)||!Number.isInteger(h.correct)||!Number.isInteger(h.graded)||h.correct<0||h.graded<h.correct||!(h.percent===null||Number.isFinite(h.percent)&&h.percent>=0&&h.percent<=100)))) throw Error('Invalid score history in backup.');
    if(e.history?.some(h=>h.unverified!==undefined&&(!Number.isInteger(h.unverified)||h.unverified<0||h.unverified>h.graded)))throw Error('Invalid unverified score history in backup.');
  }
  return data;
}
