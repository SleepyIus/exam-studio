# Practice Exam Studio

A reusable, browser-based practice-exam tool. Import a PDF or a structured exam JSON file, choose your practice settings, and start a clean interactive exam with answers hidden. Parsing uses local rules and validation: no AI service, model, API key, or AI usage fee.

The intended sources are nursing practice exams that the user and classmates create or assemble with different AI tools. Layouts can differ between tools and between creators using the same tool. AI-assisted source creation does not change the requirement that this app's importer use rules and validation without model calls.

The intended audience also includes people whose question-authoring workflow the project owner does not control. They must be able to keep their existing authoring tools, wording, and PDF layouts. A prescribed template, creation prompt, structured JSON export, or app-based exam builder must not become a requirement for PDF import. Those can remain optional conveniences; improving compatibility with varied existing documents is the priority. This requirement does not imply reliable automatic conversion of every PDF; ambiguous or unsupported content must remain preserved and clearly identified.

## Case-context fix and code cleanup — December 4, 2026

Parser version 6 separates changing case-stage footers from real case information using bottom-margin position, smaller type and a neighboring page number. Footer text remains in source coverage with its source references. Genuine case headings, explicitly printed ranges and later chart updates remain intact. Focused cleanup names these rules, consolidates repeated-text normalization and makes context assignment easier to follow. No dependency, grading change or new interaction was added.

**287 automated tests pass.** Fresh browser uploads of the same 16 complete PDFs retain **640 questions, 374 playable supplied keys and 266 unsupported items**. All **96 incorrect context attachments are corrected**; compared prompts, choices, types, keys and rationales are unchanged. All 16 pass save/reload/resume/submit, and their source hashes and 702 pages match. Independent comparisons cover 358 basic questions, 16 matrices and 374 playable keys/rationale bodies. The actual browser backup passes validation. The five-page synthetic case fixture also passes browser practice and scoring; replaying the earlier 12 exams' saved extraction shows no semantic changes.

Private report: `samples/evaluation/complete-originals-fixed-02/report.txt`. **Reimport a copy of the complete PDF to use the fix; saved exams and edits are not automatically replaced.** Full unfolding-case history and linked-decision controls remain future work. **28 of 76 distinct originals tested; 48 remain.** Next: define linked-decision controls and scoring before implementation. The baseline below is preserved.

## Earlier next-16 complete-original baseline — December 4, 2026

Tested queue positions 13–28 through actual browser uploads at frozen revision `ceffc5795c9d17a48d2b1f51c860b75c7f0dfb27`: one untouched complete PDF per exam, including its authored key and rationales. **640/640 source questions retained; 374 playable with supplied keys; 266 unsupported.** All 16 files passed explicit subset selection, response entry, save/reload/resume and submission with unverified scoring. All embedded source hashes and 702 page counts match.

Independent comparisons match 358 basic prompts/choices/types, 16 matrix structures, and all 374 playable keys and rationale bodies after whitespace/Unicode normalization. **A context defect remains:** the preceding page's case-stage footer becomes supporting information on 96 records, including 70 playable questions. Thus playable counts are not clean-import counts. Unsupported items include 174 linked decisions and 28 linked multiple-response questions; neither interaction is implemented. These files are eight topic pairs in one broad layout family.

No application code changed during this test batch. Private report: `samples/evaluation/complete-originals-02/report.txt`. **28 of 76 complete originals tested; 48 remain.** Pause before another batch. Next priority is the footer/context association, followed by an explicit linked-decision interaction and grading design. Earlier checkpoints below retain their historical results and queue counts.

## Layout extraction upgrade — December 4, 2026

Completed the remaining implementation stages from “Improve Exam Studio without AI.” Parser version 5 adds region-based reading order for mixed, unequal and multiple columns, continuation pages and full-width headings; preserves boxed/sidebar material; extracts drawn table edges and empty cells; and uses tagged headings, lists, tables and form fields as optional evidence. Clear, unmarked matrix tables can become existing matrix controls when their instructions, labels, cells and source associations validate. Printed marks and saved form responses never become answer keys.

The optional extraction diagnostic view now shows reading regions, vector edges, table cells, image/form bounds and linked tags alongside raw text/source links. The normal **upload → setup → practice** flow stays unchanged. Reimport a copy to capture the new evidence; existing saved exams and user edits are not silently rebuilt.

Verification: **276 automated tests pass**. Fresh browser uploads of the same 12 complete originals retain **545 questions, 531 usable supplied keys and 14 unsupported items**. All compared semantic fields match the previous checkpoint, original PDF bytes/page counts match, and all 12 pass answer/save/reload/resume/submit with unverified scoring. Tagged and untagged synthetic PDFs, plus a separately designed four-column/rotated-table validation family, pass exact-field checks. Browser matrix scoring, Native/ATI controls, diagnostic alignment and backup restoration pass. Private evidence: `samples/evaluation/layout-upgrade-01/`.

The secondary-reader recommendation was evaluated using an independent local reference reader and browser-package metadata. No additional recovery case was demonstrated, so no new runtime dependency was added. This does not establish universal PDF support. Merged/marked/ambiguous tables, complex clipping, unsupported interactions and scans still require manual handling. At this checkpoint, 64 originals remained; the newer batch above supersedes that queue count. See [extraction design and limits](docs/EXTRACTION.md).

## Earlier extraction foundations — December 4, 2026

Implemented the first two extraction recommendations from “Improve Exam Studio without AI,” plus a developer diagnostic view. New PDF imports retain decoded raw text alongside normalized text, full transforms, direction, line-end signals, font metrics, and stable source-item links. Parser version 4 uses the complete page viewport transformation for rotation, crop offsets, and page units. Parsing coordinates and displayed source coordinates are kept separate, so rotated text can be read in order while highlights follow the original PDF. Unsupported text orientations remain visible in diagnostics and unassigned coverage.

**Fix import → Show source PDF / file → Advanced import tools → Extraction diagnostics** shows extracted text boxes and parsed source-block links for the current page, with a local JSON export. It does not confirm keys or rebuild saved edits. Existing exams remain unchanged; reimport a copy to capture the new metadata. This is the PDF reader's decoded output, not the original encoded glyph stream or proof of lossless extraction.

Verification: **256 automated tests pass**. An eight-page synthetic PDF covers orthogonal rotations, rotated content, crop offsets, mixed page sizes, and page units. The same 12 complete originals were uploaded again through the browser: **545 retained questions, 531 usable supplied keys, 14 unsupported items**, with no changed prompt/choice/context/type/matrix/key/rationale fields versus the previous verified browser export. All 12 passed save, reload, resume, and submit. The synthetic exam's backup restored its diagnostics, questions, and completed attempt exactly. Source highlights and exhibit cropping were visually checked. Private evidence: `samples/evaluation/extraction-foundations-01/`.

At this earlier checkpoint, region-based layout analysis, vector table geometry, tagged PDF/form evidence and secondary-reader evaluation were still pending; the upgrade above supersedes that status. No AI service or new runtime dependency was added.

## Earlier import fixes and complete-original retest — December 4, 2026

Retested the **same 12 complete original PDFs through actual browser uploads** after fixing question/answer boundaries, bare numbering and choice labels, decorative text extraction, embedded keys, matrix reconstruction, and explicit shared-case ranges. All **545 real questions** are now retained; **531 are usable with matching supplied keys**, including 12 matrices. The remaining **14 unsupported questions** stay saved and require manual setup or exclusion. Nine exams have every question usable; three contain unsupported interactions.

Independent source comparisons matched 519 basic prompts/choices/types and all 12 matrix row/column/mode/key structures. All 531 usable keys match their supplied source selections; this does not validate clinical correctness. Every exported source PDF matches its original bytes and full page count. All 12 exams passed start, answer, save, reload, resume, and submit checks with unverified scoring. The previous answer-section leak is resolved in this batch. Full rationale/exhibit fidelity is not certified.

**Reimport the complete PDFs to apply these fixes.** Saved drafts, edits, and attempts are not automatically replaced. The earlier baselines remain preserved. Private evidence: `samples/evaluation/browser-originals-fixed-01/batch-01/report.txt`. Testing is paused after these 12; the next 64 originals have not been retested. The importer remains local and rules-based, with no AI calls.

## Earlier complete-original baseline — December 3, 2026

The same first 12 exams were retested as **12 complete original PDFs, one upload each**, using the unchanged app at commit `33b5e14eb6472b8447cd5f97c9509109c51e0581`. The exported source PDFs match the originals byte-for-byte. Results: **5 cannot start, 1 falsely starts using answer-section content, 5 partial imports, and 1 matching all checked question/choice/type/key fields**. The 545 real questions produced 484 app records, but 80 came from answer/rationale pages; only 404 originated in question sections, leaving 141 real questions missing. The 316 app-ready records include a false numeric question displaying its worked answer before submission and a misclassified matrix. All 273 usable letter keys match the source selections. Complete rationale/exhibit fidelity and clinical accuracy were not certified.

All seven imports the app allowed to start completed save/reload/resume/submit checks. Private evidence: `samples/evaluation/browser-originals-01/batch-01/report.txt`. This batch is complete and paused; the remaining 64 originals were not tested. No importer fixes, app deployment, or source publication occurred. Answer-section exclusion and question identity checks are the first follow-up priorities. The earlier split-file evidence below remains intact.

## Earlier split-file retest — December 3, 2026

Fresh browser uploads of 12 exams and their 12 separate keys from the earlier 76-file split questions-only collection found **6 exams unable to start, 5 partial/incorrect imports, and 1 matching the question/choice/type/key fields checked**. The 545 source questions produced 404 records, of which the app marked 315 ready. Readiness is not a fidelity guarantee: one matrix was incorrectly treated as single choice, and other imports contained section text or lacked shared case context. All 273 usable imported letter keys matched their supplied source selections; that does not validate clinical correctness or missing keys. Full rationale/exhibit fidelity was not certified.

The six startable imports passed save, reload/resume, and submission checks. No application code changed during the batch. Prior parser/cached-geometry and synthetic results below describe different checks and do not establish successful fresh uploads of this collection. Private evidence is `samples/evaluation/browser-retest-01/batch-01/report.txt`; the 76-file queue is paused after the first 12, with 64 remaining. Real files and audit artifacts remain excluded from source publication.

## Source repository and hosting

The source and commit history are backed up in the public [SleepyIus/exam-studio repository](https://github.com/SleepyIus/exam-studio), which the user recreated at the same address. The local checkout uses the `github` remote for this repository. Push committed updates with `git push github main`; this is not automatic synchronization. GitHub Pages is not configured; public repositories are eligible for Pages on GitHub Free.

The [existing private app](https://exam-studio-practice-mjg.poetic-coati-2744.chatgpt.site/) remains hosted through Sites using `.openai/hosting.json`. A GitHub push does not deploy the website. Real exam files in `samples/` and temporary files in `work/` remain excluded. GitHub backs up the source code, not the browser's saved exams and attempts; use **Export backup** for those.

## Current prototype

Implementation resumed at the user's request on December 3, 2026. Prototype 02, including the import-review improvements, lives in `dist/`. The existing private Sites project is reused through `.openai/hosting.json`.

- Import selectable-text PDFs up to 20 MB and 250 pages; optionally attach a separate answer-key PDF.
- Import validated `exam-studio-exam` v1 JSON files up to 5 MB. Get a reusable creation prompt, example, and format specification directly from the library. Attach the matching PDF when the file references its pages or crops.
- Start from a short setup screen; question content, answer keys, rationales, and the source PDF stay out of this screen. Optional **Fix import** lets you edit prompts, choices, types, keys, supplied rationales, and supporting information. Reveal the source PDF or answer key explicitly when needed. Add, remove, split, or merge questions; crop source-page exhibits and share them with selected questions.
- Practice multiple choice, select all that apply, select a specified number, numeric entry, and matrix/grid questions (structured import, clear PDF tables, or manual setup). Flag questions, navigate, save and resume, submit, review results, and retake.
- Save exams, source PDFs, current attempts, and recent score summaries in this browser. Export and restore JSON backups as separate copies.
- Optionally work through a guided review queue that prioritizes invalid questions and import warnings, then routine confirmations. New imports highlight the selected question or text block in the PDF.
- Inspect every extracted text block in source coverage, including excluded lines, answer material, and unassigned content. Coverage review is optional and lives under **Fix import → Advanced import tools**, after explicitly showing the source.
- Preview literal text corrections across selected fields and restore the previous draft. Save validated page/heading/column settings as reusable local layouts.
- Link shared case information explicitly to a selected range of questions; keep later updates out of earlier questions.
- Switch between **Native** and **ATI** using the **Theme** menu at the top of any screen. Native keeps the original green design; ATI uses the orange direction clarified by the user: an orange assessment header and Continue button, white question area, neutral gray controls, compact question navigation, and orange accents throughout the library and review screens.
- Toggle **Allow previous questions** in practice setup (on by default). Turn it off for forward-only practice: earlier questions and jumps beyond the next question are disabled until submission. The setting stays with saved/resumed attempts and backups; older attempts retain normal navigation.
- Choose optional answer-choice and matrix-row shuffling before a new attempt. Review order exceptions and confirm independent matrix rows; saved attempts retain their exact display order.
- Try the built-in synthetic sample to explore the complete workflow.

The default flow is **import → setup → practice**. No question-by-question or source-coverage checklist is required. Structurally incomplete or unsupported questions stay saved; starting the usable subset requires explicitly choosing to leave the others for later. New attempts score against usable supplied keys and show **Unverified score** whenever any graded key has not been checked. Missing, conflicting, unreadable, invalid, or partial matrix keys remain ungraded. **More options → Use checked keys only** retains the stricter mode. Legacy attempts retain their original grading behavior. Import and practice never mark a key as confirmed; checking a key remains a separate, optional editor action. The app never creates clinical answers or rationales. Choice and matrix scoring use exact matching, one point per question; every matrix row must match, with incomplete rows counted as unanswered. A partial matrix key must be completed or cleared before confirmation. Numeric scoring supports an editable absolute tolerance, defaulting to zero. This is not official ATI scoring.

## What automatic import can and cannot do

The importer combines numbering, choice labels, indentation, page coordinates, repeated-header removal, instruction phrases, and answer-key references. Synthetic examples cover one and two columns, wrapped choices, page boundaries, inline choices, and different numbering styles.

Supporting an interaction does not guarantee that every PDF containing it will be recognized correctly. Scanned PDFs have no OCR in this prototype and require manual entry. Matrix/grid interactions support one or several selections per row. Automatic PDF reconstruction is deliberately limited to clearly labeled delimited/Markdown tables, aligned text-marker grids with explicit or unambiguous binary row instructions, numbered response banks with explicit column labels and complete empty controls, or closed vector-drawn cells with clear instructions and no prefilled response marks. Limited aligned row wrapping is supported. Empty vector-only cells, ambiguous wrapping, pre-marked cells, conflicting instructions, and incomplete rows require manual setup. Printed matrix keys must use explicit question/row/column references; partial or conflicting keys stay unconfirmed and empty. Bow-tie, ordering, drag-and-drop, drop-down, hot-spot, highlighting, and automatic reconstruction of linked NGN case studies are not implemented. Explicitly printed question ranges can carry shared case text forward until a new case/update/section; other shared text and source exhibits can be linked manually to selected questions. Detection of advanced formats is also heuristic. Tables and images are preserved in the source PDF; exhibits can be attached as full pages or manually cropped rectangles, with up to 20 exhibits per question. Automatic chart/table interpretation is not implemented. Check that an exhibit page does not reveal answers.

The first private evaluation batch covered 12 real sample files. None converted completely cleanly: 3 needed minor cleanup, 6 had major recognition/key failures, 2 contained unsupported/mixed interactions, and 1 exceeded the size limit. After source-scope review, only 6 of those files are retained, 4 are excluded, and 2 need authorship confirmation. The original results remain historical evidence; their aggregate is not an intended-workflow accuracy measure. Always compare imports with their sources; complex layouts can require substantial correction. See `samples/evaluation/batch-01/report.txt` and `samples/curated-ai-exams/batch-01-scope.json` for the private evidence.

## Run locally

From this project directory:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173/ in a modern browser. Keep the server running while using it. Opening `index.html` directly with `file://` is not supported because the app uses JavaScript modules and a PDF worker. No build step or package installation is needed.

The static `dist/` directory can also be served by a static web host such as GitHub Pages. The app works independently of this chat. The hosted version needs a connection to load; an installable offline app is not included yet.

## Storage and backup

PDFs are processed locally and are not uploaded by the app. Each browser profile and site address has its own IndexedDB library. Another device, private-browsing window, localhost port, or hosted URL will have a separate library. Clearing site data removes saved exams. There is no account synchronization. The theme preference is stored separately in localStorage for this browser and site address; it is not part of an exam backup. If browser storage is unavailable, a theme can still be used for the current session.

Use **Export backup** to retain questions, keys, original PDFs and structured JSON, instructions, citations, source coverage, shared information, exhibit crop coordinates, saved layout profiles, the current attempt, and up to 20 recent score summaries. Layout profiles are stored in localStorage; exams use IndexedDB. **Undo last operation** restores one review snapshot in the current session and replaces any subsequent changes; it does not survive a page reload. Export a backup before extensive edits. **Restore backup** imports copies without overwriting existing exams. Keep exported backups somewhere you control. A private Sites login controls access to the app, but does not synchronize its browser storage.

New PDF imports also store extraction diagnostics in backups. This can substantially increase size for documents drawn one character at a time. The latest 12-original verification backup, including four synthetic entries, was about 80 MB. Restore currently accepts files below 100 MB; use the individual exam export buttons when a full-library backup exceeds that limit. Earlier backups without diagnostics remain supported.

## Validation

```sh
node --test tests/*.test.mjs
```

287 checks cover structural parsing, exact text and key associations, ambiguous or missing data, scoring, backup integrity, source coverage, literal corrections/undo, section-scoped keys, shared information, crop bounds, saved-layout validation, extraction geometry, multiple-column regions, vector cells, tags and form evidence. Browser checks cover PDF import/rendering, all five interaction families, selection limits, save/reload/resume, submission, ungraded results, export/restore and rotated/cropped source pages. See `docs/TESTING.md` for evidence and remaining limits.

## Project structure

- `dist/`: runnable browser app and bundled PDF.js assets.
- `docs/PLAN.md`: decisions, implemented scope, and next steps.
- `docs/TESTING.md`: verification evidence and limitations.
- `tests/`: automated tests and synthetic fixture generator.
- `fixtures/`: synthetic PDFs and independently extracted text/position snapshots.
- `samples/`: private user files and catalog; excluded from Git and deployment.
- `work/`: ignored development files.

PDF extraction/rendering uses Mozilla PDF.js (`pdfjs-dist` 5.4.624, legacy build). A documented local worker patch exposes authored `/ActualText` for single-line extraction; unknown replacement glyphs still require correction. See `dist/vendor/EXAM-STUDIO-PATCHES.md`. Its Apache-2.0 license is bundled in `dist/vendor/LICENSE`; workers, fonts, CMaps, and WASM resources are local assets.

## Private sample library

The first nursing filter on December 3, 2026 produced **134 exams, quizzes, and substantial clinical question sets, plus 1 matching answer-key PDF** in `samples/nursing/`. This is now a preserved historical collection, not the primary evaluation scope. The earlier broad inventory had 847 PDFs; 712 redundant sample copies were removed during that earlier filter after verifying matching external originals. No further files were deleted during the later source-scope curation.

Open `samples/nursing/index.html` to browse or `samples/nursing/START_HERE.md` for 12 representative samples. The manifest preserves original locations, checksums, page hints, and prototype limits; `omitted-files.json` records exclusions. All 135 retained copies match their recorded source hashes. Distinct versions remain separate. Three PDFs exceed the app's 20 MB limit; scans and advanced/linked question formats may require manual work or unsupported interactions. Pertinence does not establish reliable automatic import or valid clinical keys. Cloud-only files and protected libraries remain outside the verified set. The private library is excluded from Git and deployment.

The current provenance-filtered catalog is `samples/curated-ai-exams/index.html`: **94 retained, 24 excluded, and 17 needing confirmation**, from the historical 135 PDFs. The retained set contains 92 exam/question-document versions, one separate key, and one related rationale document; 27 retained versions have annotations useful for layout evaluation. Local authoring scripts, output provenance, document evidence, and equivalent base text support decisions. Specific AI vendors and multiple-classmate coverage are not established from appearance. Uncertain candidates remain listed separately.

Verified commercial workbooks, platform exports, third-party question collections/scans, and LMS results are outside primary evaluation. Titles alone do not determine origin: a platform-named sheet can remain uncertain, while locally rebuilt exams assembled from existing decks are retained with that derivation recorded. Keys, rationale documents, questions-only versions, and annotated variants can remain useful. Advanced ATI/NGN layouts are retained when their provenance fits; interaction support and automatic recognition are recorded separately from source eligibility.

The user clarified that **blank means the default unanswered, untouched document**, with no handwriting, added annotations, or learner responses. The Downloads study folder now contains **76 complete original exam PDFs plus 1 key that was already a separate original file**. Original answer sections, rationales, instructions, exhibits, formatting, and bookmarks remain exactly as authored. Every delivered PDF is a byte-for-byte copy matching its recorded original SHA-256 hash; no PDF was split, merged, cleaned, or rewritten. Book/workbook question collections and annotated/completed copies remain omitted from this selection.

The earlier 76 questions-only derivatives and 72 key/rationale derivatives are preserved in a sibling archive. `samples/downloads-collections/untouched-originals-manifest.json` records the current originals, and `previous-split-collection-relocation.json` maps historical split-file paths to their preserved archive locations. Existing source-scope catalogs and historical evaluation queues/results remain unchanged. The collection correction itself did not resume testing. The user subsequently requested the separate complete-original retest recorded at the top of this README; it is now complete and paused after the same first 12.

## Historical real-sample baseline

The user resumed testing on December 3, 2026 using the refined AI-authored-exam scope, then explicitly requested completing everything without further batch pauses. The active queue, `samples/evaluation/queue-ai-authored.json`, is now complete. The historical 135-file queue and proposed queue remain unchanged.

**All 94 retained files have baseline evidence; none remain pending.** This includes 92 exam/question-document versions and two companions, across 3,685 pages. Batches 3-9 processed the remaining 76 original files and all 3,001 pages. The scoped set contains 4,863 main question entries across versions, not unique questions.

**None of the 92 exam versions converted fully cleanly.** Three questions-only versions recover all 80 main questions but contaminate six choices with section headings. Three more 80-question versions have those same choice errors, two missing supplied keys, and missing rationale bodies. The other 86 exam versions have substantial recognition, section separation, key association or mixed-interaction failures. The separate key and multi-exam rationale companion do not yield reliable attachable keys. All keys remain unconfirmed.

The main defects are missed slash headings, false questions from answer sheets/rationales/matrix rows, wrapped numbers mistaken for new questions, checkbox choices missed, and unreliable table-key associations. Unsupported advanced controls remain a separate limitation; basic questions also fail. Zero validation errors do not establish fidelity.

Private consolidated report: `samples/evaluation/baseline-report.txt`; machine-readable findings: `baseline-summary.json`; individual reports: `batch-01/` through `batch-09/`. Full extracted-text normalization yields 67 groups among 94 files, not 67 independent layouts. Source checks and rendered spot checks establish failures, not clinical validity or universal accuracy. That baseline phase did not change production code or hosting. Real sources and evidence stay in ignored `samples/` or `work/`, outside `dist/`.

## Import-review update — December 3, 2026

The updated importer separates question, answer-sheet, key/rationale, case-context, and appendix material. It handles slash/word/numbered/plain headings, checkbox choices, numeric continuations, page furniture, and geometric key tables. Source identities include document, section, and question number; ambiguous matches never become confirmed keys. Advanced structures are preserved and flagged for review rather than made playable automatically.

Replaying the retained baseline PDF.js geometry recovers the expected question count in **92/92 exam versions**, versus **10/92** before, totaling 4,863 question records across versions. This is a boundary diagnostic, not a fully-clean conversion rate. All 94 retained files, including the two companions, were re-evaluated without changing historical evidence.

Independent full-field comparisons on four conventional 80-question versions now match all **320 numbers/prompts/choice sets/types** and all **240 supplied letter-key associations**. All 240 supplied rationale bodies are present; their clinical correctness and complete body fidelity were not assessed. The standalone pediatric key yields 85 basic candidates and two explicitly unreadable structured keys. The multi-exam rationale companion still needs manual source identification. All automatically imported keys remain unconfirmed.

Private details: `samples/evaluation/improvement-01/report.txt`. Advanced interactions, scans/OCR, automatic exhibit selection, universal layout recognition, and clinical validation remain outside this update.

## Matrix and assessment update — December 3, 2026

Use **Try a matrix** for a preconfigured, nonclinical two-question demo with a source PDF and separate key page. When an imported matrix cannot be reconstructed reliably, choose **Matrix / grid**, transcribe its columns and rows, and enter the supplied row keys. Limits: 30 rows and 10 columns per question. Single-selection mode uses radio buttons; multiple-selection mode uses checkboxes. Every row requires at least one answer. Rows and columns have stable identities so deletion does not shift key associations. Source text, exhibits, saved attempts, results, and backups remain available. Changing the selection mode clears the matrix key for review.

The optional guided review queue does not certify accuracy. It brings validation failures, source warnings, and unassigned material forward; completing this queue is no longer a prerequisite for practice. Source highlights are available for newly imported/rebuilt coverage with coordinates. Older backups remain usable with page-only navigation. Rebuilding an import resets manual corrections after preview and confirmation.

The ATI theme now targets the assessment-taking screen, using ATI's public [Video Case Studies student guide](https://www.atitesting.com/docs/default-source/product-integration/video-case-studies/video-case-studies-2-0-student-quick-guide.pdf), page 2, as a visual reference. It remains an independent, untimed practice tool with its own branding and scoring. Native is retained, and switching themes preserves answers.


## Structured import and PDF matrices — December 3, 2026

For exams you create with an AI tool, use **Get creation prompt** in the library. Ask that tool for both a readable PDF and its matching `.exam.json` file. Choose the JSON in **Choose a file**, attach the corresponding PDF when requested, and continue to practice setup. The optional **Confirm checked exam** action requires an explicit acknowledgement that you checked every question and supplied key. You can still review and confirm questions individually. The importer itself makes no AI calls.

The structured contract preserves question types, prompts, choices, supplied keys/rationales, instructions, citations, shared case-stage links, and verified PDF exhibit crops. Unknown fields, invalid keys, duplicate or missing IDs, unsupported types, and invalid crop/page references are rejected before saving. An optional real SHA-256 fingerprint verifies the PDF attachment; a filename alone does not verify matching content. Incorrect attachments can be retried or cancelled without creating a partial exam. A JSON-only exam is allowed when it has no PDF page/exhibit references. Authoring files and saved backups use different formats: use **Restore backup** for backups.

**Try an exam file** demonstrates all five interaction families with seven nonclinical questions, including both matrix modes and one unkeyed question. `dist/exam-file.schema.json` and `dist/creation-prompt.txt` document the contract. Structured import reduces layout guessing; it does not verify clinical correctness or guarantee that an external AI follows the requested format.

Clear PDF matrix extraction retains the original source text and coverage and never treats a printed selection mark as a confirmed key. Visual review is available for uncertain cells; automatic checks do not certify reconstruction accuracy. This update was checked with synthetic PDFs and browser sessions. It does not add OCR, ordering, drop-down, bow-tie, or universal automatic interpretation, and it does not claim a new success rate across the private real-exam collection.


## Orange ATI theme refinement — December 3, 2026

The user clarified that the familiar ATI appearance uses orange. The ATI theme now follows that preference throughout the app: orange assessment header and main actions, neutral gray utility bars, white question panels, flat borders, simple radio/checkbox controls, subtle orange response highlights, and horizontal library navigation. Native retains its original green styling. The exact ATI product/version was not established, so this is an orange ATI-inspired theme, not a claim of an exact screen reproduction.

ATI styles are consolidated in `dist/themes.css`; shared matrix/review styles remain in `dist/assessment.css`. The old competing blue and red rules were removed. Theme changes preserve questions, responses, grading, and the browser's saved appearance preference. No official ATI logos or exam content were added.


## Optional practice shuffling — December 3, 2026

**Open exam** and **Practice again** open a setup page with **Shuffle answer choices**, initially off when eligible choices exist. **More options** contains independent matrix-row shuffling when eligible. Leaving setup preserves the existing attempt/results; a new attempt is created only when Start is clicked. **Resume exam** keeps the saved order without opening setup again.

Single-choice, SATA, and select-N questions can shuffle while their original choice labels remain the scoring identities. Display letters run A–Z in shuffled order. Results show both attempt and source labels; supplied rationales remain unchanged with a label map alongside them. ATI and Native both display choice letters. The source question/choice arrays, keys, selection limits, question order, and case-stage links remain unchanged. Missing or unusable keys remain ungraded; new attempts may use unchecked supplied keys with an Unverified label.

Rules keep detected positional/letter references (such as “All of the above” and “Both A and C”), recognized scales/ranges, and questions with attached exhibits in source order. These conservative checks are not proof that every other question is independent. During review, use **Keep original choice order for this question** for additional dependencies, including references from other questions or source images.

Matrix columns never shuffle. To make rows eligible, check **These rows are independent and may be shuffled** during question review, then save the question. Leave it unchecked for sequences, grouped rows, or dependencies. Detected sequence wording still prevents shuffling. Content edits clear this independence confirmation; ordinary review confirmation does not imply independence.

Each new attempt stores its settings and exact choice/row permutations. Navigation, theme changes, reload/resume, results, and backup/restore use those saved permutations. Old attempts/backups retain original order. Invalid or incomplete saved permutations are rejected. A retake generates another random order when enabled; repeating a previous order by chance is possible. No AI calls, matrix-column shuffling, question-order shuffling, or new bow-tie interaction is included.


## Fidelity audit and importer fixes — December 3, 2026

Rechecked the existing 94-file collection and expanded independent field references to **68 exam versions**. All **2,569 compared question texts, choice sets and types** now match the source references. All **2,257 compared supplied letter keys and complete rationale bodies** also match after whitespace normalization and reviewed furniture removal. Before these fixes, this subset had four question-field discrepancies, 145 missing/conflicted key associations and 484 rationale discrepancies. Related versions are counted separately; these results do not establish full fidelity across all 4,863 question records or unseen layouts.

The importer now recognizes more answer-section headings and numbered review rationales, separates geometric key columns, and keeps nested matrix/cloze row numbers from becoming global keys. Scoring notes and source appendices stay outside question/rationale text. Structured or unit-bearing keys that cannot be interpreted remain unconfirmed for manual review. Source coverage now shows all blocks when a previously selected category is absent.

All 92 exam versions still recover their expected counts, and every imported key remains unconfirmed. Real matrices, images, case-scope associations, numeric units and the remaining layout families still need deeper review. No clinical validation is implied. The private report is `samples/evaluation/fidelity-02/report.txt`; public tests use synthetic material only.

Saved exams retain their existing content. Reimport a PDF to make a separate improved draft, or export a backup before using **Import rules → Preview import → Apply rebuilt draft**, which replaces edits and confirmations. The updated code is published to the existing private Site and backed up to the public GitHub repository.


## Simpler practice setup — December 3, 2026

The default import-review page has been replaced with a compact practice setup: exam name, question count, optional choice shuffling, and **Start practice**. Key controls, rationales, source text, coverage tools, and detailed editing are absent from setup. **Fix import** is optional, with separate **Show source PDF / file** and **Show answers & explanations** controls. Opening the source can expose answers embedded in the original file. Attached exhibits or incorrectly extracted question text may also contain source answers; hiding the key is not automatic source redaction.

The user explicitly chose scores based on usable supplied keys, clearly labeled **Unverified**, to avoid pre-exam answer inspection. This supersedes the original mandatory review and confirmed-key-only policy for new attempts. Confirmation flags stay unchanged; results, saved history, and backups retain the scoring mode and unverified status. A chosen subset retains stable source identities, saved choice/row order, and excluded originals. Old attempts without the new metadata keep their existing behavior.

Validation: 196 automated tests, plus browser checks of direct sample start, hidden/revealed answers, optional PDF viewing, shuffled response persistence, unverified results, explicit incomplete-question exclusion, matrix subset scoring, and narrow Native/ATI layout. This UI change does not establish a new PDF-recognition accuracy rate.
