import {reportSections, sourceHash} from './attempt-report.mjs';
import {validateReport} from './report-data.mjs';

const assetNames=['NotoSans-Regular.ttf','NotoSansMath-Regular.ttf','NotoSansSymbols2-Regular.ttf'];
const readAsset=async name=>{const response=await fetch(new URL('./vendor/export/'+name,import.meta.url));if(!response.ok)throw Error('PDF fonts could not be loaded. Try again or download text.');return new Uint8Array(await response.arrayBuffer());};
async function dependencies(loadAsset) {
  const [pdf,kit,...bytes]=await Promise.all([import('./vendor/export/pdf-lib.mjs'),import('./vendor/export/fontkit.mjs'),...assetNames.map(loadAsset)]);
  return {pdf,fontkit:kit.default,bytes};
}
// Export sources must still be byte-for-byte identical to the source recorded
// at submission. Restoring a backup changes exam IDs, so match by digest.
export async function matchingSources(exam,report) {
  const candidates=(exam.sourceBundles || [exam]).filter(s=>s.source?.bytes), matches=new Map();
  for(const candidate of candidates) {
    const hash=await sourceHash(candidate.source.bytes);
    for(const s of report.sources)if(s.sha256&&s.sha256===hash)matches.set(s.id,candidate.source);
  }
  return matches;
}
async function writer(doc,deps) {
  doc.registerFontkit(deps.fontkit);
  const fonts=await Promise.all(deps.bytes.map(b=>doc.embedFont(b,{subset:true})));
  const sets=fonts.map(f=>new Set(f.getCharacterSet())), cache=new Map(), {rgb}=deps.pdf;
  const ink=rgb(.10,.19,.17),green=rgb(.08,.29,.24),gray=rgb(.32,.37,.35);
  let page,y,currentQuestion='';
  function fontFor(char) {
    if(cache.has(char))return cache.get(char);
    const index=sets.findIndex(s=>s.has(char.codePointAt(0)));
    if(index<0)throw Error(`PDF font does not support U+${char.codePointAt(0).toString(16).toUpperCase()}. Download text to preserve the exact character.`);
    const font=fonts[index];cache.set(char,font);return font;
  }
  // Layout repeatedly measures the same characters at different font sizes.
  // Cache unit advances rather than asking fontkit to shape each one again.
  const advances=new Map();
  const width=(text,size)=>Array.from(text).reduce((n,c)=>{
    if(!advances.has(c))advances.set(c,fontFor(c).widthOfTextAtSize(c,1));
    return n+advances.get(c)*size;
  },0);
  function draw(text,x,baseline,size,color) {
    let run='',font=null;
    const flush=()=>{if(run){page.drawText(run,{x,y:baseline,size,font,color});x+=font.widthOfTextAtSize(run,size);run='';}};
    for(const c of text){const f=fontFor(c);if(f!==font){flush();font=f;}run+=c;}flush();
  }
  function nextPage(){page=doc.addPage([612,792]);y=735;draw('EXAM STUDIO  /  ANSWERED REPORT',44,762,9,green);page.drawLine({start:{x:44,y:751},end:{x:568,y:751},thickness:.6,color:rgb(.78,.83,.81)});if(currentQuestion){draw(currentQuestion+' (continued)',44,y,9,gray);y-=22;}}
  const room=height=>{if(!page||y-height<48)nextPage();};
  function lines(text,size) {
    const result=[];
    for(const paragraph of String(text).replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){
      let line='';
      for(const token of paragraph.match(/\S+\s*|\s+/gu)||['']){
        if(width(line+token,size)<=522){line+=token;continue;}
        if(line){result.push(line.trimEnd());line='';}
        for(const char of token){if(width(line+char,size)>522){result.push(line);line='';}line+=char;}
      }
      result.push(line.trimEnd());
    }
    return result;
  }
  function text(value,size=10.5,color=ink) {for(const line of lines(value,size)){room(size*1.5);draw(line,44,y,size,color);y-=size*1.5;}}
  function startQuestion(section,following) {
    currentQuestion='';
    const estimate=[section,...following].reduce((n,s)=>n+lines(s.label,s.question?14:10).length*(s.question?21:15)+3+lines(s.text,10.5).length*15.75+10+(s.question?10:0),0);
    // Keep a short question together. Longer questions flow naturally, with a
    // continuation label on each following page instead of orphaned responses.
    room(estimate<=650?estimate:100);
    currentQuestion=section.label.split(' - ')[0];
  }
  async function section(s,resolveExhibit) {
    const height=lines(s.label,s.question?14:10).length*(s.question?21:15)+3+lines(s.text,10.5).length*15.75+10;
    room(Math.min(height,200)+(s.question?10:0));if(s.question)y-=10;
    text(s.label,s.question?14:10,green);y-=3;text(s.text);y-=10;
    if(s.exhibit){
      const bytes=await resolveExhibit?.(s.exhibit);
      if(bytes){const image=await doc.embedPng(bytes),scale=Math.min(522/image.width,590/image.height,1),w=image.width*scale,h=image.height*scale;room(h+15);page.drawImage(image,{x:44,y:y-h,width:w,height:h});y-=h+16;}
      else text('Exhibit image unavailable in this export. Use the referenced original PDF.',10,gray);
    }
  }
  function finish(){const pages=doc.getPages();pages.forEach((p,index)=>{page=p;draw(`Exam Studio  |  ${index+1} of ${pages.length}`,44,25,8,gray);});}
  return {section,finish,startQuestion};
}
export async function answeredPDF(report,options={}) {
  validateReport(report);
  const deps=await dependencies(options.loadAsset || readAsset),doc=await deps.pdf.PDFDocument.create();
  doc.setTitle(report.title+' - answered report');doc.setCreator('Exam Studio');
  const layout=await writer(doc,deps),sections=reportSections(report,options);
  for(const [i,s] of sections.entries()){
    if(s.question){const next=sections.findIndex((x,j)=>j>i&&x.question);layout.startQuestion(s,sections.slice(i+1,next<0?undefined:next));}
    await layout.section(s,options.resolveExhibit);options.onProgress?.(i+1,sections.length);
    if(i%20===0&&typeof window!=='undefined')await new Promise(resolve=>setTimeout(resolve,0));
  }
  layout.finish();return doc.save();
}
export async function annotatedPDF(report,sourceId,bytes,options={}) {
  validateReport(report);
  const source=report.sources.find(s=>s.id===sourceId);
  if(!source?.sha256 || await sourceHash(bytes)!==source.sha256)throw Error('The original PDF is missing or has changed. Use the answered report instead.');
  const {PDFDocument,rgb}=await import('./vendor/export/pdf-lib.mjs');
  let doc;
  try{doc=await PDFDocument.load(new Uint8Array(bytes));}catch{throw Error('This original PDF cannot be annotated. Use the answered report instead.');}
  const originalPageCount=doc.getPageCount();
  for(const item of report.items.filter(i=>i.sourceId===sourceId))for(const mark of item.marks){
    const page=doc.getPage(mark.page-1);if(!page)throw Error('A saved mark refers to a missing source page.');
    for(let i=0;i<4;i++)page.drawLine({start:{x:mark.quad[i][0],y:mark.quad[i][1]},end:{x:mark.quad[(i+1)%4][0],y:mark.quad[(i+1)%4][1]},thickness:1.3,color:rgb(.05,.3,.85),opacity:.85});
  }
  const appendix=await PDFDocument.load(await answeredPDF(report,{...options,sourceId}));
  const pages=await doc.copyPages(appendix,appendix.getPageIndices());pages.forEach(p=>doc.addPage(p));
  doc.setTitle(source.name+' - your responses');
  return {bytes:await doc.save(),originalPageCount,marked:report.items.filter(i=>i.sourceId===sourceId&&i.marks.length>0).length};
}
