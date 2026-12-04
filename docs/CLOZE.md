# Cloze and drop-down questions

Completed locally December 4, 2026, parser version 9. Publication remains on hold.

## Interaction and data

The `cloze` type reuses response groups: 1–20 blanks, each with a stable ID, a label or full statement, `mode: "single"`, and 2–26 choices. `groupKey` maps each blank ID to one choice ID. The optional authoring JSON uses the same structure with `key` instead of `groupKey`; see `fixtures/cloze.exam.json`.

The source question appears above labeled native drop-downs, one per blank. Numbered markers and statement text remain intact. Choices start unselected; the full selected text wraps below the control on narrow screens. Controls work in Native and ATI themes. This version does not replace markers with inline controls inside the original sentence.

Partial responses save and resume. A question counts as answered only when every blank has one valid choice; one point requires every blank to match the key. Missing or conflicting keys stay ungraded. Unchecked supplied keys remain unverified. Blank and choice order are fixed even when other choices are shuffled. Existing previous-question settings apply.

Optional editing can change blank statements/choices, add or remove blanks, and edit keys after explicitly revealing answers. Shared group validation, attempt handling, backups and result text avoid a second scoring implementation. Existing saved exams and edits are never silently rebuilt.

## Recognition and key handling

`cloze-import.mjs` requires cloze/drop-down evidence, numbered Blank headings, distinct lettered choices in each bank, and an explicit single-selection rule. It handles vertical banks, wrapped statements/choices and unambiguous same-page horizontal banks using source geometry. Numbered stem markers must match their banks. Missing banks, duplicate labels, crossing horizontal text or multi-page horizontal banks remain unresolved. A bare cloze label alone does not establish a selection rule.

The existing grouped-key reader handles positional, numbered and named-blank keys. One-blank quick keys are checked against detailed keys; conflicts remain ungraded. Attached keys retain document and section boundaries and preserve unrelated keys. The parser uses only supplied text and rules; it does not infer clinical meaning or answers.

## Verification and remaining limits

- 377 automated tests pass, including 19 cloze regressions. `tests/make_cloze_fixture.py` generates a six-page nonclinical PDF with one/two blanks, statement banks, horizontal banks, missing banks, missing keys and conflicting keys. All six pages were rendered and inspected.
- Fresh PDF.js extraction of all 76 original PDFs (2,759 pages) retains 3,863 records, with 3,730 playable and 133 unresolved. All 65 cloze records become playable with supplied keys. Compared semantic fields of the previous 3,665 playable records are unchanged.
- Independent PyMuPDF source checks match all 65 stems, 130 blank banks, 398 choices and 65 keys after whitespace/Unicode normalization. Existing supporting context is unchanged. Rationale presence was checked; this iteration does not independently certify all rationale/exhibit text or clinical correctness.
- Actual browser tests cover the synthetic PDF and three complete originals from different blank layouts, including selection, save/reload/resume and submission. Synthetic results are 5/5 unverified, two ungraded and one explicitly excluded record. Each real-file test answers its target cloze correctly and leaves other items unanswered, producing 1/38, 1/38 and 1/33 unverified scores.
- Browser exports match the three engine outputs and original PDF bytes. Four-exam backup restoration preserves questions, extraction, coverage, PDF bytes, histories, attempts and an edited choice/confirmed key exactly. The optional JSON fixture passes import, keyboard selection and forward-only practice. No captured browser console errors; mobile page width equals scroll width at 390 CSS pixels. The first backup-download tool call stalled; the retry and subsequent restore/export checks passed.

The all-76 check is fresh engine extraction, not 76 new UI attempts in this iteration. Three real source pages were rendered for visual comparison. Other layouts remain unproven. Scans, arbitrary unlabelled blanks, ambiguous horizontal banks, ordering, highlighting and official ATI partial-credit scoring remain outside this change. The 133 unresolved records include 55 highlighting, 43 ordering, 31 matrices, three compound/date entries and one unlettered bow-tie.

Private evidence lives in `samples/evaluation/cloze-01/` and `work/cloze/`; real exams remain excluded from source publication. No new runtime dependency or external service was added.
