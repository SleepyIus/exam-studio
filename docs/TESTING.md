# Verification

## Automated checks

Run the existing synthetic regression suite:

```sh
node --test tests/*.test.mjs
```

The suite covers import structure, key association, validation, question interactions, scoring, navigation, shuffling, custom snapshots, organization, backup compatibility, and answered-exam exports. Fixture PDFs and their generators are included; personal exam files are not.

The cover-sheet fixture covers blank response sheets, plain numbered stems, prefixed answer-key headings, scalar units, titled case continuations, and inline vector figures. Negative tests reject borrowed choice banks, conflicting units/keys, and uncertain figure bounds. Crops are checked in reading and rotated display coordinates. The fixture places every question before the key and rationales.

Export checks cover all 11 supported interaction types, shuffled labels and matrix rows, reordered questions, repeated numbers in mixed sources, partial/unanswered/ungraded responses, optional key exclusion, immutable content, legacy labeling, backup round trips, exact original marks and conservative fallback, source-digest matching, exhibit embedding, long pagination, and explicit unsupported-glyph errors. Seven synthetic choice marks were verified across rotated, cropped, and mixed-size source pages. Generated PDFs were rendered with Poppler and their extracted text checked for response and Unicode fidelity.

## Browser checks

For changes that affect practice or saved data, exercise the affected controls in both Native and ATI-inspired themes. Check import → setup → answer → save → reload → resume → submit. Confirm answers remain hidden before submission by default. With Immediate feedback on, check that only a completed, explicitly checked response reveals feedback. Verify shuffled labels, unverified and ungraded states, and that checked responses stay locked after switching feedback off or restoring progress.

For source or bank changes, verify case dependencies, source-PDF associations, independent custom copies, archive/restore behavior, and backup restoration. Use synthetic material in automated tests.

For visual changes, check desktop and narrow layouts, keyboard focus, accessible names, asset loading, and both themes. The selected practice-page mark is shared by the app header and browser icon.

Apple Home Screen icon links were checked for valid app-relative PNG paths, matching 152/167/180-pixel dimensions, and fully opaque pixels. The generated artwork was visually inspected. Confirm installation and any cached-icon refresh on a physical iPad or iPhone separately.

Library tabs were browser-checked in both themes at 1280×960, 834×1112, and 390×844. Checks covered one visible panel, keyboard arrows/Home/End with retained focus, tab touch targets, horizontal overflow, sticky navigation, sample import, retained search, backup/restore, and a shuffled saved response resumed unchanged after tab switching. Restoring a backup returns to Your exams and respects the restored course/block selection. Physical iPad touch testing remains separate.

Local export browser checks exercised a shuffled sample through save, reload, resume, submission, copy, text download, answered-PDF download, annotated-original download, and reopening Saved reports after reload. The dialog was checked in Native/ATI themes and at a narrow viewport.

## Local complete-file export audit

The complete personal exam collection was tested through the production extraction, parsing, attempt, report, backup, and PDF modules. Each file had four simulated attempts: source-order supplied-key responses, shuffled supplied-key responses, unanswered, and shuffled mixed responses. Both PDF formats and full/response-only text reports were generated for the mixed attempt. Real-file shuffling respected the app's eligibility rules; it did not force unsafe matrix reordering.

An independent PDF reader checked report section order and text, text bounds, exact source-choice placement for drawn marks, and original page dimensions, text, and rendered appearance outside the marks. Source digests matched the frozen collection; imported content matched the previous audited checkpoint. Representative report pages from every file were visually reviewed, with additional Poppler renders. No failures were found. Detailed counts and evidence remain in ignored local records.

This was automated file-level testing, not a manual browser upload of every document or a fresh clinical review of every question. The collection did not produce separate exhibit crops in this run; report exhibit embedding and missing-image behavior remain covered by synthetic tests. Direct marking does not cover every response: advanced controls and uncertain choice coordinates use the appended report.

## Limits

Passing tests and successful imports do not establish clinical accuracy, universal PDF compatibility, or lossless recovery of all images and case relationships. Physical iPad/touch testing remains outstanding. No new real-file evaluation is implied by a visual-only update.

Detailed historical evaluation records are kept locally outside the published source. Earlier versions of public documentation remain in Git history.
