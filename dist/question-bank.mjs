import {locationOf,locationArchived,sameLocation} from './workspace.mjs';
const normalize = s => String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
export const questionRef=(examId,questionId)=>JSON.stringify([examId,questionId]);
export function bankRows(exams,workspace,{otherBlocks=false,archived=false,sourceId='',query=''}={}){
 const rows=[];
 for(const exam of exams){
  if(exam.custom||sourceId&&exam.id!==sourceId)continue;
  if(!otherBlocks&&!sameLocation(locationOf(exam),workspace.active))continue;
  const sourceArchived=!!exam.archived||locationArchived(workspace,locationOf(exam));
  if(!archived&&sourceArchived)continue;
  if(query&&!exam.title.toLowerCase().includes(query.toLowerCase()))continue;
  for(const question of exam.questions){if(!archived&&question.bankArchived)continue;rows.push({ref:questionRef(exam.id,question.id),exam,question,archived:sourceArchived||!!question.bankArchived});}
 }
 return rows;
}
// A matching signature is only a duplicate candidate, never permission to merge.
export function duplicateCandidates(rows){
 const byText=new Map();
 for(const row of rows){const q=row.question,key=JSON.stringify([normalize(q.prompt),q.type,q.options.map(o=>normalize(o.text)),q.matrix?.rows.map(r=>normalize(r.text)),q.groups?.map(g=>g.choices.map(c=>normalize(c.text)))]);const list=byText.get(key)||[];list.push(row.ref);byText.set(key,list);}
 return new Set([...byText.values()].filter(v=>v.length>1).flat());
}
// Keep explicit case ranges, shared information, repeated case introductions and
// numbered case stages together. This only groups; it never moves context to an
// earlier question or synthesizes missing case information.
export function questionUnits(exam){
 const qs=exam.questions,parent=qs.map((_,i)=>i),root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));
 const join=(a,b)=>{parent[root(b)]=root(a);},links=new Map();
 let stage=null;
 for(let i=0;i<qs.length;i++){
  const q=qs[i],scope=q.origin?.bundleId||q.documentId||exam.id,section=q.sectionId||'',keys=[];
  for(const id of q.contextIds||[])keys.push('context:'+id);
  if(q.bankGroup)keys.push('manual:'+q.bankGroup);
  const text=(q.context||'')+'\n'+q.prompt;
  for(const m of text.matchAll(/\b(?:case(?: study| scenario)?\s+([A-Z]|\d+))(?=\s*(?:[|/:·–—-]|$))/gim))keys.push('case:'+m[1].toLowerCase());
  if(q.context.trim())keys.push('intro:'+normalize(q.context).slice(0,160));
  for(const m of text.matchAll(/\bQ(?:uestions?\s*)?(\d+)\s*[-–]\s*Q?(\d+)\b/gi)){
   const from=Number(m[1]),to=Number(m[2]);if(to>=from&&to-from<100)for(let j=0;j<qs.length;j++)if((qs[j].sectionId||'')===section&&(qs[j].origin?.bundleId||qs[j].documentId||exam.id)===scope&&Number(qs[j].number)>=from&&Number(qs[j].number)<=to)join(i,j);
  }
  for(const m of text.matchAll(/\b(?:previous question|question\s+(\d+))\b/gi)){
   if(!m[1]&&i>0&&(qs[i-1].sectionId||'')===section&&(qs[i-1].origin?.bundleId||qs[i-1].documentId||exam.id)===scope)join(i,i-1);
   else if(m[1]){const found=qs.map((v,j)=>({v,j})).filter(({v})=>v.number===m[1]&&(v.sectionId||'')===section&&(v.origin?.bundleId||v.documentId||exam.id)===scope);if(found.length===1)join(i,found[0].j);}
  }
  const step=text.match(/CASE UPDATE\s*[•|:]?\s*(\d+)\s+OF\s+(\d+)/i);
  if(step){const n=Number(step[1]),count=Number(step[2]);if(n===1)stage={first:i,next:2,count,scope};else if(stage&&stage.scope===scope&&stage.next===n&&stage.count===count){join(stage.first,i);stage.next++;}else stage=null;if(n===count)stage=null;}else stage=null;
  for(const key of keys){const full=scope+'\n'+section+'\n'+key;if(links.has(full))join(i,links.get(full));else links.set(full,i);}
 }
 const groups=new Map();for(let i=0;i<qs.length;i++){const key=root(i),g=groups.get(key)||[];g.push(qs[i]);groups.set(key,g);}
 return [...groups.values()].sort((a,b)=>qs.indexOf(a[0])-qs.indexOf(b[0]));
}
export function expandQuestionSelection(exam,ids){const selected=new Set(ids);return questionUnits(exam).filter(g=>g.some(q=>selected.has(q.id))).flat().map(q=>q.id);}
export function pickShortSession(exam,ids,count,random=Math.random){
 if(!Number.isInteger(count)||count<1||count>500)throw Error('Choose between 1 and 500 questions.');
 const allowed=new Set(ids),units=questionUnits(exam).filter(g=>g.every(q=>allowed.has(q.id)));
 for(let i=units.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[units[i],units[j]]=[units[j],units[i]];}
 const chosen=new Set();for(const unit of units){if(chosen.size>=count)break;unit.forEach(q=>chosen.add(q.id));}
 return exam.questions.filter(q=>chosen.has(q.id)).map(q=>q.id);
}
export function sourceForQuestion(exam,q){if(!q?.origin)return exam;const bundle=exam.sourceBundles?.find(b=>b.id===q.origin.bundleId);return bundle?{...bundle,questions:exam.questions.filter(q=>q.origin?.bundleId===bundle.id),contexts:exam.contexts}:exam;}
export function makeCustomExam(exams,refs,{title,organization,reason='custom'}={}){
 if(typeof title!=='string'||!title.trim())throw Error('Name this practice exam.');
 const selected=new Map();for(const ref of refs){const [examId,qid]=JSON.parse(ref),e=exams.find(e=>e.id===examId);if(!e||!e.questions.some(q=>q.id===qid))throw Error('A selected question is no longer available.');const ids=selected.get(examId)||new Set();ids.add(qid);selected.set(examId,ids);}
 const result={id:crypto.randomUUID(),title:title.trim().slice(0,150),createdAt:Date.now(),updatedAt:Date.now(),custom:{version:1,reason},organization:structuredClone(organization),questions:[],contexts:[],sourceBundles:[],history:[],warnings:[],unassigned:[],source:null,keySource:null};
 for(const exam of exams){
  if(!selected.has(exam.id))continue;
  const ids=new Set(expandQuestionSelection(exam,[...selected.get(exam.id)]));
  const bundles=new Map(),contextMap=new Map(),questionMap=new Map(),unitById=new Map();
  for(const unit of questionUnits(exam))for(const q of unit)unitById.set(q.id,unit[0].id);
  for(const q of exam.questions.filter(q=>ids.has(q.id))){
   const source=sourceForQuestion(exam,q),sourceId=source.id||exam.id;
   let bundle=bundles.get(sourceId);
   if(!bundle){bundle={id:crypto.randomUUID(),title:source.title||exam.title};for(const field of ['documentId','source','keySource','sourcePdfSpec','structuredSource','extraction','keyExtraction','pageCount','instructions','importSettings','parserVersion'])if(source[field]!==undefined)bundle[field]=structuredClone(source[field]);bundle.coverage=[];bundles.set(sourceId,bundle);result.sourceBundles.push(bundle);}
   const copy=structuredClone(q),oldId=q.id;copy.id=crypto.randomUUID();delete copy.bankArchived;
   copy.origin={bundleId:bundle.id,examId:q.origin?.examId||exam.id,questionId:q.origin?.questionId||q.id,number:q.origin?.number||q.number,title:q.origin?.title||exam.title};
   copy.bankGroup=exam.id+':'+unitById.get(q.id);
   copy.contextIds=(q.contextIds||[]).map(id=>{if(!contextMap.has(id)){const original=exam.contexts?.find(c=>c.id===id);if(!original)throw Error('A selected question is missing shared information.');const c={...structuredClone(original),id:crypto.randomUUID()};contextMap.set(id,c.id);result.contexts.push(c);}return contextMap.get(id);});
   questionMap.set(oldId,copy.id);result.questions.push(copy);
  }
  for(const [sourceId,bundle]of bundles){const source=exam.sourceBundles?.find(b=>b.id===sourceId)||exam;bundle.coverage=structuredClone((source.coverage||[]).filter(c=>questionMap.has(c.questionId)).map(c=>({...c,questionId:questionMap.get(c.questionId)})));}
 }
 if(!result.questions.length||result.questions.length>500||result.sourceBundles.length>20||result.contexts.length>100)throw Error('Choose 1–500 questions from at most 20 sources and 100 shared information blocks.');
 return result;
}
