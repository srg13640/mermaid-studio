# Mermaid Studio — Lite

A **minified clone** of Mermaid Studio, built to embed in a host page, CMS block, wiki, or intranet HTML field.
Same full Visual Builder; **285 KB** instead of **4.7 MB** (16.4× smaller, 93.9% off).

| Artifact | Size |
| :--- | ---: |
| `Mermaid Studio.html` (full, upstream) | 4,777,660 B (4.7 MB) |
| `Mermaid Studio (Lite).html` | **291,510 B (285 KB)** |
| …gzipped (if the host serves the file rather than pasting it) | 73 KB |

The file is a single self-contained `.html` — no external scripts, styles, fonts,
or network calls (CSP still `connect-src 'none'`). Paste the whole file into the box.

## What was removed (and why it's safe)

The full app already renders diagrams with its **own native SVG engine** (`renderStudioScene`)
and its **own Smart Snake layout**. Mermaid and CodeMirror were dead weight for the
native `.studio.json` diagrams (the change-request process, the capital-project process). So:

| Removed | Saved | Replacement |
| :--- | ---: | :--- |
| Mermaid 11 (+ dagre, cytoscape, katex, DOMPurify) | ~3.29 MB | Native SVG scene renderer (already in the app) |
| CodeMirror 6 stack | ~256 KB | Plain `<textarea>` for the Advanced Mermaid tab |
| 3 inlined variable fonts (Inter / IBM Plex / Source Sans 3) | ~717 KB | System font stack (picker still offers 3 looks) |

## What's identical to the full app

Full Visual Builder: add/edit steps (14 shapes), phases, substeps, decisions,
branches, loops; the **Smart Snake / Vertical / Horizontal / Freeform** arrangements
(verified byte-for-byte deterministic); inspector, structure list, undo/redo, autosave;
pan/zoom/fit; **Studio JSON import/export**; **SVG / PNG / PDF export**; the bundled
example diagrams and the 60-step PRODUCT_CONTRACT benchmark.

## Behavior differences (the only ones)

1. **No legacy Mermaid *rendering*.** Importing Mermaid text that falls *outside* the
   Studio-convertible subset can't be rasterized (that needed Mermaid). The text stays
   editable in the ⚙️ Advanced Mermaid tab and the canvas shows a clear notice; simplify
   it to the supported subset and click **Apply Mermaid to Diagram** to convert. Native
   Studio diagrams and in-subset Mermaid import are unaffected.
2. **Advanced Mermaid tab is a plain textarea** — no syntax highlighting / line numbers.
   Generating, viewing, editing, and Applying Mermaid text all still work.
3. **System fonts.** Node sizes are measured live, so layout stays correct; exact glyph
   shapes match whatever sans-serif the viewer's OS provides.

## Build

```bash
node lite/build.mjs
```

Resolves esbuild from the parent project's `node_modules` (nothing to install here).
Output: `lite/Mermaid Studio (Lite).html`. Sources live in `lite/src/`
(diffed down from the upstream `src/` — see the header comments in `src/app.js`).

## If 285 KB is still too big for the box

Further levers, in rough order of savings-vs-effort (say the word and I'll apply them):
- Drop PNG/PDF export (keep SVG + JSON) — a few KB of code.
- Drop the Advanced Mermaid tab + Mermaid import/export entirely (Studio JSON only).
- Ship fewer bundled example presets / drop the benchmark fixture (data, not code).
- Host the file and `<iframe>` it instead of pasting, if the host allows an iframe or a URL.
