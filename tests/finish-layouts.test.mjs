import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseExam} from '../dist/parser.mjs';import {practiceSummary,scoreExam,validateBackup} from '../dist/core.mjs';
import {createAttempt} from '../dist/shuffle.mjs';import {toBackup} from '../dist/storage.mjs';
import {extractionRecord} from '../dist/pdf-geometry.mjs';
const exam=()=>{const pages=JSON.parse(fs.readFileSync(new URL('../fixtures/finish-layouts.json',import.meta.url)));return {id:'finish',title:'Final interaction regression',...parseExam(pages),extraction:extractionRecord(pages)};};
test('real PDF extraction recognizes new controls and preserves negative cases',()=>{
 const e=exam();assert.deepEqual(e.questions.map(q=>q.type),['highlight','highlight','unsupported','matrix','matrix','matrix','unsupported','bowtie','fields','fields','fields']);const s=practiceSummary(e);assert.equal(s.available.length,9);assert.equal(s.supplied,8);assert.equal(s.blocked.length,2);
 assert.deepEqual(e.questions[0].options.map(o=>o.text),['Blue','Triangle','Red']);assert.equal(e.questions[1].selectCount,0);assert.equal(e.questions[3].matrix.mode,'multiple');assert.deepEqual(e.questions[3].matrix.columns.map(c=>c.text),['A. First wrapped heading','B. Second heading']);
 assert.match(e.questions[3].prompt,/Select columns for the blue and green items/);assert.match(e.questions[5].prompt,/Choose the matching category/);
 assert.deepEqual(e.questions[4].matrix.key,{r1:['c1'],r2:['c2']});assert.deepEqual(e.questions[5].matrix.key,{});assert.deepEqual(e.questions[5].matrix.rows.map(r=>r.text),['1. First item','2. Second item']);
});
test('source keys associate exact unlettered choices and all entry fields',()=>{
 const e=exam();assert.deepEqual(e.questions[7].groupKey,{g1:['choice1'],g2:['choice1','choice2'],g3:['choice1','choice2']});assert.match(e.questions[7].rationale,/^Why:/);assert.equal(e.questions[7].keySourcePage,7);assert.equal(e.questions[8].keySourcePage,6);assert.equal(e.questions[10].keySourcePage,6);assert.doesNotMatch(e.questions[7].rationale,/appendix/);assert.deepEqual(e.questions[8].fieldKey,{G:'3',T:'1',P:'1',A:'1',L:'2'});assert.deepEqual(e.questions[9].fieldKey,{date:'07/27/2027'});assert.deepEqual(e.questions[10].fieldKey,{frequency:'3.5',duration:'70'});
});
test('mixed new controls score only supplied keys and round-trip a saved attempt',()=>{
 const e=exam(),s=practiceSummary(e);e.attempt={...createAttempt({...e,questions:s.available}),gradingMode:'supplied',practiceVersion:1};e.attempt.questionIds=s.available.map(q=>q.id);
 e.attempt.answers=Object.fromEntries(s.available.map(q=>[q.id,q.fieldKey||q.groupKey||q.matrix?.key||q.answer]));const score=scoreExam(e,e.attempt.answers);assert.equal(score.correct,8);assert.equal(score.graded,8);assert.equal(score.ungraded,1);assert.equal(score.unverified,8);validateBackup(JSON.parse(JSON.stringify(toBackup([e]))));
});
