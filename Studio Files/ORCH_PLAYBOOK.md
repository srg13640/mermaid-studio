# Mermaid Studio — Orchestration Playbook (ORCH_PLAYBOOK.md)

## Purpose & Operational Workflow

This playbook defines developer procedures, automated verification checks, interaction boundaries, and QA test sequences for maintaining **Mermaid Studio**.

---

## Command Line Commands

### 1. Build Single-File Artifact
```bash
npm run build
```
*Output*: Generates `Mermaid Studio.html` (4.47 MB) in the project root.

### 2. Run Offline Verification Suite
```bash
npm run verify
```
*Output*: Runs the 53-assertion static suite in `scripts/verify-offline.mjs` — offline/CSP/asset integrity, bundled controls, the Studio document model, Studio scene, Smart Snake + determinism hook, arrangement menu, structure controls, legacy mode, import/export gates, accessibility hardening, and the PRODUCT_CONTRACT §4 benchmark composition (re-derived structurally from `src/benchmark-fixture.js`).

### 3. Combined Build & Verify
```bash
npm run build && npm run verify
```

### 4. Regenerate the Benchmark Fixture JSON
```bash
node scripts/emit-benchmark-fixture.mjs
```
*Output*: Writes `test-fixtures/benchmark-complex.json` from the canonical self-checking module `src/benchmark-fixture.js`.

### 5. AI Pipeline Tests (no Ollama required)
```bash
npm run test:ai
```
*Output*: Runs `scripts/test-ai-outline.mjs` — deterministic checks over the shared outline core (`src/ai-outline-core.js`: normalization repairs, phase contiguity, substep caps, source cleanup, chunking, note merging) plus a full `studio-server.mjs` generation flow against a scripted stub standing in for Ollama (multi-pass condense→assemble routing, corrective retry on invalid JSON, progress endpoint).

### 6. Source Extractor Tests
```bash
npm run test:sources
```
*Output*: Runs `scripts/test-source-extractors.mjs` against in-memory Word/PowerPoint/Excel/PDF fixtures.

---

## Interaction Contract & Event Hierarchy

To prevent gesture fixes from contradicting each other, event handling must follow this hierarchy. Studio scenes tag interactive elements with stable classes/attributes: `g.ms-node[data-ms-node-id]`, `g.ms-edge[data-link-id]` (+ `data-route-kind` while on a precomputed route), `.ms-link-hit-path`, `.ms-route-handle`, `g.ms-phase[data-ms-phase-id]`. `g.node` applies only to the mermaid-rendered legacy path.

| Interaction Target | Gesture / Action | Result / Behavior |
| :--- | :--- | :--- |
| **Canvas Background** (empty area) | Primary Mouse Drag | Pans canvas (`panX`, `panY`). Cursor changes to `grabbing`. Pan is clamped content-aware: at least a 64px sliver of the scene's actual content always stays in the viewport, at any zoom. |
| **Canvas Background** | Touch 1-Finger Drag | Pans canvas. |
| **Canvas Background** | Trackpad 2-Finger Scroll | Smooth 2D canvas pan (`panX`, `panY`). |
| **Canvas Background** | Trackpad Pinch / Wheel + Ctrl | Pointer-centered zoom anchored to cursor coordinate. |
| **Canvas Wrapper** (focused, key events targeting the wrapper itself) | `ArrowUp/Down/Left/Right` | Keyboard pan by 40px steps. Ignored when the keystroke targets a focused child (node, hit path, route handle, zoom button) — that child owns its keys. |
| **Canvas Wrapper** (focused) | `+` or `=`, `-`, `0`, `F` | Zoom In, Zoom Out, 100% Reset (content-centered), Fit to Viewport (complete scene + padding). |
| **Canvas Wrapper** (focus anywhere inside) | `Escape` | Clears node/connection selection (keyboard equivalent of clicking empty background); announced via the live region. |
| **Node Group** (`g.ms-node`; `g.node` in the legacy path) | Pointer Drag | Moves node coordinates (`doc.overrides.positions`, keyed by opaque `nd_…` ID); only the dragged node's edges re-route. Canvas panning is **ignored**. Double-click opens the edit dialog. |
| **Node Group** (focused) | `Enter`/`Space`, `Arrow keys` | Selects node; arrow keys nudge its position by 8px (recorded as a manual override). Canvas panning is **ignored**. |
| **Route Handle** (`.ms-route-handle`) | Pointer Drag | Drags route middle segment bend offset (`doc.overrides.routes[id].bendOffset`); the connection leaves its precomputed route (`data-route-kind` disappears). Canvas panning is **ignored**. |
| **Route Handle** (focused) | `Arrow keys` (`Shift` = larger step) | Adjusts bend offset along the handle's axis by 10px (40px with Shift); `aria-valuenow` tracks the offset. Canvas panning is **ignored**. |
| **Link Hit Path** (`.ms-link-hit-path`, invisible 18px stroke over each `g.ms-edge`) | Click / Pointerdown / `Enter` / `Space` | Selects link (`app.selectedLink`, opaque `cn_…` ID); opens the connection inspector. Canvas panning is **ignored**. |
| **Arrange Menu** (`#arrange-menu` details popover) | Click summary / option (`[data-arrange]`) | Sets `doc.layoutMode` (Smart Snake / Vertical / Horizontal / Freeform); recomputes coordinates only — never sequence, grouping, or connections. Disabled ("Text only") for legacy documents. |
| **Structure List** (`#vb-steps-list` rows: phase heads, steps, substeps) | Click / `Enter` / `ArrowUp`/`ArrowDown` | Selects the element / moves focus between rows. Row ⬆︎/⬇︎ buttons reorder (a discrete undo entry); same-slot drops are true no-ops. |
| **Structure List** row | Row Drag | Reorders steps/substeps relative to the drop target (structural edit, one undo entry). |
| **Form Controls & Toolbars** | Click / Input / Focus | Executes control action. Canvas panning and keyboard navigation are **ignored**. |
| **Advanced Mermaid editor** (CodeMirror) | Type / Selection / Scroll | Edits Mermaid text (legacy/import surface); the canvas shows a `mermaid.render` preview while the text differs from the document's projection. Nothing touches the document until **Apply Mermaid to Diagram** (Studio: confirm with loss list; legacy: **Convert to Studio Diagram**, refused with named blockers until fully convertible). Canvas panning and keyboard shortcuts are **ignored**. |

View-state stability: toggling **Split View ⇄ Full Canvas** never re-fits or re-arranges — zoom scale is preserved and the scene's canvas-relative position is compensated exactly. Known limitation: the compensation is canvas-anchored, not screen-anchored, so the scene slides with the resizing panel by its displacement (~600px at default widths) and slides back on toggle-return; a rapid double-toggle returns to the exact original view. Only an explicit **Fit** or **Auto layout** action may otherwise move the viewport.

---

## Manual QA Verification Sequences

### Sequence 1: Canvas Viewport Navigation & Fit
1. Open `Mermaid Studio.html` in any modern browser offline.
2. Click and drag the canvas background — verify canvas pans smoothly and cursor changes to `grabbing`.
3. Scroll mouse wheel over a specific node while holding `Ctrl` (or pinch on trackpad) — verify zoom anchors directly to mouse pointer location.
4. Verify zoom reset button updates dynamically to display current integer scale percentage (e.g. `125%`).
5. Click **⌗ Fit** — verify full diagram fits inside viewport with visible padding.
6. Repeatedly pan to far edges at 25% and 400% zoom — verify at least a sliver of content always remains visible.

### Sequence 2: Arrangements & Benchmark Fixture
1. In the built app's console, run `window.__MERMAID_STUDIO_TEST__.loadBenchmark()` — verify the 60-step / 5-phase benchmark loads through the validation gate (undoable) and the status bar counts update.
2. Open the **Arrange** menu — verify four options (Smart Snake / Vertical / Horizontal / Freeform) with the active one checked, and that switching modes recomputes coordinates without changing step order, phases, or connections (spot-check the structure list before/after).
3. In Smart Snake, verify rows alternate direction with turn connectors, phases occupy their own outlined bands, substeps sit in pockets below their parents, and loops route outside the forward path. Verify `g.ms-edge` elements carry `data-route-kind` (`straight`/`turn`/`branch`/`loop`).
4. Drag one node — verify only its own connections re-route (falling back to the elbow router, `data-route-kind` removed) and the layout pill reports manual adjustments. Switch arrangements — verify the dragged node stays where you put it.
5. Click **Auto layout** — verify the in-app confirm popover (Cancel path included); confirm and verify overrides clear in one undoable step.
6. Run `window.__MERMAID_STUDIO_TEST__.computeSmartSnake()` twice (and once after resizing the window) — verify identical JSON each time.
7. Switch to **Freeform**, edit a step label — verify no node moves. Drag nodes freely — verify nothing re-flows.

### Sequence 3: Structure Editing
1. Select a step on the canvas — verify the inspector shows label, shape, color, badge, phase assignment, and connections.
2. Use **⬆️ Move Earlier / ⬇️ Move Later** and structure-list row drags — verify reading order changes, one undo entry per move, and no positions/styles jump to the wrong step.
3. **↳ Add Substep** on a step — verify it appears in a pocket under the parent and as an indented `↳ a.` row; reorder substeps with the row buttons.
4. Select a substep and click **⤴️ Make Main Step** — verify it gains a sequence position after its parent and the change is undoable.
5. Add a phase from the Phases card, assign steps to it from the inspector — verify the phase outline and title appear and the structure list groups its members.
6. Select a connection via its hit path — verify label editing, routing mode, width, **⇄ Reverse Direction**, and delete all work and are undoable.

### Sequence 4: Import, Export & Legacy Mode
1. **💾 Save File**, then re-open the `.json` — verify a lossless round-trip (positions, routes, styles, badges, substeps intact).
2. Open a `.json` with a bumped `schemaVersion` or a broken record — verify a clear rejection toast and that the current diagram is untouched.
3. **📤 Mermaid** — verify the pre-export compatibility summary enumerates the real losses (substep flattening, dropped coordinates/overrides, badges) with a Cancel path; verify export does not mutate the document.
4. Open a `.mmd` containing `A & B --> C` or a `click` directive — verify it arrives in **legacy mode**: rendered by Mermaid, Arrange reads "Text only" and its options are disabled, the structure list shows the text-only notice, and the Advanced Mermaid button reads **Convert to Studio Diagram**.
5. Click convert while the unsupported construct remains — verify the refusal names the blocker; remove it and convert — verify full conversion with any notice shown.
6. Export the legacy document as `.mmd` before converting — verify byte-identical text.
7. **Save PNG / SVG** after panning, zooming, and toggling Full Canvas — verify identical, complete, uncropped output every time (PNG toast reports final W×H; very large diagrams scale below 2× by the pixel-area budget).

### Sequence 5: Safety Confirmations & Error Recovery
1. Select a connected node and delete it — verify the confirmation details node title and connection count.
2. **Restore example** and template switches — verify confirmation prompts; Cancel preserves current work.
3. Quick Add a step — verify the new step appears and its title input is focused and selected.
4. In Advanced Mermaid, type invalid syntax — verify the error banner appears while the last valid preview stays intact; fix it — verify the banner clears. Verify the diagram itself only changes after **Apply Mermaid to Diagram** and its lossy-disclosure confirm.

### Sequence 6: Responsive, Keyboard & Screen-Reader
1. Resize to **1024×768**, **1366×768**, and **1440×900** — verify toolbars, zoom controls, inspector panels, and statusbar stay visible without document-level scrollbars.
2. Toggle **Split View ⇄ Full Canvas** — verify zoom is preserved and the scene round-trips exactly on toggle-back (expect the canvas-anchored slide noted in the interaction contract, not a re-fit).
3. Tab from the canvas wrapper — focus moves through node groups (sequence order), connection hit paths, and (when a connection is selected) its route handle, each with a visible dashed-blue focus indicator.
4. On a focused node: `Enter` selects (announced via the polite live region), arrow keys nudge 8px with live rerouting. On a focused hit path: `Enter` selects with source/target names announced. On a focused route handle: arrows (Shift = 40px) adjust the bend; `aria-valuenow` tracks it.
5. `Escape` clears the selection and announces "Selection cleared."
6. Enable OS reduced-motion — verify animations/transitions are suppressed.
