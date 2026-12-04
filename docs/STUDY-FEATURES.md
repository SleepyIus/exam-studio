# Organized practice and study tools

Implemented and browser-tested locally on December 4, 2026, and included in the user-authorized GitHub release. This work does not change PDF extraction or parser version 11. Sites deployment is outside this release.

## Included

- **Question bank:** imported exams contribute individual questions. Questions are listed without keys; question previews are optional. Custom copies do not contribute duplicate bank entries. Matching text flags possible duplicates without merging versions or choosing a key.
- **Course → Exam block:** legacy exams remain in Unsorted / Inbox. New imports use the active block; existing exams can be moved. Courses, blocks, source exams, and individual bank questions can be archived/restored. Archive retains content and attempts. Current-block selection is the default; other blocks and archived material require separate opt-ins. Switching course/block resets both opt-ins. Archiving the active block returns to Inbox rather than selecting an older block.
- **Custom exams:** select questions from multiple exams and create an independent snapshot. Original wording, options, interactions, keys/status, rationales, contexts, exhibits, source references, PDFs, source geometry, and question-to-source links are retained. Changes or archiving in the original bank do not rewrite snapshots or attempts. Source review switches to the appropriate original document for each question. Source-wide import operations are performed in the original exam, not across mixed sources.
- **Focused practice:** results offer missed, unanswered, flagged, or ungraded selections. Ungraded responses are never treated as incorrect. Each retake creates a new exam; the completed attempt stays with its original exam. Setup → More options also offers a random short selection. Question order stays in source order.
- **Reading bar:** opt-in during practice, with two 44-pixel drag handles. R toggles it; Escape on a focused handle turns it off. Up/Down follows measured rendered text lines; Page Up/Down moves five; Home/End moves to the first/last line. Left/Right uses the actual Previous/Next controls only while a handle is focused, respecting forward-only and disabled states and ignoring held-key repeats. Text selection, answer controls, scored highlighting, dialogs, and typing retain their own behavior. Navigation resets the bar to the first body text; handle-originated navigation retains focus. The bar is off on reload and requires at least 1024 × 600 CSS pixels. Narrowing turns it off; widening does not re-enable it.
- **Strikeout and reading preferences:** Study tools offers reversible strikeouts for multiple choice, select-all, and select-a-number choices. Strikeout is separate from answer selection and grading, and uses stable source labels when options are shuffled. Marks survive resume and backup. Text size and spacing apply in both themes; preferences are local to that browser. The bar position/on state is not stored.

## Cases and limits

Grouping uses explicit shared-context links, manual bank groups, case identifiers/ranges, unique question references, repeated case introductions, and sequential `CASE UPDATE n OF m` stages. It preserves the individual stage content and source order; it does not move later updates into earlier questions. A selected case is copied as a whole. Short sessions and retakes can therefore contain more questions than their initial selection; the creation dialog shows the actual count before saving. Incomplete groups must be repaired in the original before building a copy.

This is bounded recognition, not a guarantee that every unlabelled PDF case relationship is recognized. Case grouping in the bank allows explicit grouping when necessary. The app does not infer clinical meaning or add missing history, keys, or rationales. Users should keep forward-only navigation on when they want to prevent visiting a later question early; case grouping itself does not override their chosen navigation setting.

Custom exams are limited to 500 questions, 20 source documents, and 100 shared-information blocks. Their source PDFs are independent copies, so they consume additional browser storage. Backups include organization, archive flags, snapshots, source documents, and attempts; restore creates new course/block IDs and separate exam copies. Backup import validates up to 1,000 exams and rejects files above 1 GB; large-file performance and browser storage quotas remain device-dependent. These are validation ceilings, not performance guarantees.

Timers, personal notes/scratchpads, and expanded analytics remain deferred. No new dependency or AI service is added.

## Verification

- 452 automated tests passed: the previous 436 and 16 new organization/snapshot/backup/case/strikeout regressions.
- Actual Chrome testing used the built-in PDF sample and matrix PDF, plus a synthetic staged case with highlight and entry-field controls.
- Verified course/block creation, source/question archive and restore, current-block defaults, explicit older/archived inclusion, custom exams from two sources, preserved source-PDF switching, unanswered retakes, short selection, saved/reloaded/resumed answers and strikeouts, forward-only navigation, and unverified scoring.
- Verified the reading bar in Native/ATI, line and question navigation, Home/End, dragging the right handle, highlight-button input through the band, typing protection, and desktop-to-390-pixel behavior. Touch hardware and physical iPad use were not verified.
- A six-exam backup containing four custom copies was exported through the app, restored into a fresh local origin, and exported again. Questions, contexts, source PDFs, source bundles, existing attempts, histories, and archive flags match. Empty absent attempts normalize to `null`; organization IDs and exam titles change intentionally for restored copies. A partial forward-only matrix attempt resumed with both selections intact.
- Fixed issues found during this work: copied-source overlays needed their selected question records; ATI styles overrode reading preferences; CSS overrode hidden custom-import controls; entry-field results showed an empty generic answer instead of their supplied field values. Optional field-key confirmation now uses the common validated-key check.

Private test evidence and pre-change baselines are in `work/study-features/`, which remains ignored by source publication. The original 76-PDF extraction evaluation was not rerun for these UI/storage features; its prior report remains the parser checkpoint.
