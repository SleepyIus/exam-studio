const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9);
const box=b=>nums(b,4)&&b[2]>=0&&b[3]>=0;
export function validateExtraction(data){
 const fail=()=>{throw Error('Invalid PDF extraction diagnostics in backup.');};
 if(!data||data.version!==1||!Array.isArray(data.pages)||data.pages.length>250)fail();
 let count=0,chars=0;
 for(const [n,p] of data.pages.entries()){
  if(!p||p.page!==n+1||!nums(p.viewBox,4)||!nums(p.viewportTransform,6)||!nums(p.readingTransform,6)||![p.width,p.height,p.displayWidth,p.displayHeight,p.userUnit].every(x=>Number.isFinite(x)&&x>0&&x<=1e7)||![p.rotation,p.readingRotation].every(x=>[0,90,180,270].includes(x))||!p.fonts||typeof p.fonts!=='object'||Array.isArray(p.fonts)||Object.keys(p.fonts).length>5000||!Array.isArray(p.rawItems)||!Array.isArray(p.items))fail();
  for(const f of Object.values(p.fonts))if(!f||typeof f.family!=='string'||f.family.length>1000||typeof f.vertical!=='boolean'||![f.ascent,f.descent].every(x=>x===null||Number.isFinite(x)))fail();
  const ids=new Set();
  for(const r of p.rawItems){
   if(!r||typeof r.id!=='string'||r.id.length>100||ids.has(r.id)||typeof r.text!=='string'||!nums(r.transform,6)||![r.width,r.height].every(Number.isFinite)||typeof r.font!=='string'||typeof r.direction!=='string'||typeof r.hasEOL!=='boolean')fail();
   ids.add(r.id);chars+=r.text.length;
  }
  for(const i of p.items){
   if(!i||typeof i.text!=='string'||typeof i.font!=='string'||typeof i.direction!=='string'||typeof i.hasEOL!=='boolean'||typeof i.eligible!=='boolean'||typeof i.replacement!=='boolean'||!Array.isArray(i.sourceIds)||i.sourceIds.some(id=>!ids.has(id))||![i.x,i.y,i.w,i.h].every(Number.isFinite)||(i.displayBox!==undefined&&!box(i.displayBox))||(i.displayQuad!==undefined&&(!Array.isArray(i.displayQuad)||i.displayQuad.length!==4||i.displayQuad.some(p=>!nums(p,2)))))fail();
   chars+=i.text.length;
  }
  count+=p.rawItems.length+p.items.length;if(count>500000||chars>20000000)fail();
  validatePageEvidence(p,ids);
 }
 return data;
}
function validatePageEvidence(p,ids){
 const fail=()=>{throw Error('Invalid PDF layout evidence in backup.');};
 const str=(v,max=20000)=>typeof v==='string'&&v.length<=max;
 const refs=a=>Array.isArray(a)&&a.length<=500000&&a.every(id=>ids.has(id));
 const shapes=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(x=>x&&box(x.box)&&box(x.displayBox));
 const warnings=a=>Array.isArray(a)&&a.length<=1000&&a.every(s=>str(s));
 for(const i of p.items)if(i.readingBox!==undefined&&!box(i.readingBox)||i.regionId!==undefined&&!str(i.regionId,100)||i.tableId!==undefined&&!str(i.tableId,100)||i.layoutAside!==undefined&&typeof i.layoutAside!=='boolean')fail();
 for(const r of p.rawItems)if(r.markedIds!==undefined&&(!Array.isArray(r.markedIds)||r.markedIds.length>100||r.markedIds.some(id=>!str(id,1000))))fail();
 if(p.graphics!==undefined){const g=p.graphics;if(!g||!Array.isArray(g.lines)||g.lines.length>12000||g.lines.some(l=>![l.a,l.b,l.displayA,l.displayB].every(v=>nums(v,2))||typeof l.reliable!=='boolean')||!shapes(g.boxes,1000)||!shapes(g.images,500)||!shapes(g.marks,2000)||g.marks.some(m=>m.emptyControl!==undefined&&typeof m.emptyControl!=='boolean')||!Number.isInteger(g.curves)||g.curves<0||!warnings(g.warnings))fail();}
 if(p.tables!==undefined){if(!shapes(p.tables,50))fail();for(const t of p.tables){if(!str(t.id,100)||!Number.isInteger(t.rows)||t.rows<2||t.rows>31||!Number.isInteger(t.columns)||t.columns<2||t.columns>11||typeof t.reliable!=='boolean'||!str(t.reason)||!shapes(t.cells,341)||t.cells.length!==t.rows*t.columns)fail();const seen=new Set();for(const c of t.cells){const key=c.row+':'+c.column;if(!Number.isInteger(c.row)||c.row<0||c.row>=t.rows||!Number.isInteger(c.column)||c.column<0||c.column>=t.columns||seen.has(key)||!str(c.text)||!refs(c.sourceIds)||typeof c.closed!=='boolean'||typeof c.marked!=='boolean')fail();seen.add(key);}}}
 if(p.structure!==undefined){const s=p.structure;if(!s||!Array.isArray(s.nodes)||s.nodes.length>5000||!shapes(s.forms,500)||!warnings(s.warnings))fail();const nodeIds=new Set(s.nodes.map(n=>n.id));if(nodeIds.size!==s.nodes.length)fail();for(const n of s.nodes)if(!str(n.id,100)||!(n.parent===null||nodeIds.has(n.parent))||!str(n.role,100)||!str(n.alt)||!refs(n.sourceIds)||n.box!==undefined&&!box(n.box)||n.displayBox!==undefined&&!box(n.displayBox))fail();for(const f of s.forms)if(!str(f.id,100)||!str(f.name,1000)||!str(f.type,100)||!str(f.value)||typeof f.readOnly!=='boolean')fail();}
 if(p.layout!==undefined){const l=p.layout;if(!l||!shapes(l.regions,10000)||typeof l.ordered!=='boolean'||!warnings(l.warnings))fail();const regionIds=new Set(l.regions.map(r=>r.id));if(regionIds.size!==l.regions.length)fail();for(const [n,r] of l.regions.entries())if(!str(r.id,100)||r.order!==n||!['flow','heading','box','table','sidebar'].includes(r.kind)||!refs(r.sourceIds)||!Array.isArray(r.evidence)||r.evidence.some(x=>!str(x,100)))fail();for(const i of p.items)if(i.regionId!==undefined&&!regionIds.has(i.regionId))fail();}
 if(p.evidenceWarnings!==undefined&&!warnings(p.evidenceWarnings))fail();
}
export function validateSourceGeometry(exam){
 for(const name of ['extraction','keyExtraction'])if(exam[name]!==undefined)validateExtraction(exam[name]);
 const pageIds=exam.extraction?.pages.map(p=>new Set(p.rawItems.map(i=>i.id)));
 for(const c of exam.coverage||[]){
  if(c.displayBox!==undefined&&!box(c.displayBox))throw Error('Invalid source highlight geometry.');
  if(c.sourceText!==undefined&&typeof c.sourceText!=='string')throw Error('Invalid source text.');
  if(c.sourceIds!==undefined){const p=exam.extraction?.pages[c.page-1],ids=pageIds?.[c.page-1];if(!p||!Array.isArray(c.sourceIds)||c.sourceIds.some(id=>!ids.has(id)))throw Error('Invalid source text reference.');}
 }
}
export function diagnosticSummary(page,coverage=[]){
 const used=new Set(coverage.flatMap(c=>c.sourceIds||[]));return {rawItems:page.rawItems.length,normalizedItems:page.items.length,replacements:page.items.filter(i=>i.replacement).length,manualOrientation:page.items.filter(i=>i.text.trim()&&!i.eligible).length,unlinked:page.rawItems.filter(i=>i.text.trim()&&!used.has(i.id)).length,regions:page.layout?.regions.length||0,tables:page.tables?.length||0,tags:page.structure?.nodes.filter(n=>n.sourceIds.length).length||0,fields:page.structure?.forms.length||0,images:page.graphics?.images.length||0};
}
