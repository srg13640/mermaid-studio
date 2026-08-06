# Mermaid Studio

**A private process-diagram workspace with a standalone HTML fallback.** From the
parent folder, double-click `Start Mermaid Studio.command` to open the editor,
the `diagrams/` workspace, and the optional Ollama-powered JSON
assistant. The generated `Mermaid Studio.html` still works by itself when you
want the editor without the local assistant.

Mermaid Studio is for people who need to draw an *ordered* process — an intake
pipeline, an approval chain, a change-control workflow — and keep it accurate as
it changes. It is built around the idea that a process diagram is a **structured
document** (phases, numbered steps, substeps, decisions, branches, loops), not a
picture. The layout is computed from that structure, so adding a step in the
middle renumbers and re-flows everything instead of leaving you to drag boxes
around.

If you have ever maintained a 60-step approval process in a drawing tool, this is
the tool for that.

![Mermaid Studio editing a 115-step change-request process: visual builder on the left, computed Smart Snake layout on the right](docs/screenshot.png)

---

## Quick start

### Option A — use the local workspace (recommended for this project)

1. Go up one folder and double-click `Start Mermaid Studio.command`.
   If Terminal is already open in this folder, `npm start` is the equivalent
   one-command startup.
2. Leave its Terminal window open while you work.
3. Use **Local AI** to generate reviewable JSON, **Workspace** to open diagrams,
   and **Save to Folder** to update `diagrams/`.
4. Use **Attach source file** when Gemma should build the diagram from a Word,
   PowerPoint, Excel, PDF, text, RTF, or OpenDocument file. Extraction happens
   locally and the original file is not copied into the workspace. Long
   documents are read section-by-section (with live progress in the dialog)
   before the outline is assembled, so a 30-page guide takes a few minutes but
   arrives with its real structure intact.

The server binds only to `127.0.0.1`. Its file access is limited to
`diagrams/*.studio.json`, and its small activity memory stays in the ignored
`.mermaid-studio/` folder.

### Option B — download the standalone built file

1. Grab `Mermaid Studio.html` from the [Releases](../../releases) page.
2. Double-click it. Any modern browser (Chrome 110+, Firefox 110+, Safari 16+).
3. That's it. Your work autosaves to browser storage; `💾 Save File` writes a
   portable `.json` you can email, commit, or archive.

The built artifacts are **not** committed to this repository — they are ~4.6 MB
of inlined third-party code and fonts, which would make every clone and every
rebuild enormous. They are published as Release assets instead.

### Option C — build from source

```bash
npm install
npm run build     # -> "Mermaid Studio.html"
npm run verify    # 53 static assertions against the built file
npm run test:ai   # deterministic AI-pipeline tests (no Ollama needed)
```

To also build the lightweight variant:

```bash
node lite/build.mjs   # -> "lite/Mermaid Studio (Lite).html"
```

Requires Node.js 18 or newer (the toolchain is esbuild 0.25); developed and
verified on Node 24. `npm install` pulls in Mermaid, CodeMirror, and the three
fonts, which the build inlines — after that, nothing at runtime is fetched from
anywhere.

---

## Offline by construction

This is not "works offline if you happen to be disconnected." The shipped file
carries this Content-Security-Policy in its `<head>`:

```
default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';
font-src data:; img-src data: blob:; connect-src 'self'; object-src 'none';
base-uri 'none'; form-action 'none'
```

`connect-src 'self'` limits requests to the same origin. In standalone
`file://` mode there is no local API origin, so the editor remains self-contained;
when started with the launcher, the same-origin API provides the diagram workspace
and forwards explicit generation requests to local Ollama. `default-src 'none'` plus
`font-src data:` and `img-src data: blob:` means every script, style, font, and
image must already be inside the file. `form-action 'none'` means nothing can be
posted anywhere.

The verification suite enforces this mechanically: it asserts the CSP string is
present, that no `<script src>` or external `<link>` survives, that every CSS
`url()` is a `data:`/`blob:` URL, and that at least three `@font-face` families
carry embedded base64 WOFF2 payloads. A build that reintroduced a CDN reference
would fail `npm run verify`.

---

## The two builds

| | Full | Lite |
| :--- | ---: | ---: |
| File | `Mermaid Studio.html` | `lite/Mermaid Studio (Lite).html` |
| Size | 4,777,924 B (4.56 MB) | 291,352 B (285 KB) |
| Gzipped | — | ~73 KB |
| Mermaid 11 rendering | ✅ | ❌ |
| CodeMirror 6 editor | ✅ | plain `<textarea>` |
| Bundled fonts | Inter / IBM Plex Sans / Source Sans 3 | system font stack |
| Everything else | ✅ | ✅ |

The lite build exists because the app draws Studio documents with its **own**
native SVG renderer and its own layout engine — Mermaid and CodeMirror are only
needed for the Mermaid *interop* surface. Dropping them yields a file small
enough to paste into a CMS block, wiki page, or intranet HTML field.

What you give up in lite, precisely:

1. **No legacy Mermaid rendering.** Mermaid text outside the Studio-convertible
   subset can't be drawn; it stays editable in the Advanced Mermaid tab with a
   clear notice on the canvas. Native Studio diagrams and in-subset Mermaid
   import are unaffected.
2. **No syntax highlighting** in the Advanced Mermaid tab.
3. **System fonts.** Node sizes are measured live so layout stays correct, but
   glyphs match whatever sans-serif the viewer's OS provides.

See [`lite/README-LITE.md`](lite/README-LITE.md) for details.

---

## Core concepts

### The Studio document is the source of truth

What you edit is **not** Mermaid text. It is a versioned Studio Document
(`schemaVersion: 1`) containing:

- **Phases** — named bands the process is divided into.
- **Main steps** — ordered by a global `sequence` number.
- **Substeps** — exactly one level deep, children of a main step, ordered
  locally. They render in a bounded pocket under their parent.
- **Connections** — with labels, arrow types, and routing preferences.
- **Overrides** — manual node positions and connection bend offsets.
- Node styles, badges, font settings, and export settings.

Every step, phase, and connection carries an **opaque ID** (`nd_…`, `ph_…`,
`cn_…`) minted once at creation and never recomputed from a label, position, or
Mermaid token. This is the reason reordering steps, renaming a label, reversing
an arrow, or having two connections between the same pair of steps can never
scramble a saved position, color, or route onto the wrong element.

Structural concepts are **derived, never stored as flags**:

- A **decision** is a diamond-shaped step with 2 or more outgoing connections.
- Its **primary continuation** is the connection to the numerically next step in
  sequence; every other forward connection is a **branch**.
- A **loop** is a connection whose target sequence is *earlier* than its source.

That means you can't get a diagram into a state where the picture and the
semantics disagree.

### Four arrangements

The **Arrange** menu offers:

- **Smart Snake** (default) — deterministic boustrophedon rows: left→right, then
  right→left, with explicit turn connectors. Each phase gets full rows of its own
  with an outline and centered title. Branches and turns travel reserved
  horizontal corridors, one lane per connection. Loops exit the top of their
  source and route through corridors and side margins entirely outside the
  forward path. Node sizes come from measured label text using your actual font
  settings, so long labels never overlap. **Identical input always produces the
  identical layout** — verifiable via the `computeSmartSnake()` test hook.
- **Vertical** and **Horizontal** — the same engine reading top-to-bottom in
  columns or left-to-right on every row, with the same corridor, lane, loop, and
  pocket guarantees.
- **Freeform** — freezes every node's current coordinate on entry, so nothing
  re-flows when you edit labels; steps stay exactly where you drag them.

Switching arrangement recomputes coordinates only. It never changes sequence,
grouping, or connections. Nodes you have dragged stay put until you explicitly
confirm **Auto layout**.

### Studio JSON is lossless; Mermaid is a gated boundary

This is the most important thing to understand about the app.

| Direction | Guarantee |
| :--- | :--- |
| **Studio JSON save / open** | Fully lossless round-trip — steps, phases, substeps, connections, styles, badges, positions, routes. This is the save format. |
| **Mermaid export (`.mmd`)** | Lossy by design, **never silently**. Always shows a pre-export compatibility summary first: substeps flatten into their parent's phase, arrangement coordinates and manual adjustments are dropped (Mermaid has no coordinate syntax), badges are dropped. Exporting never mutates your document. |
| **Mermaid import** | "Convert fully or stay legacy" — never partial. A file using constructs outside the supported subset arrives byte-identical in **legacy mode**: Mermaid renders it, but arrangements and structure editing are disabled until you convert, and conversion refuses (naming the blockers) until the text is fully inside the subset. |
| **Apply Mermaid to Diagram** | Requires an explicit click and shows the loss list first. It is one undo step. |

The Advanced Mermaid tab shows text generated *fresh from the document* on every
change. It is a one-way projection. The app never parses it back as the real
diagram unless you ask it to.

Every load path — browser storage, the diagram library, opened `.json` files —
goes through the same validation gate. Malformed records, duplicate IDs, dangling
connections, substeps with no parent, null override maps, and future
`schemaVersion` values are rejected with a clear message and **never touch the
diagram currently loaded**.

---

## Features

**Structure editing**
- Add steps with a name, one of 14 semantic shapes, a color role, a target
  phase, a connect-from source, and connection text — no syntax anywhere.
- 14 native shapes: rectangle, rounded, stadium, subroutine, diamond, circle,
  hexagon, parallelogram, cylinder, document, multidocument, cloud, trapezoid,
  callout.
- Create, rename, reorder, and remove phases; assign any step to a phase.
- Process Structure list showing every phase, step, and substep in reading
  order — click to select, drag rows or use ⬆︎/⬇︎ to reorder, arrow-key
  navigation between rows.
- Inspector for label, shape, color, badge, phase, connections, Move
  Earlier/Later, Add Next Step, Add Substep, and **Make Main Step** (promote a
  substep). Selecting a connection exposes its label, routing mode, width,
  reverse direction, and delete.
- Full undo/redo over every structural, styling, coordinate, and routing change;
  autosave to browser storage and a **My Diagrams** library.

**Canvas**
- Background drag / 1-finger touch / 2-finger trackpad scroll to pan;
  pointer-centered wheel and pinch zoom; continuous vector zoom from 5% to 2000%.
- Content-aware pan clamping — at least a 64px sliver of real content stays
  visible at any zoom.
- ⌗ Fit, a live zoom percentage on the reset button, and a
  **Full Canvas ⇄ Split View** toggle.
- **Fix Spacing** repairs genuine collisions and refreshes routes without
  touching your structure; **Auto layout** (confirmable, one-step-undoable)
  clears manual positions and bend offsets and returns to the pure computed
  arrangement.

**Export**
- **SVG** and browser Save-as-PDF stay vector.
- **PNG** targets at least 3000px on its longest bound and carries a real
  300-DPI `pHYs` marker, adaptively respecting a 64-megapixel / 30,000px budget.
- All exports are viewport-independent: panning, zooming, selection, and Full
  Canvas state never crop or shift the output.

**Accessibility**
- Keyboard: arrow keys pan 40px, `+`/`-` zoom, `0` resets, `F` fits, `Escape`
  clears selection. Tab moves through nodes in sequence order, connection hit
  paths, and route handles; focused nodes nudge 8px, focused route handles adjust
  their bend by 10px (40px with Shift).
- A polite live region announces selections; dashed-blue `:focus-visible`
  indicators on all SVG interactive elements (never color alone); slider
  semantics on route handles; a global `prefers-reduced-motion` override.

**Safety**
- Confirmations before deleting connected nodes, switching templates, restoring
  the example, resetting layout, applying Mermaid text, and exporting Mermaid.
- Syntax errors in Advanced Mermaid show a banner while the last good preview
  stays intact. Malformed files produce a toast, never data loss.

**Local AI assistant (launcher mode)**
- Generates a reviewable **outline JSON** — never raw Mermaid — that you inspect
  and edit before importing. The outline speaks the renderer's full structural
  language: **phases** (named bands), **main steps** with kinds
  (start/process/decision/document/system/end), **substeps** (bounded detail
  pockets under a parent step), labeled **decision branches**, and backward
  edges that import as return loops.
- **Long sources are read in sections**: page furniture (repeated
  headers/footers, classification banners, page numbers) is stripped, the
  document is split at paragraph boundaries, each section is condensed into
  structured process notes by the local model, and the final outline is
  assembled from the merged notes. Short sources keep the fast single call.
- **Self-repairing**: invalid JSON triggers one corrective retry; duplicate
  keys, edge typos (bounded edit distance), unknown references, self-loops,
  interleaved phase membership, and over-budget substeps are repaired or
  dropped with visible warnings — a generation practically never dead-ends.
- **Live progress**: the dialog polls the server (`/api/ai/progress`) and
  narrates multi-minute runs ("Reading section 3 of 4…").
- Revise mode hands the model your **current diagram in the same outline
  format** it must produce, so revisions preserve structure instead of
  paraphrasing it.

**Bundled examples**
Two worked example processes ship with the app and are selectable from the
diagram library: a **Product Change Request Process** (intake and drafting →
standards review board → register upload and stakeholder circulation → tiered
executive decision forums → approval, registry ID and publication →
post-approval monitoring) and a **Capital Project Approval Process** (business
case → design → annual portfolio review → budget cycle → rollout → portfolio
council).

---

## Repository layout

```
.
├── src/
│   ├── app.js                 # The entire application: document model, validation,
│   │                          #   Smart Snake layout, SVG scene renderer, elbow router,
│   │                          #   viewport engine, structure editing, import/export, UI
│   ├── template.html          # Workspace markup, dialogs, toolbar, CSP
│   ├── styles.css             # Styling system, responsive rules, focus indicators
│   ├── fonts.css              # @font-face imports (fonts inlined at build time)
│   └── benchmark-fixture.js   # Canonical 60-step benchmark document (self-checking)
├── scripts/
│   ├── build.mjs                                  # Single-file bundler (esbuild + inlining)
│   ├── verify-offline.mjs                         # 53-assertion static verification suite
│   ├── emit-benchmark-fixture.mjs                 # Writes test-fixtures/benchmark-complex.json
│   ├── emit-product-change-request-process.mjs    # Writes the bundled change-request example
│   └── emit-capital-project-approval-process.mjs  # Writes the bundled capital-project example
├── diagrams/                  # Generated bundled example documents (imported by src/app.js)
├── test-fixtures/             # Generated JSON copy of the benchmark fixture
├── lite/                      # The lightweight variant: its own src/, build.mjs, and README
├── PRODUCT_CONTRACT.md        # The decision record the code is written against
├── ARCHI.md                   # Architecture: subsystems, data flow, verification sequence
├── IMPLEMENTATION_NOTES.md    # User-facing behavior, tradeoffs, known issues
├── ORCH_PLAYBOOK.md           # Commands, interaction contract, manual QA sequences
├── LICENSE                    # MIT
└── THIRD-PARTY-NOTICES.md     # Notices for everything the build inlines
```

### Verification

`npm run verify` runs 53 static assertions against the built artifact: offline
and CSP integrity, asset inlining, bundled controls, the versioned document
model, the native scene renderer, Smart Snake and its determinism hook, the
14-shape catalog, collision repair, 5%–2000% zoom, print/export paths,
arrangement and structure controls, legacy mode, import/export gates,
accessibility hardening, and the composition of the shared benchmark fixture
(5 phases, 60 main steps, 15 substeps, 4 decisions, 3 branches, 2 return loops).

The benchmark fixture is a deliberately nasty 60-step document used to keep the
layout engine honest. Load it in the built app's console with
`window.__MERMAID_STUDIO_TEST__.loadBenchmark()`.

---

## Known limitations

These all reproduce against the current build. None causes data loss. They are
listed in full rather than summarized away.

- **The Full Canvas toggle anchors the scene to the canvas, not the screen**,
  which contradicts the handler's own stated contract. On maximize, content
  slides left with the expanding canvas by the full panel width — measured at
  −597px screen displacement at default widths, and the same −597px at 400%
  zoom. Canvas-relative position is preserved to 1px, zoom scale is correctly
  preserved, and toggling back slides it +597px, so a rapid double-toggle
  returns to the exact original view with zero drift. But the scene does visibly
  jump ~600px across the screen when you switch views.
- **In Smart Snake, the first row of a new phase can read right-to-left with no
  start-side cue.** A fresh phase panel resets the reading context and Western
  readers scan left-to-right, so in some phases you encounter the phase's *last*
  steps first — including its decision — and have to notice arrowhead directions
  or the small top-entry connector to recover the real order.
- **The canvas transform does not sanitize non-finite values.** A NaN zoom or
  pan sticks: the canvas goes blank with a `translate(NaNpx, NaNpx) scale(NaN)`
  transform, and it survives all subsequent pan and zoom gestures. **Fit** and
  **Reset** recover, because they recompute all three values from the scene
  mapping.
- **The nested-subgraph flatten notice does not name what was flattened**, and it
  lives in a toast that auto-removes after 2.6 seconds. On import you are told
  that nested subgraphs were flattened into their outer phase, but never which
  one.
- **Sequence invariants are not validated on open.** Negative, duplicate, and
  `Infinity` sequence values are accepted without any message — validation only
  checks that `sequence` is a number. Rendering survives (array order breaks the
  sort tie) and the next insert renumbers everything 1..n, but until then
  "primary continuation" and loop detection are being computed over meaningless
  values, which silently changes branch and loop classification.
- **A decision-branch route can strike through a sibling branch's label pill** in
  a dense decision fan under Smart Snake. Reproduced deterministically in a
  6-labeled-route decision: the vertical drop line of one branch cuts through the
  stacked label pill of a sibling branch. All other collision classes
  (pill-over-node, pill-over-pill, path-through-node, label-escapes-node,
  node-over-node) are clean in that scenario. **This one is unresolved.**

Also worth knowing, by design rather than by defect:

- **Mermaid text cannot hold a Studio diagram.** Substep grouping, arrangement
  coordinates, manual adjustments, and badges have no Mermaid representation.
  That is why Studio JSON is the save format.
- **Legacy mode is deliberately strict.** A Mermaid file using anything outside
  the supported subset stays text-only rather than being half-converted.
- **Manual overrides trade determinism for control.** A dragged node takes its
  connections off the precomputed Smart Snake routes and onto the live elbow
  router until you confirm **Auto layout**.

---

## Distribution

Built artifacts are attached to [GitHub Releases](../../releases), not committed
to the repository:

- `Mermaid Studio.html` — the full build (4.56 MB)
- `Mermaid Studio (Lite).html` — the lightweight build (285 KB)

Both are single files with no companions. Download one and open it.

---

## License

Mermaid Studio's own code is **MIT licensed** — see [`LICENSE`](LICENSE).

The full build inlines third-party JavaScript and font binaries into the shipped
HTML, so redistributing that file redistributes those components too. Their
license notices, versions, and copyright holders — read from the actual
installed packages — are in
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md), which must travel with any
copy of the built artifact.

In brief: Mermaid, CodeMirror, and most of the dependency tree are MIT; the D3
family is ISC; `d3-sankey` and `d3-ease` are BSD-3-Clause; DOMPurify is
MPL-2.0 or Apache-2.0 at your option; and the three bundled fonts (Inter, IBM
Plex Sans, Source Sans 3) are under the SIL Open Font License 1.1.

The lite build contains no third-party code or fonts at all.
