# Project guidance

Read `README.md` and `docs/PLAN.md` before continuing implementation.

- Build a simple, reusable exam tool that works independently of this chat.
- The app's importer must use rules and validation, without AI services or model calls.
- Preserve the user's choice of option A: a clean, rebuilt exam interface. Show the source PDF during import review.
- Handle varying PDF designs with multiple structural rules, not one fixed template.
- Preserve question text, choices, exhibits, source references, and answer-key associations. Flag ambiguous or missing information for correction.
- Do not invent clinical answers or rationales. Questions without a confirmed key remain ungraded.
- Distinguish support for a question interaction from reliable automatic recognition of that interaction in a PDF.
- Keep the app's workflow simple. Start with the agreed prototype types and clearly describe unsupported formats.
- Store initial exams locally in the browser and provide backup/export. Explain the device-specific storage behavior.
- Use synthetic fixture documents for automated tests. Keep user exam files in `samples/` and out of source publication by default.
- Reuse `.openai/hosting.json` for the existing Sites project and preserve its private audience unless the user requests otherwise.
- Publishing direction — December 4, 2026: all 76 complete original exam files have finished testing, and the user explicitly authorized uploading the current app to https://github.com/SleepyIus/exam-studio. Include application source, documentation, tests and synthetic fixtures; keep real exams and private audit evidence excluded. This lifts the earlier hold for this GitHub upload only. Do not save hosted Sites versions or deploy to Sites without further direction.
- The user explicitly resumed implementation on December 3, 2026. Prototype 01 is implemented; consult the README and plan for current scope and limits.
- Update the plan and README as decisions or implementation status change.

- Keep README.md and public documentation concise. Store detailed local development history in ignored `private-notes/`; do not publish those notes. Older public documentation remains in Git history by user choice.
- The user authorized GitHub Pages publication. Publish only `dist/` using `.github/workflows/pages.yml` so the main Pages address opens the app. Keep real exams, private notes, and audit artifacts excluded. This does not authorize deployment to the separate private Sites app.
