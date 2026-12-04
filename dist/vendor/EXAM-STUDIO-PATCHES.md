# Local PDF.js change

The bundled PDF.js 5.4.624 worker retains its Apache-2.0 license. In the text
extraction handler for `beginMarkedContentProps`, a small local patch exposes
the PDF's authored `/ActualText` string on the marked-content item. The change
only affects text extraction with `includeMarkedContent: true`; drawing and
font maps are unchanged.

`../pdf-text.mjs` uses these explicit replacements for single-line spans while
retaining their geometry. It does not guess mappings for private-use glyphs.
Keep this patch and the ActualText regression tests when updating PDF.js, or
replace them with equivalent upstream support. Multi-line replacement spans
remain a recognition limit.
