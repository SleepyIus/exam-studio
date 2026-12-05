# Project scope

Exam Studio is a reusable browser app for importing practice exams and taking them in a clean interface. It works independently of chat, using local rules and validation with no AI service or model calls.

## Current behavior

- Import varying PDF layouts and structured exam JSON. Preserve prompts, choices, supplied keys, rationales, exhibits, source references, and necessary case context.
- Keep the normal flow simple: import → setup → practice → results. Answers stay hidden before submission; source review and repair are optional.
- Split the library into Your exams, Import exam, and Tools & backup in both themes. Default to saved exams, keep the section tabs visible while scrolling, and preserve search, organization, and saved attempts when switching sections. Support keyboard arrows/Home/End and touch targets of at least 44 pixels. Import samples remain in Import; backup/restore and the optional creation prompt have their own tools panel.
- Support basic choices, matrices, linked decisions, bow-ties, cloze/drop-down, ordering, highlighting, and numeric/date entries. Recognition remains conservative and layout-dependent.
- Organize sources by course and exam block. Archive reversibly; exclude older and archived material from new selections by default.
- Build custom exams as independent snapshots. Preserve case dependencies, source documents, user edits, completed attempts, and backup compatibility.
- Offer optional choice shuffling, forward-only navigation, focused practice, a reading bar, strikeout, and reading preferences in Native and ATI-inspired themes.
- Use the selected practice-page logo with forest green and warm orange. Keep it consistent across themes. Use “About Exam Studio” for help and limitations; omit the old prototype badge.
- Supply opaque Apple Home Screen PNG icons at 152, 167, and 180 pixels, derived from the existing favicon artwork. Link them relative to the app directory so GitHub Pages project paths work correctly.
- Export completed attempts through one dialog: copy for AI review, text download, answered-report PDF, and annotated original PDF. Keep optional keys/rationales separate from responses; preserve unverified/ungraded labels and exact displayed-to-source mappings.
- Snapshot new attempt content at start and freeze its completed report on submission. Retain reports with the last 20 history entries, including backup/restore and access after edits or restarts. Clearly label legacy reconstruction instead of claiming a historical snapshot exists.
- Preserve original PDF design and order when annotating. Only draw exact, unique complete choice-line matches for basic choice interactions. Use an appended response report for advanced formats, wrapped or ambiguous choices, and missing coordinates. Resolve originals by a saved SHA-256 digest; download mixed sources individually. Never overwrite source files.

## Constraints

Never invent clinical content. Grade only usable supplied keys, label unchecked keys unverified, and leave absent/conflicting keys ungraded. Exact-match scoring is not official ATI scoring.

Do not silently rebuild saved exams or change saved attempts. Keep uncertain content available and require explicit selection before practicing only a subset. Templates and structured files remain optional.

All library storage is local to the browser and site address. Maintain export/restore support and explain the absence of account synchronization.

## Future validation

Physical iPad/touch validation and new held-out PDF layout families remain useful follow-up work. Timers, notes/scratchpads, and expanded analytics are deferred.

Answer exports now have synthetic regressions, local browser checks, and a completed automated evaluation across the complete personal exam collection. The evaluation used simulated responses in original and shuffled order, blank attempts, and mixed responses; independently checked generated text, original-page preservation, and drawn answer placement; and verified backup restoration. Detailed results remain private. Direct marks remain conservative: some layouts and advanced responses use the appended report. Physical-device checks and unfamiliar layouts remain follow-up work.

## Source publication

Keep the public README and documentation focused on usage and technical behavior. Detailed local development records belong in ignored `private-notes/`; real exams belong in ignored `samples/` and temporary audit artifacts in ignored `work/`.

The user has authorized publishing the tested answer-export upgrade to GitHub. Use the existing GitHub Pages workflow; keep personal exams, generated reports, and detailed audit evidence local.

The GitHub source repository is public. GitHub Pages serves the app directly at https://sleepyius.github.io/exam-studio/. The Pages workflow tests each push to `main`, then publishes only `dist/`; keep its publishing source set to GitHub Actions. Do not deploy the repository root or its README as the website.

GitHub Pages publication does not deploy the existing private Sites app. Preserve `.openai/hosting.json` and do not change the Sites audience or deploy there without further direction.
