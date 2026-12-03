# Exam Studio: decisions and prototype plan

Last updated: December 3, 2026.

## User's goal

Classmates create practice exams in PDFs with different designs. The user wants one simple, reusable tool that turns those documents into interactive exams and eventually supports the question formats encountered in ATI practice. Different designs mean different layouts, not necessarily different file extensions.

## Decisions established in the conversation

1. Reusable app: upload new exams directly into the app and reuse saved exams.
2. Independent operation: the finished tool should work without returning to this chat.
3. No AI: use PDF text and position extraction, pattern matching, and validation rules. No AI usage fees or API keys.
4. Interface A selected: rebuild questions into a consistent exam interface. The original PDF is available for import review, rather than being the main exam-taking interface.
5. Prototype first: discuss the intended experience, implement a bounded prototype, then improve it against actual sample documents.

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

Later additions: matrix/grid, drop-down, ordering, drag-and-drop, text/table highlighting, hot spots, bow-ties, and shared case-study/trend information. These remain planned, not implemented.

## Rules and validation

Combine numbering, indentation, page positions, label sequences, and nearby question text. Do not treat every numbered line as a question. Preserve multi-line choices and questions spanning pages. Distinguish multi-column layouts from table rows.

Check for duplicate or missing question numbers, unassigned content, invalid or unmatched answer-key references, truncated questions, missing choices, and conflicting question-type cues. Checks help detect mistakes but do not prove the clinical or semantic correctness of an import.

Scanned PDFs and visually complex NGN questions may require manual setup. Never promise universal automatic conversion.

## Testing plan

Use synthetic PDFs with different designs: one column, two columns, wrapped choices, page-spanning questions, separate answer keys, and ambiguous numbering. Compare exact expected question text, options, types, and key mappings. Verify grading, unanswered questions, ungraded questions, save/reload, and export/import. Check the full interface in a browser.

The user's local nursing files were searched on December 3, 2026. The private `samples/nursing/` library now contains 847 byte-distinct PDFs: 109 exams/quizzes, 638 books/slides/study-question files, 56 worksheets/question excerpts, 2 companion keys, and 42 candidates needing review. `index.html` is searchable; `START_HERE.md` selects contrasting sample designs. `manifest.json` preserves source locations, checksums, question-page hints, key markers, and candidate companion associations. All copied PDFs match their original SHA-256 hashes. Overlapping excerpts and annotated/re-rendered versions remain separate.

The search enumerated 10,588 PDF-named paths, grouped local duplicates, and extracted text from 4,559 PDFs (118,442 pages). It did not inspect 199 cloud placeholders or protected app libraries. Image-only nursing question collections were added through selected visual checks; uncertain scans are flagged. The audit is a discovery aid, not a guarantee of exhaustive question recognition. No clinical answers or key mappings were validated. Continue to use synthetic fixtures for automated tests; actual samples and their private index remain excluded from Git. Import reliability on these materials is still unverified.

## Open decisions

- Numeric matching now uses an editable absolute tolerance (default zero); any automatic rounding policy remains undecided.
- Prototype multiple-response scoring uses exact-set matching. Partial credit and future NGN scoring remain undecided.
- Prototype correction supports add/remove/split/merge and whole-page exhibits. Image cropping, tables, and linked cases remain future work.
- Whether classmates will eventually use the app, and whether cross-device synchronization is needed.

## Implementation state

The user resumed implementation on December 3, 2026 with “We can proceed now.” Prototype 01 is implemented in `dist/` as static HTML/CSS/JavaScript with bundled PDF.js 5.4.624. No backend, AI service, model call, or secret is required. The registered private Sites project is retained in `.openai/hosting.json` for publication.

The library, PDF import review, all four initial question interactions, exam navigation, local persistence, results, retry, and JSON export/restore are working. Backups retain source PDFs, corrections, active/latest attempts, and recent score summaries. Every question must be reviewed; missing keys remain ungraded. Numeric tolerance defaults to zero, and multiple-response scoring is exact match rather than ATI partial credit.

Recognition rules cover numbered prompts, common choice labels, inline choices, two-column ordering, repeated headers/footers, page-spanning text, and answer-key sections or separate key files. Ambiguous and unassigned text is surfaced for review. Full source PDFs remain accessible; attaching pages as exhibits is manual. No OCR or advanced NGN interaction has been implemented.

Eighteen automated checks pass using synthetic material. Browser verification exercised actual PDF.js import, all four interactions, save/reload/resume, flags, submission, ungraded questions, export/restore, and a two-column PDF. The private nursing library remains excluded from automated tests and publication. Reliability on those actual designs has not yet been established.

## Next iteration

1. Have the user try the sample and confirm whether the workflow matches their intent.
2. Evaluate a small, representative selection from the private sample library locally, with expected question boundaries and source-key associations checked by a person.
3. Refine parsing rules for observed layouts; add synthetic regression fixtures reproducing each structural failure without copying private clinical material.
4. Decide whether OCR, more advanced interactions, image-region exhibits, or cross-device sync are priorities. Preserve the no-AI requirement.

## Codex project

The local project is **Practice Exam Studio** (project ID `0373ea37-dddf-48e2-adbc-f88d12efdc8c`). Its folder is attached, and the existing planning/build chat (ID `01a23cfa-6339-7bf0-b9c3-e5854c420886`) is in that project. Keep project organization separate from application storage and hosting.
