# Mermaid Studio — implementation notes

## Start here

For the full local workspace, go up one folder and double-click
**`Start Mermaid Studio.command`**.
It builds the current app, starts the private loopback server, opens the browser,
and connects the editor to the `diagrams/` folder and local Ollama model.
From Terminal in this folder, **`npm start`** performs the same build-and-start
sequence.

The local assistant accepts up to 50,000 characters of typed instructions and
can extract up to 180,000 characters from an explicitly attached source file.
`scripts/source-extractors.mjs` handles text/HTML, Word, PowerPoint, Excel, PDF,
RTF, and OpenDocument formats in memory; the upload route caps files at 30 MB
and guards compressed expansion before passing extracted text to Ollama.

Generation speaks the renderer's full structural language: the model returns an
outline of **phases, main steps (with kinds), substeps, and labeled decision
branches** (`src/ai-outline-core.js` documents the contract), which imports as
real phase bands, substep pockets, and return loops. Sources longer than
~20,000 cleaned characters are read section-by-section (condense passes), then
assembled from the merged notes; repeated page furniture is stripped first, the
dialog narrates progress via `/api/ai/progress`, and invalid model JSON gets
one corrective retry. Normalization repairs duplicate keys, reference typos,
interleaved phase membership, and over-budget substeps — each repair surfaces
as a visible warning on the generated JSON.

The generated **`Mermaid Studio.html`** remains the standalone fallback: one
self-contained HTML file with Mermaid, CodeMirror, fonts, CSS, JavaScript, and
badge artwork embedded inside it. In that mode there is no account, sign-in, or
external network dependency.

Your working state is saved locally by the browser. **Fix Spacing** repairs only genuine collisions and refreshes routes; **Auto layout** (a confirmable, one-step-undoable action) removes manual node positions and connection bend offsets and returns to the pure computed arrangement — neither changes your steps, phases, or connections.

## What is implemented

### The Studio document model (what "your diagram" actually is)

- **Versioned Studio Document (schemaVersion 1)**: The diagram you edit is not Mermaid text. It is a structured document of **phases**, **main steps** (ordered by a global `sequence`), **substeps** (children of a main step, ordered locally), and **connections**, plus manual position/route **overrides**, node styles, and badges. Every step, phase, and connection has an opaque ID (`nd_…`, `ph_…`, `cn_…`) assigned once at creation and never reused or recomputed — so reordering steps, renaming a label, reversing an arrow, or having two connections between the same two steps can never scramble a saved position, color, or route onto the wrong element.
- **Mermaid text is a one-way projection.** The Advanced Mermaid tab shows text generated fresh from the document (`generateMermaidSource()`); the app never parses it back as the "real" diagram unless you explicitly click **Apply Mermaid to Diagram**, which shows what will be lost first.
- **Every load path is gated.** Browser storage, the diagram library, and opened `.json` files all pass `validateDoc()`/`coerceToStudioDocument()`: malformed records, duplicate IDs, dangling connections, null override maps, or a future `schemaVersion` are rejected with a clear message and never touch the diagram currently loaded. Pre-rewrite saves and imported `.mmd`/`.mermaid`/`.txt` files are converted automatically the first time they're opened.
- **Structural concepts are real, not inferred.** A *decision* is a diamond-shaped step with 2+ outgoing connections; the connection to the numerically next step in sequence is the *primary continuation* and the rest are *branches*; a connection pointing at an earlier sequence is a *loop*. Substeps live in a bounded pocket under their parent, may be local decisions, and can be promoted to main steps as a first-class, undoable operation (there is no demote control — the equivalent is deleting the step and re-adding it as a substep).

### Rendering and arrangements

- **Native Studio SVG scene**: Studio documents are drawn from SVG primitives — never rasterized canvas text — with an explicit `viewBox`, `text-rendering: optimizeLegibility`, and geometric-precision shape rendering. The 14 native shapes are rectangle, rounded, stadium, subroutine, diamond, circle, hexagon, parallelogram, cylinder, document, multidocument, cloud, trapezoid, and callout.
- **Four arrangements** via the toolbar **Arrange** menu (which replaced the old TD/LR direction toggle):
  - **Smart Snake** — deterministic boustrophedon rows (left→right, then right→left) with explicit turn connectors; each phase gets full rows of its own with an outline and centered title; substeps sit in a pocket directly below their parent; branches and turns travel reserved horizontal corridors (one lane per connection); loops exit the source's top and travel corridors/side margins entirely outside the forward path. Node sizes come from measured label text with your font settings, so long labels never overlap. Identical input always produces the identical layout.
  - **Vertical** and **Horizontal** — the same engine (`computeSmartSnakeLayout(doc, {serpentine, transpose})`) reading top-to-bottom in columns or left-to-right on every row, with all the same corridor/lane routing, loop separation, and pocket handling.
  - **Freeform** — freezes every node's current coordinate as an override on entry (released on exit if untouched), so nothing re-flows when you edit labels; every step stays exactly where you drag it.
  - Switching arrangement never changes sequence, grouping, or connections; nodes you have dragged stay where you put them until you confirm **Auto layout**.
- **Manual overrides layer on top**: dragging a node or a route's bend handle records an override keyed by the element's opaque ID. Any connection touching a manually positioned node (or carrying a route/bend override) falls back to the live elbow router, which has shifted-elbow and U-detour candidates so blocked routes go around nodes instead of through them. Long connection labels wrap into multi-line pills shared between layout reservation and rendering.
- **Interaction fast path (large-scene navigation)**: pan, zoom, node drags, and bend drags coalesce to one DOM write per animation frame, and while a gesture is live the canvas wrapper carries `.is-interacting` — the scene layer is compositor-promoted, in-scene hover hit-testing and per-shape transitions are suspended, and text drops to fast rendering. ~170ms after the last gesture event (immediately on pointer-up) the wrapper settles to `.is-settled`: pan snaps to whole device pixels and the layer demotes, forcing a re-raster at the true current scale — motion stays cheap, and the scene is PNG-crisp at any zoom the moment it stops. Node drags reroute only the dragged node's edges per frame against a once-measured geometry snapshot; bend drags reroute only their own connection, with a full settling pass on release.

### Structure editing (Visual Builder)

- **Add Step card**: name, any of the 14 semantic shapes, color role, target phase, connect-from, and connection text — no syntax required. Quick Add chips above the canvas do the same for common shapes, auto-focusing the title input.
- **Phases**: create from the Phases card; rename, reorder, and remove from the structure list; assign any step to a phase from the inspector.
- **Process Structure list**: every phase, step, and substep in reading order — click to select, drag a row or use the ⬆︎/⬇︎ buttons to reorder, with arrow-key navigation between rows.
- **Inspector**: edit label, shape, color, badge, and phase; list and add connections ("labels make branches"); Move Earlier/Later; Add Next Step; Add Substep; promote a substep to a main step (**Make Main Step**); delete with confirmation. Selecting a connection exposes label, routing mode (Auto/Horizontal-first/Vertical-first), width (thin/normal/thick), reverse direction, and delete.
- Reordering, promotion, and Arrange/Reset are each one discrete, undoable history entry.

### Import, export, and legacy Mermaid mode

- **Studio JSON (`.json`) is the lossless format.** 💾 Save File writes the complete versioned document — every step, phase, substep, connection, style, badge, and manual adjustment. 📂 Open validates before loading.
- **Mermaid import is "convert fully or stay legacy" — never partial.** Supported classic tokens include rectangle, rounded, stadium, subroutine, diamond, circle, hexagon, parallelogram, cylinder, trapezoid, and callout, plus standard two-node arrows, labels, chains, one-line graphs, single-level subgraphs, and Studio style markers. Studio-native document/multidocument/cloud shapes remain lossless in JSON/SVG/PDF and export to Mermaid as disclosed rectangle fallbacks.
- **Mermaid export (`.mmd`) is lossy by design, never silent.** 📤 Mermaid always shows a pre-export compatibility summary first: substeps flatten to ordinary connected steps inside their parent's phase, arrangement coordinates and manual position/route adjustments are dropped (Mermaid has no coordinate syntax), and badges are dropped. The Studio document itself is never mutated by exporting. Legacy documents export their original text byte-identical.
- **SVG, PDF, and PNG export are viewport-independent.** SVG and browser Save-as-PDF remain vector. PNG targets at least 3000px on its longest bound, carries a real 300-DPI `pHYs` marker, and adaptively respects a 64-megapixel/30,000px browser budget. Panning, zooming, selection, and Full Canvas state never crop or shift exports.

### Present mode & briefing stops

- **Briefing stops are saved camera views.** In the Visual Builder's **🎬 Present — Briefing Stops** card, pan and zoom the canvas to frame any region, then **📸 Capture View**: the exact visible rectangle is stored (in scene coordinates) as a named stop in the document's `presentation.stops` array. Stops have opaque IDs (`vs_…`), live in the saved `.studio.json` (so a briefing replays identically on any machine), ride through undo/redo, and pass the same validation gate as structure — a malformed or duplicate stop rejects the file instead of silently dropping someone's brief.
- **Stop management**: click a stop's name to fly the canvas to it; reorder with ⬆︎/⬇︎ (array order is play order); 📸 re-captures a stop from the current view; ✏️ renames inline; 🗑 removes. Every mutation is one discrete, undoable history entry. Legacy (text-only) diagrams can hold stops too — the camera works over any rendered scene.
- **▶ Present** (toolbar or card) plays the walkthrough full screen: all workspace chrome hides, the browser goes fullscreen (best-effort), and a bottom HUD shows the stop title, position, and prev/next/end controls. Arrow keys, Space, and PageUp/PageDown move stop-to-stop; Home/End jump to the first/last stop; Escape ends. The camera *flies* between stops — center interpolates linearly while zoom interpolates in log space, so long moves read as a pull-back-and-dive — honoring `prefers-reduced-motion` by jumping instantly. Window/projector resizes reframe the active stop; exiting restores the exact pre-presentation viewport. Presenting with no stops shows a single fitted overview.
- **📽️ Export Briefing HTML** writes a self-contained briefing web page: the full vector scene (fonts embedded) plus the stop playlist and a minimal viewer with the same keyboard walkthrough, free pan/zoom, and the app's own no-network CSP. It opens in any modern browser with no install and no connection — the shareable artifact for briefing an audience without Mermaid Studio.

### Navigation, safety, and accessibility

- **Canvas viewport**: background drag / 1-finger touch / 2-finger trackpad scroll to pan; pointer-centered wheel/pinch zoom; continuous vector zoom from 5%–2000%; content-aware pan clamping; ⌗ Fit; live percentage on the reset button; **Full Canvas ⇄ Split View** toggle with zoom/pan compensation.
- **Keyboard**: with the canvas focused — arrow keys pan 40px, `+`/`-` zoom, `0` resets to 100%, `F` fits, `Escape` clears selection. Tab moves through nodes (in sequence order), connection hit paths, and route handles; focused nodes nudge 8px with arrows; focused route handles adjust their bend 10px (40px with Shift).
- **Safety**: confirmations before deleting connected nodes, switching templates, restoring the example, resetting layout, applying Mermaid text, and exporting Mermaid; syntax errors in Advanced Mermaid show a banner while the last good preview stays intact; malformed files produce toasts, never data loss.
- **Accessibility**: a polite live region announces selections, dashed-blue `:focus-visible` indicators on all SVG interactive elements (never color alone), slider semantics on route handles, and a global `prefers-reduced-motion` override.
- **Undo/redo & autosave**: full snapshot history over the versioned document for every structural, styling, coordinate, and routing change; work autosaves to browser storage and to the **My Diagrams** library.

## Complex benchmark fixture (PRODUCT_CONTRACT.md §4)

The shared reference diagram lives in `src/benchmark-fixture.js` (`makeBenchmarkDoc()`): 5 phases · 60 main steps · 15 substeps · 4 decisions · 3 branches (1 detached: `nd_4 → nd_13`; 2 rejoining: `nd_44 → nd_46`, `nd_44 → nd_47`, rejoining at `nd_49`) · 2 return loops (`cn_19`: `nd_18 → nd_15`, `cn_32`: `nd_30 → nd_27`). IDs are fixed (`nd_1…nd_60` = sequence, substeps `nd_61…nd_75`, `ph_1…ph_5`, `cn_1…cn_63`) and the module self-checks its composition, so any drift fails loudly. A JSON copy for tooling and the app's normal Open-file flow is generated to `test-fixtures/benchmark-complex.json` by `node scripts/emit-benchmark-fixture.mjs`; `npm run verify` re-asserts the §4 composition from the module on every run.

**How to load / test it** (in the built app's console):
- `window.__MERMAID_STUDIO_TEST__.loadBenchmark()` — makes the fixture the live document through the real validation gate (undoable; returns the loaded doc).
- `window.__MERMAID_STUDIO_TEST__.getBenchmarkDoc()` — returns a copy without touching the current diagram.
- `window.__MERMAID_STUDIO_TEST__.computeSmartSnake(docJson?)` — pure layout snapshot (`{width, height, rows, positions, sizes, routes}`) for the given document (default: the live one); identical input must produce identical JSON on repeated runs and any window size.
- Every rendered connection carries `data-route-kind` (`straight` / `turn` / `branch` / `loop`) on its `g.ms-edge` while its precomputed Smart Snake route is active; the attribute disappears when the connection falls back to the elbow router.

## Tradeoffs

- **Mermaid text cannot hold a Studio diagram.** Substep grouping, arrangement coordinates, manual adjustments, and badges have no Mermaid representation. That is why Studio JSON is the save format and every Mermaid-bound path (export, Apply Mermaid) discloses exactly what will be lost before anything happens.
- **Legacy mode is deliberately strict.** A Mermaid file using features outside the supported subset stays text-only rather than being half-converted — you keep byte-identical text and the full Mermaid feature set, but give up arrangements, structure editing, and the inspector until you explicitly convert (and conversion only proceeds once the text is fully inside the subset).
- **Manual overrides trade determinism for control.** A dragged node takes its touching connections off the precomputed Smart Snake routes and onto the live elbow router; only confirming **Auto layout** returns them to the pure arrangement.
- **Briefing stops are camera rectangles, not node anchors.** A stop remembers *where the camera was*, in scene coordinates — it does not follow the steps that were in frame. Structural edits or an arrangement switch that re-flows the layout can leave a stop framing the wrong region; the intended workflow is to finish the diagram, then define stops (or re-frame and 📸-update the affected stop). Anchoring stops to steps so they survive re-layout is possible future work.

## Known issues

Every item below reproduces against the current build. None causes data loss.

- **[low] Full Canvas toggle anchors the scene to the canvas, not the screen**, contradicting the handler's stated contract (`src/app.js:5940-5948`, "the scene stays exactly where it was on screen"). On maximize, content slides left with the expanding canvas by the full panel width; it is canvas-anchored, not screen-anchored. The behavior is self-consistent, animated, zoom-preserving, and round-trips exactly.
- **[low] Split View ⇄ Full Canvas switch slides the scene ~600px across the screen** — the concrete measurement of the same contradiction: content screen center moves by exactly the wrapper's own displacement (screenDx = −597px; wrapper left edge 609 → 11). Canvas-relative position is preserved to 1px (relBefore 410 → relAfter 411), and toggling back slides it +597px; the same −597px shift occurs at 400% zoom. Zoom scale itself is correctly preserved, a rapid double-toggle returns to the exact original view (drift 0), and content stayed visible in every fit-level case tested.
- **[low] Smart Snake: the first row of a new phase can read right-to-left with no start-side cue**, so a first-time viewer entering the phase panel starts at the wrong end. A fresh phase panel (outline + centered title) resets the reading context, and Western readers scan left-to-right — in benchmark phases 2 and 4 they encounter the phase's last steps first (including the phase's decision) and must notice arrowhead directions or the small top-entry connector to recover the real order.
- **[low] `applyCanvasTransform` does not sanitize non-finite values** (`src/app.js:3026`): a NaN zoom/pan sticks (blank canvas, transform `translate(NaNpx, NaNpx) scale(NaN)`) and survives all pan/zoom gestures — `zoomScale`/`panX`/`panY` all remain NaN through wheel pans and zoom button clicks, and the invalid transform renders nothing. **Fit** (which recomputes all three from the scene mapping) and **Reset** recover.
- **[low] The nested-subgraph flatten notice does not name what was flattened and lives in a 2.6s toast.** The notice is the generic "Nested subgraphs in the source were flattened into their outer phase during import." (`src/app.js:788`) — the inner subgraph's title is never named — and it is surfaced as a toast that auto-removes after 2600ms (`src/app.js:1538`). Identical across two runs.
- **[low] Sequence invariants are not validated on open**: negative, duplicate, and Infinity (`1e999`) sequence values are accepted without any message — `validateDoc` only checks `typeof step.sequence === "number"` (`src/app.js:860`). Rendering happens to survive (array order breaks the sort tie) and a subsequent insert renumbers everything 1..n, but until then "primary continuation = numerically next sequence" and loop detection (target sequence < source sequence) are computed over meaningless values, silently changing branch/loop classification.
- **[unresolved] A decision-branch route still strikes through a sibling branch's label pill in a 6-labeled-route decision fan (Smart Snake).** One deterministic "path-through-pill" finding in both independent adversarial runs: connection `cn_qa052` (branch "Escalated to the executive council for final adjudication") has 9 consecutive sampled path points inside the label pill of sibling branch `cn_qa051` ("Returned for administrative correction and resubmission") — the vertical drop line of one branch cuts through the stacked sibling label pill. All other checks in that scenario (pill-over-node, pill-over-pill, path-through-node, label-escapes-node, node-over-node) are clean.

## Verification completed

- **Build & verification scripts**: `npm run build` generates `Mermaid Studio.html` (4.63 MB). `npm run verify` passes all 57 assertions — offline/CSP/asset checks, schema-v1 native metadata, 14-shape SVG rendering, spacing repair, 5%–2000% zoom, 300-DPI/vector export, Smart Snake, structure controls, legacy mode, accessibility, Present mode/briefing stops, and benchmark composition.
- **Present mode & briefing stops**: headless-driven QA verified stop capture (finite view rects, opaque `vs_` IDs, default naming), lossless round-trip and strict gate rejection (zero-size view, non-array stops, duplicate IDs), camera centering in both split and full-screen present layouts, discrete undo entries per mutation, chrome hide/restore with exact viewport restoration, keyboard walkthrough, the no-stops overview fallback, and the exported briefing HTML's standalone viewer (HUD, keyboard navigation, camera framing) under its own no-network CSP.
- **Canvas viewport engine**: verified background pointer drag, trackpad 2-finger scroll, pointer-centered zoom anchoring, content-aware pan clamping, computed Fit, and stable viewport preservation across re-renders.
- **Export isolation**: verified SVG and PNG exports render full diagram bounds regardless of viewport pan/zoom offset, selection, or Full Canvas state.
- **Safety confirmations**: verified node deletion, template switching, example restoration, layout reset, Apply Mermaid, and Mermaid export all confirm first; quick-add auto-focus and non-destructive syntax error recovery verified.
- **Responsive & keyboard**: verified 1024×768, 1366×768, and 1440×900 viewports render without document scrollbars or clipped toolbars; keyboard navigation of tabs, controls, structure list, and canvas elements verified, including screen-reader announcements and reduced-motion suppression.

## Bundled software and fonts

- Mermaid 11.16.0 — MIT
- CodeMirror 6 packages — MIT
- Inter variable font — SIL Open Font License 1.1
- IBM Plex Sans variable font — SIL Open Font License 1.1
- Source Sans 3 variable font — SIL Open Font License 1.1
