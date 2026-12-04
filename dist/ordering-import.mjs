import {completeOrder} from './ordering.mjs';
const numberId = number => String(Number(number));
const orderedType = /^(?:ordered response|arrange (?:all |the )?steps)\b/i;
const orderedPrompt = /\bselected order of performance\b|\b(?:place|arrange)\b.{0,180}\b(?:in order|in (?:the |a )?(?:source-supported |correct )?order|in sequence|from earliest to latest)\b/i;
export function recognizeOrdering(q) {
  // Explicit choice/matrix/etc. labels take precedence over incidental prose.
  if (!(orderedType.test(q.sourceType || '') || !q.sourceType && orderedPrompt.test(q.prompt))) return null;
  if (q.options.length < 2 || new Set(q.options.map(o=>o.label)).size !== q.options.length ||
      q.options.some(o=>!o.text.trim() || !/^[A-Z]$/.test(o.label)))
    return {reason:'Ordering steps could not be separated reliably. Compare them with the source.'};
  if (/\b(?:select|choose|use)\s+(?:exactly\s+)?(?:\d+|one|two|three|four|five)\s+(?:of|steps?\b)/i.test(q.prompt))
    return {reason:'Selecting only some steps is not supported. Preserve this question for manual setup.'};
  return {options:q.options.map(o=>({...o,text:o.text.replace(/\s+Sequence:\s*[_\s>→-]+$/i,'').trim()}))};
}
export function readSequence(raw, options) {
  const text = String(raw || '').trim().replace(/\s*\([\w-]+\)$/,'').replace(/[.;]$/,'').replace(/^Ordered response\s*:?\s*/i,'').replace(/^(?:correct\s+)?(?:order|sequence)\s*:\s*/i,'');
  if (!/^[A-Z](?:\s*(?:->|→|>|-|,|\/)\s*[A-Z])+$/.test(text)) return null;
  const labels = text.match(/[A-Z]/g);
  return completeOrder(options, labels) ? labels : null;
}
// Explicit ranks can corroborate a sequence, or supply one when no compact key
// exists. "Correct" marks and the printed option order never establish ranks.
export function rankedSequence(text, options) {
  const ranks = [];
  const blocks = String(text || '').split(/\n(?=[A-Z]\s*[.·)]\s|\d+\.\s+[A-Z]\s*[-–])/);
  for (const block of blocks) {
    const normalized = block.replace(/\s+/g,' ').trim();
    const first = normalized.match(/^([A-Z])\s*[.·)]\s+(.*)$/);
    const ordinal = normalized.match(/^(\d+)\.\s+([A-Z])\s*[-–]/);
    if (first) {const rank = first[2].match(/(?:^|[-–—]\s*)Step\s+(\d+)\b/i);if(rank)ranks.push({label:first[1],rank:Number(rank[1])});}
    else if (ordinal) ranks.push({label:ordinal[2],rank:Number(ordinal[1])});
  }
  if (!ranks.length) return undefined;
  ranks.sort((a,b)=>a.rank-b.rank);
  return ranks.length === options.length && ranks.every((r,i)=>r.rank===i+1) && completeOrder(options,ranks.map(r=>r.label)) ? ranks.map(r=>r.label) : null;
}
export function applyOrderingKeys(questions, key) {
  const candidates = questions.filter(q=>q.type==='ordering' && (!key.documentId || q.documentId===key.documentId));
  const evidence = new Map(candidates.map(q=>[q,[]]));
  const match = (n, section) => {
    const qs = candidates.filter(q=>numberId(q.number)===numberId(n) && (!section || q.sectionId===section));
    if(qs.length>1)for(const q of qs)evidence.get(q).push(null);
    return qs.length===1?qs[0]:null;
  };
  const add = (q, raw) => {if(q)evidence.get(q).push(readSequence(raw,q.options));};
  let active = null, inRationale = false;
  for(const line of key.groupLines || []) {
    const text = line.text.trim();
    if (/^(?:answer key|quick key)/i.test(text)) {active=null;inRationale=false;continue;}
    if (/^rationales/i.test(text)) {active=null;inRationale=true;continue;}
    if (/^(?:source (?:registry|locator|map)|references|appendix)/i.test(text)) {active=null;continue;}
    let m = text.match(/^(?:Question|Q|Review)\s*(\d+)\s*[|:]\s*(.*)$/i);
    if(m){active=match(m[1],line.sectionId);inRationale=true;continue;}
    m = text.match(/^(\d+)\s*\/\s*[^•·]+[•·]\s*(.+)$/);
    if(m){active=match(m[1],line.sectionId);inRationale=true;add(active,m[2]);continue;}
    m = text.match(/^(?:Question\s+|Q\s*)?(\d+)[.)]?\s*(?:[-–—]\s*)?(?:Correct\s+)?(?:answer|response|sequence|order)\s*:\s*(.+)$/i);
    if(m){active=match(m[1],line.sectionId);inRationale=true;add(active,m[2]);continue;}
    m = text.match(/^(?:Correct\s+)?(?:answer|response|sequence|order)\s*:\s*(.+)$/i);
    if(m){add(active,m[1]);continue;}
    m = text.match(/^(\d+)[.)]?\s+(.+)$/);
    // Ranked rationale lines belong to the active explanation, not question IDs.
    if(m && active && /^\d+\.\s+[A-Z]\s*[-–]\s+\S/.test(text)) continue;
    if(m && (!inRationale || /\s*\([\w-]+\)$/.test(m[2]))) {active=match(m[1],line.sectionId);add(active,m[2]);if(/\s*\([\w-]+\)$/.test(m[2]))inRationale=true;}
  }
  for(const entry of key.entries.values()) {
    const q=match(entry.number,entry.sectionId);if(!q)continue;
    if(entry.rationale)q.rationale=entry.rationale;
    const ranked=rankedSequence(entry.rationale,q.options);
    if(ranked!==undefined)evidence.get(q).push(ranked);
    // Raw lines are authoritative for conflicts. Keep support for callers that
    // provide parsed entries without their original lines.
    if(!key.groupLines?.length){if(entry.conflict)evidence.get(q).push(null);else if(entry.unreadable)add(q,entry.unreadable);else if(entry.answer)evidence.get(q).push(completeOrder(q.options,entry.answer)?entry.answer:null);}
  }
  for(const q of candidates){
    const found=evidence.get(q);if(!found.length)continue;
    q.answer=[];q.keyConfirmed=false;q.reviewed=false;q.keyStatus='supplied-unreadable';
    q.issues=q.issues.filter(s=>!s.startsWith('Ordered answer keys'));
    if(found.every(Boolean)&&new Set(found.map(v=>JSON.stringify(v))).size===1){q.answer=[...found[0]];q.keyStatus='candidate';}
    else q.issues.push('Ordered answer keys are incomplete, conflicting or ambiguous. Keep this question ungraded until corrected.');
  }
}
