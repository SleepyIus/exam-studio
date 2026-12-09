import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createDriveAPI,DriveError,sha256,DRIVE_SCOPE} from '../dist/drive-api.mjs';
import {DriveBackup,DRIVE_SETTINGS_KEY,LIBRARY_REVISION_KEY,AUTO_BACKUP_INTERVAL} from '../dist/drive-backup.mjs';
import {createGoogleAuthorization} from '../dist/drive-auth.mjs';
import {createBackupTransfer,readBackupTransfer,prepareBackupRestore} from '../dist/backup-transfer.mjs';
import {defaultWorkspace} from '../dist/workspace.mjs';
import {exportFixture} from './export-fixture.mjs';
import {buildAttemptReport} from '../dist/attempt-report.mjs';
import {matchingSources} from '../dist/report-pdf.mjs';

const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json',...headers}});
const token={accessToken:'synthetic-test-token',expiresAt:Infinity};
function driveServer(){
 const files=new Map(),bodies=new Map(),requests=[];let next=0;
 const state={files,bodies,requests,badChecksum:false,failUpload:false,failPrune:false,account:'account-a'};
 state.fetcher=async(url,options={})=>{
  requests.push({url,method:options.method||'GET'});
  assert.equal(options.headers.Authorization,'Bearer synthetic-test-token');
  assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
  const u=new URL(url),method=options.method||'GET';
  if(u.pathname.endsWith('/about'))return json({user:{permissionId:state.account,emailAddress:'tester@example.test'}});
  if(u.pathname==='/drive/v3/files'&&method==='GET'){
   const q=u.searchParams.get('q');let found=[...files.values()].filter(f=>!f.trashed);
   if(q.includes('backup-folder-v1'))found=found.filter(f=>f.mimeType==='application/vnd.google-apps.folder');
   else found=found.filter(f=>f.appProperties?.complete==='true');
   const device=q.match(/key='deviceId' and value='([^']+)'/);if(device)found=found.filter(f=>f.appProperties.deviceId===device[1]);
   return json({files:found.sort((a,b)=>b.createdTime.localeCompare(a.createdTime))});
  }
  if(u.pathname==='/drive/v3/files'&&method==='POST'){
   const file={...JSON.parse(options.body),id:String(++next),ownedByMe:true};files.set(file.id,file);return json(file);
  }
  if(u.pathname==='/upload/drive/v3/files'&&method==='POST'){
   const file={...JSON.parse(options.body),id:String(++next),ownedByMe:true,createdTime:new Date(next*1000).toISOString()};files.set(file.id,file);
   return new Response('',{status:200,headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id='+file.id}});
  }
  if(u.pathname==='/upload/drive/v3/files'&&method==='PUT'){
   if(state.failUpload)return json({error:{}},503);
   const id=u.searchParams.get('upload_id'),text=await options.body.text();bodies.set(id,text);
   Object.assign(files.get(id),{size:String(options.body.size),sha256Checksum:state.badChecksum?'wrong':await sha256(text)});return json({id});
  }
  const id=u.pathname.split('/').at(-1),file=files.get(id);if(!file)return json({error:{}},404);
  if(method==='PATCH'){
   const data=JSON.parse(options.body);if(data.trashed&&state.failPrune)return json({error:{}},503);
   Object.assign(file,data);return json(file);
  }
  if(u.searchParams.get('alt')==='media')return new Response(bodies.get(id));
  return json(file);
 };
 return state;
}
async function fixture(){
 const exam=exportFixture();exam.title='Synthetic Ω practice';
 exam.source={name:'sample-exam.pdf',bytes:new Uint8Array(await fs.readFile(new URL('../fixtures/sample-exam.pdf',import.meta.url)))};
 exam.keySource={name:'answer-key.pdf',bytes:new Uint8Array(await fs.readFile(new URL('../fixtures/answer-key.pdf',import.meta.url)))};
 exam.attempt.report=await buildAttemptReport(exam);exam.history=[{...exam.attempt.report.score,report:exam.attempt.report,finishedAt:exam.attempt.finishedAt}];
 return {exams:[exam],profiles:[],workspace:defaultWorkspace(),revision:'r1'};
}
function setup(snapshot,server=driveServer()){
 const storage=memory();storage.setItem(LIBRARY_REVISION_KEY,'r1');let time=10*AUTO_BACKUP_INTERVAL,online=true;
 const controller=new DriveBackup({storage,getSnapshot:async()=>structuredClone(snapshot),apiFactory:(t,opts)=>createDriveAPI(t,{...opts,fetcher:server.fetcher}),now:()=>time,online:()=>online});
 return {controller,storage,server,advance:()=>{time+=AUTO_BACKUP_INTERVAL;},offline:()=>{online=false;}};
}

test('Drive round trip retains original/key PDF bytes, completed responses and source associations',async()=>{
 const snapshot=await fixture(),s=setup(snapshot);await s.controller.connect(token);await s.controller.backup();
 const files=await s.controller.list();assert.equal(files.length,1);
 const text=await s.controller.download(files[0].id),checked=await readBackupTransfer(text),restored=prepareBackupRestore(checked.data,defaultWorkspace(),[]).exams[0];
 assert.equal(checked.verified,true);assert.deepEqual(restored.source.bytes,snapshot.exams[0].source.bytes);assert.deepEqual(restored.keySource.bytes,snapshot.exams[0].keySource.bytes);
 assert.deepEqual(restored.attempt,snapshot.exams[0].attempt);assert.deepEqual(restored.history,snapshot.exams[0].history);assert.notEqual(restored.id,snapshot.exams[0].id);
 assert.equal((await matchingSources(restored,restored.attempt.report)).size,1);
 assert.equal(s.controller.settings.last.pdfs,2);assert.equal(s.controller.pending,false);
 assert.ok(!s.storage.getItem(DRIVE_SETTINGS_KEY).includes('synthetic-test-token'));
});
test('incomplete, failed and corrupt uploads never mark success or prune prior backups',async()=>{
 const s=setup(await fixture());await s.controller.connect(token);await s.controller.backup();const last=structuredClone(s.controller.settings.last);
 for(const flag of ['failUpload','badChecksum']){
  s.server[flag]=true;await assert.rejects(s.controller.backup());s.server[flag]=false;
  assert.deepEqual(s.controller.settings.last,last);assert.equal((await s.controller.list()).length,1);assert.ok(!s.server.requests.some(r=>r.method==='DELETE'));
 }
 assert.ok([...s.server.files.values()].every(f=>!f.trashed));
});
test('retention keeps five verified snapshots per browser and leaves other devices intact',async()=>{
 const s=setup(await fixture());await s.controller.connect(token);
 s.server.files.set('other',{id:'other',ownedByMe:true,size:'10',createdTime:'2000-01-01',appProperties:{complete:'true',examStudio:'backup-v1',deviceId:'ipad',deviceName:'iPad'}});
 for(let i=0;i<7;i++)await s.controller.backup();
 assert.equal((await s.controller.list()).filter(f=>f.appProperties.deviceId===s.controller.settings.deviceId).length,5);
 assert.ok(!s.server.files.get('other').trashed);assert.equal([...s.server.files.values()].filter(f=>f.trashed).length,2);
 s.server.failPrune=true;assert.equal(await s.controller.backup(),true);assert.match(s.controller.notice,/saved and verified/);
});
test('automatic backup is opt-in, coalesces changes, skips offline/expired access and keeps changes made mid-upload pending',async()=>{
 const snapshot=await fixture(),s=setup(snapshot);await s.controller.connect(token);await s.controller.tick();assert.equal((await s.controller.list()).length,0);
 s.controller.setAutomatic(true);await s.controller.tick();assert.equal((await s.controller.list()).length,1);
 snapshot.revision='r2';s.storage.setItem(LIBRARY_REVISION_KEY,'r2');await s.controller.tick();assert.equal((await s.controller.list()).length,1);
 s.advance();const original=s.controller.api.upload;
 s.controller.api.upload=async(...args)=>{s.storage.setItem(LIBRARY_REVISION_KEY,'r3');return original(...args);};
 await s.controller.tick();assert.equal((await s.controller.list()).length,2);assert.equal(s.controller.pending,true);
 s.advance();s.offline();await s.controller.tick();assert.equal((await s.controller.list()).length,2);
 s.controller.expiresAt=0;await s.controller.tick();assert.equal(s.controller.connected,false);assert.match(s.controller.status,/Offline/);
});
test('a different Google account disables automatic upload and clears previous-account success; reload requires reconnect',async()=>{
 const s=setup(await fixture());await s.controller.connect(token);s.controller.setAutomatic(true);await s.controller.backup();
 const reload=new DriveBackup({storage:s.storage,getSnapshot:()=>{}});assert.equal(reload.connected,false);assert.equal(reload.settings.automatic,true);
 s.server.account='account-b';await s.controller.connect(token);assert.equal(s.controller.settings.automatic,false);assert.equal(s.controller.settings.last,undefined);
 s.controller.disconnect();assert.equal(s.controller.connected,false);assert.equal(s.controller.settings.automatic,false);
 assert.ok([...s.server.files.values()].some(f=>f.appProperties?.complete==='true'));
});
test('no overlapping uploads, no upload from an empty library, and locked-out tabs fail without writing',async()=>{
 const snapshot=await fixture(),s=setup(snapshot);await s.controller.connect(token);
 let release;const original=s.controller.api.upload;s.controller.api.upload=async(...args)=>{await new Promise(r=>release=r);return original(...args);};
 const first=s.controller.backup();while(!release)await new Promise(r=>setTimeout(r,1));assert.equal(await s.controller.backup(),false);release();await first;
 snapshot.exams=[];await assert.rejects(s.controller.backup(),/no saved exams/);assert.equal((await s.controller.list()).length,1);
 s.controller.lock=()=>{throw Error('Another tab');};await assert.rejects(s.controller.backup(),/Another tab/);
});
test('Drive errors distinguish expired permission, storage quota, throttling and broken downloads',async()=>{
 for(const [status,reason,code] of [[401,'','auth'],[403,'storageQuotaExceeded','quota'],[429,'','rate'],[403,'accessNotConfigured','permission']]){
  const api=createDriveAPI(token,{fetcher:async()=>json({error:{errors:[{reason}]}},status)});
  await assert.rejects(api.list(),error=>error instanceof DriveError&&error.code===code);
 }
 const s=setup(await fixture());await s.controller.connect(token);await s.controller.backup();const id=s.controller.settings.last.fileId;
 s.server.bodies.set(id,s.server.bodies.get(id).slice(0,-20));await assert.rejects(s.controller.download(id),/transfer check/);
});
test('upload refuses an off-domain session address before sending credentials',async()=>{
 let calls=0;
 const api=createDriveAPI(token,{fetcher:async url=>{calls++;if(url.includes('uploadType'))return new Response('',{headers:{Location:'https://attacker.example/upload'}});if(url.includes('q='))return json({files:[{id:'folder',ownedByMe:true}]});throw Error('Unexpected URL');}});
 const snapshot=await fixture(),transfer=await createBackupTransfer(snapshot.exams,[],snapshot.workspace);
 await assert.rejects(api.upload(transfer,{deviceId:'d',deviceName:'Laptop'}),/unexpected upload address/);assert.equal(calls,2);
});
test('Google authorization uses only drive.file, requires explicit gesture, and handles denial/cancel/expiry',async()=>{
 let config,requests=0;
 const oauth={initTokenClient:c=>(config=c,{requestAccessToken:()=>requests++}),hasGrantedAllScopes:(r,scope)=>r.scope===scope};
 const authorize=createGoogleAuthorization(oauth,'test-client',{now:()=>1000});assert.equal(requests,0);
 let promise=authorize();assert.equal(config.scope,DRIVE_SCOPE);assert.equal(config.include_granted_scopes,false);config.callback({access_token:'transient',expires_in:3600,scope:DRIVE_SCOPE});assert.deepEqual(await promise,{accessToken:'transient',expiresAt:3541000});
 promise=authorize();config.callback({error:'access_denied'});await assert.rejects(promise,/not granted/);
 promise=authorize();config.error_callback({type:'popup_closed'});await assert.rejects(promise,/closed or blocked/);
 promise=authorize();config.callback({access_token:'transient',expires_in:0,scope:DRIVE_SCOPE});await assert.rejects(promise,/expired/);
});
test('late callbacks from a closed Google popup cannot authorize a newer connection',async()=>{
 const clients=[];const oauth={initTokenClient:c=>{clients.push(c);return {requestAccessToken(){}};},hasGrantedAllScopes:()=>true};
 const authorize=createGoogleAuthorization(oauth,'test-client');
 const first=authorize();clients[0].error_callback();await assert.rejects(first);
 const second=authorize();clients[0].callback({access_token:'wrong-account',expires_in:3600});
 clients[1].callback({access_token:'chosen-account',expires_in:3600});assert.equal((await second).accessToken,'chosen-account');
});
test('other-tab preference and account changes stop automatic uploads without deleting backups',async()=>{
 const s=setup(await fixture());await s.controller.connect(token);s.controller.setAutomatic(true);
 const settings=JSON.parse(s.storage.getItem(DRIVE_SETTINGS_KEY));settings.automatic=false;s.storage.setItem(DRIVE_SETTINGS_KEY,JSON.stringify(settings));
 s.controller.refreshSettings();await s.controller.tick();assert.equal((await s.controller.list()).length,0);
 settings.accountId='different-account';s.storage.setItem(DRIVE_SETTINGS_KEY,JSON.stringify(settings));s.controller.refreshSettings();
 assert.equal(s.controller.connected,false);assert.equal(s.controller.account,null);await assert.rejects(s.controller.backup(),/Reconnect/);
});
