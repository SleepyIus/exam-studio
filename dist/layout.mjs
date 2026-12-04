import {unionBoxes} from './pdf-geometry.mjs';
import {contains,itemBox} from './pdf-evidence.mjs';
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]||12;
const heading=t=>/^(?:(?:Question|Q)\s*\d+|\d+\s*[.):]\s)/i.test(t);
// Geometry is local to each region. Wide headings divide bands; persistent
// whitespace divides columns. Tables and drawn boxes remain indivisible blocks.
export function analyzeLayout(page){
 // Re-analysis must not retain a previous region or sidebar assignment.
 for(const item of page.items){delete item.regionId;delete item.layoutAside;}
 const items=page.items.filter(i=>i.eligible&&i.text.trim()),font=median(items.map(i=>i.h)),warnings=[];
 if(!items.length)return {regions:[],ordered:false,warnings};
 const nodes=[],claimed=new Set(),protect=(group,kind,evidence)=>{if(!group.length)return;group.forEach(i=>claimed.add(i));nodes.push({items:group,box:unionBoxes(group.map(itemBox)),kind,evidence,h:median(group.map(i=>i.h))});};
 for(const t of page.tables||[])protect(items.filter(i=>i.tableId===t.id),'table',t.id);
 const taggedTables=page.structure?.nodes.filter(n=>n.role==='Table'&&n.sourceIds.length)||[];
 for(const t of taggedTables)protect(items.filter(i=>!claimed.has(i)&&i.sourceIds.some(id=>t.sourceIds.includes(id))),'table',t.id);
 for(const b of (page.graphics?.boxes||[]).filter(b=>b.reliable&&b.box[2]>60&&b.box[3]>font*3&&b.box[2]<page.width*.95).sort((a,b)=>a.box[2]*a.box[3]-b.box[2]*b.box[3])){
  const group=items.filter(i=>!claimed.has(i)&&contains(b.box,itemBox(i)));
  if(group.length>=3)protect(group,'box',b.id);
 }
 const loose=items.filter(i=>!claimed.has(i)).sort((a,b)=>a.y-b.y||a.x-b.x),rows=[];
 for(const i of loose){let row=rows.find(r=>Math.abs(r.y-i.y)<Math.max(2,i.h*.22));if(!row){row={y:i.y,items:[]};rows.push(row);}row.items.push(i);}
 for(const row of rows){let run=[];const flush=()=>{if(run.length){nodes.push({items:run,box:unionBoxes(run.map(itemBox)),kind:'text',h:median(run.map(i=>i.h))});run=[];}};for(const i of row.items.sort((a,b)=>a.x-b.x)){const last=run.at(-1);if(last&&i.x-last.x-last.w>Math.max(18,font*1.5))flush();run.push(i);}flush();}
 const output=[];let splitCount=0;
 const emit=(ns,kind='flow')=>{if(!ns.length)return;const group=ns.flatMap(n=>n.items),sourceIds=group.flatMap(i=>i.sourceIds),note=page.structure?.nodes.find(n=>/^(?:Aside|Note)$/.test(n.role)&&n.sourceIds.length&&sourceIds.length===n.sourceIds.length&&n.sourceIds.every(id=>sourceIds.includes(id)))||(kind==='box'&&!group.some(i=>heading(i.text)));
  const id=`p${page.page}-region${output.length}`,record={id,order:output.length,kind:note?'sidebar':kind,box:unionBoxes(group.map(itemBox)),displayBox:unionBoxes(group.map(i=>i.displayBox)),sourceIds,evidence:ns.filter(n=>n.evidence).map(n=>n.evidence)};output.push(record);group.forEach(i=>{i.regionId=id;if(note)i.layoutAside=true;});};
 const enough=ns=>new Set(ns.flatMap(n=>n.items.map(i=>Math.round(i.y/3)))).size>=3&&ns.some(n=>n.box[2]>=55);
 const recurse=(ns,depth=0)=>{
  if(!ns.length)return;if(depth>8){emit(ns);return;}
  const box=unionBoxes(ns.map(n=>n.box)),wide=ns.filter(n=>n.kind==='text'&&(n.box[2]>box[2]*.72||n.h>font*1.22)),base=ns.filter(n=>!wide.includes(n));
  const taggedHeading=n=>page.structure?.nodes.some(t=>/^H[1-6]?$/.test(t.role)&&t.sourceIds.length&&n.items.every(i=>i.sourceIds.every(id=>t.sourceIds.includes(id))));
  // A short question label can start a full-width band below a multi-column
  // response bank. Require a nearby, aligned wide stem as geometric evidence;
  // a question heading inside an ordinary column is not a page-wide boundary.
  // An explicitly labeled bow-tie with three aligned selection instructions
  // also establishes a full-width response bank before the next question.
  const followsExplicitBowtie=n=>{
   const prior=items.filter(i=>heading(i.text)&&/bow[ -]?tie/i.test(i.text)&&Math.abs(i.x-n.box[0])<font&&i.y<n.box[1]).at(-1);
   if(!prior)return false;
   const limits=items.filter(i=>i.y>prior.y&&i.y<n.box[1]&&/^\(?Select [1-5]\)?$/i.test(i.text.trim()));
   return limits.length===3&&limits.every(i=>Math.abs(i.y-limits[0].y)<3)&&new Set(limits.map(i=>Math.round(i.x/20))).size===3;
  };
  const startsFullWidthQuestion=n=>heading(n.items.map(i=>i.text).join(' '))&&(followsExplicitBowtie(n)||ns.some(x=>x!==n&&x.kind==='text'&&x.box[2]>box[2]*.72&&Math.abs(x.box[0]-n.box[0])<font&&x.box[1]>=n.box[1]+n.box[3]&&x.box[1]-n.box[1]<font*4));
  const separator=ns.find(n=>n.kind==='text'&&n.box[0]<=box[0]+font&&((!heading(n.items.map(i=>i.text).join(' '))&&(n.h>font*1.22||taggedHeading(n)))||startsFullWidthQuestion(n))&&ns.every(x=>x===n||x.box[1]+x.box[3]<=n.box[1]||x.box[1]>=n.box[1]+n.box[3]));
  if(separator){recurse(ns.filter(n=>n.box[1]+n.box[3]<=separator.box[1]),depth+1);emit([separator],'heading');recurse(ns.filter(n=>n!==separator&&n.box[1]>=separator.box[1]+separator.box[3]),depth+1);return;}
  const intervals=base.map(n=>[n.box[0],n.box[0]+n.box[2]]).sort((a,b)=>a[0]-b[0]),merged=[];for(const range of intervals){const last=merged.at(-1);if(last&&range[0]<=last[1])last[1]=Math.max(last[1],range[1]);else merged.push([...range]);}
  const gaps=merged.slice(1).map((r,i)=>[merged[i][1],r[0]]).filter(([a,b])=>b-a>=Math.max(18,font*1.5)).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
  for(const gap of gaps){const cut=(gap[0]+gap[1])/2,left=ns.filter(n=>n.box[0]+n.box[2]<=cut),right=ns.filter(n=>n.box[0]>=cut),cross=ns.filter(n=>!left.includes(n)&&!right.includes(n));if(!enough(left)||!enough(right)||cross.some(n=>!wide.includes(n)))continue;
   if(cross.length){const sorted=cross.sort((a,b)=>a.box[1]-b.box[1]);let remaining=ns.filter(n=>!cross.includes(n));let valid=true;for(const n of sorted)if(remaining.some(x=>x.box[1]<n.box[1]+n.box[3]&&x.box[1]+x.box[3]>n.box[1]))valid=false;if(!valid)continue;for(const n of sorted){const above=remaining.filter(x=>x.box[1]+x.box[3]<=n.box[1]);recurse(above,depth+1);emit([n],'heading');remaining=remaining.filter(x=>!above.includes(x));}recurse(remaining,depth+1);return;}
   // Narrow marker/header columns are table evidence, not independent prose.
   if(ns.some(n=>n.items.some(i=>/\[\s*\]|[☐□]/.test(i.text))))continue;
   splitCount++;recurse(left,depth+1);recurse(right,depth+1);return;
  }
  const sorted=[...ns].sort((a,b)=>a.box[1]-b.box[1]),bands=[];let bottom=-Infinity;
  for(let i=0;i<sorted.length;i++){if(i&&sorted[i].box[1]-bottom>font*2.6)bands.push(i);bottom=Math.max(bottom,sorted[i].box[1]+sorted[i].box[3]);}
  if(bands.length){let first=0;for(const stop of [...bands,sorted.length]){recurse(sorted.slice(first,stop),depth+1);first=stop;}return;}
  if(ns.length===1&&ns[0].kind!=='text')emit(ns,ns[0].kind);else emit(ns);
 };
 recurse(nodes);
 // Tags corroborate reading order. Conflicting tags never silently reorder text.
 const rank=new Map(output.flatMap((r,n)=>r.sourceIds.map(id=>[id,n]))),leaves=(page.structure?.nodes||[]).filter(n=>n.sourceIds.length&&!page.structure.nodes.some(child=>child.parent===n.id&&child.sourceIds.length));let last=-1;
 for(const n of leaves){const positions=n.sourceIds.map(id=>rank.get(id)).filter(x=>x!==undefined);if(!positions.length)continue;const first=Math.min(...positions);if(first<last){warnings.push('Tagged reading order disagrees with geometric regions; review the source.');break;}last=first;}
 if(output.some(r=>r.kind==='sidebar'))warnings.push('Sidebar or unassociated boxed text is kept separately for source review.');
 return {regions:output,ordered:splitCount>0,columns:splitCount+1,warnings};
}
