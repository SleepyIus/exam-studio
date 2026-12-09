import {defaultWorkspace,validateWorkspace} from './workspace.mjs';
let connection;
// Notify cloud backup only after a successful local write. No exam data is sent in this event.
function librarySaved(){
 if(typeof window==='undefined')return;
 try{localStorage.setItem('exam-studio-library-revision',crypto.randomUUID());}catch{}
 window.dispatchEvent(new Event('exam-library-saved'));
}
function db(){return connection??=(new Promise((resolve,reject)=>{const r=indexedDB.open('exam-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('exams',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Browser storage is unavailable. Enable site storage to save exams.'));}));}
export async function getExams(){const d=await db();return new Promise((res,rej)=>{const r=d.transaction('exams').objectStore('exams').getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.updatedAt-a.updatedAt));r.onerror=()=>rej(r.error);});}
export async function saveExam(exam){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('exams','readwrite');t.objectStore('exams').put(exam);t.oncomplete=()=>{librarySaved();res();};t.onerror=()=>rej(Error('Could not save this exam. Your browser storage may be full. Export a backup before leaving.'));t.onabort=()=>rej(Error('Saving was interrupted. Export a backup before leaving.'));});}
// A restore commits all new copies together; a failed write leaves none behind.
export async function saveExams(exams){const d=await db();return new Promise((resolve,reject)=>{
 const transaction=d.transaction('exams','readwrite');
 transaction.oncomplete=()=>{librarySaved();resolve();};
 transaction.onabort=transaction.onerror=()=>reject(Error('The backup could not be saved. No exams were restored. Your browser storage may be full.'));
 try{for(const exam of exams)transaction.objectStore('exams').put(exam);}catch(error){transaction.abort();reject(error);}
});}
export async function deleteExam(id){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('exams','readwrite');t.objectStore('exams').delete(id);t.oncomplete=()=>{librarySaved();res();};t.onerror=()=>rej(t.error);});}
export function toBackup(exams,layoutProfiles=[],workspace){return {format:'exam-studio',version:1,layoutProfiles,...(workspace?{workspace}:{}),exportedAt:new Date().toISOString(),exams:exams.map(encodeExam)};}
function encodeSource(s){if(!s)return null;const bytes=new Uint8Array(s.bytes);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {name:s.name,base64:btoa(binary)};}
export function decodeSource(s){if(!s)return null;const binary=atob(s.base64);return {name:s.name,bytes:Uint8Array.from(binary,c=>c.charCodeAt(0))};}

export function getProfiles(){try{return JSON.parse(localStorage.getItem('exam-studio-layout-profiles')||'[]');}catch{return [];}}
export function saveProfiles(profiles){localStorage.setItem('exam-studio-layout-profiles',JSON.stringify(profiles));librarySaved();}

function encodeExam(e){return {...e,source:encodeSource(e.source),keySource:encodeSource(e.keySource),...(e.sourceBundles?{sourceBundles:e.sourceBundles.map(encodeExam)}:{})};}
export function decodeExam(e){return {...e,source:decodeSource(e.source),keySource:decodeSource(e.keySource),...(e.sourceBundles?{sourceBundles:e.sourceBundles.map(decodeExam)}:{})};}
export function getWorkspace(){const raw=localStorage.getItem('exam-studio-workspace');return raw?validateWorkspace(JSON.parse(raw)):defaultWorkspace();}
export function saveWorkspace(w){validateWorkspace(w);localStorage.setItem('exam-studio-workspace',JSON.stringify(w));librarySaved();}
