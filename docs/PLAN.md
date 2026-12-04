# Exam Studio: decisions and prototype plan

Last updated: December 4, 2026.

## GitHub publication authorized — December 4, 2026

All 76 distinct complete originals have finished testing. The user explicitly authorized uploading the current app to https://github.com/SleepyIus/exam-studio. The release includes application source, documentation, tests and synthetic fixtures. Real exams, browser backups and private audit evidence remain local. This lifts the former hold for this GitHub upload only; do not save hosted Sites versions or deploy to Sites without further direction. Publication statements in earlier checkpoints describe their status at the time.

## Organized practice features — December 4, 2026

Implemented the agreed question bank, Course → Exam block organization with archive/restore, independent custom exams from multiple sources, focused retakes and short sessions, a focused-keyboard reading bar, answer-choice strikeout, and adjustable reading size/spacing. Answers stay hidden before submission. Connected cases remain in source order with later updates on their original questions; uncertain relationships can be grouped explicitly. Older blocks and archived material are excluded from new selection by default.

**452 automated tests pass.** Actual local browser checks cover both themes, organization/archive behavior, mixed-source copies and PDF review, retakes, short sessions, saved progress, reading controls, highlighting, and fields. A six-exam backup restores all question/source/attempt/archive content (with new organization IDs); a partial forward-only attempt resumes intact. Parser version 11 is unchanged; the original 76-PDF evaluation below is the previous parser checkpoint, not a newly repeated run. Timers, notes/scratchpads, and expanded analytics remain deferred. These features are included in the authorized GitHub release.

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

## Next steps after the continuous local run

The requested implementation, focused cleanup, all-76 extraction regression, independent source comparison and representative browser/backup checks are complete. No further evaluation batch is pending in the current 76-file collection. The user has authorized the GitHub release described above. New layout families can expand held-out validation later; do not treat the current collection’s full playability as universal recognition. Physical iPad/touch validation remains outstanding.

## Earlier checkpoint: next 24 complete originals

The requested 24-file batch (queue positions 29–52) is complete and paused at frozen revision `7e164a15069bbfe1d904e787e1d786c8c0902ff3`, parser 6. All 24 underwent actual browser import, response/save/reload/resume/submit and backup validation. Fresh independent references cover all 975 pages. **1,507 question IDs retained; 1,396 app-playable; 111 held out; 1,078 supplied-key grades unverified.** Original hashes match. The four originally keyless files were not paired with another version's key. No application changes, external uploads, pushes or deployments occurred.

New failures: eight empty case records, four ordinary questions contaminated by a preceding bow-tie bank, one ordinary question falsely unsupported, two ordered responses incorrectly playable, four missing numeric keys, four false key conflicts, misplaced case material and five missing initial case associations in Q69–Q74. Of 1,088 playable questions in keyed originals, 909 rationale bodies match, 174 are missing and five are contaminated/truncated. All 43 playable matrix structures/modes/keys and the 1,078 supplied keys used for grading match independent references. Playability and question-ID counts do not establish import fidelity.

Recommended next sequence (not yet implemented):
1. Preserve this private baseline; reproduce case/exhibit and bow-tie boundary errors with synthetic fixtures and fix them without replacing saved user edits.
2. Correct false interaction recognition, including conservative handling of ordered responses until supported controls exist.
3. Repair numeric keys and false conflicts from numbered rationale steps; recover missing rationale styles and enforce rationale/appendix boundaries.
4. Run appropriate regressions and reimport affected originals; only then continue the remaining 24 originals when authorized.
5. Finish all original-file testing before considering publication. Linked-decision controls/scoring and full case-history design remain separate unfinished work.

Private report: `samples/evaluation/complete-originals-03/report.txt`; source and actual-browser comparisons are adjacent. No universal-layout, exhaustive unsupported/exhibit, or clinical-correctness claim. **52/76 tested; 24 remain.**

## Earlier checkpoint: context fix and focused cleanup

The user authorized the footer/context fix, regression tests and same-16 retest, and requested code cleanup. Parser version 6 classifies a case-stage footer only with its bottom-margin location, smaller text and same-line page number; it preserves excluded text and source references as page furniture. Genuine case headings/ranges and later chart updates remain usable. Cleanup extracts named footer/range helpers, consolidates repetition-key normalization and expands context-assignment logic. No broad rewrite, dependency, grading or interaction change was made.

**287 tests pass; all 31 application/test modules pass syntax checks.** Eleven new regressions cover six stage labels, genuine body headings, page-break headings, explicit ranges, later-update isolation, ambiguous footer evidence and a five-page complete synthetic PDF. The fixture was rendered/inspected on all pages and passed browser practice, save/reload/resume and 4/4 unverified scoring.

Fresh browser uploads of the same 16 full originals retain **640 questions, 374 playable keys and 266 unsupported items**. All **96 wrong context attachments are corrected**, with no other compared semantic-field changes. Independent source comparisons match 358 basic question fields, 16 matrices and 374 playable supplied keys/rationales. All 16 pass save/reload/resume/submit; the 53,565,060-byte actual UI backup validates and preserves original bytes and all 702 pages. The earlier 12 exams also pass semantic comparisons when replaying their saved extraction; they were not freshly uploaded again. Private evidence: `samples/evaluation/complete-originals-fixed-02/`.

Existing saved exams/edits remain untouched; reimport a copy or explicitly preview/apply a rebuild to use version 6. **28 of 76 distinct complete originals tested; 48 remain.** Next: agree on linked-decision banks, selection limits and scoring, including earlier case-history access, before adding that interaction and resuming untouched batches. The footer fix does not implement automatic unfolding-case history or any of the 266 unsupported questions. Preserve the prior baseline below.

## Earlier checkpoint: next 16 complete originals

The user selected a 16-file batch. Completed actual browser imports of queue positions 13–28 using complete original PDFs, with embedded keys/rationales, no separate key attachment and no manual import repair. App revision remained `ceffc5795c9d17a48d2b1f51c860b75c7f0dfb27`. Results: **640/640 question records, 374 playable supplied keys, 266 unsupported**, including 174 linked decisions and 28 linked multiple-response items. Independent references match 358 basic question fields, 16 matrix structures and all 374 playable keys/rationale bodies. All 16 pass explicit subset selection, answer/save/reload/resume/submit; source bytes and all 702 pages match. These are eight topic pairs in one broad layout family, not 16 independent layouts.

**New defect:** previous-page case-stage footers are attached as supporting information to source questions 19–24 in every file: 96 records, 70 playable. No shared case-history objects are created, and the supported subset excludes earlier unsupported stages. Prompt equality and playable counts therefore do not establish complete case-flow fidelity. No fixes were applied during this batch. Private report: `samples/evaluation/complete-originals-02/report.txt`.

**28 of 76 complete originals tested; 48 remain.** Pause before another batch. Recommended next sequence:

1. Fix footer/context association using a synthetic reproduction, then retest these 16 without overwriting this baseline or saved user edits.
2. Define linked-decision banks, selection limits, key associations and scoring before adding their controls and recognition. Evaluate access to earlier case updates alongside that work; retaining an unsupported record is not an implemented interaction.
3. Resume untouched complete-original batches with independent field comparisons, preserving each baseline and reporting unsupported content separately from extraction defects.

## Extraction recommendations from the other chat — implementation sequence

The user authorized completing the remaining recommendations in one run. The foundations and remaining implementation stages are now complete within the conservative limits described in `docs/EXTRACTION.md`. The same 12 originals were the regression set for this implementation checkpoint; the subsequent untouched batch is recorded above.

1. **Completed: preserve richer raw extraction data.** Raw decoded strings, normalized strings, full transforms, font metrics, direction, line-end signals, authored ActualText and stable source links are retained. Original PDF bytes remain unchanged.
2. **Completed: normalize coordinates.** Reading/display frames use full viewport transforms for rotation, crop offsets and UserUnit. Unsupported orientations remain available for review; source highlights follow display geometry.
3. **Completed: region-based layout analysis.** Geometry identifies mixed full-width headings, unequal/multiple columns and continuation regions without requiring a fresh question heading. Drawn boxes and tables remain atomic regions; isolated sidebar material stays separately reviewable. Single-column override and the earlier parser fallback remain available.
4. **Completed: vector graphics and table geometry.** Drawn edges, rectangular cells, wrapped labels, blank cells, marks and image bounds are retained. Closed, unmarked tables with clear matrix instructions and complete labels can feed the existing matrix controls. Merged, ambiguous and premarked cells remain unsupported; a drawn grid never establishes a key.
5. **Completed: tagged PDF and form evidence.** Linked headings/lists/tables corroborate geometry. Missing/broken tags fall back to text and geometry; conflicting tag order is flagged. Form names, values and bounds remain evidence, never inferred correct answers. Tags are not an authoring requirement.
6. **Evaluation completed; additional reader deferred.** Independent pdfplumber extraction and MuPDF.js package/license metadata did not establish an incremental recovery case worth another browser runtime. No dependency was installed. Revisit only with a reproducible primary text-extraction loss, then compare exact fields and measure the candidate's browser size/performance and licensing suitability.

**Diagnostics recommendation from the other chat: completed.** The optional source-review view shows raw/normalized text, source-block links, reading regions/order, drawn edges, cells, tags, form fields and image bounds, with local export. It reports what the reader returned and cannot prove extraction was lossless.

Latest verification: **276 automated tests pass**. Tagged/untagged eight-page fixtures and a separate three-page four-column/rotated-table family were rendered and inspected. Browser imports match exact expected fields. Both matrix selection modes score correctly; the form response does not supply a missing key. Export/restore preserves questions, extraction metadata and completed responses exactly. The same 12 original PDFs passed fresh browser import, answer, save/reload/resume and submit: **545 retained, 531 usable supplied keys, 14 unsupported**, with no changed compared semantic fields and byte-identical original PDFs across all 300 pages. The full 80,187,527-byte export passes backup validation. Private evidence: `samples/evaluation/layout-upgrade-01/`; prior reports are preserved.

Parser version 5 applies to new imports or an explicitly previewed/applied rebuild. Existing saved exams and edits are not automatically rebuilt. No AI, OCR, clinical answers, new interaction type or runtime dependency was added. Optional JSON/templates remain conveniences. Rich evidence increases backup size; individual exports remain available for the 100 MB restore limit. At this checkpoint, 64 originals remained; the newer batch above supersedes that queue count. These same-12 results are not a new full-corpus success rate.

## Completed fixes and same-12 browser retest

The user authorized fixing the complete-original failures before proceeding. Parser version 3 now recognizes bare question/choice banks and decorative badges, uses explicitly authored PDF ActualText instead of guessing glyph mappings, handles compound key headings/STOP boundaries, recovers compact embedded keys, matches complete question-local matrix keys, reconstructs labeled response banks and supported wrapped grids, and propagates explicitly printed case ranges. Unresolved text glyphs and ambiguous matrix structures block practice. Supplied keys stay unconfirmed; no clinical content is generated.

Fresh UI uploads of the same 12 untouched originals produced all 545 real question records, 531 usable questions/keys, and 14 retained unsupported items. All 519 basic field comparisons, 12 matrix comparisons, and 531 supplied-key comparisons matched independent source references. All 12 exported original PDFs match hashes/page counts, and all 12 attempts passed save/reload/resume/submit with unverified scoring. The earlier worked-answer leak is absent before submission. Nine exams have every question usable; three have unsupported items. Automated suite: 241 passing tests, including a three-page synthetic complete PDF exercised in the browser. A final key-label spacing compatibility fix preserves all semantic fields in the browser export.

Evidence: `samples/evaluation/browser-originals-fixed-01/batch-01/report.txt`. Previous complete and split baselines are preserved. Existing edited drafts/attempts are not silently rebuilt; users can reimport the complete PDF. Publish this verified revision to the existing private Site and back up source to the existing GitHub remote, excluding real exams and audit artifacts. **Pause before the remaining 64 originals.** Full rationale/exhibit equality and clinical correctness remain unverified. Next work should keep batches separate and use real complete files, with unsupported interactions handled explicitly.

## Earlier complete-original browser retest checkpoint

The user explicitly resumed testing of the **same first 12 using the correct complete originals**. Completed 12 actual UI file selections, one untouched original PDF per exam, with no separate key attachment or manual import repair. App commit remained `33b5e14eb6472b8447cd5f97c9509109c51e0581`. Exported embedded PDFs match the original hashes and page counts. Fresh independent PyMuPDF/Poppler references, rendered source-page samples, and start/save/reload/resume/submit on all seven start-enabled imports provide the evidence.

Results: 5 cannot start; 1 falsely starts on answer-section content; 5 partial/incorrect; 1 matches checked prompt/choice/type/key fields. Of 484 detected records, only 404 originate in question sections and 80 are answer/rationale entries. There are still 141 missing actual questions out of 545. The app marks 316 ready, including the false numeric item and a misclassified matrix. All 273 usable letter keys match sources. The false numeric item displays its worked solution during practice, directly violating the answer-hidden workflow. Seven completed attempts verify workflow persistence, not import fidelity. Full rationale/exhibit fidelity and clinical accuracy remain unverified.

Private evidence: `samples/evaluation/browser-originals-01/batch-01/report.txt` and adjacent JSON/source extraction/rendered samples. Queue: `samples/evaluation/browser-originals-01/queue.json`, complete and paused after 12; remaining 64 originals untested in this baseline. The split-file baseline below is preserved. No app code or deployment changed. Follow-up order: exclude answer sections and validate question identity before readiness; recognize bare numbering/choices and decorative headings; extract embedded keys; prevent matrix false readiness; associate shared case ranges; remove section/STOP text from choices. Use synthetic reproductions for implementation regressions and preserve this real-file baseline before fixes.

## Earlier split-file browser retest checkpoint

The user requested another test in batches using existing files. This checkpoint used the earlier 76 split questions-only PDFs, including those previously withheld for authorship confirmation, with each available companion key. Batch size is 12 and pause after each batch. Freeze app code during a batch and preserve baseline evidence before fixes. The later untouched-originals correction below supersedes the Downloads collection, not these historical results; the existing queue remains paused.

Batch 1 completed at commit `33b5e14eb6472b8447cd5f97c9509109c51e0581`: 24 actual UI PDF selections, original-byte hash verification, fresh independent PyMuPDF/Poppler references, rendered page spot checks, and start/save/reload/resume/submit on six startable imports. Results: 6 cannot start, 5 partial/incorrect, 1 passes checked question/choice/type/key fields. 545 source questions yielded 404 detected and 315 app-ready records; 273 usable letter keys matched sources. No complete-rationale, exhaustive-exhibit, clinical-accuracy, or universal-layout claim follows from this result. The app's ready count includes an incorrectly classified matrix.

Private report and machine-readable evidence: `samples/evaluation/browser-retest-01/batch-01/`. Queue: `samples/evaluation/browser-retest-01/queue.json`, paused with 64 exams remaining. Do not overwrite this baseline. Highest-priority subsequent fixes are bare question/choice labels, decorative headings, multi-column separate keys, matrix false readiness, shared-case range association, and removal of section/STOP text from choices. Missing-question warnings should remain answer-free. No app code or deployment changed in this retest.

## User's goal

The user and classmates create or assemble nursing practice exams with different AI tools, then save them as PDFs. Layouts vary between tools and between creators using the same tool. The user wants one simple, reusable tool that turns those documents into interactive exams and eventually supports the question formats encountered in ATI practice. Different designs mean different layouts, not necessarily different file extensions. Source authorship and the app's no-AI importer requirement are separate concerns.

## Decisions established in the conversation

1. Reusable app: upload new exams directly into the app and reuse saved exams.
2. Independent operation: the finished tool should work without returning to this chat.
3. No AI: use PDF text and position extraction, pattern matching, and validation rules. No AI usage fees or API keys.
4. Interface A selected: rebuild questions into a consistent exam interface. The original PDF is available for import review, rather than being the main exam-taking interface.
5. Prototype first: discuss the intended experience, implement a bounded prototype, then improve it against actual sample documents.
6. Existing authoring workflows: the audience includes people outside the owner's control. Do not require them to change how they write questions, use a particular authoring tool or PDF template, generate structured JSON, or use an app-based exam builder. Structured import and authoring aids remain optional. Improve rules-based compatibility with varied existing PDFs while preserving content and surfacing unresolved ambiguity; universal automatic conversion is not promised.

## Current workflow decision — December 3, 2026

The user found mandatory import review overwhelming and explained that checking answers before an attempt spoils studying. The default route is now **import → short setup → practice**. The source PDF remains available under optional **Fix import**, hidden until explicitly requested. Answer controls and rationales require a separate reveal action; source-coverage text is available only after showing the source.

The user explicitly selected **score using the supplied key, clearly labeled unverified**. This supersedes the original confirmed-key-only grading and mandatory review gates below for new attempts. Structurally valid supplied keys can grade without changing review/confirmation flags; unchecked results and recent history show Unverified. Missing, unreadable, conflicting, invalid, and incomplete keys stay ungraded. A checked-keys-only option and legacy attempt behavior are preserved. No answers or rationales are invented.

Content validation is independent of key validation. Unsupported or incomplete questions remain saved, and users must explicitly opt into practicing the usable subset. Attempts save source question IDs, grading mode, exact shuffled order, responses, and flags; backup validation rejects inconsistent selections. Results state how many questions were left for later. Complete source validation and clinical verification remain separate from starting a practice session.

The original implementation stages below are historical; this current workflow decision takes precedence where their review or grading rules differ.

## Implemented initial prototype scope

### Upload

Select the practice PDF and optionally a separate answer key. Extract selectable text with page and position information. Detect numbering, answer choices, instruction phrases, repeated page furniture, and key sections using multiple rules.

### Review

Show source pages alongside extracted questions. Allow editing question text, choice text, question type, selection count, correct answers, and supplied rationales. Support correcting split/merged questions. Flag ambiguity and preserve corrections.

### Exam

One question at a time with appropriate answer controls, Previous, Next, Flag, Submit, and a navigation list. Keep related patient information and exhibits accessible when supported. Hide the answer key until results.

### Results and persistence

Show responses and key-based results. Preserve source rationales. Leave questions without a confirmed key ungraded. Allow retaking a saved exam. Save locally on the current device/browser and provide export/import for backup or transfer.

### Initial question types

- Single-answer multiple choice.
- Select all that apply.
- Select a specified number of answers.
- Numeric entry.

The initial scope above has since expanded to matrix/grid, linked decisions, bow-ties, cloze/drop-down and ordered-response controls, with bounded automatic recognition. Drag-and-drop, text/table highlighting, hot spots and universal case-study/trend reconstruction remain planned. Shared case text and cropped exhibits can also be linked manually to selected questions.

## Rules and validation

Combine numbering, indentation, page positions, label sequences, and nearby question text. Do not treat every numbered line as a question. Preserve multi-line choices and questions spanning pages. Distinguish multi-column layouts from table rows.

Check for duplicate or missing question numbers, unassigned content, invalid or unmatched answer-key references, truncated questions, missing choices, and conflicting question-type cues. Checks help detect mistakes but do not prove the clinical or semantic correctness of an import.

Scanned PDFs and visually complex NGN questions may require manual setup. Never promise universal automatic conversion.

## Testing plan

Use synthetic PDFs with different designs: one column, two columns, wrapped choices, page-spanning questions, separate answer keys, and ambiguous numbering. Compare exact expected question text, options, types, and key mappings. Verify grading, unanswered questions, ungraded questions, save/reload, and export/import. Check the full interface in a browser.

The user's local nursing files were searched on December 3, 2026. The initial broad collection contained 847 PDFs. The first pertinence filter produced **134 exams, quizzes, and substantial clinical question sets, plus 1 matched companion key** in `samples/nursing/`. That 135-file library is now preserved as historical discovery and baseline evidence. It retains exams previously classified among study material, including 16 forty-question topic exams. The earlier 712 removed files were duplicate sample copies; matching external originals were verified before removal and remain untouched. The later provenance curation deletes no files.

`index.html` is searchable; `START_HERE.md` selects 12 contrasting examples. `manifest.json` preserves source locations, checksums, question-page hints, key markers, candidate companion associations, and prototype limitations. `omitted-files.json` records exclusions. All 135 retained files match their recorded SHA-256 hashes. Distinct answered/unanswered and re-rendered versions remain separate. Three files exceed the 20 MB import limit, and scanned or advanced-format exams remain useful examples without implying current automatic support.

The search enumerated 10,588 PDF-named paths, grouped local duplicates, and extracted text from 4,559 PDFs (118,442 pages). It did not inspect 199 cloud placeholders or protected app libraries. Image-only nursing question collections were added through selected visual checks; unconfirmed candidates were omitted during the later filter. The audit is a discovery aid, not a guarantee of exhaustive question recognition. No clinical answers or key mappings were validated. Continue to use synthetic fixtures for automated tests; actual samples and their private index remain excluded from Git. The first 12-file baseline evaluation has now exposed substantial recognition limits; it does not establish a corpus-wide accuracy rate.

## Open decisions

- Numeric matching now uses an editable absolute tolerance (default zero); any automatic rounding policy remains undecided.
- Prototype multiple-response scoring uses exact-set matching. Partial credit and future NGN scoring remain undecided.
- Prototype correction supports add/remove/split/merge, cropped exhibits, and explicit shared-information links. Automatic table interpretation, automatic case-stage reconstruction, and advanced controls remain future work.
- Whether classmates will eventually use the app, and whether cross-device synchronization is needed.

## Initial implementation state

The user resumed implementation on December 3, 2026 with “We can proceed now.” Prototype 01 was implemented in `dist/` as static HTML/CSS/JavaScript with bundled PDF.js 5.4.624. No backend, AI service, model call, or secret is required. The registered private Sites project is retained in `.openai/hosting.json` for publication.

The library, PDF import review, all four initial question interactions, exam navigation, local persistence, results, retry, and JSON export/restore are working. Backups retain source PDFs, corrections, active/latest attempts, and recent score summaries. Every question must be reviewed; missing keys remain ungraded. Numeric tolerance defaults to zero, and multiple-response scoring is exact match rather than ATI partial credit.

Recognition rules cover numbered prompts, common choice labels, inline choices, two-column ordering, repeated headers/footers, page-spanning text, and answer-key sections or separate key files. Ambiguous and unassigned text is surfaced for review. Full source PDFs remain accessible; attaching pages as exhibits is manual. No OCR or advanced NGN interaction has been implemented.

Eighteen automated checks passed using synthetic material during implementation. Browser verification exercised actual PDF.js import, all four interactions, save/reload/resume, flags, submission, ungraded questions, export/restore, and a two-column PDF. The private nursing library remains excluded from automated tests and publication. The full refined 94-file baseline is now complete and documents substantial recognition failures; no importer fixes have yet been applied.

## Next iteration

1. Keep expanding independent field-level references across layout families; matching question counts alone is not sufficient.
2. Prioritize additional interaction controls separately from automatic PDF recognition: ordering, drop-down, and bow-tie need explicit data models and grading decisions; matrix now has a manual setup model.
3. Improve incomplete or ambiguous multi-exam keys, table/exhibit associations, and case-stage boundaries using synthetic regression fixtures based on observed structures.
4. Consider local OCR, offline installation, and synchronization only as separately scoped features; no AI calls are required by this prototype.

## Codex project

The local project is **Practice Exam Studio**. Its folder and planning/build chat are organized together. Keep project organization separate from application storage and hosting; internal chat/project identifiers are not needed in these source notes.

## Batch evaluation checkpoint — December 3, 2026

The user explicitly requested testing all samples in groups of 12 and chose to pause after each report. Batch 1 used the 12 starter files (11 exam/question documents and one companion key), with source hashes verified. Eleven files passed the size gate and had every page extracted; the 45.64 MiB scan was rejected by the 20 MiB gate. The application source remains unchanged.

Observed dispositions: 0 completely clean conversions, 3 mostly intact imports needing cleanup, 6 major recognition/key failures, 2 unsupported/mixed-format documents, and 1 size-blocked scan. These are file-level outcomes for a deliberately varied sample, not a statistical accuracy estimate. The two 80-question files are versions of the same exam.

Key findings: section headings contaminate choices/rationales; checkbox prefixes hide choices; answer sheets and solution sections become false questions; punctuation-free numbering is missed; question/answer columns leak keys into prompts; numeric intent is often missed; timestamps can become false answer-key entries. Advanced-format detection also fails when question boundaries are not recognized. All keys remain unconfirmed; none were automatically graded.

Full field comparisons on the two 80-question files and 20-question Kahoot file found six contaminated choices in each 80-question version and two contaminated rationales in the Kahoot file; its 20 source-key associations matched. Other failures were confirmed with independent source text and visual page spot checks. Clinical correctness was not evaluated.

Private evidence and report: `samples/evaluation/batch-01/`. Remaining queue: `samples/evaluation/queue.json` (12 evaluated, 123 pending, paused for review). The batch runner and Node resource-loading adapter are in ignored `work/batch-evaluation/`. Keep real materials out of synthetic CI fixtures; future fixes should use synthetic documents reproducing the structural failures. No fixes or deployment were part of this baseline evaluation.

## Source-scope curation checkpoint — December 3, 2026

Primary evaluation targets complete nursing practice exams locally authored or assembled in the user/classmate AI workflow, including separate keys, rationales, questions-only versions, and useful annotated variants. Preserve differences in numbering, choice labels, typography, columns, page breaks, tables/exhibits, and answer placement. Selection must not depend on current parser success or supported interaction types. Relevant advanced ATI/NGN examples remain in scope with support limits labeled separately.

The private catalog at `samples/curated-ai-exams/` classifies the historical 135 PDFs as **94 retained, 24 excluded, and 17 needing confirmation**. Retained: 92 exam/question-document versions, one companion key, and one related rationale document; 27 retained variants contain annotations. Decisions use authoring code, local output provenance, document evidence, and exact normalized base-text equivalence. No AI vendor or creator is inferred from visual style. Different AI-tool and multiple-classmate coverage remain unverified.

Commercial workbooks, verified platform exports, third-party question collections/scans, and LMS results are excluded. Generic textbooks and lecture notes remain outside scope. These are source categories to verify, not filename rules. Two exams locally rebuilt from existing decks are retained as assembled-exam layouts with their derivation recorded. A platform-named sheet and textbook-referencing case-study/combined-guide documents remain uncertain where authoring evidence is missing. The broad 847-entry inventory and earlier omission decisions remain traceable; those historical decisions were not silently recast as new provenance findings.

Representative retained designs include conventional lettered choices and checkbox prefixes; numbered and slash-labeled prompts; source IDs; wrapped content and page transitions; separate and trailing keys with multiple-column tables; option-level rationales; matrices, bow-ties, cloze banks, ordering, text/table selection, linked decisions, and unfolding cases. Some card-style quiz designs remain on the confirmation list. Excluded platform question/answer columns do not establish intended-workflow two-column exam coverage.

Batch 1 scope is now **6 retained, 4 excluded, and 2 uncertain**, recorded in `samples/curated-ai-exams/batch-01-scope.json`. The original 12 outcomes remain unchanged and are not an intended-workflow accuracy measure. The separate proposed remaining queue contains **88 retained files**, follows historical ordering after source filtering, and is paused/not activated. It references original source hashes, not new blank derivatives. Companions and related versions must not be counted as independent exams.

That curation initially produced 76 split questions-only PDFs plus 72 key/rationale PDFs in Downloads. This interpretation of blank was subsequently corrected by the user: the current collection contains complete untouched originals, as recorded below. The split derivatives remain archived intact. Blankness does not establish AI-workflow provenance, so the study folder and the primary evaluation catalog serve distinct purposes. All real exams, private manifests, and audit evidence remain excluded from Git and deployment.

## Batch 2 checkpoint — December 3, 2026

The user's “Can we continue with the tests” authorized resumption using the refined source scope. Activated a separate `samples/evaluation/queue-ai-authored.json` from the proposal, preserving the historical queue, proposal and Batch 1 evidence. Ran the next 12 retained originals through the unchanged production importer, with asset loading adapted for Node.

All 528 pages were extracted. Independent source text confirms 40 question headings and 40 rationale/key headings per file: 480 question entries across the twelve versions. Of these labels, 243 are Choose one, 12 Select two and 12 Select all that apply (267 basic labels); 213 use advanced labels. Full case/context support is distinct from the basic control type.

All twelve PDFs have the same major boundary failure: slash-numbered main headings are missed, while the three numbered rows inside a matrix become false questions. The third record absorbs later question content and contains 24–168 choices over 4–20 pages. None of the 480 main question entries is correctly segmented; all 36 false candidates fail validation. No key candidates or confirmed graded answers are produced. Unsupported-format detection reports zero unsupported records because the genuine headings were missed. Advanced interactions remain separately unsupported.

Validated the source IDs and keys' heading sequences against independent hash-matched PyMuPDF text, rendered 24 first-question/matrix pages, and visually inspected the matrix page for each of seven topic groups. Five Form B/November 29 pairs have identical extracted text after normalizing those version labels and whitespace. Therefore the twelve-file result demonstrates one recurring layout-family defect, not twelve independent failure modes or a population accuracy estimate. Clinical correctness was not evaluated.

Private report and evidence: `samples/evaluation/batch-02/`. Active-queue state: paused for user review before Batch 3, 12 newly evaluated, 76 pending; including six retained historical files, 18 of 94 in-scope files have evidence. Production code hashes match the baseline. No application change or deployment was made.

## Full baseline completion checkpoint — December 3, 2026

The user's “Now I want you to continue with everything in one go” superseded the earlier pause-after-each-batch preference. Completed Batches 3-9: 76 original files and all 3,001 pages. The active queue is complete with no pending files. Including retained historical evidence, all 94 scoped files (92 exam versions, one key and one rationale companion) cover 3,685 pages and 4,863 main question entries across versions. Historical and proposed queues remain unchanged.

No exam version converted fully cleanly. Three questions-only 80-question versions need six choices cleaned up. Three additional 80-question versions recover most question content but share those six errors, miss Q16/Q76 keys and lose supplied rationale bodies. The other 86 exam versions have substantial structural, key association or mixed-interaction failures. Both companions fail reliable automatic key attachment; the multi-exam rationale document is not counted as a standalone exam.

New evidence confirms answer sheets and rationales becoming extra questions, missed slash numbering, matrix rows becoming false starts, checkbox choices missed, and confidence/section text leaking into choices. A wrapped age (`11. No later...`) splits Q72 in three Form A versions. A contents page range (`2-11`) becomes a false numeric key in the rationale companion. Dates, GTPAL and multi-part responses exceed the single numeric control. These failures affect basic questions as well as unsupported advanced formats.

All originals matched their recorded hashes. Independent source-text checks cover every file; 24 pages from 19 files were rendered and visually inspected in this continuation. Full question-field comparisons cover four additional 80-question versions, and all 240 supplied key-letter associations in the three keyed versions were compared. Other failed files have structural and selected-content evidence, not exhaustive every-field correctness scores. Clinical validity and browser behavior per document were not re-evaluated.

The 94 PDFs form 67 groups after full extracted-text comparison with whitespace and exact Form B/November 29 labels normalized; this is not an independent-layout count. Private report: `samples/evaluation/baseline-report.txt`; detailed records: `baseline-summary.json` and the batch directories. All keys remain unconfirmed. Production code, original sources and private hosting are unchanged; fixes are the next implementation phase, separate from this completed baseline.

## Prototype 02 implementation — December 3, 2026

Implemented the requested improvements in the existing static app, retaining its private Sites identity and local-only PDF processing:

- A source-block ledger with classification reasons, page links, filters, unassigned-content correction, and an explicit coverage-review step. It accounts for extracted text; images still require visual review.
- Document/section/question identities and scoped key attachment. New key candidates and affected questions always require confirmation.
- Preview/apply literal repeated-text corrections and a one-operation review snapshot for undo. The snapshot is session-only and restores the whole previous draft, including its attempt.
- Validated reusable layout settings for page ranges, numbering style, columns, and literal exclusions. Every application rebuilds a preview and resets review; it never assumes a saved layout is correct for a new PDF.
- Explicit shared-information links and stage-specific updates; cropped source exhibits with preview, removal, and range sharing. Sources remain in the backup.
- Structural parser improvements for observed heading families, matrix rows, cover counts, wrapped numbers, checkbox labels, answer sheets, furniture, table keys, and supplied rationales. Unreadable structured keys remain separate from neighboring rationales.
- Synthetic regression coverage expanded from 18 to 49 checks. Independent replay of 94 retained files and four full-field comparisons is saved separately under `samples/evaluation/improvement-01/`.

At this checkpoint, the player supported multiple choice, SATA, select-N, and numeric entry. Matrix support was added in the later update below. A preserved/flagged advanced question is not an implemented advanced interaction. The 92/92 expected-count result is not a universal import guarantee or a fully-clean conversion result. Full rationale/exhibit fidelity and clinical correctness were not audited across the corpus.

## Native and ATI themes — December 3, 2026

Added a global Theme selector with Native (default) and ATI. Native retains the established Exam Studio design. ATI uses a blue/gray palette, flatter panels, visible radio/checkbox controls, and a focused practice workspace with the library sidebar hidden during an exam. The theme selector and Save & exit remain available.

Themes share the same app, content, scoring and interaction controls. Switching updates appearance without rebuilding the current view or resetting entered answers, review edits, navigation or progress. The preference loads before styles paint, is remembered in localStorage for this browser/site, and synchronizes across same-origin tabs. Unrecognized settings fall back to Native; unavailable preference storage leaves the current session usable. Exam backups remain independent of this appearance preference.

The ATI appearance is inspired by the assessment example in ATI's student help, not a pixel-identical reproduction or a change to supported question formats/scoring. Reference: https://nextgen.atitesting.com/Product%20Help/Student%20Help/start_the_assessment.html

Validation: the existing 49 checks pass. Browser checks cover both themes, saved preference/reload, unchanged review text and selected/numeric answers, keyboard selection, library/review/practice/results, and a 390px layout without horizontal overflow. Private audience and locally processed PDFs are preserved.

## Matrix, guided review, and assessment layout — December 3, 2026

Implemented the next agreed pair of improvements and the user's clarification that ATI means the screen used while taking an assessment:

- Manual matrix editor, single/multiple selection per row, stable row/column IDs, answer confirmation, exact-match whole-question grading, and backup validation. Incomplete responses count as unanswered; missing/unconfirmed keys remain ungraded. Partial keys block confirmation until completed or cleared. Basic attached keys never automatically populate matrix keys.
- Prioritized guided review tasks, automatic advancement to pending questions after confirmation, source-block tasks, and PDF coordinate highlights. No automatic confirmations or invented corrections.
- White assessment workspace, red top line, patterned divider, simple answer controls, top Flag/Questions controls, and gray Continue navigation. Native remains available without resetting in-progress answers. The screen truthfully identifies this as untimed practice; official ATI timing and partial-credit scoring are not implemented.
- Separate synthetic matrix demo with its source key on page 2. This is preconfigured demonstration data, not evidence of automatic table recognition.

Validation: 67 automated checks pass. Browser checks covered both matrix modes, incomplete key rejection, row removal, confirmations, Native/ATI switching, save/reload/resume, 2/2 scoring, export/restore, the guided queue, source highlights, and phone layout. No new real-corpus accuracy claim is made. Next interaction work remains ordering, drop-down, and bow-tie, separately from recognition.

## Automation pause and resumption — December 3, 2026

The user authorized structured exam-file import, a reusable creation prompt, and conservative PDF matrix extraction, then requested a safe pause before device sleep. Work was saved with 99 passing tests and no publication. The user's “you can continue now” resumed that work; the pause is superseded.

## Structured import and matrix recognition completed — December 3, 2026

- Added the versioned `exam-studio-exam` v1 format, schema download, reusable creation prompt, and seven-question nonclinical example. The same local validator checks the published schema and semantic references, with no remote schema loading or AI calls.
- Added JSON/PDF file routing, import preview, required source attachment for page/exhibit references, optional real fingerprint verification, actual page-bound checks, retry/cancel without partial saves, original JSON viewing, and source citations/instructions.
- Explicit checked-exam confirmation can confirm all valid structured questions together after an unchecked acknowledgement. Candidate keys never self-confirm; missing keys stay ungraded. Existing per-question confirmation remains available.
- Added conservative PDF matrix reconstruction for delimited/Markdown tables and aligned text-marker grids. Clear row-mode instructions, complete cells, unique labels, and exact explicit row-key references are required. Ambiguous or pre-marked tables remain preserved for manual setup. Linked case stages are explicit structured references, not inferred clinical relationships.
- Retained Native/ATI themes, local storage, exact-match scoring, and source/attempt backup behavior. Fixed repeated JSON source rendering, source labels, attachment-retry handling, visible filename warnings, and inherited-property type validation.
- Verification: 102 automated checks, actual PDF.js extraction and browser import of a two-page synthetic fixture, all interaction families, explicit confirmation gates, 6/6 scoring plus one ungraded question, shared-stage isolation, exhibit rendering, save/resume, source validation errors, and narrow-layout checks. See TESTING.md for exact coverage and limits.

The requested update is complete and prepared for publication to the existing owner-private Site. Further interaction work (ordering, drop-down, bow-tie), OCR, automatic case reconstruction, and additional real-corpus fidelity audits remain separate future tasks.


## Orange ATI appearance correction — December 3, 2026

The user reported that the ATI theme still did not match the color or feel of ATI, then clarified that orange is the familiar color. This supersedes the earlier blue/gray and red-strip design choices. The exact ATI product/version remains unspecified; the user's orange preference takes precedence over the blue/white public-guide examples.

Implemented an orange header and main actions, neutral utility bars, white question area, flat controls, orange selected-answer treatment, and matching library/import/results/modal styling. ATI library navigation is horizontal; Native retains its established layout. Consolidated ATI rules into themes.css to remove conflicting overrides. No scoring, parser, storage, or interaction behavior changed. Public references reviewed for layout context: ATI's older Student Help assessment example and the TEAS institution quickstart guide; neither is claimed to establish the user's exact screen.

Validation: all 102 existing checks passed; browser checks covered library/review, single-choice/SATA/matrix controls, navigation, Native/ATI answer preservation, persisted ATI preference, and a 375px content viewport without horizontal overflow. A screenshot of the orange assessment is retained under ignored work/ati-theme/.

## Private GitHub repository — December 3, 2026

The user authorized creating the repository in their signed-in GitHub account. Created `SleepyIus/exam-studio` with private visibility and uploaded the existing `main` branch and commit history. The initial GitHub head matched local commit `a28c302c88fc558d7b4351ed2d68d13be68f1bcf`. Configured the local `github` remote for future pushes; synchronization is explicit, not automatic.

Only tracked project files are included. The checked history contains no real files from `samples/` (only `.gitkeep`), `work/`, or `.env` files. Existing Sites hosting and its private audience remain unchanged, and GitHub Pages is not enabled. Browser-local libraries and attempts still require the app's export/restore workflow. No application behavior changed in this repository setup.


## Optional choice and matrix-row shuffling — December 3, 2026

Implemented the discussed first version after the user's “Lets proceed.” New-attempt setup has separate choice and matrix-row toggles, initially off, with eligible counts and fixed-order reasons. Resume bypasses setup; cancelling a retake preserves prior results. Question/case-stage order and matrix columns are fixed.

The new `shuffle.mjs` applies Fisher–Yates to eligible presentation lists without mutating questions or keys. Original choice labels and matrix row/column IDs remain response/scoring identities. Attempts store versioned settings and full permutations for eligible questions. Display letters are reassigned A–Z; results include source labels and a source-to-attempt map beside unchanged rationales. ATI choice letters are now visible so its controls and results use consistent labels.

Conservative wording rules, recognized scales/ranges, attached exhibits, and a manual per-question order lock exclude choices from shuffling. Matrix rows require explicit independence confirmation during review and pass additional sequence checks. Content/shared-information edits clear independence. Rules cannot certify semantic independence; per-question review remains necessary. No new clinical answers, AI calls, advanced interactions, or automatic source interpretation were introduced.

Validation: 147 automated tests pass, including 45 new shuffle checks; all 24 permutations for each supported choice family preserve scores, both matrix modes retain keys/columns, legacy attempts remain compatible, and malformed saved orders are rejected. Browser verification covered both themes, setup/cancel/defaults, dependency and manual exceptions, selection limits, shuffled matrix modes, reload/resume, 8/8 plus one ungraded result, original-label mapping, actual export/restore, source-content preservation, source-order retakes, independence reset after edits, and narrow layout. See `docs/TESTING.md`. Existing private Sites hosting and the GitHub repository remain the release destinations; the repository's updated visibility is recorded below.

## Replacement GitHub repository — December 3, 2026

The user deleted the original private repository after seeing an upgrade prompt and recreated `https://github.com/SleepyIus/exam-studio` as public. Respect the user's preference to avoid a paid GitHub plan. Verified the replacement's public visibility and its `main` head at `64dcc981da14dc9cddfdea3f4f80c55420c1d5ee`, containing the shuffle update. The existing `github` remote still points to the correct address; no reconnect or code re-upload was needed.

GitHub Free supports public and private source repositories, but GitHub Pages on a private repository requires an eligible paid plan. Public repositories support Pages on GitHub Free. The exact prompt was not observed, so Pages is a likely explanation, not a confirmed cause. At verification, Pages was not enabled on the replacement. The existing Sites app retains its private audience; no hosting, access, or billing settings changed in this check. Real samples and browser-local exam data remain outside the repository. References: [GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).


## Fidelity audit checkpoint — December 3, 2026

The user authorized deeper testing with the existing exams. Re-hashed all 94 retained originals and replayed cached PDF.js geometry without changing historical evidence. Independent PyMuPDF references now cover 2,569 basic-choice question records across 68 exam versions, 2,596 explicit type labels including numeric, and 2,257 supplied letter-key/full-rationale associations. Following fixes, these checked fields match; before, four question records, three type labels, 145 candidate key associations and 484 rationale bodies differed. This is a subset audit, not a fully-clean conversion rate, an independent-sample accuracy estimate or clinical validation.

Fixed trailing key/scoring-heading recognition, range-decorated key headings, Review-number rationale identities/source pages, geometric key-column separation, nested matrix/cloze key isolation, table/rationale state transitions and reference-appendix boundaries. Ambiguous structured/unit-bearing keys still require manual review. Fixed the source-coverage filter fallback observed during browser QA. All 92 expected exam counts and 4,863 records remain intact; zero keys are automatically confirmed.

171 tests pass, including 24 new nonclinical regressions and an actual synthetic PDF/independent geometry fixture. Browser checks cover import, three complete question/key/rationale records, review confirmation, persistence on reload, unmatched-key warnings and the coverage fallback. Real samples and detailed audit evidence remain private in `samples/evaluation/fidelity-02/` and `work/fidelity-audit/`.

Next: extend independent references to the remaining 24 exam versions and to numeric units, matrices, case stages and exhibits. The real corpus still yields no automatic matrix reconstructions under the current conservative rules. Keep interaction support separate from recognition; do not relax those rules without cell-level reference evidence. Reimport or explicitly rebuild existing drafts to apply new rules; never overwrite saved user corrections automatically.


## Simplified setup implementation

Implemented the current workflow decision in both Native and ATI themes. The normal setup contains one primary Start action and optional answer shuffling. Grading preferences, key attachments, matrix-row shuffling, and export are under More options. Editing, source inspection, coverage, bulk corrections, and explicit answer confirmation remain available outside the default study path. Known structural errors block only their affected questions; missing required PDF attachments block starting.

196 automated checks pass, including 25 new checks for supplied-key grading across all five interaction families, mixed verification states, missing/invalid keys, subset retention, backup compatibility, and malformed saved attempts. Browser verification covers the sample PDF without review, shuffle/save/reload/resume, result labeling, explicit source/key reveal, incomplete-question opt-in, and a correctly scored matrix subset. Detailed evidence is in TESTING.md.


## Previous-question toggle — December 3, 2026

Added **Allow previous questions** to the short setup screen, enabled by default for each new attempt. Turning it off makes practice sequential: Previous and earlier question-list entries are disabled, and the list cannot skip beyond the next question. The navigation handler enforces the same rule as the controls, with bounds checks and protection against overlapping navigation clicks. A brief forward-only note appears during the attempt. Results still allow reviewing every question after submission.

The setting is fixed for that attempt and persists with position, responses, choice order and subset IDs through save/resume and backup/restore. Legacy attempts without the setting keep their original navigation. Users can choose again when starting a retake. Both Native and ATI themes support the switch, including keyboard operation and narrow screens.

Validation: 204 automated checks pass. Eight added navigation tests cover enabled/legacy behavior, first/middle/last positions, invalid destinations, subset backup fidelity, response/scoring preservation, and malformed settings. Browser checks verified both states, previous and list controls, theme switching, reload/resume, retakes and phone layout.


## Untouched-originals collection correction — December 3, 2026

The user clarified that blank means the default unanswered source PDF without handwriting, added annotations, filled learner responses, or other added content. It does not mean removing original keys, rationales, instructions, exhibits, or other authored content. Preserve each source PDF intact; do not split, rewrite, clean, or merge it. An originally separate companion key stays separate.

Rebuilt the Downloads collection with the complete sources for the previously reviewed 76 clean standalone nursing exam versions plus the one originally separate companion key: **77 PDFs and 2,769 original pages**. All 77 output hashes equal their recorded source hashes; fresh PDF inspection found no annotations or filled form fields in the selected files. Book/workbook collections and annotated/completed copies remain omitted. Original questions-only versions remain as originally issued.

The previous split collection is preserved intact in a sibling Downloads archive. The private current manifest and historical-path relocation map are in `samples/downloads-collections/`. Original source files, source-scope catalogs, and historical evaluation evidence/queues remain unchanged. The earlier browser retest refers to the split derivatives; consult the relocation map before using its old paths. Do not substitute complete originals into that historical baseline. The collection correction itself did not authorize or perform an evaluation batch. The user's subsequent explicit request authorized the separate complete-original retest now recorded at the top of this plan. No application code, Git publication, or hosting change was made.
