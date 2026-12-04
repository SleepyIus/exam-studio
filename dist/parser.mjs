import {recognizeMatrix,matchMatrixKey} from './matrix-import.mjs';
import {blankQuestion} from './core.mjs';

const clean=s=>String(s).replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();
const numberId=s=>String(Number(s));
const keyHeading=/^(?:(?:(?:quick\s+)?answer\s*key|scoring\s+and\s+answer\s*key)(?:\s+(?:and|&)\s+.+|,\s*.+|\s*[|·–-]\s*\d+\s*[-–]\s*\d+)?|answers(?: begin here)?(?:\s*(?:and|&)\s*rationales)?|correct\s*answers|(?:answer\s+)?rationales(?:\s+and\s+.*|\s+for\s+every\s+response)?|solutions)\s*:?$/i;
const sheetHeading=/^answer\s*(?:sheet|record)\b/i;
const questionsHeading=/^(?:practice\s+)?questions(?:\s+\d+\s*[-–]\s*\d+.*)?\s*:?$/i;
const endHeading=/^(?:references(?: and .*)?|source (?:registry|locator|references|map)|sources and clinical notes|blueprint and coverage|review by content area|topic review checklist|coverage(?: and .*)?|unscored (?:review|items).*|appendix.*)\s*:?$/i;
const sectionHeading=/^(?:section|part|exam|test)\s+([A-Z]|\d+)(?:\s*[:|–-]\s*.*)?$/i;
const choiceStart=/^(?:\[\s*[xX✓]?\s*\]|[☐□☑✓])?\s*\(?([A-Ha-h])\s*[).:]\s+(.+)$/;
const answerLine=/^(?:correct\s*answer(?:s)?|answer(?:s)?|key)\s*:\s*(.*)$/i;
const rationaleLine=/^(?:rationale|explanation|why)\s*:\s*(.*)$/i;
const advanced=/bow[ -]?tie|matrix|cloze|drop[ -]?down|drag[ -]?(?:and[ -]?)?drop|highlight|hot[ -]?spot|ordered response|linked decisions|place.*(?:order|sequence)|for each.*(?:row|finding|statement)/i;
const furniture=/^(?:(?:answer|response|notes)\s*:?\s*_+.*|confidence(?:\s+check)?\s*[:\[]?.*|record (?:a letter|your answer).*|original (?:learning|ATI|practice).*|clinical judgment, prioritization.*)$/i;
function heading(text){
 let m=text.match(/^(?:question\s+|q\s*)(\d{1,3})(?:\s*[.):\-])?\s*(.*)$/i);
 if(m)return {number:m[1],body:m[2],style:'word'};
 m=text.match(/^(\d{1,3})\s*\/\s*([A-Za-z].*)$/);if(m)return {number:m[1],body:m[2],style:'slash'};
 m=text.match(/^(\d{1,3})\s*[.):]\s+(.+)$/);if(m)return {number:m[1],body:m[2],style:'numbered'};
 m=text.match(/^(\d{2,3})\s+([A-Za-z].{12,})$/);if(m)return {number:m[1],body:m[2],style:'plain'};
 m=text.match(/^(\d{1,3})\s*$/);if(m)return {number:m[1],body:'',style:'plain'};
 return null;
}

// Keep every geometric text segment. Furniture remains in `ignored`, so removal is auditable.
export function linesFromPages(pages,settings={}) {
 const repeated=new Map();
 const grouped=pages.map((p,index)=>{
  const rows=[];
  for(const item of [...p.items].filter(i=>i.text.trim()).sort((a,b)=>a.y-b.y||a.x-b.x)){
   let row=rows.find(r=>Math.abs(r.y-item.y)<Math.max(2,item.h*.22));
   if(!row){row={y:item.y,items:[]};rows.push(row);}row.items.push(item);
  }
  const segments=[];
  for(const row of rows){let seg=null;
   for(const item of row.items.sort((a,b)=>a.x-b.x)){
    if(!seg||item.x-seg.end>Math.max(32,item.h*3)){
     if(seg)segments.push(seg);seg={text:item.text,x:item.x,end:item.x+item.w,y:row.y,h:item.h,font:item.font||'',page:index+1,width:p.width,height:p.height,column:0};
    }else{seg.text+=(item.x-seg.end>1.2&&!seg.text.endsWith(' ')?' ':'')+item.text;seg.end=Math.max(seg.end,item.x+item.w);seg.h=Math.max(seg.h,item.h);}
   }if(seg)segments.push(seg);
  }
  for(const [i,s] of segments.entries()){
   s.id=`p${index+1}-b${i}`;s.text=clean(s.text);s.edge=s.y<p.height*.1||s.y>p.height*.95;
   if(s.edge){const k=s.text.replace(/\d+/g,'#');if(!repeated.has(k))repeated.set(k,new Set());repeated.get(k).add(index);}
  }return segments;
 });
 const ignored=[],columnPages=[];
 const lines=grouped.flatMap((segments,index)=>{
  segments=segments.filter(s=>{
   const barePageNumber=/^\d{1,3}$/.test(s.text)&&s.y>s.height*.94&&(repeated.get('#')?.size||0)>1&&(s.x>s.width*.8||segments.filter(x=>Math.abs(x.y-s.y)<3).length===1);
   const repeatedEdge=s.edge&&!heading(s.text)&&!choiceStart.test(s.text)&&!keyHeading.test(s.text)&&!/^[A-H](?:[, ]+[A-H])*$/.test(s.text)&&(repeated.get(s.text.replace(/\d+/g,'#'))?.size||0)>1;
   if(barePageNumber||(/^page\s+\d+(?:\s+of\s+\d+)?$/i.test(s.text)&&s.edge)||repeatedEdge){ignored.push({...s,reason:'Repeated page header or footer'});return false;}return true;
  });
  // Strong question starts only: numeric table cells must not establish columns.
  const starts=segments.filter(s=>{const h=heading(s.text);return h&&h.body.length>12&&!/^[_\d]/.test(h.body);});
  const width=pages[index].width,left=starts.filter(s=>s.x<width*.35),right=starts.filter(s=>s.x>width*.43);
  if(settings.columns!=='single'&&left.length&&right.length&&Math.min(...right.map(s=>s.x))-Math.max(...left.map(s=>s.x))>width*.25){
   const split=(Math.max(...left.map(s=>s.x))+Math.min(...right.map(s=>s.x)))/2;columnPages.push(index+1);
   return [segments.filter(s=>s.x<split),segments.filter(s=>s.x>=split)].flatMap((col,c)=>col.map(s=>({...s,column:c})).sort((a,b)=>a.y-b.y||a.x-b.x));
  }return segments.sort((a,b)=>a.y-b.y||a.x-b.x);
 });
 return {lines,columnPages,ignored};
}
function expandChoices(line){
 const text=line.text;const matches=[...text.matchAll(/(?:^|\s+)\(?([A-H])\s*[).:]\s+/g)];
 if(matches.length<2||matches[0].index>2||matches.some((m,i)=>i&&m[1].charCodeAt(0)!==matches[i-1][1].charCodeAt(0)+1))return [line];
 return matches.map((m,i)=>({...line,text:text.slice(m.index,matches[i+1]?.index??text.length).trim()}));
}
function keyValue(text){
 const raw=clean(text).replace(/[.;]$/,'');
 if(/^[A-H](?:\s*(?:,|&|and|\/|\s)\s*[A-H])*$/i.test(raw))return {answer:raw.toUpperCase().match(/[A-H]/g)};
 if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw))return {numericAnswer:raw};
 return null;
}

// Geometric table cells can be split across segments; restore each row before matching IDs.
export function parseAnswerKey(input,options={}){
 const entries=new Map(),issues=[],unmatched=[];let previous=null,section=options.sectionId||'',inRationale=false,ended=false;
 const rows=[];
 for(const line of input){
  if(typeof line==='string'){rows.push({text:line});continue;}
  let row=rows.findLast(r=>r.page===line.page&&Math.abs(r.y-line.y)<2.5);
  if(!row){row={...line,cells:[]};rows.push(row);}row.cells.push(line);
 }
 for(const row of rows)if(row.cells)row.text=row.cells.sort((a,b)=>a.x-b.x).map(x=>x.text).join('  ');
 const put=(num,value,line,origin='table')=>{
  const n=numberId(num),k=section?section+'::'+n:n,entry={...value,number:n,sectionId:section,documentId:options.documentId||'',rationale:'',origin,sourcePage:line.page};
  const old=entries.get(k);
  if(old){
   const equal=JSON.stringify(old.answer||old.numericAnswer)===JSON.stringify(entry.answer||entry.numericAnswer);
   if(equal&&(origin==='rationale'||old.origin==='rationale')){Object.assign(old,{origin:'rationale'});previous=old;return;}
   entry.conflict=true;entry.rationale=old.rationale||'';issues.push(`Conflicting or repeated key for question ${n}${section?' in '+section:''}. Confirm manually.`);
  }
  entries.set(k,entry);previous=entry;
 };
 // Some PDFs supply a complete question/key pair in each geometric column.
 // Preserve those boundaries so nested row/blank IDs never become global keys.
 const keyRows=rows.flatMap(row=>row.cells?.length>1&&row.cells.every(c=>/^\d{1,3}[.)]?\s+\S/.test(c.text))?row.cells:row);
 for(const line of keyRows){
  const text=line.text.trim();if(!text)continue;
  if(endHeading.test(text)){ended=true;previous=null;continue;}if(ended){unmatched.push(line);continue;}
  if(furniture.test(text)||/^page \d+/i.test(text))continue;
  const sh=text.match(sectionHeading);if(sh){section=clean(text).toLowerCase();previous=null;continue;}
  if(keyHeading.test(text)){inRationale=/^(?:answer )?rationales|^explanations/i.test(text);previous=null;continue;}
  const matrixRow=text.match(/^(?:Question|Q)\s*(\d{1,3})\s+matrix\s+key\s*:\s*(.+?)\s*=>\s*(.+)$/i);
  if(matrixRow){
   const n=numberId(matrixRow[1]),id=section?section+'::'+n:n,old=entries.get(id),row={row:matrixRow[2].trim(),columns:matrixRow[3].split(';').map(x=>x.trim())};
   if(!old)entries.set(id,{number:n,sectionId:section,documentId:options.documentId||'',matrixRows:[row],sourcePage:line.page,rationale:'',origin:'matrix'});
   else if(old.matrixRows)old.matrixRows.push(row);
   else {old.conflict=true;issues.push('Conflicting key formats for matrix question '+n+'.');}
   previous=entries.get(id);continue;
  }
  // Reject bare times and ranges; neither supplies an explicit answer boundary.
  if(/^\d{1,3}\s*[-–]\s*\d{1,3}$/.test(text)||/^\d{1,2}:\d{2}(?:\s*[ap]m)?$/i.test(text)){unmatched.push(line);continue;}
  let m=text.match(/^(?:Question\s+|Q\s*)?(\d{1,3})\s*(?:[-|]\s*)?(?:Correct\s+)?Answer(?:s)?\s*:\s*([^|]+)(?:\|.*)?$/i);
  if(!m)m=text.match(/^(\d{1,3})\s*\/\s*[^•]+•\s*(.+)$/);
  if(m){const value=keyValue(m[2]);if(value){put(m[1],value,line,'rationale');inRationale=true;continue;}unmatched.push(line);previous=null;continue;}
  // Rationale headings such as Q01 | source ID carry identity but no answer yet.
  m=text.match(/^(?:Question\s+|Review\s+|Q\s*)(\d{1,3})\s*[|:]\s*(.*)$/i);
  if(m){const k=section?section+'::'+numberId(m[1]):numberId(m[1]);previous=entries.get(k)||{number:numberId(m[1]),sectionId:section,documentId:options.documentId||'',rationale:'',origin:'rationale',sourcePage:line.page};entries.set(k,previous);inRationale=true;continue;}
  const ans=text.match(answerLine);
  if(ans&&previous){const value=keyValue(ans[1]);if(value){if((previous.answer||previous.numericAnswer!==undefined)&&JSON.stringify(previous.answer||previous.numericAnswer)!==JSON.stringify(value.answer||value.numericAnswer)){previous.conflict=true;issues.push('Conflicting answer for question '+previous.number);}Object.assign(previous,value);}else{previous.unreadable=ans[1];issues.push('Could not interpret supplied key for question '+previous.number+'.');}continue;}
  const rat=text.match(rationaleLine);if(rat&&previous){previous.rationale+=(previous.rationale?'\n':'')+rat[1];inRationale=true;continue;}
  const structured=text.match(/^(\d{1,3})[.)]?\s+(.+)$/);
  if(structured&&(/^(?:\d+\s*:\s*\D|R\d+\s*:|(?:row|blank)\s+\d+\s*:)/i.test(structured[2])||/^[A-H,\s]+(?:[→>|][A-H,\s]+)+$/.test(structured[2])||/^\d+(?:\.\d+)?\s+(?:mL|mg|g|kg|units|minutes|seconds)\b/i.test(structured[2]))){
   put(structured[1],{unreadable:structured[2]},line);issues.push('Question '+numberId(structured[1])+' has a structured or unit-bearing key that needs manual review.');previous=null;inRationale=false;continue;
  }
  // A following numbered key (including multiple selections) is another column,
  // not prose explaining the first answer. Match columns before rationale rows.
  const pairs=[...text.matchAll(/(?:^|\s{2,}|;\s*|,\s*(?=\d+[.):]))(?:question\s+)?(\d{1,3})(?:\s*[.):]\s*|\s+|\s*-\s+)([A-H](?:\s*(?:,|&|and|\/)\s*[A-H])*(?:\s+[A-H])?|[+-]?\d+(?:\.\d+)?)(?=\s{2,}\d|\s*(?:\([\w-]+\)|\||$|;|,\s*\d+[.):]|rationale\s*:))/gi)];
  if(pairs.length>1){
   for(const p of pairs){if(/\d:\d/.test(p[0]))continue;const value=keyValue(p[2]);if(value)put(p[1],value,line);}
   previous=null;inRationale=false;continue;
  }
  m=text.match(/^(\d{1,3})\s+([A-H](?:\s*,\s*[A-H])*)\s+((?!\d{1,3}\s*[.):]?\s+[A-H](?:[\s,&/]|$))\S.+)$/);
  if(m){put(m[1],keyValue(m[2]),line,'rationale');previous.rationale=m[3];inRationale=true;continue;}
  m=text.match(/^(\d{1,3})\s+(1\.\s+.+\/\s*2\..+)$/);
  if(m){put(m[1],{unreadable:m[2]},line,'rationale');issues.push('Question '+numberId(m[1])+' has a structured answer that needs manual review.');inRationale=true;continue;}
  // Multiple key columns, with punctuation optional before letter answers.
  if(pairs.length){
   inRationale=false;
   for(const p of pairs){if(/\d:\d/.test(p[0]))continue;const value=keyValue(p[2]);if(value)put(p[1],value,line,/(?:\([\w-]+\)|\|)/.test(text)||/rationale\s*:/i.test(text)?'rationale':'table');}
   const inline=text.match(/\b(?:rationale|explanation)\s*:\s*(.*)/i);if(inline&&previous){previous.rationale=inline[1];inRationale=true;}
   if(/\([\w-]+\)|\|/.test(text))inRationale=true;
   continue;
  }
  if(inRationale&&previous)previous.rationale+=(previous.rationale?'\n':'')+text;
  else unmatched.push(line);
 }
 if(unmatched.length)issues.push(`${unmatched.length} answer-section blocks could not be associated. Check the source coverage report.`);
 return {entries,issues,unmatched};
}
export function applyKey(questions,key){
 const warnings=[...key.issues];
 for(const [id,entry] of key.entries){
  const number=entry.number||numberId(id),matches=questions.filter(q=>numberId(q.number)===number&&(!entry.sectionId||q.sectionId===entry.sectionId)&&(!entry.documentId||q.documentId===entry.documentId));
  for(const q of matches){q.keyConfirmed=false;q.reviewed=false;if(q.type==='matrix')q.matrix.key={};}
  if(matches.length!==1){warnings.push(`Key entry ${number} does not match exactly one question${entry.sectionId?' in '+entry.sectionId:''}.`);continue;}
  const q=matches[0];q.keyStatus='supplied-unreadable';
  if(entry.conflict){q.answer=[];q.numericAnswer='';q.issues.push('Conflicting answer-key entries. Confirm manually.');continue;}
  if(entry.rationale)q.rationale=entry.rationale;
  if(q.type==='matrix'){const candidate=matchMatrixKey(q.matrix,entry.matrixRows);q.matrix.key=candidate||{};q.keySourcePage=entry.sourcePage;if(candidate)q.keyStatus='candidate';else q.issues.push('Matrix key rows or columns could not be matched completely. Set up the key from the source.');continue;}
  if(entry.matrixRows){q.issues.push('A matrix key was supplied for a question that is not a recognized matrix.');continue;}
  if(q.type==='unsupported'){q.issues.push('A supplied key belongs to an unsupported interaction. Check it in the source.');continue;}
  if(entry.answer){if(q.type==='numeric'){q.issues.push('Letter answer key conflicts with numeric question.');continue;}q.answer=entry.answer;}
  if(entry.numericAnswer!==undefined){if(q.options.length){q.issues.push('Numeric answer key conflicts with answer choices.');continue;}q.type='numeric';q.numericAnswer=entry.numericAnswer;}
  if(entry.answer||entry.numericAnswer!==undefined)q.keyStatus='candidate';
  q.keySourcePage=entry.sourcePage;q.keyConfirmed=false;q.reviewed=false;
 }
 return warnings;
}

export function parseExam(pages,settings={}){
 const {lines,columnPages,ignored}=linesFromPages(pages,settings),questions=[],warnings=[],keyLines=[],coverage=[];
 const documentId=settings.documentId||'local-document';let state='intro',q=null,part='prompt',mode=null,sectionId='',sectionTitle='',keySeen=false,pendingContext=[];
 const mark=(line,role,reason='',question=q)=>coverage.push({id:line.id,page:line.page,text:line.text,x:line.x,y:line.y,w:line.end-line.x,h:line.h,role,reason,questionId:question?.id||null});
 for(const line of ignored)mark(line,'furniture',line.reason,null);
 const isStrong=h=>h&&['word','slash'].includes(h.style);
 const chosenStyle=settings.numberingStyle||'auto';
 const labelOf=h=>h.style==='word'?h.body.match(/^\|\s*(.*)$/)?.[1]:h.style==='slash'?h.body:'';
 for(let index=0;index<lines.length;index++){
  const line=lines[index],text=line.text,next=lines[index+1];
  if(settings.keyStartPage&&line.page>=settings.keyStartPage){state='key';keySeen=true;}
  if((settings.questionStartPage&&line.page<settings.questionStartPage)||(settings.questionEndPage&&line.page>settings.questionEndPage&&state!=='key')){mark(line,'excluded','Outside the confirmed question page range',null);continue;}
  if((settings.ignoreLines||[]).includes(text)){mark(line,'excluded','Excluded by a saved layout rule',null);continue;}
  if(keyHeading.test(text)){state='key';keySeen=true;keyLines.push(line);mark(line,'key','Answer section heading',null);continue;}
  if(state==='key'){keyLines.push({...line,sectionId});mark(line,'key','Supplied answer material; associations require review',null);continue;}
  if(endHeading.test(text)&&questions.length){state='appendix';mark(line,'unassigned','Reference or appendix section',null);continue;}
  if(state==='appendix'){mark(line,'unassigned','After the question section',null);continue;}
  if(sheetHeading.test(text)){state='sheet';q=null;mark(line,'answer-sheet','Blank response sheet',null);continue;}
  if(questionsHeading.test(text)){state='questions';q=null;mark(line,'section','Question section heading',null);continue;}
  if(furniture.test(text)){mark(line,'furniture','Response blank, confidence label or page furniture',null);continue;}
  const sh=text.match(sectionHeading);
  if(sh){sectionId=text.toLowerCase();sectionTitle=text;state='questions';q=null;mode=null;mark(line,'section','Explicit section identity',null);continue;}
  if(/^(?:case(?: study| scenario)?\s*\d+\b|unfolding case\b|exhibit\s+[A-Z0-9]+\b|chart update\b|(?:hospital assessment|emergency department|monitored pediatric bed).*\d{1,2}:\d{2})/i.test(text)){q=null;state='context';pendingContext=[];}
  let h=heading(text);
  const label=h?labelOf(h):'';
  if(h&&/^Q?\d+\b.*(?:form|through)|^(?:adds|is a marked|refers to)\b/i.test(h.body))h=null;
  if(h&&chosenStyle!=='auto'&&h.style!==chosenStyle)h=null;
  if(h&&h.style==='slash'&&!/choose|select|matrix|cloze|bow|highlight|order|linked|numeric|calculation/i.test(h.body))h=null;
  if(h&&/^[_\s]+$/.test(h.body))h=null;
  if(h&&state==='sheet'&&!isStrong(h))h=null;
  if(h&&mode&&['word','slash'].includes(mode)&&h.style!==mode&&!(h.style==='numbered'&&q&&Number(h.number)===Number(q.number)+1&&!advanced.test(q.sourceType||q.prompt)&&q.options.length>=2))h=null;
  if(h&&h.style==='numbered'&&q){
   const continuation=part==='prompt'&&line.page===q.sourceStart.page&&line.y-(q.lastY||q.sourceStart.y)<Math.max(18,line.h*1.6)&&Number(h.number)!==Number(q.number)+1;
   if(continuation||(line.column===q.sourceStart.column&&line.x>q.sourceStart.x+18)||((q.type==='unsupported'||advanced.test(q.sourceType||q.prompt))&&Number(h.number)!==Number(q.number)+1))h=null;
  }
  if(h&&h.style==='plain'&&((mode&&mode!=='plain')||/^(?:original )?(?:questions|items)\b/i.test(h.body)))h=null;
  if(h&&h.style==='plain'){
   const following=lines.slice(index+1,index+18).filter(l=>l.page===line.page||l.page===line.page+1);
   if((!h.body&&!following.some(l=>choiceStart.test(l.text)))||line.x>line.width*.35||(q&&Number(h.number)!==Number(q.number)+1&&!h.body))h=null;
  }
  if(h&&q&&!isStrong(h)&&/\bmatrix\b/i.test(q.sourceType+' '+q.prompt)){
   const cells=text.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|');
   const pipeRow=cells.length>=3&&cells.slice(1).every(c=>/^(?:\[\s*\]|[○◯☐□]|[-–—])?$/.test(c.trim()));
   const alignedRow=lines.slice(index+1,index+11).some(l=>l.page===line.page&&Math.abs(l.y-line.y)<2.5&&/^(?:\[\s*\]|[○◯☐□])$/.test(l.text.trim()));
   if(pipeRow||alignedRow)h=null;
  }
  if(h&&state==='intro'&&!isStrong(h)&&Number(h.number)!==1)h=null;
  if(h){
   mode??=h.style;state='questions';q=blankQuestion(h.number);q.options=[];q.documentId=documentId;q.sectionId=sectionId;q.sectionTitle=sectionTitle;
   q.identity=[documentId,sectionId,numberId(h.number)].join('::');q.sourceType=label||'';q.prompt=label?'':h.body;q.pages=[line.page];q.sourceStart={page:line.page,y:line.y,x:line.x,column:line.column};q.lastY=line.y;q.keyStatus='absent';
   if(pendingContext.length){q.context=pendingContext.map(x=>x.text).join('\n');pendingContext.forEach(x=>x.questionId=q.id);q.issues.push('Case information precedes this question. Verify its scope; use Shared information to link it to other questions explicitly.');pendingContext=[];}
   questions.push(q);part='prompt';mark(line,'question','Question heading');continue;
  }
  if(state==='sheet'){mark(line,'answer-sheet','Blank response sheet',null);continue;}
  // A topic heading immediately above a printed question range is section furniture.
  if(next&&questionsHeading.test(next.text)){q=null;mark(line,'section','Title above a question range',null);continue;}
  if(state==='context'&&!q){mark(line,'context','Possible shared case information; verify scope',null);pendingContext.push(coverage.at(-1));continue;}
  if(!q){mark(line,'unassigned','No question association established',null);continue;}
  if(!q.pages.includes(line.page))q.pages.push(line.page);q.lastY=line.y;
  const ans=text.match(answerLine);
  if(ans){const value=keyValue(ans[1]);if(value){Object.assign(q,value);q.keyStatus='candidate';}else if(!/^[_\s]*(?:Confidence.*)?$/i.test(ans[1])){q.keyStatus='supplied-unreadable';q.issues.push('Supplied answer could not be interpreted. Check the source.');}part='key';mark(line,'key','Inline answer or response blank');continue;}
  const rat=text.match(rationaleLine);if(rat){q.rationale=rat[1];part='rationale';mark(line,'rationale');continue;}
  if(part==='rationale'){q.rationale+=' '+text;mark(line,'rationale');continue;}
  for(const piece of expandChoices(line)){
   const opt=piece.text.match(choiceStart);
   if(opt){q.options.push({label:opt[1].toUpperCase(),text:opt[2]});part='choice';}
   else if(part==='choice'&&q.options.length)q.options.at(-1).text+=' '+piece.text;
   else if(part==='key'){q.issues.push('Text following an answer needs review.');}
   else q.prompt+=(q.prompt?' ':'')+piece.text;
  }
  mark(line,part==='key'?'unassigned':'question',part==='key'?'Text following an answer needs review':'Question text or choices');
 }
 for(const item of questions){
  const text=item.sourceType+' '+item.prompt,count=text.match(/(?:select|choose)\s+(?:exactly\s+)?(\d+|one|two|three|four|five|six)\b/i),n=count?(Number(count[1])||({one:1,two:2,three:3,four:4,five:5,six:6})[count[1].toLowerCase()]):0;
  const duplicateBanks=new Set(item.options.map(o=>o.label)).size<item.options.length;
  const explicitBasic=/^(?:Choose one|Single (?:answer|best answer)|Select (?:all that apply|\d+|two|three))$/i.test(item.sourceType);
  if((!explicitBasic&&advanced.test(text))||duplicateBanks||(!item.options.length&&/GTPAL|MM\/DD\/YYYY|one selection per blank|frequency.*duration/i.test(text))){
   item.type='unsupported';item.issues.push('This interaction or repeated answer bank needs manual setup. Its source is preserved; basic choice and numeric controls cannot represent it reliably.');
  }else if(/select all that apply|choose all that apply|multiple responses|\bSATA\b/i.test(text))item.type='multiple';
  else if(n>1){item.type='selectN';item.selectCount=n;}
  else if(!item.options.length&&(/calculate|calculation|numeric|fill.{0,8}blank|round.*(?:nearest|decimal)|\banswer in\b/i.test(text)||item.numericAnswer!==''))item.type='numeric';
  else item.type='single';
  if(!item.options.length&&item.type==='single')item.issues.push('No answer choices were recognized. Check missing content or another interaction type.');
  if(item.options.some((o,i)=>o.label!==String.fromCharCode(65+i)))item.issues.push('Choice labels are not consecutive. Compare with the source.');
  if(item.pages.length>2)item.issues.push('Content spans more than two pages. Check the ending boundary.');
  item.prompt=item.prompt.trim();delete item.lastY;
  if(keySeen&&item.keyStatus==='absent')item.keyStatus='supplied-unmatched';
 }
 for(const item of questions){
  const recognized=recognizeMatrix(item,coverage,pages);
  if(recognized?.matrix){item.type='matrix';item.sourcePrompt=item.prompt;item.prompt=recognized.prompt;item.matrix=recognized.matrix;item.options=[];item.answer=[];item.numericAnswer='';item.matrixImportRule=recognized.rule;item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank'));item.issues.push('Matrix rows and columns were reconstructed. Verify every cell and supplied key against the source.');}
  else if(recognized?.reason)item.issues.push(recognized.reason);
 }
 const seen=new Set();for(const item of questions){if(seen.has(item.identity)){warnings.push('Duplicate question identity '+item.number+'. A section or boundary may be missing.');item.issues.push('Duplicate question number within this section.');}seen.add(item.identity);}
 const key=parseAnswerKey(keyLines,{documentId});warnings.push(...applyKey(questions,key));
 // Explain unsupported or unmatched key data without silently discarding its source.
 if(keySeen)for(const item of questions)if(item.keyStatus==='supplied-unmatched')item.issues.push('The document contains answer material, but no unambiguous key was associated with this question.');
 if(columnPages.length)warnings.push('Columns detected on page '+columnPages.join(', ')+'. Check reading order.');
 if(!questions.length)warnings.push('No numbered questions were detected. Set question pages or add questions using the source PDF.');
 if(!pages.some(p=>p.items.some(i=>i.text.trim())))warnings.push('This PDF has no readable text layer. Scanned pages require manual question entry in this AI-free prototype.');
 const unassigned=coverage.filter(l=>l.role==='unassigned').map(l=>({id:l.id,text:l.text,page:l.page,reason:l.reason}));
 const counts=Object.fromEntries([...new Set(coverage.map(x=>x.role))].map(role=>[role,coverage.filter(x=>x.role===role).length]));
 return {questions,warnings:[...new Set(warnings)],unassigned,columnPages,coverage,coverageCounts:counts,parserVersion:2,settings:{...settings},pageCount:pages.length};
}
