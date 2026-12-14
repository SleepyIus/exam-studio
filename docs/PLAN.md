# Project scope

Exam Studio is a reusable browser app for importing practice exams and taking them in a clean interface. It works independently of chat, using local rules and validation with no AI service or model calls.

## Current behavior

- Import varying PDF layouts and structured exam JSON. Preserve prompts, choices, supplied keys, rationales, exhibits, source references, and necessary case context.
- Recognize answer keys introduced by a numbered part or section. Keep repeated prompts, per-choice rationales, and takeaways in the answer section. Compare the repeated stem and labeled answer text with the original question and check for disagreement with the answer grid. Keep conflicts ungraded and preserve genuine repeated numbers in separate test sections.
- Resume numbered questions after a blank answer sheet only with a real stem and response evidence. Recognize numbered exam-key headings, retain numeric response units, and match scalar keys only to the requested unit. Preserve bounded inline vector plots as source crops, including axis labels, without interpreting their content. Carry earlier titled-case material and figures forward within that case; never attach later updates or keys to earlier questions.
- Separate introductory blueprints from questions, retain questions around graph values, and read explicit supplied keys with competency metadata. Resume a final answer-key section after references. Preserve confidently bounded bar graphs and ruled reference tables as source excerpts, including wrapped cells; do not infer answers or interactive matrix controls from their geometry.
- Keep the normal flow simple from import through setup, practice, and results. Answers stay hidden until submission by default. Source review and repair are optional.
- Offer Immediate feedback in setup and during practice in both themes. Check answer locks only a complete response with a usable key, then shows that question’s result, key status, displayed choices, and any source rationale. Keep locks through navigation, toggling feedback, resume, and backup transfer. Use the same scoring settings as submission. Record how many answers were checked in the completed report.
- Use one workspace tab row: Your exams, Question bank, Import exam, and Tools & backup in both themes. Remove the Native sidebar and duplicate ATI navigation; retain a compact logo and theme header. Default to saved exams, keep tabs visible while scrolling, and preserve search, organization, bank selections, and saved attempts when switching sections. Support keyboard arrows/Home/End and touch targets of at least 44 pixels. Import samples remain in Import; backup/restore, help, and the optional creation prompt live in Tools & backup.
- Support basic choices, matrices, linked decisions, bow-ties, cloze/drop-down, ordering, highlighting, and numeric/date entries. Recognition remains conservative and layout-dependent.
- Organize sources by course and exam block. Archive reversibly; exclude older and archived material from new selections by default.
- Build custom exams as independent snapshots. Preserve case dependencies, source documents, user edits, completed attempts, and backup compatibility.
- Offer file and copy/paste backup transfer for individual exams and the library. Embed all available original and key PDF bytes, including custom-exam sources; show included filenames and identify absent originals. Use the same checked restore route for files and pasted text, accept older backups, and check new backups for transfer changes before any storage write. Restore separate copies in one exam-storage transaction and roll back organization settings on failure. Limit pasted backups to 10 MB and retain every PDF in the downloadable file for larger backups.
- Offer optional choice shuffling, forward-only navigation, focused practice, a reading bar, strikeout, and reading preferences in Native and ATI-inspired themes.
- Extend strikeout marks across the answer-text area while preserving answer controls and reversible marks. Split answered-and-flagged progress tiles from top-left to bottom-right, with the flag color and icon in the upper-right half and answered color in the lower-left half. Keep explicit accessible status labels and a matching progress legend in both themes.
- Keep question navigation compact in both themes: scroll the number grid independently, retain its position when answers or flags change, and reveal the current number on navigation, resume, or opening the ATI Questions menu. Reserve a separate scrollbar lane, including for overlay scrollbars, without narrowing the question buttons. Keep the progress count, status legend, and submit control outside the number scroller; collapse the Native scoring explanation. Preserve keyboard access and forward-only restrictions.
- Use one compact exam header with the logo, exam title, Settings, and Save & exit in both themes. Remove the separate practice/theme strip and tool row; keep the ATI orange accent. Long titles truncate visually while retaining the full accessible text and title tooltip. Move theme, reading bar, text size, spacing, and strikeout into the floating Settings panel; retain the R shortcut and return reading-bar focus to Settings when its toggle is hidden. Open Settings without moving the exam. Keep it within the viewport and scroll its contents on short screens. Support Close, Escape, outside-click dismissal, and normal keyboard navigation; retain existing reading and strikeout settings.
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
