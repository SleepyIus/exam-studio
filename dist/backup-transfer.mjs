import {validateBackup,uid,issuesFor} from './core.mjs';
import {toBackup,decodeExam} from './storage.mjs';
import {validateProfiles} from './review.mjs';
import {restoreWorkspace,locationOf,locationArchived} from './workspace.mjs';

export const COPY_BACKUP_LIMIT=10*1024*1024;
export const BACKUP_FILE_LIMIT=1024*1024*1024;
const digest=async text=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const textBytes=text=>new Blob([text]).size;
export function formatBytes(bytes){return bytes<1024?`${bytes} B`:bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`;}
const documents=exams=>exams.flatMap(exam=>exam.sourceBundles?[...(exam.source||exam.keySource?[exam]:[]),...exam.sourceBundles]:[exam]);
export function backupSummary(data){
 const pdfs=[];let withoutOriginal=0;
 for(const doc of documents(data.exams)){
  if(!doc.source)withoutOriginal++;
  for(const [field,kind] of [['source','Original PDF'],['keySource','Answer key PDF']])if(doc[field])pdfs.push({name:doc[field].name,kind});
 }
 return {exams:data.exams.length,questions:data.exams.reduce((n,e)=>n+e.questions.length,0),pdfs,withoutOriginal,active:data.exams.filter(e=>e.attempt&&!e.attempt.finishedAt).length};
}
export async function createBackupTransfer(exams,profiles,workspace){
 for(const doc of documents(exams))for(const source of [doc.source,doc.keySource].filter(Boolean)){
  if(!source.bytes||!new Uint8Array(source.bytes).byteLength)throw Error(`The PDF data for ${source.name||'an attached document'} is missing. Attach the original file before exporting.`);
 }
 const data=toBackup(exams,profiles,workspace);
 const payload=JSON.stringify(data);
 // Optional metadata keeps the existing backup format readable by older versions.
 const integrity={algorithm:'SHA-256',sha256:await digest(payload)};
 const text=JSON.stringify({...data,integrity}),bytes=textBytes(text);
 return {text,bytes,summary:backupSummary(data),canCopy:bytes<=COPY_BACKUP_LIMIT};
}
export async function readBackupTransfer(text){
 if(typeof text!=='string'||!text.trim())throw Error('Paste the complete backup text or choose a backup file.');
 if(textBytes(text)>BACKUP_FILE_LIMIT)throw Error('Choose a backup smaller than 1 GB.');
 let data;
 try{data=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw Error('This backup is incomplete or is not valid JSON. Copy it again, or use the downloaded backup file.');}
 if(data?.integrity!==undefined){
  const {integrity,...payload}=data;
  if(!integrity||integrity.algorithm!=='SHA-256'||!/^[a-f0-9]{64}$/.test(integrity.sha256)||await digest(JSON.stringify(payload))!==integrity.sha256)throw Error('The backup changed during transfer. Copy it again, or use the downloaded backup file.');
 }
 validateBackup(data);
 // Decode every embedded source before changing storage, including custom-exam bundles.
 for(const exam of data.exams)decodeExam(exam);
 return {data,summary:backupSummary(data),verified:data.integrity!==undefined};
}
export function prepareBackupRestore(data,workspace,profiles){
 const nextProfiles=data.layoutProfiles?.length?validateProfiles([...profiles,...data.layoutProfiles.map(p=>({...p,id:uid(),name:p.name.slice(0,69)+' (restored)'}))]):profiles;
 const restored=restoreWorkspace(workspace,data.workspace);
 const first=data.exams.find(e=>!e.archived&&restored.map.has(locationOf(e).courseId+'\n'+locationOf(e).blockId));
 if(first){const loc=locationOf(first),destination=restored.map.get(loc.courseId+'\n'+loc.blockId);if(!locationArchived(restored.workspace,destination))restored.workspace.active=destination;}
 const exams=data.exams.map(e=>{
  const loc=locationOf(e),organization=restored.map.get(loc.courseId+'\n'+loc.blockId)||{...restored.workspace.active};
  const exam={...decodeExam(structuredClone(e)),organization,id:uid(),title:e.title+' (restored)',updatedAt:Date.now(),warnings:Array.isArray(e.warnings)?e.warnings.filter(w=>typeof w==='string'):[],unassigned:Array.isArray(e.unassigned)?e.unassigned.filter(x=>typeof x.text==='string'&&Number.isInteger(x.page)):[],attempt:e.attempt||null,history:e.history||[]};
  exam.documentId??=exam.id;
  exam.questions.forEach(q=>{q.documentId??=exam.documentId;q.sectionId??='';q.identity=[q.documentId,q.sectionId,/^\d+$/.test(q.number)?String(Number(q.number)):q.number].join('::');if(issuesFor(q).length)q.reviewed=false;});
  return exam;
 });
 return {exams,workspace:restored.workspace,profiles:nextProfiles};
}
