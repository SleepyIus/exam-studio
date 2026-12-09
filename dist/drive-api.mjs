import {BACKUP_FILE_LIMIT} from './backup-transfer.mjs';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3/';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FILE_FIELDS = 'id,name,size,createdTime,appProperties,sha256Checksum,ownedByMe';
const property = (key,value) => `appProperties has { key='${key}' and value='${String(value).replace(/\\/g,'\\\\').replace(/'/g,"\\'")}' }`;
const backupQuery = `trashed=false and mimeType='application/json' and ${property('examStudio','backup-v1')} and ${property('complete','true')}`;
export const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');

export class DriveError extends Error {
 constructor(message,code='drive'){super(message);this.code=code;}
}

export function createDriveAPI(token,{fetcher=fetch,signal,now=Date.now}={}){
 async function request(url,options={}){
  const target=new URL(url);
  if(target.origin!=='https://www.googleapis.com'||!/^\/(?:upload\/)?drive\/v3\//.test(target.pathname))throw new DriveError('Google returned an unexpected upload address.');
  if(!token.accessToken||now()>=token.expiresAt)throw new DriveError('Reconnect Google Drive to continue.','auth');
  let response;
  try{
   response=await fetcher(url,{...options,redirect:'error',credentials:'omit',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(120000)]):AbortSignal.timeout(120000),headers:{...options.headers,Authorization:`Bearer ${token.accessToken}`}});
  }catch(error){
   if(signal?.aborted)throw new DriveError('Drive connection closed.','cancelled');
   throw new DriveError('Drive could not be reached. Your local exams are still saved. Try again when online.','network');
  }
  if(!response.ok){
   let reason='';try{const data=await response.json();reason=data.error?.errors?.[0]?.reason||'';}catch{}
   if(response.status===401)throw new DriveError('Google authorization expired. Reconnect Drive to continue.','auth');
   if(reason==='storageQuotaExceeded')throw new DriveError('Your Google Drive storage is full. Free space in Drive, then try again.','quota');
   if(response.status===429||/rateLimit|quotaExceeded|dailyLimit/i.test(reason))throw new DriveError('Google is limiting backup requests. Try again later.','rate');
   if(response.status===403)throw new DriveError('Google denied access. Check Drive permission and the app’s Google Cloud setup, then reconnect.','permission');
   if(response.status===404)throw new DriveError('This Drive file is no longer available. Refresh the backup list.','missing');
   throw new DriveError(`Google Drive could not complete this request (${response.status}). Try again.`, 'server');
  }
  return response;
 }
 const json=async(path,options)=> (await request(API+path,options)).json();
 const send=body=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 async function list(q){
  const files=[];let pageToken;
  do{
   const params=new URLSearchParams({q,spaces:'drive',pageSize:'100',orderBy:'createdTime desc',fields:`nextPageToken,files(${FILE_FIELDS})`,...(pageToken?{pageToken}:{})});
   const page=await json('files?'+params);files.push(...(page.files||[]));pageToken=page.nextPageToken;
  }while(pageToken);
  return files;
 }
 async function folder(){
  const folders=await list(`trashed=false and mimeType='application/vnd.google-apps.folder' and ${property('examStudio','backup-folder-v1')}`);
  const existing=folders.find(f=>f.ownedByMe);if(existing)return existing.id;
  return (await json('files?fields=id',send({name:'Exam Studio Backups',mimeType:'application/vnd.google-apps.folder',appProperties:{examStudio:'backup-folder-v1'}}))).id;
 }
 return {
  async account(){const data=await json('about?fields=user(displayName,emailAddress,permissionId)');if(!data.user?.permissionId)throw new DriveError('Google did not identify this Drive account. Reconnect.','auth');return data.user;},
  list:()=>list(backupQuery),
  async upload(transfer,{deviceId,deviceName}){
   if(transfer.bytes>BACKUP_FILE_LIMIT)throw new DriveError('This backup is larger than 1 GB. Export individual exams to smaller backup files.');
   const checksum=await sha256(transfer.text),parent=await folder();
   const properties={examStudio:'backup-v1',deviceId,deviceName,complete:'false'};
   const date=new Date(now()).toISOString();
   const metadata={name:`Exam Studio — ${deviceName} — ${date.replace(/:/g,'-')}.json`,mimeType:'application/json',parents:[parent],appProperties:properties};
   const start=await request(UPLOAD+'?uploadType=resumable&fields=id',{...send(metadata),headers:{'Content-Type':'application/json','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(transfer.bytes)}});
   const location=start.headers.get('Location');if(!location)throw new DriveError('Google did not provide an upload address. Try again.');
   // A new immutable file per snapshot; an interrupted upload never replaces an older backup.
   const uploaded=await (await request(location,{method:'PUT',headers:{'Content-Type':'application/json'},body:new Blob([transfer.text],{type:'application/json'})})).json();
   if(!uploaded.id)throw new DriveError('Google did not confirm the uploaded backup. Try again.');
   const file=await json('files/'+encodeURIComponent(uploaded.id)+'?fields='+FILE_FIELDS);
   if(Number(file.size)!==transfer.bytes||file.sha256Checksum!==checksum)throw new DriveError('The uploaded backup could not be verified. Earlier backups have been kept. Try again.','integrity');
   await json('files/'+encodeURIComponent(file.id)+'?fields=id',{...send({appProperties:{...properties,complete:'true'}}),method:'PATCH'});
   return {...file,appProperties:{...properties,complete:'true'}};
  },
  async download(id){
   const file=await json('files/'+encodeURIComponent(id)+'?fields='+FILE_FIELDS);
   if(file.appProperties?.examStudio!=='backup-v1'||file.appProperties?.complete!=='true')throw new DriveError('This is not a completed Exam Studio backup.');
   if(!Number.isFinite(Number(file.size))||Number(file.size)>BACKUP_FILE_LIMIT)throw new DriveError('Choose a backup smaller than 1 GB.');
   const text=await (await request(API+'files/'+encodeURIComponent(id)+'?alt=media')).text();
   if(new Blob([text]).size!==Number(file.size)||await sha256(text)!==file.sha256Checksum)throw new DriveError('The downloaded backup failed its transfer check. Nothing has been restored.','integrity');
   return text;
  },
  async retain(deviceId,latestId){
   const files=(await list(`${backupQuery} and ${property('deviceId',deviceId)}`)).filter(f=>f.ownedByMe&&f.id!==latestId);
   // Retain the successful new snapshot plus four earlier snapshots from this browser.
   for(const file of files.slice(4))await json('files/'+encodeURIComponent(file.id)+'?fields=id',{...send({trashed:true}),method:'PATCH'});
  }
 };
}
