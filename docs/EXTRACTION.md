# PDF extraction design

Parser version 5 keeps the existing question parser and adds structural evidence before reading-order reconstruction. Processing stays in the browser with the bundled PDF.js reader. No authoring template, tags, AI service, model or API key is required.

## Evidence pipeline

1. Preserve PDF.js decoded text and explicit authored ActualText separately from normalized text. Stable item IDs connect raw strings, font metrics, transforms, line endings, normalized items and coverage blocks.
2. Use full viewport transforms for reading coordinates and original-page display coordinates. Rotation, CropBox offsets and UserUnit remain attached to each page. Unsupported orientations stay available for review rather than being guessed.
3. Read drawing operators, optional structure tags and form annotations. Failure of an optional PDF.js evidence request leaves text extraction available with a warning.
4. Reconstruct conservative rectangular table candidates from connected horizontal/vertical edges. Associate text with cells, including empty cells and wrapped row labels. Merged/open boundaries and text crossing cells invalidate automatic reconstruction. Drawn marks, images and saved form values inside response cells prevent automatic matrix conversion.
5. Protect tables and boxed regions; recursively divide whitespace gutters and full-width heading bands. This supports unequal or multiple columns and continuation pages without requiring a new question heading. Tags can corroborate headings/tables or flag conflicting order. Unassociated sidebar/boxed text stays in source coverage. The existing question-start column fallback and explicit single-column setting remain available.
6. Feed the existing parser and validators. Matrix recognition still requires suitable instructions, unique headers/rows, complete cells and one unambiguous question association. Only explicit source keys can grade; missing/conflicting keys remain ungraded and unchecked supplied keys remain labeled unverified.

The modules are `dist/extraction.mjs`, `pdf-geometry.mjs`, `pdf-evidence.mjs`, `table-geometry.mjs`, `layout.mjs`, `parser.mjs` and `matrix-import.mjs`. Backup validation in `extraction-data.mjs` accepts earlier records without the new optional evidence and validates new geometry and source references. Saved user edits are not automatically rebuilt.

## Diagnostics and limits

After explicitly showing the source, **Fix import → Advanced import tools → Extraction diagnostics** shows raw text, coverage links, region order, edges/cells, linked tags and form/image bounds. Its export stays local. The ordinary setup/practice flow contains none of this developer detail.

These are structural clues, not proof of lossless extraction or clinical correctness. A known image boundary does not identify its content or automatically attach it to a question. Case/exhibit associations still use existing explicit rules or manual controls. Tagged reading order does not override contradictory geometry. Saved field values and printed marks are never presumed correct answers.

Inspection is bounded: 300,000 drawing operations, 12,000 retained edges, 1,000 boxes, 500 images, 2,000 marks, 5,000 tag nodes and 500 form fields per page. Cell reconstruction is skipped above 1,200 reliable axis-aligned edges; candidates have at most 31 rows and 11 columns (including headers). Complex clipping, dashed/transparent borders, nested form clipping, merged cells and ambiguous or premarked tables remain conservative/manual cases. Unnumbered boxed prose may need explicit question association. Rotated or irregular text beyond supported orientations remains reviewable. There is no scan OCR or new advanced question interaction.

Rich evidence increases backup size. The latest 12-original browser export with four synthetic entries is about 80 MB. Restore accepts up to the existing 100 MB limit; individual exam exports are available for larger libraries.

## Secondary-reader decision

The recommendation was to evaluate an additional reader only after structural improvements. Independent development extraction with pdfplumber 0.11.9 was compared against exact expected strings in the tagged, untagged, rotated/cropped and held-out fixtures. Its text order sometimes broke contiguous strings; the main pipeline retained the expected fields. No incremental recovery case was demonstrated. The original-file regression also retained all previously verified fields. These observations do not establish that PDF.js never loses text.

MuPDF.js was inspected as a browser candidate, not installed or browser-benchmarked. On December 4, 2026, registry metadata for version 1.28.6 reported an unpacked package of 14,311,321 bytes and AGPL-3.0-or-later; the vendor documents open-source and commercial licensing. That is package size, not measured browser download or memory usage. Adding a runtime remains deferred until a reproducible extraction loss establishes benefit and browser packaging, performance and licensing suitability can be evaluated. Native reference timings are not browser performance measurements.

Primary references: [PDF.js APIs](https://mozilla.github.io/pdf.js/api/draft/api.js.html), [pdfplumber table method](https://github.com/jsvine/pdfplumber#extracting-tables), [MuPDF.js licensing FAQ](https://mupdfjs.readthedocs.io/en/latest/faq/index.html). pdfplumber is a development reference, not a browser dependency.

## Verification

Run `node --test tests/*.test.mjs`. Synthetic PDF generators are `tests/make_layout_fixtures.py` and `tests/make_layout_holdout.py`; checked-in JSON snapshots preserve bundled PDF.js extraction. `layout-expected.json` specifies independent nonclinical expected content. Automated checks compare exact prompts, choices, row/column identities, modes and explicit keys, plus geometry/source references and malformed backup rejection.

The separate four-column/rotated-table family was designed after the initial rules and passed without tuning; it is now a regression fixture and is no longer an untouched future holdout. Fresh browser uploads, source render inspection, save/reload/resume/submit and backup restore supplement snapshot tests. See `TESTING.md` for results. Real exams and evidence remain in ignored `samples/` and `work/`; the next 64 originals were not included in this upgrade.
