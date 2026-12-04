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
 }
 return data;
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
 const used=new Set(coverage.flatMap(c=>c.sourceIds||[]));return {rawItems:page.rawItems.length,normalizedItems:page.items.length,replacements:page.items.filter(i=>i.replacement).length,manualOrientation:page.items.filter(i=>i.text.trim()&&!i.eligible).length,unlinked:page.rawItems.filter(i=>i.text.trim()&&!used.has(i.id)).length};
}
