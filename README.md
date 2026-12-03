# Practice Exam Studio

A reusable, browser-based practice-exam tool. Import a PDF, check the extracted questions beside the original, and take a clean interactive exam. Parsing uses local rules and validation: no AI service, model, API key, or AI usage fee.

## Current prototype

Implementation resumed at the user's request on December 3, 2026. The working prototype lives in `dist/`. The existing private Sites project is reused through `.openai/hosting.json`.

- Import selectable-text PDFs up to 20 MB and 250 pages; optionally attach a separate answer-key PDF.
- Review and edit prompts, choices, types, keys, supplied rationales, and supporting information alongside the source PDF. Add, remove, split, or merge questions; attach a whole source page as an exhibit.
- Practice multiple choice, select all that apply, select a specified number, and numeric entry. Flag questions, navigate, save and resume, submit, review results, and retake.
- Save exams, source PDFs, current attempts, and recent score summaries in this browser. Export and restore JSON backups as separate copies.
- Try the built-in synthetic sample to explore the complete workflow.

Every question requires review before practice. Keys must be explicitly confirmed; absent or unconfirmed keys remain ungraded. The app never creates clinical answers or rationales. Choice scoring is exact match, one point per question; numeric scoring supports an editable absolute tolerance, defaulting to zero. This is not official ATI scoring.

## What automatic import can and cannot do

The importer combines numbering, choice labels, indentation, page coordinates, repeated-header removal, instruction phrases, and answer-key references. Synthetic examples cover one and two columns, wrapped choices, page boundaries, inline choices, and different numbering styles.

Supporting an interaction does not guarantee that every PDF containing it will be recognized correctly. Scanned PDFs have no OCR in this prototype and require manual entry. Matrix/grid, bow-tie, ordering, drag-and-drop, drop-down, hot-spot, highlighting, and linked NGN case-study interactions are not implemented. Detection of advanced formats is also heuristic. Tables and images are preserved in the source PDF; exhibits are attached manually as full pages, without automatic cropping. Check that an exhibit page does not reveal answers.

Real nursing PDFs have not yet been used to establish importer reliability. Always compare the import with its source. Complex layouts can require substantial correction.

## Run locally

From this project directory:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173/ in a modern browser. Keep the server running while using it. Opening `index.html` directly with `file://` is not supported because the app uses JavaScript modules and a PDF worker. No build step or package installation is needed.

The static `dist/` directory can also be served by a static web host such as GitHub Pages. The app works independently of this chat. The hosted version needs a connection to load; an installable offline app is not included yet.

## Storage and backup

PDFs are processed locally and are not uploaded by the app. Each browser profile and site address has its own IndexedDB library. Another device, private-browsing window, localhost port, or hosted URL will have a separate library. Clearing site data removes saved exams. There is no account synchronization.

Use **Export backup** to retain questions, keys, original PDFs, the current attempt, and up to 20 recent score summaries. **Restore backup** imports copies without overwriting existing exams. Keep exported backups somewhere you control. A private Sites login controls access to the app, but does not synchronize its browser storage.

## Validation

```sh
node --test tests/*.test.mjs
```

18 checks cover structural parsing, exact text and key associations, ambiguous or missing data, scoring, and backup integrity. Browser checks cover PDF import/rendering, all four interactions, selection limits, save/reload/resume, submission, ungraded results, export/restore, and a two-column PDF. See `docs/TESTING.md` for evidence and remaining limits.

## Project structure

- `dist/`: runnable browser app and bundled PDF.js assets.
- `docs/PLAN.md`: decisions, implemented scope, and next steps.
- `docs/TESTING.md`: verification evidence and limitations.
- `tests/`: automated tests and synthetic fixture generator.
- `fixtures/`: synthetic PDFs and independently extracted text/position snapshots.
- `samples/`: private user files and catalog; excluded from Git and deployment.
- `work/`: ignored development files.

PDF extraction/rendering uses Mozilla PDF.js (`pdfjs-dist` 5.4.624, legacy build). Its Apache-2.0 license is bundled in `dist/vendor/LICENSE`; workers, fonts, CMaps, and WASM resources are local assets.

## Private sample library

On December 3, 2026, a local nursing PDF search produced a private sample library in `samples/nursing/`: 109 exams/quizzes, 638 books/slides/study-question files, 56 worksheets/question excerpts, 2 companion keys, and 42 candidates needing review. Open `samples/nursing/index.html` to browse or `samples/nursing/START_HERE.md` for contrasting examples. All 847 copied PDFs were verified against their source checksums. Exact duplicates are grouped; distinct and overlapping versions are retained. The manifest records original locations and question-page hints. Cloud-only files and protected libraries remain outside the verified set. The sample-gathering audit did not validate clinical keys, and these private files are not included in the app or published source.
