import {captureAttemptContent,buildAttemptReport} from './attempt-report.mjs';
import {showAnswerExports} from './export-ui.mjs';
import {showBackupExport,showBackupRestore} from './backup-ui.mjs';
import {prepareBackupRestore} from './backup-transfer.mjs';
import {createBankUI} from './bank-ui.mjs';
import {createStudyTools} from './study-tools.mjs';
import {sourceForQuestion} from './question-bank.mjs';
import {defaultWorkspace} from './workspace.mjs';
import {isFields,blankFields,fieldsView,fieldsEditor,fieldAnswer,fieldValue,fieldHint} from './entry-fields.mjs';
import {highlightView,toggleHighlight} from './highlight.mjs';
import {changeOrder,orderAnswer} from './ordering.mjs';
import {orderingView} from './ordering-view.mjs';
import {isGrouped,blankGroups,completeGroupedResponse,selectionLimit} from './response-groups.mjs';
import {groupGrid,groupEditor,groupAnswer} from './response-group-view.mjs';
import {choiceShuffleBlock,matrixShuffleBlock,shufflePlan,createAttempt,displayChoices,displayMatrixRows,hasChoiceOrder,sourceLabelMap,validateAttemptOrder,attemptQuestions} from './shuffle.mjs';
import {examFromFile,validateSourcePages,canConfirmStructured} from './exam-file.mjs';
import {blankMatrix,completeMatrix,removeMatrixPart} from './matrix.mjs';
import {reviewQueue,sourceBoxes} from './review-queue.mjs';
import {validateRules,validateProfiles,textCorrections,applyTextCorrections,reviewSnapshot,restoreReviewSnapshot,cropValid,exhibitsFor,contextsFor,linkContext,coverageFor} from './review.mjs';
import {TYPES,uid,blankQuestion,issuesFor,practiceIssuesFor,practiceSummary,hasKey,keyForAttempt,allowsPrevious,canNavigateAttempt,answered,answerLocked,feedbackState,checkAnswer,scoreExam} from './core.mjs';
import {parseExam,parseAnswerKey,applyKey,linesFromPages} from './parser.mjs';
import {extractPDF,openPDF} from './pdf.mjs';
import {extractionRecord} from './pdf-geometry.mjs';
import {diagnosticSummary} from './extraction-data.mjs';
import {getExams,saveExam,saveExams,deleteExam,saveWorkspace,getProfiles,saveProfiles} from './storage.mjs';

const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={book:'<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zM13 7a3 3 0 0 1 3-3h5v15h-5a4 4 0 0 0-3 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',file:'<path d="M14 3H5v18h14V8zM14 3v6h5M8 13h8M8 17h5"/>',upload:'<path d="M12 16V3m-4 4 4-4 4 4M4 15v6h16v-6"/>',check:'<path d="m5 12 4 4L19 6"/>',flag:'<path d="M5 21V3m0 1c5-4 8 4 14 0v10c-6 4-9-4-14 0"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',download:'<path d="M12 3v13m-4-4 4 4 4-4M4 17v4h16v-4"/>',alert:'<path d="m12 3 10 18H2zM12 9v5M12 17h.01"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',chevron:'<path d="m9 5 7 7-7 7"/>',edit:'<path d="m15 4 5 5M4 20l4-1L21 6l-5-5L3 14z"/>'};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.file}</svg>`;
const button=(label,action,cls='secondary',extra='')=>`<button class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
let exams=[],view='library',current=null,position=0,sourcePage=1,sourceKind='source',sourceZoom=1,pdfDoc=null,pdfIdentity=null,renderTask=null,renderSerial=0,saveTimer=null,saving=0,storageError='',busy=false,filter='all',query='',toastTimer,sourceBlock=null;
const ready=e=>practiceSummary(e).canStart;
let revealAnswers=false,showSource=false;
const sessionQuestions=()=>attemptQuestions(current);
const activeQ=()=>current?(view==='exam'?sessionQuestions():current.questions)[position]:null;
const bank=createBankUI({fallbackWorkspace:defaultWorkspace,report:message=>{storageError=message;},exams:()=>exams,persist,modal,render,show:()=>selectLibraryTab('bank'),open:e=>{current=e;position=0;showSetup();}});
const study=createStudyTools({question:activeQ,attempt:()=>current?.attempt,persist,toast});
let readingQuestion=null;
document.addEventListener('exam-theme-change',e=>{if(!e.detail.persisted)toast('Theme changed for this session. Browser storage is unavailable, so the preference could not be saved.');});
function revealCurrentQuestion(grid){
 const tile=grid.querySelector('[aria-current="step"]');
 if(!tile||!grid.clientHeight)return;
 const bounds=grid.getBoundingClientRect(),target=tile.getBoundingClientRect();
 if(target.top<bounds.top+4)grid.scrollTop+=target.top-bounds.top-4;
 else if(target.bottom>bounds.bottom-4)grid.scrollTop+=target.bottom-bounds.bottom+4;
}
function revealQuestionNavigators(){document.querySelectorAll('.question-grid').forEach(revealCurrentQuestion);}
document.addEventListener('exam-theme-change',revealQuestionNavigators);
window.addEventListener('resize',revealQuestionNavigators);
document.addEventListener('toggle',e=>{if(e.target.matches('.assessment-navigation[open]'))revealQuestionNavigators();},true);
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200);}
async function persist(exam=current){if(!exam)return;if(!exams.some(e=>e.id===exam.id))bank.assign(exam);exam.documentId??=exam.id;for(const q of exam.questions){q.documentId??=exam.documentId;q.sectionId??='';q.identity=[q.documentId,q.sectionId,/^\d+$/.test(q.number)?String(Number(q.number)):q.number].join('::');}exam.updatedAt=Date.now();saving++;try{await saveExam(structuredClone(exam));storageError='';const i=exams.findIndex(e=>e.id===exam.id);if(i<0)exams.unshift(exam);else exams[i]=exam;updateSaveLabel('Saved on this browser');return true;}catch(e){storageError=e.message;toast(e.message);updateSaveLabel('Save failed — export a backup');return false;}finally{saving--;}}
function updateSaveLabel(text){const el=$('#save-label');if(el)el.textContent=text;}
function scheduleSave(){clearTimeout(saveTimer);const exam=current;updateSaveLabel('Saving…');saveTimer=setTimeout(()=>{saveTimer=null;persist(exam);},400);}
async function flush(){if(saveTimer){clearTimeout(saveTimer);saveTimer=null;await persist();}}
window.addEventListener('beforeunload',e=>{if(saveTimer||saving||storageError){e.preventDefault();e.returnValue='';}});

function shell(content){
 const workspace=view==='library'||view==='bank';
 const identity='<button class="brand" data-action="library" aria-label="Exam Studio home"><img class="brand-mark" src="./logo.svg" alt="" width="38" height="44"><span class="brand-wordmark">Exam Studio</span></button>';
 return `<div class="app-shell workspace-shell" data-view="${view}"><div class="main-shell">${view==='exam'?'':`<header class="topbar workspace-header">${identity}<div class="topbar-controls"><span class="local-badge">${icon('shield')} On-device storage</span><label class="theme-picker" for="theme-select">Theme<select id="theme-select"><option value="native" ${document.documentElement.dataset.theme!=='ati'?'selected':''}>Native</option><option value="ati" ${document.documentElement.dataset.theme==='ati'?'selected':''}>ATI</option></select></label></div></header>`}${workspace?libraryNavigation():''}${storageError?`<div class="banner danger">${esc(storageError)} ${button('Export backup','export-all','small')}</div>`:''}${content}</div></div>`;
}
function render(){
  const navigationScroll=Array.from(document.querySelectorAll('.question-grid'),grid=>grid.scrollTop);
  if(view==='library')$('#app').innerHTML=shell(libraryView());
  if(view==='bank')$('#app').innerHTML=shell(`<div ${libraryPanel('bank')}>${bank.view()}</div>${libraryTabs.filter(([id])=>id!=='bank').map(([id])=>`<div ${libraryPanel(id)}></div>`).join('')}`);
  if(view==='setup')$('#app').innerHTML=shell(setupView());
  if(view==='review'){$('#app').innerHTML=shell(reviewView());if(showSource)renderSource();}
  if(view==='exam')$('#app').innerHTML=shell(examView());
  if(view==='results')$('#app').innerHTML=shell(resultsView());
  if(current?.custom&&['setup','review'].includes(view)){
   for(const el of document.querySelectorAll('.edit-tools,[data-action="attach-key"],[data-action="attach-source"],[data-action="add-question"],[data-action="split"],[data-action="merge"],[data-action="attach-exhibit"],[data-action="crop-exhibit"],[data-action="share-exhibit"],[data-action="shared-context"]'))el.hidden=true;
   if(view==='review'&&activeQ()?.origin){const note=document.createElement('p');note.className='helper';note.textContent='Source: '+activeQ().origin.title+' · Question '+activeQ().origin.number+'. This is an independent copy. Change source-wide import settings in the original exam.';document.querySelector('.edit-intro').append(note);}
  }
  const key=view==='exam'?current.id+':'+activeQ()?.id:null;
  if(view==='exam')document.querySelectorAll('.question-grid').forEach((grid,i)=>{
   grid.scrollTop=navigationScroll[i]||0;
   if(key!==readingQuestion)revealCurrentQuestion(grid);
  });
  study.mount(view==='exam',key!==readingQuestion);readingQuestion=key;
  if(view==='exam')markCheckedChoices(activeQ());
}
const libraryTabs=[['exams','Your exams'],['bank','Question bank'],['import','Import exam'],['tools','Tools & backup']];
let libraryTab='exams';
function libraryNavigation(){
 return `<nav class="library-tabs" role="tablist" aria-label="Workspace sections">${libraryTabs.map(([id,label])=>`<button type="button" id="library-tab-${id}" class="library-tab" role="tab" aria-selected="${libraryTab===id}" aria-controls="library-panel-${id}" tabindex="${libraryTab===id?0:-1}" data-action="library-tab" data-value="${id}">${label}</button>`).join('')}</nav>`;
}
function libraryPanel(id){return `id="library-panel-${id}" class="library-panel" role="tabpanel" aria-labelledby="library-tab-${id}" tabindex="0" ${libraryTab!==id?'hidden':''}`;}
function selectLibraryTab(tab,{focus=false}={}){
 if(!libraryTabs.some(([id])=>id===tab))return;
 libraryTab=tab;
 const nextView=tab==='bank'?'bank':'library';
 if(view!==nextView){view=nextView;render();}
 for(const [id]of libraryTabs){
  const active=id===tab,button=document.getElementById('library-tab-'+id);
  button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;
  document.getElementById('library-panel-'+id).hidden=!active;
 }
 window.scrollTo({top:0,behavior:'auto'});
 if(focus)document.getElementById('library-tab-'+tab).focus({preventScroll:true});
}
function libraryView(){
 const shown=exams.filter(e=>bank.visible(e)&&(filter==='all'||(filter==='ready'?ready(e):practiceSummary(e).blocked.length>0||!ready(e)))&&e.title.toLowerCase().includes(query.toLowerCase()));
 return `<main class="library-main library-content">
  <section ${libraryPanel('exams')}>
   <div class="page-heading"><div><h1>Your exams <span class="library-total">${exams.length}</span></h1><p>Choose an exam to start or pick up where you left off.</p></div>${button(icon('plus')+' Import exam','library-tab','primary','data-value="import"')}</div>
   <section class="library-section" aria-label="Saved exams">${bank.selectors()}
    <div class="library-toolbar"><div class="tabs" aria-label="Filter exams">${[['all','All exams'],['ready','Ready to practice'],['draft','Needs fixes']].map(([v,l])=>`<button class="tab ${filter===v?'selected':''}" data-action="filter" data-value="${v}" aria-pressed="${filter===v}">${l}</button>`).join('')}</div><label class="search">${icon('search')}<input id="search" type="search" value="${esc(query)}" placeholder="Find an exam" aria-label="Find an exam"></label></div>
    <div class="exam-grid">${shown.map(examCard).join('')||`<div class="empty-state"><div class="empty-icon">${icon('book')}</div><h2>${exams.length?'No matching exams':'Your practice starts here.'}</h2><p>${exams.length?'Try another filter, course, or exam block.':'Import your first exam, try a sample, or restore a backup from another device.'}</p>${!exams.length?`<div class="library-empty-actions">${button('Import an exam','library-tab','primary','data-value="import"')}${button('Try a sample','demo','secondary')}${button('Restore backup','restore','quiet')}</div>`:''}</div>`}</div>
   </section>
  </section>
  <div ${libraryPanel('bank')}></div>
  <section ${libraryPanel('import')}>
   <div class="page-heading"><div><h1>Import exam</h1><p>Choose when to review answers as you practice.</p></div></div>
   <section class="import-hero" id="drop-zone"><div class="hero-copy"><span class="pill">FROM PAPER TO PRACTICE</span><h2>Give your PDF<br>a fresh start.</h2><p>Import your exam and choose your settings.<br>Start when you’re ready.</p><div class="hero-actions">${button(icon('upload')+' Choose a file','import','primary')}${button('Paste backup','paste-backup','secondary')}${button('Try a sample','demo','quiet')}${button('Try a matrix','matrix-demo','quiet')}</div><span class="drop-hint">Drop a PDF (20 MB) or exam JSON (5 MB) here</span></div><div class="paper-art" aria-hidden="true"><div class="back-paper"></div><div class="front-paper"><div class="paper-top"><span>Practice session</span><span>01 / 06</span></div><div class="paper-line long"></div><div class="paper-line medium"></div><div class="paper-answer"><i></i><b></b></div><div class="paper-answer selected"><i>✓</i><b></b><em>Selected</em></div><div class="paper-answer"><i></i><b></b></div><div class="paper-footer"><span>Take it one question at a time.</span></div></div><div class="floating-check">${icon('check')}</div></div></section>
   <p class="library-import-note">New exams go into your selected course and exam block. ${button('Choose course / block','library-course','text-button')}</p>
  </section>
  <section ${libraryPanel('tools')}>
   <div class="page-heading"><div><h1>Tools & backup</h1><p>Move your progress between devices or prepare your next exam.</p></div></div>
   <div class="library-tools-grid">
    <section class="library-tool-card"><span class="library-tool-icon">${icon('download')}</span><h2>Keep your progress</h2><p>Back up your exams, answers, and original PDFs. Restore the file on another device to continue.</p><div class="library-tool-actions">${button('Export backup','export-all','primary',exams.length?'':'disabled')}${button('Restore backup','restore','secondary')}</div><p class="helper">Saved in this browser. Devices do not sync automatically.</p></section>
    <section class="library-tool-card"><span class="library-tool-icon">${icon('file')}</span><h2>Make your next import simpler</h2><p>Use the optional creation prompt to ask your AI for an exam file alongside the PDF, with questions, keys, and tables in place.</p><div class="library-tool-actions">${button('Get creation prompt','creation-guide','primary')}${button('Try an exam file','structured-demo','secondary')}</div></section>
   </div>
   <div class="library-help">${button('About Exam Studio','help','quiet')}<span>Help, supported formats, and storage.</span></div>
  </section>
  <footer class="library-footer"><span>Made for focused practice.</span><span>PDFs are processed on your device · No AI</span></footer>
 </main>`;
}
function examCard(e){const summary=practiceSummary(e),attempt=e.attempt,last=e.history?.at(-1);return `<article class="exam-card"><div class="card-top"><span class="file-symbol">${icon('file')}</span><span class="status ${summary.canStart?'ready':'draft'}">${summary.blocked.length?'Some questions need fixes':summary.canStart?'Ready to start':'Needs setup'}</span></div><h3>${esc(e.title)}</h3><p class="card-meta">${e.questions.length} questions</p>${bank.cardTools(e)}${last?`<div class="last-score">Last attempt <strong>${last.percent===null?'Ungraded':last.percent+'%'}</strong><small>${last.correct}/${last.graded} graded questions${last.unverified?' · Unverified key':''}</small></div>`:`<div class="card-note">${attempt?.immediateFeedback?'Immediate feedback on':'Answers hidden until submission'}</div>`}<div class="card-actions">${attempt?.finishedAt?button('Results','show-results','quiet small',`data-id="${e.id}"`):''}${button(attempt&&!attempt.finishedAt?'Resume exam':'Open exam',attempt&&!attempt.finishedAt?'resume':'start-card','primary small',`data-id="${e.id}"`)}${button(icon('edit'),'edit','icon-button',`data-id="${e.id}" aria-label="Fix import for ${esc(e.title)}"`)}${e.history?.some(h=>h.report)?button('Saved reports','export-answers','quiet small',`data-id="${e.id}"`):''}${button(icon('download'),'export','icon-button',`data-id="${e.id}" aria-label="Export ${esc(e.title)}"`)}${button(icon('close'),'delete','icon-button',`data-id="${e.id}" aria-label="Delete ${esc(e.title)}"`)}</div></article>`;}
function showSetup(){view='setup';revealAnswers=false;showSource=false;render();window.scrollTo(0,0);}
function setupView(){
 const info=practiceSummary(current),selection={...current,questions:info.available},plan=shufflePlan(selection,{choices:true,matrixRows:true}),notes=(current.warnings?.length||0)+(current.unassigned?.length||0);
 return `<main class="setup-main"><nav class="setup-back">${button('Exam library','library','quiet small')}</nav><section class="setup-card"><div class="setup-symbol">${icon('book')}</div><p class="setup-kicker">YOUR PRACTICE SESSION</p><h1>${esc(current.title)}</h1><p class="setup-description">Choose how you want to practice.</p><div class="setup-facts"><span><strong>${current.questions.length}</strong> questions</span><span>Untimed</span><span>Progress saved</span></div>
 ${info.missingSource?'<div class="setup-attention">Attach the matching source PDF to use this exam.</div>':''}
 ${info.blocked.length?`<div class="setup-attention"><strong>${info.available.length} ready · ${info.blocked.length} ${info.blocked.length===1?'needs':'need'} fixes</strong><p>These questions can’t be used yet. They will stay saved in your exam.</p><details><summary>Which questions?</summary><ul>${info.blocked.map(x=>`<li>Question ${esc(x.question.number)}: ${esc(x.issues[0])}</li>`).join('')}</ul></details>${info.available.length?`<label class="setup-check"><input id="skip-blocked" type="checkbox"> Practice the ${info.available.length} ready question${info.available.length===1?'':'s'} and leave ${info.blocked.length} for later.</label>`:''}</div>`:''}
 ${!current.questions.length?'<p class="setup-attention">No questions were found. Open Fix import to add them from your source.</p>':''}
 ${plan.choices.length?'<div class="setup-options"><label class="setup-check"><input id="setup-shuffle" type="checkbox"><span>Shuffle answer choices<small>Keep the questions in their original order.</small></span></label></div>':'<div class="setup-options"><p class="helper">These questions keep their original answer order.</p></div>'}
 <label class="setup-check setup-navigation"><input id="setup-previous" type="checkbox" role="switch" checked><span>Allow previous questions<small>Off: move forward one question at a time. You can’t go back until after submission.</small></span></label>
 <label class="setup-check setup-navigation"><input id="setup-feedback" type="checkbox" role="switch" aria-labelledby="feedback-label" aria-describedby="feedback-help"><span><span id="feedback-label">Immediate feedback</span><small id="feedback-help">Use Check answer to lock your response and see the result before moving on.</small></span></label>
 <p class="setup-key-note">${info.supplied?`${info.supplied} supplied answer key${info.supplied===1?'':'s'} found. ${info.supplied>info.confirmed?'Your score will be labeled unverified until the key is checked.':'All supplied keys have been verified.'}`:'No usable answer key found. You can still practice and save your responses.'}</p>
 ${button(info.blocked.length?'Start '+info.available.length+' question'+(info.available.length===1?'':'s'):'Start practice','begin-session','primary full',info.canStart?'':'disabled')}
 <div class="setup-secondary">${current.attempt&&!current.attempt.finishedAt?button('Resume saved attempt','resume-current','secondary'):''}${button('Fix import','fix-current','text-button')}</div>
 <details class="setup-more"><summary>More options</summary>${button('Create a short session','short-session','secondary small')}<label>Scoring<select id="setup-grading"><option value="supplied">Use supplied keys (unchecked keys are unverified)</option><option value="confirmed">Use checked keys only</option></select></label><div>${button(info.supplied?'Attach a different answer key':'Add an answer key','attach-key','secondary small')}${info.missingSource?button('Attach source PDF','attach-source','secondary small'):''}${button('Export backup','export-current','quiet small')}</div>${plan.matrices.length?`<label class="setup-check"><input id="setup-matrix" type="checkbox"> Shuffle independent matrix rows</label>`:''}<p class="helper">Choices that refer to other choices keep their order. Matrix columns stay fixed.</p>${notes?'<p class="helper">Some parts of this import may need attention. Fix import contains the source and detailed notes.</p>':''}<p class="helper">Automatic checks can miss layout errors. You can flag a question during practice and fix it later.</p></details></section><p class="setup-footer">${icon('shield')} Saved in this browser</p></main>`;
}
function reviewView(){const q=activeQ();return `<main class="review-main"><div class="review-heading"><div><div class="eyebrow">OPTIONAL EDITING</div><input class="title-input" id="exam-title" value="${esc(current.title)}" aria-label="Exam title" maxlength="150"><p id="save-label">Saved on this browser</p></div>${button('Back to setup','setup','primary')}</div>
 <div class="edit-intro"><p>Fix only what needs attention. You don’t need to check every question before practicing.</p><div>${button(showSource?'Hide source':'Show source PDF / file','toggle-source','secondary small')}${button(revealAnswers?'Hide answers':'Show answers & explanations','toggle-answers','quiet small')}</div><p class="helper">${showSource?'Your original source may contain answers.':revealAnswers?'Answer keys and explanations are visible below.':'Answers are hidden. Opening the original source may reveal them.'}</p></div>
 <details class="edit-tools"><summary>Advanced import tools</summary>${queueView()}${showSource?coverageView():'<p class="helper">Show the source to use import rules, coverage, and bulk corrections. Original source text may contain answers.</p>'}${current.importFormat==='exam-studio-exam'&&revealAnswers?button('Confirm checked exam','confirm-structured','secondary small',canConfirmStructured(current)?'':'disabled'):''}${button('Attach answer key','attach-key','secondary small')}${!current.source&&current.structuredSource?button('Attach source PDF','attach-source','secondary small'):''}</details>
 <div class="review-workspace ${showSource?'':'source-hidden'}">${showSource?`<section class="source-panel" aria-label="Original source"><div class="panel-toolbar"><strong>Original source</strong><select id="source-kind" aria-label="Source document"><option value="source" ${sourceKind==='source'?'selected':''}>Exam source</option>${sourceForQuestion(current,q).keySource?`<option value="keySource" ${sourceKind==='keySource'?'selected':''}>Answer key PDF</option>`:''}</select></div><div class="pdf-controls">${button('Previous','pdf-prev','quiet small',sourcePage<=1?'disabled':'')}<span id="pdf-page">Page ${sourcePage}</span><select id="source-zoom" aria-label="PDF zoom"><option value="1">Fit width</option><option value="1.5">150%</option><option value="2">200%</option></select>${button('Next','pdf-next','quiet small')}</div><div class="pdf-scroll"><div id="pdf-loading">Loading source…</div><canvas id="pdf-canvas" aria-label="Original PDF page"></canvas></div><div class="source-caption"></div></section>`:''}<section class="question-editor" aria-label="Question editor"><div class="panel-toolbar"><div class="question-picker"><label for="question-picker">Question</label><select id="question-picker">${current.questions.map((x,i)=>`<option value="${i}" ${i===position?'selected':''}>${i+1} of ${current.questions.length}${practiceIssuesFor(x).length?' · Needs fixes':''}</option>`).join('')}</select></div>${button('Add question','add-question','quiet small')}</div>${q?editor(q):`<div class="no-questions"><h2>Add a question</h2><p>Open the source and enter a question to get started.</p>${button('Add question','add-question','primary')}</div>`}</section></div></main>`;}
function matrixGrid(q,value={},key=false){const m=q.matrix,rows=key?m.rows:displayMatrixRows(q,current?.attempt);return `<div class="matrix-scroll" role="region" aria-label="${key?'Matrix answer key':'Matrix answers'}" tabindex="0"><table class="matrix-grid"><caption class="${key?'':'sr-only'}">${key?'Answer key — copy only from your source':instructions(q)}</caption><thead><tr><th scope="col">Row</th>${m.columns.map(c=>`<th scope="col">${esc(c.text||'Unnamed column')}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr><th scope="row">${esc(r.text||'Unnamed row')}</th>${m.columns.map((c,j)=>`<td><input id="matrix-${key?'key':'answer'}-${i}-${j}" type="${m.mode==='single'?'radio':'checkbox'}" name="matrix-${key?'key':'answer'}-${esc(r.id)}" data-matrix-row="${esc(r.id)}" data-matrix-key="${key}" value="${esc(c.id)}" aria-label="${esc(r.text||'Row '+(i+1))}: ${esc(c.text||'Column '+(j+1))}" ${value[r.id]?.includes(c.id)?'checked':''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
function matrixEditor(q){const m=q.matrix;return `<section class="matrix-editor"><h3>Matrix setup</h3><p class="helper">Edit the row and column text here. Use Show answers &amp; explanations only if you want to inspect the key.</p><label>Selections per row<select id="matrix-mode"><option value="single" ${m.mode==='single'?'selected':''}>One selection</option><option value="multiple" ${m.mode==='multiple'?'selected':''}>Multiple selections</option></select></label><h4>Columns</h4>${m.columns.map((c,i)=>`<div class="matrix-edit-line"><label>Column ${i+1}<input data-matrix-text="column" data-id="${esc(c.id)}" value="${esc(c.text)}" maxlength="300"></label>${button('Remove','matrix-remove-column','quiet small',`data-id="${esc(c.id)}" aria-label="Remove column ${i+1}"`)}</div>`).join('')}${button('Add column','matrix-add-column','secondary small',m.columns.length>=10?'disabled':'')}<h4>Rows</h4>${m.rows.map((r,i)=>`<div class="matrix-edit-line"><label>Row ${i+1}<textarea data-matrix-text="row" data-id="${esc(r.id)}" rows="2" maxlength="10000">${esc(r.text)}</textarea></label>${button('Remove','matrix-remove-row','quiet small',`data-id="${esc(r.id)}" aria-label="Remove row ${i+1}"`)}</div>`).join('')}${button('Add row','matrix-add-row','secondary small',m.rows.length>=30?'disabled':'')}${revealAnswers?`${matrixGrid(q,m.key,true)}${button('Clear matrix key','matrix-clear-key','quiet small')}<p class="helper">A complete key is required to grade a matrix. Clear all key selections to leave it ungraded. Exact match across every row earns 1 point; no partial credit.</p>`:""}</section>`;}
function queueView(){const items=reviewQueue(current),left=current.questions.filter(q=>!q.reviewed||issuesFor(q).length).length;return `<section id="guided-review" class="guided-review"><div><strong>Guided review</strong><span>${current.questions.length-left} of ${current.questions.length} questions checked · ${items.length} pending tasks</span></div>${items.length?`<label class="sr-only" for="review-queue">Review task</label><select id="review-queue"><option value="">Choose a task — corrections first</option>${items.map(x=>`<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('')}</select>${button('Next to review','queue-next','primary small')}`:(current.questions.length?'<span class="status ready">Ready to practice</span>':button('Add a question','add-question','primary small'))}</section>`;}
function jumpReview(item){sourceBlock=null;if(item.kind!=='question')showSource=true;if(item.kind==='question'){position=item.index;sourceKind='source';sourcePage=item.page;}if(item.kind==='block'){sourceBlock=item.id;sourceKind='source';sourcePage=item.page;coverageFilter='unassigned';coverageOffset=Math.max(0,Math.floor(coverageFor(current).filter(x=>x.role==='unassigned').findIndex(x=>x.id===item.id)/40)*40);}render();if(item.kind!=='question'){document.querySelector('.import-report').open=true;document.querySelector('.import-report').scrollIntoView({block:'start'});}else document.querySelector('.review-workspace').scrollIntoView({block:'start'});}
async function importMatrixDemo(){
 const response=await fetch('./matrix-sample.pdf');if(!response.ok)throw Error('The matrix sample could not be loaded.');
 const bytes=new Uint8Array(await response.arrayBuffer()),documentId=uid(),q1={...blankQuestion(1),type:'matrix',prompt:'Classify each number as odd or even.',options:[],pages:[1],matrix:{mode:'single',columns:[{id:'odd',text:'Odd'},{id:'even',text:'Even'}],rows:[{id:'three',text:'3'},{id:'four',text:'4'}],key:{three:['odd'],four:['even']}}},q2={...blankQuestion(2),type:'matrix',prompt:'Select every property that applies to each number.',options:[],pages:[1],matrix:{mode:'multiple',columns:[{id:'positive',text:'Positive'},{id:'even',text:'Even'},{id:'odd',text:'Odd'}],rows:[{id:'two',text:'2'},{id:'five',text:'5'}],key:{two:['positive','even'],five:['positive','odd']}}};
 current={id:uid(),title:'Matrix practice — synthetic demo',documentId,createdAt:Date.now(),updatedAt:Date.now(),source:{name:'matrix-sample.pdf',bytes},questions:[q1,q2],warnings:[],unassigned:[],contexts:[],history:[]};
 position=0;sourcePage=1;sourceKind='source';sourceBlock=null;await persist();showSetup();
}

async function importFile(file){
 if(!file)return;
 if(/\.json$/i.test(file.name)||file.type==='application/json')return importExamFile(file);
 return importPDF(file);
}
async function importExamFile(file){
 if(file.size>5*1024*1024){toast('Choose an exam JSON file smaller than 5 MB.');return;}
 let draft;
 try{const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));draft=examFromFile(data,{fileName:file.name});}
 catch(e){await modal('Exam file needs correction',`<p>No exam was saved. Fix these details and import the file again.</p><pre class="format-errors">${esc(e.message)}</pre><p class="helper">Use the creation prompt and example file for the supported format. Saved backups belong in Restore backup.</p>`,'Close','Close');return;}
 const keyed=draft.questions.filter(q=>hasKey({...q,keyConfirmed:true})).length,needsPDF=!!draft.sourcePdfSpec;
 let sourceError='';for(;;){
 const okay=await modal('Import exam file',`${sourceError?`<p class="notice error">${esc(sourceError)} Choose the matching PDF below to try again.</p>`:''}<p><strong>${esc(draft.title)}</strong></p><p>${draft.questions.length} questions · ${keyed} supplied keys · ${draft.questions.length-keyed} ungraded without a key</p><div class="coverage-counts">${[...new Set(draft.questions.map(q=>q.type))].map(type=>`<span>${esc(TYPES[type])}: ${draft.questions.filter(q=>q.type===type).length}</span>`).join('')}</div><p>Question structure passed validation. You can choose when to see feedback in setup.</p><label>Matching PDF ${needsPDF?'(required)':'(optional)'}<input id="structured-pdf" type="file" accept=".pdf,application/pdf" ${needsPDF?'required':''}></label>${needsPDF?`<p class="helper">Expected: ${esc(draft.sourcePdfSpec.name)}. ${draft.sourcePdfSpec.sha256?'Its file fingerprint will be checked.':'Check that this is the matching version; its name alone does not prove a match.'}</p>`:''}<p class="helper">Both files stay in this browser. Nothing is uploaded.</p>`,'Continue');
 if(!okay)return;
 const pdf=$('#structured-pdf').files[0];
 if(pdf){try{await attachStructuredPDF(draft,pdf);}catch(e){sourceError=e.message;continue;}}
 break;}
 current=draft;position=0;sourcePage=activeQ().pages[0]||1;sourceKind='source';sourceBlock=null;pdfIdentity=null;await persist();showSetup();
}
async function attachStructuredPDF(exam,file){
 if(file.size>20*1024*1024)throw Error('Choose a PDF smaller than 20 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-'))throw Error('The selected source is not a PDF.');
 if(exam.sourcePdfSpec?.sha256){const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');if(hash!==exam.sourcePdfSpec.sha256.toLowerCase())throw Error('The PDF fingerprint does not match the exam file. Choose the exact PDF used to create it.');}
 const doc=await openPDF(bytes);try{validateSourcePages(exam,doc.numPages);exam.pageCount=doc.numPages;}finally{await doc.destroy();}
 exam.source={name:file.name,bytes};
 if(exam.sourcePdfSpec&&exam.sourcePdfSpec.name!==file.name)exam.warnings.push('The attached PDF has a different filename from the exam file. Check that the versions match.');
}
async function creationGuide(){
 const response=await fetch('./creation-prompt.txt');if(!response.ok)throw Error('The creation prompt could not be loaded.');const prompt=await response.text();
 const closed=modal('Create an import-ready exam',`<p>Paste this prompt into the AI you already use, along with your topic and course materials. Ask for the PDF and its matching exam JSON file, then import the JSON here.</p><div class="tool-actions"><button type="button" class="btn primary small" id="copy-creation-prompt">Copy prompt</button><a class="btn secondary small" href="./creation-prompt.txt" download>Download prompt</a><a class="btn secondary small" href="./example.exam.json" download>Example exam file</a></div><label>Reusable creation prompt<textarea id="creation-prompt" rows="14" readonly>${esc(prompt)}</textarea></label><p class="helper">The importer uses local rules and does not call an AI service. Use the AI tool you already have.</p><a class="text-button" href="./exam-file.schema.json" download>Download format specification</a>`,'Done','Close');
 $('#copy-creation-prompt').onclick=async()=>{try{await navigator.clipboard.writeText(prompt);$('#copy-creation-prompt').textContent='Copied';}catch{$('#creation-prompt').focus();$('#creation-prompt').select();toast('Select and copy the prompt text, or use Download prompt.');}};
 await closed;
}
async function confirmStructured(){
 if(!canConfirmStructured(current)){toast('Resolve question errors and attach the required PDF first.');return;}
 const keyed=current.questions.filter(q=>hasKey({...q,keyConfirmed:true})).length;
 if(!await modal('Confirm this checked exam',`<p>Confirm after checking every question and supplied key. Format validation does not establish clinical correctness.</p><p><strong>${current.questions.length} questions · ${keyed} supplied keys · ${current.questions.length-keyed} ungraded</strong></p><div class="exam-checklist">${current.questions.map(q=>`<details><summary>${esc(q.number)} · ${esc(q.prompt)}</summary><p>${esc(q.context)}</p>${sharedView(q)}${isGrouped(q)?q.groups.map(g=>`<p><strong>${esc(g.prompt)}</strong><br>${esc(g.choices.map(c=>c.label+'. '+c.text).join('\n'))}</p>`).join(''):`<p>${esc(q.options.map(o=>o.label+'. '+o.text).join('\n'))}</p>`}<p><strong>Supplied key:</strong> ${hasKey({...q,keyConfirmed:true})?esc(readableAnswer(q,isFields(q)?q.fieldKey:isGrouped(q)?q.groupKey:q.type==='matrix'?q.matrix.key:q.type==='numeric'?q.numericAnswer:q.answer)):'None; this question will remain ungraded.'}</p>${q.exhibits?.length?`<p>${q.exhibits.length} PDF exhibit(s); check their crops in the editor.</p>`:''}</details>`).join('')}</div><label class="inline-check"><input type="checkbox" id="checked-structured" required> I checked every question and supplied key against my source. Keep missing keys ungraded.</label>`,'Confirm checked exam'))return;
 if(!$('#checked-structured').checked)return;
 for(const q of current.questions){q.reviewed=true;q.keyConfirmed=hasKey({...q,keyConfirmed:true});}
 await persist();render();toast('Your checked exam is ready to practice.');
}

function editor(q){const problems=revealAnswers?issuesFor(q):practiceIssuesFor(q);return `<div class="editor-body"><div class="editor-meta"><span class="status ${q.reviewed?'ready':'draft'}" id="review-status">${q.reviewed?'Reviewed':'Needs review'}</span><span>Source: ${q.pages.length?'page '+q.pages.join(', '):q.sourceQuestionId?'exam file':'manual entry'}</span></div>${q.issues.length&&!q.reviewed?`<div class="notice"><strong>Check these details</strong><ul>${q.issues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}<div id="validation">${problems.length?`<div class="notice error"><ul>${problems.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`:''}</div><div class="form-row"><label>Source number<input data-field="number" value="${esc(q.number)}" maxlength="30"></label><label>Question type<select data-field="type">${Object.entries(TYPES).map(([v,l])=>`<option value="${v}" ${q.type===v?'selected':''}>${l}</option>`).join('')}</select></label></div><label>Source section <span class="optional">only when numbering restarts</span><input data-field="sectionId" value="${esc(q.sectionId||'')}" maxlength="100"></label><label>Source reference <span class="optional">optional citation</span><input data-field="sourceReference" value="${esc(q.sourceReference||'')}" maxlength="3000"></label><label>Question text<textarea data-field="prompt" rows="4">${esc(q.prompt)}</textarea></label><label>Supporting information <span class="optional">optional</span><textarea data-field="context" rows="2" placeholder="Shared scenario, chart details, or instructions…">${esc(q.context)}</textarea></label>${sharedView(q,true)}${exhibitTools(q)}${isFields(q)?fieldsEditor(q,revealAnswers):isGrouped(q)?groupEditor(q,revealAnswers):q.type==='matrix'?matrixEditor(q):q.type==='numeric'?(revealAnswers?`<div class="form-row"><label>Correct numeric answer<input data-field="numericAnswer" inputmode="decimal" value="${esc(q.numericAnswer)}" placeholder="Leave empty if unknown"></label><label>Allowed difference (±)<input data-field="tolerance" type="number" min="0" step="any" value="${q.tolerance}"></label></div><p class="helper">0 means an exact numeric match. 2 and 2.0 are equivalent. Follow the question’s rounding instructions.</p>`:'<p class="helper">Numeric response. The key stays hidden.</p>'):`${['selectN','highlight'].includes(q.type)?`<label>Required number of selections ${q.type==='highlight'?'(0 = all applicable)':''}<input data-field="selectCount" type="number" min="${q.type==='highlight'?0:1}" max="26" value="${q.selectCount}"></label>`:''}<div class="choices-heading"><label>Answer choices</label>${revealAnswers?'<span>Correct answer</span>':''}</div><div class="edit-choices">${q.options.map((o,i)=>`<div class="edit-choice ${revealAnswers?'':'key-hidden'}"><span class="choice-letter">${esc(o.label)}</span><textarea data-option="${i}" aria-label="Choice ${esc(o.label)}" rows="2">${esc(o.text)}</textarea>${revealAnswers&&q.type!=='ordering'?`<input type="checkbox" data-key="${esc(o.label)}" aria-label="Mark ${esc(o.label)} correct" ${q.answer.includes(o.label)?'checked':''}>`:""}${button('×','remove-choice','remove-choice',`data-index="${i}" aria-label="Remove choice ${esc(o.label)}"`)}</div>`).join('')}</div>${button(icon('plus')+' Add choice','add-choice','quiet small',q.options.length>=26?'disabled':'')}${revealAnswers&&q.type==='ordering'?orderingView(q,q.answer,true):''}${revealAnswers?'<p class="helper">Copy the key from your source. Leave it empty if unknown.</p>':''}`}${revealAnswers?`<label>Rationale <span class="optional">from your source, if provided</span><textarea data-field="rationale" rows="3" placeholder="No rationale supplied">${esc(q.rationale)}</textarea></label>`:""}<details class="question-extra"><summary>More question tools</summary>${orderControls(q)}<div class="editor-secondary">${button('Split text','split','text-button',q.type==='matrix'||isGrouped(q)||isFields(q)?'disabled':'')}${button('Merge with next','merge','text-button',position===current.questions.length-1||isFields(q)||isFields(current.questions[position+1])||isGrouped(q)||isGrouped(current.questions[position+1])||q.type==='matrix'||current.questions[position+1]?.type==='matrix'?'disabled':'')}${button('Remove question','remove-question','text-button danger-text')}</div></details></div><div class="editor-footer">${button('Previous','review-prev','secondary',position===0?'disabled':'')}${button(revealAnswers?'Confirm question & key':'Save & next','confirm-review','primary')}</div>`;}

async function renderSource(){
 const serial=++renderSerial,sourceExam=sourceForQuestion(current,activeQ()),source=sourceExam?.[sourceKind];
 if(renderTask){renderTask.cancel();renderTask=null;}
 document.querySelector('.pdf-scroll .original-json')?.remove();if($('#pdf-canvas'))$('#pdf-canvas').hidden=!source;const controls=document.querySelector('.pdf-controls');if(controls)controls.hidden=!source;
 if(!source&&sourceExam?.structuredSource){const loading=$('#pdf-loading');if(loading){loading.hidden=true;const pre=document.createElement('pre');pre.className='original-json';pre.textContent=sourceExam.structuredSource.text;loading.parentElement.append(pre);$('#pdf-canvas').hidden=true;$('.source-caption').textContent=sourceExam.structuredSource.name;}return;}
 if(!source){if($('#pdf-loading'))$('#pdf-loading').textContent='No source PDF is attached. You can still edit and practice these questions.';return;}
 try{
  const identity=current.id+':'+sourceExam.id+':'+sourceKind;
  if(pdfIdentity!==identity){if(pdfDoc)await pdfDoc.destroy();pdfDoc=await openPDF(source.bytes);pdfIdentity=identity;}
  if(serial!==renderSerial||view!=='review')return;
  sourcePage=Math.max(1,Math.min(sourcePage,pdfDoc.numPages));
  const page=await pdfDoc.getPage(sourcePage),canvas=$('#pdf-canvas');if(!canvas)return;
  const base=page.getViewport({scale:1}),width=Math.max(300,canvas.parentElement.clientWidth-32)*sourceZoom,scale=width/base.width,viewport=page.getViewport({scale:scale*1.6});
  canvas.width=viewport.width;canvas.height=viewport.height;canvas.style.width=width+'px';canvas.style.height=viewport.height/1.6+'px';
  $('#pdf-page').textContent=`Page ${sourcePage} of ${pdfDoc.numPages}`;
  $('[data-action="pdf-next"]').disabled=sourcePage>=pdfDoc.numPages;
  $('[data-action="pdf-prev"]').disabled=sourcePage<=1;
  renderTask=page.render({canvasContext:canvas.getContext('2d'),viewport});await renderTask.promise;
  if(serial===renderSerial&&$('#pdf-loading')){
   $('#pdf-loading').hidden=true;
   const boxes=sourceKind==='source'?sourceBoxes(sourceExam,activeQ()?.id,sourceBlock,sourcePage):[];
   const ctx=canvas.getContext('2d'),factor=viewport.width/base.width;
   ctx.fillStyle='rgba(255,198,40,.22)';ctx.strokeStyle='rgba(180,116,0,.7)';ctx.lineWidth=1.5;
   for(const box of boxes){ctx.fillRect(box.x*factor,box.y*factor,box.w*factor,box.h*factor);ctx.strokeRect(box.x*factor,box.y*factor,box.w*factor,box.h*factor);}
   $('.source-caption').textContent=(sourceExam[sourceKind]?.name||'')+(boxes.length?' · Highlighted source text':'');
   canvas.parentElement.scrollTop=boxes.length?Math.max(0,boxes[0].y*scale-35):0;
  }
 }catch(e){if(e.name!=='RenderingCancelledException'&&$('#pdf-loading'))$('#pdf-loading').textContent='Could not display the PDF: '+e.message;}
}
function instructions(q){if(isFields(q))return 'Complete every field using the requested format and units.';if(q.type==='highlight')return q.selectCount?'Highlight exactly '+q.selectCount+' findings.':'Highlight all applicable findings.';if(q.type==='ordering')return 'Add every step in the order you choose. You can move steps up or down.';if(q.type==='cloze')return 'Choose one answer for each blank.';if(isGrouped(q))return 'Complete each response group below.';return q.type==='matrix'?(q.matrix.mode==='single'?'Select one answer in each row.':'Select all that apply in each row. Every row requires at least one selection.'):q.type==='single'?'Choose one answer.':q.type==='multiple'?'Select all that apply.':q.type==='selectN'?`Select exactly ${q.selectCount} answers.`:'Enter a numeric answer.';}
function refreshAnswerProgress(){
 const check=$('[data-action="check-answer"]');
 if(check)check.disabled=feedbackState(activeQ(),current.attempt)!=='ready';
 const questions=sessionQuestions(),attempt=current.attempt,total=questions.length;
 const done=questions.filter(q=>answered(q,attempt.answers[q.id])).length;
 const count=$('.progress-number');if(count)count.innerHTML=`${done}<span> / ${total} answered</span>`;
 const track=$('.progress-track > div');if(track)track.style.width=done/total*100+'%';
 const compact=$('.assessment-jump > strong');if(compact)compact.textContent=`${done} of ${total} complete`;
 for(const button of document.querySelectorAll('.question-number')){
  const i=Number(button.dataset.index),q=questions[i],complete=answered(q,attempt.answers[q.id]);
  button.classList.toggle('answered',complete);
  button.setAttribute('aria-label',`Question ${i+1}, ${complete?'answered':'unanswered'}${attempt.flags.includes(q.id)?', flagged':''}`);
 }
}
function answerActions(state){
 if(['locked','correct','incorrect'].includes(state))return '<span class="locked-note">Answer locked</span>';
 const clear=button('Clear answer','clear-answer','text-button');
 if(state==='hidden'||state==='ungraded')return clear;
 return clear+button('Check answer','check-answer','secondary small',`title="Check and lock this response" ${state==='ready'?'':'disabled'}`);
}
function markCheckedChoices(q){
 const revealed=!!$('#feedback-result');
 for(const input of document.querySelectorAll('.locked-response input[name="answer"]')){
  const row=input.closest('.answer-option'),mark=row.querySelector('.choice-check');
  const keyed=revealed&&q.answer.includes(input.value);
  const wrong=revealed&&input.checked&&!keyed;
  row.classList.toggle('key-choice',keyed);
  row.classList.toggle('wrong-choice',wrong);
  const label=keyed?(input.checked?'Selected, matches key':'In key, not selected'):wrong?'Selected, not in key':'';
  mark.innerHTML=icon(wrong?'close':'check')+(label?`<span class="sr-only">${label}</span>`:'');
 }
}
function answerKeyText(q,attempt){
 if(q.type==='numeric')return q.numericAnswer+(q.tolerance?' (± '+q.tolerance+')':'');
 return readableAnswer(q,isFields(q)?q.fieldKey:isGrouped(q)?q.groupKey:q.type==='matrix'?q.matrix.key:q.answer,attempt);
}
function sourceRationale(q,attempt){
 if(!q.rationale)return '';
 const mapping=hasChoiceOrder(q,attempt)?`<p class="helper source-label-map">Original labels are preserved below. ${esc(sourceLabelMap(q,attempt))}.</p>`:'';
 return `<div class="rationale"><h4>Source rationale</h4>${mapping}<p>${esc(q.rationale)}</p></div>`;
}
function feedbackView(q,attempt,state){
 if(state==='ungraded')return '<p class="helper feedback-ungraded">Ungraded · No usable answer key for this question under your scoring settings.</p>';
 if(state!=='correct'&&state!=='incorrect')return '';
 return `<section class="answer-feedback ${state}" aria-labelledby="feedback-result">
  <h3 id="feedback-result" tabindex="-1">${state==='correct'?'Correct':'Incorrect'}${hasKey(q)?'':' · Unverified key'}</h3>
  <h4>${hasKey(q)?'Correct answer':'Supplied answer'}</h4><p>${esc(answerKeyText(q,attempt))}</p>
  ${sourceRationale(q,attempt)}
 </section>`;
}
function examView(){
 const q=activeQ(),attempt=current.attempt,total=sessionQuestions().length,done=sessionQuestions().filter(x=>answered(x,attempt.answers[x.id])).length,answer=attempt.answers[q.id];
 const state=feedbackState(q,attempt),locked=answerLocked(q,attempt);
 const grid=()=>sessionQuestions().map((x,i)=>`<button data-action="jump" data-index="${i}" class="question-number ${i===position?'current':''} ${answered(x,attempt.answers[x.id])?'answered':''} ${attempt.flags.includes(x.id)?'flagged':''}" aria-label="Question ${i+1}${answered(x,attempt.answers[x.id])?', answered':', unanswered'}${attempt.flags.includes(x.id)?', flagged':''}" ${i===position?'aria-current="step"':''} ${canNavigateAttempt(attempt,i,total)?'':'disabled'}>${i+1}${attempt.flags.includes(x.id)?`<span class="question-flag" aria-hidden="true">${icon('flag')}</span>`:''}</button>`).join('');
 const legend=()=>'<div class="nav-legend"><span><i class="legend-box answered" aria-hidden="true"></i> Answered</span><span><i class="legend-box flagged" aria-hidden="true"></i> Flagged</span><span><i class="legend-box answered flagged" aria-hidden="true"></i> Answered &amp; flagged</span></div>';
 const flag=()=>button(icon('flag')+(attempt.flags.includes(q.id)?' Flagged':' Flag'),'flag','quiet small',`aria-pressed="${attempt.flags.includes(q.id)}"`);
 return `<main class="session-main"><header class="session-heading"><img class="session-logo" src="./logo.svg" alt="Exam Studio" width="28" height="32"><div class="session-title"><h1 title="${esc(current.title)}">${esc(current.title)}</h1></div><div class="session-actions">${button('Save & exit','exit-exam','secondary')}</div></header>
 <div class="session-layout"><section class="exam-sheet"><div class="exam-progress"><span>Question: <strong>${position+1}</strong> of ${total}</span><span class="native-only">${esc(TYPES[q.type])}</span><div class="assessment-tools ati-only"><span class="untimed">Untimed practice</span>${flag()}<details class="assessment-navigation"><summary>Questions</summary><div class="assessment-jump"><strong>${done} of ${total} complete</strong><div class="question-grid" role="region" aria-label="Question navigation" tabindex="0">${grid()}</div>${legend()}<p class="helper">Outline = current question.</p>${button('Review & submit','submit','secondary small')}</div></details></div></div><div class="progress-track native-only"><div style="width:${done/total*100}%"></div></div>
 <div class="question-body">${allowsPrevious(attempt)?'':'<p class="forward-only-note">Forward only · You can’t return to earlier questions during this attempt.</p>'}${sourceForQuestion(current,q).instructions?`<details class="context"><summary>Exam instructions</summary><div>${esc(sourceForQuestion(current,q).instructions)}</div></details>`:''}${q.context?`<details class="context" open><summary>Supporting information</summary><div>${esc(q.context)}</div></details>`:''}${sharedView(q)}${exhibitButtons(q)}<h2>${esc(q.prompt)}</h2><div class="assessment-divider ati-only" aria-hidden="true"></div><p class="answer-instruction">${instructions(q)}</p>
 ${locked?'<fieldset class="locked-response" disabled aria-label="Locked response">':''}
 ${isFields(q)?fieldsView(q,answer):q.type==='highlight'?highlightView(q,answer):q.type==='ordering'?orderingView(q,answer):isGrouped(q)?groupGrid(q,answer):q.type==='matrix'?matrixGrid(q,answer):q.type==='numeric'?`<label class="numeric-response">Your answer<input id="numeric-response" inputmode="decimal" autocomplete="off" value="${esc(answer??'')}" placeholder="Enter a number"><span class="helper">Use numbers and a decimal point if needed.</span></label>`:`<fieldset class="answer-options"><legend class="sr-only">${instructions(q)}</legend>${displayChoices(q,attempt).map(o=>`<label class="answer-option ${Array.isArray(answer)&&answer.includes(o.label)?'chosen':''}"><input name="answer" type="${q.type==='single'?'radio':'checkbox'}" value="${esc(o.label)}" ${Array.isArray(answer)&&answer.includes(o.label)?'checked':''}><span class="answer-letter">${esc(o.displayLabel)}</span><span class="answer-text">${esc(o.text)}</span><span class="choice-check">${icon('check')}</span></label>`).join('')}</fieldset>`}
 ${locked?'</fieldset>':''}
 <div class="question-tools"><span class="native-only">${flag()}</span><div class="answer-actions">${answerActions(state)}</div></div>
 <div id="answer-feedback">${feedbackView(q,attempt,state)}</div></div>
 <div class="exam-footer">${button('Previous','exam-prev','secondary',position===0||!allowsPrevious(attempt)?'disabled':'')}<span>Your progress is saved automatically.</span>${button(position===total-1?'Review & submit':'<span class="native-only">Next question</span><span class="ati-only">Continue</span>',position===total-1?'submit':'exam-next','primary')}</div></section>
 <aside class="navigator"><h3>Your progress</h3><div class="progress-number">${done}<span> / ${total} answered</span></div><div class="question-grid" role="region" aria-label="Question navigation" tabindex="0">${grid()}</div>${legend()}<details class="scoring-note"><summary>How scoring works</summary><p>1 point per correct answer. Every matrix row, response group, entry field or ordered sequence must match the key. Missing or invalid keys stay ungraded; unchecked keys give an unverified score.</p><span>This is not ATI’s official scoring.</span></details>${button('Review & submit','submit','primary full')}</aside></div><p class="assessment-note ati-only">Exam Studio · Independent practice tool · Exact-match scoring</p></main>`;
}
function readableAnswer(q,v,attempt=null){
 if(isFields(q))return fieldAnswer(q,v);
 if(q.type==='ordering')return orderAnswer(q,v);
 if(isGrouped(q))return groupAnswer(q,v);
 if(q.type==='matrix')return displayMatrixRows(q,attempt).map(r=>r.text+': '+((v?.[r.id]||[]).map(id=>q.matrix.columns.find(c=>c.id===id)?.text||'Unknown column').join(', ')||'No answer')).join('\n');
 if(q.type==='numeric')return v===undefined||v===''?'No answer':String(v);
 if(!Array.isArray(v)||!v.length)return 'No answer';
 return displayChoices(q,attempt).filter(o=>v.includes(o.label)).map(o=>`${o.displayLabel}${hasChoiceOrder(q,attempt)?' (source '+o.label+')':''}. ${o.text}`).join('\n');
}
function resultsView(){const result=scoreExam(current,current.attempt.answers);return `<main class="results-main"><div class="results-heading"><div class="eyebrow">SESSION COMPLETE</div><h1>A little clearer. A little closer.</h1><p>${esc(current.title)}</p></div><div class="results-summary"><div class="score-circle" style="--score:${result.percent??0}"><div><strong>${result.percent===null?'—':result.percent+'%'}</strong><span>${result.graded?(result.unverified?'Unverified score':'Practice score'):'Ungraded'}</span></div></div><div class="score-detail"><h2>${result.correct} of ${result.graded} graded questions correct</h2>${result.unverified?`<p>Scored using ${result.unverified} unchecked answer key${result.unverified===1?'':'s'}. This unverified score may change after corrections.</p>`:result.graded?'<p>Every graded question had a checked answer key.</p>':''}${result.ungraded?`<p>${result.ungraded} question${result.ungraded===1?' is':'s are'} ungraded because no usable key was available under your scoring setting.</p>`:''}${current.questions.length>sessionQuestions().length?`<p>${current.questions.length-sessionQuestions().length} question${current.questions.length-sessionQuestions().length===1?' was':'s were'} left out of this attempt. All questions remain saved for later.</p>`:''}<p class="helper">Exact-match scoring · 1 point per question · Not an official ATI score</p><div class="result-actions">${button('Practice again','restart','primary')}${button('Focused practice','focused-practice','secondary')}${button('Back to library','library','secondary')}${button('Fix import','fix-current','quiet')}${button('Export answers','export-answers','secondary')}${button('Export backup','export-current','quiet')}</div></div></div><div class="section-title"><h2>Review your answers</h2><span class="muted">${sessionQuestions().length} question${sessionQuestions().length===1?'':'s'}</span></div><div class="result-list">${sessionQuestions().map((q,i)=>{const status=result.items[i].status;return `<details class="result-item ${status}" ${status!=='correct'?'open':''}><summary><span class="result-index">${i+1}</span><span>${esc(q.prompt)}</span><span class="result-status">${status==='ungraded'?'Ungraded':status==='unanswered'?'Unanswered':status==='correct'?'Correct':'Incorrect'}</span></summary><div class="result-content">${q.sourceReference?`<p class="helper">Source: ${esc(q.sourceReference)}</p>`:""}${sharedView(q)}${q.context?`<div class="result-context">${esc(q.context)}</div>`:''}<div class="answer-comparison"><div><h4>Your answer</h4><p>${esc(readableAnswer(q,current.attempt.answers[q.id],current.attempt))}</p></div><div><h4>${keyForAttempt(q,current.attempt)?(hasKey(q)?'Checked answer':'Supplied answer · unverified'):'Answer key'}</h4><p>${keyForAttempt(q,current.attempt)?esc(answerKeyText(q,current.attempt)):'No usable key for this attempt.'}</p></div></div>${sourceRationale(q,current.attempt)}</div></details>`;}).join('')}</div></main>`;}

function orderControls(q){
 if(q.type==='matrix')return `<section class="order-controls" id="order-controls"><h3>Practice order</h3><label class="inline-check"><input type="checkbox" data-order-setting="matrixRowsIndependent" ${q.matrixRowsIndependent?'checked':''}> These rows are independent and may be shuffled.</label><p class="helper">Confirm only when rows have no sequence, groups, or references to other rows. Columns stay fixed. Editing content clears this confirmation.</p>${q.matrixRowsIndependent&&matrixShuffleBlock(q,current)?`<p class="helper">Kept in source order: ${esc(matrixShuffleBlock(q,current))}</p>`:''}</section>`;
 if(!['single','multiple','selectN'].includes(q.type))return '<div id="order-controls"></div>';
 const reason=choiceShuffleBlock(q,current);
 return `<section class="order-controls" id="order-controls"><h3>Practice order</h3><label class="inline-check"><input type="checkbox" data-order-setting="keepOptionOrder" ${q.keepOptionOrder?'checked':''}> Keep original choice order for this question.</label><p class="helper">${reason?'Kept in source order: '+esc(reason):'Eligible for optional choice shuffling. Keep the order if labels, a diagram, or other questions depend on it.'}</p></section>`;
}
function refreshOrderControls(){const el=$('#order-controls'),focused=document.activeElement?.dataset.orderSetting;if(el)el.outerHTML=orderControls(activeQ());if(focused)$('[data-order-setting="'+focused+'"]')?.focus({preventScroll:true});}
const countLabel=(n,singular,plural=singular+'s')=>`${n} ${n===1?singular:plural}`;
function modal(title,body,accept='Continue',cancel='Cancel') {const d=$('#dialog');d.innerHTML=`<form method="dialog"><div class="modal-head"><h2>${esc(title)}</h2><button class="icon-button" value="cancel" formnovalidate aria-label="Close dialog">${icon('close')}</button></div><div class="modal-body">${body}</div><div class="modal-actions"><button class="btn secondary" value="cancel" formnovalidate>${esc(cancel)}</button><button class="btn primary" value="accept">${esc(accept)}</button></div></form>`;d.showModal();return new Promise(resolve=>{d.addEventListener('close',()=>resolve(d.returnValue==='accept'),{once:true});});}
async function pickFile(accept){return new Promise(resolve=>{const input=document.createElement('input');input.type='file';input.accept=accept;input.addEventListener('change',()=>resolve(input.files[0]||null),{once:true});input.addEventListener('cancel',()=>resolve(null),{once:true});input.click();});}
function showBusy(message){busy=true;$('#dialog').innerHTML=`<div class="busy-modal"><div class="spinner"></div><h2>Preparing your exam</h2><p id="busy-message">${esc(message)}</p><p class="helper">Processing on your device. Your PDF is not uploaded.</p></div>`;$('#dialog').showModal();}
function hideBusy(){busy=false;$('#dialog').close();}
$('#dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
async function importPDF(file){if(!file)return;if(file.size>20*1024*1024){toast('Choose a PDF smaller than 20 MB.');return;}showBusy('Reading the PDF…');try{
 const bytes=new Uint8Array(await file.arrayBuffer());if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-'))throw Error('Please choose a PDF document.');
 const documentId=uid(),pages=await extractPDF(bytes,(n,total)=>$('#busy-message').textContent=`Reading page ${n} of ${total}…`),parsed=parseExam(pages,{documentId});
 current={id:uid(),title:file.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' '),createdAt:Date.now(),updatedAt:Date.now(),source:{name:file.name,bytes},documentId,extraction:extractionRecord(pages),parserVersion:parsed.parserVersion,coverage:parsed.coverage,coverageCounts:parsed.coverageCounts,pageCount:pages.length,coverageReviewed:false,importSettings:{},contexts:[],keySource:null,questions:parsed.questions,warnings:parsed.warnings,unassigned:parsed.unassigned,history:[]};
 if(parsed.instructions)current.instructions=parsed.instructions;
 position=0;sourcePage=1;sourceKind='source';sourceBlock=null;await persist();hideBusy();showSetup();
 }catch(e){hideBusy();toast('Import could not finish: '+e.message);}}
async function attachKey(){const file=await pickFile('.pdf,application/pdf');if(!file)return;if(file.size>20*1024*1024){toast('Choose a PDF smaller than 20 MB.');return;}
 const sections=[...new Set(current.questions.map(q=>q.sectionId||'').filter(Boolean))];let sectionId='';
 if(sections.length){if(!await modal('Match the answer key',`<p>This key will be associated with this exam only. Choose a section if the key uses question numbers that restart.</p><label>Target section<select id="key-section"><option value="">All sections; require unique matches</option>${sections.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></label>`,'Read key'))return;sectionId=$('#key-section').value;}
 showBusy('Reading the answer key…');try{const bytes=new Uint8Array(await file.arrayBuffer()),pages=await extractPDF(bytes),{lines}=linesFromPages(pages),key=parseAnswerKey(lines,{documentId:current.documentId||current.id,sectionId});for(const q of current.questions)q.documentId??=current.documentId||current.id;current.warnings.push(...applyKey(current.questions,key));current.attempt=null;reviewUndo.delete(current.id);current.keySection=sectionId;current.keySource={name:file.name,bytes};current.keyExtraction=extractionRecord(pages);pdfIdentity=null;await persist();hideBusy();render();toast(`${key.entries.size} key entries read.`);}catch(e){hideBusy();toast(e.message);}}
function download(name,object){const blob=new Blob([JSON.stringify(object)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function exportExams(items){await showBackupExport(items,layoutProfiles,bank.workspace);}
async function restore(paste=false){await flush();showBackupRestore({restore:restoreData,paste});}
async function restoreData(data){
 const prepared=prepareBackupRestore(data,bank.workspace,layoutProfiles),previousWorkspace=bank.workspace,previousProfiles=layoutProfiles;
 saving++;
 try{
  try{saveProfiles(prepared.profiles);saveWorkspace(prepared.workspace);await saveExams(prepared.exams);}
  catch(error){
   try{saveProfiles(previousProfiles);saveWorkspace(previousWorkspace);}catch{storageError='Restore failed and organization settings could not be recovered. Keep your backup file and export your current library before leaving.';render();}
   throw error;
  }
  layoutProfiles=prepared.profiles;bank.setWorkspace(prepared.workspace);exams.unshift(...prepared.exams);
  view='library';libraryTab='exams';render();window.scrollTo({top:0,behavior:'auto'});
  toast(`${prepared.exams.length} exams restored as separate copies, including their attached PDFs.`);
 }finally{saving--;}
}
let startingExam=false,navigating=false;
async function startExam(resume=false){
 if(startingExam)return;startingExam=true;
 try{await flush();
  if(!resume||!current.attempt||current.attempt.finishedAt){
   const info=practiceSummary(current);
   if(view!=='setup'){showSetup();return;}
   if(!info.canStart){toast('Fix the incomplete questions or attach the matching PDF first.');return;}
   if(info.blocked.length&&!$('#skip-blocked')?.checked){toast('Choose whether to leave the incomplete questions for later, or open Fix import.');$('#skip-blocked')?.focus();return;}
   const selected={...current,questions:info.available},settings={choices:$('#setup-shuffle')?.checked===true,matrixRows:$('#setup-matrix')?.checked===true};
   current.attempt={...createAttempt(selected,settings),practiceVersion:1,questionIds:info.available.map(q=>q.id),gradingMode:$('#setup-grading').value,allowPrevious:$('#setup-previous').checked,immediateFeedback:$('#setup-feedback').checked};
   current.attempt.contentSnapshot=captureAttemptContent(current);
  }
  validateAttemptOrder(current,current.attempt);
  if(sessionQuestions().some(q=>practiceIssuesFor(q).length)){toast('Some saved questions need fixes before resuming.');showSetup();return;}
  position=Math.min(current.attempt.position,sessionQuestions().length-1);view='exam';revealAnswers=false;showSource=false;await persist();render();window.scrollTo(0,0);
 }finally{startingExam=false;}
}
let submitting=false;
async function submit(){
 if(submitting||!current?.attempt||current.attempt.finishedAt)return;
 submitting=true;let savingDialog=false;
 try{
  const a=current.attempt,unanswered=sessionQuestions().filter(q=>!answered(q,a.answers[q.id])).length,incomplete=sessionQuestions().filter(q=>q.type==='selectN'&&Array.isArray(a.answers[q.id])&&a.answers[q.id].length>0&&a.answers[q.id].length!==q.selectCount).length;
  if(!await modal('Finish this practice session?',`<p>You have <strong>${unanswered} unanswered or incomplete</strong> and <strong>${a.flags.length} flagged</strong> questions.</p>${incomplete?`<p>${incomplete} question(s) have fewer selections than requested.</p>`:''}<p>Unanswered questions with a usable key count as incorrect. Your answers will be saved.</p>`,'Submit exam','Keep practicing'))return;
  await flush();showBusy('Saving your completed attempt…');savingDialog=true;
  a.finishedAt=Date.now();const score=scoreExam(current,a.answers);
  try{a.report=await buildAttemptReport(current);}catch(error){toast('The report can be retried from Export answers. '+error.message);}
  current.history??=[];current.history.push({finishedAt:a.finishedAt,correct:score.correct,graded:score.graded,percent:score.percent,unverified:score.unverified,...(a.report?{report:a.report}:{})});current.history=current.history.slice(-20);
  await persist();view='results';render();window.scrollTo(0,0);
 }finally{if(savingDialog)hideBusy();submitting=false;}
}
function setEdited(keepRowConfirmation=false){const q=activeQ();if(!keepRowConfirmation)q.matrixRowsIndependent=false;refreshOrderControls();q.reviewed=false;q.keyConfirmed=false;current.attempt=null;scheduleSave();const badge=$('#review-status');if(badge){badge.textContent='Needs review';badge.className='status draft';}const confirm=$('[data-action="confirm-review"]');if(confirm)confirm.textContent=revealAnswers?'Confirm question & key':'Save & next';const count=$('#review-count');if(count)count.textContent=current.questions.filter(x=>!x.reviewed||issuesFor(x).length).length+' to review';const queue=$('#guided-review');if(queue)queue.outerHTML=queueView();const start=$('[data-action="start"]');if(start)start.disabled=true;}
function showValidation(){const q=activeQ(),p=revealAnswers?issuesFor(q):practiceIssuesFor(q);$('#validation').innerHTML=p.length?`<div class="notice error"><ul>${p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'';}

$('#app').addEventListener('keydown',e=>{
 const tab=e.target.closest('.library-tab[role="tab"]');
 if(!tab||!['library','bank'].includes(view)||busy||e.altKey||e.ctrlKey||e.metaKey)return;
 const index=libraryTabs.findIndex(([id])=>id===tab.dataset.value),count=libraryTabs.length;
 const target={ArrowRight:(index+1)%count,ArrowLeft:(index+count-1)%count,Home:0,End:count-1}[e.key];
 if(target===undefined)return;
 e.preventDefault();selectLibraryTab(libraryTabs[target][0],{focus:true});
});
$('#app').addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(!el||el.matches(':disabled')||busy)return;const action=el.dataset.action;try{
 if(await bank.action(action,el))return;
 if(action==='short-session'){await bank.short(current);return;}
 if(action==='focused-practice'){await bank.retake(current);return;}
 if(current?.custom&&['import-rules','bulk-correct','shared-context','add-question','split','merge','attach-exhibit','attach-key','attach-source','extraction-diagnostics','crop-exhibit','share-exhibit'].includes(action)){toast('Edit the original source exam for this operation, then build a new copy.');return;}
 if(action==='library'){await flush();view='library';libraryTab='exams';render();window.scrollTo({top:0,behavior:'auto'});return;}
 if(action==='library-tab'){await flush();selectLibraryTab(el.dataset.value,{focus:el.getAttribute('role')==='tab'});return;}
 if(action==='library-course'){selectLibraryTab('exams');$('#bank-course')?.focus({preventScroll:true});return;}
 if(action==='import'){await importFile(await pickFile('.pdf,.json,application/pdf,application/json'));return;}
 if(action==='creation-guide'){await creationGuide();return;}
 if(action==='structured-demo'){const r=await fetch('./example.exam.json');if(!r.ok)throw Error('The sample could not be loaded.');await importExamFile(new File([await r.blob()],'example.exam.json',{type:'application/json'}));return;}
 if(action==='confirm-structured'){await flush();await confirmStructured();return;}
 if(action==='view-exam-file'){await modal('Original exam file',`<pre class="original-json">${esc(current.structuredSource.text)}</pre>`,'Close','Close');return;}
 if(action==='attach-source'){const file=await pickFile('.pdf,application/pdf');if(!file)return;await attachStructuredPDF(current,file);for(const q of current.questions){q.reviewed=false;q.keyConfirmed=false;q.matrixRowsIndependent=false;}current.attempt=null;pdfIdentity=null;await persist();render();return;}
 if(action==='demo'){const r=await fetch('./sample-exam.pdf');if(!r.ok)throw Error('The sample PDF could not be loaded.');await importPDF(new File([await r.blob()],'Sample practice exam.pdf',{type:'application/pdf'}));return;}
 if(action==='matrix-demo'){await importMatrixDemo();return;}
 if(action==='filter'){filter=el.dataset.value;render();return;}
 if(action==='restore'||action==='paste-backup'){await restore(action==='paste-backup');return;}
 if(action==='export-all'){await flush();await exportExams(exams);return;}
 if(action==='export-answers'){await flush();const exam=el.dataset.id?exams.find(e=>e.id===el.dataset.id):current;await showAnswerExports(exam,{persist,toast});return;}
 if(action==='export-current'){await flush();await exportExams([current]);return;}
 if(action==='show-results'){current=exams.find(x=>x.id===el.dataset.id);view='results';render();window.scrollTo(0,0);return;}
 if(action==='export'){await flush();await exportExams([exams.find(x=>x.id===el.dataset.id)]);return;}
 if(action==='delete'){const item=exams.find(x=>x.id===el.dataset.id);if(await modal('Delete this saved exam?',`<p>${esc(item.title)} and its local attempts will be removed from this browser. Export a backup first if you want to keep a copy.</p>`,'Delete exam')){await deleteExam(item.id);exams=exams.filter(x=>x.id!==item.id);render();}return;}
 if(action==='edit'){revealAnswers=false;showSource=false;await flush();current=exams.find(x=>x.id===el.dataset.id);position=0;sourcePage=1;sourceKind='source';sourceBlock=null;view='review';render();return;}
 if(action==='start-card'||action==='resume'){current=exams.find(x=>x.id===el.dataset.id);if(action==='resume')await startExam(true);else showSetup();return;}
 if(action==='help'){await modal('About Exam Studio',`<p>Exam Studio imports exam JSON files and text-based PDFs using rules, with no AI calls. Get the reusable creation prompt from the library for structured files. Start from the short setup screen. By default, answers stay hidden until submission. Turn on Immediate feedback in setup or Settings to check one question at a time. Check answer locks your response for this attempt and shows the supplied answer and any explanation. You can still skip checking and move on.</p><p><strong>Supported:</strong> multiple choice, select all that apply, select a specified number, numeric answers, matrix questions (one or several selections per row), linked decisions, bow-ties, cloze/drop-down, ordered responses, highlight findings, and numeric/date entry fields. Grouped questions keep separate choices and selection limits for every bank. Clear matrix tables can be reconstructed from PDFs; ambiguous layouts require manual setup. Clear, labeled response banks with explicit selection counts can also be imported from PDFs. Group and choice order stay fixed for linked decisions, bow-ties, and cloze blanks. Ordered responses use all steps exactly once; add steps and use Move up or Move down, without dragging. Their available step bank stays in source order.</p><p>Scans, advanced NGN layouts, charts, and shared case-study structure may need manual setup. Shared information can be linked explicitly to selected questions. Source exhibits can be cropped and shared.</p><p>Exams and source PDFs stay in this browser’s storage. Clearing site data removes them. Export a backup to move an exam to another device.</p><p><strong>Themes:</strong> Native keeps the original Exam Studio design. ATI uses an ATI-inspired assessment appearance. Choose either from the Theme menu; it applies across the app and is remembered in this browser. Themes change appearance only.</p><p>Scores use exact matching, not official ATI partial-credit rules. This independent tool is not affiliated with ATI.</p><p>PDF rendering uses Mozilla PDF.js, Apache-2.0 licensed.</p>`,'Got it','Close');return;}
 if(action==='extraction-diagnostics'){await extractionDiagnostics();return;}
 if(action==='import-rules'){await editRules();return;}
 if(action==='bulk-correct'){await bulkCorrect();return;}
 if(action==='shared-context'){await shareInformation(el.dataset.context);return;}
 if(action==='unlink-context'){checkpoint();activeQ().contextIds=(activeQ().contextIds||[]).filter(id=>id!==el.dataset.context);setEdited();await flush();render();return;}
 if(action==='crop-exhibit'){await cropExhibit();return;}
 if(action==='share-exhibit'){await shareExhibit(Number(el.dataset.index));return;}
 if(action==='undo-review'){const snapshot=reviewUndo.get(current.id);if(snapshot){restoreReviewSnapshot(current,snapshot);reviewUndo.delete(current.id);position=Math.min(position,Math.max(0,current.questions.length-1));await persist();render();toast('Previous review state restored.');}return;}
 if(action==='coverage-prev'||action==='coverage-next'){coverageOffset=Math.max(0,coverageOffset+(action==='coverage-prev'?-40:40));render();document.querySelector('.import-report').open=true;return;}
 if(action.startsWith('coverage-')){const c=current.coverage?.find(x=>x.id===el.dataset.block);if(!c)return;if(action==='coverage-jump'){showSource=true;sourceBlock=c.id;sourceKind='source';sourcePage=c.page;const i=current.questions.findIndex(q=>q.id===c.questionId);if(i>=0)position=i;render();return;}checkpoint();if(action==='coverage-context'&&activeQ()){activeQ().context+=[activeQ().context?'\n':'',c.text].join('');c.questionId=activeQ().id;c.role='context';c.reason='Explicitly linked during review';setEdited();}else if(action==='coverage-dismiss'){c.role='reviewed-extra';c.reason='Explicitly reviewed as extra source text';}await persist();render();return;}
 if(action==='attach-key'){await attachKey();return;}
 if(action==='start'||action==='setup'){await flush();showSetup();return;}
 if(action==='begin-session'){await startExam();return;}
 if(action==='resume-current'){await startExam(true);return;}
 if(action==='fix-current'){await flush();position=Math.max(0,current.questions.findIndex(q=>practiceIssuesFor(q).length));sourcePage=activeQ()?.pages[0]||1;sourceKind='source';sourceBlock=null;revealAnswers=false;showSource=false;view='review';render();window.scrollTo(0,0);return;}
 if(action==='toggle-answers'){await flush();revealAnswers=!revealAnswers;render();return;}
 if(action==='toggle-source'){await flush();showSource=!showSource;render();return;}
 if(action==='pdf-prev'||action==='pdf-next'){sourcePage+=action==='pdf-prev'?-1:1;renderSource();return;}
 if(action==='add-question'){await flush();const q=blankQuestion(current.questions.length+1);q.pages=current.source?[sourcePage]:[];current.questions.push(q);position=current.questions.length-1;current.attempt=null;await persist();render();return;}
 if(action==='review-prev'){await flush();position--;sourceBlock=null;sourcePage=activeQ().pages[0]||1;render();return;}
 if(action==='queue-next'){await flush();const items=reviewQueue(current),item=items.find(x=>x.id!==activeQ()?.id&&x.id!==sourceBlock)||items[0];if(item)jumpReview(item);return;}
 if(action.startsWith('entry-')){
  const q=activeQ();if(view!=='review'||!isFields(q))return;
  if(action==='entry-add'&&q.fields.length<20)q.fields.push(...blankFields());
  else if(action==='entry-remove'&&q.fields.length>1)q.fields=q.fields.filter(f=>f.id!==el.dataset.entryId);
  else if(action==='entry-clear-key'&&revealAnswers)q.fieldKey={};else return;
  q.fieldKey={};setEdited();render();return;
 }
 if(action==='highlight-finding'){
  const q=activeQ();if(view!=='exam'||q?.type!=='highlight')return;
  const old=current.attempt.answers[q.id]||[],label=el.dataset.label;
  const value=toggleHighlight(q,old,label);
  if(!old.includes(label)&&value.length===old.length){toast(`Highlight exactly ${q.selectCount} findings. Remove one to choose another.`);return;}
  current.attempt.answers[q.id]=value;await persist();render();
  [...document.querySelectorAll('[data-action="highlight-finding"]')].find(b=>b.dataset.label===label)?.focus({preventScroll:true});return;
 }
 if(action.startsWith('sequence-')){
  const q=activeQ(),key=el.dataset.sequenceKey==='true';
  if(q?.type!=='ordering'||(key?view!=='review'||!revealAnswers:view!=='exam'))return;
  const actionName=action.slice(9),label=el.dataset.label;
  const value=changeOrder(q.options,key?q.answer:current.attempt.answers[q.id]||[],actionName,label);
  if(key){q.answer=value;setEdited();}else{current.attempt.answers[q.id]=value;await persist();}
  render();
  const nextAction=actionName==='add'?'remove':actionName==='remove'?'add':actionName;
  const controls=[...document.querySelectorAll('[data-action="sequence-'+nextAction+'"]')];
  const focus=controls.find(b=>b.dataset.label===label&&!b.disabled)||document.querySelector('.ordering-response button:not(:disabled)');
  focus?.focus({preventScroll:true});return;
 }
 if(action.startsWith('group-')){
  const q=activeQ(),g=q.groups?.find(g=>g.id===el.dataset.groupId);
  if(!isGrouped(q))return;
  if(action==='group-clear-key')q.groupKey={};
  else if(action==='group-add'&&['linked','cloze'].includes(q.type)&&q.groups.length<20)q.groups.push({...blankGroups(q.type)[0],prompt:q.type==='cloze'?'Blank '+(q.groups.length+1):'Response group '+(q.groups.length+1)});
  else if(action==='group-remove'&&['linked','cloze'].includes(q.type)&&q.groups.length>(q.type==='cloze'?1:2))q.groups=q.groups.filter(g=>g.id!==el.dataset.groupId);
  else if(action==='group-add-choice'&&g&&g.choices.length<26){const label='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(l=>!g.choices.some(c=>c.label===l));g.choices.push({id:uid(),label,text:''});}
  else if(action==='group-remove-choice'&&g&&g.choices.length>2){g.choices=g.choices.filter(c=>c.id!==el.dataset.choiceId);if(g.mode==='selectN')g.selectCount=Math.min(g.selectCount,g.choices.length);}
  else return;
  q.groupKey={};setEdited();render();return;
 }
 if(action==='matrix-add-row'||action==='matrix-add-column'){const m=activeQ().matrix,list=action==='matrix-add-row'?m.rows:m.columns;if(list.length>=(action==='matrix-add-row'?30:10))return;list.push({id:uid(),text:''});setEdited();render();return;}
 if(action==='matrix-remove-row'||action==='matrix-remove-column'){removeMatrixPart(activeQ().matrix,action==='matrix-remove-row'?'row':'column',el.dataset.id);setEdited();render();return;}
 if(action==='matrix-clear-key'){activeQ().matrix.key={};setEdited();render();return;}
 if(action==='confirm-review'){const q=activeQ();if((revealAnswers?issuesFor(q):practiceIssuesFor(q)).length){showValidation();toast('Resolve the highlighted details first.');return;}q.reviewed=true;if(revealAnswers)q.keyConfirmed=hasKey({...q,keyConfirmed:true});await persist();if(position<current.questions.length-1)position++;sourceBlock=null;sourcePage=activeQ().pages[0]||1;render();toast('Question saved.');return;}
 if(action==='add-choice'){const q=activeQ();q.options.push({label:String.fromCharCode(65+q.options.length),text:''});setEdited();render();return;}
 if(action==='remove-choice'){const q=activeQ();q.options.splice(Number(el.dataset.index),1);q.options.forEach((o,i)=>o.label=String.fromCharCode(65+i));q.answer=[];setEdited();render();return;}
 if(action==='remove-question'){if(await modal('Remove this question?',`<p>The source PDF will be kept. This question and its current answer settings will be removed.</p>`,'Remove question')){current.questions.splice(position,1);current.coverageReviewed=false;position=Math.max(0,Math.min(position,current.questions.length-1));current.attempt=null;await persist();render();}return;}
 if(action==='merge'){if(isGrouped(activeQ())||isGrouped(current.questions[position+1])||activeQ().type==='matrix'||current.questions[position+1]?.type==='matrix')throw Error('Edit matrix and grouped questions individually to preserve choice and key associations.');if(await modal('Merge with the next question?',`<p>The text and choices will be joined. Recheck the combined question and set its answer key again.</p>`,'Merge questions')){const q=activeQ(),n=current.questions[position+1],refs=[...new Map([...exhibitsFor(q),...exhibitsFor(n)].map(x=>[JSON.stringify(x),x])).values()];if(refs.length>20)throw Error('The merged question would exceed 20 exhibits.');q.exhibits=refs;delete q.exhibitPage;q.contextIds=[...new Set([...(q.contextIds||[]),...(n.contextIds||[])])];for(const c of current.coverage||[])if(c.questionId===n.id)c.questionId=q.id;q.prompt+='\n'+n.prompt;q.options.push(...n.options);q.options.forEach((o,i)=>o.label=String.fromCharCode(65+i));q.context=[q.context,n.context].filter(Boolean).join('\n');q.pages=[...new Set([...q.pages,...n.pages])];q.rationale=[q.rationale,n.rationale].filter(Boolean).join('\n');q.answer=[];q.numericAnswer='';current.questions.splice(position+1,1);setEdited();await flush();render();}return;}
 if(action==='split'){const q=activeQ();if(q.type==='matrix'||isGrouped(q))return;if(!await modal('Split question text',`<p>Enter the exact beginning of the next question within the current question text. Everything from that point will move to a new question. Reassign choices manually if needed.</p><label>Text where the next question begins<input id="split-marker" required placeholder="Paste the beginning of the next question"></label>`,'Split question'))return;const marker=$('#split-marker').value,idx=q.prompt.indexOf(marker);if(!marker||idx<=0){toast('The split text must match a position after the beginning of this question.');return;}const n=blankQuestion(Number(q.number)+1);n.prompt=q.prompt.slice(idx);n.pages=[...q.pages];q.prompt=q.prompt.slice(0,idx).trim();current.questions.splice(position+1,0,n);setEdited();await flush();render();return;}
 if(action==='attach-exhibit'){if(sourceKind!=='source'||!current.source){toast('Choose the exam PDF first.');return;}const q=activeQ();if(exhibitsFor(q).length>=20)throw Error('A question can have up to 20 exhibits.');checkpoint();q.exhibits=[...exhibitsFor(q),{page:sourcePage,rect:[0,0,1,1],title:'Source exhibit'}];delete q.exhibitPage;setEdited();render();return;}
 if(action==='remove-exhibit'){checkpoint();const q=activeQ();q.exhibits=exhibitsFor(q).filter((_,i)=>i!==Number(el.dataset.index));delete q.exhibitPage;setEdited();render();return;}
 if(action==='view-exhibit'){const ref=exhibitsFor(activeQ())[Number(el.dataset.index)||0];if(!ref)return;const closed=modal(ref.title,`<p>Source page ${ref.page}</p><canvas id="exhibit-canvas" class="exhibit-canvas"></canvas>`,'Close','Close');await renderExhibitCanvas(ref,$('#exhibit-canvas'));await closed;return;}
 if(action==='flag'){const flags=current.attempt.flags,id=activeQ().id;current.attempt.flags=flags.includes(id)?flags.filter(x=>x!==id):[...flags,id];await persist();render();return;}
 if(action==='check-answer'){
  if(view!=='exam'||navigating||!checkAnswer(activeQ(),current.attempt))return;
  render();
  const result=$('#feedback-result');
  result.focus({preventScroll:true});
  result.closest('.answer-feedback').scrollIntoView({block:'nearest'});
  await persist();return;
 }
 if(action==='clear-answer'){if(answerLocked(activeQ(),current.attempt))return;delete current.attempt.answers[activeQ().id];await persist();render();return;}
 if(action==='jump'||action==='exam-prev'||action==='exam-next'){
  if(navigating||view!=='exam')return;
  const target=action==='jump'?Number(el.dataset.index):current.attempt.position+(action==='exam-prev'?-1:1);
  if(!canNavigateAttempt(current.attempt,target,sessionQuestions().length))return;
  navigating=true;
  try{await flush();position=target;current.attempt.position=position;await persist();render();window.scrollTo(0,0);}finally{navigating=false;}
  return;
 }
 if(action==='exit-exam'){await flush();await persist();view='library';libraryTab='exams';render();window.scrollTo({top:0,behavior:'auto'});return;}
 if(action==='submit'){await submit();return;}
 if(action==='restart'){showSetup();return;}
 }catch(err){toast(err.message||'Something went wrong. Your saved exams are still available.');}});

$('#app').addEventListener('input',e=>{
 const el=e.target;
 if(el.matches(':disabled'))return;
 if(el.id==='search'){const cursor=el.selectionStart;query=el.value;render();const input=$('#search');input.focus();try{input.setSelectionRange(cursor,cursor);}catch{}return;}
 if(el.id==='exam-title'){current.title=el.value||'Untitled exam';scheduleSave();return;}
 if(el.dataset.entryField){
  const q=activeQ(),key=el.dataset.entryKey==='true';if(!isFields(q)||(key?view!=='review'||!revealAnswers:view!=='exam'))return;
  const values=key?q.fieldKey:(current.attempt.answers[q.id]??={});if(!q.fields.some(f=>f.id===el.dataset.entryField))return;
  values[el.dataset.entryField]=el.value;const field=q.fields.find(f=>f.id===el.dataset.entryField);el.setAttribute('aria-invalid',String(!!el.value.trim()&&fieldValue(field,el.value)===null));el.nextElementSibling.textContent=fieldHint(field,el.value);if(key)setEdited();else{refreshAnswerProgress();scheduleSave();}return;
 }
 if(view==='review'&&el.dataset.entryEdit&&el.tagName!=='SELECT'){const q=activeQ(),f=q.fields.find(f=>f.id===el.dataset.entryId);f[el.dataset.entryEdit]=el.value;q.fieldKey={};setEdited();return;}
 if(view==='review'&&el.dataset.field&&el.tagName!=='SELECT'){const field=el.dataset.field;activeQ()[field]=['tolerance','selectCount'].includes(field)?(el.value===''?NaN:Number(el.value)):el.value;setEdited();return;}
 if(view==='review'&&el.dataset.matrixText){const m=activeQ().matrix,list=el.dataset.matrixText==='row'?m.rows:m.columns;list.find(x=>x.id===el.dataset.id).text=el.value;setEdited();const grid=document.querySelector('.matrix-editor .matrix-scroll');if(grid)grid.outerHTML=matrixGrid(activeQ(),activeQ().matrix.key,true);showValidation();return;}
 if(view==='review'&&(el.dataset.groupField==='prompt'||el.dataset.groupChoice)){const g=activeQ().groups.find(g=>g.id===el.dataset.groupId);if(el.dataset.groupChoice)g.choices.find(c=>c.id===el.dataset.groupChoice).text=el.value;else g.prompt=el.value;setEdited();return;}
 if(view==='review'&&el.dataset.option!==undefined){activeQ().options[Number(el.dataset.option)].text=el.value;setEdited();return;}
 if(el.id==='numeric-response'){current.attempt.answers[activeQ().id]=el.value;refreshAnswerProgress();scheduleSave();return;}
});
$('#app').addEventListener('change',async e=>{const el=e.target;
 if(el.matches(':disabled'))return;
 if(view==='exam'&&el.id==='study-feedback'){
  const attempt=current.attempt,q=activeQ();
  attempt.immediateFeedback=el.checked;
  const state=feedbackState(q,attempt);
  $('.answer-actions').innerHTML=answerActions(state);
  $('#answer-feedback').innerHTML=feedbackView(q,attempt,state);
  markCheckedChoices(q);
  await persist();return;
 }
 try{if(await bank.change(el))return;}catch(error){toast(error.message);render();return;}
 if(view==='review'&&el.dataset.entryEdit==='kind'){const q=activeQ(),f=q.fields.find(f=>f.id===el.dataset.entryId);f.kind=el.value;q.fieldKey={};setEdited();render();return;}
 if(el.dataset.entryField){if(el.dataset.entryKey==='true')showValidation();else await flush();return;}
 if(view==='review'&&el.dataset.orderSetting){activeQ()[el.dataset.orderSetting]=el.checked;setEdited(true);return;}
 if(el.id==='review-queue'){await flush();const item=reviewQueue(current).find(x=>x.id===el.value);if(item)jumpReview(item);return;}
 if(view==='review'&&['mode','selectCount'].includes(el.dataset.groupField)){const q=activeQ(),g=q.groups.find(g=>g.id===el.dataset.groupId);if(el.dataset.groupField==='mode'){g.mode=el.value;g.selectCount=2;}else g.selectCount=Math.max(1,Math.min(g.choices.length,Math.trunc(Number(el.value)||1)));q.groupKey={};setEdited();render();return;}
 if(el.dataset.clozeGroup){const q=activeQ(),g=q.groups.find(g=>g.id===el.dataset.clozeGroup),key=el.dataset.groupKey==='true',response=key?(q.groupKey??={}):(current.attempt.answers[q.id]??={});if(el.value&&!g.choices.some(c=>c.id===el.value))return;response[g.id]=el.value?[el.value]:[];if(key)setEdited();else await persist();const focus=el.id;render();document.getElementById(focus)?.focus({preventScroll:true});return;}
 if(el.dataset.responseGroup){const q=activeQ(),g=q.groups.find(g=>g.id===el.dataset.responseGroup),key=el.dataset.groupKey==='true',value=key?(q.groupKey??={}):(current.attempt.answers[q.id]??={}),old=Object.hasOwn(value,g.id)&&Array.isArray(value[g.id])?value[g.id]:[];if(el.checked&&g.mode!=='single'&&old.length>=selectionLimit(g)){el.checked=false;toast(`Select at most ${selectionLimit(g)} choices in this group.`);return;}value[g.id]=el.checked?(g.mode==='single'?[el.value]:[...new Set([...old,el.value])]):old.filter(id=>id!==el.value);if(key)setEdited();else await persist();const focus=el.id;render();document.getElementById(focus)?.focus({preventScroll:true});return;}
 if(el.dataset.matrixText){const grid=document.querySelector('.matrix-editor .matrix-scroll');if(grid)grid.outerHTML=matrixGrid(activeQ(),activeQ().matrix.key,true);showValidation();return;}
 if(el.id==='matrix-mode'){activeQ().matrix.mode=el.value;activeQ().matrix.key={};setEdited();render();return;}
 if(el.dataset.matrixRow){const q=activeQ(),m=q.matrix,key=el.dataset.matrixKey==='true',value=key?m.key:(current.attempt.answers[q.id]??={}),row=el.dataset.matrixRow,old=value[row]||[];value[row]=el.checked?(m.mode==='single'?[el.value]:[...new Set([...old,el.value])]):old.filter(x=>x!==el.value);if(key){setEdited();showValidation();}else await persist();
  if(m.mode==='single')document.querySelectorAll('[data-matrix-row]').forEach(x=>{if(x.dataset.matrixRow===row)x.checked=value[row]?.includes(x.value)||false;});
  if(!key){const nextFocus=el.id;render();document.getElementById(nextFocus)?.focus({preventScroll:true});}return;}
 if(el.id==='coverage-filter'){coverageFilter=el.value;coverageOffset=0;render();document.querySelector('.import-report').open=true;return;}
 if(el.id==='coverage-reviewed'){current.coverageReviewed=el.checked;await persist();render();return;}
 if(el.id==='question-picker'){await flush();position=Number(el.value);sourceBlock=null;sourcePage=activeQ().pages[0]||1;render();return;}
 if(el.id==='source-zoom'){sourceZoom=Number(el.value);renderSource();return;}
 if(el.id==='source-kind'){sourceKind=el.value;sourcePage=1;$('.source-caption').textContent=sourceForQuestion(current,activeQ())[sourceKind]?.name||'No source PDF attached';renderSource();return;}
 if(el.dataset.field==='type'){const q=activeQ();q.type=el.value;if(isFields(q)){q.fields??=blankFields();q.fieldKey={};}if(q.type==='matrix')q.matrix??=blankMatrix();if(isGrouped(q)){if(!q.groups||(q.type==='bowtie'&&q.groups.length!==3))q.groups=blankGroups(q.type);if(q.type==='cloze')q.groups=q.groups.map(({selectCount,...g})=>({...g,mode:'single'}));q.groupKey={};}q.answer=[];q.numericAnswer='';setEdited();render();return;}
 if(el.dataset.key){const q=activeQ(),v=el.dataset.key;q.answer=el.checked?(q.type==='single'?[v]:[...new Set([...q.answer,v])]):q.answer.filter(a=>a!==v);setEdited();if(q.type==='single')document.querySelectorAll('[data-key]').forEach(x=>x.checked=q.answer.includes(x.dataset.key));return;}
 if(el.name==='answer'){const q=activeQ(),a=current.attempt,old=a.answers[q.id]||[];if(q.type==='single')a.answers[q.id]=[el.value];else{if(el.checked&&q.type==='selectN'&&old.length>=q.selectCount){el.checked=false;toast(`Select exactly ${q.selectCount} answers. Deselect one to change your choice.`);return;}a.answers[q.id]=el.checked?[...old,el.value]:old.filter(x=>x!==el.value);}await persist();render();return;}
 // Numeric input already updates progress in place. Replacing the form on
 // blur would remove Next/Submit between pointer-down and its click event.
});
document.addEventListener('dragover',e=>{if(view==='library'){e.preventDefault();$('#drop-zone')?.classList.add('dragging');}});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('#drop-zone')?.classList.remove('dragging');});
document.addEventListener('drop',async e=>{if(view!=='library')return;e.preventDefault();$('#drop-zone')?.classList.remove('dragging');if(e.dataTransfer.files.length)await importFile(e.dataTransfer.files[0]);});

let layoutProfiles=[],coverageFilter='unassigned',coverageOffset=0;
const reviewUndo=new Map();
function checkpoint(){reviewUndo.set(current.id,reviewSnapshot(current));}
function coverageView(){
 const records=coverageFor(current),roles=[...new Set(records.map(r=>r.role))];
 if(coverageFilter!=='all'&&!roles.includes(coverageFilter)){coverageFilter='all';coverageOffset=0;}
 const selected=records.filter(r=>coverageFilter==='all'||r.role===coverageFilter),slice=selected.slice(coverageOffset,coverageOffset+40);
 return `<section class="review-tools"><div class="tool-actions">${button('Import rules','import-rules','secondary small')}${button('Correct repeated text','bulk-correct','secondary small')}${button('Shared information','shared-context','secondary small')}${button('Extraction diagnostics','extraction-diagnostics','quiet small')}${button('Undo last operation','undo-review','quiet small',reviewUndo.has(current.id)?'':'disabled')}</div><details class="import-report"><summary>Source coverage and warnings <span>${records.length} source blocks · ${records.filter(r=>r.role==='unassigned').length} unassigned</span></summary><p>Check that questions, exhibits and answers are accounted for. Classifying a block does not prove it was imported correctly. Selecting a block opens its source page.</p><div class="coverage-counts">${roles.map(role=>`<span>${esc(role)}: ${records.filter(r=>r.role===role).length}</span>`).join('')}</div>${current.warnings?.length?`<details><summary>${current.warnings.length} import warnings</summary><ul>${current.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></details>`:''}${records.length?`<label>Show source blocks<select id="coverage-filter"><option value="all" ${coverageFilter==='all'?'selected':''}>All blocks</option>${roles.map(role=>`<option value="${esc(role)}" ${coverageFilter===role?'selected':''}>${esc(role)}</option>`).join('')}</select></label><div class="coverage-list">${slice.map(c=>`<article class="coverage-block"><div>${button('Page '+c.page,'coverage-jump','quiet small',`data-block="${esc(c.id)}"`)}<span>${esc(c.role)}</span></div><p>${esc(c.text)}</p><small>${esc(c.reason)}</small>${c.role==='unassigned'?`<div>${button('Keep with this question','coverage-context','quiet small',`data-block="${esc(c.id)}" ${activeQ()?'':'disabled'}`)}${button('Mark as reviewed extra text','coverage-dismiss','quiet small',`data-block="${esc(c.id)}"`)}</div>`:''}</article>`).join('')||'<p>No blocks in this category.</p>'}</div><div class="tool-actions">${button('Previous blocks','coverage-prev','quiet small',coverageOffset===0?'disabled':'')}<span>${selected.length?coverageOffset+1:0}–${Math.min(coverageOffset+40,selected.length)} of ${selected.length}</span>${button('Next blocks','coverage-next','quiet small',coverageOffset+40>=selected.length?'disabled':'')}</div>`:'<p>This saved exam predates source coverage. Use Import rules to rebuild a reviewable draft from its PDF.</p>'}</details>${current.parserVersion>=2?`<label class="coverage-confirm"><input type="checkbox" id="coverage-reviewed" ${current.coverageReviewed?'checked':''}> I checked the source coverage, including any unassigned material.</label>`:''}</section>`;
}
function sharedView(q,editing=false){return contextsFor(current,q).map(c=>`<details class="context" open><summary>${esc(c.title||'Shared information')}</summary><div>${esc(c.text)}</div>${editing?`<div class="tool-actions">${button('Edit shared information','shared-context','quiet small',`data-context="${esc(c.id)}"`)}${button('Unlink from this question','unlink-context','quiet small',`data-context="${esc(c.id)}"`)}</div>`:''}</details>`).join('');}
function exhibitTools(q){return `<div class="exhibit-tools">${button('Attach whole source page','attach-exhibit','quiet small')}${button('Crop source exhibit','crop-exhibit','quiet small')}</div>${exhibitsFor(q).map((x,i)=>`<div class="exhibit-item"><span>${esc(x.title)} · page ${x.page}${x.rect&&x.rect[2]<1?' · cropped':''}</span>${button('Preview','view-exhibit','quiet small',`data-index="${i}"`)}${button('Share','share-exhibit','quiet small',`data-index="${i}"`)}${button('Remove','remove-exhibit','quiet small',`data-index="${i}"`)}</div>`).join('')}<p class="helper">Exhibits appear during practice. Crop away answer keys, unrelated questions and later case updates.</p>`;}
function exhibitButtons(q){return exhibitsFor(q).map((x,i)=>button(icon('file')+' '+esc(x.title||'View exhibit')+' (page '+x.page+')','view-exhibit','secondary small',`data-index="${i}"`)).join('');}
function ruleForm(rules={}){return `<div class="form-row"><label>First question page<input id="rule-start" type="number" min="1" max="250" value="${rules.questionStartPage||''}" placeholder="Auto"></label><label>Last question page<input id="rule-end" type="number" min="1" max="250" value="${rules.questionEndPage||''}" placeholder="Auto"></label></div><label>First page of a separate trailing key<input id="rule-key" type="number" min="1" max="250" value="${rules.keyStartPage||''}" placeholder="Auto; leave blank for inline answers"></label><div class="form-row"><label>Question heading style<select id="rule-style">${[['auto','Detect automatically'],['word','Question 1 / Q1'],['slash','01 / Choose one'],['numbered','1. or 1)'],['plain','01 without punctuation']].map(([v,l])=>`<option value="${v}" ${rules.numberingStyle===v?'selected':''}>${l}</option>`).join('')}</select></label><label>Reading order<select id="rule-columns"><option value="auto">Detect columns</option><option value="single" ${rules.columns==='single'?'selected':''}>One column</option></select></label></div><label>Exact repeated lines to exclude<textarea id="rule-ignore" rows="2" placeholder="One complete line per row">${esc((rules.ignoreLines||[]).join('\n'))}</textarea></label><p class="helper">Excluded lines remain visible in source coverage. Leave settings automatic unless you have checked the PDF.</p>`;}
async function editRules(){
 if(!current.source){toast('Attach or import a source PDF to use layout rules.');return;}
 const accepted=modal('Import rules',`<label>Saved layout<select id="saved-layout"><option value="">Current settings</option>${layoutProfiles.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label><div id="rule-fields">${ruleForm(current.importSettings)}</div><label>Save these settings as a reusable layout <span class="optional">optional</span><input id="layout-name" maxlength="80" placeholder="A name you recognize"></label><p>Preview a rebuilt draft before replacing this import. Applying it resets question confirmations and existing corrections; Undo restores the previous draft.</p>`,'Preview import');
 $('#saved-layout').onchange=e=>{const p=layoutProfiles.find(p=>p.id===e.target.value);$('#rule-fields').innerHTML=ruleForm(p?.rules||current.importSettings);$('#layout-name').value=p?.name||'';};
 if(!await accepted)return;
 const rules=validateRules({questionStartPage:$('#rule-start').value,questionEndPage:$('#rule-end').value,keyStartPage:$('#rule-key').value,numberingStyle:$('#rule-style').value,columns:$('#rule-columns').value,ignoreLines:$('#rule-ignore').value.split('\n').filter(Boolean)}),name=$('#layout-name').value.trim(),profileId=$('#saved-layout').value;
 showBusy('Rebuilding a draft with your rules…');let parsed;let extracted;
 try{const pages=await extractPDF(current.source.bytes);extracted=extractionRecord(pages);parsed=parseExam(pages,{...rules,documentId:current.documentId||current.id});if(current.keySource){const kp=await extractPDF(current.keySource.bytes);parsed.warnings.push(...applyKey(parsed.questions,parseAnswerKey(linesFromPages(kp).lines,{documentId:current.documentId||current.id,sectionId:current.keySection||''})));}}finally{hideBusy();}
 const oldCount=current.questions.length,newCount=parsed.questions.length;
 if(!await modal('Review the rebuilt draft',`<p><strong>${oldCount} current questions → ${newCount} proposed questions.</strong></p><p>${parsed.questions.filter(q=>q.type==='unsupported').length} need another interaction format; ${parsed.unassigned.length} source blocks remain unassigned.</p><ol>${parsed.questions.slice(0,8).map(q=>`<li>${esc(q.number)} · ${esc(TYPES[q.type])}: ${esc(q.prompt.slice(0,180))}</li>`).join('')}</ol><p>These are structural diagnostics, not an accuracy score. Applying replaces question edits and shared-information links. You can undo this operation.</p>`,'Apply rebuilt draft'))return;
 checkpoint();current.extraction=extracted;current.questions=parsed.questions;current.warnings=parsed.warnings;current.unassigned=parsed.unassigned;current.coverage=parsed.coverage;current.coverageCounts=parsed.coverageCounts;current.pageCount=parsed.pageCount;current.parserVersion=parsed.parserVersion;current.coverageReviewed=false;current.importSettings=rules;current.contexts=[];current.attempt=null;position=0;sourcePage=1;sourceBlock=null;coverageOffset=0;
 if(parsed.instructions&&!current.instructions)current.instructions=parsed.instructions;
 if(name){const p={id:profileId||uid(),name,rules};const next=layoutProfiles.filter(x=>x.id!==p.id);next.push(p);layoutProfiles=validateProfiles(next);saveProfiles(layoutProfiles);}
 await persist();render();toast('Rebuilt draft saved. Review before practicing.');
}
async function bulkCorrect(){
 if(!await modal('Correct repeated text',`<p>Replace exact text across selected fields. Answer-key values are never changed by this tool.</p><label>Find exact text<textarea id="bulk-find" rows="2" required></textarea></label><label>Replace with<textarea id="bulk-replace" rows="2" placeholder="Leave blank to remove the fragment"></textarea></label><fieldset><legend>Where to apply</legend>${[['options','Choices'],['prompt','Question text'],['context','Supporting information'],['rationale','Rationale']].map(([v,l])=>`<label class="inline-check"><input type="checkbox" name="bulk-field" value="${v}" ${v==='options'?'checked':''}>${l}</label>`).join('')}</fieldset>`,'Preview changes'))return;
 const changes=textCorrections(current,$('#bulk-find').value,$('#bulk-replace').value,[...document.querySelectorAll('[name="bulk-field"]:checked')].map(x=>x.value));
 if(!changes.length){toast('No matching text in those fields.');return;}
 if(!await modal('Preview repeated corrections',`<p>${changes.length} field changes in ${new Set(changes.map(x=>x.questionId)).size} questions. Affected questions and keys will need confirmation again.</p><div class="change-preview">${changes.map(c=>`<details><summary>Question ${esc(c.number)} · ${esc(c.field)}</summary><p><strong>Before</strong><br>${esc(c.before)}</p><p><strong>After</strong><br>${esc(c.after)}</p></details>`).join('')}</div>`,'Apply corrections'))return;
 checkpoint();applyTextCorrections(current,changes);await persist();render();toast('Corrections saved. Undo is available.');
}
async function shareInformation(contextId){
 const existing=current.contexts?.find(c=>c.id===contextId);
 if(!await modal(existing?'Edit shared information':'Add shared information',`<p>Link this information only to questions allowed to see it. For an unfolding case, create a separate update for each stage.</p><label>Title<input id="shared-title" value="${esc(existing?.title||'Case information')}" maxlength="120"></label><label>Source text<textarea id="shared-text" rows="7" required>${esc(existing?.text||activeQ()?.context||'')}</textarea></label><div class="form-row"><label>First question position<input id="shared-first" type="number" min="1" max="${current.questions.length}" value="${position+1}"></label><label>Last question position<input id="shared-last" type="number" min="1" max="${current.questions.length}" value="${position+1}"></label></div>${existing?'<p>Editing updates all questions already linked to this information, plus the selected range.</p>':''}`,'Save shared information'))return;
 const from=Number($('#shared-first').value),to=Number($('#shared-last').value),text=$('#shared-text').value;
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to>current.questions.length||!text.trim())throw Error('Enter source text and a valid question range.');
 checkpoint();linkContext(current,{id:existing?.id||uid(),title:$('#shared-title').value||'Shared information',text},current.questions.slice(from-1,to).map(q=>q.id));await persist();render();
}
async function renderExhibitCanvas(ref,canvas){
 const source=sourceForQuestion(current,activeQ()).source;if(!source||!canvas)return;const doc=await openPDF(source.bytes);
 try{const page=await doc.getPage(ref.page),vp=page.getViewport({scale:1.35}),rect=ref.rect||[0,0,1,1],full=document.createElement('canvas');full.width=vp.width;full.height=vp.height;await page.render({canvasContext:full.getContext('2d'),viewport:vp}).promise;canvas.width=Math.max(1,Math.round(vp.width*rect[2]));canvas.height=Math.max(1,Math.round(vp.height*rect[3]));canvas.getContext('2d').drawImage(full,vp.width*rect[0],vp.height*rect[1],vp.width*rect[2],vp.height*rect[3],0,0,canvas.width,canvas.height);}finally{await doc.destroy();}
}
async function cropExhibit(){
 if(sourceKind!=='source'||!current.source||!activeQ()){toast('Choose an exam PDF page and a question first.');return;}
 const q=activeQ(),page=sourcePage;if(exhibitsFor(q).length>=20)throw Error('A question can have up to 20 exhibits.');let rect=[0,0,1,1];
 const accepted=modal('Crop a source exhibit',`<p>Drag over the source page, or enter percentages. Include only information this question may show.</p><label>Exhibit title<input id="crop-title" value="Source exhibit" maxlength="100"></label><div class="crop-wrap"><canvas id="crop-canvas"></canvas><div id="crop-selection"></div></div><div class="crop-fields">${[['Left',0],['Top',0],['Width',100],['Height',100]].map(([label,value],i)=>`<label>${label} %<input type="number" data-crop="${i}" min="0" max="100" step="0.1" value="${value}"></label>`).join('')}</div>`,'Attach cropped exhibit');
 await renderExhibitCanvas({page,rect},$('#crop-canvas'));
 const canvas=$('#crop-canvas'),selection=$('#crop-selection');
 if(canvas){const sync=()=>{selection.style.cssText=`left:${rect[0]*100}%;top:${rect[1]*100}%;width:${rect[2]*100}%;height:${rect[3]*100}%`;document.querySelectorAll('[data-crop]').forEach(x=>x.value=(rect[Number(x.dataset.crop)]*100).toFixed(1));};let start;
 const point=e=>{const b=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))];};
 canvas.onpointerdown=e=>{start=point(e);canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!start)return;const p=point(e);rect=[Math.min(start[0],p[0]),Math.min(start[1],p[1]),Math.abs(p[0]-start[0]),Math.abs(p[1]-start[1])];sync();};canvas.onpointerup=()=>{start=null;};
 document.querySelectorAll('[data-crop]').forEach(x=>x.oninput=()=>{rect[Number(x.dataset.crop)]=Number(x.value)/100;selection.style.cssText=`left:${rect[0]*100}%;top:${rect[1]*100}%;width:${rect[2]*100}%;height:${rect[3]*100}%`;});sync();}
 if(!await accepted)return;if(!cropValid(rect))throw Error('Choose a rectangle inside the page, at least 1% wide and high.');
 checkpoint();q.exhibits=[...exhibitsFor(q),{page,rect,title:$('#crop-title').value||'Source exhibit'}];delete q.exhibitPage;delete q.exhibitCrop;setEdited();await flush();render();
}
async function shareExhibit(index){
 const ref=exhibitsFor(activeQ())[index];if(!ref)return;
 if(!await modal('Share this exhibit',`<p>The same crop will be visible for this question range. Exclude questions that should not yet see this case update.</p><div class="form-row"><label>First question position<input id="exhibit-first" type="number" min="1" value="${position+1}"></label><label>Last question position<input id="exhibit-last" type="number" min="1" value="${position+1}"></label></div>`,'Share exhibit'))return;
 const from=Number($('#exhibit-first').value),to=Number($('#exhibit-last').value);if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to>current.questions.length)throw Error('Enter a valid range.');
 if(current.questions.slice(from-1,to).some(q=>exhibitsFor(q).length>=20&&!exhibitsFor(q).some(x=>JSON.stringify(x)===JSON.stringify(ref))))throw Error('A question can have up to 20 exhibits.');
 checkpoint();for(const q of current.questions.slice(from-1,to)){q.exhibits=exhibitsFor(q);if(!q.exhibits.some(x=>JSON.stringify(x)===JSON.stringify(ref)))q.exhibits.push(structuredClone(ref));delete q.exhibitPage;q.reviewed=false;q.keyConfirmed=false;q.matrixRowsIndependent=false;}current.attempt=null;await persist();render();
}
try{exams=await getExams();layoutProfiles=validateProfiles(getProfiles());}catch(e){storageError=e.message;}
render();

// Developer inspection stays behind the explicit source reveal. It never
// rebuilds a saved exam, changes a response, or confirms an answer key.
async function extractionDiagnostics(){
 const data=sourceKind==='source'?current.extraction:current.keyExtraction,p=data?.pages[sourcePage-1],source=current[sourceKind];
 if(!p){await modal('Extraction diagnostics','<p>This saved source has no extraction diagnostics. Reimport a copy to capture them without changing this saved exam.</p>','Close','Close');return;}
 const coverage=sourceKind==='source'?(current.coverage||[]).filter(c=>c.page===sourcePage):[],summary=diagnosticSummary(p,coverage);
 const body=`<p><strong>Developer view · page ${p.page}</strong><br>Blue: extracted text bounds. Gold: parsed source blocks. Red: text requiring manual orientation review.</p><p>${summary.rawItems} raw text items · ${summary.normalizedItems} normalized items · ${summary.replacements} authored replacements · ${summary.unlinked} nonblank raw items without a source-block link.</p><p>Page rotation ${p.rotation}° · reading rotation ${p.readingRotation}° · ${Object.keys(p.fonts).length} fonts. These diagnostics show what the PDF reader returned; they do not prove that nothing was lost.</p><canvas id="diagnostic-canvas" aria-label="PDF extraction overlay" style="width:100%;height:auto"></canvas><details><summary>Raw text and source links (first 80 items)</summary>${p.rawItems.slice(0,80).map(r=>`<div class="coverage-block"><strong>${esc(r.id)}</strong><p>${esc(r.text)||'(blank)'}</p><small>${esc(r.direction)} · ${r.hasEOL?'line end':'line continues'} · ${esc(r.font)}</small><p>Normalized: ${esc(p.items.filter(i=>i.sourceIds.includes(r.id)).map(i=>i.text).join(' '))}</p><small>Blocks: ${esc(coverage.filter(c=>c.sourceIds?.includes(r.id)).map(c=>c.id+' ('+c.role+')').join(', ')||'none')}</small></div>`).join('')}</details><p>Export includes the full extracted page and block links. Keep it private if the exam is private.</p>`;
 const evidence=`<p>${summary.regions} reading regions · ${summary.tables} candidate tables · ${summary.tags} linked tags · ${summary.fields} form fields · ${summary.images} image regions.</p><p>Purple: reading regions and order. Teal: candidate cells. Gray: drawn edges. Pink: form fields and images. These are structural clues, not answer keys.</p>${p.evidenceWarnings?.length?`<ul>${p.evidenceWarnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}<details><summary>Tables, tags, and fields</summary>${(p.tables||[]).map(t=>`<h3>${esc(t.id)} · ${t.rows} rows × ${t.columns} columns</h3><p>${t.reliable?'Closed cells detected. Question instructions and keys still require separate validation.':esc(t.reason)}</p><table><tbody>${Array.from({length:t.rows},(_,r)=>`<tr>${t.cells.filter(c=>c.row===r).map(c=>`<td>${esc(c.text)||'(empty)'}${c.marked?' · drawn mark or field response':''}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}<p>Tags: ${esc((p.structure?.nodes||[]).filter(n=>n.sourceIds.length).map(n=>n.role).join(', ')||'none linked')}</p>${(p.structure?.forms||[]).map(f=>`<p>${esc(f.type)} field: ${esc(f.name)} · stored response: ${esc(f.value)||'(blank)'} · not used as a key</p>`).join('')}</details>`;
 const result=modal('Extraction diagnostics',body+evidence,'Export diagnostics','Close');
 const doc=await openPDF(source.bytes);
 try{const pdfPage=await doc.getPage(sourcePage),vp=pdfPage.getViewport({scale:1}),canvas=$('#diagnostic-canvas');if(canvas){canvas.width=vp.width;canvas.height=vp.height;const ctx=canvas.getContext('2d');await pdfPage.render({canvasContext:ctx,viewport:vp}).promise;
  ctx.lineWidth=.7;ctx.strokeStyle='#68757b';for(const l of p.graphics?.lines||[]){ctx.beginPath();ctx.moveTo(...l.displayA);ctx.lineTo(...l.displayB);ctx.stroke();}
  for(const item of p.items){if(!item.displayBox||!item.text.trim())continue;ctx.strokeStyle=item.eligible?'#176ab1':'#b33333';ctx.strokeRect(...item.displayBox);}
  ctx.strokeStyle='#a87300';ctx.lineWidth=1.4;for(const c of coverage)if(c.displayBox)ctx.strokeRect(...c.displayBox);
  ctx.strokeStyle='#098b80';for(const t of p.tables||[])for(const cell of t.cells)ctx.strokeRect(...cell.displayBox);
  ctx.strokeStyle='#8b3ba0';ctx.fillStyle='#8b3ba0';ctx.font='12px sans-serif';for(const r of p.layout?.regions||[]){ctx.strokeRect(...r.displayBox);ctx.fillText(String(r.order+1),r.displayBox[0],Math.max(12,r.displayBox[1]-3));}
  ctx.strokeStyle='#c22f76';ctx.setLineDash([4,3]);for(const r of [...(p.graphics?.images||[]),...(p.structure?.forms||[])])ctx.strokeRect(...r.displayBox);ctx.setLineDash([]);
 }}
 finally{await doc.destroy();}
 if(await result)download('exam-extraction-page-'+p.page+'.json',{format:'exam-studio-extraction-diagnostics',version:1,source:source.name,page:p,coverage,summary});
}
