import {validOrder} from './ordering.mjs';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function orderingView(q, value = [], key = false) {
  const order = validOrder(q.options, value) ? value : [];
  const control = (action, label, text, disabled = false) => `<button type="button" class="btn secondary small" data-action="sequence-${action}" data-label="${esc(label)}" data-sequence-key="${key}" aria-label="${esc(text+' step '+label)}" ${disabled?'disabled':''}>${text}</button>`;
  const stepText = label => `${esc(label)}. ${esc(q.options.find(o => o.label === label).text)}`;
  const available = q.options.filter(o => !order.includes(o.label));
  return `<section class="ordering-response" aria-label="${key?'Supplied sequence':'Build your sequence'}"><h3>${key?'Supplied sequence':'Your sequence'}</h3><p class="helper">${order.length} of ${q.options.length} steps placed. Add each step in order; use Move up or Move down to adjust it.</p>${order.length?`<ol class="sequence-list">${order.map((label,i)=>`<li><div class="sequence-step"><span class="sequence-text">${stepText(label)}</span><div class="sequence-actions">${control('up',label,'Move up',i===0)}${control('down',label,'Move down',i===order.length-1)}${control('remove',label,'Remove')}</div></div></li>`).join('')}</ol>`:'<p>No steps placed yet.</p>'}<h4>Available steps</h4>${available.length?`<ul class="sequence-bank">${available.map(o=>`<li><span class="sequence-text">${stepText(o.label)}</span>${control('add',o.label,'Add')}</li>`).join('')}</ul>`:'<p>All steps are in your sequence.</p>'}</section>`;
}
