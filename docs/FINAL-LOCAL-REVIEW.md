# Final local review — December 4, 2026

The continuous implementation and verification run is complete. Parser version 11 resolves the remaining 90 interaction/import cases in the current collection. Changes remain local and unpublished.

| Checkpoint | Result |
| --- | --- |
| Highlight findings | All 55 now use selectable finding buttons; all 55 supplied keys recovered |
| Matrix repairs | All 31 now reconstruct; 23 supplied keys, eight genuinely keyless |
| Final four questions | Three numeric/date entry questions and one unlettered bow-tie now work with their printed keys |
| Focused cleanup | Named helpers for empty controls, field validation, field-key reading and highlighting; stricter ambiguous-key handling; no new runtime dependency |
| All-file regression | 76 complete PDFs, 2,759 pages, 3,863 retained and playable questions; 3,456 supplied keys and 407 keyless questions |
| Browser and backup checks | Nine original PDFs plus synthetic PDF/JSON exercises; all 11 test exams restore with original content and attempts intact |

## What changed

Highlighting uses complete printed findings from explicit lettered banks. Fixed-count questions enforce their stated limit; all-applicable questions allow multiple findings. Buttons support keyboard selection and deselection, show a visible selected state and preserve the source order. Arbitrary highlighting of words inside prose or images is not implemented.

Matrix recognition now handles additional printed headers, wrapped headings, instructions after a table, compact row-letter keys and a uniquely matching “Requires follow-up” label prefix. A tightly defined, unfilled circular outline can identify an empty response control; filled circles, ticks, ambiguous paths and stored form responses cannot establish a key. Headers outside a vector grid require matching alignment and complete empty controls in the body. Ambiguous or marked tables remain unresolved.

Entry fields support numbers, whole numbers and explicit MM/DD/YYYY dates. All fields must be complete to count as answered, and all must match for one point. Calendar dates are validated; equivalent numeric formatting is accepted. PDF recognition is limited to explicit GTPAL records, date-format instructions and frequency-in-minutes/duration-in-seconds instructions. Values come from the supplied key. The app does not calculate clinical answers or infer missing values. Other compound/free-text formats can still require manual setup.

Unlettered bow-tie banks require explicit headings and selection counts. Display numbers identify choices without claiming they were printed source letters. Key matching requires exact choice text with explicit “Correct:” labels in the corresponding named bank. Duplicate, ambiguous or incomplete evidence stays ungraded.

Existing saved exams and user edits are not silently rebuilt. To use the importer changes, import a copy or explicitly preview and apply a rebuild. Normal practice remains upload → setup → practice, with answers hidden until submission and optional editing available separately.

## Verification and its limits

All 76 originals were freshly extracted with the production extraction pipeline. The previous 3,773 playable records have no changes in compared question numbers, prompts, choices, context, types, keys, matrices, groups, selection counts or rationales. The original PDF hashes and page counts match the frozen collection.

An independent PyMuPDF read matches the newly enabled prompts, 298 choice texts, 212 matrix row/column labels, all 82 newly usable supplied keys, and all 90 rationale fields after whitespace/Unicode normalization and removal of verified page furniture. Supporting context remains unchanged. Empty rationale fields are counted as preserved, not newly supplied explanations. These checks establish source fidelity for the tested material, not clinical accuracy or universal layout support.

**436 automated tests pass**, plus syntax checks for all 31 application modules and `git diff --check`. The seven-page synthetic PDF was rendered and inspected. It exercises positive layouts and two deliberate failures: conflicting highlight counts and a marked matrix. Browser scoring gives 8/8 unverified, one ungraded question and two explicit exclusions.

Nine complete original PDFs were reimported through the actual local browser during this run, covering fixed/open highlighting, wrapped and open matrix headers, multiple responses, compact and named keys, the unlettered bow-tie, and all three entry questions. Each passes response entry, save/reload/resume and submission. Their exported semantic content and original PDF bytes match the engine and source. This run did not repeat all 76 through the browser; all 76 had browser evaluation in earlier batches and received fresh extraction regression here.

Native and ATI themes, keyboard selection, invalid-date feedback, selection limits, optional key editing, mobile entry fields at 390 CSS pixels and forward-only navigation pass. Restoring an 11-exam backup into a separate local browser origin preserves questions, source files, extraction, coverage, histories and attempts, including partially typed values and a disabled Previous button. No browser console errors were observed.

## Release decision

This is a local release candidate for the tested collection. The 407 questions without usable supplied keys remain available for ungraded practice. Unchecked keys retain the **Unverified score** label. Unknown layouts, ambiguous or merged tables, arbitrary inline highlights, image-only scans and official ATI partial-credit scoring remain outside the verified scope.

No source upload, hosted save, GitHub push or deployment occurred. The publishing hold remains in force until the user directs publication. Real exams, browser backups and detailed audit evidence remain private under ignored `samples/` and `work/` directories. No test server needs to remain running.

Private evidence: `samples/evaluation/finish-run/`. Automated fixtures: `fixtures/finish-layouts.pdf`, its extracted JSON, and `fixtures/entry-fields.exam.json`.
