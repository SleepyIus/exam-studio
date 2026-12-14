# Exam Studio

A browser-based tool that turns practice PDFs into interactive exams. Review answers after submission or check them one question at a time.

**[Open Exam Studio](https://sleepyius.github.io/exam-studio/)**

<img src="dist/logo.svg" alt="Exam Studio practice-page logo" width="72">

## Features

- Import text-based PDFs or structured exam JSON using local rules, without AI services or API keys.
- Practice multiple choice, multiple response, select-N, numeric, matrix, linked-decision, bow-tie, drop-down, ordered-response, highlight, and numeric/date entry questions.
- Organize a question bank by course and exam block, archive materials, and build custom exams from several sources.
- Use focused retakes, short sessions, optional answer shuffling, forward-only navigation, a reading bar, and answer-choice strikeout with a line extending across the answer row. Answered-and-flagged progress tiles split diagonally, with flag color in the upper-right half.
- Use a compact exam header with the title, Settings, and Save & exit. The floating Settings panel contains Native/ATI appearance, reading bar, text size, spacing, and strikeout. Question numbers scroll within a compact navigation panel, with space for the scrollbar beside the buttons and separate progress and submission controls.
- Save progress locally and transfer complete backups by JSON file or copy/paste, including attached original PDFs.
- Use **Your exams**, **Question bank**, **Import exam**, and **Tools & backup** in one tab row in either theme. Saved exams open first; the tabs stay visible while scrolling. Find help under Tools & backup.
- After submission, copy answers for AI review, download text, or export an answered PDF or annotated original PDF. Reports preserve shuffled answer mappings and supplied-key status.

## Run locally

No build step or package installation is needed. From this folder, run:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [Exam Studio locally](http://127.0.0.1:4173/) and keep the server running. Serve the `dist/` directory over HTTP; opening `index.html` directly is not supported.

## Storage and scoring

PDF processing happens in your browser. Each device, browser profile, and site address has a separate library; there is no account synchronization. Clearing browser site data removes saved exams. Use **Export backup** to keep a copy or move your library to another device.

In **Tools & backup → Export backup**, choose **Download JSON file** or **Copy backup text**. Both include the same attached original PDFs, keys, saved progress, and completed reports; the dialog lists the PDFs included. On the receiving device, open **Restore backup**, choose the file or paste the complete text, check it, then restore. Imports are separate copies and do not overwrite existing exams. **Import exam → Paste backup** opens the same paste option. Copy/paste supports backups up to 10 MB; use the file option for larger backups. New backups include a transfer check that detects changed or incomplete data. PDFs that were never attached cannot be included.

On iPad or iPhone, use Safari's **Add to Home Screen** to create a shortcut with the Exam Studio logo. Export a backup before replacing an existing shortcut, and retain the old shortcut until you have confirmed your exams are available in the new one.

Scores use supplied answer keys. Unchecked keys are labeled **Unverified**; missing or conflicting keys remain ungraded. The app does not generate answers or rationales.

Answers stay hidden until submission by default. Turn on **Immediate feedback** in setup or in **Settings** during practice. Complete a response and select **Check answer** to lock it for this attempt and see the result, the keyed answer, and any supplied explanation. You can move on without checking. Turning feedback off hides the results and keeps checked responses locked.

**Export answers** is available on the results screen; **Saved reports** opens retained completed attempts from the library. Choose whether to include scores, supplied answers, and rationales. New reports preserve the content used for the attempt and remain in the last 20 attempts through edits, restarts, and backups. Older attempts without a content snapshot are explicitly labeled reconstructed; old score-only history cannot recover missing responses.

The answered PDF uses a clean layout and includes available exhibits. The annotated original preserves original pages and order, outlines only reliably located choices, and appends a response report for every question. Advanced controls and uncertain positions use that appendix. For mixed-source exams, select and download each original separately. Printed answers already in an original PDF remain present. Exporting does not upload anything; sharing a report with an AI is your choice.

## Import limits

Support for a question control does not guarantee recognition of every PDF layout. Scans and ambiguous layouts can need manual correction. Optional import tools preserve the source PDF for comparison. Saved edits are not automatically rebuilt.

The importer separates blank answer sheets and cover blueprints from questions. It recognizes numbered answer-key sections, including layouts that repeat each question with explanations for every choice. It checks those repeated prompts and answers against the original questions and flags conflicts for review.

Competency labels beside explicit keys are treated as metadata. Printed numeric response units stay with the question. Clearly bounded inline vector plots, bar graphs, and ruled reference tables can be attached as cropped source excerpts; other graphics may still require manual attachment.

PDF export includes locally bundled fonts for Latin, Greek, and common mathematical symbols. If a character cannot be represented, export stops with an explanation; text export preserves the original character. Missing exhibit images are explicitly labeled. An annotated original requires the matching source PDF to remain available. Export validation includes synthetic tests, local browser checks, and automated testing across the complete local exam collection. These checks verify recorded responses and document preservation, not the clinical accuracy of supplied answers.

Scoring uses exact matching, not official ATI partial-credit rules. Exam Studio is an independent practice tool and is not affiliated with ATI. Physical iPad/touch behavior has not yet been fully verified.

## Development

```sh
node --test tests/*.test.mjs
```

See [project scope](docs/PLAN.md), [verification guidance](docs/TESTING.md), and [study tools](docs/STUDY-FEATURES.md). Automated tests use synthetic fixtures. Personal exams, backups, and local development notes are excluded from source publication.

GitHub Pages publishes only `dist/` through `.github/workflows/pages.yml` after the tests pass on `main`. Set the repository's Pages publishing source to **GitHub Actions**. The README and development files are not part of the deployed app.
