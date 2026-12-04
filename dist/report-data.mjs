// Reports are saved separately from editable exam content and survive restarts.
// Validate them on backup restore before drawing any source coordinates.
export function validateReport(r) {
  const fail=()=>{throw Error('Invalid saved answered-exam report.');};
  const text=(s,max=200000)=>typeof s==='string'&&s.length<=max;
  const list=(a,max)=>Array.isArray(a)&&a.length<=max;
  const number=n=>Number.isFinite(n)&&Math.abs(n)<=1e7;
  const page=n=>Number.isInteger(n)&&n>=1&&n<=250;
  if(!r||r.version!==1||!text(r.id,100)||!text(r.title,10000)||!text(r.provenance,1000)||!Number.isFinite(r.startedAt)||!Number.isFinite(r.finishedAt)||!list(r.items,500)||!r.items.length||!list(r.sources,20)||!r.sources.length)fail();
  if(new Set(r.sources.map(s=>s.id)).size!==r.sources.length)fail();
  for(const s of r.sources)if(!text(s.id,200)||!text(s.title,10000)||!text(s.name,1000)||!text(s.sha256,64)||s.sha256&&!/^[a-f0-9]{64}$/.test(s.sha256))fail();
  const ids=new Set();
  for(const [index,i] of r.items.entries()) {
    if(!i||!text(i.id,200)||ids.has(i.id)||i.index!==index+1||!r.sources.some(s=>s.id===i.sourceId)||!['correct','incorrect','unanswered','ungraded'].includes(i.status)||typeof i.complete!=='boolean'||typeof i.flagged!=='boolean')fail();
    ids.add(i.id);
    for(const k of ['type','prompt','response','keyStatus','rationale','mapping','number','section','reference','reason'])if(!text(i[k]))fail();
    if(i.key!==null&&!text(i.key)||!list(i.pages,250)||i.pages.some(n=>!page(n))||!list(i.blocks,150)||i.blocks.some(b=>!b||!text(b.label)||!text(b.text)))fail();
    if(!list(i.exhibits,20)||i.exhibits.some(e=>!e||!page(e.page)||!text(e.title,10000)||!list(e.rect,4)||e.rect.length!==4||e.rect.some(n=>!Number.isFinite(n)||n<0||n>1)||e.rect[2]<=0||e.rect[3]<=0||e.rect[0]+e.rect[2]>1.000001||e.rect[1]+e.rect[3]>1.000001))fail();
    if(!list(i.marks,26)||i.marks.some(m=>!m||!page(m.page)||!text(m.label,100)||!list(m.quad,4)||m.quad.length!==4||m.quad.some(p=>!list(p,2)||p.length!==2||!p.every(number))))fail();
  }
  const s=r.score,graded=r.items.filter(i=>i.status!=='ungraded').length,correct=r.items.filter(i=>i.status==='correct').length;
  if(!s||s.graded!==graded||s.correct!==correct||s.ungraded!==r.items.length-graded||s.percent!==(graded?Math.round(correct/graded*100):null)||!Number.isInteger(s.unverified)||s.unverified<0||s.unverified>graded)fail();
  if(JSON.stringify(r).length>20*1024*1024)fail();
  return r;
}
