import {getWorkspace,saveWorkspace} from './storage.mjs';
import {INBOX,locationOf,locationName,locationArchived,sameLocation,addCourse,addBlock,ensureActive} from './workspace.mjs';
import {bankRows,questionRef,questionUnits,duplicateCandidates,makeCustomExam,expandQuestionSelection,pickShortSession} from './question-bank.mjs';
import {TYPES,practiceIssuesFor,practiceSummary,scoreExam,answered} from './core.mjs';
import {attemptQuestions} from './shuffle.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(text,action,extra='')=>`<button class="btn secondary small" data-action="bank-${action}" ${extra}>${text}</button>`;
export function createBankUI(api){
 let workspace;try{workspace=getWorkspace();}catch(error){workspace=api.fallbackWorkspace();api.report(error.message);}
 let showOlder=false,showArchived=false,page=0,selected=new Set();
 const save=()=>{saveWorkspace(workspace);};
 const clear=()=>{selected.clear();page=0;};
 const all=()=>api.exams();
 const rows=()=>bankRows(all(),workspace,{otherBlocks:showOlder,archived:showArchived});
 const selectors=()=>`<div class="organization-toolbar"><label>Course<select id="bank-course">${workspace.courses.filter(c=>!c.archived).map(c=>`<option value="${esc(c.id)}" ${c.id===workspace.active.courseId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><label>Exam block<select id="bank-block">${workspace.courses.find(c=>c.id===workspace.active.courseId).blocks.filter(b=>!b.archived).map(b=>`<option value="${esc(b.id)}" ${b.id===workspace.active.blockId?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>${btn('Organize','organize')}<label class="compact-check"><input id="bank-older" type="checkbox" ${showOlder?'checked':''}> Include other blocks</label><label class="compact-check"><input id="bank-archived" type="checkbox" ${showArchived?'checked':''}> Include archived</label></div>`;
 const cardTools=e=>`<div class="bank-card-tools"><small>${esc(locationName(workspace,locationOf(e)))}${e.custom?' · Custom copy':''}${e.archived?' · Archived':''}</small>${btn('Move','move',`data-id="${esc(e.id)}"`)}${btn(e.archived?'Restore':'Archive','archive',`data-id="${esc(e.id)}"`)}</div>`;
 const visible=e=>(showOlder||sameLocation(locationOf(e),workspace.active))&&(showArchived||!e.archived&&!locationArchived(workspace,locationOf(e)));
 function view(){
  const list=rows(),duplicates=duplicateCandidates(list),pages=Math.max(1,Math.ceil(list.length/25)),unitSizes=new Map();page=Math.min(page,pages-1);
  const available=new Set(list.map(row=>row.ref));
  for(const ref of selected)if(!available.has(ref))selected.delete(ref);
  for(const exam of new Set(list.slice(page*25,page*25+25).map(row=>row.exam)))for(const unit of questionUnits(exam))for(const q of unit)unitSizes.set(questionRef(exam.id,q.id),unit.length);
  return `<main class="library-main"><div class="page-heading"><div><h1>Question bank</h1><p>Build a practice exam from your imported exams. Answers stay hidden.</p></div></div>${selectors()}<div class="bank-selection"><strong>${selected.size} selected</strong>${btn('Select this page','select-page')}${btn('Clear selection','clear')}${btn('Build practice exam','build',selected.size?'':'disabled')}</div><p class="helper">Connected case questions are selected together. Custom exams are independent copies and do not add duplicates to this bank.</p><div class="bank-list">${list.slice(page*25,page*25+25).map(row=>{const q=row.question,unitSize=unitSizes.get(row.ref);return `<article class="bank-row"><label class="bank-question"><input type="checkbox" data-bank-ref="${esc(row.ref)}" ${selected.has(row.ref)?'checked':''}><span><strong>${esc(row.exam.title)} · Q${esc(q.number)}</strong><small>${esc(TYPES[q.type])}${unitSize>1?' · '+unitSize+' connected questions':''}${row.archived?' · Archived':''}${duplicates.has(row.ref)?' · Possible duplicate':''}${practiceIssuesFor(q).length?' · Needs fixes':''}</small></span></label><details><summary>Preview question</summary><p>${esc(q.prompt)}</p></details>${btn(q.bankArchived?'Restore question':'Archive question','question-archive',`data-ref="${esc(row.ref)}"`)}</article>`;}).join('')||'<p>No questions in this selection. Import an exam or choose another block.</p>'}</div><div class="bank-pagination">${btn('Previous','page',`data-step="-1" ${page===0?'disabled':''}`)}<span>Page ${page+1} of ${pages} · ${list.length} questions</span>${btn('Next','page',`data-step="1" ${page===pages-1?'disabled':''}`)}</div><details class="setup-more"><summary>Case grouping</summary><p>If a case connection was not recognized, select its questions from one source and keep them together. This preserves their individual information and original order.</p>${btn('Keep selected questions together','group',selected.size>1?'':'disabled')}</details></main>`;
 }
 function toggle(ref,on){const [eid,qid]=JSON.parse(ref),e=all().find(e=>e.id===eid);for(const id of expandQuestionSelection(e,[qid])){const key=questionRef(eid,id);if(on)selected.add(key);else selected.delete(key);}}
 async function build(refs,reason='custom',suggestion='My practice exam'){
  const draft=makeCustomExam(all(),refs,{title:suggestion,organization:workspace.active,reason}),info=practiceSummary(draft);
  if(info.blocked.length||info.missingSource)throw Error('Some selected questions or their connected case questions need fixes. Repair the source exam before building this selection.');
  const archived=draft.questions.some(q=>{const e=all().find(e=>e.id===q.origin.examId);return e&&(e.archived||locationArchived(workspace,locationOf(e))||e.questions.find(x=>x.id===q.origin.questionId)?.bankArchived);});
  if(!await api.modal('Create practice exam',`<label>Name<input id="bank-name" maxlength="150" required value="${esc(suggestion)}"></label><p>${draft.questions.length} questions, including connected case questions, will be copied in source order to ${esc(locationName(workspace,workspace.active))}.</p>${archived?'<label class="setup-check"><input id="bank-include-archive" type="checkbox" required> Include archived material required by this selection.</label>':''}<p class="helper">Later edits or archiving of the originals will not change this copy or its attempts. The original sources may contain answers; they remain hidden during practice.</p>`,'Create exam'))return;
  draft.title=document.querySelector('#bank-name').value.trim();if(!draft.title)throw Error('Enter an exam name.');
  if(await api.persist(draft)===false)throw Error('The new exam could not be saved. Export a backup and free browser storage before trying again.');clear();api.open(draft);
 }
 async function organize(){
  const body=`<p>Choose a course and exam block in the library before importing. Archiving keeps exams, attempts, and backups.</p><label>Action<select id="organization-action"><option value="course">Add course</option><option value="block">Add block to current course</option><option value="archive-block">Archive current block</option><option value="archive-course">Archive current course</option><option value="restore">Restore archived course / block</option></select></label><label>Name for a new course or block<input id="organization-name" maxlength="100"></label><label>Archived material<select id="organization-restore">${workspace.courses.flatMap(c=>[...(c.archived?[`<option value="${esc(JSON.stringify([c.id,null]))}">${esc(c.name)}</option>`]:[]),...c.blocks.filter(b=>b.archived).map(b=>`<option value="${esc(JSON.stringify([c.id,b.id]))}">${esc(c.name+' / '+b.name)}</option>`)]).join('')||'<option value="">None</option>'}</select></label>`;
  if(!await api.modal('Organize courses and blocks',body,'Save'))return;
  const next=structuredClone(workspace),action=document.querySelector('#organization-action').value,name=document.querySelector('#organization-name').value;
  if(action==='course')addCourse(next,name);
  if(action==='block')addBlock(next,next.active.courseId,name);
  if(action.startsWith('archive-')){const c=next.courses.find(c=>c.id===next.active.courseId);if(c.id===INBOX.courseId)throw Error('Keep the Unsorted inbox available. Move exams to a named course before archiving a block.');if(action==='archive-course')c.archived=true;else c.blocks.find(b=>b.id===next.active.blockId).archived=true;ensureActive(next);}
  if(action==='restore'){const value=document.querySelector('#organization-restore').value;if(!value)return;const [cid,bid]=JSON.parse(value),c=next.courses.find(c=>c.id===cid);c.archived=false;if(bid)c.blocks.find(b=>b.id===bid).archived=false;}
  saveWorkspace(next);workspace=next;showOlder=false;showArchived=false;clear();api.render();
 }
 async function action(action,el){
  if(!action.startsWith('bank-'))return false;
  const op=action.slice(5);
  if(op==='open'){clear();api.show();}
  if(op==='organize')await organize();
  if(op==='archive'){const e=all().find(e=>e.id===el.dataset.id);e.archived=!e.archived;await api.persist(e);clear();api.render();}
  if(op==='move'){const e=all().find(e=>e.id===el.dataset.id);if(await api.modal('Move exam',`<label>Destination<select id="bank-destination">${workspace.courses.filter(c=>!c.archived).flatMap(c=>c.blocks.filter(b=>!b.archived).map(b=>`<option value="${esc(JSON.stringify({courseId:c.id,blockId:b.id}))}">${esc(c.name+' / '+b.name)}</option>`)).join('')}</select></label>`,'Move exam')){e.organization=JSON.parse(document.querySelector('#bank-destination').value);await api.persist(e);clear();api.render();}}
  if(op==='question-archive'){const [eid,qid]=JSON.parse(el.dataset.ref),e=all().find(e=>e.id===eid),q=e.questions.find(q=>q.id===qid);q.bankArchived=!q.bankArchived;await api.persist(e);clear();api.render();}
  if(op==='page'){page+=Number(el.dataset.step);api.render();}
  if(op==='select-page'){for(const row of rows().slice(page*25,page*25+25))toggle(row.ref,true);api.render();}
  if(op==='clear'){clear();api.render();}
  if(op==='build')await build([...selected]);
  if(op==='group'){const values=[...selected].map(JSON.parse),ids=new Set(values.map(v=>v[0]));if(ids.size!==1)throw Error('Choose connected questions from one source exam.');const e=all().find(e=>e.id===values[0][0]);if(await api.modal('Keep these questions together?',`<p>These ${values.length} questions will be selected together in future custom exams. Their wording and case updates will stay on their original questions.</p>`,'Keep together')){const id=crypto.randomUUID();for(const [,qid]of values)e.questions.find(q=>q.id===qid).bankGroup=id;await api.persist(e);api.render();}}
  return true;
 }
 async function change(el){
  if(el.dataset.bankRef){toggle(el.dataset.bankRef,el.checked);api.render();return true;}
  if(el.id==='bank-course'){const c=workspace.courses.find(c=>c.id===el.value),b=c.blocks.find(b=>!b.archived);if(!b)throw Error('Restore or add a block in that course first.');workspace.active={courseId:c.id,blockId:b.id};showOlder=false;showArchived=false;save();}
  else if(el.id==='bank-block'){workspace.active.blockId=el.value;showOlder=false;showArchived=false;save();}
  else if(el.id==='bank-older')showOlder=el.checked;
  else if(el.id==='bank-archived')showArchived=el.checked;
  else return false;
  clear();api.render();return true;
 }
 async function short(exam){
  if(!await api.modal('Short practice session',`<label>Target question count<input id="short-count" type="number" min="1" max="${exam.questions.length}" value="${Math.min(10,exam.questions.length)}" required></label><p>Choose random questions while keeping their original order. Connected cases stay together, so the actual count may be higher.</p>`,'Choose questions'))return;
  const ids=pickShortSession(exam,practiceSummary(exam).available.map(q=>q.id),Number(document.querySelector('#short-count').value));
  if(!ids.length)throw Error('No complete question groups are available.');
  await build(ids.map(id=>questionRef(exam.id,id)),'short',exam.title.slice(0,120)+' · Short practice');
 }
 async function retake(exam){
  const qs=attemptQuestions(exam),score=scoreExam(exam,exam.attempt.answers),filters={missed:qs.filter((q,i)=>score.items[i].status==='incorrect'),unanswered:qs.filter(q=>!answered(q,exam.attempt.answers[q.id])),flagged:qs.filter(q=>exam.attempt.flags.includes(q.id)),ungraded:qs.filter((q,i)=>score.items[i].status==='ungraded')};
  if(!await api.modal('Focused practice',`<label>Practice<select id="retake-kind">${Object.entries(filters).map(([key,qs])=>`<option value="${key}" ${qs.length?'':'disabled'}>${key[0].toUpperCase()+key.slice(1)} (${qs.length})</option>`).join('')}</select></label><p>Ungraded questions are separate from incorrect answers. Connected cases are included in full. Your completed attempt stays saved in this exam.</p>`,'Choose questions'))return;
  const key=document.querySelector('#retake-kind').value,chosen=filters[key];if(!chosen?.length)throw Error('No questions match that selection.');
  await build(chosen.map(q=>questionRef(exam.id,q.id)),'retake',exam.title.slice(0,115)+' · '+key);
 }
 return {selectors,cardTools,visible,view,action,change,short,retake,get workspace(){return workspace;},setWorkspace(w){workspace=w;clear();},assign(e){e.organization??=structuredClone(workspace.active);}};
}
