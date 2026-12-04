// Shuffle presentation only. Original labels and row IDs remain the scoring identities.
const choiceTypes = new Set(['single', 'multiple', 'selectN']);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const owns = (value, key) => record(value) && Object.hasOwn(value, key);
const normalize = text => String(text || '').trim().toLowerCase().replace(/[.!]$/u, '');
const scales = [
  ['yes', 'no'], ['true', 'false'],
  ['never', 'rarely', 'sometimes', 'often', 'always'],
  ['strongly disagree', 'disagree', 'neutral', 'agree', 'strongly agree'],
  ['none', 'mild', 'moderate', 'severe'], ['low', 'medium', 'high'],
  ['poor', 'fair', 'good', 'excellent'], ['decreased', 'normal', 'increased']
];
function dependencyReason(text) {
  if (/\b(?:all|none|both|neither|any)\s+of\s+(?:the\s+)?(?:above|below|preceding|following)\b/i.test(text)) return 'A choice refers to other choices by position.';
  if (/\b(?:both|either|neither)\s+[A-Z0-9]\s*(?:,|and|or|&)\s*[A-Z0-9]\b/i.test(text) || /^\s*[A-Z0-9]\s*(?:and|or|&)\s*[A-Z0-9](?:\s+only)?[.!]?\s*$/i.test(text)) return 'Choices refer to other choice labels.';
  if ([...text.matchAll(/\b(?:option|choice|answer|response)s?\s+([a-z]|\d+)(?=[\s,.;:)/-]|$)/gi)].some(m => m[1] !== 'a') || /\b[a-z]\s+(?:and|or|&)\s+[a-z]\b/i.test(text)) return 'The wording refers to a choice label.';
  if (/\b(?:first|second|third|fourth|last|previous|next|preceding|following|above|below)\s+(?:option|choice|answer|response|row)s?\b/i.test(text)) return 'The wording depends on position or sequence.';
  return '';
}
function questionContext(q, exam) {
  return [q.prompt, q.context, exam?.instructions, ...(exam?.contexts || []).filter(c => q.contextIds?.includes(c.id)).map(c => c.text)].filter(Boolean).join('\n');
}
export function choiceShuffleBlock(q, exam) {
  if (!choiceTypes.has(q.type)) return 'This question does not have a choice list.';
  if (q.keepOptionOrder === true) return 'Marked to keep its original choice order.';
  if (q.options.length < 2) return 'Fewer than two choices.';
  if (q.exhibits?.length || q.exhibitPage) return 'Attached exhibits may refer to original choice labels.';
  for (const text of [questionContext(q, exam), ...q.options.map(o => o.text)]) {
    const reason = dependencyReason(text);
    if (reason) return reason;
  }
  const texts = q.options.map(o => normalize(o.text));
  if (scales.some(scale => texts.every(t => scale.includes(t))) || texts.every(t => /^\d+(?:\.\d+)?\s*(?:[-–—]|to)\s*\d+(?:\.\d+)?(?:\s+\S.*)?$/.test(t))) return 'Choices form a scale or a list of ranges.';
  return '';
}
export function matrixShuffleBlock(q, exam) {
  if (q.type !== 'matrix') return 'This question is not a matrix.';
  if (!q.matrixRowsIndependent) return 'Rows have not been confirmed independent during review.';
  if (q.matrix.rows.length < 2) return 'Fewer than two rows.';
  const text = [questionContext(q, exam), ...q.matrix.rows.map(r => r.text)].join('\n');
  return dependencyReason(text) || (/\b(?:chronological|sequential|in sequence|in order|previous row|next row)\b/i.test(text) ? 'Rows may describe a sequence or depend on one another.' : '');
}
export function shufflePlan(exam, settings = {}) {
  const choices = [], matrices = [], fixed = [];
  for (const q of exam.questions) {
    if (choiceTypes.has(q.type)) {
      const reason = choiceShuffleBlock(q, exam);
      if (settings.choices && !reason) choices.push(q);
      else if (reason) fixed.push({question:q, reason});
    } else if (q.type === 'matrix') {
      const reason = matrixShuffleBlock(q, exam);
      if (settings.matrixRows && !reason) matrices.push(q);
      else if (reason) fixed.push({question:q, reason});
    }
  }
  return {choices, matrices, fixed, unchanged:exam.questions.length - choices.length - matrices.length};
}
// Fisher–Yates permits the original order by chance; it never forces a biased rotation.
function shuffled(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function createAttempt(exam, settings = {}, random = Math.random, now = Date.now()) {
  const shuffle = {version:1, choices:settings.choices === true, matrixRows:settings.matrixRows === true};
  const plan = shufflePlan(exam, shuffle);
  return {answers:{}, flags:[], position:0, startedAt:now, shuffle,
    choiceOrder:Object.fromEntries(plan.choices.map(q => [q.id, shuffled(q.options.map(o => o.label), random)])),
    matrixRowOrder:Object.fromEntries(plan.matrices.map(q => [q.id, shuffled(q.matrix.rows.map(r => r.id), random)]))};
}
export function hasChoiceOrder(q, attempt) { return owns(attempt?.choiceOrder, q.id); }
export function displayChoices(q, attempt) {
  if (!hasChoiceOrder(q, attempt)) return q.options.map(o => ({...o, displayLabel:o.label}));
  return attempt.choiceOrder[q.id].map((label, index) => ({...q.options.find(o => o.label === label), displayLabel:String.fromCharCode(65 + index)}));
}
export function displayMatrixRows(q, attempt) {
  return owns(attempt?.matrixRowOrder, q.id) ? attempt.matrixRowOrder[q.id].map(id => q.matrix.rows.find(r => r.id === id)) : q.matrix.rows;
}
export function sourceLabelMap(q, attempt) {
  return displayChoices(q, attempt).map(o => `source ${o.label} = attempt ${o.displayLabel}`).join('; ');
}
export function attemptQuestions(exam,attempt=exam.attempt) {
  return attempt?.questionIds?attempt.questionIds.map(id=>exam.questions.find(q=>q.id===id)):exam.questions;
}
export function validateAttemptOrder(exam, attempt) {
  if(attempt.questionIds!==undefined){
    const ids=attempt.questionIds,indexes=Array.isArray(ids)?ids.map(id=>exam.questions.findIndex(q=>q.id===id)):[];
    if(attempt.practiceVersion!==1||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||indexes.some((n,i)=>n<0||(i&&n<=indexes[i-1])))throw Error('Invalid saved attempt selection in backup.');
    exam={...exam,questions:attemptQuestions(exam,attempt)};
  }else if(attempt.practiceVersion!==undefined)throw Error('Missing saved attempt selection in backup.');
  const maps = ['choiceOrder', 'matrixRowOrder'];
  if (attempt.shuffle === undefined && maps.every(key => attempt[key] === undefined)) return; // Existing attempts keep source order.
  const s = attempt.shuffle;
  if (!record(s) || s.version !== 1 || typeof s.choices !== 'boolean' || typeof s.matrixRows !== 'boolean' || maps.some(key => !record(attempt[key]))) throw Error('Invalid saved shuffle settings in backup.');
  const plan = shufflePlan(exam, s);
  for (const [key, expected, values] of [['choiceOrder', plan.choices, q => q.options.map(o => o.label)], ['matrixRowOrder', plan.matrices, q => q.matrix.rows.map(r => r.id)]]) {
    const map = attempt[key];
    if (Object.keys(map).length !== expected.length) throw Error('Incomplete or unexpected saved shuffle order in backup.');
    for (const q of expected) {
      const order = owns(map, q.id) ? map[q.id] : null, original = values(q);
      if (!Array.isArray(order) || order.length !== original.length || new Set(order).size !== original.length || order.some(id => typeof id !== 'string' || !original.includes(id))) throw Error('Invalid saved shuffle order in backup.');
    }
  }
}
