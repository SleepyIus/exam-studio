import {createBackupTransfer} from './backup-transfer.mjs';
import {createDriveAPI,DriveError} from './drive-api.mjs';

export const DRIVE_SETTINGS_KEY='exam-studio-drive-v1';
export const LIBRARY_REVISION_KEY='exam-studio-library-revision';
export const AUTO_BACKUP_INTERVAL=5*60*1000;
export class DriveBackup {
 constructor({storage,getSnapshot,changed=()=>{},apiFactory=createDriveAPI,now=Date.now,online=()=>true,lock=task=>task()}){
  Object.assign(this,{storage,getSnapshot,changed,apiFactory,now,online,lock});
  let saved;try{saved=JSON.parse(storage.getItem(DRIVE_SETTINGS_KEY)||'null');}catch{}
  this.settings={deviceId:crypto.randomUUID(),automatic:false,...saved};
  this.settings.deviceName ||= 'Browser '+this.settings.deviceId.slice(0,6);
  this.api=null;this.account=null;this.busy=false;this.error='';this.notice='';this.lastTry=0;this.session=0;
 }
 saveSettings(){this.storage.setItem(DRIVE_SETTINGS_KEY,JSON.stringify(this.settings));}
 refreshSettings(){
  let saved;try{saved=JSON.parse(this.storage.getItem(DRIVE_SETTINGS_KEY)||'null');}catch{return;}
  if(!saved)return;
  if(saved.accountId!==this.settings.accountId){
   ++this.session;this.abort?.abort();this.api=null;this.account=null;this.expiresAt=0;
   this.error='The Google account changed in another tab. Reconnect to continue.';
  }
  this.settings=saved;this.changed();
 }
 get connected(){return !!this.api&&this.now()<this.expiresAt;}
 get pending(){return this.storage.getItem(LIBRARY_REVISION_KEY)!==this.settings.last?.revision;}
 get status(){
  if(this.busy)return 'Backing up to Google Drive… Keep this tab open until it finishes.';
  if(this.error)return this.error;
  if(!this.online())return 'Offline. Local progress is still saved; Drive backup will wait.';
  if(!this.connected)return this.settings.accountId?'Reconnect Google Drive to back up or restore.':'Google Drive is not connected.';
  if(this.settings.automatic&&this.pending)return 'Changes are waiting for the next automatic backup.';
  return this.settings.last?'Backup complete. Your local library is still available offline.':'Connected. Choose Back up now or enable automatic backup.';
 }
 async connect(token){
  if(this.busy)throw new DriveError('Wait for the current backup to finish.');
  this.abort?.abort();this.abort=new AbortController();const session=++this.session;
  this.api=null;this.account=null;this.error='';this.changed();
  const api=this.apiFactory(token,{signal:this.abort.signal,now:this.now});
  try{
   const account=await api.account();if(session!==this.session)return;
   if(this.settings.accountId!==account.permissionId){this.settings.automatic=false;delete this.settings.last;}
   this.settings.accountId=account.permissionId;this.saveSettings();
   this.api=api;this.account=account;this.expiresAt=token.expiresAt;this.lastTry=0;
  }catch(error){this.fail(error);throw error;}
  finally{this.changed();}
 }
 disconnect(){
  if(this.busy)throw new DriveError('Wait for the current backup to finish.');
  ++this.session;this.abort?.abort();this.api=null;this.account=null;this.expiresAt=0;
  this.settings.automatic=false;this.error='';this.notice='Disconnected on this browser. Your Drive files remain available.';
  this.saveSettings();this.changed();
 }
 setAutomatic(enabled){
  if(enabled&&!this.connected)throw new DriveError('Connect Google Drive first.','auth');
  this.settings.automatic=!!enabled;this.saveSettings();this.error='';this.changed();
 }
 setDeviceName(value){
  const name=String(value).trim().slice(0,30);
  if(!name)throw new DriveError('Enter a name for this browser, such as iPad or Laptop.');
  this.settings.deviceName=name;this.saveSettings();this.changed();
 }
 fail(error){
  this.error=error.message||'Drive backup failed. Your local exams are unchanged.';
  if(error.code==='auth'){this.api=null;this.expiresAt=0;}
  this.changed();
 }
 async tick(){
  if(!this.settings.automatic||!this.pending||!this.connected||!this.online()||this.busy||this.now()-this.lastTry<AUTO_BACKUP_INTERVAL){this.changed();return;}
  try{await this.backup();}catch{/* Status is shown without interrupting practice. */}
 }
 async backup(){
  if(this.busy)return false;
  if(!this.connected)throw new DriveError('Reconnect Google Drive to continue.','auth');
  if(!this.online())throw new DriveError('You are offline. Connect to the internet and try again.','network');
  this.busy=true;this.error='';this.notice='';this.lastTry=this.now();this.changed();
  try{
   return await this.lock(async()=>{
    // Re-read non-secret metadata after acquiring the cross-tab lock.
    const saved=JSON.parse(this.storage.getItem(DRIVE_SETTINGS_KEY)||'null');
    if(saved&&saved.accountId!==this.settings.accountId)throw new DriveError('The Drive account changed in another tab. Reconnect before backing up.','auth');
    const snapshot=await this.getSnapshot();
    if(!snapshot.exams.length)throw new DriveError('There are no saved exams to back up. Earlier Drive backups have been kept.');
    const transfer=await createBackupTransfer(snapshot.exams,snapshot.profiles,snapshot.workspace);
    const file=await this.api.upload(transfer,this.settings);
    this.refreshSettings();
    if(!this.api)throw new DriveError('The Drive connection changed before the backup finished. Reconnect to check it.','auth');
    this.settings.last={at:this.now(),revision:snapshot.revision,fileId:file.id,pdfs:transfer.summary.pdfs.length,exams:transfer.summary.exams,bytes:transfer.bytes};
    this.saveSettings();this.changed();
    try{await this.api.retain(this.settings.deviceId,file.id);}
    catch(error){this.notice='Backup saved and verified. Older copies could not be moved to Drive Trash.';if(error.code==='auth')this.expiresAt=0;}
    return true;
   });
  }catch(error){this.fail(error);throw error;}
  finally{this.busy=false;this.changed();}
 }
 async list(){
  if(!this.connected)throw new DriveError('Reconnect Google Drive to see your backups.','auth');
  try{return await this.api.list();}catch(error){this.fail(error);throw error;}
 }
 async download(id){
  if(!this.connected)throw new DriveError('Reconnect Google Drive to restore.','auth');
  try{return await this.api.download(id);}catch(error){this.fail(error);throw error;}
 }
}
