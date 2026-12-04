const response=(value,id)=>Object.hasOwn(value||{},id)&&typeof value[id]==='string'?value[id]:'';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const safe=s=>typeof s==='string'&&s.length>0&&s.length<=80&&!['__proto__','constructor','prototype'].includes(s);
export const isFields=q=>q?.type==='fields';
export function validFields(fields,labels=true){return Array.isArray(fields)&&fields.length>0&&fields.length<=20&&new Set(fields.map(f=>f?.id)).size===fields.length&&fields.every(f=>f&&safe(f.id)&&typeof f.label==='string'&&(!labels||f.label.trim().length>0)&&f.label.length<=300&&['number','integer','date'].includes(f.kind)&&typeof f.unit==='string'&&f.unit.length<=80);}
export function fieldValue(field,value){
 if(typeof value!=='string'||!value.trim())return null;const s=value.trim();
 if(field.kind==='date'){
  const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return null;
  const [month,day,year]=m.slice(1).map(Number),leap=year%4===0&&(year%100!==0||year%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  return year>=1&&month>=1&&month<=12&&day>=1&&day<=days[month-1]?`${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}/${m[3]}`:null;
 }
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!Number.isFinite(Number(s)))return null;
 return field.kind==='integer'&&!Number.isSafeInteger(Number(s))?null:Number(s);
}
export function validFieldResponse(fields,value){return validFields(fields,false)&&object(value)&&Object.entries(value).every(([id,v])=>fields.some(f=>f.id===id)&&typeof v==='string'&&v.length<=100);}
export function completeFields(fields,value){return validFields(fields)&&validFieldResponse(fields,value)&&fields.every(f=>fieldValue(f,response(value,f.id))!==null);}
export function fieldIssues(q){
 if(!validFields(q.fields))return ['Complete each response field, label, format and unit.'];
 if(!validFieldResponse(q.fields,q.fieldKey||{}))return ['Response-field key references or values are invalid.'];
 if(Object.values(q.fieldKey||{}).some(v=>v.trim())&&!completeFields(q.fields,q.fieldKey))return ['Supply a valid key for every field, or clear it to leave this question ungraded.'];
 return [];
}
export function fieldsMatch(q,value){return completeFields(q.fields,value)&&completeFields(q.fields,q.fieldKey)&&q.fields.every(f=>fieldValue(f,response(value,f.id))===fieldValue(f,response(q.fieldKey,f.id)));}
export function fieldAnswer(q,value){return q.fields.map(f=>`${f.label}: ${response(value,f.id).trim()||'No answer'}${response(value,f.id).trim()&&f.unit?' '+f.unit:''}`).join('\n');}
export function blankFields(){return [{id:crypto.randomUUID(),label:'Response',kind:'number',unit:''}];}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function fieldHint(field,value=''){const invalid=value.trim()&&fieldValue(field,value)===null;return field.kind==='date'?(invalid?'Enter a valid date as MM/DD/YYYY.':'Use month/day/year.'):field.kind==='integer'?'Use a whole number.':'Use a number without units.';}
export function fieldsView(q,value={},key=false){return `<section class="entry-fields" aria-label="${key?'Supplied field values':'Your response'}">${q.fields.map(f=>`<label>${esc(f.label)}${f.unit?' ('+esc(f.unit)+')':''}<input type="text" data-entry-field="${esc(f.id)}" data-entry-key="${key}" inputmode="${f.kind==='date'?'text':f.kind==='integer'?'numeric':'decimal'}" aria-describedby="field-help-${esc(f.id)}" aria-invalid="${!!response(value,f.id)?.trim()&&fieldValue(f,response(value,f.id))===null}" maxlength="100" autocomplete="off" value="${esc(response(value,f.id)||'')}" placeholder="${f.kind==='date'?'MM/DD/YYYY':'Enter a number'}"><span class="helper" id="field-help-${esc(f.id)}">${fieldHint(f,response(value,f.id)||'')}</span></label>`).join('')}</section>`;}
export function fieldsEditor(q,reveal){return `<section class="entry-editor"><h3>Response fields</h3>${q.fields.map(f=>`<details><summary>${esc(f.label)}</summary><label>Field label<input data-entry-edit="label" data-entry-id="${esc(f.id)}" value="${esc(f.label)}" maxlength="300"></label><label>Response format<select data-entry-edit="kind" data-entry-id="${esc(f.id)}">${[['number','Number'],['integer','Whole number'],['date','Date (MM/DD/YYYY)']].map(([v,t])=>`<option value="${v}" ${f.kind===v?'selected':''}>${t}</option>`).join('')}</select></label><label>Unit (optional)<input data-entry-edit="unit" data-entry-id="${esc(f.id)}" value="${esc(f.unit)}" maxlength="80"></label><button class="btn secondary small" data-action="entry-remove" data-entry-id="${esc(f.id)}" ${q.fields.length===1?'disabled':''}>Remove field</button></details>`).join('')}<button class="btn secondary small" data-action="entry-add" ${q.fields.length>=20?'disabled':''}>Add field</button>${reveal?`<h3>Supplied values</h3>${fieldsView(q,q.fieldKey,true)}<button class="btn secondary small" data-action="entry-clear-key">Clear supplied values</button><p class="helper">Copy every value from the source. No calculation or answer is supplied by the app.</p>`:''}</section>`;}
