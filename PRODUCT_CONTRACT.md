# Mermaid Studio — Product Contract for Ordered Processes (PRODUCT_CONTRACT.md)

## Status

This document resolves the open product questions that **must** be settled before any schema, layout, or UI work begins on the Studio-native process model (build tasks 02–08). It replaces the implicit assumption — true everywhere in the current codebase — that a diagram *is* its Mermaid source text. Nothing in this document is code; it is the decision record that code is written against. Section 6 cites the exact current-code evidence each decision responds to.

Scope: this contract covers structural vocabulary, ordering, substep semantics, identity/stability, and Mermaid compatibility. It deliberately defers the SVG rendering mechanics (task 03), the Smart Snake algorithm (task 04), exact UI copy/controls (task 05), and file-format migration code (task 02/06) to their own tasks — this document only fixes the *rules* those tasks must not violate.

---

## 1. Vocabulary

| Term | Definition |
| :--- | :--- |
| **Main step** | A node in the primary, ordered sequence of the process. Carries a global `sequence` integer. Native shapes: rectangle, rounded, stadium, subroutine, diamond, circle, hexagon, parallelogram, cylinder, document, multidocument, cloud, trapezoid, and callout. |
| **Decision** | A main step whose shape is diamond and which has ≥2 outgoing connections. Not a separate structural category from "main step" — a main step's *shape* determines whether it is a decision, independent of its level (main step or substep). |
| **Phase** | A named, ordered, top-level, non-overlapping group of main steps. One level only — phases do not nest inside phases. Every main step belongs to at most one phase (a step may belong to none, e.g. an ungrouped preamble step). Today's equivalent is a Mermaid `subgraph`, but subgraphs are inert text; phases become first-class entities with their own ID and title. |
| **Substep** | A child node scoped to exactly one parent (a main step or another substep, one level of nesting only — see §2 for why nesting stops there). Ordered within its parent by a local `order`, not by the global `sequence`. |
| **Branch (rejoining)** | A non-primary outgoing connection from a decision whose path eventually reconnects to a later main-sequence step. |
| **Branch (detached)** | A non-primary outgoing connection from a decision whose path terminates at its own end node and never rejoins the main sequence. |
| **Loop (return connection)** | Any connection whose target's `sequence` is less than its source's `sequence` — i.e., it points backward. Detected structurally from sequence order, never hand-flagged. |
| **Primary continuation** | From any step (decision or not) with multiple outgoing connections, the one connection whose target has the numerically next `sequence` value is the primary path; all others are branches. |
| **Automatic arrangement** | A system-computed layout pass (Smart Snake, Vertical, Horizontal, or Freeform — task 05) that assigns node coordinates from structure. Never changes `sequence`, grouping, or connections. |
| **Manual override** | A user-dragged node position or connection bend offset, stored independently of whichever layout mode is active. |

---

## 2. Resolved decisions

### 2.1 Ordering model

- Every **main step** and **phase** carries a single global monotonic `sequence` integer. This is the one canonical reading order used by Smart Snake, the structure list, and the benchmark below.
- Every **substep** carries a local `order` integer scoped to its `parentId`, not a global `sequence`. Substeps are addressed as (parent, order), never spliced into the global sequence.
- **Why not give substeps a global sequence too:** doing so would make "insert a substep" a whole-document renumbering event and would force Smart Snake to treat 75 objects as one flat row instead of 60 main objects with local detail clusters — contradicting task 04's "reserve nearby space for branches and substeps" (space reserved *near a parent*, not inline in the row).
- Reordering (moving a step earlier/later, promoting/demoting a substep) is a **structural edit** — it changes `sequence`/`order`/`parentId`. It is never classified as a layout action, and undo/redo must capture it as a discrete history entry distinct from coordinate drags.

### 2.2 Substep semantics and boundaries (the core resolve)

Substeps are **real graph nodes**, not annotation-only text (a plain bullet list would fail the "15 substeps" benchmark count as a structural/visual element and would contradict task 04's routing/space-reservation language, which only makes sense if substeps occupy scene space). Their power is deliberately fenced so they stay tractable for both Smart Snake and a beginner-editable builder:

1. A substep's only structural connections are **implicit**: parent → first substep, then substep → next substep in local order. These are not separately authored connections in the builder; they are derived from `parentId` + `order`. (They do still get connection IDs for rendering/export — see §2.3 — but the user manages them by reordering the substep list, not by drawing arrows.)
2. A substep **may** be diamond-shaped (a "local decision") and branch, but only to **other substeps of the same parent** or to a **dead-end substep** — it can never target a main step directly, and no connection may enter a substep from outside its own parent cluster. This is what "one level of nesting only" buys: the layout engine only ever needs to reserve one bounded pocket of space per parent, never an arbitrarily deep sub-graph.
3. A substep loop (local decision sends you back to an earlier substep in the same cluster) is allowed and behaves like §2.1's loop rule, scoped to the local `order` instead of the global `sequence`.
4. If a workflow need outgrows these bounds — a substep needs to branch back into the main sequence, or receive a connection from a different phase — the correct move is to **promote it to a main step** (assign it a global `sequence`, detach `parentId`). Promotion/demotion is a first-class, undoable structural operation, not a workaround.
5. Consequence for the visible sequence/reading order: substeps are *never* read as part of "step 1, step 2, step 3…" — they are always presented as "step 12 → substep a, substep b" (parent-qualified), matching how phases already group steps.

### 2.3 Identity and stability

Today every stored overlay (`positions`, `nodeStyles`, `badges`) is keyed by the Mermaid identifier itself (`A`, `B`, …), and connection identity is `` `conn-${source}-${target}-${countOfThatPairSeenSoFarInTextOrder}` `` (`src/app.js:1295-1299`). That means inserting a second connection between the same two nodes, or reordering source lines, can silently reassign one connection's bend offset/route/width onto a *different* connection — there is no independent identity at all.

Resolved model: every step, phase, substep, and connection gets an **opaque internal ID** (`nd_…`, `ph_…`, `cn_…`) generated once at creation and never reused or recomputed from position, label, or Mermaid token. Consequences:
- Renaming a label, reordering, changing direction, duplicating a label across two steps, save/reload, and undo/redo must never change any ID.
- A second connection between the same two nodes gets its own ID at creation time and keeps it regardless of source-text line order.
- The Mermaid identifier (`A`, `B`, `C`…) becomes a **derived export artifact**, generated fresh at export time from the opaque ID list — it is never read back as identity on import (see §2.4).

### 2.4 Mermaid compatibility contract

Mermaid source stops being the internal source of truth (task 02 introduces the Studio JSON document as authoritative); Mermaid becomes an **import and export format**, exactly as `.json`/`.mmd`/`.mermaid`/`.txt` already are today, but no longer the thing the app edits in place.

**Import (Mermaid → Studio):**
- Supported-for-conversion subset: flat flowchart nodes, the 11 portable classic shape tokens (the remaining document/multidocument/cloud shapes are Studio-native), standard two-node edges (`A --> B`, with optional `|label|`), single-level `subgraph…end` blocks, and `classDef`/`style`/`linkStyle` inside the existing `%% MERMAID STUDIO STYLES` markers.
- Mapping: subgraphs → phases (title = subgraph label); node order of first appearance → initial `sequence`; a diamond node with ≥2 outgoing edges → decision; an edge whose target already has a lower assigned `sequence` than its source → loop.
- **Substeps are never inferred from Mermaid.** Mermaid has no native substep concept. Nodes inside a subgraph nested more than one level deep, or any construct that would otherwise require guessing at a parent/child relationship, import as ordinary flattened phase members at the outer phase's level — with a one-time, visible conversion notice naming what was flattened. No silent partial conversion.
- Anything outside the supported-for-conversion subset (multi-target edges like `A & B --> C`, unrecognized shape tokens, unsupported arrow types) keeps the file in **legacy mode**: still rendered via `mermaid.render` exactly as today, editable only as text (Advanced Mermaid / Code Editor), and never partially converted into the Studio model. This is a strict gate, not a best-effort merge — legacy content stays byte-identical until the user explicitly asks to convert it.

**Export (Studio → Mermaid):**
- Always available for the compatible subset: main steps, decisions, phases-as-subgraphs, rejoining/detached branches, and loops-as-back-edges — all of which have a direct Mermaid equivalent already proven out by the current app (subgraphs, diamonds, labeled edges).
- **Lossy by design, never silent:** substeps demote to ordinary nodes flattened into their parent's phase, in local order, connected by real edges (the diagram still shows every box and arrow — only the "substep" grouping semantic is lost). Smart Snake coordinates and manual position/route overrides are dropped (Mermaid has no coordinate syntax — already true today per `IMPLEMENTATION_NOTES.md`'s "Viewport & Routing Tradeoff" section). Before export, the app must show a compatibility summary enumerating exactly these losses; the Studio document itself is never mutated by an export action.

**Persistence:** the Studio JSON format gains a `schemaVersion` field (absent from every save today, per `normalizedSnapshot()` in `src/app.js:496-509` and the unconditioned merge in `loadSavedData()` at `src/app.js:454-470`). Unknown/future versions and malformed files must leave the active diagram untouched and surface a clear message — never a partial, silent merge over `DEFAULT_DATA` as happens today.

### 2.5 Layout vs. structure boundary

- Switching arrangement mode (Smart Snake / Vertical / Horizontal / Freeform) recomputes coordinates only; it must not change `sequence`, `order`, `parentId`, phases, or connections.
- A manual drag is a per-node coordinate override layered independently on top of whichever arrangement mode is active; it survives an arrangement-mode switch.
- Only an explicit, confirmable **Arrange/Reset** action clears manual overrides — and only for the nodes affected — and it must be undoable in one step, matching the existing "Auto layout... removes manual node positions... without deleting Mermaid source" guarantee, generalized to the new model.

---

## 3. Behavior matrix

"Current" reflects verified code today (line refs in §6). "Required" is the contract this document fixes for tasks 02–08.

| Feature | Current behavior | Required behavior |
| :--- | :--- | :--- |
| **Main steps** | Parsed fresh from `app.source` text every operation (`parseNodesFromSource`, `src/app.js:1852`); identity = Mermaid token. | First-class objects with opaque ID + global `sequence`; Mermaid token is a derived export detail. |
| **Decisions** | Just a shape choice (`diamond` in `SHAPES`); no branch/primary distinction exists. | Diamond-shaped main step or substep with ≥2 outgoing connections; primary = next-`sequence` target, rest = branches. |
| **Phases** | Mermaid `subgraph` text only; Visual Builder cannot create, rename, or assign steps to one (confirmed: zero matches for "phase"/"group" concepts anywhere in `src/app.js`/`template.html` logic). | First-class group entity: ID, title, ordered member list, `sequence` position; fully creatable/editable from visible controls. |
| **Substeps** | Do not exist in any form. | Real child nodes per §2.2: local `order`, bounded connections, promotable/demotable. |
| **Branches (rejoining)** | No concept; any edge is just an edge. | Detected as non-primary outgoing connections whose path reaches a later `sequence` step; Smart Snake reserves space and routes them. |
| **Detached branches** | No concept. | Non-primary outgoing connections terminating at a dedicated end node with no rejoin; must render and export distinctly from a dead node with no successor. |
| **Return loops** | Existing preset content has implicit back-edges (`J --> F`, `N --> K`) but nothing in code recognizes them as loops — they are ordinary parsed edges. | Structurally detected via `sequence` comparison; routed outside the forward path (task 04) and flagged as loops in the structure list. |
| **Automatic arrangement** | Single "Auto layout" resets positions/route offsets to Mermaid's own engine (`src/app.js:2540`, `2750-2751`); direction toggle (`toggleDiagramDirection`, `src/app.js:1826`) is the only "layout" lever. | Multi-mode arrangement menu (Smart Snake/Vertical/Horizontal/Freeform); direction toggle is replaced as the central concept per task 05. |
| **Manual overrides** | `app.positions{}` (coordinates) and `app.linkSettings{}` (bend/route/width) keyed by fragile IDs, merged over Mermaid's auto-layout output on every render. | Same override-over-layout mechanic, but keyed by stable opaque IDs (§2.3) and explicitly exempted from Arrange except on confirmed reset. |
| **Undo/redo** | Snapshot-based (`pushHistory`/`restoreSnapshot`, `src/app.js:547-616`), captures `{source, positions, nodeStyles, badges, linkSettings}` as one blob per edit. | Same snapshot mechanism, over the new document shape; reordering, promotion/demotion, and Arrange/reset are each one discrete, undoable snapshot. |
| **Save/reload (localStorage)** | `loadSavedData()` accepts any object with a string `.source`, blind-merges over `DEFAULT_DATA`, no version field (`src/app.js:454-470`). | Versioned schema with migration; malformed/future-version data leaves active diagram unchanged with a clear message. |
| **Import** | `.json` accepted if it has a string `.source`; `.mmd`/`.mermaid`/`.txt` loaded as raw Mermaid text (`openDiagramFile`, `src/app.js:2251-2291`); no compatibility gating. | Studio JSON is native; Mermaid import applies the §2.4 supported-subset gate — convert or stay in legacy mode, never partial. |
| **Export** | `saveDiagramToFile()` always writes `normalizedSnapshot()` as JSON (`src/app.js:2242-2249`); no Mermaid-only export path exists yet. | Studio JSON export unchanged in spirit (now versioned); new Mermaid export path applies the §2.4 compatibility-summary gate before writing. |

---

## 4. Complex benchmark specification

A concrete fixture, not just counts, so later tasks (04's determinism/overlap checks, 08's rebuild-and-challenge pass) can build and test against the same reference diagram. It scales the app's existing worked example (`PRESETS["change-request-short"]`, `src/app.js:27-92`) rather than inventing an unrelated toy.

**Composition target:** 5 phases · 60 main steps · 15 substeps · 4 decisions · 3 branches (at least one rejoining, at least one detached) · 2 return loops.

| Phase (sequence) | Main steps | Substeps attached | Decisions | Branches / loops originating here |
| :--- | :--- | :--- | :--- | :--- |
| 1. Request Initiation & Drafting | 13 (incl. "Validated Business Need", "Change Owner Drafts Change Request", "Change Owner Develops Solution Architecture", "Consolidate Impact Assessment") | 10 — 3 on "Drafts Change Request" (gather source data / draft narrative / peer edit), 3 on "Develops Solution Architecture" (context / system / data views), 4 on "Consolidate Impact Assessment" (process-structure / training-tooling / ownership-staffing / infrastructure-policy) | Decision 1: "Need Validated by Business Unit?" | Detached branch: "No" → dead-end "Return Request to Requester" |
| 2. Draft Review & Review Board | 11 (incl. "Submit to Standards Office for Quality Review", "Standards Quality Review Passed?", "Technical Review Board (Tier 1)", "Develop Submission Memo") | 2 — on "Develop Submission Memo" (draft memo / legal & compliance review) | Decision 2: "Standards Quality Review Passed?" | Loop 1: "Needs Work" → back to "Change Owner Revises Request Package" → "Submit to Standards Office for Quality Review" (re-entry into this phase) |
| 3. Register Upload & Enterprise Review | 12 (incl. "Records Coordinator Uploads to Change Register", "Enterprise Stakeholder Review — 14 Days", "Review Comments Received?", "Adjudicate Comments") | 3 — on "Generate Registry ID & Archive" is in Phase 5, so these 3 sit on "Adjudicate Comments" (identify critical comments / draft resolutions / confirm with the Change Owner) | Decision 3: "Review Comments Received?" | Loop 2: "Critical Comments" → "Portfolio Lead & Change Owner Adjudicate Comments" → back to "Enterprise Stakeholder Review" |
| 4. Executive Decision Forums | 12 (incl. "Governance Office Sync & Scheduling", "Steering Committee Review (Tier 2)", "Steering Co-Chairs Routing Decision", "Executive Portfolio Review (Tier 3)", "Executive Approval Council (Tier 3)") | 0 | Decision 4: "Steering Co-Chairs Routing Decision" (3-way fork) | Rejoining branches (2 of the 3 required): "Portfolio Review" and "Individual Approval" paths both rejoin at "Governance Office Issues Approval Summary" in Phase 5; "Delegated Approval" is the primary continuation |
| 5. Post-Approval & Publishing | 12 (incl. "Governance Office Issues Approval Summary", "Generate Registry ID & Archive in Register", "Transmit to Partner Portal for Cross-Org Review") | 0 | — | — |
| **Total** | **60** | **15** | **4** | **3 branches (1 detached, 2 rejoining) + 2 loops** |

This table fixes composition and placement; authoring the literal Mermaid/Studio-JSON fixture file that satisfies it is fixture work for tasks 02/04/08, not this document.

---

## 5. Explicitly deferred to later tasks

- Exact Studio JSON field names/shapes and migration code — task 02.
- SVG scene rendering, DOM structure, data attributes — task 03.
- The Smart Snake algorithm itself (row alternation, obstacle avoidance, turn geometry) — task 04.
- Visible control labels, keyboard flows, Advanced Mermaid disclosure copy — task 05.
- Migration of the actual local library entries and file-format version bump — task 06.
- Viewport/accessibility hardening — task 07.

---

## 6. Current-state evidence (proof)

Commands run against `src/app.js` / `src/template.html` at the current HEAD of this working tree (not a git repo; see file timestamps):

```
rg -n "source: app.source|typeof saved.source|mermaid.render|parseNodesFromSource|parseEdges|toggleDiagramDirection" src/app.js
```
- `src/app.js:457` — `loadSavedData()` accepts any object with `typeof saved.source === "string"`, no version check.
- `src/app.js:499` — `normalizedSnapshot()` persists `source: app.source` as the authoritative payload.
- `src/app.js:780` — `renderDiagram()` calls `mermaid.render(...)` directly on `app.source` on every render.
- `src/app.js:1254`, `1852` — `parseEdges`/`parseNodesFromSource` re-derive the entire node/edge model from text on demand, called from 10+ call sites.
- `src/app.js:1826` — `toggleDiagramDirection()` is the sole layout/direction lever, flipping `TD`/`LR` in the raw source string.

```
rg -n "toggle-direction-btn|Visual Builder|Code Editor|diagram-canvas-wrapper" src/template.html
```
- `src/template.html:84` — `#toggle-direction-btn`, the control task 05 replaces as the central layout concept.
- `src/template.html:177-178` — `#tab-visual-btn` / `#tab-code-btn`, the two tabs whose relationship to Mermaid-as-source this contract redefines (Visual Builder becomes primary; Code Editor becomes the Advanced Mermaid/legacy surface).
- `src/template.html:369` — `#diagram-canvas-wrapper`, the interaction region whose Mermaid-DOM-shaped conventions (§ARCHI.md's "Connection Model") task 03 must replace with Studio scene equivalents.

Additional findings that shaped §2.2–§2.3 above:
- No occurrence of "phase", "substep", or "group" as a structural concept anywhere in `src/app.js`, `src/template.html`, or `src/styles.css` — confirmed by `rg -ni "phase|substep|sub-step|\bgroup\b"` (only unrelated matches: CSS `.tool-group`/`.vb-inline-group` and SVG `<g>` element variable names).
- `parseEdges()` (`src/app.js:1254-1315`) derives connection identity as `` `conn-${src}-${tgt}-${count}` ``, where `count` is a running tally within a single parse pass over the current line order — this is why §2.3 requires opaque, creation-time connection IDs.
- `addNewNodeToDiagram` (`src/app.js:1953-1994`) always appends new nodes after the last non-`end` line of the source, with no awareness of subgraph/phase boundaries — confirming the Visual Builder today cannot target a phase at all, which §1/§3 resolve.
- `DEFAULT_DATA` (`src/app.js:247-254`) and `normalizedSnapshot()` (`src/app.js:496-509`) both omit any `schemaVersion`/format field, confirming the versioning gap task 02 must close.
