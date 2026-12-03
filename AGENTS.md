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
- The user explicitly resumed implementation on December 3, 2026. Prototype 01 is implemented; consult the README and plan for current scope and limits.
- Update the plan and README as decisions or implementation status change.
