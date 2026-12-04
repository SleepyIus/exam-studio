import {validResponseGroups,completeGroupedResponse,isGrouped} from './response-groups.mjs';
const choice = /^(?:[○◯☐□]|\[\s*\])?\s*([A-Z](?:[1-9]\d?)?)[).:]\s+(.+)$/;
const selection = /^(?:choose|select)\s+(1|2|3|4|5|one|two|three|four|five|all that apply)\.?$/i;
const role = /^(?:(?:first|second|third|fourth) decision|(?:immediate (?:nursing )?)?actions(?: to (?:take(?: now)?|include))?|(?:immediate )?care components|(?:(?:most )?likely (?:current )?)?(?:condition|problem)|central problem|best-supported current condition|condition being treated|immediate response measures|response findings to trend|(?:findings|parameters) to monitor|monitor(?:ing (?:priorities|targets))?)(?:\s*[•·|–—-]\s*((?:choose|select)\s+.+))?$/i;
function mode(text) {
 text=text.replace(/^\((.*)\)$/,'$1');
 const m=text.match(selection);if(!m)return null;
 const n=Number(m[1])||({one:1,two:2,three:3,four:4,five:5})[m[1].toLowerCase()];
 return n?{mode:n===1?'single':'selectN',...(n>1?{selectCount:n}:{})}:{mode:'multiple'};
}
export function questionContentLines(question,coverage){
 let lines=coverage.filter(c=>c.questionId===question.id&&c.role==='question');
 const first=lines[0],header=first?.text.match(/^(?:(?:Question|Q)\s*)?\d+\s*[|/:.)-]?\s*(.*)$/i);
 if(header){const body=header[1].trim();if(body.toLowerCase()===(question.sourceType||'').trim().toLowerCase())lines=lines.slice(1);else lines=[{...first,text:body},...lines.slice(1)];}
 return lines;
}
// Only explicit group headings and selection instructions establish a bank.
// Ambiguous horizontal layouts are preserved for review rather than flattened.
export function recognizeGroups(question,coverage,pages=[]) {
 const type=/linked (?:decisions?|multiple response)/i.test(question.sourceType)?'linked':/bow[ -]?tie|select the condition, (?:two|2) immediate actions, and (?:two|2) parameters to monitor/i.test(question.sourceType+' '+question.prompt)?'bowtie':null;
 if(!type)return null;
 let lines=questionContentLines(question,coverage);
 const sourceIds=new Set(lines.flatMap(c=>c.sourceIds||[]));
 const rawHeadings=pages.filter(p=>lines.some(c=>c.page===p.page)).flatMap(p=>(p.items||[]).filter(i=>i.eligible&&i.sourceIds?.some(id=>sourceIds.has(id))&&role.test(i.text.trim())).map(i=>({...i,page:p.page})));
 const columns=rawHeadings.length===3?rawHeadings:lines.filter(c=>role.test(c.text.trim()));
 if(type==='bowtie'&&columns.length===3&&columns.every(c=>c.page===columns[0].page&&Math.abs(c.y-columns[0].y)<3)){
  if(lines.some(c=>c.page>columns[0].page))return {reason:'Response banks continue onto another page. Compare their boundaries with the source.'};
  columns.sort((a,b)=>a.x-b.x);
  const page=pages[columns[0].page-1],ids=new Set(lines.flatMap(c=>c.sourceIds||[]));
  if(!page||columns.some((c,i)=>i&&c.x-columns[i-1].x<40))return {reason:'Bow-tie column geometry is ambiguous.'};
  const before=lines.filter(c=>c.page<columns[0].page||c.y<columns[0].y-3),ordered=[];
  const footers=new Set(lines.filter(c=>/^(?:Record actions|Response by group)/i.test(c.text)).flatMap(c=>c.sourceIds||[]));
  for(let col=0;col<3;col++){
   const left=columns[col].x-2,right=(columns[col+1]?columns[col+1].x-2:page.width),items=page.items.filter(i=>i.eligible&&i.text.trim()&&i.sourceIds?.some(id=>ids.has(id))&&!i.sourceIds?.some(id=>footers.has(id))&&i.y>=columns[col].y-3&&i.x>=left&&i.x<right);
   if(items.some(i=>i.x+i.w>right+2))return {reason:'Bow-tie text crosses response-bank boundaries.'};
   const rows=[];for(const item of items.sort((a,b)=>a.y-b.y||a.x-b.x)){let row=rows.find(r=>Math.abs(r.y-item.y)<2);if(!row){row={...columns[col],y:item.y,items:[]};rows.push(row);}row.items.push(item);}
   ordered.push(...rows.map(r=>({...r,text:r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')})));
  }
  lines=[...before,...ordered];
 }
 const groups=[],prompt=[];
 let current=null,failed=false;
 for(const line of lines){
  const s=line.text.trim(),h=s.match(role);
  if(h){current={id:'g'+(groups.length+1),prompt:s.replace(/\s*[•·|–—-]\s*(?:choose|select)\s+.+$/i,''),choices:[],...mode(h[1]||'')};groups.push(current);continue;}
  if(current&&!current.mode){const m=mode(s);if(m){Object.assign(current,m);continue;}failed=true;break;}
  if(/^(?:Record actions|Response by group)/i.test(s))continue;
  if(/^(?:Selection|Answer(?:\(s\))?|Confidence|Notes)\s*[:_]/i.test(s)||/^[_\s]+$/.test(s))continue;
  if(!current){prompt.push(s);continue;}
  if(/^(?:\[[xX✓]\]|[✓☑])/.test(s)){failed=true;break;}
  const unlettered=s.match(/^\[\s*\]\s+(.+)$/);
  if(unlettered&&!choice.test(s)){if(current.choices.some(c=>!/^\d+$/.test(c.label))){failed=true;break;}const label=String(current.choices.length+1);current.choices.push({id:'choice'+label,label,text:unlettered[1]});continue;}
  const c=s.match(choice);
  if(c){if(current.choices.some(x=>x.label===c[1]||/^\d+$/.test(x.label))){failed=true;break;}current.choices.push({id:c[1],label:c[1],text:c[2].replace(/^\[\s*\]\s*/, '')});}
  else if(current.choices.length)current.choices.at(-1).text+=' '+s;
  else {failed=true;break;}
 }
 if(failed||!prompt.length||!validResponseGroups(groups)||(type==='bowtie'&&groups.length!==3))return {reason:'Response groups or their selection instructions could not be separated reliably. Compare with the source.'};
 return {type,groups,prompt:prompt.join(' ')};
}
function bankRole(text) {
 const t=text.toLowerCase();
 const blank=t.match(/^(?:blank\s*)?(\d+)(?:\s*:.*)?$/);if(blank)return 'blank-'+Number(blank[1]);
 if(/action|care component/.test(t))return 'actions';
 if(/condition|problem/.test(t))return 'condition';
 if(/monitor|findings to|response measures|response findings/.test(t))return 'monitor';
 return t.trim();
}
function keyParts(groups,text) {
 const clean=text.trim().replace(/\s*\([\w-]+\)$/,'').replace(/\s*\|\s*Reasoning task:.*$/i,'');
 const parts=clean.split(/\s*[|/;]\s*/);
 if(parts.length!==groups.length)return null;
 const key={};
 for(let i=0;i<parts.length;i++){
  let value=parts[i].trim(),group=groups[i];
  const named=value.match(/^(.+?):\s*(.+)$/)||value.match(/^(Problem|Actions|Monitor)\s+(.+)$/i);
  if(named){const matches=groups.filter(g=>bankRole(g.prompt)===bankRole(named[1])||g.choices.every(c=>c.label.match(/^([A-Z]+)[0-9]+$/)?.[1]===named[1]));
   if(matches.length!==1)return null;group=matches[0];value=named[2];}
  if(Object.hasOwn(key,group.id)||!/^[A-Z](?:[1-9]\d?)?(?:\s*[, +]\s*[A-Z](?:[1-9]\d?)?)*$/.test(value))return null;
  const labels=value.match(/[A-Z](?:[1-9]\d?)?/g);key[group.id]=labels.map(label=>group.choices.find(c=>c.label===label)?.id);
 }
 return completeGroupedResponse(groups,key)?key:null;
}
// Some checkbox banks have no source letters. Use explicit "Correct:" labels
// tied to the complete printed choice text, never semantic similarity to a
// shortened answer summary. Duplicate/conflicting marks invalidate the key.
function unletteredKey(q,lines) {
 const normalize=s=>s.replace(/\s+/g,' ').trim().toLowerCase();
 const key=Object.fromEntries(q.groups.map(g=>[g.id,[]])),seen=new Set();let group=null,invalid=false;
 for(const {text} of lines){
  const header=q.groups.filter(g=>normalize(text).startsWith(normalize(g.prompt)+' - select '));
  if(header.length===1){group=header[0];continue;}
  if(!group)continue;
  const m=text.match(/^(.+?):\s*(Correct|Incorrect)\s*:/i);if(!m)continue;
  const choices=group.choices.filter(c=>normalize(c.text)===normalize(m[1]));
  if(choices.length!==1){invalid=true;continue;}
  const id=group.id+':'+choices[0].id;if(seen.has(id))invalid=true;seen.add(id);
  if(m[2].toLowerCase()==='correct')key[group.id].push(choices[0].id);
 }
 return !invalid&&completeGroupedResponse(q.groups,key)?key:null;
}
export function applyUnletteredKeys(questions,lines){
 const candidates=questions.filter(q=>isGrouped(q)&&q.groups.every(g=>g.choices.every(c=>/^\d+$/.test(c.label))));
 const blocks=new Map(candidates.map(q=>[q,[]])),ambiguous=new Set();let active=null;
 for(const line of lines){
  const s=line.text.trim();
  const m=s.match(/^(\d{1,3})[.)]\s+Most likely condition\b/i)||s.match(/^(?:Question|Review|Q)\s*(\d{1,3})\s*[|:]/i);
  if(m){const matches=candidates.filter(q=>Number(q.number)===Number(m[1])&&(!line.sectionId||q.sectionId===line.sectionId));if(matches.length>1)for(const q of matches)ambiguous.add(q);active=matches.length===1?matches[0]:null;}
  else if(/^(?:\d+[.)]\s|Source:|Source registry|References|Appendix)/i.test(s))active=null;
  if(active)blocks.get(active).push(line);
 }
 for(const [q,block]of blocks){if(!block.length&&!ambiguous.has(q))continue;const key=ambiguous.has(q)?null:unletteredKey(q,block);q.groupKey=key||{};q.keySourcePage=block[0]?.page;q.keyConfirmed=false;q.keyStatus=key?'candidate':'supplied-unreadable';
  const start=block.findIndex(l=>/^(?:Why|Rationale):/i.test(l.text));q.rationale=block.slice(start>=0?start:1).map(l=>l.text).join('\n');if(!key)q.issues.push('The unlettered banks do not have a complete, unambiguous key using exact choice text.');
 }
}
// Repeated source IDs are resolved only within the matching section. Compare
// quick-key and explicit rationale-key evidence; conflicts stay ungraded.
export function applyGroupedKeys(questions,lines) {
 const candidates=questions.filter(isGrouped),evidence=new Map(candidates.map(q=>[q,[]]));
 let active=null,rationale=[],isRationale=false;
 const finish=()=>{if(active&&isRationale&&rationale.length)active.rationale=rationale.join('\n');rationale=[];};
 const match=(n,section)=>{const qs=candidates.filter(q=>Number(q.number)===Number(n)&&(!section||q.sectionId===section));if(qs.length>1)for(const q of qs)evidence.get(q).push({invalid:true});return qs.length===1?qs[0]:null;};
 const add=(q,raw,line)=>{if(q.type==='cloze')raw=raw.replace(/^(?:drop[ -]?down\s*\/\s*cloze(?: adaptation)?|two-blank cloze)\s+/i,'');const key=keyParts(q.groups,raw);if(key)evidence.get(q).push({key,page:line.page});else evidence.get(q).push({invalid:true});};
 for(let index=0;index<lines.length;index++){
  const line=lines[index],s=line.text.trim();
  const addWrapped=(q,raw)=>{
   if(!keyParts(q.groups,raw)&&raw.includes(':')&&/[|/;]/.test(raw)){
    let joined=raw;
    for(let offset=1;offset<=2&&index+offset<lines.length;offset++){
     const next=lines[index+offset].text.trim();
     if(/^(?:Question|Review|Q\s*\d|\d+[.) /]|Answer|Key|Correct)/i.test(next))break;
     joined+=' '+next;
     if(keyParts(q.groups,joined)){add(q,joined,line);index+=offset;return;}
    }
   }
   add(q,raw,line);
  };
  if(/^(?:source (?:registry|locator|map)|sources and clinical notes|blueprint|coverage|references|appendix|course topic.*source notes)/i.test(s)){finish();active=null;isRationale=false;continue;}
  let m=s.match(/^(\d{1,3})\s*\/\s*.+?\s*[•·]\s*(.+)$/);
  if(m){finish();active=match(m[1],line.sectionId);isRationale=true;if(active)addWrapped(active,m[2]);continue;}
  m=s.match(/^(?:Question|Q|Review)\s*(\d{1,3})\s*[|:]\s*.+$/i);
  if(m){finish();active=match(m[1],line.sectionId);isRationale=true;continue;}
  const tagged=s.match(/^(\d{1,3})[.)]\s+(.+?)\s+\([\w-]+\)$/);
  if(tagged){finish();active=match(tagged[1],line.sectionId);isRationale=true;if(active)addWrapped(active,tagged[2]);continue;}
  m=s.match(/^(\d{1,3})[.)]?\s+(.+)$/);
  if(m&&!isRationale){const q=match(m[1],line.sectionId);active=null;if(q&&(/[|/;]/.test(m[2])||q.type==='cloze'&&(/:/.test(m[2])||q.groups.length===1&&/^[A-Z]$/.test(m[2].trim()))))addWrapped(q,m[2]);else if(q&&/^Bow-tie$/i.test(m[2]))active=q;continue;}
  if(active&&!isRationale&&/[|/;]/.test(s)){addWrapped(active,s);active=null;continue;}
  const answer=s.match(/^(?:Correct\s+(?:answer|response)|Answer|Key)\s*:\s*(.+)$/i);
  if(answer&&active){addWrapped(active,answer[1]);continue;}
  if(active&&isRationale)rationale.push(s);
 }
 finish();
 for(const q of candidates){
  const found=evidence.get(q),signature=k=>JSON.stringify(q.groups.map(g=>[...(k[g.id]||[])].sort()));
  if(!found.length)continue;
  q.groupKey={};q.keyConfirmed=false;q.reviewed=false;
  q.issues=q.issues.filter(issue=>!issue.startsWith('Grouped answer keys conflict'));
  if(found.length&&!found.some(e=>e.invalid)&&new Set(found.map(e=>signature(e.key))).size===1){q.groupKey=found[0].key;q.keyStatus='candidate';q.keySourcePage=found[0].page;}
  else if(found.length){q.keyStatus='supplied-unreadable';q.issues.push('Grouped answer keys conflict or do not match every group. Keep this question ungraded until corrected.');}
 }
}
