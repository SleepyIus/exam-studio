# Prototype verification — December 4, 2026

## Organized practice features — December 4, 2026

Implemented the agreed question bank, Course → Exam block organization with archive/restore, independent custom exams from multiple sources, focused retakes and short sessions, a focused-keyboard reading bar, answer-choice strikeout, and adjustable reading size/spacing. Answers stay hidden before submission. Connected cases remain in source order with later updates on their original questions; uncertain relationships can be grouped explicitly. Older blocks and archived material are excluded from new selection by default.

**452 automated tests pass.** Actual local browser checks cover both themes, organization/archive behavior, mixed-source copies and PDF review, retakes, short sessions, saved progress, reading controls, highlighting, and fields. A six-exam backup restores all question/source/attempt/archive content (with new organization IDs); a partial forward-only attempt resumes intact. Parser version 11 is unchanged; the original 76-PDF evaluation below is the previous parser checkpoint, not a newly repeated run. Timers, notes/scratchpads, and expanded analytics remain deferred. All changes remain local and unpublished.

See [study feature behavior, limits, and verification](STUDY-FEATURES.md).

## Completed continuous local run — December 4, 2026

Parser version 11 finishes the remaining **55 highlight findings, 31 matrix imports, three numeric/date entry questions and one unlettered bow-tie**. Highlight buttons preserve the source bank, selection limits and hidden keys. Entry fields validate numbers, whole numbers and dates without generating answers. Matrix repairs retain ambiguous/marked-table guards; unlettered keys require exact printed choice text and explicit correctness labels.

Fresh extraction of **all 76 complete original PDFs (2,759 pages)** retains **3,863 questions, all playable in this tested collection**: **3,456 supplied keys and 407 keyless questions**. Compared semantic fields of the previous 3,773 playable records are unchanged. Independent source comparisons match newly enabled prompts, **298 choice texts, 212 matrix row/column labels, 82 supplied keys and 90 rationale fields** (including preserved empty fields). Context is unchanged. This verifies source fidelity, not clinical accuracy or universal PDF support.

**436 automated tests pass**, plus all 31 application-module syntax checks. The rendered seven-page synthetic PDF passes both themes, keyboard controls, partial saves, invalid dates, selection limits and 8/8 unverified scoring with one ungraded question and two deliberately excluded cases. **Nine complete original PDFs** pass actual browser import/save/reload/resume/submit in this run; exported content and PDF bytes match. An **11-exam backup** restores exactly, including a partial forward-only JSON attempt. Mobile entry fields fit at 390 CSS pixels.

The remaining 407 keyless questions stay ungraded. Unchecked supplied keys retain the **Unverified score** label. Arbitrary inline highlighting, ambiguous or unknown layouts, scans and official ATI partial-credit scoring remain outside this verification. **Reimport a copy or explicitly preview/apply a rebuild to use these changes; saved exams and user edits are not silently replaced.**

Focused cleanup is complete. No new runtime dependency, model call, upload, push, hosted save or deployment. Work remains local under the publishing hold. See [the final local review](FINAL-LOCAL-REVIEW.md) for checkpoint results and limits. Private evidence: `samples/evaluation/finish-run/`. Earlier checkpoints below are historical.

## Earlier checkpoint: ordered-response support — December 4, 2026

Parser version 10 adds ordered-response practice, optional key editing, exact-sequence grading, saved attempts, backups and structured exam files. Add each step to a sequence, then move it up/down or remove it. The response starts empty; placing only some steps stays incomplete. Available steps keep their source order even when other answer choices are shuffled. Answers stay hidden until submission; unchecked supplied keys produce an **Unverified score** and missing/conflicting keys remain ungraded.

Fresh extraction of **all 76 complete original PDFs (2,759 pages)** retains **3,863 question records: 3,773 playable and 90 unresolved**. All **43 ordering questions** are newly playable with supplied sequences, bringing the total to **3,374 supplied keys and 399 playable keyless questions**. Compared semantic fields of the previous 3,730 playable questions are unchanged.

Independent PyMuPDF checks match all **43 prompts, 175 step texts and 43 supplied sequences** after whitespace/Unicode normalization. All 43 extracted rationale bodies occur in the source; supporting context is unchanged. **398 automated tests pass.** The rendered seven-page synthetic PDF passes browser practice in Native/ATI themes, partial save/reload/resume, move/remove/clear, 5/5 unverified scoring with four ungraded items, and explicit exclusion of an unsupported subset-ordering question. Three complete original PDFs with three-, four- and five-step questions pass actual browser import/save/reload/resume/submit. Exported semantic fields and original PDF bytes match their engine/source counterparts. Five-exam backup restoration preserves questions, sources, extraction, coverage, histories and attempts, including an incomplete forward-only JSON attempt. Optional sequence-key editing works without revealing keys by default.

Remaining: **55 highlighting, 31 unresolved matrix imports, three compound/date entries and one unlettered bow-tie**. Next priority is highlighting, followed by those import repairs. Recognition is bounded to explicit ordering instructions/types, distinct lettered steps and complete supplied sequences or explicit unique ranks. Subsets, tied/alternative sequences and ambiguous structures remain unresolved. This is source-fidelity testing, not clinical validation or universal layout support. **Reimport a copy or explicitly preview/apply a rebuild to use the importer; saved exams and edits are not silently rebuilt.**

Private evidence: `samples/evaluation/ordering-01/`. See [Ordering design and limits](ORDERING.md). No new runtime dependency, model call, upload, push or deployment. Changes remain local under the publishing hold. Earlier checkpoints below are historical.

## Earlier checkpoint: cloze/drop-down support — December 4, 2026

Parser version 9 adds labeled drop-down controls for one or more blanks, using the existing response-group model for saving, editing, grading and backups. The original question remains above the blank controls; full selected choice text wraps below each drop-down. Each blank requires one choice. Blank and choice order remain fixed, answers stay hidden before submission, and one point requires every blank to match the supplied key. Missing/conflicting keys remain ungraded and unchecked keys produce an **Unverified score**.

Fresh extraction of **all 76 complete original PDFs (2,759 pages)** retains **3,863 question records: 3,730 playable and 133 unresolved**. All **65 cloze questions** are newly playable with supplied keys, bringing the total to **3,331 supplied keys and 399 playable keyless questions**. The previous 3,665 playable questions have no changes in compared prompts, choices, contexts, types, answers, matrices, groups, keys or rationales.

An independent PyMuPDF source check matches all **65 prompts, 130 blank banks, 398 choice texts and 65 keys** after whitespace/Unicode normalization; existing supporting context is unchanged. **377 automated tests pass.** The rendered six-page synthetic PDF passes actual browser practice in Native/ATI themes, partial save/reload/resume, answer clearing, 5/5 unverified scoring with two ungraded items, optional editing, and backup export/restore. Three complete original PDFs representing numbered, slash-labelled and statement-based blanks pass real browser import/save/reload/resume/submit; exported semantic fields and original PDF bytes match the engine and source. The optional JSON example also passes keyboard selection and forward-only practice. Mobile controls fit at 390 CSS pixels without horizontal overflow.

Remaining: **55 highlighting, 43 ordering, 31 unresolved matrix imports, three compound/date entries and one unlettered bow-tie**. Recognition requires clear blank banks and selection instructions; ambiguous structures remain preserved. This is source-fidelity testing, not clinical validation or universal layout support. **Reimport a copy or explicitly preview/apply a rebuild to use the importer; saved exams and edits are not silently rebuilt.**

Private evidence: `samples/evaluation/cloze-01/`. See [Cloze design and limits](CLOZE.md). No new runtime dependency, model call, upload, push or deployment. Changes remain local under the publishing hold. Earlier checkpoints below are historical.

## Earlier checkpoint: linked decisions and bow-ties — December 4, 2026

Parser version 8 adds independent response groups to PDF import, Native/ATI practice, optional editing, grading, saved attempts, backups, and structured exam files. Each bank keeps its original labels, choices, and explicit selection limit. Answers remain hidden before submission. Groups and their choices are not shuffled; scoring uses one point only when every bank matches. Missing/conflicting keys remain ungraded; unchecked supplied keys remain labeled **Unverified**.

Fresh extraction of **all 76 complete original PDFs (2,759 pages)** retains **3,863 records: 3,665 playable and 198 unresolved**. This enables **202 linked-decision/linked-multiple-response questions and 62 bow-ties**, with **262 supplied keys**. The corpus now has **3,266 supplied keys and 399 playable keyless questions**. None of the compared prompts, choices, contexts, types, answers, matrices, or rationales of the previous 3,401 playable questions changed.

An independent PyMuPDF read matches every newly enabled prompt and all **1,929 choice texts** after whitespace/Unicode normalization. All 262 keys match printed evidence (256 positional checks and six named-bank checks). This verifies source fidelity, not clinical correctness. **358 automated tests pass.** A rendered eight-page synthetic PDF passes hidden-answer practice, both themes, selection limits, partial save/reload/resume, 6/6 unverified scoring with two ungraded items, editing, PDF review, and export/restore. Three complete original PDFs also pass real browser import/save/reload/resume/submit; their exported fields match engine output and original bytes exactly.

Remaining: 65 cloze/drop-down, 55 highlighting, 43 ordering, 31 unresolved matrix imports, three compound/date entries, and one bow-tie with unlettered choices/text keys. Other layouts, multi-page horizontal response banks, conditional branching, OCR and official ATI partial-credit scoring remain unsupported. No clinical answer is inferred. **Reimport a copy or explicitly preview/apply a rebuild to use the new importer; saved exams and edits are not silently rebuilt.**

Private evidence: `samples/evaluation/response-groups-01/`. Implementation details: [Response groups](RESPONSE-GROUPS.md). No new runtime dependency, model call, upload, push, or deployment. Earlier checkpoints below are historical.

## Earlier checkpoint: local repair and all-76 evaluation — December 4, 2026

Parser version 7 repairs question/case boundaries, multi-column response-bank spillover, choice markers and printed response blanks, numeric-key matching, false ordering recognition, and key/rationale association failures. Bounded case-stage history retains earlier authored material without answers or future updates. Focused cleanup names the context/unit rules and clears stale layout assignments; no broad rewrite, new runtime dependency or grading change.

**All 76 complete originals have now been tested.** Fresh extraction across **2,759 pages retains 3,863 question records: 3,401 playable, 462 unsupported or unresolved.** There are **3,004 supplied keys**, still labeled unverified, and **397 playable questions in five genuinely keyless originals**, which remain ungraded. Supported records include 2,578 single-choice, 656 multiple-response, 43 select-N, 14 numeric and 110 matrix questions.

The repaired prior 24 retain 1,507 records, with 1,407 playable and 1,095 keys. The final 24 retain 1,171 records, with 1,089 playable and 1,004 keys. All 48 were freshly imported through the actual local browser and passed response/save/reload/resume/submit. Actual exported backups validate, preserve original PDF bytes, and match fresh engine output. Independent checks match 2,414 basic question records (22 case-heading/table relocations checked separately), 82 playable matrix structures, and 2,099 supplied keys/rationale bodies. Final all-76 regression found only an additional correctly separated pair of rationale fields in the earlier 28; the other compared fields are unchanged.

**321 automated tests pass**, plus 32 module syntax checks and diff checks. The rendered six-page synthetic PDF passed actual ATI-theme practice with **5/5 unverified**, one retained unsupported item, correct case-stage isolation and an exact exported-backup comparison.

The 462 retained items include linked decisions, bow-ties, cloze, ordering, highlighting, 31 unreconstructed matrices and three compound/date entries. This is not universal PDF conversion, exhaustive exhibit verification or clinical validation. Complete linked-decision controls/scoring and universal unfolding-case history remain future work. **Reimport a copy or explicitly preview/apply a rebuild to use these fixes; existing saved exams and edits are unchanged.**

Private consolidated report: `samples/evaluation/final-76/report.txt`. Baselines are preserved. **Nothing was uploaded or published; changes remain local pending the user's publishing direction.** Earlier checkpoints below are historical.

Verification details: final browser backups are 76,789,047 and 83,928,659 bytes and contain 48 completed original-file attempts. Their original source bytes/page counts match; all keys remain unconfirmed. The final all-76 check is fresh PDF.js extraction against the earlier browser baselines and latest retests, not 76 new browser uploads in this one run. Independent comparisons normalize Unicode, whitespace, reviewed furniture and answer/rationale labels; they do not infer clinical meaning. Eight additional representative real pages and all six synthetic pages were rendered and visually inspected. The actual synthetic export matches both semantic fields and original PDF bytes. A synthetic generator overlap was corrected before the final 5/5 check. Earlier evidence and baseline failures remain unchanged.

Remaining 462: 202 linked-decision/linked-multiple-response, 63 bow-tie, 65 cloze/drop-down, 43 ordering, 55 highlight, 31 unresolved matrix-recognition and three compound/date items. No exhaustive unsupported-bank or exhibit audit, clinical validation, OCR support or universal-layout claim follows. Local servers/test tabs were closed; no captured browser console errors. Private scripts and detailed outcomes are in `work/one-run/`, `work/final24/`, and the consolidated report.

## Earlier next 24 complete originals, local only — December 4, 2026

Frozen revision `7e164a15069bbfe1d904e787e1d786c8c0902ff3`, parser 6. Actually uploaded queue positions 29–52 through the local browser app, one untouched complete original each; no separate keys or manual repair. All 24 completed subset consent where needed, first-response entry, save/exit, reload, resume with selection restored and submission. All original hashes and 975 pages match. The actual 76,117,789-byte UI backup passes production validation and preserves 24 completed attempts. No captured console errors. A results-to-library click sequence needed sidebar navigation in one file; no app defect was established from that timing/automation observation.

**1,507 source IDs retained; 1,396 app-playable; 111 held out.** Of the latter, 98 are unrecovered advanced interactions and 13 are ordinary/supported source questions blocked by parsing defects. Two additional ordered responses are incorrectly playable as single choice. There are 1,078 unverified grades and 318 ungraded playable questions: 308 in four originally keyless PDFs, four missed numeric keys, four false key conflicts and two ordered responses. All 1,078 keys used for grading match the printed sources.

Fresh independent PyMuPDF/Poppler references check IDs/pages and 1,364 basic prompt/choice/type records: 1,267 exact normalized matches, 77 additional records with printed answer blanks/instructions in choices, and 20 material field differences. All 43 playable matrices match prompts, rows, wrapped columns, modes and row keys. Among 1,088 playable records in keyed originals, rationale checks find 909 exact normalized matches, 174 missing and five contaminated/truncated. Explicit initial-case ranges match 37/42 records; Q70–Q74 in the musculoskeletal file lose their initial context. Additional case and bow-tie boundary failures are documented in the private report. Sixteen representative/failure source pages were rendered with Poppler and visually inspected.

Actual browser exports match the fresh engine output on semantic fields; application module hashes are unchanged. This was a test-only batch, so the prior 287-test implementation checkpoint was not rerun. First-question UI checks are not exhaustive interaction tests on all 1,507 records; unsupported banks, complete case history, every exhibit and clinical accuracy remain uncertified. No application edits or publication occurred. Private evidence: `samples/evaluation/complete-originals-03/`; scripts: `work/batch24-03/`. **52/76 distinct complete originals tested; 24 remain; publishing hold continues.**

## Case-context fix and cleanup verification — December 4, 2026

`node --test tests/*.test.mjs`: **287 passed, 0 failed**. Eleven new tests reproduce each changing case-stage footer, preserve genuine body/page-break headings, maintain explicit case ranges, isolate later chart updates, retain ambiguous footer candidates for review, and verify a complete synthetic PDF. Seven checks failed before the fix. Syntax checks passed for all 31 application/test modules; `git diff --check` passed. Focused helper extraction and normalization cleanup accompanied the fix; no dependencies or grading changes were introduced.

The five-page `fixtures/case-context.pdf` was generated with nonclinical content, freshly extracted with production PDF.js and rendered with Poppler. Every page was visually inspected. Browser practice showed the initial context on Q1–Q2, the later update only on Q3, and no case context on independent Q4. All selected responses survived save/reload/resume; submission scored 4/4 unverified. The browser export retains the expected case text, keys and completed attempt.

All 16 originals from the immediately preceding batch were freshly uploaded through the actual app again, one complete PDF each, without separate keys or manual repair. **640 retained, 374 playable/keyed, 266 unsupported; all 96 wrong footer/context associations corrected.** The actual browser export matches fresh full-PDF engine extraction and preserves every other compared semantic field from the baseline. Independent source comparisons match 358 basic question fields, 16 matrix structures and 374 playable keys/rationale bodies. Every source hash and all 702 page counts match. All 16 passed explicit subset choice, response entry, save/exit, reload, resume and submission labeled unverified. Source Q20 and post-case Q24 in the first file were also inspected in practice. No captured browser console errors.

The **53,565,060-byte** actual UI backup passes production validation with all 16 completed attempts plus the synthetic attempt. The browser initially canceled downloads; the documented download handler subsequently saved the complete export. The earlier 12 exams' saved extraction was replayed with no semantic changes; this is not a fresh browser retest of those 12. Private evidence: `samples/evaluation/complete-originals-fixed-02/`; scripts/renders: `work/context-fix/`. Baseline evidence remains unchanged. Automatic case-history reconstruction, unsupported interactions, exhaustive exhibit fidelity and clinical correctness remain outside this verification. **28 distinct originals tested; 48 remain.**

## Next 16 complete-original browser tests — December 4, 2026

Frozen revision `ceffc5795c9d17a48d2b1f51c860b75c7f0dfb27`, parser 5. Queue positions 13–28 were actually uploaded through the app, one complete original PDF per exam, without separate keys or manual repairs. **640/640 source questions retained; 374 playable/keyed, 266 unsupported.** All 16 completed explicit subset selection, first-response entry, save/exit, reload, resume with that response, and submission labeled unverified. No captured browser console errors. The actual 53,514,006-byte UI backup passes production validation, retains completed attempts, and contains byte-identical source PDFs across all 702 pages.

Fresh independent PyMuPDF and Poppler extraction covered every page. Source identity/page/type comparisons found no missing, extra or answer-section question records. Exact comparisons after Unicode/whitespace normalization match all 358 basic prompts/choice banks/types/selection limits, 16 multiple-response matrix prompts/rows/columns/modes/keys, and all 374 playable supplied keys and rationale bodies. Unsupported source labels account for 174 linked decisions, 28 linked multiple-response items, and 16 each of highlight findings, two-blank cloze, bow-tie and ordered response. All remain unsupported; advanced-field fidelity was not certified.

**Context comparison fails:** 96 records (source questions 19–24 in each file, including 70 playable records) contain the preceding page's printed case-stage footer as supporting information. Every context string matches that previous-page footer in the independent reference. The error was reproduced in practice on source Q20 and standalone post-case Q24 in the first file. No shared case-history object is created. Inline case-update prompts match, but access to earlier unsupported stages is not preserved in the playable subset; full staged-case usability remains unresolved.

Rendered and inspected 24 source pages: every matrix page (16) and one case page for each topic (8). The files are eight topic pairs in one broad layout family. No all-page visual, exhaustive exhibit, clinical correctness, universal-layout or clean-import claim follows. This was a test-only run; the earlier 276-test implementation result was not rerun, and no application code changed. Private report and evidence: `samples/evaluation/complete-originals-02/`; private scripts/renders: `work/batch16-02/`. **28 of 76 complete originals tested; 48 remain, paused before another batch.** Earlier baselines remain untouched.

## Region, vector and structure upgrade — December 4, 2026

`node --test tests/*.test.mjs`: **276 passed, 0 failed**. Twenty new tests exercise exact question fields in tagged/untagged documents; unequal and mixed two/three-column bands; continuation pages; boxed questions and separate sidebar text; empty vector cells and wrapped labels; merged, missing-mode and premarked matrix rejection; linked heading/list/table tags; form values kept out of keys; image bounds; conflicting tag order; single-column override; optional evidence failure; clipped/dashed edge rejection; backup preservation and malformed geometry/reference rejection.

`fixtures/layout-evidence.pdf` and `layout-untagged.pdf` each have eight nonclinical pages and 18 questions: 16 usable, 15 explicit keys, two deliberately unsupported tables and one question without a key despite a checked form field. Their rendered page hashes match across all eight pages. All pages were rendered with Poppler and visually inspected. The separately designed three-page `layout-holdout.pdf` includes four Courier columns, rotated/cropped filled-border tables, missing instructions and a curved response mark. It passed first without rule tuning: 11 retained, nine usable/keyed, two unsupported. It is now part of the regression suite, not a reusable untouched holdout.

Actual browser uploads of all three synthetic PDFs matched the snapshot's exact number, prompt, context, choice, key, type, numeric, select-count, matrix and rationale fields. The tagged fixture scored **3/15 unverified**, crediting a basic choice plus both matrix modes, leaving the keyless item ungraded and two unsupported items saved outside the attempt. Native single-matrix and ATI multiple-matrix controls were exercised; selected matrix responses survived exit/reload/resume. Browser export/restore created a separate copy with identical questions, extraction metadata and completed attempt. The held-out rotated matrix scored **1/9 unverified**. Overlays were visually inspected on regular vector cells and the 90° cropped page; reading regions, edges/cells and text aligned. No captured browser console errors.

The same 12 complete original PDFs were freshly uploaded at an isolated localhost origin, one file each, without manual repair or separate keys. **545 questions, 531 usable supplied keys, 14 unsupported**; no changed compared semantic fields versus the foundation browser export at `90e28a86cdc236f894b5b56770eba4e728b48c2b`. Original embedded PDF bytes and all 300 page counts match their sources. Every file passed response entry, save, reload, resume with that response and submit; scores remained unverified. Subset use was explicitly selected in the three mixed-format exams. The complete **80,187,527-byte** browser export passes the production backup validator. A fresh Node extraction using the same bundled PDF.js pipeline independently reproduces the no-regression result; it is not substituted for these UI uploads.

Secondary-reader evaluation used independent local pdfplumber text and MuPDF.js package/license metadata. It found no demonstrated additional recovery case. No second runtime was installed or browser-benchmarked; native timing and unpacked package size are not browser performance/download measurements. See `EXTRACTION.md` for the decision and conservative limits.

Private evidence: `samples/evaluation/layout-upgrade-01/` contains actual browser exports, field/hash comparisons, engine replay and secondary-reader evaluation. Historical evidence is preserved. At this checkpoint, 64 originals remained; the newer batch above supersedes that queue count. These are regression and bounded synthetic checks, not clinical validation, universal layout support or exhaustive rationale/exhibit fidelity certification.

## Extraction foundations — December 4, 2026

`node --test tests/*.test.mjs`: **256 passed, 0 failed**. Fifteen new checks cover preservation of raw/normalized strings and source links; font metrics/line ends; orthogonal transforms; crop offsets, mixed page sizes and UserUnit; rotated ActualText references; unsupported orientations retained as unassigned; legacy source-box fallback; backup/undo preservation of user edits; and malformed diagnostic-data rejection.

`fixtures/geometry-pages.pdf` is an eight-page, nonclinical synthetic PDF generated by `tests/make_geometry_fixtures.py`. Seven questions cover page rotations 0/90/180/270, a cropped page, content rotation with page rotation, and a different page size with UserUnit 2. Page eight contains the key. All pages were rendered with Poppler and visually inspected. Bundled PDF.js generated `fixtures/geometry-pages.json`; the automated test expects each exact prompt, two choices, page association and B key independently. Actual browser upload recovered all seven questions and keys. A response survived save/reload/resume; submission scored 1/7 unverified. UI export/restore preserved exact questions, extraction metadata and attempt. Diagnostic export for rotated page 2, aligned overlays on rotated/cropped pages, source highlights at 150% on the cropped page, and a cropped-exhibit preview were inspected. No browser console errors were captured.

The same 12 original PDFs were freshly uploaded through the app at an isolated localhost origin, one complete original per import. All 12 passed start, enter a response, save/exit, reload, resume with that response, and submit with unverified scoring. The three mixed-format exams required explicit subset selection, retaining their unsupported items. Exported source bytes match all original SHA-256 values and all 300 pages. Exported diagnostic page counts match the PDFs. Backup validation accepts the entire 68,593,933-byte browser export.

Compared with the prior verified browser export at commit `8cb097959df38b7dbdab6b10b2f9e97bb0c89d8f`, all 545 questions have identical number, prompt, context, choices, answer, type, numeric answer, select count, matrix and rationale fields. The result stays **531 usable questions/keys plus 14 unsupported**. This is a no-regression comparison to the previous independent-source audit, not another clinical validation or a claim of complete exhibit/rationale fidelity. It does not establish support for unseen layout families. The earlier baseline files are unchanged; private new evidence is `samples/evaluation/extraction-foundations-01/browser-comparison.json` and its browser backup. Remaining 64 originals are paused.

## Initial prototype automated checks

Run `node --test tests/*.test.mjs` (Node.js 24 was used). Eighteen tests cover:

- Exact expected prompts, choices, types, selection counts, and key mappings from synthetic PDF text/position snapshots.
- Two-column ordering, wrapped choices across pages, inline choices, repeated headers, indented numbered steps, and alternative question headings.
- Advanced-format detection, empty scanned documents, missing choices, duplicate/conflicting keys, and unmatched question references.
- Exact-set scoring, unanswered and ungraded questions, numeric equivalence, and tolerance boundaries.
- JSON backup source-byte round trips, saved attempt/history preservation, draft settings, and malformed backup rejection.

`tests/make_fixtures.py` creates five nonclinical PDFs with ReportLab and extracts independent word coordinates with pdfplumber. The committed snapshots let the Node tests run without Python dependencies. These tests exercise structural parsing, not clinical correctness.

## Initial prototype observed browser checks

Verified through the actual interface at a local HTTP server:

1. Imported the bundled six-question PDF through PDF.js and displayed the original pages beside the editable questions.
2. Confirmed all questions and practiced multiple choice, SATA, select-two, and numeric entry. A third selection on a select-two question was refused.
3. Saved, reloaded, and resumed with responses and a flag retained.
4. Submitted with four correct, one incorrect, and one unanswered question without a key. Results showed **80% (4/5 graded), 1 ungraded**, as expected.
5. Reloaded the library; the saved score and Results action remained available.
6. Exported an actual JSON download and restored it through the file picker. The restored copy retained six questions, five graded keys, the source PDF, and the previous 80% score.
7. Uploaded a different, two-column PDF. Four questions appeared in the expected reading order, with correct choices, numeric key, and a column-review notice.
8. Attached a separate four-entry answer key and switched the source viewer between the exam and key documents.
9. Changed PDF zoom to 150% and back. The rendered canvas dimensions updated.
10. Captured the library preview and checked browser error logs; no errors were reported.

The browser automation's download wait was unusually slow, but the file downloaded and was successfully restored. There is no automated browser test runner in this repository. The exported file was a synthetic test exam.

## Limits of this verification

- Batch 1 has evaluated 12 real sample files for import fidelity (see the checkpoint below). Clinical answer correctness has not been validated.
- Full manual split/merge/exhibit flows, storage-quota exhaustion, encrypted PDFs, and multiple browser engines have not been exhaustively exercised.
- Mobile-specific viewport testing has not been completed.
- OCR and advanced NGN interactions are not implemented. Recognition of those layouts is heuristic, so review remains mandatory.
- Local previews and the published site use separate browser storage. Export/restore is the transfer mechanism.

## Private real-sample baseline, batch 1

At the user's request, evaluated the 12 starter files with the unchanged importer and paused before batch 2. Private report: `samples/evaluation/batch-01/report.txt`; raw and reviewed results are beside it. Outcomes: 3 minor-cleanup imports, 6 major recognition/key failures, 2 unsupported/mixed-format documents, 1 oversized scan, and no fully clean conversion. All 11 size-eligible files were extracted in full; this was an importer-engine evaluation, not a repeat of browser interaction checks for each document.

Used the same bundled PDF.js and extraction/parser/validation functions with filesystem asset URLs adapted for Node. Compared against independent hash-matched PyMuPDF text and rendered page spot checks. Full-field checks covered the two 80-question versions and the 20-question Kahoot file. Matching supplied key text does not validate its clinical correctness. This private evaluation does not add user documents to the automated fixture suite.

## Private real-sample baseline, batch 2

Resumed on the activated AI-authored-exam queue at the user's request. Twelve files / 528 pages were processed with unchanged app code; source SHA-256 hashes matched the catalog. Private evidence: `samples/evaluation/batch-02/`; report: `report.txt`.

Independent reference checks found 40 consecutive question headings and 40 rationale/key headings per file. All 480 main question entries across versions were missed; three matrix rows per PDF became false question records instead. All 36 candidates failed validation, no keys were confirmed, and no unsupported records were flagged despite advanced source formats. This is a boundary-recognition failure affecting basic as well as advanced question labels (267 basic / 213 advanced labels).

Five pairs match after version-label/whitespace normalization of independent extracted text. The 12 files cover seven topic groups in one layout family. Twenty-four pages were rendered, with matrix pages visually inspected for each topic group. No claim of clinical correctness, independent-sample accuracy, or new browser/UI testing is made. At that checkpoint evaluation paused before Batch 3 with 76 pending files; the later completion checkpoint below supersedes that queue state.

## Private real-sample baseline, completion

The user authorized completing all remaining batches without pauses. Batches 3-9 processed 76 retained originals / 3,001 pages with the same production importer and Node asset adapter. Every original passed its checksum and extraction checks. The rationale companion was extracted in full and probed with the separate-key parser, not counted as an exam or attached to an unrelated exam.

Independent cached PyMuPDF text supplied reference heading sequences and source counts for every exam version. An age continuation in Form A was explicitly excluded from the source question count after text/visual review; intentional original-ID gaps in the two assembled exams were preserved. Matching source starts is reported separately from complete-question fidelity. Twenty-four pages from 19 files were rendered with Poppler and visually inspected across representative formats and specific failures.

Full question-number/prompt/choice/type comparisons on four additional 80-question versions found six contaminated final choices in each, at Q15, Q30, Q45, Q60, Q70 and Q75. Whitespace and printed type labels were normalized; independently identified page/section furniture was excluded from reference fields. All other compared fields matched. In the three keyed versions, 78 of 80 key-letter associations matched the source and two were missing (Q16/Q76); no supplied rationale bodies were attached. None of these candidates was confirmed for grading.

The other files have structural and selected-content failure evidence, not exhaustive every-field/exhibit gold standards. Observed defects include missed slash starts, matrix/answer-sheet/rationale records, checkbox choice loss, unrecognized key tables, source-ID ambiguity and final questions absorbing answer material. The rationale companion produces a false question-2 numeric key of 11 from the contents range `2-11`; this is reported as an unsupported attachment case, not an exam conversion.

Final scope: 94 files, 92 exam versions plus two companions, 3,685 pages, 4,863 main question entries across versions, zero fully clean exam conversions. Three questions-only versions need limited choice cleanup; three additional versions recover most questions but lose keys/rationales; 86 other exam versions have substantial import failures. Source eligibility, advanced interaction support and automatic recognition remain separate dimensions. The 94 files form 67 normalized full-text groups, not independent layout samples.

Evidence: `samples/evaluation/baseline-report.txt`, `baseline-summary.json`, `normalized-text-groups.json` and per-batch reports. The active queue is complete; historical/proposed queues and production hashes are preserved. This phase adds no public fixtures, application changes, deployment, clinical validation or per-document browser retest.

## Prototype 02 verification

`node --test tests/*.test.mjs`: **49 passed, 0 failed**. New tests use synthetic text/position fixtures; no user PDF text is committed. They cover slash, word, plain and punctuated headings; font-size variants; checkbox choices; numeric continuations; cover counts and footer removal; geometric key cells and rationales; time/range rejection; structured-key separation; document/section ambiguity; exact coverage accounting; stage isolation; rule validation; preview/apply/undo; stale-preview rejection; crop validation; and backup round trips with new metadata. A field metric deliberately catches content differences despite equal question counts.

Browser QA used the actual synthetic sample PDF through bundled PDF.js on localhost. Observed: six questions/all four interactions, five unconfirmed candidate keys, preserved rationales, coverage inspection, literal correction preview/apply/undo, import-rule preview/application and profile saving, shared text limited to questions 1–2, a cropped source heading shared only with questions 1–2, no shared text/exhibit on question 3, confirmations, all four response controls, save/reload/resume with numeric response retained, and submission yielding 5/5 with one explicitly ungraded question. Exported JSON passed `validateBackup`; browser restoration retained the source PDF, 48 coverage blocks, crop coordinates, links, layout settings/profiles, and completed attempt. Marking a coverage block as reviewed extra text removed it from the unassigned count. No browser console errors were captured. Existing synthetic library entries were preserved.

Private re-evaluation replayed the original full-page cached PDF.js geometry for all 94 retained files. It did not repeat PDF rendering or clinical review for every document. All 92 exam versions now have the independently established expected question count (4,863 across versions), compared with 10/92 before. The two companions are evaluated separately. Candidate types are parser classifications, not validated interaction accuracy.

Independent cached PyMuPDF text supplied the existing full-field reference procedure for four conventional 80-question files. All 320 numbers/prompts/choice sets/types and all 240 supplied key associations match after the same whitespace/type-label/furniture normalization. The prior 24 contaminated choices and six missing keys in these four files are resolved. All 240 supplied rationale bodies are present; full body equality was not asserted. Versions are related and not independent layouts.

The pediatric companion now produces 85 basic key candidates plus two structured, explicitly unreadable entries; those two no longer flow into the preceding rationale. The multi-exam rationale companion remains unreliable for automatic attachment and requires manual source identification. No key was automatically confirmed in any of the 94-file replays.

New private evidence: `samples/evaluation/improvement-01/{raw-results.json,field-comparison.json,report.txt}`. Historical baseline reports and queues were preserved. Remaining limits include full-corpus prompt/choice/rationale/exhibit fidelity, unknown layouts, scan OCR, advanced controls, automatic case linking, and clinical correctness.

## Theme verification — December 3, 2026

The existing 49 automated checks passed; no parser, grading or backup-format changes were needed. Syntax checks passed for the theme bootstrap and application module. This appearance-only update adds no duplicate implementation tests.

Browser observations using the existing synthetic sample:

- Native is the default. ATI remained selected after a reload; switching back to Native also persisted after reload/resume.
- Review prompt text remained identical during switching. A selected single-choice answer stayed selected across both themes. Select-N still refused a third choice after two were selected.
- Numeric input `60` remained intact during a theme change and after save/reload/resume.
- The selector worked with the keyboard. Native and ATI layouts fit a 390px viewport without horizontal overflow; the temporary viewport override was reset.
- Library, import review, active practice, and results used the selected appearance. The prior 5/5 result and ungraded-question status were preserved.
- No browser console errors were captured. Screenshots show both practice appearances using synthetic material.

## Matrix, guided review, and revised ATI assessment — December 3, 2026

`node --test tests/*.test.mjs`: **67 passed, 0 failed**. The 18 new checks cover matrix whole-question grading, exact multi-selection sets, incomplete answers, missing/unconfirmed/partial keys, stable row/column deletion, malformed backup rejection, source/attempt round trips, review priority and completion, orphan source blocks, coordinate highlights and legacy fallback, and the continued manual-setup requirement for PDF matrices. Syntax checks passed.

Browser verification on localhost used synthetic content only:

- The matrix demo displayed its original question page and separate source-key page. Adding an unkeyed third row prevented confirmation; removing it preserved the other row keys. Confirmation advanced to the next pending question.
- Both matrix interaction modes accepted responses. A partial response stayed incomplete. Switching to Native and back preserved the selected response. Save/reload/resume retained all checked cells and question position. Submission produced the expected 2/2 score.
- Export and restore created a separate matrix exam with two confirmed keys, source PDF, and its 100% completed attempt.
- Fresh PDF.js import of the existing six-question sample produced a prioritized queue, including its deliberately unkeyed preference question and unassigned introductory text. Next-to-review navigated to the correct source page and highlighted the prompt and choices. Reviewed extra text left the queue; question confirmations and coverage acknowledgement enabled practice.
- ATI multiple-choice appearance was visually checked against the public ATI guide: red top rule, white header/question area, dotted divider, simple radio controls, compact flag/navigation controls, and gray Continue. Native still uses the original theme.
- At 390px, the assessment and question navigator fit the viewport; measured document width and scroll width were both 390px. The temporary override and disabled browser cache were reset after checks. No browser console errors were captured.

The two-page nonclinical PDF is reproducible with `tests/make_matrix_fixture.py`; both pages were visually inspected. Matrix UI support does not imply automatic PDF table recognition. This update does not repeat the private 94-file corpus evaluation or claim official ATI scoring, clinical validity, scan support, or universal import fidelity.


## Structured import and PDF matrix recognition — December 3, 2026

`node --test tests/*.test.mjs`: **102 passed, 0 failed**. The 35 added checks cover the authoring schema, all supported types, fresh identities and mutable-data isolation, unknown/privileged fields, inherited-property type names, missing/duplicate references, key validity, numeric values, source-page/crop constraints, whole-exam confirmation eligibility, and backup fidelity. Matrix checks cover delimited, Markdown, cross-page and aligned-marker layouts, explicit keys, numbered rows, section identity, partial/conflicting keys, and seven ambiguous fallbacks.

Synthetic fixtures are reproducible with `tests/make_automation_fixtures.py`. Both PDF pages were rendered for inspection; the actual PDF.js extraction preserved all four key lines. `fixtures/matrix-import.json` records that PDF.js text/geometry for regression checks. The live browser import used the PDF itself: three questions were found, with one single-selection matrix, one multiple-selection matrix, and one pre-marked table left unsupported. The two reconstructed row keys matched their source; none were confirmed automatically.

Browser QA used localhost and synthetic content only:

- Seven-question JSON-only import showed six supplied keys and one missing key, preserved original JSON/instructions/citation/shared information, and kept Start disabled. The whole-exam confirmation could not proceed without its explicit acknowledgement.
- A practice session exercised multiple choice, SATA, select-N, numeric, and both matrix modes. Save/resume preserved checked matrix cells and position; switching Native/ATI preserved responses. Submission produced **6/6**, with the seventh question explicitly ungraded.
- An unknown `keyConfirmed` field was rejected without adding an exam. A linked JSON required its PDF; a mismatched fingerprint was rejected and could be retried successfully with the correct source. A page-3 reference to a two-page PDF was rejected; cancelling the retry left the library count unchanged.
- Source PDF rendering, a cropped matrix exhibit, and a citation were inspected. Question 1 had only initial information; question 2 had the explicitly linked later update. Automated backup round trips also checked exact source bytes, fingerprint, instructions, references, stage links, and crop coordinates. A fresh browser export/restore cycle was not repeated for this update; prior cycles remain documented above.
- The creation guide displayed the full reusable prompt and its Copy action reported success. Static prompt/example/schema download links were inspected; the browser automation download wait timed out, so a downloaded-file result was not verified in this session. The static assets are checked locally and remain available for direct download.
- The new creation guide and library fit a narrow viewport (375px document width and scroll width); the temporary viewport was reset. No browser console errors were captured. A development screenshot is kept in ignored `work/structured-import/`.

This evidence verifies bounded synthetic workflows, not clinical answers or universal layout recognition. No new 94-file real-corpus success rate is claimed. Existing matrices with uncertain geometry, unsupported advanced formats, and scans still need manual handling or a future feature.


## Orange ATI theme correction — December 3, 2026

Appearance-only change following the user's orange-color clarification. `node --test tests/*.test.mjs`: **102 passed, 0 failed**; theme JavaScript syntax and diff whitespace checks passed. No redundant CSS implementation tests were added.

Browser QA on localhost used the existing nonclinical structured sample. The orange header and Continue button, gray toolbar, white body, highlighted selected response, and library/review styling rendered correctly. Single-choice, SATA, matrix selections, and question navigation worked. Switching Native → ATI preserved the selected answer; the ATI preference survived reload. The library and matrix assessment both measured 375px document width and 375px scroll width under a temporary narrow-viewport check. The viewport was reset and the temporary preview closed. No console errors were captured. Primary button text uses dark gray on orange to keep readable contrast; this is an inspired theme, not a verified pixel match to the user's unspecified ATI version.


## Shuffle feature verification — December 3, 2026

`node --test tests/*.test.mjs`: **147 passed, 0 failed** (102 existing + 45 new checks in `tests/shuffle.test.mjs`). New checks enumerate all 24 four-choice permutations separately for single, multiple, and select-N questions, compare scoring using original identities, and assert source questions are unchanged. They also cover matrix single/multiple modes, fixed columns, exact matching, ungraded choices, conservative exception rules across question/shared/exam text, manual order locks, independent-row opt-in, 26 labels, retakes, legacy backups, complete saved-order validation, and independence reset on bulk/shared-context edits.

Browser QA used `fixtures/shuffle-workflow.exam.json`, a nine-question nonclinical fixture, at an isolated localhost origin. Four choice questions and two explicitly approved matrices shuffled; an all-of-the-above question, a manually locked question, and numeric entry kept source order. Verified:

- Setup toggles initially unchecked, scope counts updating, cancel preserving the prior view/results, and resume bypassing setup.
- Single-choice, SATA, select-N (including rejection of a third selection), numeric, and both matrix interaction modes; fixed matrix columns and identity-based keys.
- Native/ATI switching without answer/order changes; ATI letters visible after correcting its previous hidden-letter styling.
- Saved matrix order and all selected responses after exit, reload, and resume. Source-order retake with both settings off.
- Submission result of **8/8 graded and 1 ungraded**. Results mapped displayed B to original C for a selected SATA answer; source rationale text stayed unchanged with its source-label map.
- A real browser **Export exam** download and **Restore backup** into a separate copy, retaining 8/8 results and choice/row maps. The exported file passed the production backup validator; parsed original JSON, all prompts/choice text, matrix rows/columns, supplied keys, and rationales matched the synthetic source. The authoring importer reserializes JSON formatting, so source equivalence is semantic, not byte-for-byte formatting identity.
- Editing matrix text clears the explicit independence checkbox. At a 375px viewport request, the available content width and scroll width were both 360px; setup remained scrollable with reachable actions and no horizontal overflow. No browser console errors were observed.

No private real-exam corpus was re-evaluated for this presentation feature. Wording rules cannot identify every semantic dependency, and automatic bow-tie recognition/support remains outside scope.


## Expanded fidelity audit — December 3, 2026

**171 tests passed, 0 failed.** The 24 checks in `tests/fidelity.test.mjs` cover the newly observed key/rationale boundaries, geometric key columns, nested row identities, unreadable keys, source-page associations, conflicts, topic/source labels, end matter and a complete synthetic PDF snapshot. `tests/make_fidelity_fixture.py` generates the nonclinical PDF and independent pdfplumber coordinates. All three fixture pages were rendered and visually inspected.

All 94 private sources matched their recorded hashes and were replayed through current rules using baseline PDF.js geometry. Independent cached PyMuPDF text supplies the separate field references. Across 68 versions, all 2,569 complete basic-choice prompt/choice/type comparisons and 2,596 explicit type-label checks match. All 2,257 checked letter-key associations and full rationale bodies match. The same references expose four question-field discrepancies, three type discrepancies, 145 missing/conflicted candidate keys and 484 rationale discrepancies in the pre-fix snapshots. Normalization excludes whitespace, printed format labels and reviewed furniture; no clinical answers are inferred. All 92 expected question counts still match (4,863 records), and every key remains unconfirmed.

Browser QA imported the new synthetic PDF through bundled PDF.js, checked all three questions and full rationales, confirmed them, reloaded/reopened the saved exam, and inspected source coverage and unmatched structured-key warnings. The initial source-coverage fallback now displays the available blocks. No captured browser console errors. This pass did not manually repeat every interaction, shuffle or backup workflow; those remain covered by earlier browser evidence and the automated suite.

This is not a fresh extraction or visual review of every real PDF page, a full-corpus fidelity rate, or clinical validation. The remaining 24 exam versions and non-basic fields lack complete independent references. Real matrix reconstruction, numeric units, source exhibits and case-stage scope still need manual review. Private evidence: `samples/evaluation/fidelity-02/`; private runners: `work/fidelity-audit/`. No real exam content is added to published fixtures or source.


## Simplified setup and unverified grading — December 3, 2026

**196 automated tests passed, 0 failed**, including 25 new checks in `tests/practice-setup.test.mjs`. They separate content readiness from key checking, verify supplied-key scoring across single choice, SATA, select-N, numeric and matrix questions without mutating confirmation flags, and retain legacy/checked-only grading. Missing, invalid, unreadable, duplicate and partial matrix keys stay ungraded. Subset selection preserves excluded originals and validates order, IDs, position, responses, flags, grading mode and unverified score history through backups.

Browser QA at an isolated localhost origin used nonclinical built-in fixtures:

- The six-question PDF landed on compact setup with no questions, key controls, rationales or PDF in the setup view. It started without question or source-coverage confirmations.
- Choice shuffling preserved answer identities; two correct responses survived save, reload and resume. Submission showed **40% Unverified score (2/5)**, with the sixth question explicitly ungraded and rationales available afterward.
- Fix import hid key checkboxes and rationale controls by default. Explicit reveal showed the supplied key; hiding it removed these controls again. Original PDF pages appeared only after Show source.
- A deliberately unsupported question in the two-matrix demo remained saved. Start did not proceed until the user chose to leave it for later. The remaining matrix appeared as question 1 of 1 and scored **100% Unverified (1/1)** with the correct row selections.
- Export and restore retained both original matrix questions, the one-question completed attempt, its responses and Unverified score. Restored results identified the question left for later. The structured seven-question sample also reached setup without exposing answers.
- Native and orange ATI setup layouts were inspected. A temporary 375px viewport had a 360px document and scroll width (15px scrollbar), with no horizontal overflow; the viewport was reset. No captured browser console errors.

These checks do not certify every PDF layout, source exhibit, or clinical key. Parsed keys/rationales are hidden in the default workflow; source files and incorrectly extracted content are not automatically redacted. Historical test sections above describe earlier mandatory-review workflows and remain as historical evidence.


## Previous-question toggle — December 3, 2026

**204 tests passed, 0 failed.** Eight new checks in `tests/navigation.test.mjs` cover legacy/enabled navigation, every forward-only position and destination, range/type guards, saved enabled/disabled/legacy settings with subsets and shuffled choices, preserved responses and scoring, and rejection of malformed backup settings. No importer rules or clinical content changed.

Browser QA used the built-in six-question sample at an isolated localhost origin. The setup switch defaulted on and could be toggled off with Space. With it off, answering question 1 and advancing to question 2 disabled Previous and question 1 in both Native and ATI; later entries beyond the next question were also disabled. Save, reload and resume retained position 2, the first response, and forward-only mode. After submission, a new retake defaulted on: Previous returned from question 2 to 1, the question list jumped to 6, and Previous then returned to 5. ATI setup at a temporary 375px viewport had equal document and scroll widths (360px plus scrollbar), with no horizontal overflow. The viewport was reset and preview closed. No captured browser console errors. Backup behavior was checked by automated round trips, not another browser export/restore cycle.

## Complete-original fixes and browser retest — December 4, 2026

`node --test tests/*.test.mjs`: **241 passed, 0 failed**. The additional synthetic tests cover complete-file answer boundaries, bare labels, decorative metadata, numeric continuations/units, STOP/topic furniture, compact and colon-spacing key variants, nested rationale examples, explicit case ranges, authored ActualText, unresolved glyph rejection, single/multiple matrix reconstruction, and incomplete/ambiguous key rejection. `fixtures/complete-layouts.pdf` is a rendered, inspected three-page nonclinical fixture; its extraction snapshot exercises the PDF.js ActualText path with independently specified expected strings. Its intentionally different visible glyph and authored replacement are documented in the generator.

Fresh uploads through the actual browser used the same first 12 untouched complete originals, one PDF each. No separate keys or manual question repair. Exported backup source bytes match all original hashes/page counts. All 545 source question numbers are retained without extra/answer-section records; 531 supported items are usable with matching supplied keys. The 14 unsupported items remain saved and were explicitly excluded from attempts. Nine files have every question usable; three retain unsupported items.

Independent original-text checks matched 519 basic prompts/choices/types, 12 reconstructed matrix row/column/mode structures and supporting text, 518 letter keys, one numeric key with the same explicitly requested unit, and 12 complete matrix keys. All 12 matrix source pages were visually inspected. Printed cardiovascular Q35–40 context is preserved across exactly that range. The earlier Exam 3 Q45 worked-answer leak was checked in practice and is resolved.

All 12 passed start, enter response, save/exit, reload, resume with selections, and submission; all scores were labeled unverified. Native single-response and ATI multiple-response matrix controls were inspected, filled using supplied keys, and credited after submission. The synthetic complete PDF imported three questions/keys and scored 3/3 unverified in the ATI interface. The final colon-spacing compatibility change was regression-tested and replayed against browser-exported content: all semantic fields of all 545 questions are unchanged.

Private report and actual browser backup: `samples/evaluation/browser-originals-fixed-01/batch-01/`. Earlier split and complete-original baselines remain untouched. Remaining 64 originals are paused. Complete rationale-body equality, exhaustive exhibits, unseen layouts, and clinical correctness are not certified. The source-only fixture suite excludes real user exams.
