import {isFields,completeFields} from './entry-fields.mjs';
import {isGrouped,completeGroupedResponse} from './response-groups.mjs';
import {blankQuestion,uid,issuesFor,isFiniteNumber} from './core.mjs';
import {cropValid} from './review.mjs';
import {validMatrixResponse} from './matrix.mjs';

const text=(max=30000,min=0)=>({type:'string',minLength:min,maxLength:max});
const id={...text(80,1),pattern:'^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$'};
const arr=(items,minItems=0,maxItems=500)=>({type:'array',items,minItems,maxItems});
const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const nullable=s=>({...s,type:[s.type,'null']});
const source=obj({pages:arr({type:'integer',minimum:1,maximum:250},0,250),reference:text(3000)});
const exhibit=obj({page:{type:'integer',minimum:1,maximum:250},title:text(300,1),rect:arr({type:'number',minimum:0,maximum:1},4,4)},['page','title','rect']);
const shared={id,number:text(30,1),section:text(100),prompt:text(30000,1),context:text(),contextIds:arr(id,0,100),rationale:text(),source,exhibits:arr(exhibit,0,20)};
const choices=arr(obj({id:{type:'string',pattern:'^[A-Z]$'},text:text(10000,1)},['id','text']),2,26);
const choiceKey=nullable(arr({type:'string',pattern:'^[A-Z]$'},1,26));
const parts=arr(obj({id,text:text(10000,1)},['id','text']),1,30);
const matrix=obj({mode:{enum:['single','multiple']},rows:parts,columns:{...parts,minItems:2,maxItems:10}},['mode','rows','columns']);
const groups=arr(obj({id,prompt:text(10000,1),mode:{enum:['single','multiple','selectN']},selectCount:{type:'integer',minimum:1,maximum:26},choices:arr(obj({id,label:text(100,1),text:text(10000,1)},['id','label','text']),2,26)},['id','prompt','mode','choices']),2,20);
const questionSchemas=Object.fromEntries(['single','multiple','selectN','numeric','matrix','linked','bowtie','cloze','ordering','highlight','fields'].map(type=>{
 const extra=type==='fields'?{fields:arr(obj({id,label:text(300,1),kind:{enum:['number','integer','date']},unit:text(80)},['id','label','kind','unit']),1,20),key:{type:['object','null'],properties:{},additionalProperties:text(100)}}:isGrouped({type})?{groups:type==='cloze'?{...groups,minItems:1,items:{...groups.items,properties:{...groups.items.properties,mode:{const:'single'}}}}:groups,key:{type:['object','null'],properties:{},additionalProperties:arr(id,1,26)}}:type==='numeric'?{key:nullable(obj({value:{type:['string','number']},tolerance:{type:'number',minimum:0}},['value']))}:type==='matrix'?{matrix,key:{type:['object','null'],properties:{},additionalProperties:arr(id,1,10)}}:{choices,key:choiceKey,...(['selectN','highlight'].includes(type)?{selectCount:{type:'integer',minimum:type==='highlight'?0:1,maximum:26}}:{})};
 return [type,obj({...shared,type:{const:type},...extra},['id','type','prompt',...(type==='fields'?['fields']:isGrouped({type})?['groups']:type==='matrix'?['matrix']:type==='numeric'?[]:['choices']),...(['selectN','highlight'].includes(type)?['selectCount']:[])])];
}));
export const EXAM_FILE_SCHEMA={
 $schema:'https://json-schema.org/draft/2020-12/schema',title:'Exam Studio authoring file v1',
 ...obj({format:{const:'exam-studio-exam'},version:{const:1},title:text(150,1),instructions:text(10000),sourcePdf:obj({name:text(255,1),sha256:{type:'string',pattern:'^[a-fA-F0-9]{64}$'}},['name']),contexts:arr(obj({id,title:text(150,1),text:text(30000,1)},['id','title','text']),0,100),questions:{...arr({},1,500),items:{oneOf:Object.values(questionSchemas)}}},['format','version','title','questions'])
};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const unsafe=v=>['__proto__','constructor','prototype'].includes(v);
// Validate the published schema's small, fixed vocabulary locally; no remote schema loading.
function check(value,schema,path,errors){
 if(errors.length>=60)return;
 const fail=message=>errors.push(`${path}: ${message}`);
 if(schema.const!==undefined&&value!==schema.const){fail(`expected ${JSON.stringify(schema.const)}.`);return;}
 if(schema.enum&&!schema.enum.includes(value)){fail(`choose ${schema.enum.join(' or ')}.`);return;}
 if(schema.oneOf){const selected=Object.hasOwn(questionSchemas,value?.type)?questionSchemas[value.type]:null;if(!selected){fail('unsupported question type; use single, multiple, selectN, numeric, matrix, linked, bowtie, cloze, ordering, highlight, or fields.');return;}check(value,selected,path,errors);return;}
 const types=Array.isArray(schema.type)?schema.type:[schema.type];
 const matches=t=>t===undefined||t==='null'&&value===null||t==='object'&&record(value)||t==='array'&&Array.isArray(value)||t==='integer'&&Number.isInteger(value)||t==='number'&&typeof value==='number'&&Number.isFinite(value)||t==='string'&&typeof value==='string';
 if(!types.some(matches)){fail(`expected ${types.join(' or ')}.`);return;}
 if(value===null)return;
 if(typeof value==='string'){
  if(schema.minLength&&value.trim().length<schema.minLength)fail('text is empty.');
  if(schema.maxLength&&value.length>schema.maxLength)fail(`use at most ${schema.maxLength} characters.`);
  if(schema.pattern&&!new RegExp(schema.pattern).test(value))fail('value does not match the required format.');
 }
 if(typeof value==='number'&&((schema.minimum!==undefined&&value<schema.minimum)||(schema.maximum!==undefined&&value>schema.maximum)))fail(`value must be between ${schema.minimum??'-infinity'} and ${schema.maximum??'infinity'}.`);
 if(Array.isArray(value)){
  if(value.length<(schema.minItems||0)||value.length>(schema.maxItems||Infinity))fail(`expected ${schema.minItems||0}–${schema.maxItems||'any'} items.`);
  value.slice(0,schema.maxItems||500).forEach((v,i)=>check(v,schema.items,`${path}[${i}]`,errors));
 }
 if(record(value)){
  for(const key of schema.required||[])if(!Object.hasOwn(value,key))fail(`missing ${key}.`);
  for(const [key,v] of Object.entries(value)){
   if(unsafe(key)){fail('unsafe property name.');continue;}
   if(Object.hasOwn(schema.properties||{},key))check(v,schema.properties[key],`${path}.${key}`,errors);
   else if(record(schema.additionalProperties))check(v,schema.additionalProperties,`${path}.${key}`,errors);
   else if(schema.additionalProperties===false)fail(`unknown field ${JSON.stringify(key)}; check for a misspelled or unsupported field.`);
  }
 }
}
export function validateExamFile(data){
 const errors=[];
 if(data?.format==='exam-studio')throw Error('This is a saved backup. Use Restore backup to retain its exams and attempts.');
 check(data,EXAM_FILE_SCHEMA,'exam',errors);
 if(errors.length)throw Error(errors.join('\n'));
 const unique=(list,path)=>{const ids=list.map(x=>x.id);if(new Set(ids).size!==ids.length)errors.push(`${path}: IDs must be unique.`);if(ids.some(unsafe))errors.push(`${path}: unsafe ID.`);};
 unique(data.questions,'questions');unique(data.contexts||[],'contexts');
 for(const [i,q] of data.questions.entries()){
  const path=`questions[${i}] (${q.id})`;
  if(q.contextIds?.some(id=>!data.contexts?.some(c=>c.id===id)))errors.push(`${path}.contextIds: shared information ID was not found.`);
  if(new Set(q.contextIds).size!==(q.contextIds||[]).length)errors.push(`${path}.contextIds: duplicate reference.`);
  if(q.source?.pages&&new Set(q.source.pages).size!==q.source.pages.length)errors.push(`${path}.source.pages: duplicate page.`);
  if((q.exhibits?.length||q.source?.pages?.length)&&!data.sourcePdf)errors.push(`${path}: page references and exhibits require sourcePdf and its matching PDF.`);
  if(q.exhibits?.some(e=>!cropValid(e.rect)))errors.push(`${path}.exhibits: crop must stay within the page and be at least 1% wide and high.`);
  if(q.choices)unique(q.choices,`${path}.choices`);
  if(q.type==='numeric'&&q.key!==null&&q.key!==undefined&&!isFiniteNumber(q.key.value))errors.push(`${path}.key.value: use a finite number without units.`);
  if(q.type==='matrix'){
   unique(q.matrix.rows,`${path}.matrix.rows`);unique(q.matrix.columns,`${path}.matrix.columns`);
   if(q.key&&(!validMatrixResponse(q.matrix,q.key)||q.matrix.rows.some(r=>!q.key[r.id]?.length)))errors.push(`${path}.key: supply valid selections for every row, or null for an unknown key.`);
  }
  if(isFields(q)&&q.key&&!completeFields(q.fields,q.key))errors.push(`${path}.key: provide a complete valid key for every field, or null.`);
  if(isGrouped(q)&&q.key&&!completeGroupedResponse(q.groups,q.key))errors.push(`${path}.key: provide a complete valid key for every response group, or null.`);
  const internal=convertQuestion(q,i);
  errors.push(...issuesFor(internal).map(message=>`${path}: ${message}`));
 }
 if(errors.length)throw Error(errors.slice(0,60).join('\n'));
 return data;
}
function convertQuestion(q,index){
 const result={...blankQuestion(q.number||index+1),sourceQuestionId:q.id,type:q.type,prompt:q.prompt,context:q.context||'',rationale:q.rationale||'',sectionId:q.section||'',options:(q.choices||[]).map(c=>({label:c.id,text:c.text})),pages:q.source?.pages||[],sourceReference:q.source?.reference||'',contextIds:q.contextIds||[],exhibits:q.exhibits||[],keyStatus:q.key==null?'absent':'candidate'};
 if(isFields(q)){result.fields=structuredClone(q.fields);result.fieldKey=structuredClone(q.key||{});}
 else if(isGrouped(q)){result.groups=structuredClone(q.groups);result.groupKey=structuredClone(q.key||{});}
 else if(q.type==='numeric'){result.numericAnswer=q.key==null?'':String(q.key.value);result.tolerance=q.key?.tolerance||0;}
 else if(q.type==='matrix')result.matrix={...structuredClone(q.matrix),key:structuredClone(q.key||{})};
 else {result.answer=q.key||[];if(['selectN','highlight'].includes(q.type))result.selectCount=q.selectCount;}
 return structuredClone(result);
}
export function examFromFile(data,{fileName='exam.json'}={}){
 validateExamFile(data);const documentId=uid();
 return {id:uid(),title:data.title,documentId,createdAt:Date.now(),updatedAt:Date.now(),instructions:data.instructions||'',importFormat:'exam-studio-exam',structuredSource:{name:fileName,text:JSON.stringify(data,null,2)},sourcePdfSpec:structuredClone(data.sourcePdf||null),source:null,keySource:null,contexts:structuredClone(data.contexts||[]),questions:data.questions.map((q,i)=>({...convertQuestion(q,i),documentId})),warnings:[],unassigned:[],history:[],coverageReviewed:true};
}
export function validateSourcePages(exam,pageCount){
 if(!Number.isInteger(pageCount)||pageCount<1||pageCount>250)throw Error('Use a PDF with 1–250 pages.');
 const invalid=exam.questions.filter(q=>[...q.pages,...(q.exhibits||[]).map(e=>e.page)].some(p=>p>pageCount));
 if(invalid.length)throw Error(`The PDF has ${pageCount} pages, but question(s) ${invalid.map(q=>q.number).join(', ')} refer to later pages. Check the file or page references.`);
}
export function canConfirmStructured(exam){return exam.importFormat==='exam-studio-exam'&&exam.questions.length>0&&!exam.questions.some(q=>issuesFor(q).length)&&(!exam.sourcePdfSpec||!!exam.source);}
