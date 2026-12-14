import {createReadingBar} from './reading-bar.mjs';
const KEY='exam-studio-reading-preferences';
export function createStudyTools(api){
 const bar=createReadingBar();let active=false,prefs={size:'standard',spacing:'standard',strikeout:false};
 try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(p){if(['standard','large','larger'].includes(p.size))prefs.size=p.size;if(['standard','relaxed'].includes(p.spacing))prefs.spacing=p.spacing;prefs.strikeout=p.strikeout===true;}}catch{}
 const apply=()=>{document.documentElement.dataset.readingSize=prefs.size;document.documentElement.dataset.readingSpacing=prefs.spacing;};apply();
 const save=()=>{apply();try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{api.toast('Study settings changed for this session. Browser storage is unavailable.');}};
 function closeSettings(returnFocus=false){
  const details=document.querySelector('.study-tools details[open]');if(!details)return;
  details.open=false;if(returnFocus)details.querySelector('summary').focus({preventScroll:true});
 }
 function positionSettings(){
  const details=document.querySelector('.study-tools details[open]');if(!details)return;
  const trigger=details.querySelector('summary').getBoundingClientRect(),panel=details.querySelector('.study-settings');
  const gap=12,width=document.documentElement.clientWidth,height=window.innerHeight;
  if(trigger.bottom<0||trigger.top>height){closeSettings();return;}
  panel.style.maxHeight='none';
  const below=Math.max(0,height-trigger.bottom-gap-8),above=Math.max(0,trigger.top-gap-8);
  const useAbove=below<Math.min(320,panel.offsetHeight)&&above>below;
  panel.style.maxHeight=Math.max(44,useAbove?above:below)+'px';
  panel.style.left=Math.max(gap,Math.min(trigger.left,width-panel.offsetWidth-gap))+'px';
  panel.style.top=Math.max(gap,useAbove?trigger.top-panel.offsetHeight-8:trigger.bottom+8)+'px';
 }
 window.addEventListener('resize',positionSettings);
 window.addEventListener('scroll',positionSettings,{passive:true});
 document.addEventListener('exam-theme-change',positionSettings);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.study-tools details'))closeSettings();});
 document.addEventListener('focusin',e=>{if(!e.target.closest('.study-tools details'))closeSettings();});
 function strikes(){
  const q=api.question(),attempt=api.attempt();if(!active||!q||!['single','multiple','selectN'].includes(q.type))return;
  document.querySelectorAll('.answer-option').forEach(label=>{
   const value=label.querySelector('input').value,marked=attempt.strikeouts?.[q.id]?.includes(value)||false;
   label.classList.toggle('struck-choice',marked);
   const row=document.createElement('div');row.className='choice-row';label.before(row);row.append(label);
   if(!prefs.strikeout)return;
   const button=document.createElement('button');button.className='strike-button';button.type='button';button.textContent=marked?'Undo':'Strike';button.dataset.strike=value;button.setAttribute('aria-pressed',String(marked));button.setAttribute('aria-label',(marked?'Restore':'Strike out')+' choice '+label.querySelector('.answer-letter').textContent);row.append(button);
  });
 }
 function mount(on,reset){
  active=on;
  if(on){
   const section=document.createElement('div');section.className='study-tools';
   section.innerHTML=`<details><summary>Settings</summary><div class="study-settings" role="region" aria-label="Exam settings"><div class="study-settings-header"><strong>Settings</strong><button type="button" class="btn quiet small" data-study-close aria-label="Close settings">Close</button></div><label>Theme<select id="theme-select"><option value="native">Native</option><option value="ati">ATI</option></select></label><button type="button" class="btn secondary small" data-reading-toggle aria-pressed="false">Reading bar <kbd>R</kbd></button><div><label class="compact-check"><input id="study-feedback" type="checkbox" aria-describedby="study-feedback-help"> Immediate feedback</label><p class="helper" id="study-feedback-help">Check answer shows the result and locks your response for this attempt, even if you turn feedback off.</p></div><label>Text size<select id="study-size"><option value="standard">Standard</option><option value="large">Large</option><option value="larger">Larger</option></select></label><label>Spacing<select id="study-spacing"><option value="standard">Standard</option><option value="relaxed">Relaxed</option></select></label><label class="compact-check"><input id="study-strike" type="checkbox"> Answer-choice strikeout</label><p class="helper">Strikeouts are personal marks, separate from your answer. Available for multiple choice, select all, and select a specified number.</p></div></details>`;
   document.querySelector('.session-actions').prepend(section);
   section.querySelector('#theme-select').value=document.documentElement.dataset.theme==='ati'?'ati':'native';
   section.querySelector('details').addEventListener('toggle',positionSettings);
   section.querySelector('summary').addEventListener('click',e=>{
    e.preventDefault();const details=section.querySelector('details');details.open=!details.open;positionSettings();
   });
   section.querySelector('#study-feedback').checked=api.attempt().immediateFeedback===true;
   section.querySelector('#study-size').value=prefs.size;section.querySelector('#study-spacing').value=prefs.spacing;section.querySelector('#study-strike').checked=prefs.strikeout;
   strikes();
  }
  bar.mount(on?document.querySelector('.question-body'):null,{reset});
 }
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-study-close]')){closeSettings(true);return;}
  if(e.target.closest('[data-reading-toggle]')){closeSettings(true);bar.activate();return;}
  const button=e.target.closest('[data-strike]');if(!button||!active)return;
  const q=api.question(),attempt=api.attempt(),label=button.dataset.strike;
  if(!q.options.some(o=>o.label===label))return;
  attempt.strikeouts??={};const old=attempt.strikeouts[q.id]||[];attempt.strikeouts[q.id]=old.includes(label)?old.filter(l=>l!==label):[...old,label];
  const marked=attempt.strikeouts[q.id].includes(label);button.previousElementSibling.classList.toggle('struck-choice',marked);button.setAttribute('aria-pressed',String(marked));button.textContent=marked?'Undo':'Strike';button.setAttribute('aria-label',(marked?'Restore':'Strike out')+' choice '+button.previousElementSibling.querySelector('.answer-letter').textContent);await api.persist();
 });
 document.addEventListener('change',e=>{
  const el=e.target;if(el.id==='study-size')prefs.size=el.value;else if(el.id==='study-spacing')prefs.spacing=el.value;else if(el.id==='study-strike')prefs.strikeout=el.checked;else return;
  save();if(el.id==='study-strike'){document.querySelectorAll('.choice-row').forEach(row=>row.replaceWith(row.querySelector('.answer-option')));strikes();}
 });
 document.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'&&!e.defaultPrevented&&document.querySelector('.study-tools details[open]')){e.preventDefault();closeSettings(true);return;}
  if(!active||e.key.toLowerCase()!=='r'||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]')||getSelection()?.toString())return;
  e.preventDefault();bar.activate();
 });
 return {mount};
}
