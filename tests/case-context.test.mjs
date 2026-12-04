import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseExam} from '../dist/parser.mjs';

const page = lines => ({
  width: 612,
  height: 792,
  items: lines.map((line, i) => ({
    x: 44, y: 110 + i * 24, w: 360, h: 11,
    ...(typeof line === 'string' ? {text: line} : line),
  })),
});
const question = number => [
  `Question ${number} | Choose one`, 'Choose the blue label.', 'A. Blue', 'B. Green',
];
const footer = (stage, number) => [
  {text: `Unfolding case • ${stage}`, x: 44, y: 764, w: 180, h: 8.5, sourceIds: ['footer']},
  {text: String(number), x: 566, y: 764, w: 10, h: 8.5},
];

for (const stage of ['Recognize cues', 'Analyze cues', 'Prioritize hypotheses', 'Generate solutions', 'Take action', 'Evaluate outcomes']) {
  test(`changing case footer does not become context: ${stage}`, () => {
    const result = parseExam([
      page([...question(1), ...footer(stage, 1)]),
      page(question(2)),
    ]);
    assert.deepEqual(result.questions.map(q => q.context), ['', '']);
    assert.deepEqual(result.questions.map(q => q.options.at(-1).text), ['Green', 'Green']);
    const kept = result.coverage.find(line => line.text === `Unfolding case • ${stage}`);
    assert.equal(kept.role, 'furniture');
    assert.equal(kept.questionId, null);
    assert.deepEqual(kept.sourceIds, ['footer']);
  });
}

test('the same stage wording in a body heading still introduces real context', () => {
  const result = parseExam([page([
    'Unfolding case • Recognize cues', 'The first observation is blue.', ...question(1),
  ])]);
  assert.match(result.questions[0].context, /The first observation is blue/);
});

test('a full-size case heading near a page break is not discarded as a footer', () => {
  const result = parseExam([
    page([...question(1), {text: 'Unfolding case • Analyze cues', y: 760, h: 14}]),
    page(['A new observation is green.', ...question(2)]),
  ]);
  assert.match(result.questions[1].context, /A new observation is green/);
});

test('footers do not reset a printed case range or leak a later update backward', () => {
  const result = parseExam([
    page(['Unfolding case | Q1-Q3', 'The first observation is blue.', ...question(1), ...footer('Recognize cues', 1)]),
    page([...question(2), ...footer('Analyze cues', 2)]),
    page(['Chart update 2', 'The later observation is green.', ...question(3), ...footer('Evaluate outcomes', 3)]),
    page(question(4)),
  ]);
  assert.equal(result.questions[0].context, result.questions[1].context);
  assert.doesNotMatch(result.questions[0].context, /later observation/);
  assert.match(result.questions[2].context, /later observation/);
  assert.equal(result.questions[3].context, '');
});

test('a small stage label without page-number evidence stays available for review', () => {
  const result = parseExam([
    page([...question(1), footer('Analyze cues', 1)[0]]),
    page(['The next observation is green.', ...question(2)]),
  ]);
  assert.match(result.questions[1].context, /The next observation is green/);
});

test('complete PDF preserves true case scope, choices, keys and rationales', () => {
  const pages = JSON.parse(readFileSync(new URL('../fixtures/case-context.json', import.meta.url)));
  const result = parseExam(pages);
  assert.equal(result.questions.length, 4);
  assert.deepEqual(result.questions.map(q => q.prompt), [
    'Choose the green label.', 'Choose the first observation.',
    'Choose the later observation.', 'Choose the blue label independently.',
  ]);
  assert.deepEqual(result.questions.map(q => q.answer), [['B'], ['A'], ['B'], ['A']]);
  assert.equal(result.questions[0].context, result.questions[1].context);
  assert.match(result.questions[0].context, /The first observation is blue/);
  assert.doesNotMatch(result.questions[0].context, /later observation/);
  assert.match(result.questions[2].context, /The later observation is green/);
  assert.equal(result.questions[3].context, '');
  assert.ok(result.questions.every(q => !q.keyConfirmed && q.options.at(-1).text === 'Green'));
  assert.deepEqual(result.questions.map(q => q.rationale), [
    'Green is requested.', 'The first observation is blue.',
    'The later observation is green.', 'Blue is requested independently.',
  ]);
  assert.equal(result.coverage.filter(line => line.reason.includes('Case-stage footer')).length, 6);
});
