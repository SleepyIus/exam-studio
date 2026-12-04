import {validResponseGroups} from './response-groups.mjs';
import {questionContentLines} from './group-import.mjs';
const blankHeading=/^Blank\s*(\d{1,2})(?:\s*([:•·–—-])\s*(.*))?$/i;
const choice=/^(?:[○◯☐□]|\[\s*\])?\s*([A-Z])[).:]\s+(.+)$/;
const single=/^(?:choose|select)\s+(?:1|one)\.?$/i;
const onePerBlank=/one (?:selection|response|choice) per blank|one (?:choice|technique) from each bank|drop[ -]?down/i;
export function recognizeCloze(question,coverage,pages=[]){
 if(!/cloze|drop[ -]?down|one (?:selection|response|choice) per blank/i.test(question.sourceType||''))return null;
 let lines=questionContentLines(question,coverage);
 const reason=detail=>({reason:'Cloze: '+detail+' Compare the blanks with the source.'});
 // Separate horizontal banks using their explicit headings and original text
 // geometry. A continuation page or crossing text requires manual correction.
 const ids=new Set(lines.flatMap(c=>c.sourceIds||[]));
 const heads=pages.filter(p=>lines.some(c=>c.page===p.page)).flatMap(p=>(p.items||[]).filter(i=>i.eligible&&i.sourceIds?.some(id=>ids.has(id))&&blankHeading.test(i.text.trim())).map(i=>({...i,page:p.page})));
 if(heads.length>1&&heads.every(h=>h.page===heads[0].page&&Math.abs(h.y-heads[0].y)<3)){
  heads.sort((a,b)=>a.x-b.x);const page=pages[heads[0].page-1];
  if(!page||lines.some(c=>c.page>heads[0].page)||heads.some((h,i)=>i&&h.x-heads[i-1].x<40))return reason('Bank boundaries are ambiguous.');
  const before=lines.filter(c=>c.page<heads[0].page||c.y<heads[0].y-3),ordered=[];
  for(let col=0;col<heads.length;col++){
   const left=heads[col].x-2,right=heads[col+1]?heads[col+1].x-2:page.width;
   const items=page.items.filter(i=>i.eligible&&i.text.trim()&&i.sourceIds?.some(id=>ids.has(id))&&i.y>=heads[col].y-3&&i.x>=left&&i.x<right);
   if(items.some(i=>i.x+i.w>right+2))return reason('Text crosses blank-bank boundaries.');
   const rows=[];for(const item of items.sort((a,b)=>a.y-b.y||a.x-b.x)){let row=rows.find(r=>Math.abs(r.y-item.y)<2);if(!row){row={y:item.y,items:[]};rows.push(row);}row.items.push(item);}
   ordered.push(...rows.map(r=>({text:r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')})));
  }
  lines=[...before,...ordered];
 }
 const groups=[],prompt=[];let current=null;
 const globalSingle=onePerBlank.test(question.sourceType+' '+lines.map(l=>l.text).join(' '));
 for(const line of lines){
  const s=line.text.trim(),h=s.match(blankHeading);
  if(h){
   if(groups.some(g=>g.id==='blank'+Number(h[1])))return reason('Blank numbers repeat.');
   const suffix=(h[3]||'').trim(),instruction=/^(?:choose|select)\b/i.test(suffix);
   if(instruction&&!single.test(suffix))return reason('One selection per blank was not established.');
   current={id:'blank'+Number(h[1]),prompt:'Blank '+h[1]+(suffix&&!instruction?': '+suffix:''),mode:instruction||globalSingle?'single':null,choices:[]};groups.push(current);continue;
  }
  if(current&&!current.mode){if(single.test(s)){current.mode='single';continue;}return reason('One selection per blank was not established.');}
  if(/^(?:Answer(?:\(s\))?|Selection|Confidence|Notes)\s*[:_]/i.test(s)||(!current||current.choices.length)&&/^[_\s]+$/.test(s))continue;
  if(!current){prompt.push(s);continue;}
  const c=s.match(choice);
  if(c){if(current.choices.some(o=>o.label===c[1]))return reason('Choice labels repeat within a blank.');current.choices.push({id:c[1],label:c[1],text:c[2].replace(/^\[\s*\]\s*/,'')});}
  else if(current.choices.length)current.choices.at(-1).text+=' '+s;
  else current.prompt+=' '+s;
 }
 const stem=prompt.join(' '),markers=[...stem.matchAll(/\[(\d{1,2})\]/g)].map(m=>'blank'+Number(m[1]));
 if(!stem||!validResponseGroups(groups)||markers.some(id=>!groups.some(g=>g.id===id)))return reason('Text or choice banks are incomplete.');
 if(markers.length&&groups.some(g=>!markers.includes(g.id)))return reason('A blank bank has no matching numbered marker.');
 return {type:'cloze',prompt:stem,groups};
}
