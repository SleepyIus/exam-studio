// Organization belongs to the local workspace; imported question content does not.
export const INBOX = {courseId:'inbox-course',blockId:'inbox-block'};
const nameOK = s => typeof s==='string' && s.trim().length>0 && s.length<=100;
const idOK = s => typeof s==='string' && s.length>0 && s.length<=100;
export function defaultWorkspace(){return {version:1,courses:[{id:INBOX.courseId,name:'Unsorted',archived:false,blocks:[{id:INBOX.blockId,name:'Inbox',archived:false}]}],active:{...INBOX}};}
export function validateWorkspace(w){
 if(!w||w.version!==1||!Array.isArray(w.courses)||!w.courses.length||w.courses.length>100)throw Error('Invalid course organization.');
 const ids=new Set();
 for(const c of w.courses){
  if(!idOK(c.id)||ids.has(c.id)||!nameOK(c.name)||typeof c.archived!=='boolean'||!Array.isArray(c.blocks)||!c.blocks.length||c.blocks.length>100)throw Error('Invalid course.');
  ids.add(c.id);const blocks=new Set();
  for(const b of c.blocks){if(!idOK(b.id)||blocks.has(b.id)||!nameOK(b.name)||typeof b.archived!=='boolean')throw Error('Invalid exam block.');blocks.add(b.id);}
 }
 if(!locationExists(w,w.active))throw Error('Choose an existing course and exam block.');
 return w;
}
export const locationOf = exam => exam.organization||INBOX;
export function locationExists(w,loc){return !!loc&&!!w.courses.find(c=>c.id===loc.courseId)?.blocks.some(b=>b.id===loc.blockId);}
export function locationArchived(w,loc){const c=w.courses.find(c=>c.id===loc?.courseId),b=c?.blocks.find(b=>b.id===loc?.blockId);return !c||!b||c.archived||b.archived;}
export function locationName(w,loc){const c=w.courses.find(c=>c.id===loc?.courseId),b=c?.blocks.find(b=>b.id===loc?.blockId);return c&&b?`${c.name} / ${b.name}`:'Unsorted / Inbox';}
export function sameLocation(a,b){return a?.courseId===b?.courseId&&a?.blockId===b?.blockId;}
export function addCourse(w,name){
 if(!nameOK(name)||w.courses.length>=100)throw Error('Use a course name of 1–100 characters.');
 if(w.courses.some(c=>c.name.toLowerCase()===name.trim().toLowerCase()))throw Error('That course already exists.');
 const c={id:crypto.randomUUID(),name:name.trim(),archived:false,blocks:[{id:crypto.randomUUID(),name:'Exam 1',archived:false}]};w.courses.push(c);w.active={courseId:c.id,blockId:c.blocks[0].id};return c;
}
export function addBlock(w,courseId,name){
 const c=w.courses.find(c=>c.id===courseId);if(!c||c.archived||!nameOK(name)||c.blocks.length>=100)throw Error('Choose an active course and a block name of 1–100 characters.');
 if(c.blocks.some(b=>b.name.toLowerCase()===name.trim().toLowerCase()))throw Error('That exam block already exists.');
 const b={id:crypto.randomUUID(),name:name.trim(),archived:false};c.blocks.push(b);w.active={courseId,blockId:b.id};return b;
}
export function ensureActive(w){
 if(!locationArchived(w,w.active))return;
 let c=w.courses.find(c=>c.id===INBOX.courseId);
 if(!c){c=defaultWorkspace().courses[0];w.courses.push(c);}
 c.archived=false;let b=c.blocks.find(b=>b.id===INBOX.blockId);
 if(!b){b=defaultWorkspace().courses[0].blocks[0];c.blocks.push(b);}b.archived=false;w.active={...INBOX};
}
// Restore copies into new course/block IDs; never modify current organization.
export function restoreWorkspace(current,incoming){
 const next=structuredClone(current),map=new Map();
 if(!incoming)return {workspace:next,map};
 validateWorkspace(incoming);
 for(const c of incoming.courses){const course={...structuredClone(c),id:crypto.randomUUID(),name:(c.name+' (restored)').slice(0,100)};course.blocks=course.blocks.map(b=>{const restored={...b,id:crypto.randomUUID()};map.set(c.id+'\n'+b.id,{courseId:course.id,blockId:restored.id});return restored;});next.courses.push(course);}
 validateWorkspace(next);return {workspace:next,map};
}
