# Linked decisions, bow-ties and cloze

Completed locally December 4, 2026, after the user resumed from the short pre-sleep foundation checkpoint. The linked/bow-tie checkpoint below records parser version 8. Parser version 9 also reuses this model for cloze/drop-down questions; see [Cloze design](CLOZE.md). No publication.

## Data and practice behavior

`response-groups.mjs` validates group definitions, partial responses, completion and exact-match scoring. `response-group-view.mjs` supplies Native/ATI controls, editing, and result text. Core readiness, saved attempts, backup validation and optional exam JSON import use the same model.

- Linked questions contain 2–20 groups; bow-ties contain exactly three; cloze questions contain 1–20 single-selection blanks. Each group has a stable ID, instructions, a mode and 2–26 choices. Choice IDs and printed labels are unique within a bank and may repeat between banks.
- Modes are single, multiple (select all that apply), or selectN with an explicit count. Each group is answered separately. Partial responses save and resume; the question is complete only when all counts are satisfied.
- Responses and keys map group IDs to arrays of choice IDs. One point requires an exact match in every group. Missing, partial, invalid or conflicting keys stay ungraded. Unchecked supplied keys produce an Unverified score, according to the user's existing preference; nothing automatically confirms a key.
- Answers and rationales stay hidden until submission, unless the user deliberately opens them in optional editing. The source PDF remains available there. Linked/bow-tie controls use radio buttons/checkboxes; cloze controls use labeled native selects. All preserve source order. No drag gesture is required.
- Group and choice order remain fixed, even with choice shuffling enabled. Conditional branching and official ATI partial-credit rules are not implemented.
- Existing saved exams, edits and attempts are not rebuilt. Reimport a separate copy or use the explicit rebuild preview. Source PDF bytes, coverage links, case context and exhibits remain attached.

## PDF recognition

`group-import.mjs` requires recognizable group headings, explicit selection instructions and distinct labeled banks. It handles vertical linked decisions, vertical/three-column bow-ties, wrapped choices, repeated letters per bank, and labels such as C1/I1/M1. Horizontal banks use the preserved geometry and source IDs; overlapping or multi-page horizontal banks remain unresolved. Inline question headers retain their prompt text. Selection counts and clinical content are never guessed.

The key pipeline handles positional keys (A / B), named banks, prefixed labels, wrapped keys and explicit rationale headings. Every group must resolve completely. Quick and detailed keys must agree. Repeated question numbers require a unique section; document identity prevents applying an attached key to another source. Rationale boundaries exclude following questions and source appendices. Unlettered/text-key bow-ties are still outside automatic recognition.

Optional structured files accept types `linked` and `bowtie` with `groups` and a grouped `key`. See `fixtures/response-groups.exam.json` and the published local schema. This is an optional convenience, not a PDF authoring requirement.

## Earlier linked/bow-tie verification and limits (parser 8)

All 358 automated tests pass, including the original 19 isolated group tests and 18 integration tests. The eight-page nonclinical PDF and its reproducible generator cover vertical, column and prefixed banks; repeated labels; a short following question; wrapped, missing and conflicting keys; and rationale boundaries. Additional tests cover inline prompts, multi-page refusal, attached keys, prototype-property IDs, save/restore, optional JSON, hidden answers, shuffling exclusions and bulk correction/undo.

Fresh extraction of all 76 complete originals retains 3,863 records. There are 3,665 playable questions (264 newly enabled), 3,266 supplied keys and 399 playable questions without a key. The earlier 3,401 playable questions have unchanged compared semantic fields. Independent PDF text checks match all 264 new prompts, 1,929 choice texts and 262 supplied keys. Two newly enabled bow-ties are from keyless originals and remain ungraded.

Actual browser checks cover the synthetic PDF and three complete originals representing linked decisions, prefixed-label banks and three-column/wrapped-key layouts. Save/reload/resume/submit works in both themes; synthetic export/restore and key editing pass. Original-file exported fields and PDF bytes match the engine and source. Responsive inspection found no horizontal page overflow at 390 CSS pixels. No browser console errors were captured.

198 records remain unresolved: 65 cloze/drop-down, 55 highlight, 43 ordering, 31 matrices, three compound/date entries and one unlettered bow-tie. This is not universal PDF recognition, exhaustive exhibit verification or clinical validation. Private audit details remain in `samples/evaluation/response-groups-01/` and `work/groups/`.
