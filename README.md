# Kryon Print

Prepare text pages and writing sheets locally. Edit the heading and body, switch between plain and ruled paper, and use **Add page** or **Duplicate** to extend the document. Move pages in reading order with **Earlier** and **Later**. The editor keeps one local draft in `kryon-print/draft.json` through Ziran storage.

Single pages support A3 through A6 in either orientation. Margins apply to each logical page. **Folded booklet** keeps the single-page settings for later and lays out A5 leaves on landscape A4. Select a page under the proof to edit it. Step through the sheet sides to check both faces and any padding. For a folded copy, use actual size and short-edge duplex, keep the sheets in order and fold the stack down the centre.

**Export PDF** writes a new document and shows its path. The Linux provider uses the Documents folder under `Ziran/Print`. Only **Print…** followed by **Send to printer** submits the document to the system default printer. The application prepares its own pages. It does not import existing PDFs. Text must fit the chosen page and use glyphs in the bundled Lato Regular font (see `FONT-LICENSE.txt`).

## Build and test

From `kryon/print` in the Projects checkout run `../../ziran/ziran install`, `make check`, `make` and `make linux`. The portable image is `build/print.zx`. The Linux application runs the same TSX workspace in the native ZX renderer. The PDF provider currently supports Linux and Android rendering. Web PDF rendering is unavailable.

`python3 tests/native.py` runs the Linux application in a private Xvfb session with temporary storage. It requires X11 utilities, xdotool, ImageMagick and Poppler. It never submits a print job.

`document.ts` maps editable pages to the public PDF types and binds logical pages to sides returned by `ziran/print/booklet`. Rendering, wrapping, PDF creation and printer transport stay in the shared modules.

## Using the workspace

Import `kryon/print/workspace` from the source package. The entry has no window, draft store, theme or startup code. Supply `PrintDocument` with prepared PDF pages, a font and layout. `renderProof` takes a zero-based physical side and preview-only quarter turns. Supply reading order for single pages or imposed order for folded sheets. `savePdf` exports the entire supplied sequence. Call `submitPdf` only after the user requests printing.

Use `paperChoices`, `rotationControls`, `proofImage`, `navigation` and `outputButton` with the embedding app’s labels, classes and callbacks. The caller owns the selected page or side, proof cache and output permissions.
