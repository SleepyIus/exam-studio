const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Full selected text wraps below the native select so long source choices stay
// readable on narrow screens. No key or rationale is read in practice mode.
export function clozeGrid(q,value={},key=false){
 return `<div class="cloze-blanks">${q.groups.map((g,i)=>{
  const selected=value&&Object.hasOwn(value,g.id)&&Array.isArray(value[g.id])?value[g.id][0]:'',choice=g.choices.find(c=>c.id===selected);
  return `<div class="cloze-blank"><label for="cloze-${key?'key':'answer'}-${i}">${esc(g.prompt)}</label><select id="cloze-${key?'key':'answer'}-${i}" data-cloze-group="${esc(g.id)}" data-group-key="${key}"><option value="" ${!choice?'selected':''}>Choose an answer…</option>${g.choices.map(c=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.label)}. ${esc(c.text)}</option>`).join('')}</select>${choice?`<p class="cloze-selection">${esc(choice.label)}. ${esc(choice.text)}</p>`:''}</div>`;
 }).join('')}</div>`;
}
