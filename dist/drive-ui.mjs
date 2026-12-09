import {DriveBackup,LIBRARY_REVISION_KEY,DRIVE_SETTINGS_KEY} from './drive-backup.mjs';
import {GOOGLE_DRIVE_CLIENT_ID} from './drive-config.mjs';
import {loadGoogleIdentity,createGoogleAuthorization} from './drive-auth.mjs';
import {showBackupRestore} from './backup-ui.mjs';
import {formatBytes} from './backup-transfer.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createDriveUI({getSnapshot,restore,toast}){
 let authorization,connecting=false;
 const lock=task=>navigator.locks?navigator.locks.request('exam-studio-drive-backup',{ifAvailable:true},held=>{
  if(!held)throw Error('Another tab is backing up. Wait for it to finish, then try again.');return task();
 }):task();
 let storage;try{storage=localStorage;}catch{storage={getItem:()=>null,setItem:()=>{throw Error('Browser storage is unavailable. Enable site storage before connecting Drive.');}};}
 const controller=new DriveBackup({storage,getSnapshot,changed:mount,online:()=>navigator.onLine,lock});
 const card=()=>`<section class="library-tool-card drive-card" data-drive-card><h2>Google Drive backup</h2><p>Keep a complete copy of this browser’s exams, answers, and attached PDFs in your own Drive.</p><p data-drive-status role="status" aria-live="polite"></p><p data-drive-account class="helper"></p><p data-drive-last class="helper"></p><div class="library-tool-actions"><button type="button" class="btn primary" data-drive-action="connect">Connect Google Drive</button><button type="button" class="btn primary" data-drive-action="backup" hidden>Back up now</button><button type="button" class="btn secondary" data-drive-action="restore" hidden>Restore from Drive</button><button type="button" class="btn quiet" data-drive-action="disconnect" hidden>Disconnect</button></div><div data-drive-options hidden><label class="setup-check"><input type="checkbox" data-drive-auto> Automatic backup while this app is open</label><p class="helper">Checks for saved changes every five minutes while connected and online. After reopening the app or when Google access expires, reconnect to continue.</p><details><summary>Backup details</summary><label>Identify this browser<input data-drive-name maxlength="30" placeholder="For example: iPad or Laptop"></label><p class="helper">Each browser keeps its own five latest verified backups. Older copies from this browser move to Drive Trash. Other devices’ backups stay separate. Restore creates copies; it does not merge devices.</p><p class="helper">Disconnect stops access here. To remove the app’s Google permission, use <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google account connections</a>.</p></details></div><p data-drive-notice class="helper"></p><p class="helper">Backups use your Google storage. Files are stored in “Exam Studio Backups” and are not shared by the app. <a href="./privacy.html" target="_blank" rel="noopener">Privacy details</a></p></section>`;
 function mount(){
  const root=document.querySelector('[data-drive-card]');if(!root)return;
  const find=s=>root.querySelector(s),connected=controller.connected;
  find('[data-drive-status]').textContent=GOOGLE_DRIVE_CLIENT_ID?controller.status:'Google Drive setup is not finished for this site. File and copy/paste backups are available now.';
  find('[data-drive-account]').textContent=controller.account?`Connected to ${controller.account.emailAddress||controller.account.displayName}`:'';
  const last=controller.settings.last;
  find('[data-drive-last]').textContent=last?`Last verified backup: ${new Date(last.at).toLocaleString()} · ${last.exams} exams · ${last.pdfs} PDFs · ${formatBytes(last.bytes)}`:'No verified Drive backup from this browser yet.';
  find('[data-drive-action="connect"]').hidden=connected;
  find('[data-drive-action="connect"]').textContent=connecting?'Connecting…':controller.settings.accountId?'Reconnect Google Drive':'Connect Google Drive';
  find('[data-drive-action="connect"]').disabled=!GOOGLE_DRIVE_CLIENT_ID||connecting;
  for(const action of ['backup','restore','disconnect']){const el=find(`[data-drive-action="${action}"]`);el.hidden=!connected;el.disabled=controller.busy||connecting;}
  find('[data-drive-options]').hidden=!controller.settings.accountId;
  find('[data-drive-auto]').checked=controller.settings.automatic;
  find('[data-drive-auto]').disabled=!connected||controller.busy;
  const name=find('[data-drive-name]');if(document.activeElement!==name)name.value=controller.settings.deviceName;
  find('[data-drive-notice]').textContent=controller.notice;
 }
 function dialog(title,body){
  const el=document.createElement('dialog');el.className='backup-dialog';el.setAttribute('aria-label',title);
  el.innerHTML=`<div class="modal-head"><h2>${title}</h2><button type="button" class="icon-button" data-drive-close aria-label="Close">×</button></div><div class="modal-body">${body}</div>`;
  document.body.append(el);el.addEventListener('close',()=>el.remove(),{once:true});
  el.querySelector('[data-drive-close]').onclick=()=>el.close();el.showModal();return el;
 }
 async function connect(){
  const el=dialog('Connect Google Drive','<p>This connects your own Drive to Exam Studio. Backups include your exams, saved responses, and original PDFs. Choose Back up now or enable automatic backup. Reconnecting resumes automatic backup if you previously enabled it for this account.</p><p class="helper">The app requests access to files it creates, not your entire Drive. You can disconnect at any time.</p><p role="status" data-connect-status>Loading Google sign-in…</p><button type="button" class="btn primary" data-google-continue disabled>Continue with Google</button>');
  try{
   authorization??=createGoogleAuthorization(await loadGoogleIdentity(),GOOGLE_DRIVE_CLIENT_ID);
   if(!el.isConnected)return;
   const button=el.querySelector('[data-google-continue]'),status=el.querySelector('[data-connect-status]');
   button.disabled=false;status.textContent='Choose the Google account that should hold your backups.';
   button.onclick=()=>{
    connecting=true;button.disabled=true;mount();status.textContent='Complete Google’s account selection and permission window.';
    authorization().then(token=>controller.connect(token)).then(()=>{el.close();})
     .catch(error=>{status.textContent=error.message;button.disabled=false;})
     .finally(()=>{connecting=false;mount();});
   };
   el.addEventListener('cancel',event=>{if(connecting)event.preventDefault();});
   el.querySelector('[data-drive-close]').onclick=()=>{if(!connecting)el.close();};
  }catch(error){el.querySelector('[data-connect-status]').textContent=error.message;}
 }
 async function restoreFromDrive(){
  const accountId=controller.account?.permissionId;
  const el=dialog('Restore from Google Drive','<p>Choose a backup from this or another device. Restoring keeps existing exams and adds separate copies.</p><div data-drive-list><p role="status">Loading backups…</p></div>');
  try{
   const files=await controller.list();if(!el.isConnected)return;
   const list=el.querySelector('[data-drive-list]');
   list.innerHTML=files.length?`<ul class="drive-backup-list">${files.map(file=>`<li><strong>${esc(file.appProperties?.deviceName||'Browser backup')}</strong><span>${esc(new Date(file.createdTime).toLocaleString())} · ${esc(formatBytes(Number(file.size)))}</span><button type="button" class="btn secondary small" data-drive-file="${esc(file.id)}">Check this backup</button></li>`).join('')}</ul>`:'<p>No completed backups found in this Google account yet.</p>';
   list.onclick=event=>{
    const button=event.target.closest('[data-drive-file]');if(!button)return;
    el.close();showBackupRestore({restore,load:()=>{
     if(controller.account?.permissionId!==accountId)throw Error('The Google account changed. Open the Drive backup list again.');
     return controller.download(button.dataset.driveFile);
    }});
   };
  }catch(error){if(el.isConnected)el.querySelector('[data-drive-list]').textContent=error.message;}
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-drive-action]');if(!button||button.disabled)return;
  const action=button.dataset.driveAction;
  Promise.resolve().then(()=>{
   if(action==='connect')return connect();
   if(action==='backup')return controller.backup();
   if(action==='restore')return restoreFromDrive();
   if(action==='disconnect')controller.disconnect();
  }).catch(error=>{controller.fail(error);toast(error.message);});
 });
 document.addEventListener('change',event=>{
  try{
   if(event.target.matches('[data-drive-auto]'))controller.setAutomatic(event.target.checked);
   if(event.target.matches('[data-drive-name]'))controller.setDeviceName(event.target.value);
  }catch(error){controller.fail(error);mount();}
 });
 const tick=()=>controller.tick();setInterval(tick,30000);
 window.addEventListener('online',tick);window.addEventListener('offline',mount);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
 window.addEventListener('exam-library-saved',mount);
 window.addEventListener('storage',event=>{
  if(event.key===LIBRARY_REVISION_KEY)mount();
  if(event.key===DRIVE_SETTINGS_KEY)controller.refreshSettings();
 });
 return {card,mount};
}
