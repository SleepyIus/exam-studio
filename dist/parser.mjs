import {recognizeFields,readFieldKey,looksLikeFieldKey} from './entry-import.mjs';
import {recognizeHighlight} from './highlight.mjs';
import {recognizeOrdering,applyOrderingKeys} from './ordering-import.mjs';
import {recognizeCloze} from './cloze-import.mjs';
import {recognizeGroups,applyGroupedKeys,applyUnletteredKeys} from './group-import.mjs';
import {isGrouped} from './response-groups.mjs';
import {recognizeMatrix,matchMatrixKey,matchIndexedMatrixKey} from './matrix-import.mjs';
import {blankQuestion} from './core.mjs';
import {unionBoxes} from './pdf-geometry.mjs';
import {inlineVectorExhibit,inlineTableExhibit} from './inline-exhibit.mjs';

const clean=s=>String(s).replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();
const numberId=s=>String(Number(s));
const keyHeading=/^(?:(?:(?:(?:exam|test|quiz)\s+\d+\s+|quick\s+)?answer\s*key|scoring\s+and\s+answer\s*key)(?:\s+(?:and|&|with)\s+.+|\s*:\s*.+|,\s*.+|\s*[|·–-]\s*\d+\s*[-–]\s*\d+)?|answers(?: begin here)?(?:\s*(?:and|&|with)\s*rationales)?|correct\s*answers|(?:answer\s+)?rationales(?:\s+and\s+.*|\s+for\s+every\s+response|\s*[|:·]\s*.+)?|solutions)\s*:?$/i;
const keySectionPrefix=/^(?:part|section)\s+(?:\d+|[A-Z]|[IVX]+)\s*[·•:|.–—-]\s*/i;
const isKeyHeading=text=>keyHeading.test(text.replace(keySectionPrefix,''));
const chapterLabel=/^ch(?:apter|\.)?\s+\d+\s*[·•:|–—-]\s*\S/i;
const questionLabel=/^(?:Question\s+|Q\s*)(\d{1,3})\s*:?$/i;
const chapterBeforeQuestion=(text,next)=>chapterLabel.test(text)&&questionLabel.test(next?.text||'');
const gridTitle=/^(?:quick(?:[- ]glance)?\s+)?answer\s+grid\s*:?$/i;
const gridRow=/^(?:\d{1,3}[.)]?\s+[A-H](?:[A-H]|\s*,\s*[A-H])*\s*\*?\s*)+$/;
const sheetHeading=/^answer\s*(?:sheet|record)\b/i;
const questionsHeading=/^(?:practice\s+)?questions(?:\s+\d+\s*[-–]\s*\d+.*)?\s*:?$/i;
const endHeading=/^(?:references(?: and .*)?|source (?:registry|locator|references|map)|sources and (?:clinical notes|scope|authoring notes)|competency review map|blueprint (?:and coverage|skills and review tracker)|review by content area|topic review checklist|coverage(?: and .*)?|unscored (?:review|items).*|appendix.*)\s*:?$/i;
const sectionHeading=/^(?:section|part|exam|test)\s+([A-Z]|\d+)(?:\s*[:|–-]\s*.*)?$/i;
const choiceStart=/^(?:\[\s*[xX✓]?\s*\]|[☐□☑✓○◯])?\s*\(?([A-Ha-h])\s*[).:]\s+(.+)$/;
const answerLine=/^(?:correct\s*(?:answers?|response)|answers?|key)\s*:\s*(.*)$/i;
const rationaleLine=/^(?:rationale|explanation|why)\s*:\s*(.*)$/i;
const advanced=/bow[ -]?tie|matrix|cloze|drop[ -]?down|drag[ -]?(?:and[ -]?)?drop|highlight|hot[ -]?spot|ordered response|arrange (?:all |the |these )?(?:steps|.*sequence)|selected order of performance|linked decisions?|select the condition,.*actions,.*parameters|\bplace\b.*\b(?:order|sequence)\b|for each.*(?:row|finding|statement|pattern)/i;
const badge=/^(?:UNDERSTAND|TAKE ACTION|CLINICAL JUDGMENT|CLINICAL APPLICATION|CRITICAL THINKING|FOUNDATIONAL THINKING|GENERATE SOLUTIONS|PRIORITIZE HYPOTHESES|RECOGNIZE CUES|ANALYZE CUES|SLIDE \d+(?:\/\d+)?)(?:\s+SELECT ALL THAT APPLY)?$/;
const furniture=/^(?:(?:select all that apply\.\s*)?(?:answers?(?:\(s\))?|response|notes|order)\s*:?\s*_+.*|(?:slide\s+\d+(?:\/\d+)?|items\s+\d+\s*[-–]\s*\d+)$|confidence(?:\s+check)?\s*[:\[]?.*|record (?:a letter|your answer).*|original (?:learning|ATI|practice).*|clinical judgment, prioritization.*)$/i;
const caseHeading=/^(?:case(?: study| scenario)?\s*(?:\d+|[A-Z])(?=\s*(?:[|/:·–—-]|$))|unfolding case\b|exhibit\s+(?:[A-Z]|\d+)(?=\s*(?:[|/:–—-]|$))|chart update\b|(?:hospital assessment|emergency department|monitored pediatric bed).*\d{1,2}:\d{2})/i;
const titledCase=/^case(?: study| scenario)?\s*(?:\d+|[A-Z])\s*·\s*\S.+$/i;
const numericUnit='(?:mL/hr|gtt/min|L/min|mL|mg|g|kg|units?|tablets?|minutes|seconds|points?|percent|%)';
const numericBlank=new RegExp('^Answer\\s*:?\\s*_+\\s*('+numericUnit+')\\s*$','i');
const caseStageLabel=/^unfolding case\s*[•·|:–—-]\s*(?:recognize cues|analy[sz]e cues|prioriti[sz]e hypotheses|generate solutions|take action|evaluate outcomes)$/i;
const repetitionKey=text=>text.replace(/\d+/g,'#');

// Stage labels vary by page, so exact repeated-text removal cannot identify them.
// Require footer geometry, smaller type and a separate page number. The same
// wording in a body heading must remain available as genuine case information.
function caseFooterSegments(segments) {
 const bodyHeights=segments.filter(s=>!s.extractionIssue&&s.y>s.height*.1&&s.y<s.height*.9).map(s=>s.h).sort((a,b)=>a-b);
 const bodyHeight=bodyHeights[Math.floor(bodyHeights.length/2)];
 const footers=new Set();
 for(const line of segments){
  if(line.extractionIssue||line.y<=line.height*.95||!caseStageLabel.test(line.text)||!(line.h<bodyHeight*.9))continue;
  const number=segments.find(s=>!s.extractionIssue&&/^\d{1,3}$/.test(s.text)&&Math.abs(s.y-line.y)<3&&s.x>line.end+20&&s.x>s.width*.8);
  if(number){footers.add(line.id);footers.add(number.id);}
 }
 return footers;
}

function printedCaseRange(context, firstQuestion) {
 const match=context[0].text.match(/\bQ(?:uestions?\s*)?(\d+)\s*[-–]\s*Q?(\d+)\b/i);
 if(!match||Number(match[1])!==Number(firstQuestion)||Number(match[2])<Number(match[1]))return null;
 return {from:Number(match[1]),to:Number(match[2]),text:context.map(line=>line.text).join('\n')};
}
const stagedCase=text=>text.match(/^Case\s+([A-Z]|\d+)\s*\/\s*Stage\s+\d+$/i)?.[1]?.toUpperCase();
const timedCase=text=>text.match(/^Case\s+([A-Z]|\d+)\s*[|:]\s*\d{2}:?\d{2}\s*[-–—]/i)?.[1]?.toUpperCase();
const scopeApplies=(scope,number,page)=>scope&&(scope.page?scope.page===page:Number(number)>=scope.from&&Number(number)<=scope.to);
const joinContext=(a,b)=>a?a+'\n\n'+b:b;
const questionMaterial=q=>`Earlier case material (question ${q.number})\n${q.prompt}\n${q.options.map(o=>o.label+'. '+o.text).join('\n')}`;
function heading(text){
 let m=text.match(/^(?:question\s+|q\s*)(\d{1,3})(?:\s*[.):\-])?\s*(.*)$/i);
 if(m)return {number:m[1],body:m[2],style:'word'};
 m=text.match(/^(\d{1,3})\s*\/\s*([A-Za-z].*)$/);if(m)return {number:m[1],body:m[2],style:'slash'};
 m=text.match(/^(\d{1,3})\s*[.):]\s+(.+)$/);if(m)return {number:m[1],body:m[2],style:'numbered'};
 m=text.match(/^(\d{1,3})\s+([A-Za-z].*)$/);if(m)return {number:m[1],body:m[2],style:'plain'};
 m=text.match(/^(\d{1,3})\s*$/);if(m)return {number:m[1],body:'',style:'plain'};
 return null;
}

// Keep every geometric text segment. Furniture remains in `ignored`, so removal is auditable.
export function linesFromPages(pages,settings={}) {
 const repeated=new Map();
 const grouped=pages.map((p,index)=>{
  const rows=[];
  const visible=p.items.filter(i=>i.text.trim()&&i.eligible!==false&&!i.layoutAside);
  // Small superscripts/subscripts and raised bubble labels follow their nearby
  // text baseline. Their x coordinates still determine character order.
  const items=visible.map(item=>{
   const base=/^[A-H0-9+−-]$/.test(item.text)?visible.find(other=>other.h>item.h*1.12&&Math.abs(other.y-item.y)>2&&Math.abs(other.y-item.y)<other.h*.55&&(Math.abs(other.x+other.w-item.x)<3||Math.abs(item.x+item.w-other.x)<other.h*1.5)):null;
   return {...item,regionId:settings.columns!=='single'&&p.layout?.ordered?item.regionId:undefined,baseline:base?.y??item.y};
  });
  for(const item of items.sort((a,b)=>a.baseline-b.baseline||a.x-b.x)){
   let row=rows.find(r=>r.regionId===item.regionId&&r.tableId===item.tableId&&Math.abs(r.y-item.baseline)<Math.max(2,item.h*.22));
   if(!row){row={y:item.baseline,regionId:item.regionId,tableId:item.tableId,items:[]};rows.push(row);}row.items.push(item);
  }
  const segments=[];
  for(const row of rows){let seg=null;
   for(const item of row.items.sort((a,b)=>a.x-b.x)){
    if(!seg||item.x-seg.end>Math.max(32,item.h*3)){
     if(seg)segments.push(seg);seg={text:item.text,x:item.x,end:item.x+item.w,y:row.y,h:item.h,font:item.font||'',page:index+1,width:p.width,height:p.height,column:0,regionId:item.regionId,tableId:item.tableId,sourceIds:[...(item.sourceIds||[])],displayBox:item.displayBox};
    }else{seg.text+=(item.x-seg.end>1.2&&!seg.text.endsWith(' ')?' ':'')+item.text;seg.end=Math.max(seg.end,item.x+item.w);seg.h=Math.max(seg.h,item.h);seg.sourceIds.push(...(item.sourceIds||[]));seg.displayBox=unionBoxes([seg.displayBox,item.displayBox].filter(Boolean));}
   }if(seg)segments.push(seg);
  }
  for(const [i,s] of segments.entries()){
   s.id=`p${index+1}-b${i}`;s.sourceText=s.text;s.text=clean(s.text);s.edge=s.y<p.height*.1||s.y>p.height*.95;
   if(s.edge){const k=repetitionKey(s.text);if(!repeated.has(k))repeated.set(k,new Set());repeated.get(k).add(index);}
  }return segments.concat(p.items.filter(i=>i.text.trim()&&(i.eligible===false||i.layoutAside)).map((i,n)=>({...i,id:`p${index+1}-u${n}`,end:i.x+i.w,page:index+1,width:p.width,height:p.height,column:0,sourceText:i.text,extractionIssue:true,reason:i.layoutAside?'Tagged sidebar retained separately; confirm any question association.':i.geometryReason})));
 });
 const ignored=[],columnPages=[];
 const lines=grouped.flatMap((segments,index)=>{
  const caseFooters=caseFooterSegments(segments);
  segments=segments.filter(s=>{
   if(s.extractionIssue){ignored.push(s);return false;}
   if(caseFooters.has(s.id)){ignored.push({...s,reason:'Case-stage footer identified by page position, type size and page number'});return false;}
   const barePageNumber=/^\d{1,3}$/.test(s.text)&&s.y>s.height*.94&&(repeated.get('#')?.size||0)>1&&(s.x>s.width*.8||segments.filter(x=>Math.abs(x.y-s.y)<3).length===1);
   const repeatedEdge=s.edge&&!heading(s.text)&&!choiceStart.test(s.text)&&!isKeyHeading(s.text)&&!(s.y<s.height*.1&&caseHeading.test(s.text))&&!/^[A-H](?:[, ]+[A-H])*$/.test(s.text)&&(repeated.get(repetitionKey(s.text))?.size||0)>1;
   if(barePageNumber||(/^(?:page\s+\d+(?:\s+of\s+\d+)?|\d+\s+(?:questions|items))$/i.test(s.text)&&s.edge)||repeatedEdge){ignored.push({...s,reason:'Repeated page header or footer'});return false;}return true;
  });
  if(settings.columns!=='single'&&pages[index].layout?.ordered){const regions=pages[index].layout.regions;columnPages.push(index+1);return segments.map(s=>({...s,column:regions.find(r=>r.id===s.regionId)?.order??0})).sort((a,b)=>a.column-b.column||a.y-b.y||a.x-b.x);}
  // Strong question starts only: numeric table cells must not establish columns.
  const starts=segments.filter(s=>{const h=heading(s.text);return h&&h.body.length>12&&!/^(?:[_\d]|(?:original )?(?:questions|items)\b|multiple choice\b)/i.test(h.body);});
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
function bareChoice(line,following,expected='A'){
 const m=line.text.match(/^([A-H])(?:\s+(.*))?$/);if(!m||m[1]!==expected)return null;
 if(expected!=='A')return m;
 const next=following.find(l=>/^([A-H])(?:\s+|$)/.test(l.text)||heading(l.text));
 return next&&/^B(?:\s+|$)/.test(next.text)&&Math.abs(next.x-line.x)<=3&&Math.abs(next.h-line.h)<=2?m:null;
}
function hasChoiceBank(lines){return lines.some((l,i)=>choiceStart.test(l.text)||bareChoice(l,lines.slice(i+1)));}
function keyValue(text){
 // A printed competency identifier is metadata, not another answer.
 const raw=clean(text).replace(/\s*\|\s*Competency\s+\d+(?:\.\d+)*$/i,'').replace(/[.;]$/,'');
 if(/^[A-H]{2,8}$/.test(raw))return {answer:[...raw]};
 if(/^[A-H](?:\s*(?:,|&|and|\/|\s)\s*[A-H])*$/i.test(raw))return {answer:raw.toUpperCase().match(/[A-H]/g)};
 if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw))return {numericAnswer:raw};
 return null;
}

// Only accept a unit-bearing scalar when the requested quantity establishes
// that unit. Numbers in examples or a conflicting requested unit are not keys.
function numericKeyForQuestion(question,raw){
 if(question.type!=='numeric')return null;
 const match=raw?.match(new RegExp('^([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))\\s+('+numericUnit+')$','i'));
 if(!match)return null;
 const [,value,unit]=match,prompt=question.prompt;
 if(/^points?$/i.test(unit)&&/\b(?:total )?(?:Glasgow Coma Scale )?score\b/i.test(prompt))return value;
 if(/^L\/min$/i.test(unit)&&/\bL\/min\b/i.test(prompt)&&/which value should be recorded/i.test(prompt))return value;
 const explicit=prompt.match(new RegExp('(?:how many|at what|answer in|enter (?:the )?(?:answer )?in|answer\\s*:?\\s*_+)\\s+('+numericUnit+')(?=\\b|\\s|$)','i'));
 if(explicit)return explicit[1].toLowerCase().replace(/s$/,'')===unit.toLowerCase().replace(/s$/,'')?value:null;
 if(/^(?:percent|%)$/i.test(unit)&&/\b(?:enter|give|as)\b.*\bpercentage\b/i.test(prompt))return value;
 if(/^mL$/i.test(unit)&&/\bwhat (?:total )?volume\b/i.test(prompt)&&/\bmL\b/i.test(prompt))return value;
 if(/^mL\/hr$/i.test(unit)&&/\bwhat (?:pump |infusion )rate\b/i.test(prompt)&&/\bmL\b/i.test(prompt)&&/\bhr\b/i.test(prompt))return value;
 if(/^units?$/i.test(unit)&&/\bwhat (?:total )?dose\b/i.test(prompt)&&/\bunits?\b/i.test(prompt))return value;
 return null;
}

// Only skip introductory directions if a labeled grid with actual answers
// follows. All lines remain available in the source coverage view.
function gridPrefaceEnd(rows,start){
 if(!/^for each (?:question|item)\s*:/i.test(rows[start+1]?.text||''))return start;
 for(let i=start+2;i<=start+5&&i<rows.length;i++){
  const text=rows[i].text;
  if(gridTitle.test(text)&&gridRow.test(rows[i+1]?.text||''))return i;
  if(heading(text)||answerLine.test(text)||isKeyHeading(text)||sectionHeading.test(text)||endHeading.test(text))break;
 }
 return start;
}

// In a worked answer section the stem is repeated, followed by an explicit
// answer and option-by-option explanations. Keep the entire block together so
// numbers in the stem, decorative glyphs and explanation steps cannot become IDs.
const workedAnswerLabel=/^(?:[^a-z\s]\s+)?correct answer\s*:\s*/i;
function workedAnswer(rows,start){
 const number=rows[start].text.match(questionLabel)?.[1];
 if(!number)return null;
 let end=start+1,marker=-1,answerIndex=-1,ambiguous=false;
 for(;end<rows.length;end++){
  const text=rows[end].text;
  if(/^(?:question\s+|review\s+|q\s*)\d+\b/i.test(text)||chapterBeforeQuestion(text,rows[end+1])||
     sectionHeading.test(text)||isKeyHeading(text)||endHeading.test(text)||gridTitle.test(text)||gridRow.test(text))break;
  if(/^rationales? for each (?:option|choice)\s*:?$/i.test(text))marker=end;
  if(workedAnswerLabel.test(text)){
   if(answerIndex!==-1)ambiguous=true;
   answerIndex=end;
  }
 }
 if(marker<0)return null;
 const join=(from,to)=>clean(rows.slice(from,to).map(row=>row.text).join(' '));
 const answer=!ambiguous&&answerIndex>start&&answerIndex<marker&&join(answerIndex,marker).replace(workedAnswerLabel,'').match(/^([A-H])[.)]\s+(.+)$/i);
 return {number,end,source:rows[answerIndex]||rows[start],prompt:join(start+1,answerIndex<0?marker:answerIndex),
  label:answer?answer[1].toUpperCase():'',choice:answer?answer[2]:'',
  rationale:rows.slice(marker+1,end).map(row=>row.text).join('\n')};
}

// Geometric table cells can be split across segments; restore each row before matching IDs.
export function parseAnswerKey(input,options={}){
 const entries=new Map(),issues=[],unmatched=[],groupLines=[];let previous=null,section=options.sectionId||'',inRationale=false,ended=false;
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
   const signature=e=>JSON.stringify(e.answer?{answer:e.answer}:e.numericAnswer!==undefined?{numeric:e.numericAnswer}:{structured:clean(e.unreadable||'')});
   const equal=signature(old)===signature(entry);
   if(equal&&(origin==='rationale'||old.origin==='rationale')){Object.assign(old,{origin:'rationale'});previous=old;return;}
   entry.conflict=true;entry.rationale=old.rationale||'';issues.push(`Conflicting or repeated key for question ${n}${section?' in '+section:''}. Confirm manually.`);
  }
  entries.set(k,entry);previous=entry;
 };
 // Some PDFs supply a complete question/key pair in each geometric column.
 // Preserve those boundaries so nested row/blank IDs never become global keys.
 const keyRows=rows.flatMap(row=>row.cells?.length>1&&row.cells.every(c=>/^\d{1,3}[.)]?\s+\S/.test(c.text))?row.cells:row);
 for(let keyIndex=0;keyIndex<keyRows.length;keyIndex++){
  const line=keyRows[keyIndex];
  const text=line.text.trim();if(!text)continue;
  if(isKeyHeading(text)){
   ended=false;inRationale=/rationales|explanations/i.test(text);previous=null;
   keyIndex=gridPrefaceEnd(keyRows,keyIndex);continue;
  }
  if(endHeading.test(text)){ended=true;previous=null;continue;}if(ended){unmatched.push(line);continue;}
  if(furniture.test(text)||/^page \d+/i.test(text))continue;
  const sh=text.match(sectionHeading);if(sh){section=clean(text).toLowerCase();previous=null;continue;}
  if(chapterBeforeQuestion(text,keyRows[keyIndex+1])){previous=null;continue;}
  if(gridTitle.test(text)&&gridRow.test(keyRows[keyIndex+1]?.text||'')){previous=null;continue;}
  const review=workedAnswer(keyRows,keyIndex);
  if(review){
   const {number,end,source,label,prompt,choice,rationale}=review;
   put(number,label?{answer:[label]}:{unreadable:source.text},source,'rationale');
   if(previous.review)previous.conflict=true;
   previous.review={prompt,choice};
   previous.rationale=rationale;
   previous=null;inRationale=false;keyIndex=end-1;continue;
  }
  groupLines.push({...line,sectionId:section||line.sectionId||''});
  const matrixRow=text.match(/^(?:Question|Q)\s*(\d{1,3})\s+matrix\s+key\s*:\s*(.+?)\s*=>\s*(.+)$/i);
  if(matrixRow){
   const n=numberId(matrixRow[1]),id=section?section+'::'+n:n,old=entries.get(id),row={row:matrixRow[2].trim(),columns:matrixRow[3].split(';').map(x=>x.trim())};
   if(!old)entries.set(id,{number:n,sectionId:section,documentId:options.documentId||'',matrixRows:[row],sourcePage:line.page,rationale:'',origin:'matrix'});
   else if(old.matrixRows)old.matrixRows.push(row);
   else {old.conflict=true;issues.push('Conflicting key formats for matrix question '+n+'.');}
   previous=entries.get(id);continue;
  }
  if(gridRow.test(text)){
   for(const pair of text.matchAll(/(\d{1,3})[.)]?\s+([A-H](?:[A-H]|\s*,\s*[A-H])*)\s*\*?/g))put(pair[1],keyValue(pair[2]),line);
   previous=null;inRationale=false;continue;
  }
  // Reject bare times and ranges; neither supplies an explicit answer boundary.
  if(/^\d{1,3}\s*[-–]\s*\d{1,3}$/.test(text)||/^\d{1,2}:\d{2}(?:\s*[ap]m)?$/i.test(text)){unmatched.push(line);continue;}
  let m=text.match(/^(?:Question\s+|Q\s*)?(\d{1,3})\s*(?:[.–—\-|]\s*)?(?:Correct\s+)?Answer(?:s)?(?:\s*:\s*|\s+)([^|]+)(?:\|.*)?$/i);
  if(!m)m=text.match(/^(\d{1,3})\s*\/\s*[^•]+•\s*(.+)$/);
  if(m){const value=keyValue(m[2].replace(/\s*\(select all(?: that apply)?\)\s*$/i,''));if(value){put(m[1],value,line,'rationale');inRationale=true;continue;}put(m[1],{unreadable:clean(m[2])},line,'rationale');inRationale=true;continue;}
  // Rationale headings such as Q01 | source ID carry identity but no answer yet.
  m=text.match(/^(?:Question\s+|Review\s+|Q\s*)(\d{1,3})\s*[|:]\s*(.*)$/i);
  // A bare topic heading is only an identity boundary when the next line
  // explicitly introduces its answer. Numbered explanation steps stay prose.
  if(!m&&answerLine.test(keyRows[keyIndex+1]?.text||''))m=text.match(/^(\d{1,3})[.)]\s+(.+)$/);
  if(m){const k=section?section+'::'+numberId(m[1]):numberId(m[1]);previous=entries.get(k)||{number:numberId(m[1]),sectionId:section,documentId:options.documentId||'',rationale:'',sourcePage:line.page};previous.origin='rationale';entries.set(k,previous);inRationale=true;continue;}
  const ans=text.match(answerLine);
  if(ans&&previous){const value=keyValue(ans[1]);if(value){if((previous.answer||previous.numericAnswer!==undefined)&&JSON.stringify(previous.answer||previous.numericAnswer)!==JSON.stringify(value.answer||value.numericAnswer)){previous.conflict=true;issues.push('Conflicting answer for question '+previous.number);}Object.assign(previous,value);}else{if(previous.unreadable&&looksLikeFieldKey(previous.unreadable)&&clean(previous.unreadable)!==clean(ans[1]))previous.conflict=true;previous.unreadable=ans[1];issues.push('Could not interpret supplied key for question '+previous.number+'.');}continue;}
  const rat=text.match(rationaleLine);if(rat&&previous){previous.rationale+=(previous.rationale?'\n':'')+rat[1];inRationale=true;continue;}
  // A numbered source-tagged key still starts its own explanation when the
  // interaction is unsupported. Never append that explanation to its neighbor.
  const taggedKey=text.match(/^(\d{1,3})[.)]\s+(.+?)\s+\([\w-]+\)$/);
  if(taggedKey){put(taggedKey[1],keyValue(taggedKey[2])||{unreadable:taggedKey[2]},line,'rationale');inRationale=true;continue;}
  const unitKey=text.match(new RegExp('^(\\d{1,3})[.)]?\\s+([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)\\s+'+numericUnit+')(?:\\s*\\|\\s*(.+))?$','i'));
  if(unitKey){put(unitKey[1],{unreadable:unitKey[2]},line,unitKey[3]?'rationale':'table');inRationale=!!unitKey[3];if(unitKey[3])previous.rationale=unitKey[3];else previous=null;continue;}
  const structured=text.match(/^(\d{1,3})[.)]?\s+(.+)$/);
  if(structured&&(looksLikeFieldKey(structured[2])||/^(?:[A-H]\s*=|\d+\s*:\s*\D|R\d+\s*:|(?:row|blank)\s+\d+\s*:)/i.test(structured[2])||/^[A-H,\s]+(?:(?:->|[-→>|])[A-H,\s]+)+$/.test(structured[2])||/^\d+(?:\.\d+)?\s+(?:mL|L\/min|mg|g|kg|units|minutes|seconds|points|percent|%)\b/i.test(structured[2]))){
   const sourceId=/\s*\([\w-]+\)$/.test(structured[2]);put(structured[1],{unreadable:structured[2].replace(/\s*\([\w-]+\)$/,'')},line,sourceId?'rationale':'table');issues.push('Question '+numberId(structured[1])+' has a structured or unit-bearing key that needs manual review.');if(!sourceId)previous=null;inRationale=sourceId;continue;
  }
  // A following numbered key (including multiple selections) is another column,
  // not prose explaining the first answer. Match columns before rationale rows.
  const pairs=[...text.matchAll(/(?:^|\s{2,}|;\s*|,\s*(?=\d+[.):]))(?:question\s+)?(\d{1,3})(?:\s*[.):]\s*|\s+|\s*-\s+)([A-H](?:\s*(?:,|&|and|\/)\s*[A-H])*(?:\s+[A-H])?|[+-]?\d+(?:\.\d+)?)(?=\s{2,}\d|\s*(?:\([\w-]+\)|\||$|;|,\s*\d+[.):]|rationale\s*:))/gi)];
  if(pairs.length>1){
   for(const p of pairs){if(/\d:\d/.test(p[0]))continue;const value=keyValue(p[2]);if(value)put(p[1],value,line);}
   previous=null;inRationale=false;continue;
  }
  m=text.match(/^(\d{1,3})\s+([A-H](?:\s*,\s*[A-H])*)\s+((?!\d{1,3}\s*[.):]?\s+[A-H](?:[\s,&/]|$))\S.+)$/);
  m ||= text.match(/^(\d{1,3})[.)]\s+([A-H](?:\s*,\s*[A-H])*)\s+([A-Z /-]+\s*·\s*[A-Z ]+)$/);
  if(m){put(m[1],keyValue(m[2]),line,'rationale');previous.rationale=m[3];inRationale=true;continue;}
  m=text.match(/^(\d{1,3})\s+(1\.\s+.+\/\s*2\..+)$/);
  if(m){put(m[1],{unreadable:m[2]},line,'rationale');issues.push('Question '+numberId(m[1])+' has a structured answer that needs manual review.');inRationale=true;continue;}
  if(inRationale&&previous?.origin!=='rationale'&&structured&&entries.has(section?section+'::'+numberId(structured[1]):numberId(structured[1]))&&/^[A-H][.)]\s+/.test(keyRows[keyIndex+1]?.text||'')){
   previous=entries.get(section?section+'::'+numberId(structured[1]):numberId(structured[1]));previous.rationale=structured[2];continue;
  }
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
 return {entries,issues,unmatched,groupLines,documentId:options.documentId};
}
export function applyKey(questions,key){
 const warnings=[...key.issues];
 for(const [id,entry] of key.entries){
  const number=entry.number||numberId(id),matches=questions.filter(q=>numberId(q.number)===number&&(!entry.sectionId||q.sectionId===entry.sectionId)&&(!entry.documentId||q.documentId===entry.documentId));
  for(const q of matches){q.keyConfirmed=false;q.reviewed=false;if(q.type==='matrix')q.matrix.key={};if(q.type==='ordering')q.answer=[];if(q.type==='fields')q.fieldKey={};}
  if(matches.length!==1){warnings.push(`Key entry ${number} does not match exactly one question${entry.sectionId?' in '+entry.sectionId:''}.`);continue;}
  const q=matches[0];if(q.type==='ordering'){q.keyStatus='supplied-unreadable';if(entry.rationale)q.rationale=entry.rationale;continue;}if(isGrouped(q)){q.groupKey={};q.keyStatus='supplied-unreadable';continue;}q.keyStatus='supplied-unreadable';
  if(entry.conflict){q.answer=[];q.numericAnswer='';q.issues.push('Conflicting answer-key entries. Confirm manually.');continue;}
  if(entry.review&&(q.type!=='single'||entry.review.prompt!==clean(q.prompt)||entry.review.choice!==q.options.find(o=>o.label===entry.answer?.[0])?.text)){
   q.answer=[];q.numericAnswer='';q.issues.push('The repeated question or answer text in the key does not match the original. Confirm manually.');continue;
  }
  if(entry.rationale)q.rationale=entry.rationale;
  if(q.type==='fields'){q.keySourcePage=entry.sourcePage;q.fieldKey=readFieldKey(q.fields,entry.unreadable)||{};if(Object.keys(q.fieldKey).length)q.keyStatus='candidate';else q.issues.push('The supplied values could not be matched to every response field.');continue;}
  if(q.type==='matrix'){const candidate=matchMatrixKey(q.matrix,entry.matrixRows)||matchIndexedMatrixKey(q.matrix,entry.unreadable,{allowOrdinalColumns:q.matrixImportRule==='labeled-response-bank'});q.matrix.key=candidate||{};q.keySourcePage=entry.sourcePage;if(candidate)q.keyStatus='candidate';else q.issues.push('Matrix key rows or columns could not be matched completely. Set up the key from the source.');continue;}
  if(entry.matrixRows){q.issues.push('A matrix key was supplied for a question that is not a recognized matrix.');continue;}
  if(q.type==='unsupported'){q.issues.push('A supplied key belongs to an unsupported interaction. Check it in the source.');continue;}
  const numeric=numericKeyForQuestion(q,entry.unreadable);
  if(numeric!==null)entry.numericAnswer=numeric;
  if(entry.answer){if(q.type==='numeric'){q.issues.push('Letter answer key conflicts with numeric question.');continue;}q.answer=entry.answer;}
  if(entry.numericAnswer!==undefined){if(q.options.length){q.issues.push('Numeric answer key conflicts with answer choices.');continue;}q.type='numeric';q.numericAnswer=entry.numericAnswer;}
  if(entry.answer||entry.numericAnswer!==undefined)q.keyStatus='candidate';
  q.keySourcePage=entry.sourcePage;q.keyConfirmed=false;q.reviewed=false;
 }
 applyOrderingKeys(questions,key);
 if(key.groupLines){const scoped=questions.filter(q=>!key.documentId||q.documentId===key.documentId);applyGroupedKeys(scoped,key.groupLines);applyUnletteredKeys(scoped,key.groupLines);}
 return warnings;
}

export function parseExam(pages,settings={}){
 const {lines,columnPages,ignored}=linesFromPages(pages,settings),questions=[],warnings=[],keyLines=[],coverage=[];
 const documentId=settings.documentId||'local-document',caseHistories=new Map(),caseFigures=new Map();let state='intro',q=null,part='prompt',mode=null,sectionId='',sectionTitle='',keySeen=false,pendingContext=[],rangeContext=null,pendingBadge='',activeCase='';
 const rememberCase=question=>{
  if(!question?.localCase)return;
  caseHistories.set(question.localCase,joinContext(question.context,questionMaterial(question)));
  if(question.exhibits?.length)caseFigures.set(question.localCase,structuredClone(question.exhibits));
 };
 const mark=(line,role,reason='',question=q)=>coverage.push({id:line.id,page:line.page,text:line.text,x:line.x,y:line.y,w:line.end-line.x,h:line.h,...(line.regionId?{regionId:line.regionId}:{}),...(line.tableId?{tableId:line.tableId}:{}),...(line.displayBox?{displayBox:line.displayBox}:{}),...(line.sourceIds?.length?{sourceIds:line.sourceIds}:{}),...(line.sourceText!==undefined?{sourceText:line.sourceText}:{}),role,reason,questionId:question?.id||null});
 for(const line of ignored)mark(line,line.extractionIssue?'unassigned':'furniture',line.reason,null);
 if(ignored.some(l=>l.extractionIssue))warnings.push('Some extracted text requires orientation, crop, or sidebar review. It remains in source diagnostics.');
 for(const p of pages)for(const warning of p.evidenceWarnings||[])warnings.push(`Page ${p.page}: ${warning}`);
 const isStrong=h=>h&&['word','slash'].includes(h.style);
 const chosenStyle=settings.numberingStyle||'auto';
 const exhibitAxes=new Set();
 const labelOf=h=>h.style==='word'?h.body.match(/^\|\s*(.*)$/)?.[1]:h.style==='slash'||(h.style==='plain'&&badge.test(h.body))?h.body:'';
 for(let index=0;index<lines.length;index++){
  const line=lines[index],text=line.text,next=lines[index+1];
  if(settings.keyStartPage&&line.page>=settings.keyStartPage){state='key';keySeen=true;}
  if((settings.questionStartPage&&line.page<settings.questionStartPage)||(settings.questionEndPage&&line.page>settings.questionEndPage&&state!=='key')){mark(line,'excluded','Outside the confirmed question page range',null);continue;}
  if((settings.ignoreLines||[]).includes(text)){mark(line,'excluded','Excluded by a saved layout rule',null);continue;}
  if(exhibitAxes.has(line.id)){mark(line,'question','Text preserved in source figure or table');continue;}
  if(isKeyHeading(text)){state='key';keySeen=true;keyLines.push(line);mark(line,'key','Answer section heading',null);continue;}
  if(state==='key'){keyLines.push({...line,sectionId});mark(line,'key','Supplied answer material; associations require review',null);continue;}
  if(chapterBeforeQuestion(text,next)){mark(line,'section','Chapter label above a question',null);continue;}
  if((/^STOP$/i.test(text)||/^Done\?\s*Turn the page/i.test(text))&&questions.length){state='separator';q=null;mark(line,'section','End-of-test separator',null);continue;}
  if(state==='separator'){mark(line,'section','Instructions between questions and answers',null);continue;}
  if(endHeading.test(text)&&questions.length){state='appendix';mark(line,'unassigned','Reference or appendix section',null);continue;}
  if(state==='appendix'){mark(line,'unassigned','After the question section',null);continue;}
  if(sheetHeading.test(text)){state='sheet';q=null;mark(line,'answer-sheet','Blank response sheet',null);continue;}
  if(questionsHeading.test(text)){state='questions';activeCase='';q=null;mark(line,'section','Question section heading',null);continue;}
  if(!questions.length&&/^(?:(?:practice|exam|test)\s+)?blueprint$/i.test(text)){state='blueprint';mark(line,'section','Introductory exam blueprint',null);continue;}
  if(state==='blueprint'){
   // Only a question section or a stem with its own response bank ends a blueprint.
   const candidate=heading(text),following=[];
   for(const block of lines.slice(index+1,index+18)){if(block.page!==line.page||heading(block.text)&&block.x<=line.x+4)break;following.push(block);}
   const labels=following.map(block=>block.text.match(choiceStart)?.[1]?.toUpperCase());
   if(candidate?.body&&labels.includes('A')&&labels.includes('B'))state='questions';
   else {mark(line,'section','Introductory exam blueprint',null);continue;}
  }
  if(badge.test(text)&&next&&/^\d{1,3}$/.test(next.text)&&line.page===next.page&&Math.abs(line.y-next.y)<6){pendingBadge=text;mark(line,'section','Format label above question number',null);continue;}
  // A printed numeric response unit is part of the question, even when its
  // blank is drawn as underscores. It establishes the requested unit for keys.
  if(q&&part==='prompt'&&numericBlank.test(text)){q.prompt+=' '+text;q.numericResponse=true;mark(line,'question','Numeric response blank and requested unit');continue;}
  if(furniture.test(text)||(/^Notes$/i.test(text)&&(line.y>line.height*.7||!next||next.page>line.page))){mark(line,'furniture','Response blank, confidence label or page furniture',null);continue;}
  const sh=text.match(sectionHeading);
  if(sh){rangeContext=null;activeCase='';caseHistories.clear();sectionId=text.toLowerCase();sectionTitle=text;state='questions';q=null;mode=null;mark(line,'section','Explicit section identity',null);continue;}
  if(caseHeading.test(text)){
   rememberCase(q);
   activeCase=titledCase.test(text)?'titled:'+text.toLowerCase():'';
   // A case label after a question heading belongs to that question. Table
   // records remain context; the first ordinary text line resumes the prompt.
   if(q&&!q.prompt&&!q.options.length){
    const letterCase=text.match(/^Case\s+([A-Z])\s*\|/i)?.[1]?.toUpperCase();
    if(letterCase){q.localCase='question:'+letterCase;q.context=caseHistories.get(q.localCase)||q.context;}
    const item=text.match(/^Case\s+(?:\d+|[A-Z])\s*\|\s*Item\s+(\d+)\s+of\s+(\d+)$/i);
    if(item&&!scopeApplies(rangeContext,q.number,line.page)){
     const from=Number(q.number)-Number(item[1])+1,to=from+Number(item[2])-1;
     if(from>0&&to>=Number(q.number))rangeContext={from,to,text:''};
    }
    q.context=joinContext(q.context,text);part='context';
    if(scopeApplies(rangeContext,q.number,line.page))rangeContext.text=q.context;
    mark(line,'context','Case information inside this question');continue;
   }
   q=null;state='context';pendingContext=[];
   if(!/^chart update\b/i.test(text))rangeContext=null;
  }
  let h=heading(text);
  const previousLine=lines[index-1];
  if(h&&!h.body&&state==='intro'&&previousLine?.page===line.page&&/(?:after|through|until)\s*$/i.test(previousLine.text)&&line.y-previousLine.y<line.h*2.2)h=null;
  const label=h?labelOf(h):'';
  if(h&&/^Q?\d+\b.*(?:form|through)|^(?:adds|is a marked|refers to)\b/i.test(h.body))h=null;
  if(h&&chosenStyle!=='auto'&&h.style!==chosenStyle)h=null;
  if(h&&h.style==='slash'&&!/choose|select|matrix|cloze|bow|highlight|order|linked|numeric|calculation/i.test(h.body))h=null;
  if(h&&/^[_\s]+$/.test(h.body))h=null;
  if(h&&state==='sheet'&&!isStrong(h)){
   // Bare numbers on a response sheet are not questions. A real stem followed
   // by its own A/B choices (or a unit-bearing response blank) may resume them.
   const following=[];
   for(const candidate of lines.slice(index+1,index+18)){
    if(candidate.page!==line.page||heading(candidate.text)&&candidate.x<=line.x+4)break;
    following.push(candidate);
   }
   const labels=following.map(l=>l.text.match(choiceStart)?.[1]?.toUpperCase());
   if(!h.body||!/[a-z]{2}/i.test(h.body)||!(labels.includes('A')&&labels.includes('B')||following.some(l=>numericBlank.test(l.text))))h=null;
  }
  if(h&&mode&&['word','slash'].includes(mode)&&h.style!==mode&&!(h.style==='numbered'&&q&&Number(h.number)===Number(q.number)+1&&(!advanced.test(q.sourceType||q.prompt)||recognizeOrdering(q)?.options)&&q.options.length>=2))h=null;
  if(h&&['numbered','plain'].includes(h.style)&&q){
   const continuation=part==='prompt'&&line.page===q.sourceStart.page&&line.y-(q.lastY||q.sourceStart.y)<Math.max(18,line.h*1.6)&&Number(h.number)!==Number(q.number)+1;
   const plainContinuation=h.style==='plain'&&part==='prompt'&&!q.options.length&&/^[a-z]/.test(h.body)&&Number(h.number)!==Number(q.number)+1;
   if(continuation||plainContinuation||(line.page===q.sourceStart.page&&line.column===q.sourceStart.column&&line.x>q.sourceStart.x+18)||((q.type==='unsupported'||advanced.test(q.sourceType||q.prompt))&&Number(h.number)!==Number(q.number)+1&&!(Number(h.number)>Number(q.number)&&Math.abs(line.x-q.sourceStart.x)<4&&hasChoiceBank(lines.slice(index+1,index+18)))))h=null;
  }
  if(line.tableId)h=null;
  if(h&&h.style==='plain'&&((mode&&mode!=='plain')||/^(?:original )?(?:questions|items)\b/i.test(h.body)))h=null;
  if(h&&h.style==='plain'){
   const following=lines.slice(index+1,index+18).filter(l=>l.page===line.page||l.page===line.page+1);
   const responseTable=/for each/i.test([h.body,...following.slice(0,3).map(l=>l.text)].join(' '))&&following.some(l=>l.tableId);
   const numericResponse=h.body&&following.some(l=>numericBlank.test(l.text));
   if((!hasChoiceBank(following)&&!responseTable&&!numericResponse)||line.x>line.width*.35||(q&&Number(h.number)!==Number(q.number)+1&&!h.body))h=null;
  }
  if(h&&q&&!isStrong(h)&&/\bmatrix\b/i.test(q.sourceType+' '+q.prompt)){
   const cells=text.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|');
   const pipeRow=cells.length>=3&&cells.slice(1).every(c=>/^(?:\[\s*\]|[○◯☐□]|[-–—])?$/.test(c.trim()));
   const alignedRow=lines.slice(index+1,index+11).some(l=>l.page===line.page&&Math.abs(l.y-line.y)<2.5&&/^(?:\[\s*\]|[○◯☐□])$/.test(l.text.trim()));
   if(pipeRow||alignedRow)h=null;
  }
  if(h&&state==='intro'&&!isStrong(h)&&Number(h.number)!==1)h=null;
  if(h){
   rememberCase(q);
   // A printed exhibit inside a ranged case can be needed by later items.
   // Preserve its authored findings as text, without keys or rationales.
   if(q?.caseExhibit&&scopeApplies(rangeContext,h.number,line.page)){
    rangeContext.text=joinContext(rangeContext.text,questionMaterial(q));
   }
   mode??=h.style;state='questions';q=blankQuestion(h.number);q.options=[];q.documentId=documentId;q.sectionId=sectionId;q.sectionTitle=sectionTitle;
   q.identity=[documentId,sectionId,numberId(h.number)].join('::');q.sourceType=label||pendingBadge||'';pendingBadge='';q.prompt=label?'':h.body;q.pages=[line.page];q.sourceStart={page:line.page,y:line.y,x:line.x,column:line.column};q.lastY=line.y;q.keyStatus='absent';
   const ownBlocks=[line];
   for(let j=index+1;j<lines.length;j++){
    const block=lines[j];
    if(block.page!==line.page||block.column!==line.column||isKeyHeading(block.text)||answerLine.test(block.text)||rationaleLine.test(block.text)||caseHeading.test(block.text)||heading(block.text)&&block.x<=line.x+4)break;
    ownBlocks.push(block);
   }
   const figure=inlineVectorExhibit(pages[line.page-1],ownBlocks)||inlineTableExhibit(pages[line.page-1],ownBlocks);
   if(figure){q.exhibits=[figure.ref];for(const id of figure.axisIds)exhibitAxes.add(id);}
   if(pendingContext.length){
    const text=pendingContext.map(line=>line.text).join('\n'),range=printedCaseRange(pendingContext,h.number),caseId=timedCase(pendingContext[0].text)||stagedCase(pendingContext[0].text);
    if(range)rangeContext=range;
    else if(caseId){
     const history=joinContext(caseHistories.get(caseId)||'',text);caseHistories.set(caseId,history);
     rangeContext={page:line.page,text:history};
    }else if(scopeApplies(rangeContext,h.number,line.page))rangeContext.text=joinContext(rangeContext.text,text);
    else rangeContext=null;
    q.context=text;
    for(const block of pendingContext)block.questionId=q.id;
    q.issues.push('Case information precedes this question. Verify its scope; use Shared information to link it to other questions explicitly.');
    pendingContext=[];
   }
   if(scopeApplies(rangeContext,q.number,line.page))q.context=rangeContext.text;
   else rangeContext=null;
   if(activeCase){
    const history=caseHistories.get(activeCase)||'';
    q.localCase=activeCase;q.context=history?joinContext(history,q.context):q.context;
    const earlierFigures=caseFigures.get(activeCase)||[];
    if(earlierFigures.length)q.exhibits=[...structuredClone(earlierFigures),...(q.exhibits||[])];
   }
   questions.push(q);part='prompt';mark(line,'question','Question heading');continue;
  }
  if(state==='sheet'){mark(line,'answer-sheet','Blank response sheet',null);continue;}
  if(q&&/[a-z]/i.test(text)&&next&&(heading(next.text)?.body||isStrong(heading(next.text)))&&!/^\d+\s+(?:questions|items)\b/i.test(next.text)&&!/^([A-H])(?:\s|[.):])/.test(text)&&text.length<100&&!/[.!?]$/.test(text)&&line.h>next.h*1.1){q=null;activeCase='';mark(line,'section','Larger topic heading before a question',null);continue;}
  // A topic heading immediately above a printed question range is section furniture.
  if(next&&next.page===line.page&&!choiceStart.test(text)&&questionsHeading.test(next.text)){q=null;mark(line,'section','Title above a question range',null);continue;}
  if(state==='context'&&!q){mark(line,'context','Possible shared case information; verify scope',null);pendingContext.push(coverage.at(-1));continue;}
  if(!q){mark(line,'unassigned','No question association established',null);continue;}
  if(!q.pages.includes(line.page))q.pages.push(line.page);q.lastY=line.y;
  if(part==='context'){
   if(line.tableId){q.context=joinContext(q.context,text);if(scopeApplies(rangeContext,q.number,line.page))rangeContext.text=q.context;mark(line,'context','Case table inside this question');continue;}
   part='prompt';
  }
  if(part==='prompt'&&/^Exhibit at \d{1,2}:\d{2}\b/i.test(text)&&rangeContext)q.caseExhibit=true;
  const ans=text.match(answerLine);
  if(ans){const value=keyValue(ans[1]);if(value){Object.assign(q,value);q.keyStatus='candidate';}else if(!/^[_\s]*(?:Confidence.*)?$/i.test(ans[1])){q.keyStatus='supplied-unreadable';q.issues.push('Supplied answer could not be interpreted. Check the source.');}part='key';mark(line,'key','Inline answer or response blank');continue;}
  const rat=text.match(rationaleLine);if(rat){q.rationale=rat[1];part='rationale';mark(line,'rationale');continue;}
  if(part==='rationale'){q.rationale+=' '+text;mark(line,'rationale');continue;}
  for(const piece of expandChoices(line)){
   const opt=piece.text.match(choiceStart)||bareChoice(piece,lines.slice(index+1,index+22),String.fromCharCode(65+q.options.length));
   if(opt){q.options.push({label:opt[1].toUpperCase(),text:opt[2]||''});part='choice';}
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
  else if(!item.options.length&&(item.numericResponse||/calculate|calculation|numeric|fill.{0,8}blank|round.*(?:nearest|decimal)|\banswer in\b/i.test(text)||item.numericAnswer!==''))item.type='numeric';
  else item.type='single';
  if(!item.options.length&&item.type==='single')item.issues.push('No answer choices were recognized. Check missing content or another interaction type.');
  if(item.options.some((o,i)=>o.label!==String.fromCharCode(65+i)))item.issues.push('Choice labels are not consecutive. Compare with the source.');
  if(item.pages.length>2)item.issues.push('Content spans more than two pages. Check the ending boundary.');
  item.prompt=item.prompt.trim();delete item.lastY;delete item.caseExhibit;delete item.localCase;delete item.numericResponse;
  if(keySeen&&item.keyStatus==='absent')item.keyStatus='supplied-unmatched';
 }
 for(const item of questions){
  const fields=recognizeFields(item);
  if(fields){item.type='fields';item.fields=fields;item.fieldKey={};item.answer=[];item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank'));continue;}
  const highlighted=recognizeHighlight(item);
  if(highlighted?.options){item.type='highlight';item.options=highlighted.options;item.selectCount=highlighted.selectCount;item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank'));continue;}
  if(highlighted?.reason){item.type='unsupported';item.issues.push(highlighted.reason);continue;}
  const ordered=recognizeOrdering(item);
  if(ordered?.options){item.type='ordering';item.options=ordered.options;item.answer=[];item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank'));continue;}
  if(ordered?.reason){item.type='unsupported';item.issues.push(ordered.reason);continue;}
  const grouped=recognizeCloze(item,coverage,pages)||recognizeGroups(item,coverage,pages);
  if(grouped?.groups){item.sourcePrompt=item.prompt;item.prompt=grouped.prompt;item.type=grouped.type;item.groups=grouped.groups;item.groupKey={};item.options=[];item.answer=[];item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank')&&!x.startsWith('Choice labels are not consecutive'));continue;}
  if(grouped?.reason)item.issues.push(grouped.reason);
  const recognized=recognizeMatrix(item,coverage,pages);
  if(recognized?.matrix){item.type='matrix';item.sourcePrompt=item.prompt;item.prompt=recognized.prompt;item.matrix=recognized.matrix;item.options=[];item.answer=[];item.numericAnswer='';item.matrixImportRule=recognized.rule;item.issues=item.issues.filter(x=>!x.startsWith('This interaction or repeated answer bank'));item.issues.push('Matrix rows and columns were reconstructed. Verify every cell and supplied key against the source.');}
  else if(recognized?.reason){if(recognized.candidate)item.type='unsupported';item.issues.push(recognized.reason);}
 }
 const seen=new Set();for(const item of questions){if(seen.has(item.identity)){warnings.push('Duplicate question identity '+item.number+'. A section or boundary may be missing.');item.issues.push('Duplicate question number within this section.');}seen.add(item.identity);}
 // Preserve explicitly printed plot calibration from the introductory page.
 // Do not promote arbitrary cover prose (which could contain teaching answers).
 const calibration=/^(?:Each|One) (?:small|large) (?:horizontal |vertical )?(?:box|square) (?:represents|equals) \d+(?:\.\d+)? (?:milliseconds?|seconds?|minutes?|millivolts?)\.$/i;
 const firstQuestionPage=questions[0]?.sourceStart.page;
 const instructionBlocks=questions.some(q=>q.exhibits?.length)?coverage.filter(b=>['unassigned','section'].includes(b.role)&&b.page<firstQuestionPage&&calibration.test(b.text)):[];
 for(const b of instructionBlocks){b.role='instructions';b.reason='Printed plot calibration';}
 const instructions=instructionBlocks.map(b=>b.text).join('\n');
 const key=parseAnswerKey(keyLines,{documentId});warnings.push(...applyKey(questions,key));
 // Explain unsupported or unmatched key data without silently discarding its source.
 if(keySeen)for(const item of questions)if(item.keyStatus==='supplied-unmatched')item.issues.push('The document contains answer material, but no unambiguous key was associated with this question.');
 if(columnPages.length)warnings.push('Columns detected on page '+columnPages.join(', ')+'. Check reading order.');
 if(!questions.length)warnings.push('No numbered questions were detected. Set question pages or add questions using the source PDF.');
 if(!pages.some(p=>p.items.some(i=>i.text.trim())))warnings.push('This PDF has no readable text layer. Scanned pages require manual question entry.');
 const unassigned=coverage.filter(l=>l.role==='unassigned').map(l=>({id:l.id,text:l.text,page:l.page,reason:l.reason}));
 const counts=Object.fromEntries([...new Set(coverage.map(x=>x.role))].map(role=>[role,coverage.filter(x=>x.role===role).length]));
 return {questions,...(instructions?{instructions}:{}),warnings:[...new Set(warnings)],unassigned,columnPages,coverage,coverageCounts:counts,parserVersion:14,settings:{...settings},pageCount:pages.length};
}
