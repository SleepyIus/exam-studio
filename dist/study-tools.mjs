import {createReadingBar} from './reading-bar.mjs';
const KEY='exam-studio-reading-preferences';
export function createStudyTools(api){
 const bar=createReadingBar();let active=false,prefs={size:'standard',spacing:'standard',strikeout:false};
 try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(p){if(['standard','large','larger'].includes(p.size))prefs.size=p.size;if(['standard','relaxed'].includes(p.spacing))prefs.spacing=p.spacing;prefs.strikeout=p.strikeout===true;}}catch{}
 const apply=()=>{document.documentElement.dataset.readingSize=prefs.size;document.documentElement.dataset.readingSpacing=prefs.spacing;};apply();
 const save=()=>{apply();try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{api.toast('Study settings changed for this session. Browser storage is unavailable.');}};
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
   section.innerHTML=`<button class="btn quiet small" data-reading-toggle aria-pressed="false">Reading bar <kbd>R</kbd></button><details><summary>Study tools</summary><div class="study-settings"><label>Text size<select id="study-size"><option value="standard">Standard</option><option value="large">Large</option><option value="larger">Larger</option></select></label><label>Spacing<select id="study-spacing"><option value="standard">Standard</option><option value="relaxed">Relaxed</option></select></label><label class="compact-check"><input id="study-strike" type="checkbox"> Answer-choice strikeout</label><p class="helper">Strikeouts are personal marks, separate from your answer. Available for multiple choice, select all, and select a specified number.</p></div></details>`;
   document.querySelector('.session-heading').after(section);
   section.querySelector('#study-size').value=prefs.size;section.querySelector('#study-spacing').value=prefs.spacing;section.querySelector('#study-strike').checked=prefs.strikeout;
   strikes();
  }
  bar.mount(on?document.querySelector('.question-body'):null,{reset});
 }
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-reading-toggle]')){bar.activate();return;}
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
  if(!active||e.key.toLowerCase()!=='r'||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]')||getSelection()?.toString())return;
  e.preventDefault();bar.activate();
 });
 return {mount};
}
