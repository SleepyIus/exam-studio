# Prototype verification — December 3, 2026

## Automated checks

Run `node --test tests/*.test.mjs` (Node.js 24 was used). Eighteen tests cover:

- Exact expected prompts, choices, types, selection counts, and key mappings from synthetic PDF text/position snapshots.
- Two-column ordering, wrapped choices across pages, inline choices, repeated headers, indented numbered steps, and alternative question headings.
- Advanced-format detection, empty scanned documents, missing choices, duplicate/conflicting keys, and unmatched question references.
- Exact-set scoring, unanswered and ungraded questions, numeric equivalence, and tolerance boundaries.
- JSON backup source-byte round trips, saved attempt/history preservation, draft settings, and malformed backup rejection.

`tests/make_fixtures.py` creates five nonclinical PDFs with ReportLab and extracts independent word coordinates with pdfplumber. The committed snapshots let the Node tests run without Python dependencies. These tests exercise structural parsing, not clinical correctness.

## Observed browser checks

Verified through the actual interface at a local HTTP server:

1. Imported the bundled six-question PDF through PDF.js and displayed the original pages beside the editable questions.
2. Confirmed all questions and practiced multiple choice, SATA, select-two, and numeric entry. A third selection on a select-two question was refused.
3. Saved, reloaded, and resumed with responses and a flag retained.
4. Submitted with four correct, one incorrect, and one unanswered question without a key. Results showed **80% (4/5 graded), 1 ungraded**, as expected.
5. Reloaded the library; the saved score and Results action remained available.
6. Exported an actual JSON download and restored it through the file picker. The restored copy retained six questions, five graded keys, the source PDF, and the previous 80% score.
7. Uploaded a different, two-column PDF. Four questions appeared in the expected reading order, with correct choices, numeric key, and a column-review notice.
8. Attached a separate four-entry answer key and switched the source viewer between the exam and key documents.
9. Changed PDF zoom to 150% and back. The rendered canvas dimensions updated.
10. Captured the library preview and checked browser error logs; no errors were reported.

The browser automation's download wait was unusually slow, but the file downloaded and was successfully restored. There is no automated browser test runner in this repository. The exported file was a synthetic test exam.

## Limits of this verification

- Real user nursing PDFs and clinical answer correctness have not been validated.
- Full manual split/merge/exhibit flows, storage-quota exhaustion, encrypted PDFs, and multiple browser engines have not been exhaustively exercised.
- Mobile-specific viewport testing has not been completed.
- OCR and advanced NGN interactions are not implemented. Recognition of those layouts is heuristic, so review remains mandatory.
- Local previews and the published site use separate browser storage. Export/restore is the transfer mechanism.
