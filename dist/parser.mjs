import {blankQuestion} from './core.mjs';

const questionStart=/^(?:(?:question\s+|q\s*)(\d{1,3})(?:\s*[.):\-])?\s*(.*)|(\d{1,3})\s*[.):\-]\s+(.+))$/i;
const choiceStart=/^\(?([A-Ha-h])\s*[).:]\s+(.+)$/;
const keyHeading=/^(?:answer\s*key|correct\s*answers|answers\s*(?:and\s*rationales)?)\s*:?\s*$/i;
const inlineAnswer=/^(?:correct\s*answer(?:s)?|answer(?:s)?)\s*:\s*(.+)$/i;
const rationaleStart=/^(?:rationale|explanation)\s*:\s*(.*)$/i;
const clean=s=>s.replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();

// Geometric ordering keeps PDF content-stream order from becoming reading order.
export function linesFromPages(pages) {
  const repeated=new Map();
  const grouped=pages.map((p,index)=>{
    const rows=[];
    for(const item of [...p.items].filter(i=>i.text.trim()).sort((a,b)=>a.y-b.y||a.x-b.x)) {
      let row=rows.find(r=>Math.abs(r.y-item.y)<Math.max(2,item.h*.22));
      if(!row){row={y:item.y,items:[]};rows.push(row);} row.items.push(item);
    }
    const segments=[];
    for(const row of rows) {
      let segment=null;
      for(const item of row.items.sort((a,b)=>a.x-b.x)) {
        if(!segment || item.x-segment.end>Math.max(32,item.h*3)) {
          if(segment)segments.push(segment);
          segment={text:item.text,x:item.x,end:item.x+item.w,y:row.y,page:index+1,width:p.width,column:0};
        } else {
          const gap=item.x-segment.end;
          segment.text+=(gap>1.2&&!segment.text.endsWith(' ')?' ':'')+item.text;
          segment.end=Math.max(segment.end,item.x+item.w);
        }
      }
      if(segment)segments.push(segment);
    }
    for(const s of segments) {
      s.text=clean(s.text);
      s.edge=s.y<p.height*.1||s.y>p.height*.95;
      if(s.edge){const key=s.text.replace(/\d+/g,'#');if(!repeated.has(key))repeated.set(key,new Set());repeated.get(key).add(index);}
    }
    return segments;
  });
  let columnPages=[];
  const lines=grouped.flatMap((segments,index)=>{
    segments=segments.filter(s=>!(/^page\s+\d+(?:\s+of\s+\d+)?$/i.test(s.text)&&s.edge)&&!(s.edge&&!questionStart.test(s.text)&&!choiceStart.test(s.text)&&(repeated.get(s.text.replace(/\d+/g,'#'))?.size||0)>1));
    const starts=segments.filter(s=>questionStart.test(s.text));
    const width=pages[index].width;
    const left=starts.filter(s=>s.x<width*.35),right=starts.filter(s=>s.x>width*.43);
    if(left.length && right.length && Math.min(...right.map(s=>s.x))-Math.max(...left.map(s=>s.x))>width*.25) {
      const split=(Math.max(...left.map(s=>s.x))+Math.min(...right.map(s=>s.x)))/2;
      columnPages.push(index+1);
      return [segments.filter(s=>s.x<split),segments.filter(s=>s.x>=split)].flatMap((col,c)=>col.map(s=>({...s,column:c})).sort((a,b)=>a.y-b.y||a.x-b.x));
    }
    return segments.sort((a,b)=>a.y-b.y||a.x-b.x);
  });
  return {lines,columnPages};
}

function expandInlineChoices(line) {
  const text=line.text;
  const matches=[...text.matchAll(/(?:^|\s{1,})\(?([A-H])\s*[).:]\s+/g)];
  if(matches.length<2||matches[0].index>2) return [line];
  return matches.map((m,i)=>({...line,text:text.slice(m.index,matches[i+1]?.index??text.length).trim()}));
}
function keyValue(text) {
  const raw=text.trim().replace(/[.;]$/,'');
  if(/^[A-H](?:\s*(?:,|&|and|\/|\s)\s*[A-H])*$/i.test(raw)) return {answer:raw.toUpperCase().match(/[A-H]/g)};
  if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw))return {numericAnswer:raw};
  return null;
}
export function parseAnswerKey(lines) {
  const entries=new Map(),issues=[];
  let previous=null;
  for(const line of lines) {
    const text=typeof line==='string'?line:line.text;
    if(keyHeading.test(text)||!text.trim())continue;
    const rat=text.match(rationaleStart);
    if(rat&&previous){previous.rationale=rat[1];continue;}
    const matches=[...text.matchAll(/(?:^|\s{2,}|;\s*|,\s*(?=\d+[.):]))(?:question\s+)?(\d{1,3})\s*[.):\-]\s*(.*?)(?=(?:\s{2,}|;\s*|,\s*)(?:\d{1,3})\s*[.):\-]|$)/gi)];
    if(!matches.length){issues.push('Unrecognized key text: '+text);continue;}
    for(const m of matches){
      const parts=m[2].split(/\s+(?:rationale|explanation)\s*:\s*/i);
      const value=keyValue(parts[0]);
      if(!value){issues.push('Could not interpret the answer for question '+m[1]+': '+m[2]);continue;}
      const entry={...value,rationale:parts[1]||''};
      if(entries.has(m[1])){issues.push('Duplicate answer-key entry for question '+m[1]+'.');entry.conflict=true;}
      entries.set(m[1],entry);previous=entry;
    }
  }
  return {entries,issues};
}
export function applyKey(questions,key) {
  const warnings=[...key.issues];
  for(const [number,entry] of key.entries) {
    const matches=questions.filter(q=>q.number===number);
    for(const q of matches){q.keyConfirmed=false;q.reviewed=false;}
    if(matches.length!==1){warnings.push('Key entry '+number+' does not match exactly one question.');continue;}
    const q=matches[0];
    if(entry.conflict){q.issues.push('Conflicting answer-key entries. Confirm manually.');continue;}
    if(entry.answer){
      if(q.type==='numeric'){q.issues.push('Letter answer key conflicts with numeric question.');continue;}
      q.answer=entry.answer;
    }
    if(entry.numericAnswer!==undefined){
      if(q.options.length){q.issues.push('Numeric answer key conflicts with answer choices.');continue;}
      q.type='numeric';q.numericAnswer=entry.numericAnswer;
    }
    if(entry.rationale)q.rationale=entry.rationale;
    q.keyConfirmed=false;q.reviewed=false;
  }
  return warnings;
}
export function parseExam(pages) {
  const {lines,columnPages}=linesFromPages(pages);
  const questions=[],unassigned=[],keyLines=[],warnings=[];
  let q=null,inKey=false,part='prompt';
  for(const original of lines) for(const line of expandInlineChoices(original)) {
    const text=line.text;
    if(keyHeading.test(text)){inKey=true;continue;}
    if(inKey){keyLines.push(line);continue;}
    const match=text.match(questionStart);
    const start=match?[match[0],match[1]??match[3],match[2]??match[4]]:null;
    if(start&&!(q&&line.column===q.sourceStart.column&&line.x>q.sourceStart.x+18&&!/^(?:question|q\s*\d)/i.test(text))){
      q=blankQuestion(start[1]);q.options=[];q.prompt=start[2];q.pages=[line.page];q.sourceStart={page:line.page,y:line.y,x:line.x,column:line.column};questions.push(q);part='prompt';continue;
    }
    if(!q){unassigned.push(line);continue;}
    if(!q.pages.includes(line.page))q.pages.push(line.page);
    const ans=text.match(inlineAnswer);
    if(ans){const value=keyValue(ans[1]);if(value)Object.assign(q,value);else q.issues.push('Unrecognized inline answer: '+ans[1]);part='key';continue;}
    const rat=text.match(rationaleStart);
    if(rat){q.rationale=rat[1];part='rationale';continue;}
    if(part==='rationale'){q.rationale+=' '+text;continue;}
    const opt=text.match(choiceStart);
    if(opt){q.options.push({label:opt[1].toUpperCase(),text:opt[2]});part='choice';continue;}
    if(part==='choice'&&q.options.length)q.options.at(-1).text+=' '+text;
    else if(part==='key')q.issues.push('Text after the answer needs checking: '+text);
    else q.prompt+=' '+text;
  }
  for(const item of questions) {
    const prompt=item.prompt;
    const count=prompt.match(/(?:select|choose)\s+(?:exactly\s+)?(\d+|one|two|three|four|five|six)\b/i);
    if(/bow[ -]?tie|matrix|drop[ -]?down|drag[ -]?(?:and[ -]?)?drop|highlight|hot[ -]?spot|ordered response|place.*(?:order|sequence)|for each.*(?:row|finding|statement)/i.test(prompt)) {
      item.type='unsupported';item.issues.push('An advanced interaction may be present. This prototype supports basic choice and numeric questions.');
    } else if(/select all that apply|choose all that apply|multiple responses/i.test(prompt)) item.type='multiple';
    else if(count){item.type='selectN';item.selectCount=Number(count[1])||({one:1,two:2,three:3,four:4,five:5,six:6})[count[1].toLowerCase()];}
    else if(!item.options.length && (/calculate|numeric|fill.{0,8}blank|round.*(?:nearest|decimal)|\banswer in\b/i.test(prompt)||item.numericAnswer!==''))item.type='numeric';
    else item.type='single';
    if(item.type==='single'&&!item.options.length)item.issues.push('No answer choices were recognized. This may be a continuation or a different question type.');
    if(item.options.some((o,i)=>o.label!==String.fromCharCode(65+i)))item.issues.push('Choice labels are not consecutive. Check the original.');
    if(item.pages.length>1)item.issues.push('Content spans multiple pages. Check the boundary.');
  }
  const seen=new Set();
  for(const item of questions){if(seen.has(item.number))warnings.push('Duplicate question number '+item.number+'.');seen.add(item.number);}
  for(let i=1;i<questions.length;i++)if(Number(questions[i].number)!==Number(questions[i-1].number)+1)warnings.push('Check numbering between '+questions[i-1].number+' and '+questions[i].number+'.');
  if(columnPages.length)warnings.push('Columns detected on page '+columnPages.join(', ')+'. Check reading order.');
  if(!questions.length)warnings.push('No numbered questions were detected. You can add questions manually using the source PDF.');
  if(!pages.some(p=>p.items.some(i=>i.text.trim())))warnings.push('This PDF has no readable text layer. Scanned pages require manual question entry in this AI-free prototype.');
  warnings.push(...applyKey(questions,parseAnswerKey(keyLines)));
  return {questions,warnings:[...new Set(warnings)],unassigned:unassigned.map(l=>({text:l.text,page:l.page})),columnPages};
}
