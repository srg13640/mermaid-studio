# Mermaid Studio — System Architecture (ARCHI.md)

## Overview & System Boundary

**Mermaid Studio** is a self-contained, single-file offline web application for building, arranging, styling, routing, and exporting ordered process diagrams.

The entire runtime is bundled into **`Mermaid Studio.html`** (4.63 MB). There are no external runtime server dependencies, network calls, API backends, or remote script requests. The Content-Security-Policy is `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`.

The central architectural boundary: **the versioned Studio Document is the source of truth; Mermaid text is a derived, one-way projection.** Mermaid is an import/export compatibility format and a legacy rendering path — never the thing the app edits in place.

---

## Build Pipeline & Source Structure

```
Mermaid Studio/
├── src/
│   ├── app.js                 # Entire application: document model, migration/validation,
│   │                          #   Smart Snake layout, Studio scene renderer, elbow router,
│   │                          #   viewport engine, structure editing, import/export, UI wiring
│   ├── template.html          # Workspace markup, dialogs, toolbar, arrangement menu, CSP
│   ├── styles.css             # Styling system, responsive rules, focus indicators, scene CSS
│   ├── fonts.css              # @font-face declarations (fonts inlined at build time)
│   └── benchmark-fixture.js   # Canonical PRODUCT_CONTRACT §4 benchmark document (self-checking)
├── scripts/
│   ├── build.mjs                  # Single-file HTML bundler (esbuild + inlining)
│   ├── verify-offline.mjs         # Static verification suite (57 assertions)
│   ├── emit-benchmark-fixture.mjs # Writes test-fixtures/benchmark-complex.json from the module
│   ├── emit-product-change-request-process.mjs    # Writes the bundled change-request example document
│   └── emit-capital-project-approval-process.mjs  # Writes the bundled capital-project example document
├── diagrams/
│   ├── Product-Change-Request-Process.studio.json   # Generated bundled example (imported by src/app.js)
│   └── Capital-Project-Approval-Process.studio.json # Generated bundled example (imported by src/app.js)
├── test-fixtures/
│   └── benchmark-complex.json # Generated JSON copy of the benchmark fixture
├── Mermaid Studio.html        # Compiled single-file distribution artifact (4.63 MB)
├── PRODUCT_CONTRACT.md        # Decision record the code is written against
├── IMPLEMENTATION_NOTES.md    # User-facing behavior, tradeoffs, known issues
├── ARCHI.md                   # Architecture documentation (this file)
└── ORCH_PLAYBOOK.md           # Commands, interaction contract, manual QA sequences
```

### Bundling Pipeline (`scripts/build.mjs`)
1. **JavaScript**: esbuild bundles `src/app.js` (with CodeMirror 6 and Mermaid 11 from `node_modules`) into a minified IIFE at `.build/app.js`, targeting `safari16`/`chrome110`/`firefox110`; font/SVG assets referenced from JS become `data:` URLs.
2. **Fonts**: esbuild bundles `src/fonts.css` with `dataurl` loaders, inlining Inter, IBM Plex Sans, and Source Sans 3 variable WOFF2 fonts as base64 data URLs.
3. **HTML assembly**: `src/template.html`'s `/* __MERMAID_STUDIO_CSS__ */` placeholder is replaced with fonts + `styles.css`, and `/* __MERMAID_STUDIO_JS__ */` with the bundled script (`</script` escaped), then written to `Mermaid Studio.html`.

---

## Core Subsystems

### 0. Studio Document Model (authoritative state)

The authoritative state is `app.doc`, a versioned Studio Document (`schemaVersion: 1`) with this shape (`emptyStudioDocument()`):

- Identity/meta: `id`, `title`, `fontFamily`, `fontSize`, `meta.nextIds` (per-kind ID counters), `updatedAt`, `conversionNotice`.
- Structure: `phases[]` (`{id, title, sequence}`), `steps[]` (`{id, label, shape, sequence, phaseId}`), `substeps[]` (`{id, parentId, label, shape, order}` — exactly one level under a main step), `connections[]` (`{id, sourceId, targetId, label, arrowType, routing}`).
- Presentation: `layoutMode`, explicit `layout.clearance`/corridor policy, `exportSettings`, `direction`, `density`, geometric `overrides` (`positions`, route bends, and transient `freeformBase`), color-role/accent `nodeStyles`, `badges`, and `presentation.stops[]` (`{id, title, view:{x,y,width,height}}` — ordered briefing camera stops in SVG userspace; array order is play order; stop IDs use the `vs_…` prefix and are minted by the same `mintId()` machinery).
- Legacy mode: `legacyMode` + `legacySource` (untouched original Mermaid text; the structural arrays stay empty rather than holding a partial conversion).

Every step, phase, and connection carries an opaque ID (`nd_…`, `ph_…`, `cn_…`) minted once at creation (`mintId()`) and never recomputed from a label, position, or Mermaid token. `repairNextIds()` re-seats `meta.nextIds` from the IDs actually present on every load, so `mintId()` can never reissue an existing ID even from a hostile file.

Derived structural semantics (never stored flags): *decision* = diamond step with ≥2 outgoing connections; *primary continuation* = the outgoing connection to the numerically next `sequence`; *branch* = any other forward connection; *loop* = a connection whose target `sequence` < source `sequence`.

### 1. Mermaid projection & legacy path

- **`generateMermaidSource(doc)`** renders the document to Mermaid text fresh on every change (steps become nodes named by their opaque ID, e.g. `nd_7["Label"]`; phases become `subgraph ph_2["Title"] … end`; connections emit in array order). It is a disposable projection: shown in the Advanced Mermaid tab and fed to `mermaid.render` for previews — never parsed back as authoritative. For legacy documents it returns `legacySource` verbatim.
- **`renderDiagram()` dispatch**: when `!doc.legacyMode && !app.sourceDirty`, the native Studio scene renders (§3). `mermaid.render` runs only for (a) legacy-mode documents and (b) hand-typed, not-yet-applied Mermaid text in the Code Editor (`app.sourceDirty` — an unconverted preview).
- **Legacy mode is a strict gate** (`detectUnsupportedMermaidConstructs()`): multi-target edges (`A & B --> C`), non-standard arrows (anything but `-->`/`<--` forms), unrecognized shape tokens, `click` directives, and style directives outside the `%% MERMAID STUDIO STYLES %%` markers each keep an imported file byte-identical in text-only mode. In legacy mode the arrangement menu is disabled ("Text only"), the structure list shows a text-only notice, and the Advanced Mermaid button becomes **Convert to Studio Diagram**, which refuses (naming the blockers) until the text is fully inside the subset, then converts via the one-time migration path. Legacy line endings (`app.legacyEol`) are preserved so single-character edits don't rewrite CRLF files.
- **Migration** (`migrateLegacyDataToDoc()` + `migrationParseNodes/Edges/Phases/Direction`): the one-time converter for pre-schemaVersion saves and imported `.mmd`/`.mermaid`/`.txt` files. Subgraphs → phases (nested-deeper content flattens into the outer phase with a conversion notice; `normalizePhaseContiguity()` regroups interleaved phases); first-appearance order → initial `sequence`; substeps are never inferred. Dropped comments/`%%{init}%%` directives are disclosed in `conversionNotice`.

### 2. Validation gate (every load path)

`coerceToStudioDocument(raw)` is the single entry point for any JSON handed to the app (localStorage boot via `loadSavedDoc()`, the diagram library, and opened `.json` files): already-versioned data goes through `validateDoc()`; unversioned `{source, …}` data is migrated; anything else — malformed records, duplicate IDs, dangling connections, substeps without a main-step parent, null override/style maps, or a future `schemaVersion` — is rejected with a clear message and never mutates the loaded diagram. A corrupted localStorage payload falls back to the bundled example with a visible boot warning. `validateDoc()` checks types and referential integrity but not sequence-value invariants (see IMPLEMENTATION_NOTES known issues).

### 3. Studio SVG scene renderer

`renderStudioScene()` builds the SVG directly from the document in layered groups: `g.ms-phases` (outlines + titles, `data-ms-phase-id`), `g.ms-substep-clusters` (pocket rectangles), `g.ms-substep-links`, `g.ms-edges` (`g.ms-edge[data-link-id]`, each with a visible `path.ms-edge-path`, an invisible 18px `.ms-link-hit-path` click target, a multi-line label pill `g.ms-edge-label`, and `data-route-kind` = `straight`/`turn`/`branch`/`loop` while a precomputed route is active), and `g.ms-nodes` (`g.ms-node[data-ms-node-id]` with shape + label). Interaction code (selection, drag, badges, routing, keyboard) wires onto these stable `data-*` IDs; `g.node` selectors survive only for the mermaid-rendered legacy path.

### 4. Layout engine

- **`computeSmartSnakeLayout(doc, options)`** is a pure function of the document: boustrophedon rows sized from measured label text (canvas metrics with the document's own fonts), phases occupying full rows with title/outline clearances, substep pockets bounded below their parent, reserved inter-row corridors with one lane per connection (lane spacing grows to label-pill height), side margins for loops routed entirely outside the forward path, and precomputed polyline routes for every connection. Constants live in the `SNAKE` table.
- **`computeStudioLayout(doc)`** dispatches by `layoutMode`: Smart Snake (default), Vertical = `{serpentine: false, transpose: true}` (rows become columns), Horizontal = `{serpentine: false}`, Freeform = Smart Snake positions with `routes = null`. All variants share the one implementation, so corridor/lane/pocket guarantees hold in every mode. Freeform entry freezes every current coordinate into `overrides.positions` (recorded in `overrides.freeformBase`, released on exit if untouched) so nothing re-flows on edits.
- **Determinism hook**: `snakeLayoutSnapshot()` / `window.__MERMAID_STUDIO_TEST__.computeSmartSnake()` — identical input must produce identical JSON on any window size.
- **Override layering (contract §2.5)**: `rerouteEdges()` consumes the precomputed routes for untouched connections and falls back to the live elbow router for any connection touching a manually positioned node or carrying a bend override. Shape geometry is native for all 14 catalog entries. `repairSpacing()` enforces 48px horizontal and 64px inter-row clearance after label/font growth; `performLayoutReset()` remains the explicit full-reset action.

### 5. Viewport & canvas navigation

- Transform `translate(panX, panY) scale(zoomScale)` on `#diagram-canvas` (origin 0 0); zoom clamped to `[0.05, 20]`.
- **`sceneCssMapping()`** maps SVG userspace to CSS pixels (the SVG fills the canvas with "meet" scaling); **`applyCanvasTransform()`** uses it for content-aware pan clamping: at least a 64px sliver of actual content (viewBox minus padding ring) stays visible at any zoom. It does not sanitize non-finite pan/zoom values (known issue); Fit/Reset recover.
- Pointer-centered zoom: `panX = mouseX - (newScale/oldScale) * (mouseX - panX)` (same for Y). `fitDiagramToCanvas()` computes scale + centering from the full scene bounds with padding.
- **Full Canvas toggle** compensates zoom/pan through before/after `sceneCssMapping()` measurements (polling until the animated wrapper resize settles). The compensation preserves canvas-relative position exactly; it is canvas-anchored rather than screen-anchored (known issue).

### 5b. Briefing camera & Present mode

- **Camera engine**: `currentViewportRect()` inverse-maps the visible viewport through `sceneCssMapping()` + pan/zoom into an SVG-userspace rectangle; `viewportForRect()` re-derives concrete pan/zoom for any stored rect on the *live* mapping (so stops survive window resizes, panel toggles, and projector hookups); `flyToRect()` animates between views — linear center, log-space zoom, 480–1200ms duration scaled by travel distance, `prefers-reduced-motion`/`animate:false` jump directly. User gestures (`pointerdown`, `wheel`, zoom buttons, Fit/Reset) cancel an in-progress flight.
- **Stops** (`captureStopFromView` / `renameStop` / `moveStop` / `updateStopView` / `deleteStop` / `goToStop`): presentation metadata like badges — validated strictly by `validateDoc()` (finite positive view rects, unique IDs), defaulted to `{stops: []}` for pre-feature saves, never touching structure, layout, or the Mermaid projection. Each mutation is one history entry via `commitPresentationChange()`.
- **Present mode** (`enterPresentMode`/`exitPresentMode`): pure viewport mode — `body.is-presenting` hides all chrome (the preview panel collapses to a single grid row so the canvas wrapper owns the screen), fullscreen is requested best-effort, a fixed HUD (`#present-hud`) shows title/position/controls, and a capture-phase keydown handler drives stop navigation (arrows/Space/PageUp/PageDown/Home/End/Escape). Camera targets are computed after the wrapper resize settles (same polling pattern as the Full Canvas toggle); resizes reframe the active stop; exit restores the exact prior pan/zoom. An empty playlist falls back to one fitted overview stop.
- **Briefing HTML export** (`buildBriefingHtml`/`exportBriefingHtml`): writes `<name>.briefing.html` — the `exportSvgMarkup()` scene (fonts embedded), the stop playlist as inline JSON (`<`-escaped), and a ~150-line standalone viewer (same flight math, keyboard nav, drag pan, Ctrl+wheel zoom) under the app's own no-network CSP. The viewer's script tags are assembled via a runtime join so the app bundle never contains a literal script tag inside a string (which would break both `build.mjs`'s close-tag escaping and the verify suite's script-region detection).

### 6. Import & export flows

- **Studio JSON save** (`saveDiagramToFile()`): writes `normalizedSnapshot()` — the versioned document itself — losslessly. **Open** (`openDiagramFile()`): `.json` goes through the §2 gate; `.mmd`/`.mermaid`/`.txt` go through migration (convert fully or arrive in legacy mode).
- **Mermaid export** (`requestMermaidExport()`): always shows a compatibility-summary confirm popover first (`mermaidExportLosses()`: substep grouping flattens, arrangement coordinates and manual overrides drop, badges drop); `mermaidExportText()` is a pure projection that never mutates the live document; legacy documents export `legacySource` byte-identical.
- **Apply Mermaid** (`requestApplyMermaid()`): Studio documents get a lossy-disclosure confirm before the text replaces the document via migration (one undo step); legacy documents convert only when fully inside the subset.
- **Export is viewport-independent**: `exportSvgMarkup()` clones the full SVG scene and embeds fonts. `savePng()` targets a 3000px minimum bound within a 64-megapixel/30,000px adaptive budget and inserts a 300-DPI PNG `pHYs` chunk. `printPdf()` sends the same vector SVG to the browser print dialog for Save as PDF.

### 7. Persistence & history

- `normalizedSnapshot()` (the versioned document) is the single currency of localStorage autosave (`mermaid-studio-offline-v1`), the My Diagrams library (`mermaid-studio-library-v1`), undo/redo history, and file export. `restoreSnapshot()` regenerates `app.source` from the restored document rather than trusting any stray `source` field.
- Every structural edit (add/delete/reorder/promote/phase change), styling change, coordinate drag, route change, arrangement switch, and layout reset is one discrete history entry; file-open boundaries are checkpointed so undo never crosses into an unrelated document's history.

### 8. Local workspace server & AI outline pipeline (launcher mode)

`scripts/studio-server.mjs` is the optional loopback companion (`127.0.0.1:4319`)
started by the launcher. It serves the built artifact, exposes the `diagrams/`
workspace (`/api/diagrams`, `/api/diagram`, `/api/diagrams/save` — path-gated to
`*.studio.json` inside the folder), extracts attached source files in memory
(`/api/ai/extract` → `scripts/source-extractors.mjs`), and forwards generation
requests to local Ollama (`/api/ai/generate`, model `MERMAID_STUDIO_MODEL`,
default `gemma4:12b`).

The generation contract lives in **`src/ai-outline-core.js`**, shared verbatim
by the server (prompt/normalize side) and the app bundle (import side):

- **Outline v2 schema** — `phases[{key,title}]`, `nodes[{key,label,kind,phase?,
  substeps?[]}]`, `edges[{from,to,label}]` — enforced at the Ollama layer via
  structured outputs (`format`). Node order is reading order; backward edges
  are loops; substeps are bounded detail pockets (≤8/node, ≤60/document).
- **Pipeline** (`generateOutline`): clean the extracted text
  (`cleanExtractedSourceText` strips repeated headers/footers/page numbers) →
  if ≤ ~20k characters, one structured call → otherwise `chunkSourceText`
  splits at paragraph boundaries and each section gets a **condense pass**
  (`CONDENSE_JSON_SCHEMA` notes: steps, actors, phases, substeps, decisions,
  loops), `mergeCondensedNotes` dedupes/merges, and one **assembly pass**
  builds the outline from the notes. Every call runs temperature 0 with one
  corrective retry on unparseable JSON (raised `num_predict`).
- **Normalization** (`normalizeOutline`) — shared by server output and app
  import — sanitizes/dedupes keys, typo-repairs edge and phase references
  (bounded edit distance, unambiguous winner), auto-declares phases nodes
  reference, reorders interleaved phase members for contiguity, caps substeps,
  chains orphan edges, and reports every repair as a user-visible warning.
- **Progress** — the server publishes per-stage progress at
  `GET /api/ai/progress`; the dialog polls it every 1.5s during generation.
- **Revise/reference context** — `outlineFromStudioDocument` projects the
  current or reference Studio document into the same outline v2 form the model
  must emit, making revision a faithful round-trip. Workspace listings and
  activity memory are deliberately **not** part of any prompt.

The app-side compiler (`documentFromAiOutline` in `src/app.js`) mints opaque
IDs for phases, steps, and substeps, maps kinds to shapes/palettes, drops
empty phases, and passes the result through the same `validateDoc()` gate as
every other load path. Deterministic pipeline tests (chunking, cleanup,
normalization, merge, retry, single-shot vs multi-pass routing) run without
Ollama via a scripted stub model server: `npm run test:ai`
(`scripts/test-ai-outline.mjs`).

---

## Validation & Verification Sequence

```bash
npm run build && npm run verify
```

`scripts/verify-offline.mjs` runs **57 assertions** against the built artifact (plus a final informational size report), covering offline integrity, schema-v1 native metadata, SVG precision, the 14-shape catalog, collision repair, 5%–2000% zoom, print exports, Studio/legacy flows, accessibility, Present mode/briefing stops, and benchmark composition.

1. **Offline integrity** (assertions 1–9): HTML document shape; JS and CSS inlined; no external script tags; no external/relative asset references; all CSS `url()`s are data/blob URLs; ≥3 `@font-face` families with embedded WOFF2 base64; `connect-src 'none'` present.
2. **Bundled features** (10–19): ready example, badges, PNG/SVG/PDF export, new-diagram flow, routing controls, canvas navigation, 5%–2000% zoom, and artifact size < 6 MB.
3. **Studio-native behavior** (20–37): versioned model; native scene; Smart Snake; 14 shapes; collision repair; color roles/accents; routing metadata; vector directives; benchmark hook; arrangement/structure/legacy flows; persistence; accessibility; viewport math.
4. **Benchmark composition** (38–46): schemaVersion-1 layout/export metadata plus 5 phases, 60 main steps, 15 substeps, 4 decisions, 3 branches (1 detached, 2 rejoining), and 2 return loops.

`node scripts/emit-benchmark-fixture.mjs` regenerates `test-fixtures/benchmark-complex.json` from the same module.
