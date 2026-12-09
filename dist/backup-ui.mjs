import {createBackupTransfer,readBackupTransfer,COPY_BACKUP_LIMIT,BACKUP_FILE_LIMIT,textBytes,formatBytes} from './backup-transfer.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=(n,label)=>`${n} ${label}${n===1?'':'s'}`;
function summaryHTML(summary){
 return `<p><strong>${plural(summary.exams,'exam')} · ${plural(summary.questions,'question')}</strong></p><p><strong>${plural(summary.pdfs.length,'PDF attachment')} included</strong>${summary.active?` · ${plural(summary.active,'saved session')}`:''}</p>${summary.pdfs.length?`<details><summary>Included PDFs</summary><ul class="backup-pdf-list">${summary.pdfs.map(p=>`<li>${esc(p.name)} <small>${p.kind}</small></li>`).join('')}</ul></details>`:''}${summary.withoutOriginal?`<p class="helper">${plural(summary.withoutOriginal,'source exam')} ${summary.withoutOriginal===1?'has':'have'} no original PDF attached. Questions and progress can still transfer, but an annotated original needs the matching PDF.</p>`:summary.pdfs.length?'<p class="helper">The original PDFs are inside this backup. You do not need to send them separately.</p>':'<p class="helper">No PDF attachments in this backup.</p>'}`;
}
function dialog(title,body){
 const el=document.createElement('dialog');el.className='backup-dialog';el.setAttribute('aria-labelledby','backup-dialog-title');
 el.innerHTML=`<div class="modal-head"><h2 id="backup-dialog-title">${title}</h2><button type="button" class="icon-button" data-backup-close aria-label="Close backup">×</button></div><div class="modal-body">${body}</div><div class="modal-actions"><button type="button" class="btn secondary" data-backup-close>Done</button></div>`;
 document.body.append(el);el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();return el;
}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
export async function showBackupExport(exams,profiles,workspace){
 let loading=true;
 const el=dialog('Export backup','<p role="status" data-backup-status>Preparing your exams and original PDFs…</p>');
 const status=message=>el.querySelector('[data-backup-status]').textContent=message;
 el.addEventListener('cancel',e=>{if(loading)e.preventDefault();});
 el.addEventListener('click',e=>{if(e.target.closest('[data-backup-close]')&&!loading)el.close();});
 try{
  const transfer=await createBackupTransfer(exams,profiles,workspace);
  const name=exams.length===1?(exams[0].title.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,100)||'exam')+'-backup.json':'exam-studio-backup.json';
  el.querySelector('.modal-body').innerHTML=`${summaryHTML(transfer.summary)}<p>Questions, supplied keys, saved answers, completed reports, and organization travel together.</p><div class="export-actions"><button type="button" class="btn primary" data-backup-download>Download JSON file</button><button type="button" class="btn secondary" data-backup-copy ${transfer.canCopy?'':'disabled'}>Copy backup text</button></div><p class="helper">Backup size: ${formatBytes(transfer.bytes)}. ${transfer.canCopy?'On the other device, open Restore backup and paste the complete text.':'Use the file download for this large backup. Copy/paste supports up to 10 MB; no PDFs have been removed.'}</p><details data-backup-manual ${transfer.canCopy?'':'hidden'}><summary>Select backup text manually</summary><p class="helper">This is transfer data, including your PDFs. Copy all of it.</p><textarea data-backup-text readonly rows="6" aria-label="Complete backup text" spellcheck="false"></textarea></details><p role="status" aria-live="polite" data-backup-status></p>`;
  const manual=el.querySelector('[data-backup-manual]'),area=el.querySelector('[data-backup-text]');
  manual.addEventListener('toggle',()=>{if(manual.open&&!area.value)area.value=transfer.text;});
  el.querySelector('[data-backup-download]').onclick=()=>{download(transfer.text,name);status('Backup downloaded, including every attached PDF.');};
  el.querySelector('[data-backup-copy]').onclick=async event=>{
   const button=event.currentTarget;button.disabled=true;
   try{await navigator.clipboard.writeText(transfer.text);status('Copied, including every attached PDF. Paste the complete text into Restore backup on the other device.');}
   catch{manual.open=true;area.value=transfer.text;area.focus();area.select();area.setSelectionRange(0,area.value.length);status('Automatic copying is unavailable. The complete backup is selected: use Copy on your device, or download the JSON file.');}
   finally{button.disabled=false;}
  };
 }catch(error){status('Backup could not be prepared: '+error.message);}
 finally{loading=false;}
}
export function showBackupRestore({restore,paste=false,load}){
 let working=false,checked=null;
 const el=dialog('Restore backup',`<div data-backup-input><p>Choose a backup file or paste copied backup text. Your existing exams will stay intact.</p><div class="export-actions"><button type="button" class="btn secondary" data-backup-choose>Choose backup file</button><input type="file" accept=".json,application/json" data-backup-file hidden></div><label for="backup-paste">Or paste backup text</label><textarea id="backup-paste" data-backup-paste rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Paste the complete text from Copy backup text"></textarea><p class="helper">For backups larger than 10 MB, choose the downloaded file.</p><div class="export-actions"><button type="button" class="btn primary" data-backup-check disabled>Check backup</button></div></div><button type="button" class="btn quiet small" data-backup-change hidden>Choose another backup</button><section data-backup-summary hidden></section><p role="status" aria-live="polite" data-backup-status></p><button type="button" class="btn primary" data-backup-restore hidden>Restore backup</button>`);
 const find=s=>el.querySelector(s),area=find('[data-backup-paste]'),file=find('[data-backup-file]'),status=message=>find('[data-backup-status]').textContent=message;
 el.querySelector('.modal-actions [data-backup-close]').textContent='Cancel';
 el.querySelector('.modal-actions').append(find('[data-backup-restore]'));
 function disable(value){working=value;el.querySelectorAll('button,textarea,input').forEach(x=>x.disabled=value);if(!value)find('[data-backup-check]').disabled=!area.value.trim();}
 function clear(){checked=null;find('[data-backup-input]').hidden=false;find('[data-backup-change]').hidden=true;find('[data-backup-summary]').hidden=true;find('[data-backup-restore]').hidden=true;status('');}
 async function check(load){
  clear();disable(true);status('Checking the backup and its attached PDFs…');
  try{const result=await readBackupTransfer(await load());if(!result.data.exams.length)throw Error('This backup contains no exams.');checked=result.data;find('[data-backup-input]').hidden=true;find('[data-backup-change]').hidden=false;find('[data-backup-summary]').innerHTML=summaryHTML(result.summary);find('[data-backup-summary]').hidden=false;find('[data-backup-restore]').hidden=false;find('[data-backup-restore]').textContent=`Restore ${plural(result.summary.exams,'exam')}`;status(result.verified?'Transfer check passed. Ready to restore as separate copies.':'Older backup checked. Ready to restore as separate copies.');}
  catch(error){status(error.message);}
  finally{disable(false);if(checked)find('[data-backup-restore]').focus();}
 }
 el.addEventListener('cancel',event=>{if(working)event.preventDefault();});
 el.addEventListener('click',event=>{if(event.target.closest('[data-backup-close]')&&!working)el.close();});
 area.addEventListener('input',()=>{clear();find('[data-backup-check]').disabled=!area.value.trim();});
 find('[data-backup-change]').onclick=()=>{clear();area.focus();};
 find('[data-backup-choose]').onclick=()=>file.click();
 file.onchange=()=>{const selected=file.files[0];if(!selected)return;area.value='';check(async()=>{if(selected.size>BACKUP_FILE_LIMIT)throw Error('Choose a backup smaller than 1 GB.');return selected.text();});file.value='';};
 find('[data-backup-check]').onclick=()=>check(()=>{if(textBytes(area.value)>COPY_BACKUP_LIMIT)throw Error('This pasted backup is larger than 10 MB. Choose the downloaded JSON file instead.');return area.value;});
 find('[data-backup-restore]').onclick=async()=>{
  if(!checked||working)return;disable(true);status('Restoring exams and attached PDFs…');
  try{await restore(checked);el.close();}catch(error){status('Backup could not be restored: '+error.message);disable(false);}
 };
 if(load)check(load);
 else if(paste)area.focus();
}
