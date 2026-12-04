import test from 'node:test';
import assert from 'node:assert/strict';
import {validResponseGroups, validGroupedResponse, completeGroupedResponse, scoreGroupedResponse} from '../dist/response-groups.mjs';

const choices = () => ['Blue', 'Green', 'Red'].map((text, index) => ({id: String(index), label: 'ABC'[index], text}));
const linked = () => [
  {id: 'first', prompt: 'Choose the first label.', mode: 'single', choices: choices()},
  {id: 'second', prompt: 'Choose the second label.', mode: 'single', choices: choices()},
];
const bowTie = () => [
  {id: 'left', prompt: 'Choose two labels for the left bank.', mode: 'selectN', selectCount: 2, choices: choices()},
  {id: 'center', prompt: 'Choose one center label.', mode: 'single', choices: choices()},
  {id: 'right', prompt: 'Choose two labels for the right bank.', mode: 'selectN', selectCount: 2, choices: choices()},
];

test('repeated source letters and IDs are independent between decision groups', () => {
  const groups = linked(), key = {first: ['0'], second: ['1']};
  assert.equal(validResponseGroups(groups), true);
  assert.equal(scoreGroupedResponse(groups, key, {first: ['0'], second: ['1']}), 'correct');
  assert.equal(scoreGroupedResponse(groups, key, {first: ['1'], second: ['0']}), 'incorrect');
});

test('partial selections can be saved without marking the whole question answered', () => {
  const groups = linked();
  for (const response of [{}, {first: []}, {first: ['0']}, {first: ['0'], second: []}]) {
    assert.equal(validGroupedResponse(groups, response), true);
    assert.equal(completeGroupedResponse(groups, response), false);
    assert.equal(scoreGroupedResponse(groups, {first: ['0'], second: ['1']}, response), 'unanswered');
  }
});

test('every bow-tie bank must meet its own count and exact key', () => {
  const groups = bowTie(), key = {left: ['0', '1'], center: ['2'], right: ['1', '2']};
  assert.equal(scoreGroupedResponse(groups, key, {left: ['1', '0'], center: ['2'], right: ['2', '1']}), 'correct');
  assert.equal(scoreGroupedResponse(groups, key, {...key, right: ['0', '2']}), 'incorrect');
  assert.equal(scoreGroupedResponse(groups, key, {...key, left: ['0']}), 'unanswered');
  assert.equal(validGroupedResponse(groups, {...key, left: ['0', '1', '2']}), false);
});

test('multiple-response groups accept variable counts but require every selected key', () => {
  const groups = linked(); groups[1].mode = 'multiple';
  const key = {first: ['0'], second: ['0', '2']};
  assert.equal(completeGroupedResponse(groups, {first: ['0'], second: ['0']}), true);
  assert.equal(scoreGroupedResponse(groups, key, {first: ['0'], second: ['0']}), 'incorrect');
  assert.equal(scoreGroupedResponse(groups, key, {first: ['0'], second: ['2', '0']}), 'correct');
});

test('missing, partial, invalid and wrong-count keys never generate a grade', () => {
  const groups = linked(), response = {first: ['0'], second: ['1']};
  for (const key of [undefined, null, {}, {first: ['0']}, {first: ['0'], second: []},
    {first: ['0'], second: ['missing']}, {first: ['0', '1'], second: ['1']},
    {first: ['0'], second: ['1'], unknown: ['0']}]) {
    assert.equal(scoreGroupedResponse(groups, key, response), 'ungraded');
  }
});

test('choice references cannot leak into a different response bank', () => {
  const groups = linked(); groups[1].choices = groups[1].choices.map(c => ({...c, id: 'second-' + c.id}));
  assert.equal(validGroupedResponse(groups, {first: ['second-0']}), false);
  assert.equal(validGroupedResponse(groups, {second: ['0']}), false);
  assert.equal(validGroupedResponse(groups, {second: ['second-0']}), true);
});

test('unknown, repeated and excessive selections are rejected', () => {
  for (const response of [null, [], {unknown: ['0']}, {first: '0'}, {first: ['0', '0']},
    {first: ['0', '1']}, {first: ['missing']}, {first: [0]}]) {
    assert.equal(validGroupedResponse(linked(), response), false);
  }
});

test('inherited choices cannot satisfy a missing group', () => {
  const response = Object.create({second: ['1']}); response.first = ['0'];
  assert.equal(completeGroupedResponse(linked(), response), false);
});

test('missing definitions and sparse groups or choices are rejected', () => {
  const missingGroup = linked(); delete missingGroup[1];
  const missingChoice = linked(); delete missingChoice[0].choices[1];
  for (const groups of [undefined, null, [], [null, null], missingGroup, missingChoice]) {
    assert.equal(validResponseGroups(groups), false);
    assert.equal(validGroupedResponse(groups, {}), false);
  }
});

for (const [name, damage] of [
  ['duplicate group identity', groups => {groups[1].id = groups[0].id;}],
  ['duplicate choice identity', groups => {groups[0].choices[1].id = '0';}],
  ['duplicate printed label within one bank', groups => {groups[0].choices[1].label = 'A';}],
  ['empty group instructions', groups => {groups[0].prompt = ' ';}],
  ['empty option', groups => {groups[0].choices[0].text = '';}],
  ['unsafe identity', groups => {groups[0].id = '__proto__';}],
  ['unknown mode', groups => {groups[0].mode = 'conditional';}],
  ['invalid selection count', groups => {groups[0].mode = 'selectN'; groups[0].selectCount = 4;}],
]) test(`invalid group definition is not gradable: ${name}`, () => {
  const groups = linked(); damage(groups);
  assert.equal(validResponseGroups(groups), false);
  assert.equal(scoreGroupedResponse(groups, {}, {}), 'ungraded');
});

test('grading is independent of presentation order and does not change source data', () => {
  const groups = bowTie(), key = {left: ['0', '1'], center: ['2'], right: ['1', '2']};
  const response = structuredClone(key), before = JSON.stringify({groups, key, response});
  const displayed = groups.toReversed().map(g => ({...g, choices: g.choices.toReversed()}));
  assert.equal(scoreGroupedResponse(displayed, key, response), 'correct');
  assert.equal(JSON.stringify({groups, key, response}), before);
});

test('group definitions and partial responses survive a plain JSON round trip', () => {
  const saved = JSON.parse(JSON.stringify({groups: bowTie(), response: {left: ['1'], center: ['2']}}));
  assert.equal(validGroupedResponse(saved.groups, saved.response), true);
  assert.equal(completeGroupedResponse(saved.groups, saved.response), false);
});
