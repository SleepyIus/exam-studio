// Highlight only explicit selectable findings. Never derive spans or keys from
// clinical meaning, a printed mark, or the number of supplied correct answers.
const words = {one:1,two:2,three:3,four:4,five:5,six:6};
export function recognizeHighlight(q) {
  if (!/^highlight\b/i.test(q.sourceType || '') && (q.sourceType || !/\bhighlight\b/i.test(q.prompt))) return null;
  if (q.options.length < 2 || new Set(q.options.map(o=>o.label)).size !== q.options.length || q.options.some(o=>!o.text.trim() || !/^[A-Z]$/.test(o.label)))
    return {reason:'Selectable findings could not be separated reliably. Preserve this question for manual setup.'};
  const text = q.sourceType+' '+q.prompt;
  const counts = [...text.matchAll(/\b(?:highlight|select|choose|which)\s+(?:(?:exactly|the)\s+)?(\d+|one|two|three|four|five|six)\b/ig)].map(m=>Number(m[1])||words[m[1].toLowerCase()]);
  if (new Set(counts).size > 1 || counts.some(n=>n<1 || n>q.options.length)) return {reason:'Highlight selection counts are missing choices or conflict. Compare the instructions with the source.'};
  const options=q.options.map(o=>({...o,text:o.text.replace(/^\[\s*\]\s*/,'').replace(/\s+Paper adaptation:\s*highlight the (?:\w+|\d+) complete findings, or record their letters\.\s*$/i,'').trim()}));
  if(options.some(o=>/^\[[xX✓✔]\]/.test(o.text)))return {reason:'Some findings appear pre-marked. Compare this question with the source.'};
  return {options,selectCount:counts[0]||0};
}
export function validHighlight(q,value) {
  return Array.isArray(value) && new Set(value).size===value.length && value.every(v=>q.options.some(o=>o.label===v)) && (!q.selectCount || value.length<=q.selectCount);
}
export function completeHighlight(q,value) {
  return validHighlight(q,value) && (q.selectCount?value.length===q.selectCount:value.length>0);
}
export function toggleHighlight(q,value,label) {
  const old=validHighlight(q,value)?value:[];
  if(!q.options.some(o=>o.label===label))return old;
  if(old.includes(label))return old.filter(v=>v!==label);
  return q.selectCount&&old.length>=q.selectCount?old:[...old,label];
}
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function highlightView(q,value=[]) {
  const selected=validHighlight(q,value)?value:[];
  return `<section class="highlight-response" aria-label="Highlight findings"><p class="helper">${selected.length}${q.selectCount?' of '+q.selectCount:''} selected. Select a finding to highlight it; select it again to remove the highlight.</p><div class="highlight-findings">${q.options.map(o=>`<button type="button" class="highlight-finding" data-action="highlight-finding" data-label="${esc(o.label)}" aria-pressed="${selected.includes(o.label)}"><span class="highlight-label">${esc(o.label)}.</span><span>${esc(o.text)}</span><span class="highlight-state" aria-hidden="true">${selected.includes(o.label)?'Selected':'Select'}</span></button>`).join('')}</div></section>`;
}
