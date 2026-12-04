# Ordered-response questions

Completed locally December 4, 2026, parser version 10. Publication remains on hold.

## Interaction and data

The `ordering` type uses 2–26 distinct lettered `options`. Its `answer` is an ordered array of option labels, each appearing exactly once. Structured authoring JSON uses `choices` and `key`; see `fixtures/ordering.exam.json`. A key may be absent. Subset ordering, ties and multiple accepted sequences are not supported.

The response starts empty. Add a step from the available bank, use Move up/Move down to adjust its position, or Remove to return it to the bank. Buttons support keyboard and touch input in Native and ATI themes; this version does not implement dragging. The bank keeps source order and is excluded from choice shuffling. No printed order is automatically submitted as a response.

Partial sequences save and resume, but a question counts as answered only when every step appears once. One point requires the entire sequence to match the supplied key in order. Invalid, missing and conflicting keys remain ungraded; unchecked keys produce an unverified score. Results show the chosen and supplied sequences in their actual order. Previous-question settings apply. Backups reject duplicate or unknown response labels.

The optional editor uses the same sequence controls for a supplied key only after answers are explicitly revealed. Existing editing/undo behavior applies. Choice edits do not invent a key. Existing saved exams and edits are never silently rebuilt.

## Recognition and key handling

`ordering-import.mjs` recognizes explicit ordered-response/arrange-steps labels, or bounded ordering instructions on an otherwise untyped question. Explicit competing question types take precedence over incidental words such as “order.” Distinct lettered steps are required. Requests to select only some steps remain unsupported. A trailing printed blank `Sequence: ___ -> ___` is removed from the last step, with original extracted text preserved in source coverage.

Complete compact sequences separated by arrows, hyphens, commas or slashes can supply a key. Explicit unique consecutive ranks can supply or corroborate a sequence. Every step must be present once. Quick and detailed keys are compared in order: the same labels in a different order conflict. “Correct” marks, option position and clinical prose never establish ranks. Nested rationale numbering cannot become a global quick key. Document and section scopes remain intact when a key is attached.

The parser also handles a consecutive numbered question following a fully separated word/slash-labelled ordered-response bank, and keeps arrow-sequence quick keys out of rationale text. These repairs are covered by synthetic regressions. Other wording, unlettered steps, wrapped compact keys and ambiguous layouts are not claimed as reliable automatic recognition.

## Verification and limits

- **398 automated tests pass**, including 21 ordering tests covering recognition, text/key fidelity, ambiguity, positional scoring, partial responses, shuffle exclusion, backup validation and optional structured import.
- `tests/make_ordering_fixture.py` produces a seven-page nonclinical PDF with 10 records. All pages were rendered and visually inspected. Browser practice retains nine usable records and explicitly excludes the subset-ordering item; five valid keys score 5/5 unverified and four missing/conflicting/incomplete keys stay ungraded.
- Fresh PDF.js extraction across all 76 complete originals (2,759 pages) retains 3,863 records, with 3,773 playable and 90 unresolved. All 43 ordered responses become playable with supplied keys. Compared prompts, choices, context, types, keys, matrices, groups and rationales of the previous 3,730 playable questions are unchanged.
- Independent PyMuPDF checks match all 43 prompts, 175 step texts and 43 sequences after whitespace/Unicode normalization. All 43 extracted rationale bodies occur in the original files; context is unchanged. Three representative source pages were also rendered and inspected. These checks establish source fidelity, not clinical correctness.
- Actual browser tests import three complete originals with three-, four- and five-step questions, adjust sequence order, save/reload/resume and submit. Each targeted response scores correctly; other questions remain unanswered, yielding 1/39, 1/68 and 1/49 unverified results. Exported semantic fields and original PDF hashes match engine/source counterparts.
- Five-exam backup restoration preserves questions, sources, extraction, coverage, histories and attempts exactly. An optional JSON example restores an incomplete sequence and forward-only setting; earlier-question navigation remains disabled after advancing. Optional key edits persist when leaving and reopening the editor. No captured browser console errors. Sequence controls fit at 390 CSS pixels in both themes.

The all-76 check is fresh engine extraction, not 76 new UI attempts in this iteration. Unsupported content remains saved, and practice with only a subset requires explicit choice. Remaining unresolved records are 55 highlighting, 31 matrices, three compound/date entries and one unlettered bow-tie. Scans, universal layout recognition, exhaustive exhibit verification and official ATI partial-credit scoring remain outside this change.

Private evidence is in `samples/evaluation/ordering-01/` and `work/ordering/`. No runtime dependency or external service was added.
