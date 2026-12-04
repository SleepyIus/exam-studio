// Linked decisions, bow-ties and cloze retain choice identities within each group.
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const safeId = value => typeof value === 'string' && value.length > 0 && value.length <= 100 &&
  !['__proto__', 'constructor', 'prototype'].includes(value);
const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 10000;

export function validGroupData(groups) {
  if (!Array.isArray(groups) || groups.length < 1 || groups.length > 20) return false;
  if (new Set(groups.map(group => group?.id)).size !== groups.length) return false;
  return [...groups].every(group => {
    if (!record(group) || !safeId(group.id) || typeof group.prompt !== 'string' || group.prompt.length > 10000 ||
        !['single', 'multiple', 'selectN'].includes(group.mode) ||
        !Array.isArray(group.choices) || group.choices.length < 2 || group.choices.length > 26) return false;
    if (group.mode === 'selectN' && (!Number.isInteger(group.selectCount) ||
        group.selectCount < 1 || group.selectCount > group.choices.length)) return false;
    return new Set(group.choices.map(choice => choice?.id)).size === group.choices.length &&
      new Set(group.choices.map(choice => choice?.label)).size === group.choices.length &&
      [...group.choices].every(choice => record(choice) && safeId(choice.id) &&
        typeof choice.label === 'string' && choice.label.length <= 100 && typeof choice.text === 'string' && choice.text.length <= 10000);
  });
}

export const isGrouped = q => ['linked','bowtie','cloze'].includes(q?.type);
export function validResponseGroups(groups) {
  return validGroupData(groups) && groups.every(g => text(g.prompt) && g.choices.every(c => text(c.label) && text(c.text)));
}
export function groupIssues(q) {
  if (!validResponseGroups(q.groups)) return ['Complete every response group, its instructions, choices and selection limit.'];
  if (q.type === 'linked' && q.groups.length < 2) return ['Linked decisions require at least two response groups.'];
  if (q.type === 'cloze' && q.groups.some(g => g.mode !== 'single')) return ['Each cloze blank requires one choice.'];
  if (q.type === 'bowtie' && q.groups.length !== 3) return ['A bow-tie requires three response groups.'];
  if (!validGroupedResponse(q.groups, q.groupKey || {})) return ['Response-group key references or selection counts are invalid.'];
  if (Object.values(q.groupKey || {}).some(v => v.length) && !completeGroupedResponse(q.groups, q.groupKey)) return ['Complete the key for every response group, or clear it to leave this question ungraded.'];
  return [];
}
export function blankGroups(type = 'linked') {
  return Array.from({length:type === 'bowtie' ? 3 : type === 'cloze' ? 1 : 2}, (_, i) => ({id:crypto.randomUUID(), prompt:(type === 'cloze' ? 'Blank ' : 'Response group ')+(i+1), mode:'single', choices:['A','B'].map(label => ({id:crypto.randomUUID(),label,text:''}))}));
}
export function selectionLimit(group) {
  return group.mode === 'single' ? 1 : group.mode === 'selectN' ? group.selectCount : group.choices.length;
}

// Partial responses are valid for saving; completion is a separate check.
export function validGroupedResponse(groups, response) {
  if (!validGroupData(groups) || !record(response)) return false;
  return Object.entries(response).every(([groupId, selected]) => {
    const group = groups.find(candidate => candidate.id === groupId);
    return !!group && Array.isArray(selected) && selected.length <= selectionLimit(group) &&
      new Set(selected).size === selected.length &&
      selected.every(id => typeof id === 'string' && group.choices.some(choice => choice.id === id));
  });
}

export function completeGroupedResponse(groups, response) {
  return validResponseGroups(groups) && validGroupedResponse(groups, response) && groups.every(group => {
    const count = Object.hasOwn(response, group.id) ? response[group.id].length : 0;
    return group.mode === 'multiple' ? count > 0 : count === selectionLimit(group);
  });
}

// Match the existing one-point, all-or-nothing practice policy. No clinical
// answer inference or official ATI partial-credit scoring is performed here.
// Confirmation and the Unverified label remain the calling workflow's job.
export function scoreGroupedResponse(groups, key, response) {
  if (!completeGroupedResponse(groups, key)) return 'ungraded';
  if (!completeGroupedResponse(groups, response)) return 'unanswered';
  return groups.every(group => key[group.id].length === response[group.id].length &&
    key[group.id].every(id => response[group.id].includes(id))) ? 'correct' : 'incorrect';
}
