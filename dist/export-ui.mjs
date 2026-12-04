import {buildAttemptReport, reportText} from './attempt-report.mjs';
import {answeredPDF, annotatedPDF, matchingSources} from './report-pdf.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const filename=text=>(text.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,100)||'exam');
function download(bytes,type,name){const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}

async function exhibitImage(ref,sources) {
  const source=sources.get(ref.sourceId);if(!source)return null;
  const {openPDF}=await import('./pdf.mjs'),doc=await openPDF(source.bytes);
  try{
    const page=await doc.getPage(ref.page),base=page.getViewport({scale:1}),scale=Math.min(1.6,Math.sqrt(6000000/(base.width*base.height))),viewport=page.getViewport({scale});
    const full=document.createElement('canvas');full.width=Math.ceil(viewport.width);full.height=Math.ceil(viewport.height);
    await page.render({canvasContext:full.getContext('2d'),viewport}).promise;
    const [x,y,w,h]=ref.rect,canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(full.width*w));canvas.height=Math.max(1,Math.round(full.height*h));
    canvas.getContext('2d').drawImage(full,x*full.width,y*full.height,w*full.width,h*full.height,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));full.width=full.height=canvas.width=canvas.height=0;
    return blob?new Uint8Array(await blob.arrayBuffer()):null;
  }finally{await doc.destroy();}
}

export async function showAnswerExports(exam,{persist}) {
  if(exam.attempt?.finishedAt&&!exam.attempt.report){
    exam.attempt.report=await buildAttemptReport(exam);
    const history=exam.history?.find(h=>h.finishedAt===exam.attempt.finishedAt);if(history)history.report=exam.attempt.report;
    await persist(exam);
  }
  const reports=[...new Map([exam.attempt?.finishedAt?exam.attempt.report:null,...(exam.history || []).map(h=>h.report)].filter(Boolean).sort((a,b)=>b.finishedAt-a.finishedAt).map(r=>[r.id,r])).values()];
  if(!reports.length)throw Error('Submit an exam first to export your answers. Older score-only history has no saved response report.');
  const dialog=document.createElement('dialog');dialog.className='answer-export-dialog';
  dialog.innerHTML=`<div class="modal-head"><h2>Export answers</h2><button type="button" class="icon-button" data-export-close aria-label="Close export">×</button></div><div class="modal-body"><p>Copy your completed attempt for AI review, or save it as a file. Nothing is sent to an AI service.</p>${reports.length>1?`<label>Completed attempt<select data-export-attempt>${reports.map((r,i)=>`<option value="${i}">${esc(new Date(r.finishedAt).toLocaleString())} · ${r.items.length} questions</option>`).join('')}</select></label>`:''}<label class="inline-check"><input type="checkbox" data-export-key checked> Include score, supplied answers, and rationales</label><div class="export-actions"><button type="button" class="btn primary" data-export="copy">Copy for AI review</button><button type="button" class="btn secondary" data-export="text">Download text</button><button type="button" class="btn secondary" data-export="report">Download answered PDF</button></div><details class="export-original"><summary>Original layout PDF</summary><p>Keeps the original pages and adds your responses. Exact choice matches are outlined in blue; other responses appear in an appended report. Printed answers already in the original remain visible.</p><label>Original document<select data-export-source></select></label><p class="helper" data-export-marks></p><button type="button" class="btn secondary" data-export="original">Download annotated original</button><p class="helper">For exams built from several sources, download each source separately.</p></details><details data-export-preview><summary>Preview / copy report text</summary><textarea data-export-text readonly rows="10" aria-label="Report text"></textarea></details><p role="status" aria-live="polite" data-export-status></p></div><div class="modal-actions"><button type="button" class="btn secondary" data-export-close>Done</button></div>`;
  document.body.append(dialog);dialog.showModal();
  let selected=0,sources=new Map(),working=false,loading=false,serial=0;
  const find=s=>dialog.querySelector(s),report=()=>reports[selected],options=()=>({includeKey:find('[data-export-key]').checked});
  const status=message=>find('[data-export-status]').textContent=message;
  function disable(value){dialog.querySelectorAll('button,input,select').forEach(el=>el.disabled=value);if(!value)find('[data-export="original"]').disabled=!sources.has(find('[data-export-source]').value);}
  function updateSource(){
    const sourceId=find('[data-export-source]').value,items=report().items.filter(i=>i.sourceId===sourceId),marked=items.filter(i=>i.marks.length).length;
    find('[data-export-marks]').textContent=sources.has(sourceId)?`${marked} of ${items.length} questions have exact marks. Every response is included in the appended report.`:'The matching original PDF is unavailable. You can still copy or download the answered report.';
    if(!working&&!loading)find('[data-export="original"]').disabled=!sources.has(sourceId);
  }
  async function refresh(){
    const token=++serial;loading=true;disable(true);find('[data-export-text]').value=reportText(report(),options());status('Checking saved source documents…');
    try{const found=await matchingSources(exam,report());if(token!==serial)return;sources=found;find('[data-export-source]').innerHTML=report().sources.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');status(report().provenance);}
    catch(error){sources=new Map();status(error.message);}
    finally{if(token===serial){loading=false;disable(false);updateSource();}}
  }
  dialog.addEventListener('change',event=>{
    if(event.target.matches('[data-export-attempt]')){selected=Number(event.target.value);refresh();}
    if(event.target.matches('[data-export-key]'))find('[data-export-text]').value=reportText(report(),options());
    if(event.target.matches('[data-export-source]'))updateSource();
  });
  dialog.addEventListener('cancel',event=>{if(working||loading)event.preventDefault();});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('click',async event=>{
    if(event.target.closest('[data-export-close]')){dialog.close();return;}
    const button=event.target.closest('[data-export]');if(!button||working||loading)return;
    const action=button.dataset.export,r=report(),settings=options(),text=reportText(r,settings),name=filename(r.title)+'-'+new Date(r.finishedAt).toISOString().replace(/[:.]/g,'-');
    working=true;disable(true);
    try{
      if(action==='copy'){
        try{await navigator.clipboard.writeText(text);status('Copied. Paste the report into your preferred AI.');}
        catch{find('[data-export-preview]').open=true;find('[data-export-text]').focus();find('[data-export-text]').select();status('Clipboard access is unavailable. The report is selected: press Copy, or download text.');}
      }else if(action==='text'){download(text,'text/plain;charset=utf-8',name+'-answers.txt');status('Text report downloaded.');}
      else{
        status('Preparing PDF on your device…');await new Promise(resolve=>setTimeout(resolve,20));
        const missing=[];
        const resolveExhibit=async ref=>{try{const bytes=await exhibitImage(ref,sources);if(!bytes)missing.push(ref);return bytes;}catch{missing.push(ref);return null;}};
        const pdfOptions={...settings,resolveExhibit};
        if(action==='report'){const bytes=await answeredPDF(r,pdfOptions);download(bytes,'application/pdf',name+'-answered.pdf');}
        else{const id=find('[data-export-source]').value,source=sources.get(id);if(!source)throw Error('Matching original PDF unavailable.');const output=await annotatedPDF(r,id,source.bytes,pdfOptions);download(output.bytes,'application/pdf',filename(source.name.replace(/\.pdf$/i,''))+'-annotated.pdf');}
        status('PDF downloaded.'+(missing.length?` ${missing.length} exhibit image(s) could not be included; source references are preserved.`:''));
      }
    }catch(error){status(error.message || 'Export could not finish. Your saved attempt is unchanged.');}
    finally{working=false;disable(false);}
  });
  await refresh();
}
