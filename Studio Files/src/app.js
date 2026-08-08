import mermaid from "mermaid";
import { EditorSelection, EditorState } from "@codemirror/state";
import {
  EditorView,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers
} from "@codemirror/view";
import {
  HighlightStyle,
  StreamLanguage,
  bracketMatching,
  syntaxHighlighting
} from "@codemirror/language";
import { defaultKeymap, indentWithTab } from "@codemirror/commands";
import { tags } from "@lezer/highlight";
import { makeBenchmarkDoc } from "./benchmark-fixture.js";
import { normalizeOutline as normalizeAiOutline } from "./ai-outline-core.js";
import changeRequestProcessDocument from "../diagrams/Product-Change-Request-Process.studio.json";
import capitalProjectProcessDocument from "../diagrams/Capital-Project-Approval-Process.studio.json";

const STORAGE_KEY = "mermaid-studio-offline-v1";
const LIBRARY_KEY = "mermaid-studio-library-v1";
const STYLE_START = "%% MERMAID STUDIO STYLES START";
const STYLE_END = "%% MERMAID STUDIO STYLES END";

const PRESETS = {
  "product-change-request-process": {
    title: "Product Change Request Process — End-to-End Change Lifecycle",
    document: changeRequestProcessDocument
  },
  "capital-project-approval-process": {
    title: "Capital Project Approval Process — Proposal to Rollout",
    document: capitalProjectProcessDocument
  },
  // Backward-compatible alias for the first one-click launcher.
  "change-request-thread": {
    title: "Product Change Request Process — End-to-End Change Lifecycle",
    document: changeRequestProcessDocument
  },
  "change-request-short": {
    title: "Change Request Process — Short Example",
    source: `flowchart LR
  subgraph P1["1. Document Initiation & Development"]
    A([Validated Business Need])
    B[Portfolio Lead Directs Request Initiation]
    C[Change Owner Drafts Change Request]
    D[Change Owner Develops<br>Solution Architecture]
    E[Consolidate Impact<br>Assessment]
  end

  subgraph P2["2. Draft Review & Review Board"]
    F[Submit to Standards Office<br>for Quality Review]
    G{Standards Quality<br>Review Passed?}
    H[[Tier 1 Technical<br>Review Board]]
    I[Develop Submission<br>Memo]
    J[Change Owner Revises<br>Request Package]
  end

  subgraph P3["3. Register Upload & Enterprise Review"]
    K[Records Coordinator<br>Uploads to Register]
    L[Enterprise Stakeholder<br>Review 14 Days]
    M{Review Comments<br>Received?}
    N[Portfolio Lead & Owner<br>Adjudicate Comments]
  end

  subgraph P4["4. Executive Decision Forums"]
    O[Governance Office<br>Sync & Scheduling]
    P[[Tier 2 Steering<br>Committee Review]]
    Q{Steering Co-Chairs<br>Routing Decision}
    R[[Tier 3 Executive<br>Portfolio Review]]
    S[[Tier 3 Executive<br>Approval Council]]
  end

  subgraph P5["5. Post-Approval & Publishing"]
    T([Governance Office<br>Issues Approval Summary])
    U[Generate Registry Number<br>& Archive in Register]
    V[Transmit to Partner Portal<br>for Cross-Org Review]
  end

  A --> B
  B --> C
  C --> D
  D --> E
  E --> F
  F --> G
  G -->|Yes| H
  G -->|Needs Work| J
  J --> F
  H --> I
  I --> K
  K --> L
  L --> M
  M -->|Critical Comments| N
  N --> K
  M -->|All Resolved| O
  O --> P
  P --> Q
  Q -->|Portfolio Review| R
  Q -->|Individual Approval| S
  Q -->|Delegated Approval| T
  R --> T
  S --> T
  T --> U
  U --> V`,
    nodeStyles: {
      A: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      B: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      C: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      D: { fill: "#FFF3D6", border: "#D58A13", text: "#744A07" },
      E: { fill: "#FFF3D6", border: "#D58A13", text: "#744A07" },
      F: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      G: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      H: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      I: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      J: { fill: "#FDE7E8", border: "#C94C53", text: "#7D292F" },
      K: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      L: { fill: "#FFF3D6", border: "#D58A13", text: "#744A07" },
      M: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      N: { fill: "#FFF3D6", border: "#D58A13", text: "#744A07" },
      O: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      P: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      Q: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      R: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      S: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      T: { fill: "#E4F6EE", border: "#248463", text: "#155C46" },
      U: { fill: "#E4F6EE", border: "#248463", text: "#155C46" },
      V: { fill: "#E4F6EE", border: "#248463", text: "#155C46" }
    },
    badges: {
      H: "star",
      P: "star",
      R: "star",
      S: "star",
      T: "check",
      J: "warning"
    }
  },
  "review-board-drill": {
    title: "Review Board 7-Minute Drill Process",
    source: `flowchart LR
  A([Change Owner Prepares<br>7-Min Drill Package])
  B[Assemble Request, Overview<br>& One-Page Summary]
  C[Conduct Pre-Review<br>with Standards Analyst]
  D{Standards Quality<br>Assessment Passed?}
  E[Return Package to<br>Owner for Updates]
  F[[Present Package at<br>Weekly Review Board]]
  G{Board Chair<br>Approval Granted?}
  H[Coordinate Submission<br>Memo with Portfolio Lead]
  I[Transmit to Coordinator<br>for Register Upload]

  A --> B
  B --> C
  C --> D
  D -->|No| E
  E --> B
  D -->|Yes| F
  F --> G
  G -->|Re-brief Needed| E
  G -->|Approved| H
  H --> I`,
    nodeStyles: {
      A: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      B: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      C: { fill: "#FFF3D6", border: "#D58A13", text: "#744A07" },
      D: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      E: { fill: "#FDE7E8", border: "#C94C53", text: "#7D292F" },
      F: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      G: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      H: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      I: { fill: "#E4F6EE", border: "#248463", text: "#155C46" }
    },
    badges: { F: "star", E: "warning", I: "check" }
  },
  "decision-forums": {
    title: "Decision Forums & Change Document Types",
    source: `flowchart LR
  subgraph DocTypes["Change Request Documents"]
    Brief([Change Brief<br>- Overarching Need])
    Detail[Brief Detail - Component<br>Need Breakdown]
    Spec[Solution Appendix - Desired<br>Solution Characteristics]
    Targets[Requirements Table - Minimum<br>& Target Parameters]
    PCS[Program Change<br>Specification - PCS]
  end

  subgraph Forums["Executive Review Forums"]
    Steering[[Tier 2 Steering Committee -<br>Validates & Prioritizes]]
    Portfolio[[Tier 3 Portfolio Review -<br>Cross-Program]]
    Council[[Tier 3 Approval Council -<br>High-Cost / Complex]]
  end

  subgraph Approval["Validation & Publishing"]
    Summary([Governance Office<br>Approval Summary])
    Registry[Registry ID Assigned<br>& Recorded]
  end

  Brief --> Detail
  Detail --> Spec
  Spec --> Targets
  PCS --> Steering
  Targets --> Steering
  Steering --> Portfolio
  Steering --> Council
  Steering --> Summary
  Portfolio --> Summary
  Council --> Summary
  Summary --> Registry`,
    nodeStyles: {
      Brief: { fill: "#E6F4FB", border: "#3184A8", text: "#225B72" },
      Steering: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      Portfolio: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      Council: { fill: "#FCEADE", border: "#D46C2D", text: "#793C19" },
      Summary: { fill: "#E4F6EE", border: "#248463", text: "#155C46" },
      Registry: { fill: "#E4F6EE", border: "#248463", text: "#155C46" }
    },
    badges: { Steering: "star", Portfolio: "star", Council: "star", Registry: "check" }
  },
  "onboarding": {
    title: "New Employee Onboarding",
    source: `flowchart TD
  A([Request submitted])
  B[Review submission]
  C{Is it complete?}
  D[Assign an owner]
  E[Return for updates]
  F[[Complete the work]]
  G([Close and share])

  A --> B
  B --> C
  C -->|Yes| D
  C -->|No| E
  E --> B
  D --> F
  F --> G`,
    nodeStyles: {
      A: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      C: { fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
      G: { fill: "#E4F6EE", border: "#248463", text: "#155C46" }
    },
    badges: { F: "star" }
  },
  "blank": {
    title: "New Diagram",
    source: `flowchart LR
  A([Start Step])
  B[Next Process Step]
  C([End Step])

  A --> B
  B --> C`,
    nodeStyles: {
      A: { fill: "#EAF2FF", border: "#2F6FEB", text: "#173F7A" },
      C: { fill: "#E4F6EE", border: "#248463", text: "#155C46" }
    },
    badges: {}
  }
};

/* ============================================================
   Studio Document Model (schemaVersion 1)
   ------------------------------------------------------------
   Mermaid source text is no longer the source of truth for this
   app. The Studio Document below is: every step/phase/substep and
   connection carries an opaque ID minted once at creation and
   never recomputed from its label, position, or Mermaid token.
   Manual overrides (position/route) are keyed by those opaque
   IDs, not by Mermaid identifiers.

   `generateMermaidSource()` derives Mermaid text FROM the document
   purely as a disposable rendering projection for `mermaid.render`
   — it is regenerated on every edit and is never parsed back and
   treated as authoritative. Persistence (localStorage, the local
   library, and file save/open) all read and write this document
   shape, gated by `schemaVersion`.
   ============================================================ */

const SCHEMA_VERSION = 1;

// Additive schema-v1 features. These fields are intentionally optional at the
// validation boundary so every existing schemaVersion-1 document still opens; the
// normalizer below fills them before the document becomes live.
const NATIVE_SHAPE_IDS = new Set([
  "rectangle", "rounded", "stadium", "subroutine", "diamond", "circle", "hexagon",
  "parallelogram", "cylinder", "document", "multidocument", "cloud", "trapezoid", "callout"
]);
const DEFAULT_LAYOUT_SPEC = Object.freeze({
  algorithm: "smart-snake",
  autoRepair: true,
  maxRowWidth: 1500,
  clearance: { horizontal: 48, vertical: 64 },
  routing: { forward: "reserved-corridors", backward: "outer-side-margins" }
});
const DEFAULT_EXPORT_SPEC = Object.freeze({
  rasterDpi: 300,
  minRasterBounds: 3000,
  maxRasterSide: 30000,
  maxRasterPixels: 64000000
});

function defaultConnectionRouting() {
  return { mode: "auto", width: "normal", corridor: "auto" };
}

function inferColorRole(style) {
  if (style?.role) return style.role;
  const border = String(style?.border || "").toUpperCase();
  if (["#10B981", "#248463"].includes(border)) return "success";
  if (["#F59E0B", "#D58A13", "#D46C2D"].includes(border)) return "warning";
  if (["#EF4444", "#C94C53"].includes(border)) return "danger";
  if (["#94A3B8", "#8590A3"].includes(border)) return "muted";
  return "primary";
}

function ensureNativeDocumentDefaults(doc) {
  if (!doc || typeof doc !== "object") return doc;
  const layout = doc.layout && typeof doc.layout === "object" ? doc.layout : {};
  const clearance = layout.clearance && typeof layout.clearance === "object" ? layout.clearance : {};
  const routing = layout.routing && typeof layout.routing === "object" ? layout.routing : {};
  doc.layout = {
    algorithm: typeof layout.algorithm === "string" ? layout.algorithm : (doc.layoutMode || DEFAULT_LAYOUT_SPEC.algorithm),
    autoRepair: layout.autoRepair !== false,
    // Poster-scale diagrams can deliberately trade canvas width for fewer rows.
    // Clamp the value so malformed imports cannot create an unusable scene.
    maxRowWidth: Math.min(8000, Math.max(1200, Number(layout.maxRowWidth) || DEFAULT_LAYOUT_SPEC.maxRowWidth)),
    clearance: {
      horizontal: Math.max(48, Number(clearance.horizontal) || DEFAULT_LAYOUT_SPEC.clearance.horizontal),
      vertical: Math.max(64, Number(clearance.vertical) || DEFAULT_LAYOUT_SPEC.clearance.vertical)
    },
    routing: {
      forward: routing.forward || DEFAULT_LAYOUT_SPEC.routing.forward,
      backward: routing.backward || DEFAULT_LAYOUT_SPEC.routing.backward
    }
  };
  // Briefing camera stops (presentation walkthrough). Absent on every pre-feature
  // save, so a missing block defaults to "no stops" — but a PRESENT block is left
  // exactly as-is for validateDoc's strict checks: stops are user-authored briefing
  // content, and silently repairing a malformed list would drop someone's brief.
  if (doc.presentation == null) doc.presentation = { stops: [] };
  const exportSettings = doc.exportSettings && typeof doc.exportSettings === "object" ? doc.exportSettings : {};
  doc.exportSettings = {
    rasterDpi: Math.max(300, Number(exportSettings.rasterDpi) || DEFAULT_EXPORT_SPEC.rasterDpi),
    minRasterBounds: Math.max(3000, Number(exportSettings.minRasterBounds) || DEFAULT_EXPORT_SPEC.minRasterBounds),
    maxRasterSide: Math.max(3000, Number(exportSettings.maxRasterSide) || DEFAULT_EXPORT_SPEC.maxRasterSide),
    maxRasterPixels: Math.max(9000000, Number(exportSettings.maxRasterPixels) || DEFAULT_EXPORT_SPEC.maxRasterPixels)
  };
  const defaultPrimaryStyle = { name: "Primary", role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" };
  const canNormalizeStyles = doc.nodeStyles && typeof doc.nodeStyles === "object" && !Array.isArray(doc.nodeStyles);
  if (canNormalizeStyles) {
    [...(doc.steps || []), ...(doc.substeps || [])].forEach(node => {
      if (node?.id && !doc.nodeStyles[node.id]) doc.nodeStyles[node.id] = { ...defaultPrimaryStyle };
    });
  }
  Object.values(doc.nodeStyles || {}).forEach(style => {
    if (style && typeof style === "object") style.role = inferColorRole(style);
  });
  (doc.connections || []).forEach(conn => {
    if (!conn || typeof conn !== "object") return;
    const prior = conn.routing && typeof conn.routing === "object" ? conn.routing : {};
    const legacy = doc.overrides?.routes?.[conn.id] || {};
    conn.routing = {
      mode: prior.mode || legacy.route || "auto",
      width: prior.width || legacy.width || "normal",
      corridor: prior.corridor || "auto"
    };
    // Bend offsets are geometric manual overrides; route mode and line width are
    // durable connection metadata and live on the connection itself from now on.
    if (doc.overrides?.routes?.[conn.id]) {
      delete doc.overrides.routes[conn.id].route;
      delete doc.overrides.routes[conn.id].width;
      if (!Object.keys(doc.overrides.routes[conn.id]).length) delete doc.overrides.routes[conn.id];
    }
  });
  return doc;
}

function makeDocMeta() {
  return { nextIds: { step: 1, phase: 1, connection: 1, stop: 1 } };
}

// Mints a fresh opaque ID for the given entity kind ("step" | "phase" | "connection"
// | "stop"). IDs are never reused and never recomputed from a label/position/token.
function mintId(doc, kind) {
  doc.meta = doc.meta || makeDocMeta();
  doc.meta.nextIds = doc.meta.nextIds || { step: 1, phase: 1, connection: 1, stop: 1 };
  const n = doc.meta.nextIds[kind] || 1;
  doc.meta.nextIds[kind] = n + 1;
  const prefix = kind === "step" ? "nd" : kind === "phase" ? "ph" : kind === "stop" ? "vs" : "cn";
  return `${prefix}_${n}`;
}

function emptyStudioDocument() {
  return ensureNativeDocumentDefaults({
    schemaVersion: SCHEMA_VERSION,
    id: `diag-${Date.now()}`,
    title: "New Diagram",
    fontFamily: "Inter",
    fontSize: 16,
    direction: "TD",
    // Smart Snake (phase 04) is the standard automatic arrangement for Studio
    // documents; the full arrangement-mode menu (Vertical/Horizontal/Freeform)
    // is task 05 scope.
    layoutMode: "smart-snake",
    density: "comfortable",
    layout: JSON.parse(JSON.stringify(DEFAULT_LAYOUT_SPEC)),
    exportSettings: JSON.parse(JSON.stringify(DEFAULT_EXPORT_SPEC)),
    phases: [],
    steps: [],
    substeps: [],
    connections: [],
    overrides: { positions: {}, routes: {} },
    nodeStyles: {},
    badges: {},
    // Briefing camera stops: ordered named viewport rectangles (SVG userspace)
    // that Present mode and the briefing HTML export play through in array order.
    presentation: { stops: [] },
    meta: makeDocMeta(),
    conversionNotice: null,
    // Legacy/text-only mode (PRODUCT_CONTRACT.md §2.4): set when a Mermaid source
    // contains constructs outside the supported-for-conversion subset. `legacySource`
    // is the untouched original text, rendered byte-identical via mermaid.render; the
    // structural arrays above stay empty rather than holding a partial conversion.
    legacyMode: false,
    legacySource: null,
    updatedAt: Date.now()
  });
}

/* --- Pure, one-time Mermaid-text parsers used only by migration ---
   These intentionally mirror how parseNodesFromSource()/parseEdges()
   read Mermaid text before this phase, so migrating an existing save
   or an imported .mmd file produces exactly the node/edge reading a
   user already saw, as the one-time conversion input. */

// Splits one raw Mermaid line into its `;`-separated statements (the classic
// one-line `graph TD; A-->B` form), ignoring semicolons inside bracketed shape
// text, quoted strings, and `|edge labels|`, with trailing comments stripped.
function mermaidStatements(rawLine) {
  const line = String(rawLine || "").replace(/%%.*$/, "");
  const statements = [];
  let depth = 0;
  let inQuote = false;
  let inPipe = false;
  let current = "";
  for (const ch of line) {
    if (inQuote) {
      current += ch;
      if (ch === '"') inQuote = false;
      continue;
    }
    if (ch === '"') { inQuote = true; current += ch; continue; }
    if (ch === "|" && depth === 0) inPipe = !inPipe;
    if (ch === "[" || ch === "(" || ch === "{") depth += 1;
    else if (ch === "]" || ch === ")" || ch === "}") depth = Math.max(0, depth - 1);
    if (ch === ";" && depth === 0 && !inPipe) {
      statements.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  statements.push(current.trim());
  return statements.filter(Boolean);
}

// Statements the structural parsers must skip entirely: style/interaction/header
// directives and subgraph markers (each has dedicated handling elsewhere).
const MERMAID_DIRECTIVE_RE = /^(?:classDef|class|style|linkStyle|subgraph|end|direction|click|flowchart|graph)\b/i;

// Normalizes the standard dash-label edge form (`A -- yes --> B`, with or without
// spaces around the label) to the equivalent pipe form `A -->|yes| B` that the
// edge parser reads, so the label is converted instead of silently discarded.
function normalizeDashLabels(statement) {
  return String(statement).replace(/--\s?([^-<>|][^->]*?)\s?--+>/g, (whole, label) => `-->|${label.trim()}|`);
}

// Mermaid label character entities (`#NN;` / `#quot;`). generateMermaidSource()
// writes delimiter characters inside label text as entities (Mermaid renders them
// as the original characters), and imports decode them back — this is what keeps
// labels containing `]`, `|`, `(` … from corrupting the app's own .mmd output.
const MERMAID_LABEL_ENTITIES = {
  "[": "#91;", "]": "#93;", "(": "#40;", ")": "#41;", "{": "#123;", "}": "#125;",
  "|": "#124;", '"': "#quot;", ";": "#59;", "&": "#38;", "<": "#60;", ">": "#62;"
};

function encodeMermaidLabel(text) {
  // `<br>` line breaks are meaningful markup and pass through unencoded.
  return String(text ?? "").split(/(<br\s*\/?>)/gi).map((part, index) =>
    index % 2 === 1 ? part : part.replace(/[[\](){}|";&<>]/g, ch => MERMAID_LABEL_ENTITIES[ch] || ch)
  ).join("");
}

function decodeMermaidEntities(text) {
  return String(text ?? "")
    .replace(/#quot;/g, '"')
    .replace(/#(\d{2,4});/g, (whole, code) => String.fromCharCode(Number(code)));
}

// Extracts every two-node edge from one statement, including chained statements
// (`A --> B --> C` yields A→B and B→C) and reversed arrows (`A <-- B` yields B→A).
// Splitting on the arrow alternation keeps each node segment (with its optional
// leading `|label|`) intact between arrows.
const MERMAID_EDGE_SPLIT_RE = /(<--+>|<==+>|<-\.->|--+>|==+>|-\.->|---+|--o|o--o|--x|x--x|<--+|<==+|<-\.-)/;

function parseEdgeTokensFromStatement(statement) {
  const stmt = normalizeDashLabels(statement);
  const parts = stmt.split(MERMAID_EDGE_SPLIT_RE);
  if (parts.length < 3) return [];
  const segments = [];
  for (let i = 0; i < parts.length; i += 2) {
    let seg = parts[i].trim();
    let label = "";
    const labelMatch = seg.match(/^\|([^|]*)\|\s*/);
    if (labelMatch) {
      label = decodeMermaidEntities(labelMatch[1].trim());
      seg = seg.slice(labelMatch[0].length).trim();
    }
    const idMatch = seg.match(/^([A-Za-z0-9_][\w-]*)/);
    segments.push({ label, id: idMatch ? idMatch[1] : null });
  }
  const edges = [];
  for (let k = 0; k * 2 + 1 < parts.length; k++) {
    const arrow = parts[k * 2 + 1];
    let src = segments[k] ? segments[k].id : null;
    let tgt = segments[k + 1] ? segments[k + 1].id : null;
    const label = segments[k + 1] ? segments[k + 1].label : "";
    if (!src || !tgt) continue;
    if (arrow.startsWith("<") && !arrow.endsWith(">")) {
      const temp = src; src = tgt; tgt = temp;
    }
    edges.push({ source: src, target: tgt, label, arrow });
  }
  return edges;
}

function migrationParseNodes(source) {
  const nodes = [];
  // Specific shape alternatives (stadium, circle, subroutine, hexagon) come before the
  // generic diamond/rounded/rectangle ones so multi-character tokens are captured whole.
  // Ids may be numeric (`1[Start]`) — valid Mermaid that must convert, never vanish.
  const nodePattern = /\b([A-Za-z0-9_][\w-]*)\s*(\(\[[^\]]*\]\)|\(\([^)]*\)\)|\[\[[^\]]*\]\]|\[\([^)]*\)\]|\[\/[^\]]*\/\]|\[\/[^\]]*\\\]|>[^\]]*\]|\{\{[^}]*\}\}|\{[^}]*\}|\([^)]*\)|\[[^\]]*\])/g;
  const cleanSource = stripStudioStyles(source);
  const seen = new Set();

  for (const rawLine of cleanSource.split(/\r?\n/)) {
    for (const statement of mermaidStatements(rawLine)) {
      if (MERMAID_DIRECTIVE_RE.test(statement)) continue;
      let match;
      nodePattern.lastIndex = 0;
      while ((match = nodePattern.exec(statement)) !== null) {
        const token = match[1];
        if (seen.has(token)) continue;
        seen.add(token);
        const bracketed = match[2];
        let inner;
        if (bracketed.startsWith("[/") && bracketed.endsWith("/]")) inner = bracketed.slice(2, -2);
        else if (bracketed.startsWith("[/") && bracketed.endsWith("\\]")) inner = bracketed.slice(2, -2);
        else if (bracketed.startsWith("[(") && bracketed.endsWith(")]")) inner = bracketed.slice(2, -2);
        else if (bracketed.startsWith(">") && bracketed.endsWith("]")) inner = bracketed.slice(1, -1);
        else inner = bracketed.slice(1, -1).replace(/^[\{\[\(]+|[\}\]\)]+$/g, "").trim();
        // Mermaid quoted node text `A["text"]` displays without the quotes.
        const quoted = inner.match(/^"([\s\S]*)"$/);
        if (quoted) inner = quoted[1];
        const rawText = decodeMermaidEntities(inner);
        const label = rawText.replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();
        const shape = getShapeTypeFromToken(bracketed);
        nodes.push({ token, label: label || token, rawText, shape });
      }
    }
  }
  return nodes;
}

function migrationParseEdges(source) {
  const edges = [];
  const pairCounts = new Map();
  const cleanSource = stripStudioStyles(source);

  cleanSource.split(/\r?\n/).forEach(rawLine => {
    mermaidStatements(rawLine).forEach(statement => {
      if (MERMAID_DIRECTIVE_RE.test(statement)) return;
      parseEdgeTokensFromStatement(statement).forEach(edge => {
        const pairKey = `${edge.source}->${edge.target}`;
        const count = pairCounts.get(pairKey) || 0;
        pairCounts.set(pairKey, count + 1);
        const legacyId = `conn-${edge.source}-${edge.target}-${count}`;
        // Arrow style is normalized on migration (the app only ever authors "-->" going
        // forward; non-standard arrows never reach here — the §2.4 gate keeps them legacy).
        edges.push({ source: edge.source, target: edge.target, label: edge.label, arrowType: "-->", legacyId });
      });
    });
  });

  return edges;
}

function migrationParsePhases(source) {
  const clean = stripStudioStyles(source);
  const stack = [];
  const phases = [];
  let flattened = false;
  const shapeDeclRe = /\b([A-Za-z0-9_][\w-]*)\s*(?:\(\[|\(\(|\[\[|\{\{|\{|\(|\[|>)/g;

  for (const rawLine of clean.split(/\r?\n/)) {
    for (const statement of mermaidStatements(rawLine)) {
      if (/^subgraph\b/i.test(statement)) {
        const rest = statement.replace(/^subgraph\s*/i, "").trim();
        const bracketMatch = rest.match(/\[\s*"([^"]*)"\s*\]/) || rest.match(/\[\s*([^\]]*)\s*\]/);
        let title = bracketMatch ? bracketMatch[1].trim() : rest;
        if (!title) {
          const idMatch = rest.match(/^([A-Za-z0-9_][\w-]*)/);
          title = idMatch ? idMatch[1] : "Phase";
        }
        const depth = stack.length + 1;
        // `declared` holds explicit member declarations (shaped or bare-name lines);
        // `used` holds nodes referenced by edges written inside the block. Mermaid
        // treats ALL of these as subgraph members — capturing only line-leading shaped
        // declarations would silently drop membership for the other styles.
        const entry = { title, declared: [], used: [] };
        // Only single-level subgraphs become phases (PRODUCT_CONTRACT.md §2.4). Anything
        // nested deeper is flattened into its outer phase, with a one-time visible notice.
        if (depth > 1) flattened = true;
        stack.push(entry);
        if (depth === 1) phases.push(entry);
        continue;
      }
      if (/^end\b/i.test(statement)) { stack.pop(); continue; }
      if (/^(?:classDef|class|style|linkStyle|direction|click|flowchart|graph)\b/i.test(statement)) continue;
      if (!stack.length) continue;
      const bucket = stack[0];
      shapeDeclRe.lastIndex = 0;
      let m;
      while ((m = shapeDeclRe.exec(statement)) !== null) bucket.declared.push(m[1]);
      const bare = statement.match(/^([A-Za-z0-9_][\w-]*)$/);
      if (bare) bucket.declared.push(bare[1]);
      parseEdgeTokensFromStatement(statement).forEach(edge => {
        bucket.used.push(edge.source, edge.target);
      });
    }
  }
  return { phases, flattened };
}

// Parses the `%% MERMAID STUDIO STYLES %%` marker block this app's own export
// writes, so node colors (classDef/class) and connection widths (linkStyle)
// round-trip through .mmd instead of silently vanishing (PRODUCT_CONTRACT.md §2.4
// lists in-marker style directives as supported-for-conversion).
function parseStudioStylesBlock(source) {
  const result = { classDefs: new Map(), classAssignments: new Map(), linkWidths: new Map() };
  const text = String(source || "");
  const start = text.indexOf(STYLE_START);
  const end = text.indexOf(STYLE_END);
  if (start === -1 || end === -1 || end < start) return result;
  const block = text.slice(start + STYLE_START.length, end);
  for (const rawLine of block.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/;$/, "");
    let m;
    if ((m = line.match(/^classDef\s+([\w-]+)\s+(.+)$/))) {
      const style = {};
      m[2].split(",").forEach(pair => {
        const idx = pair.indexOf(":");
        if (idx < 0) return;
        const key = pair.slice(0, idx).trim();
        const value = pair.slice(idx + 1).trim();
        if (key === "fill") style.fill = value;
        else if (key === "stroke") style.border = value;
        else if (key === "color") style.text = value;
      });
      result.classDefs.set(m[1], style);
    } else if ((m = line.match(/^class\s+([\w,\s-]+?)\s+([\w-]+)$/))) {
      m[1].split(",").map(part => part.trim()).filter(Boolean)
        .forEach(token => result.classAssignments.set(token, m[2]));
    } else if ((m = line.match(/^linkStyle\s+(\d+)\s+(.+)$/))) {
      const widthMatch = m[2].match(/stroke-width\s*:\s*([\d.]+)px/);
      if (widthMatch) result.linkWidths.set(Number(m[1]), Number(widthMatch[1]));
    }
  }
  return result;
}

function migrationParseDirection(source) {
  const match = String(source || "").match(/\b(?:flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i);
  return match ? match[1].toUpperCase() : "TD";
}

// Strips bracketed node-shape bodies and `|edge labels|` from a line so what remains
// is just bare identifiers, arrows, and keywords — used below to look for constructs
// (like a bare `&` chaining two node references) without tripping on label text.
const BRACKETED_OR_LABEL_RE = /\[\[[^\]]*\]\]|\{\{[^}]*\}\}|\(\[[^\]]*\]\)|\(\([^)]*\)\)|\{[^}]*\}|\([^)]*\)|\[[^\]]*\]|>[^\]]*\]|\[\/[^\]\\]*\/\]|\[\\[^\]\\]*\\\]|\|[^|]*\|/g;

// The 7 shape tokens PRODUCT_CONTRACT.md §1/§2.4 recognize as supported-for-conversion.
// The generic bracket/paren alternatives carry negative lookaheads so tokens that are
// really UNSUPPORTED shapes can never sneak through as "known": `\[(?![\(\/\\])` rejects
// cylinder `[(text)]`, parallelogram `[/text/]` / `[\text\]`, and both trapezoid variants
// (all of which the plain `\[[^\]]*\]` rectangle pattern would otherwise happily match),
// and `(?!\()` on the circle/rounded alternatives rejects mis-captured prefixes of the
// double-circle token `(((text)))`.
const KNOWN_SHAPE_TOKEN_RE = /^(?:\(\[[^\]]*\]\)|\(\((?!\()[^)]*\)\)|\[\[[^\]]*\]\]|\[\([^)]*\)\]|\[\/[^\]]*\/\]|\[\/[^\]]*\\\]|>[^\]]*\]|\{\{[^}]*\}\}|\{[^}]*\}|\((?!\()[^)]*\)|\[(?![\[\(\/\\])[^\]]*\])$/;

// Broader shape-token scanner: matches the 7 known shapes PLUS the common Mermaid
// shapes this app does not model (asymmetric `>text]`, parallelogram `[/text/]` /
// `[\text\]`, trapezoids `[/text\]` / `[\text/]`, cylinder `[(text)]`, double-circle
// `(((text)))`) so unrecognized ones can be flagged instead of silently mis-shaped or
// dropped. ORDER MATTERS: the more-specific alternatives (double-circle before circle,
// cylinder/parallelogram/trapezoid before plain rectangle) must come FIRST, otherwise
// the generic patterns would win the alternation and capture a wrong or partial token.
const ANY_SHAPE_TOKEN_RE = /\b[A-Za-z0-9_](?:[\w-]*\w)?\s*(\(\(\([^)]*\)\)\)|\(\[[^\]]*\]\)|\(\([^)]*\)\)|\[\[[^\]]*\]\]|\[\([^)]*\)\]|\[\/[^\]]*\/\]|\[\\[^\]]*\\\]|\[\/[^\]]*\\\]|\[\\[^\]]*\/\]|\{\{[^}]*\}\}|\{[^}]*\}|\([^)]*\)|>[^\]]*\]|\[[^\]]*\])/g;

// Arrow tokens this app's migration recognizes at all (mirrors MERMAID_EDGE_SPLIT_RE),
// scanned globally so every arrow in a chained statement is checked. Bidirectional
// arrows (`<-->` and friends) come first so they match whole instead of as `<--`.
const ANY_ARROW_TOKEN_RE = /(<--+>|<==+>|<-\.->|--+>|==+>|-\.->|---+|--o|o--o|--x|x--x|<--+|<==+|<-\.-)/g;

// Scans raw Mermaid text for constructs outside the PRODUCT_CONTRACT.md §2.4
// supported-for-conversion subset: flat flowchart nodes using the 7 known shape
// tokens, standard `A --> B` (or reversed `A <-- B`) two-node edges with an optional
// label, single-level subgraph/end blocks, and classDef/class/style/linkStyle inside
// the STUDIO STYLES markers. Returns the list of human-readable reasons found (empty
// = fully within the supported subset). This is a strict gate — finding ANY
// unsupported construct means the whole file stays in legacy mode rather than being
// partially converted (nodes/edges silently dropped or mis-shaped).
function detectUnsupportedMermaidConstructs(source) {
  const reasons = new Set();
  const cleanSource = stripStudioStyles(String(source || ""));

  for (const rawLine of cleanSource.split(/\r?\n/)) {
    for (const rawStatement of mermaidStatements(rawLine)) {
      if (/^(?:direction|flowchart|graph)\b/i.test(rawStatement)) continue;
      if (/^subgraph\b/i.test(rawStatement) || /^end\b/i.test(rawStatement)) continue;
      // Style directives are only supported INSIDE the STUDIO STYLES markers (which
      // stripStudioStyles removed above); anywhere else they cannot convert.
      if (/^(?:classDef|class|style|linkStyle)\b/i.test(rawStatement)) {
        reasons.add("classDef/class/style/linkStyle directives outside the Mermaid Studio style markers");
        continue;
      }
      // Interaction directives have no Studio representation at all.
      if (/^click\b/i.test(rawStatement)) {
        reasons.add("interaction directives (`click …`)");
        continue;
      }
      const statement = normalizeDashLabels(rawStatement);

      // Multi-target/multi-source edges (`A & B --> C`, `A --> B & C`): a bare `&`
      // joining two node references outside of any shape/edge-label text.
      const withoutLabels = statement.replace(BRACKETED_OR_LABEL_RE, " ");
      if (/[A-Za-z0-9_][\w-]*\s*&\s*[A-Za-z0-9_][\w-]*/.test(withoutLabels)) {
        reasons.add("multi-target/multi-source edges (e.g. `A & B --> C`)");
      }

      // Unrecognized node shape tokens (anything beyond the 7 supported shapes).
      ANY_SHAPE_TOKEN_RE.lastIndex = 0;
      let shapeMatch;
      while ((shapeMatch = ANY_SHAPE_TOKEN_RE.exec(statement)) !== null) {
        if (!KNOWN_SHAPE_TOKEN_RE.test(shapeMatch[1])) {
          reasons.add("unrecognized node shape tokens");
        }
      }

      // Arrow/link types beyond the standard two-node `-->` (or reversed `<--`)
      // edge — EVERY arrow in the statement is checked, not just the first, so a
      // chained statement can't smuggle a non-standard arrow past the gate.
      ANY_ARROW_TOKEN_RE.lastIndex = 0;
      let arrowMatch;
      while ((arrowMatch = ANY_ARROW_TOKEN_RE.exec(statement)) !== null) {
        const token = arrowMatch[0];
        const isStandard = /^-+>$/.test(token) || /^<-+$/.test(token);
        if (!isStandard) reasons.add("non-standard arrow/link types (only `-->` edges convert)");
      }
    }
  }

  return Array.from(reasons);
}

// One-time conversion: current-shape {source, positions, nodeStyles, badges, linkSettings}
// (no schemaVersion) -> versioned Studio Document with opaque IDs. Also used to import
// raw Mermaid (.mmd/.mermaid/.txt) files, treating the whole file as `source`.
function migrateLegacyDataToDoc(legacy) {
  const source = typeof legacy.source === "string" ? legacy.source : "";
  const doc = emptyStudioDocument();
  doc.id = legacy.id || doc.id;
  doc.title = legacy.title || "Untitled Diagram";
  doc.fontFamily = legacy.fontFamily || "Inter";
  doc.fontSize = Number(legacy.fontSize) || 16;
  doc.direction = migrationParseDirection(source);

  // Strict gate (PRODUCT_CONTRACT.md §2.4): anything outside the supported-for-
  // conversion subset keeps the WHOLE file in legacy/text-only mode — never a
  // best-effort merge that silently drops or mangles the unsupported part.
  const unsupported = detectUnsupportedMermaidConstructs(source);
  if (unsupported.length) {
    doc.legacyMode = true;
    doc.legacySource = source;
    doc.conversionNotice =
      `This diagram uses Mermaid features outside the Studio-editable subset (${unsupported.join("; ")}) ` +
      `and was kept in legacy/text-only mode — nothing was converted, dropped, or altered. ` +
      `Edit it via the Code Editor (Advanced Mermaid), or simplify it to the supported subset to convert.`;
    doc.updatedAt = Date.now();
    return doc;
  }

  const legacyPositions = legacy.positions && typeof legacy.positions === "object" ? legacy.positions : {};
  const legacyNodeStyles = legacy.nodeStyles && typeof legacy.nodeStyles === "object" ? legacy.nodeStyles : {};
  const legacyBadges = legacy.badges && typeof legacy.badges === "object" ? legacy.badges : {};
  const legacyLinkSettings = legacy.linkSettings && typeof legacy.linkSettings === "object" ? legacy.linkSettings : {};
  const styleBlock = parseStudioStylesBlock(source);

  const { phases: phaseBlocks, flattened } = migrationParsePhases(source);
  // Membership: explicit declarations (shaped or bare-name statements inside the
  // block) claim a node ahead of mere edge references written inside a block, so a
  // cross-subgraph edge can't steal a node from the subgraph that declares it.
  // Within each class, the first claim wins.
  const declaredPhase = new Map();
  const usedPhase = new Map();
  phaseBlocks.forEach((block, index) => {
    const phaseId = mintId(doc, "phase");
    doc.phases.push({ id: phaseId, title: block.title, sequence: index + 1 });
    block.declared.forEach(token => { if (!declaredPhase.has(token)) declaredPhase.set(token, phaseId); });
    block.used.forEach(token => { if (!usedPhase.has(token)) usedPhase.set(token, phaseId); });
  });
  const tokenToPhaseId = token => declaredPhase.get(token) || usedPhase.get(token) || null;

  const nodes = migrationParseNodes(source);
  const tokenToStepId = new Map();
  nodes.forEach((node, index) => {
    const stepId = mintId(doc, "step");
    tokenToStepId.set(node.token, stepId);
    const step = {
      id: stepId,
      label: node.label,
      shape: node.shape,
      sequence: index + 1,
      phaseId: tokenToPhaseId(node.token)
    };
    // Preserve exact original line-break formatting (e.g. hand-placed <br>) so migrating
    // an already-shipped diagram never silently reflows its labels. Cleared on next edit.
    if (node.rawText && node.rawText !== node.label) step.rawText = node.rawText;
    doc.steps.push(step);

    if (legacyPositions[node.token]) doc.overrides.positions[stepId] = { ...legacyPositions[node.token] };
    // Node colors written by this app's own .mmd export (classDef/class inside the
    // STUDIO STYLES markers) round-trip back into nodeStyles; a legacy JSON's own
    // nodeStyles entry for the same token still wins below.
    const className = styleBlock.classAssignments.get(node.token);
    if (className) {
      const style = styleBlock.classDefs.get(className);
      if (style && style.fill && style.border && style.text) doc.nodeStyles[stepId] = { ...style };
    }
    if (legacyNodeStyles[node.token]) doc.nodeStyles[stepId] = { ...legacyNodeStyles[node.token] };
    if (legacyBadges[node.token]) doc.badges[stepId] = legacyBadges[node.token];
  });

  const edges = migrationParseEdges(source);
  edges.forEach((edge, index) => {
    const sourceId = tokenToStepId.get(edge.source);
    const targetId = tokenToStepId.get(edge.target);
    if (!sourceId || !targetId) return; // dangling reference in malformed source; skip rather than crash
    const connId = mintId(doc, "connection");
    const conn = { id: connId, sourceId, targetId, label: edge.label, arrowType: "-->", routing: defaultConnectionRouting() };
    doc.connections.push(conn);
    // linkStyle widths inside the STUDIO STYLES markers round-trip too (the export
    // writes them by edge index in this same order).
    const widthPx = styleBlock.linkWidths.get(index);
    const width = widthPx === 4 ? "thick" : widthPx === 1 ? "thin" : null;
    if (width) conn.routing.width = width;
    const settings = legacyLinkSettings[edge.legacyId];
    if (settings) {
      if (settings.route) conn.routing.mode = settings.route;
      if (settings.width) conn.routing.width = settings.width;
      if (Number.isFinite(Number(settings.bendOffset))) doc.overrides.routes[connId] = { bendOffset: Number(settings.bendOffset) };
    }
  });

  doc.substeps = []; // never inferred from Mermaid (PRODUCT_CONTRACT.md §2.4)

  const meaningfulStatements = stripStudioStyles(source)
    .split(/\r?\n/)
    .flatMap(mermaidStatements)
    .filter(statement => !/^(?:flowchart|graph)\b/i.test(statement));

  // Safety net against a silently-empty "conversion": if the text plainly contains
  // content but nothing convertible was found, keep it byte-identical in legacy mode
  // (rendered via mermaid.render, editable as text) instead of replacing the live
  // diagram with a blank document behind a success toast.
  if (!doc.steps.length && meaningfulStatements.length) {
    const legacyDoc = emptyStudioDocument();
    legacyDoc.id = doc.id;
    legacyDoc.title = doc.title;
    legacyDoc.fontFamily = doc.fontFamily;
    legacyDoc.fontSize = doc.fontSize;
    legacyDoc.direction = doc.direction;
    legacyDoc.legacyMode = true;
    legacyDoc.legacySource = source;
    legacyDoc.conversionNotice =
      "No Studio-convertible steps were found in this text, so it was kept in legacy/text-only mode — " +
      "nothing was converted, dropped, or altered. Edit it via the Code Editor (Advanced Mermaid).";
    legacyDoc.updatedAt = Date.now();
    return legacyDoc;
  }

  // Phases must be contiguous blocks of the reading order (the whole editing model
  // maintains that invariant); interleaved declarations in the source are regrouped.
  normalizePhaseContiguity(doc);

  // Comments and %%{init}%% directives have no Studio representation. They convert
  // away — but never silently (PRODUCT_CONTRACT.md §2.4 "no silent partial conversion").
  const droppedCommentCount = stripStudioStyles(source)
    .split(/\r?\n/)
    .filter(line => /^\s*%%/.test(line))
    .length;

  const noticeParts = [];
  if (flattened) noticeParts.push("Nested subgraphs in the source were flattened into their outer phase during import.");
  if (droppedCommentCount) {
    noticeParts.push(`${droppedCommentCount} Mermaid comment/directive line${droppedCommentCount === 1 ? " was" : "s were"} not carried into the Studio diagram (comments and %%{init}%% directives have no Studio equivalent).`);
  }
  doc.conversionNotice = noticeParts.length ? noticeParts.join(" ") : null;
  doc.updatedAt = Date.now();
  return ensureNativeDocumentDefaults(doc);
}

// PRODUCT_CONTRACT.md §1 defines a phase as a non-overlapping group, and every
// structural edit path keeps each phase's members a contiguous block of the global
// reading order. Imported/loaded documents whose sequences interleave phases are
// regrouped here: each phase's members become one contiguous block anchored at the
// phase's first member, preserving relative order everywhere. Returns true when
// any sequence changed.
function normalizePhaseContiguity(doc) {
  if (!Array.isArray(doc.steps) || !doc.steps.length) return false;
  const ordered = [...doc.steps].sort((a, b) => a.sequence - b.sequence);
  const emittedPhases = new Set();
  const result = [];
  ordered.forEach(step => {
    const phaseId = step.phaseId || null;
    if (!phaseId) {
      result.push(step);
      return;
    }
    if (emittedPhases.has(phaseId)) return;
    emittedPhases.add(phaseId);
    ordered.forEach(other => { if ((other.phaseId || null) === phaseId) result.push(other); });
  });
  let changed = false;
  result.forEach((step, index) => {
    if (step.sequence !== index + 1) changed = true;
    step.sequence = index + 1;
  });
  // Phase sequence follows first-member order; memberless phases keep their
  // relative order after the populated ones (mirrors renumberPhases()).
  if (Array.isArray(doc.phases) && doc.phases.length) {
    const seen = [];
    result.forEach(step => {
      if (step.phaseId && !seen.includes(step.phaseId)) seen.push(step.phaseId);
    });
    [...doc.phases].sort((a, b) => a.sequence - b.sequence).forEach(phase => {
      if (!seen.includes(phase.id)) seen.push(phase.id);
    });
    doc.phases.forEach(phase => {
      const next = seen.indexOf(phase.id) + 1;
      if (phase.sequence !== next) changed = true;
      phase.sequence = next;
    });
  }
  return changed;
}

// Structural validation gate for anything claiming to already be a versioned document
// (a save, a library entry, or an opened .json file). Malformed or future-versioned
// documents are rejected here rather than partially merged over live state.
function validateDoc(doc) {
  if (!doc || typeof doc !== "object") return { valid: false, error: "not an object" };
  if (doc.schemaVersion !== SCHEMA_VERSION) return { valid: false, error: `unsupported schemaVersion ${doc.schemaVersion}` };
  if (!Array.isArray(doc.phases) || !Array.isArray(doc.steps) || !Array.isArray(doc.connections) || !Array.isArray(doc.substeps)) {
    return { valid: false, error: "missing phases/steps/substeps/connections arrays" };
  }
  const allIds = new Set();
  const claimId = id => {
    if (allIds.has(id)) return false;
    allIds.add(id);
    return true;
  };
  const stepIds = new Set();
  for (const step of doc.steps) {
    if (!step || typeof step.id !== "string" || typeof step.label !== "string" || typeof step.sequence !== "number") {
      return { valid: false, error: "malformed step record" };
    }
    if (step.shape != null && !NATIVE_SHAPE_IDS.has(step.shape)) {
      return { valid: false, error: `unknown node shape "${step.shape}"` };
    }
    if (!claimId(step.id)) return { valid: false, error: `duplicate id "${step.id}"` };
    stepIds.add(step.id);
  }
  // Substep records are validated as strictly as steps: PRODUCT_CONTRACT.md §2.2
  // fences substeps to exactly one level under a main step, and the render/layout
  // paths dereference parentId unguarded — accepting garbage here is what used to
  // let one hostile file crash the app mid-open and brick every later boot.
  for (const sub of doc.substeps) {
    if (!sub || typeof sub !== "object" || typeof sub.id !== "string" || typeof sub.label !== "string") {
      return { valid: false, error: "malformed substep record" };
    }
    if (typeof sub.parentId !== "string" || !stepIds.has(sub.parentId)) {
      return { valid: false, error: `substep "${sub.id}" must have a main step as its parent (one level of nesting only)` };
    }
    if (sub.shape != null && !NATIVE_SHAPE_IDS.has(sub.shape)) {
      return { valid: false, error: `unknown substep shape "${sub.shape}"` };
    }
    if (!claimId(sub.id)) return { valid: false, error: `duplicate id "${sub.id}"` };
  }
  const phaseIds = new Set();
  for (const phase of doc.phases) {
    if (!phase || typeof phase.id !== "string" || typeof phase.title !== "string" || typeof phase.sequence !== "number") {
      return { valid: false, error: "malformed phase record" };
    }
    if (!claimId(phase.id)) return { valid: false, error: `duplicate id "${phase.id}"` };
    phaseIds.add(phase.id);
  }
  for (const step of doc.steps) {
    if (step.phaseId != null && !phaseIds.has(step.phaseId)) {
      return { valid: false, error: "step references unknown phaseId" };
    }
  }
  for (const conn of doc.connections) {
    if (!conn || typeof conn.id !== "string" || !stepIds.has(conn.sourceId) || !stepIds.has(conn.targetId)) {
      return { valid: false, error: "malformed or dangling connection record" };
    }
    if (conn.routing != null && (typeof conn.routing !== "object" || Array.isArray(conn.routing))) {
      return { valid: false, error: `connection "${conn.id}" has malformed routing metadata` };
    }
    if (!claimId(conn.id)) return { valid: false, error: `duplicate id "${conn.id}"` };
  }
  // `typeof null === "object"`, so every map is checked for null explicitly — a
  // null positions/routes/nodeStyles/badges map would throw at first Object.keys().
  if (typeof doc.overrides !== "object" || doc.overrides === null) return { valid: false, error: "missing overrides" };
  if (!doc.overrides.positions || typeof doc.overrides.positions !== "object" || Array.isArray(doc.overrides.positions)
    || !doc.overrides.routes || typeof doc.overrides.routes !== "object" || Array.isArray(doc.overrides.routes)) {
    return { valid: false, error: "malformed overrides (positions/routes must be objects)" };
  }
  if (!doc.nodeStyles || typeof doc.nodeStyles !== "object" || Array.isArray(doc.nodeStyles)
    || !doc.badges || typeof doc.badges !== "object" || Array.isArray(doc.badges)) {
    return { valid: false, error: "malformed nodeStyles/badges" };
  }
  // Briefing stops are validated as strictly as structure: Present mode and the
  // briefing export dereference stop.view unguarded, and a NaN/zero-size view rect
  // would produce a non-finite camera transform.
  if (typeof doc.presentation !== "object" || doc.presentation === null || Array.isArray(doc.presentation)
    || !Array.isArray(doc.presentation.stops)) {
    return { valid: false, error: "malformed presentation block (stops must be an array)" };
  }
  for (const stop of doc.presentation.stops) {
    if (!stop || typeof stop !== "object" || typeof stop.id !== "string" || typeof stop.title !== "string") {
      return { valid: false, error: "malformed presentation stop record" };
    }
    const view = stop.view;
    if (!view || typeof view !== "object"
      || !Number.isFinite(view.x) || !Number.isFinite(view.y)
      || !Number.isFinite(view.width) || !Number.isFinite(view.height)
      || view.width <= 0 || view.height <= 0) {
      return { valid: false, error: `presentation stop "${stop.id}" has a malformed view rectangle` };
    }
    if (!claimId(stop.id)) return { valid: false, error: `duplicate id "${stop.id}"` };
  }
  return { valid: true };
}

// Repairs meta.nextIds against the ids actually present in the document, so a file
// with a missing or stale counter can never make mintId() hand out an id that
// already exists (opaque ids are "generated once and never reused", §2.3).
function repairNextIds(doc) {
  const maxOrdinal = (prefix, ids) => {
    const re = new RegExp(`^${prefix}_(\\d+)$`);
    return ids.reduce((max, id) => {
      const m = typeof id === "string" ? id.match(re) : null;
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
  };
  const stepLikeIds = [
    ...(Array.isArray(doc.steps) ? doc.steps.map(s => s && s.id) : []),
    ...(Array.isArray(doc.substeps) ? doc.substeps.map(s => s && s.id) : [])
  ];
  const phaseIdList = Array.isArray(doc.phases) ? doc.phases.map(p => p && p.id) : [];
  const connIdList = Array.isArray(doc.connections) ? doc.connections.map(c => c && c.id) : [];
  const stopIdList = Array.isArray(doc.presentation?.stops) ? doc.presentation.stops.map(s => s && s.id) : [];
  doc.meta = doc.meta && typeof doc.meta === "object" ? doc.meta : {};
  const current = doc.meta.nextIds && typeof doc.meta.nextIds === "object" ? doc.meta.nextIds : {};
  doc.meta.nextIds = {
    step: Math.max(Number(current.step) || 1, maxOrdinal("nd", stepLikeIds) + 1),
    phase: Math.max(Number(current.phase) || 1, maxOrdinal("ph", phaseIdList) + 1),
    connection: Math.max(Number(current.connection) || 1, maxOrdinal("cn", connIdList) + 1),
    stop: Math.max(Number(current.stop) || 1, maxOrdinal("vs", stopIdList) + 1)
  };
  return doc;
}

// Single entry point for turning "any JSON someone handed us" into a validated Studio
// Document: already-versioned data is validated as-is; unversioned {source,...} data is
// migrated; anything else (malformed, partially migrated, or a future schemaVersion) is
// rejected with a clear message and never mutates whatever diagram is currently loaded.
function coerceToStudioDocument(raw) {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "The file is empty or is not a recognized diagram." };
  }
  if (typeof raw.schemaVersion === "number") {
    if (raw.schemaVersion > SCHEMA_VERSION) {
      return {
        ok: false,
        error: `This diagram was saved by a newer version of Mermaid Studio (schema v${raw.schemaVersion}); this app supports up to v${SCHEMA_VERSION}.`
      };
    }
    if (raw.schemaVersion < SCHEMA_VERSION) {
      return { ok: false, error: `Unrecognized diagram schema v${raw.schemaVersion}.` };
    }
    const normalized = ensureNativeDocumentDefaults(deepCopy(raw));
    const check = validateDoc(normalized);
    if (!check.valid) {
      return { ok: false, error: `Diagram file is malformed or partially migrated (${check.error}).` };
    }
    const doc = repairNextIds(normalized);
    // Loaded documents are held to the same "phases are contiguous blocks" invariant
    // every editing path maintains; interleaved sequences are regrouped on load so
    // phase outlines can never enclose another phase's members.
    normalizePhaseContiguity(doc);
    return { ok: true, doc };
  }
  if (typeof raw.source === "string") {
    try {
      const doc = migrateLegacyDataToDoc(raw);
      const check = validateDoc(doc);
      if (!check.valid) {
        return { ok: false, error: `Could not convert this diagram (${check.error}).` };
      }
      return { ok: true, doc, migratedFromLegacy: true };
    } catch {
      return { ok: false, error: "Could not convert this diagram to the current format." };
    }
  }
  return { ok: false, error: "This file doesn't look like a Mermaid Studio diagram or Mermaid source." };
}

// Non-wrapping bracket tokenizer used only when generating Mermaid text FROM the document
// (see generateMermaidSource). It never re-flows text — a step's stored label/rawText
// already carries its intended line breaks — and it entity-escapes delimiter characters
// (`]`, `|`, `(` …) so a label can never terminate its own shape token: the generated
// text stays valid Mermaid AND re-imports through this app's own parser losslessly.
function rawShapeToken(shape, label) {
  const text = encodeMermaidLabel(label);
  const tokens = {
    rectangle: `[${text}]`,
    rounded: `(${text})`,
    stadium: `([${text}])`,
    subroutine: `[[${text}]]`,
    diamond: `{${text}}`,
    circle: `((${text}))`,
    hexagon: `{{${text}}}`,
    parallelogram: `[/${text}/]`,
    cylinder: `[(${text})]`,
    trapezoid: `[/${text}\\]`,
    callout: `>${text}]`
  };
  // Document, multi-document, and cloud are Studio-native SVG shapes. Mermaid's
  // classic bracket grammar has no portable equivalent across supported Mermaid
  // versions, so its compatibility projection uses a rectangle and the export
  // confirmation names the shape loss explicitly.
  return tokens[shape] || tokens.rectangle;
}

function stepGenerationText(step) {
  if (typeof step.rawText === "string" && step.rawText.length) return step.rawText;
  return autoWrapText(step.label);
}

// The one-way, disposable rendering bridge: Mermaid text generated fresh from the Studio
// Document on every change, fed to mermaid.render(), and never parsed back as authoritative.
function generateMermaidSource(doc) {
  // Legacy/text-only mode: render the original source byte-identical rather than
  // regenerating from an (intentionally empty) structural model.
  if (doc.legacyMode) return typeof doc.legacySource === "string" ? doc.legacySource : "";

  const dir = doc.direction || "TD";
  const lines = [`flowchart ${dir}`];

  const stepsSorted = [...doc.steps].sort((a, b) => a.sequence - b.sequence);
  const phasesSorted = [...doc.phases].sort((a, b) => a.sequence - b.sequence);
  const stepsByPhase = new Map();
  const ungrouped = [];
  stepsSorted.forEach(step => {
    if (step.phaseId) {
      if (!stepsByPhase.has(step.phaseId)) stepsByPhase.set(step.phaseId, []);
      stepsByPhase.get(step.phaseId).push(step);
    } else {
      ungrouped.push(step);
    }
  });

  // Substeps have no Mermaid equivalent (PRODUCT_CONTRACT.md §2.4): the projection
  // flattens them into ordinary nodes inside their parent's phase, in local order,
  // connected by real chain edges (emitted AFTER the authored connections below so
  // authored connections keep their linkStyle indices). Grouping semantics are lost
  // in this text form BY DESIGN — the Advanced Mermaid UI disclosure names exactly
  // this loss before any apply/export action.
  const substepsByParentForGen = new Map();
  (doc.substeps || []).forEach(sub => {
    if (!sub || typeof sub.id !== "string" || typeof sub.parentId !== "string") return;
    if (!substepsByParentForGen.has(sub.parentId)) substepsByParentForGen.set(sub.parentId, []);
    substepsByParentForGen.get(sub.parentId).push(sub);
  });
  substepsByParentForGen.forEach(list => list.sort((a, b) => (a.order || 0) - (b.order || 0)));

  const emitStepAndSubsteps = (step, indent) => {
    lines.push(`${indent}${step.id}${rawShapeToken(step.shape, stepGenerationText(step))}`);
    (substepsByParentForGen.get(step.id) || []).forEach(sub => {
      lines.push(`${indent}${sub.id}${rawShapeToken(sub.shape, stepGenerationText(sub))}`);
    });
  };

  phasesSorted.forEach(phase => {
    const safeTitle = String(phase.title || "").replace(/"/g, "'");
    lines.push(`  subgraph ${phase.id}["${safeTitle}"]`);
    (stepsByPhase.get(phase.id) || []).forEach(step => emitStepAndSubsteps(step, "    "));
    lines.push(`  end`);
  });

  ungrouped.forEach(step => emitStepAndSubsteps(step, "  "));

  lines.push("");
  doc.connections.forEach(conn => {
    // Edge labels are entity-escaped like node labels: a `|` in the label text
    // would otherwise terminate the label token and corrupt (or drop) the edge.
    const labelSeg = conn.label ? `|${encodeMermaidLabel(conn.label)}| ` : " ";
    lines.push(`  ${conn.sourceId} ${conn.arrowType || "-->"}${labelSeg}${conn.targetId}`);
  });

  // Flattened substep chain edges (parent → first substep → next…), derived from
  // parentId + order, appended after all authored connection lines.
  stepsSorted.forEach(step => {
    const subs = substepsByParentForGen.get(step.id) || [];
    if (!subs.length) return;
    const chain = [step.id, ...subs.map(sub => sub.id)];
    for (let i = 0; i < chain.length - 1; i++) {
      lines.push(`  ${chain[i]} --> ${chain[i + 1]}`);
    }
  });

  let base = lines.join("\n").replace(/\n{3,}/g, "\n\n");

  const styleLines = [];
  const stepIdSet = new Set([
    ...doc.steps.map(s => s.id),
    ...(doc.substeps || []).map(s => s.id)
  ]);
  Object.entries(doc.nodeStyles || {}).forEach(([id, style]) => {
    if (!style || !stepIdSet.has(id)) return;
    const className = safeClassName(id);
    styleLines.push(`classDef ${className} fill:${style.fill},stroke:${style.border},color:${style.text},stroke-width:2px;`);
    styleLines.push(`class ${id} ${className};`);
  });
  doc.connections.forEach((conn, index) => {
    const settings = conn.routing || {};
    if (settings.width && settings.width !== "normal") {
      const widthPx = settings.width === "thick" ? 4 : settings.width === "thin" ? 1 : 2;
      styleLines.push(`linkStyle ${index} stroke-width:${widthPx}px;`);
    }
  });

  if (styleLines.length) {
    base = `${base}\n${STYLE_START}\n${styleLines.join("\n")}\n${STYLE_END}`;
  }

  return base;
}

function documentFromPreset(preset, options = {}) {
  if (preset?.document) {
    const doc = ensureNativeDocumentDefaults(deepCopy(preset.document));
    doc.id = options.id || doc.id || `diag-${Date.now()}`;
    doc.title = options.title || preset.title || doc.title || "Untitled Diagram";
    doc.fontFamily = options.fontFamily || doc.fontFamily || "Inter";
    doc.fontSize = Number(options.fontSize || doc.fontSize || 16);
    doc.updatedAt = Date.now();
    return doc;
  }
  return migrateLegacyDataToDoc({
    id: options.id || `diag-${Date.now()}`,
    title: options.title || preset?.title || "Untitled Diagram",
    source: preset?.source || PRESETS.blank.source,
    fontFamily: options.fontFamily || "Inter",
    fontSize: Number(options.fontSize || 16),
    positions: {},
    nodeStyles: deepCopy(preset?.nodeStyles || {}),
    badges: deepCopy(preset?.badges || {}),
    linkSettings: {}
  });
}

const DEFAULT_DOC = documentFromPreset(PRESETS["product-change-request-process"]);
const CAPITAL_PROJECT_DOC = documentFromPreset(PRESETS["capital-project-approval-process"]);
const BUNDLED_LIBRARY_DOCS = [DEFAULT_DOC, CAPITAL_PROJECT_DOC];
const LEGACY_BUNDLED_TITLES = new Set([
  "Change Request Process — End-to-End Change Lifecycle",
  "Product Change Request Process — Change Lifecycle Thread"
]);

function refreshBundledDisplayTitle(doc) {
  if (doc?.id === DEFAULT_DOC.id && LEGACY_BUNDLED_TITLES.has(doc.title)) {
    doc.title = DEFAULT_DOC.title;
  }
  return doc;
}

const FONT_FAMILIES = {
  "Inter": '"Inter Variable", "Inter", sans-serif',
  "IBM Plex Sans": '"IBM Plex Sans Variable", "IBM Plex Sans", sans-serif',
  "Source Sans 3": '"Source Sans 3 Variable", "Source Sans 3", sans-serif'
};

const PALETTES = [
  { name: "Complete", role: "success", fill: "#ECFDF5", border: "#10B981", text: "#064E3B" },
  { name: "In progress", role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  { name: "Blocked", role: "danger", fill: "#FEF2F2", border: "#EF4444", text: "#7F1D1D" },
  { name: "Not started", role: "muted", fill: "#F1F5F9", border: "#94A3B8", text: "#334155" },
  { name: "Decision", role: "primary", fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
  { name: "Information", role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" },
  { name: "Milestone", role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  { name: "Primary", role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" }
];

const SHAPES = [
  { id: "rectangle", label: "Rectangle", sample: "Step" },
  { id: "rounded", label: "Rounded", sample: "Step" },
  { id: "stadium", label: "Stadium", sample: "Start" },
  { id: "subroutine", label: "Subroutine", sample: "Task" },
  { id: "diamond", label: "Decision", sample: "?" },
  { id: "circle", label: "Circle", sample: "•" },
  { id: "hexagon", label: "Hexagon", sample: "Prep" },
  { id: "parallelogram", label: "Input / Output", sample: "Data" },
  { id: "cylinder", label: "Database", sample: "Store" },
  { id: "document", label: "Document", sample: "Report" },
  { id: "multidocument", label: "File Package", sample: "Files" },
  { id: "cloud", label: "External System", sample: "API" },
  { id: "trapezoid", label: "Manual Operation", sample: "Human" },
  { id: "callout", label: "Callout", sample: "Note" }
];

const HIGHLIGHTS = [
  { id: "critical", label: "CRITICAL", glyph: "⚡", accent: "glow" },
  { id: "approved", label: "APPROVED", glyph: "✓", accent: "double" },
  { id: "fix-needed", label: "FIX NEEDED", glyph: "⚠", accent: "elevated" },
  { id: "loop", label: "LOOP", glyph: "↺", accent: "double" },
  { id: "star", label: "Star", glyph: "★" },
  { id: "warning", label: "Warning", glyph: "▲" },
  { id: "check", label: "Check", glyph: "✓" },
  { id: "stop", label: "Stop", glyph: "!" },
  { id: "none", label: "None", glyph: "×" }
];

const els = {
  appShell: document.querySelector("#app-shell"),
  workspace: document.querySelector("#workspace"),
  canvasWrapper: document.querySelector("#diagram-canvas-wrapper"),
  canvas: document.querySelector("#diagram-canvas"),
  rendering: document.querySelector("#rendering-state"),
  errorBanner: document.querySelector("#error-banner"),
  errorMessage: document.querySelector("#error-message"),

  title: document.querySelector("#diagram-title"),
  librarySelect: document.querySelector("#diagram-library-select"),
  presetSelector: document.querySelector("#preset-selector"),
  topbarNewBtn: document.querySelector("#topbar-new-btn"),
  openFileBtn: document.querySelector("#open-file-btn"),
  saveFileBtn: document.querySelector("#save-file-btn"),
  exportMermaidBtn: document.querySelector("#export-mermaid-btn"),
  aiStudioBtn: document.querySelector("#ai-studio-btn"),
  workspaceOpenBtn: document.querySelector("#workspace-open-btn"),
  workspaceSaveBtn: document.querySelector("#workspace-save-btn"),
  importFileInput: document.querySelector("#import-file-input"),
  saveState: document.querySelector("#save-state"),
  stats: document.querySelector("#diagram-stats"),
  layoutState: document.querySelector("#layout-state"),

  paletteGrid: document.querySelector("#palette-grid"),
  shapeGrid: document.querySelector("#shape-grid"),
  highlightGrid: document.querySelector("#highlight-grid"),
  colorMenu: document.querySelector("#color-menu"),
  shapeMenu: document.querySelector("#shape-menu"),
  customFill: document.querySelector("#custom-fill"),
  customBorder: document.querySelector("#custom-border"),
  customText: document.querySelector("#custom-text"),
  customFillPicker: document.querySelector("#custom-fill-picker"),
  customBorderPicker: document.querySelector("#custom-border-picker"),
  customTextPicker: document.querySelector("#custom-text-picker"),
  applyCustom: document.querySelector("#apply-custom-color"),
  activeColorChip: document.querySelector("#active-color-chip"),
  fontFamily: document.querySelector("#font-family"),
  fontSize: document.querySelector("#font-size"),
  undo: document.querySelector("#undo-button"),
  redo: document.querySelector("#redo-button"),
  resetLayout: document.querySelector("#reset-layout"),
  fixSpacing: document.querySelector("#fix-spacing"),
  zoomFit: document.querySelector("#zoom-fit"),
  exportPng: document.querySelector("#export-png"),
  exportSvg: document.querySelector("#export-svg"),
  printPdf: document.querySelector("#print-pdf"),
  restore: document.querySelector("#new-example"),
  canvasTip: document.querySelector("#canvas-tip"),
  toastStack: document.querySelector("#toast-stack"),
  srAnnouncer: document.querySelector("#sr-announcer"),

  // Arrangement menu (Smart Snake / Vertical / Horizontal / Freeform)
  arrangeMenu: document.querySelector("#arrange-menu"),
  arrangeSummary: document.querySelector("#arrange-summary"),
  arrangeLabel: document.querySelector("#arrange-label"),
  arrangeOptions: document.querySelector("#arrange-options"),
  toggleMaximizeCanvasBtn: document.querySelector("#toggle-maximize-canvas-btn"),
  maxCanvasLabel: document.querySelector("#max-canvas-label"),

  // Zoom Floating Controls
  zoomInBtn: document.querySelector("#zoom-in-btn"),
  zoomOutBtn: document.querySelector("#zoom-out-btn"),
  zoomResetBtn: document.querySelector("#zoom-reset-btn"),
  zoomFitCanvasBtn: document.querySelector("#zoom-fit-canvas-btn"),

  // Visual Builder Elements
  tabVisualBtn: document.querySelector("#tab-visual-btn"),
  tabCodeBtn: document.querySelector("#tab-code-btn"),
  visualView: document.querySelector("#visual-builder-view"),
  codeView: document.querySelector("#code-editor-view"),
  quickAddBtn: document.querySelector("#quick-add-btn"),

  vbAddLabel: document.querySelector("#vb-add-label"),
  vbShapePicker: document.querySelector("#vb-shape-picker"),
  vbColorPicker: document.querySelector("#vb-color-picker"),
  vbAddPhaseSelect: document.querySelector("#vb-add-phase"),
  vbConnectFrom: document.querySelector("#vb-connect-from"),
  vbEdgeText: document.querySelector("#vb-edge-text"),
  vbAddNodeBtn: document.querySelector("#vb-add-node-btn"),
  vbNewPhaseName: document.querySelector("#vb-new-phase-name"),
  vbAddPhaseBtn: document.querySelector("#vb-add-phase-btn"),

  // Present / briefing stops
  presentBtn: document.querySelector("#present-btn"),
  vbNewStopName: document.querySelector("#vb-new-stop-name"),
  vbCaptureStopBtn: document.querySelector("#vb-capture-stop-btn"),
  vbStopsList: document.querySelector("#vb-stops-list"),
  vbPresentBtn: document.querySelector("#vb-present-btn"),
  vbExportBriefingBtn: document.querySelector("#vb-export-briefing-btn"),
  presentHud: document.querySelector("#present-hud"),
  presentPrevBtn: document.querySelector("#present-prev-btn"),
  presentNextBtn: document.querySelector("#present-next-btn"),
  presentExitBtn: document.querySelector("#present-exit-btn"),
  presentStopTitle: document.querySelector("#present-stop-title"),
  presentCounter: document.querySelector("#present-counter"),

  inspector: document.querySelector("#vb-inspector"),
  inspectorActiveContent: document.querySelector("#inspector-active-content"),
  inspectorEmptyContent: document.querySelector("#inspector-empty-content"),
  inspectorTitle: document.querySelector("#inspector-title"),
  inspectorSubtitle: document.querySelector("#inspector-subtitle"),
  inspectorLabel: document.querySelector("#inspector-label"),
  inspectorShapePicker: document.querySelector("#inspector-shape-picker"),
  inspectorColorPicker: document.querySelector("#inspector-color-picker"),
  inspectorBadgePicker: document.querySelector("#inspector-badge-picker"),
  inspectorPhaseField: document.querySelector("#inspector-phase-field"),
  inspectorPhaseSelect: document.querySelector("#inspector-phase-select"),
  inspectorConnectionsField: document.querySelector("#inspector-connections-field"),
  inspectorConnectionsList: document.querySelector("#inspector-connections-list"),
  inspectorAddConnField: document.querySelector("#inspector-add-conn-field"),
  inspectorTargetSelect: document.querySelector("#inspector-target-select"),
  inspectorTargetLabel: document.querySelector("#inspector-target-label"),
  inspectorAddConnBtn: document.querySelector("#inspector-add-conn-btn"),
  inspectorMoveEarlierBtn: document.querySelector("#inspector-move-earlier-btn"),
  inspectorMoveLaterBtn: document.querySelector("#inspector-move-later-btn"),
  inspectorAddNextBtn: document.querySelector("#inspector-add-next-btn"),
  inspectorAddSubstepBtn: document.querySelector("#inspector-add-substep-btn"),
  inspectorPromoteBtn: document.querySelector("#inspector-promote-btn"),
  inspectorDeleteBtn: document.querySelector("#inspector-delete-btn"),
  applyMermaidBtn: document.querySelector("#apply-mermaid-btn"),

  inspectorLinkContent: document.querySelector("#inspector-link-content"),
  inspectorLinkLabel: document.querySelector("#inspector-link-label"),
  inspectorLinkRoutePicker: document.querySelector("#inspector-link-route-picker"),
  inspectorLinkWidthPicker: document.querySelector("#inspector-link-width-picker"),
  inspectorLinkReverseBtn: document.querySelector("#inspector-link-reverse-btn"),
  inspectorLinkDeleteBtn: document.querySelector("#inspector-link-delete-btn"),

  vbStepCount: document.querySelector("#vb-step-count"),
  vbStepsList: document.querySelector("#vb-steps-list"),

  floatingToolbar: document.querySelector("#canvas-floating-toolbar"),
  cftEditBtn: document.querySelector("#cft-edit-btn"),
  cftNextBtn: document.querySelector("#cft-next-btn"),
  cftColorBtn: document.querySelector("#cft-color-btn"),
  cftShapeBtn: document.querySelector("#cft-shape-btn"),
  cftDeleteBtn: document.querySelector("#cft-delete-btn"),

  // Dialogs
  newDiagramDialog: document.querySelector("#new-diagram-dialog"),
  newDiagramForm: document.querySelector("#new-diagram-form"),
  newDialogTitle: document.querySelector("#new-dialog-title"),
  newDialogTemplate: document.querySelector("#new-dialog-template"),
  newDialogCancelBtn: document.querySelector("#new-dialog-cancel-btn"),
  closeNewDialogX: document.querySelector("#close-new-dialog-x"),

  // First-run guide
  welcomeScreen: document.querySelector("#welcome-screen"),
  welcomePrompt: document.querySelector("#welcome-prompt"),
  welcomeCreateBtn: document.querySelector("#welcome-create-btn"),
  welcomeTemplateBtn: document.querySelector("#welcome-template-btn"),
  welcomeEditorBtn: document.querySelector("#welcome-editor-btn"),
  welcomeOpenFileBtn: document.querySelector("#welcome-open-file-btn"),
  welcomeAiState: document.querySelector("#welcome-ai-state"),
  welcomeSourceButton: document.querySelector("#welcome-source-button"),
  welcomeSourceInput: document.querySelector("#welcome-source-input"),
  welcomeSourceState: document.querySelector("#welcome-source-state"),

  aiDialog: document.querySelector("#ai-studio-dialog"),
  aiModelState: document.querySelector("#ai-model-state"),
  aiPrompt: document.querySelector("#ai-prompt"),
  aiMode: document.querySelector("#ai-mode"),
  aiReference: document.querySelector("#ai-reference"),
  aiGenerationState: document.querySelector("#ai-generation-state"),
  aiJsonOutput: document.querySelector("#ai-json-output"),
  aiWarningList: document.querySelector("#ai-warning-list"),
  aiGenerateBtn: document.querySelector("#ai-generate-btn"),
  aiImportBtn: document.querySelector("#ai-import-btn"),
  aiCloseBtn: document.querySelector("#ai-close-btn"),
  aiCloseX: document.querySelector("#ai-close-x"),
  aiSourceButton: document.querySelector("#ai-source-button"),
  aiSourceInput: document.querySelector("#ai-source-input"),
  aiSourceRemove: document.querySelector("#ai-source-remove"),
  aiSourceState: document.querySelector("#ai-source-state"),
  aiSourcePreview: document.querySelector("#ai-source-preview"),
  aiSourcePreviewText: document.querySelector("#ai-source-preview-text"),

  workspaceDialog: document.querySelector("#workspace-dialog"),
  workspaceFileList: document.querySelector("#workspace-file-list"),
  workspaceCurrentPath: document.querySelector("#workspace-current-path"),
  workspaceRefreshBtn: document.querySelector("#workspace-refresh-btn"),
  workspaceCloseBtn: document.querySelector("#workspace-close-btn"),
  workspaceCloseX: document.querySelector("#workspace-close-x"),

  editDialog: document.querySelector("#edit-node-dialog"),
  editForm: document.querySelector("#edit-node-form"),
  dialogLabel: document.querySelector("#dialog-node-label"),
  dialogShapePicker: document.querySelector("#dialog-shape-picker"),
  dialogColorPicker: document.querySelector("#dialog-color-picker"),
  dialogCancelBtn: document.querySelector("#dialog-cancel-btn"),
  closeDialogX: document.querySelector("#close-dialog-x")
};

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

function autoWrapText(text, maxLen = 22) {
  if (!text || text.includes("<br>") || text.includes("\n")) return text;
  const words = text.split(" ");
  if (words.length <= 1 || text.length <= maxLen) return text;

  let lines = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxLen) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.join("<br>");
}

function loadLibrary() {
  let list = [];
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    list = Array.isArray(parsed) ? parsed : [];
  } catch {}
  // Both completed example processes are durable bundled documents, so they
  // remain visible in My Diagrams even when this browser has other work saved.
  for (const bundled of [...BUNDLED_LIBRARY_DOCS].reverse()) {
    const existing = list.find(item => item?.id === bundled.id);
    if (!existing) list.unshift(deepCopy(bundled));
    else refreshBundledDisplayTitle(existing);
  }
  return list;
}

function saveLibrary(list) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(list));
  } catch {}
}

// Tracks why the boot-time load fell back to the bundled example, so the UI can surface a
// clear, non-silent message once the app has finished initializing (see bottom of file).
let bootWarning = null;

function loadSavedDoc() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    const requestedPresetKey = new URLSearchParams(window.location.search).get("diagram");
    const requestedPreset = requestedPresetKey ? PRESETS[requestedPresetKey] : null;
    if (requestedPreset?.document) {
      // A direct launcher opens the finished document, while preserving edits that
      // were already saved under that same document ID.
      const requestedId = requestedPreset.document.id;
      if (raw) {
        const saved = coerceToStudioDocument(raw);
        if (saved.ok && saved.doc.id === requestedId) return refreshBundledDisplayTitle(saved.doc);
      }
      return documentFromPreset(requestedPreset);
    }
    if (!raw) return deepCopy(DEFAULT_DOC);
    const result = coerceToStudioDocument(raw);
    if (!result.ok) {
      bootWarning = `Your saved diagram could not be loaded (${result.error}) Restored the bundled example instead.`;
      return deepCopy(DEFAULT_DOC);
    }
    return refreshBundledDisplayTitle(result.doc);
  } catch {
    bootWarning = "Your saved diagram data was corrupted. Restored the bundled example instead.";
    return deepCopy(DEFAULT_DOC);
  }
}

const app = {
  doc: loadSavedDoc(),
  selected: new Set(),
  selectedLink: null,
  nodeLabels: {},
  renderSerial: 0,
  lastGoodSvg: "",
  history: [],
  historyIndex: -1,
  suppressEditorUpdate: false,
  // True while the Code Editor holds hand-typed Mermaid text that differs from the
  // document's generated projection. While set, the canvas shows a mermaid.render
  // preview of that text (the import/legacy path); any structural edit regenerates
  // the projection and returns the canvas to the native Studio scene.
  sourceDirty: false,
  renderTimer: null,
  historyTimer: null,
  saveTimer: null,
  currentSvg: null,
  // Precomputed Smart Snake connection polylines (Map<connectionId, route>) from the
  // last renderStudioScene() pass; null when the current SVG is a mermaid-rendered
  // legacy/preview scene or the active arrangement has no precomputed routes.
  layoutRoutes: null,
  editor: null,
  activeShape: "rectangle",
  activeColor: "Primary",
  dialogNodeId: null,
  isMaximized: false,
  zoomScale: 1.0,
  panX: 0,
  panY: 0,
  localServer: false,
  localAiReady: false,
  localModel: null,
  workspacePath: null,
  workspaceDiagrams: [],
  aiOutline: null,
  aiSource: null,
  aiProgressTimer: null,
  sourceFileAccept: "",
  maxSourceFileBytes: 30 * 1024 * 1024,
  // Signature of the last screen-reader-announced selection state, so the
  // aria-live region only speaks on genuine selection changes (not on every
  // re-render that passes through updateSelectionUi).
  lastSelectionSignature: ""
};

app.id = app.doc.id;
app.title = app.doc.title;
app.fontFamily = app.doc.fontFamily;
app.fontSize = app.doc.fontSize;
app.source = generateMermaidSource(app.doc);

// The versioned Studio Document is the thing that actually gets stored/migrated/undo-
// redo'd/round-tripped. `app.source` (Mermaid text) is a disposable rendering projection
// of it and is never included here as authoritative content.
function normalizedSnapshot() {
  return ensureNativeDocumentDefaults({
    ...deepCopy(app.doc),
    schemaVersion: SCHEMA_VERSION,
    id: app.id || app.doc.id || `diag-${Date.now()}`,
    title: app.title,
    fontFamily: app.fontFamily,
    fontSize: Number(app.fontSize),
    updatedAt: Date.now()
  });
}

function snapshotKey(snapshot) {
  return JSON.stringify(snapshot);
}

function updateLibraryEntry() {
  const snapshot = normalizedSnapshot();
  const list = loadLibrary();
  const idx = list.findIndex(item => item.id === snapshot.id);
  if (idx >= 0) {
    list[idx] = snapshot;
  } else {
    list.unshift(snapshot);
  }
  saveLibrary(list);
  renderLibraryDropdown();
}

function renderLibraryDropdown() {
  const list = loadLibrary();
  els.librarySelect.innerHTML = "";
  if (!list.length) {
    const opt = document.createElement("option");
    opt.value = app.id || "current";
    opt.textContent = app.title || "Current Diagram";
    els.librarySelect.appendChild(opt);
    return;
  }
  list.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.title || "Untitled Diagram";
    if (item.id === app.id) opt.selected = true;
    els.librarySelect.appendChild(opt);
  });
}

function pushHistory() {
  if (app.historyTimer) {
    clearTimeout(app.historyTimer);
    app.historyTimer = null;
  }
  const snapshot = normalizedSnapshot();
  const current = app.history[app.historyIndex];
  if (current && snapshotKey(current) === snapshotKey(snapshot)) return;
  app.history.splice(app.historyIndex + 1);
  app.history.push(snapshot);
  if (app.history.length > 120) app.history.shift();
  app.historyIndex = app.history.length - 1;
  updateHistoryButtons();
}

function scheduleHistory(delay = 440) {
  clearTimeout(app.historyTimer);
  app.historyTimer = setTimeout(pushHistory, delay);
}

function commitPendingHistory() {
  if (!app.historyTimer) return;
  clearTimeout(app.historyTimer);
  app.historyTimer = null;
  pushHistory();
}

function updateHistoryButtons() {
  els.undo.disabled = app.historyIndex <= 0;
  els.redo.disabled = app.historyIndex >= app.history.length - 1;
}

// Restores a versioned Studio Document snapshot (from undo/redo history, the library, a
// preset, or an opened file) as the live document, then regenerates the Mermaid rendering
// projection from it. Callers must pass an already-validated/migrated document — this
// function does not accept legacy {source,...} shapes.
function restoreSnapshot(snapshot) {
  const doc = ensureNativeDocumentDefaults(deepCopy(snapshot));
  app.doc = doc;
  app.id = doc.id || app.id || `diag-${Date.now()}`;
  app.title = doc.title;
  app.fontFamily = doc.fontFamily;
  app.fontSize = Number(doc.fontSize);
  app.selected.clear();
  app.selectedLink = null;
  syncControlsFromState();
  syncSourceFromDoc();
  renderDiagram();
  scheduleSave();
  updateSelectionUi();
  updateVisualBuilderUi();
  updateArrangementUi();
}

function undo() {
  commitPendingHistory();
  if (app.historyIndex <= 0) return;
  app.historyIndex -= 1;
  restoreSnapshot(app.history[app.historyIndex]);
  updateHistoryButtons();
  toast("Undid the last change");
}

function redo() {
  commitPendingHistory();
  if (app.historyIndex >= app.history.length - 1) return;
  app.historyIndex += 1;
  restoreSnapshot(app.history[app.historyIndex]);
  updateHistoryButtons();
  toast("Redid the last change");
}

function scheduleSave() {
  clearTimeout(app.saveTimer);
  els.saveState.querySelector("span:last-child").textContent = "Saving…";
  els.saveState.querySelector(".save-dot").style.background = "#f1bb57";
  app.saveTimer = setTimeout(() => {
    try {
      const snap = normalizedSnapshot();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
      updateLibraryEntry();
      els.saveState.querySelector("span:last-child").textContent = "Saved locally";
      els.saveState.querySelector(".save-dot").style.background = "#67d8ad";
    } catch {
      els.saveState.querySelector("span:last-child").textContent = "Open file stays usable";
      els.saveState.querySelector(".save-dot").style.background = "#f1bb57";
    }
  }, 220);
}

function toast(message, tone = "") {
  const item = document.createElement("div");
  item.className = `toast ${tone}`.trim();
  item.textContent = message;
  els.toastStack.appendChild(item);
  setTimeout(() => item.remove(), 2600);
}

function canUseLocalWorkspace() {
  return window.location.protocol === "http:"
    && ["127.0.0.1", "localhost"].includes(window.location.hostname);
}

async function studioApi(route, options = {}) {
  const response = await fetch(route, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.ok === false) throw new Error(body.error || `Workspace returned HTTP ${response.status}`);
  return body;
}

function updateWorkspacePath(path = null) {
  app.workspacePath = path || null;
  if (els.workspaceCurrentPath) {
    els.workspaceCurrentPath.textContent = app.workspacePath
      ? `Current file: diagrams/${app.workspacePath}`
      : "Current diagram is not linked to a workspace file.";
  }
  if (els.workspaceSaveBtn) {
    els.workspaceSaveBtn.title = app.workspacePath
      ? `Update diagrams/${app.workspacePath}`
      : "Save this diagram directly into the diagrams folder";
  }
}

function refreshAiReferenceOptions() {
  if (!els.aiReference) return;
  const selected = els.aiReference.value;
  els.aiReference.innerHTML = "";
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "No reference diagram";
  els.aiReference.appendChild(none);
  app.workspaceDiagrams.filter(item => !item.invalid).forEach(item => {
    const option = document.createElement("option");
    option.value = item.path;
    option.textContent = item.title;
    els.aiReference.appendChild(option);
  });
  if (app.workspaceDiagrams.some(item => item.path === selected && !item.invalid)) {
    els.aiReference.value = selected;
  }
}

function renderWorkspaceFiles() {
  if (!els.workspaceFileList) return;
  els.workspaceFileList.innerHTML = "";
  if (!app.workspaceDiagrams.length) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "No saved diagrams yet. Use “Save to Folder” to create the first one.";
    els.workspaceFileList.appendChild(empty);
    return;
  }
  app.workspaceDiagrams.forEach(item => {
    const row = document.createElement("div");
    row.className = `workspace-file-row${item.invalid ? " invalid" : ""}`;
    const copy = document.createElement("div");
    copy.className = "workspace-file-copy";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const detail = document.createElement("small");
    detail.textContent = item.invalid
      ? `${item.path} · ${item.error || "Invalid Studio document"}`
      : `${item.path} · ${item.steps} steps · ${item.connections} connections`;
    copy.append(title, detail);
    const open = document.createElement("button");
    open.type = "button";
    open.className = item.invalid ? "tool-button" : "primary";
    open.textContent = item.invalid ? "Unavailable" : "Open";
    open.disabled = Boolean(item.invalid);
    if (!item.invalid) open.addEventListener("click", () => openWorkspaceDiagram(item.path));
    row.append(copy, open);
    els.workspaceFileList.appendChild(row);
  });
}

async function refreshWorkspaceFiles() {
  if (!app.localServer) return;
  const result = await studioApi("/api/diagrams");
  app.workspaceDiagrams = result.diagrams || [];
  renderWorkspaceFiles();
  refreshAiReferenceOptions();
}

async function refreshLocalWorkspaceStatus() {
  if (!canUseLocalWorkspace()) {
    els.welcomeAiState.textContent = "Standalone mode: start a regular diagram or open a saved file.";
    els.welcomeAiState.className = "welcome-ai-state unavailable";
    els.welcomeCreateBtn.textContent = "Start a regular diagram";
    renderAiSourceState();
    return;
  }
  try {
    const status = await studioApi("/api/status");
    app.localServer = true;
    app.localAiReady = Boolean(status.modelReady);
    app.localModel = status.model || null;
    app.sourceFileAccept = status.sourceFileAccept || app.sourceFileAccept;
    app.maxSourceFileBytes = Number(status.maxSourceFileBytes || app.maxSourceFileBytes);
    [els.welcomeSourceInput, els.aiSourceInput].forEach(input => {
      if (input && app.sourceFileAccept) input.accept = app.sourceFileAccept;
    });
    renderAiSourceState(app.aiSource ? "attached" : "idle");
    [els.aiStudioBtn, els.workspaceOpenBtn, els.workspaceSaveBtn].forEach(control => {
      if (control) control.hidden = false;
    });
    if (app.localAiReady) {
      els.welcomeAiState.textContent = `Local AI ready · ${status.model} · ${status.diagramCount} workspace diagram${status.diagramCount === 1 ? "" : "s"}`;
      els.welcomeAiState.className = "welcome-ai-state ready";
      els.welcomeCreateBtn.textContent = "Generate diagram JSON";
      els.aiModelState.textContent = `${status.model} is running locally`;
      els.aiGenerateBtn.disabled = false;
    } else {
      els.welcomeAiState.textContent = `Workspace ready, but ${status.model} is not available in Ollama.`;
      els.welcomeAiState.className = "welcome-ai-state unavailable";
      els.welcomeCreateBtn.textContent = "Start a regular diagram";
      els.aiModelState.textContent = `${status.model} is not available`;
      els.aiGenerateBtn.disabled = true;
    }
    await refreshWorkspaceFiles();
  } catch (error) {
    app.localServer = false;
    app.localAiReady = false;
    els.welcomeAiState.textContent = "Local workspace is unavailable. The standalone editor still works.";
    els.welcomeAiState.className = "welcome-ai-state unavailable";
    els.welcomeCreateBtn.textContent = "Start a regular diagram";
    renderAiSourceState();
  }
}

async function openWorkspaceDiagram(relativePath) {
  try {
    const result = await studioApi(`/api/diagram?path=${encodeURIComponent(relativePath)}`);
    const converted = coerceToStudioDocument(result.document);
    if (!converted.ok) throw new Error(converted.error);
    commitPendingHistory();
    restoreSnapshot(converted.doc);
    pushHistory();
    updateWorkspacePath(result.path);
    els.workspaceDialog.close();
    closeWelcome();
    toast(`Opened diagrams/${result.path}`, "good");
  } catch (error) {
    toast(`Could not open workspace diagram: ${error.message}`, "bad");
  }
}

async function saveCurrentToWorkspace() {
  if (!app.localServer) return toast("Start Mermaid Studio with the launcher to save into the diagrams folder.", "bad");
  try {
    commitPendingHistory();
    const result = await studioApi("/api/diagrams/save", {
      method: "POST",
      body: JSON.stringify({
        path: app.workspacePath,
        document: normalizedSnapshot()
      })
    });
    updateWorkspacePath(result.path);
    await refreshWorkspaceFiles();
    toast(`Saved diagrams/${result.path}`, "good");
  } catch (error) {
    toast(`Could not save to the workspace: ${error.message}`, "bad");
  }
}

async function loadReferenceDocument(relativePath) {
  if (!relativePath) return null;
  const result = await studioApi(`/api/diagram?path=${encodeURIComponent(relativePath)}`);
  return result.document;
}

function formatFileSize(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function renderAiSourceState(mode = "idle", message = "") {
  const welcomeRow = els.welcomeSourceState?.closest(".welcome-source-row");
  const aiPanel = els.aiSourceState?.closest(".ai-source-panel");
  if (welcomeRow) welcomeRow.className = `welcome-source-row${mode !== "idle" ? ` ${mode}` : ""}`;
  if (aiPanel) aiPanel.className = `ai-source-panel${mode !== "idle" ? ` ${mode}` : ""}`;

  if (mode === "working" || mode === "bad") {
    if (els.welcomeSourceState) els.welcomeSourceState.textContent = message;
    if (els.aiSourceState) els.aiSourceState.textContent = message;
    if (els.welcomeSourceButton) els.welcomeSourceButton.disabled = mode === "working" || !app.localServer;
    if (els.aiSourceButton) els.aiSourceButton.disabled = mode === "working" || !app.localServer;
    return;
  }

  if (app.aiSource) {
    const source = app.aiSource;
    const warning = source.warnings?.length ? ` · ${source.warnings.join(" ")}` : "";
    const detail = `${source.name} · ${source.kind} · ${formatFileSize(source.bytes)} · ${Number(source.characters || 0).toLocaleString()} characters${source.truncated ? " · limited to local context" : ""}${warning}`;
    if (els.welcomeSourceState) els.welcomeSourceState.textContent = detail;
    if (els.aiSourceState) els.aiSourceState.textContent = detail;
    if (els.welcomeSourceButton) els.welcomeSourceButton.textContent = "📎 Replace source file";
    if (els.aiSourceButton) els.aiSourceButton.textContent = "📎 Replace file";
    if (els.aiSourceRemove) els.aiSourceRemove.hidden = false;
    if (els.aiSourcePreview) els.aiSourcePreview.hidden = false;
    if (els.aiSourcePreviewText) {
      const previewLimit = 12000;
      els.aiSourcePreviewText.textContent = source.text.length > previewLimit
        ? `${source.text.slice(0, previewLimit)}\n\n…preview shortened; all extracted text will be sent to Gemma.`
        : source.text;
    }
  } else {
    if (els.welcomeSourceState) {
      els.welcomeSourceState.textContent = "Word, PowerPoint, Excel, PDF, text, and OpenDocument files · up to 30 MB";
    }
    if (els.aiSourceState) {
      els.aiSourceState.textContent = "Attach Word, PowerPoint, Excel, PDF, text, or OpenDocument material for Gemma to analyze locally.";
    }
    if (els.welcomeSourceButton) els.welcomeSourceButton.textContent = "📎 Attach source file";
    if (els.aiSourceButton) els.aiSourceButton.textContent = "📎 Attach file";
    if (els.aiSourceRemove) els.aiSourceRemove.hidden = true;
    if (els.aiSourcePreview) {
      els.aiSourcePreview.hidden = true;
      els.aiSourcePreview.open = false;
    }
    if (els.aiSourcePreviewText) els.aiSourcePreviewText.textContent = "";
  }
  if (els.welcomeSourceButton) els.welcomeSourceButton.disabled = !app.localServer;
  if (els.aiSourceButton) els.aiSourceButton.disabled = !app.localServer;
}

function fileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The selected file could not be read"));
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

async function attachAiSourceFile(file) {
  if (!file) return;
  if (!app.localServer) {
    renderAiSourceState("bad", "Start Mermaid Studio with its launcher before attaching a source file.");
    return;
  }
  if (file.size > app.maxSourceFileBytes) {
    renderAiSourceState("bad", `“${file.name}” is ${formatFileSize(file.size)}. Source files are limited to ${formatFileSize(app.maxSourceFileBytes)}.`);
    return;
  }

  const previous = app.aiSource;
  renderAiSourceState("working", `Reading “${file.name}” locally…`);
  try {
    const dataBase64 = await fileAsBase64(file);
    const result = await studioApi("/api/ai/extract", {
      method: "POST",
      body: JSON.stringify({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataBase64
      })
    });
    app.aiSource = result.source;
    renderAiSourceState("attached");
    els.aiGenerationState.className = "ai-generation-state good";
    els.aiGenerationState.textContent = `Source ready · ${result.source.name} · ${Number(result.source.characters || 0).toLocaleString()} extracted characters`;
  } catch (error) {
    app.aiSource = previous;
    renderAiSourceState("bad", `Could not read “${file.name}”: ${error.message}`);
    els.aiGenerationState.className = "ai-generation-state bad";
    els.aiGenerationState.textContent = `Source extraction failed: ${error.message}`;
  } finally {
    if (els.welcomeSourceInput) els.welcomeSourceInput.value = "";
    if (els.aiSourceInput) els.aiSourceInput.value = "";
  }
}

function removeAiSource() {
  app.aiSource = null;
  renderAiSourceState();
  els.aiGenerationState.className = "ai-generation-state";
  els.aiGenerationState.textContent = "The model produces JSON first — phases, steps, substeps, and connections. Review or edit it, then import it into the renderer.";
}

function openAiAssistant(prompt = "") {
  if (!app.localServer || !app.localAiReady) {
    toast("The local AI is not ready. Start Mermaid Studio with the launcher and make sure Ollama is running.", "bad");
    return;
  }
  if (prompt) els.aiPrompt.value = prompt;
  renderAiSourceState(app.aiSource ? "attached" : "idle");
  els.aiDialog.showModal();
  els.aiPrompt.focus();
}

/* Poll the server's generation progress while a request is in flight so a
   multi-pass read of a long document narrates itself ("Reading section 3 of
   4…") instead of sitting on one frozen message. */
function startAiProgressPolling() {
  stopAiProgressPolling();
  app.aiProgressTimer = window.setInterval(async () => {
    try {
      const status = await studioApi("/api/ai/progress");
      const progress = status.progress;
      if (!progress || progress.done || !progress.message) return;
      els.aiGenerationState.className = "ai-generation-state working";
      els.aiGenerationState.textContent = `${progress.message} · ${app.localModel}`;
    } catch {
      /* Progress is cosmetic — never let polling break a generation. */
    }
  }, 1500);
}

function stopAiProgressPolling() {
  if (app.aiProgressTimer) {
    window.clearInterval(app.aiProgressTimer);
    app.aiProgressTimer = null;
  }
}

function describeOutline(outline, stats) {
  const nodes = stats?.nodes ?? outline.nodes.length;
  const substeps = stats?.substeps ?? outline.nodes.reduce((sum, node) => sum + (node.substeps?.length || 0), 0);
  const phases = stats?.phases ?? (outline.phases?.length || 0);
  const edges = stats?.edges ?? outline.edges.length;
  const parts = [`${nodes} steps`];
  if (substeps) parts.push(`${substeps} substeps`);
  if (phases) parts.push(`${phases} phases`);
  parts.push(`${edges} connections`);
  return parts.join(" · ");
}

async function generateAiJson() {
  const prompt = els.aiPrompt.value.trim();
  if (!prompt && !app.aiSource) {
    els.aiGenerationState.className = "ai-generation-state bad";
    els.aiGenerationState.textContent = "Describe the diagram or attach a source file first.";
    els.aiPrompt.focus();
    return;
  }
  els.aiGenerateBtn.disabled = true;
  els.aiImportBtn.disabled = true;
  els.aiGenerationState.className = "ai-generation-state working";
  els.aiGenerationState.textContent = app.aiSource
    ? `Reading ${app.aiSource.name} and planning locally with ${app.localModel}…`
    : `Thinking locally with ${app.localModel}…`;
  els.aiWarningList.hidden = true;
  startAiProgressPolling();
  try {
    const referenceDocument = await loadReferenceDocument(els.aiReference.value);
    const result = await studioApi("/api/ai/generate", {
      method: "POST",
      body: JSON.stringify({
        prompt,
        currentDocument: els.aiMode.value === "revise" ? normalizedSnapshot() : null,
        referenceDocument,
        sourceDocument: app.aiSource
      })
    });
    app.aiOutline = result.outline;
    els.aiJsonOutput.value = JSON.stringify(result.outline, null, 2);
    els.aiImportBtn.disabled = false;
    const seconds = Math.max(0.1, Number(result.timing?.totalMs || 0) / 1000).toFixed(1);
    const sections = Number(result.sections || 0);
    els.aiGenerationState.className = "ai-generation-state good";
    els.aiGenerationState.textContent = `JSON ready · ${describeOutline(result.outline, result.stats)}${app.aiSource ? ` · from ${app.aiSource.name}` : ""}${sections > 1 ? ` · read in ${sections} sections` : ""} · ${seconds}s`;
    if (result.warnings?.length) {
      els.aiWarningList.hidden = false;
      els.aiWarningList.textContent = result.warnings.join(" ");
    }
  } catch (error) {
    app.aiOutline = null;
    els.aiGenerationState.className = "ai-generation-state bad";
    els.aiGenerationState.textContent = `Generation failed: ${error.message}`;
  } finally {
    stopAiProgressPolling();
    els.aiGenerateBtn.disabled = !app.localAiReady;
  }
}

function documentFromAiOutline(outline, reviseCurrent = false) {
  if (!outline || !Array.isArray(outline.nodes) || outline.nodes.length < 2 || !Array.isArray(outline.edges)) {
    throw new Error("AI JSON needs at least two nodes and an edges array");
  }
  const base = reviseCurrent ? normalizedSnapshot() : null;
  const doc = emptyStudioDocument();
  doc.id = reviseCurrent ? base.id : `diag-${Date.now()}`;
  doc.title = String(outline.title || "AI Generated Diagram").trim().slice(0, 90) || "AI Generated Diagram";
  doc.fontFamily = base?.fontFamily || app.fontFamily || "Inter";
  doc.fontSize = Number(base?.fontSize || app.fontSize || 16);
  doc.layoutMode = "smart-snake";
  doc.layout.algorithm = "smart-snake";

  const shapeByKind = {
    start: "stadium",
    process: "rectangle",
    decision: "diamond",
    document: "document",
    system: "cloud",
    end: "stadium"
  };
  const paletteByKind = {
    start: PALETTES.find(item => item.name === "Information"),
    process: PALETTES.find(item => item.name === "Primary"),
    decision: PALETTES.find(item => item.name === "Decision"),
    document: PALETTES.find(item => item.name === "Milestone"),
    system: PALETTES.find(item => item.name === "Not started"),
    end: PALETTES.find(item => item.name === "Complete")
  };

  /* Phases: first-class outline members (v2). Older flat outlines simply
     have none. Declared order becomes phase sequence. */
  const phaseIdByKey = new Map();
  if (Array.isArray(outline.phases)) {
    outline.phases.slice(0, 12).forEach((phase, index) => {
      const key = String(phase?.key || "");
      const title = String(phase?.title || key || `Phase ${index + 1}`).replace(/\s+/g, " ").trim().slice(0, 80);
      if (!key || phaseIdByKey.has(key)) return;
      const id = mintId(doc, "phase");
      phaseIdByKey.set(key, id);
      doc.phases.push({ id, title: title || `Phase ${index + 1}`, sequence: index + 1 });
    });
  }

  const keyToId = new Map();
  const usedKeys = new Set();
  let substepBudget = 60;
  outline.nodes.slice(0, 40).forEach((node, index) => {
    const key = String(node.key || `node_${index + 1}`);
    if (usedKeys.has(key)) throw new Error(`Duplicate AI node key: ${key}`);
    usedKeys.add(key);
    const id = mintId(doc, "step");
    keyToId.set(key, id);
    const kind = Object.hasOwn(shapeByKind, node.kind) ? node.kind : "process";
    doc.steps.push({
      id,
      label: String(node.label || `Step ${index + 1}`).replace(/\s+/g, " ").trim().slice(0, 120),
      shape: shapeByKind[kind],
      sequence: index + 1,
      phaseId: phaseIdByKey.get(String(node.phase || "")) || null
    });
    const palette = paletteByKind[kind] || PALETTES.find(item => item.name === "Primary");
    doc.nodeStyles[id] = {
      name: palette.name,
      role: palette.role,
      fill: palette.fill,
      border: palette.border,
      text: palette.text
    };

    /* Substeps (v2): one bounded pocket of detail per parent, exactly the
       renderer's substep model. Labels only — shape stays rectangle and the
       implicit parent → substep chain is derived, never authored. */
    if (Array.isArray(node.substeps)) {
      node.substeps.slice(0, 8).forEach((substep, order) => {
        const label = String(substep || "").replace(/\s+/g, " ").trim().slice(0, 110);
        if (!label || substepBudget <= 0) return;
        substepBudget -= 1;
        const substepId = mintId(doc, "step");
        doc.substeps.push({
          id: substepId,
          parentId: id,
          label,
          shape: "rectangle",
          order: order + 1
        });
        doc.nodeStyles[substepId] = {
          name: palette.name,
          role: palette.role,
          fill: palette.fill,
          border: palette.border,
          text: palette.text
        };
      });
    }
  });

  /* Drop declared phases that ended up with no member steps — an empty band
     would fail the reader's expectation and clutter the layout. */
  const usedPhaseIds = new Set(doc.steps.map(step => step.phaseId).filter(Boolean));
  doc.phases = doc.phases.filter(phase => usedPhaseIds.has(phase.id));
  doc.phases.forEach((phase, index) => { phase.sequence = index + 1; });

  const seenEdges = new Set();
  outline.edges.slice(0, 90).forEach(edge => {
    const sourceId = keyToId.get(String(edge.from || ""));
    const targetId = keyToId.get(String(edge.to || ""));
    if (!sourceId || !targetId) throw new Error(`Connection references an unknown node: ${edge.from || "?"} → ${edge.to || "?"}`);
    if (sourceId === targetId) throw new Error(`Self-loop requires a manual review: ${edge.from}`);
    const signature = `${sourceId}|${targetId}|${String(edge.label || "")}`;
    if (seenEdges.has(signature)) return;
    seenEdges.add(signature);
    doc.connections.push({
      id: mintId(doc, "connection"),
      sourceId,
      targetId,
      label: String(edge.label || "").replace(/\s+/g, " ").trim().slice(0, 80),
      arrowType: "-->",
      routing: defaultConnectionRouting()
    });
  });
  const validated = validateDoc(ensureNativeDocumentDefaults(doc));
  if (!validated.valid) throw new Error(validated.error);
  return doc;
}

async function importAiJson() {
  try {
    const parsed = JSON.parse(els.aiJsonOutput.value);
    /* Hand-edited JSON gets the same repair pass the server applies to raw
       model output (key sanitizing, typo repair, phase contiguity), so a
       stray typo becomes a warning instead of a dead Import button. */
    const { outline, warnings } = normalizeAiOutline(parsed);
    if (warnings.length) {
      els.aiWarningList.hidden = false;
      els.aiWarningList.textContent = warnings.join(" ");
    }
    const revising = els.aiMode.value === "revise";
    const priorPath = app.workspacePath;
    const doc = documentFromAiOutline(outline, revising);
    commitPendingHistory();
    restoreSnapshot(doc);
    pushHistory();
    updateWorkspacePath(revising ? priorPath : null);
    els.aiDialog.close();
    closeWelcome();
    const importedDetail = [
      `${doc.steps.length} steps`,
      doc.substeps.length ? `${doc.substeps.length} substeps` : "",
      doc.phases.length ? `${doc.phases.length} phases` : ""
    ].filter(Boolean).join(", ");
    toast(`Imported AI JSON: ${doc.title} (${importedDetail})`, "good");
    studioApi("/api/activity", {
      method: "POST",
      body: JSON.stringify({ type: "imported", path: app.workspacePath, title: doc.title })
    }).catch(() => {});
  } catch (error) {
    els.aiGenerationState.className = "ai-generation-state bad";
    els.aiGenerationState.textContent = `Cannot import this JSON: ${error.message}`;
    els.aiImportBtn.disabled = true;
  }
}

const mermaidMode = StreamLanguage.define({
  startState() { return {}; },
  token(stream) {
    if (stream.sol() && stream.match(/\s*%%.*/)) return "comment";
    if (stream.match(/%%.*/)) return "comment";
    if (stream.match(/"(?:[^"\\]|\\.)*"/)) return "string";
    if (stream.match(/\b(?:flowchart|graph|subgraph|end|direction|classDef|class|style|linkStyle|click)\b/)) return "keyword";
    if (stream.match(/\b(?:TB|TD|BT|RL|LR)\b/)) return "atom";
    if (stream.match(/(?:--+>|==+>|-\.->|---|--o|o--o|--x|x--x)/)) return "operator";
    if (stream.match(/#[0-9a-fA-F]{3,8}\b/)) return "number";
    if (stream.match(/\b(?:fill|stroke|color|stroke-width|font-size|font-family)\b(?=\s*:)/)) return "propertyName";
    if (stream.match(/[\[\]{}()|]/)) return "bracket";
    if (stream.match(/[A-Za-z_][\w-]*(?=\s*(?:\[|\(|\{))/)) return "variableName";
    if (stream.match(/[A-Za-z_][\w-]*/)) return null;
    stream.next();
    return null;
  }
});

const editorHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#7046b5", fontWeight: "650" },
  { tag: tags.comment, color: "#8893a5", fontStyle: "italic" },
  { tag: tags.string, color: "#156c5c" },
  { tag: tags.variableName, color: "#155bb2", fontWeight: "650" },
  { tag: tags.operator, color: "#b04d20", fontWeight: "650" },
  { tag: tags.atom, color: "#9a4b82", fontWeight: "650" },
  { tag: tags.number, color: "#a55a14" },
  { tag: tags.propertyName, color: "#245ba3" },
  { tag: tags.bracket, color: "#56647a" }
]);

function autoIndentEnter(view) {
  const transaction = view.state.changeByRange(range => {
    const line = view.state.doc.lineAt(range.head);
    const before = view.state.doc.sliceString(line.from, range.head);
    const baseIndent = (before.match(/^\s*/) || [""])[0];
    const extra = /^\s*subgraph\b/i.test(before) ? "  " : "";
    const insert = `\n${baseIndent}${extra}`;
    return {
      changes: { from: range.from, to: range.to, insert },
      range: EditorSelection.cursor(range.from + insert.length)
    };
  });
  view.dispatch(transaction);
  return true;
}

app.editor = new EditorView({
  parent: document.querySelector("#editor"),
  state: EditorState.create({
    doc: app.source,
    extensions: [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightSpecialChars(),
      drawSelection(),
      dropCursor(),
      highlightActiveLine(),
      bracketMatching(),
      mermaidMode,
      syntaxHighlighting(editorHighlight),
      EditorView.lineWrapping,
      EditorState.tabSize.of(2),
      keymap.of([
        { key: "Enter", run: autoIndentEnter },
        indentWithTab,
        ...defaultKeymap
      ]),
      EditorView.updateListener.of(update => {
        if (!update.docChanged || app.suppressEditorUpdate) return;
        app.source = update.state.doc.toString();
        // Legacy/text-only documents are edited directly as Mermaid text; keep the
        // document's own copy in sync so a later syncSourceFromDoc() (e.g. after an
        // unrelated doc mutation) doesn't clobber the user's edits with stale text.
        // CodeMirror normalizes line endings to "\n" internally — a CRLF file's
        // original endings are restored on write-back so one typed character never
        // silently rewrites every line ending in the file.
        if (app.doc.legacyMode) {
          app.doc.legacySource = app.legacyEol === "\r\n"
            ? app.source.replace(/\r?\n/g, "\r\n")
            : app.source;
        } else {
          // Hand-typed Mermaid for a Studio-native document is an unconverted
          // Mermaid-source preview: it renders via mermaid.render (the import path)
          // until the next document mutation regenerates the projection.
          app.sourceDirty = app.source !== generateMermaidSource(app.doc);
        }
        scheduleRender();
        scheduleHistory();
        scheduleSave();
        updateVisualBuilderUi();
        updateArrangementUi();
      })
    ]
  })
});

function setEditorDocument(source) {
  // The editor always holds "\n"-separated text (CodeMirror's internal form);
  // comparing/inserting the normalized form keeps a CRLF legacy source from
  // looking permanently "different" and resetting the editor on every sync.
  const normalized = String(source).replace(/\r\n?/g, "\n");
  if (!app.editor || app.editor.state.doc.toString() === normalized) return;
  app.suppressEditorUpdate = true;
  app.editor.dispatch({
    changes: { from: 0, to: app.editor.state.doc.length, insert: normalized },
    selection: { anchor: 0 },
    scrollIntoView: false
  });
  app.suppressEditorUpdate = false;
}

// True when every line ending in the text is CRLF (at least one, no bare "\n") —
// only then is it safe to restore CRLF wholesale after a CodeMirror edit.
function detectLegacyEol(text) {
  const value = String(text || "");
  return value.includes("\r\n") && !/(^|[^\r])\n/.test(value) ? "\r\n" : "\n";
}

// Regenerates the disposable Mermaid rendering projection from the authoritative Studio
// Document and pushes it into the Code Editor view. Call after any mutation to app.doc.
function syncSourceFromDoc() {
  app.source = generateMermaidSource(app.doc);
  app.sourceDirty = false;
  app.legacyEol = app.doc.legacyMode ? detectLegacyEol(app.doc.legacySource) : "\n";
  setEditorDocument(app.source);
}

function configureMermaid() {
  const font = FONT_FAMILIES[app.fontFamily] || FONT_FAMILIES.Inter;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
    htmlLabels: false,
    theme: "base",
    fontFamily: font,
    themeVariables: {
      fontFamily: font,
      fontSize: `${app.fontSize}px`,
      primaryColor: "#FFFFFF",
      primaryTextColor: "#172033",
      primaryBorderColor: "#607089",
      lineColor: "#52627A",
      secondaryColor: "#EEF3FA",
      tertiaryColor: "#F7F8FB",
      edgeLabelBackground: "#F7F8FB",
      clusterBkg: "#F8FAFC",
      clusterBorder: "#CBD5E1"
    },
    themeCSS: `.node text, .edgeLabel text { font-family: ${font}; } .node text { font-size: ${app.fontSize}px; font-weight: 560; } .edgeLabel text { font-size: ${Math.max(12, app.fontSize - 2)}px; } .cluster rect { rx: 8px; ry: 8px; stroke-width: 1.5px; } .cluster text { font-weight: 700; fill: #1e293b; }`,
    flowchart: {
      useMaxWidth: false,
      nodeSpacing: 64,
      rankSpacing: 84,
      padding: 24,
      curve: "basis"
    }
  });
}

function scheduleRender() {
  clearTimeout(app.renderTimer);
  app.renderTimer = setTimeout(renderDiagram, 310);
}

async function renderDiagram() {
  clearTimeout(app.renderTimer);
  app.renderTimer = null;
  const serial = ++app.renderSerial;

  // Studio-native documents render through the dedicated SVG scene built directly from
  // the versioned document model. mermaid.render is reserved for the legacy/import path:
  // legacy-mode documents (PRODUCT_CONTRACT.md §2.4) and hand-typed, not-yet-reconciled
  // Mermaid text in the Code Editor (an unconverted Mermaid-source preview).
  if (!app.doc.legacyMode && !app.sourceDirty) {
    try {
      renderStudioScene();
      els.errorBanner.hidden = true;
    } catch (error) {
      if (serial !== app.renderSerial) return;
      showRenderError(error);
    }
    return;
  }

  configureMermaid();
  try {
    const result = await mermaid.render(`mermaid-studio-${serial}`, app.source);
    if (serial !== app.renderSerial) return;
    els.canvas.innerHTML = result.svg;
    const svg = els.canvas.querySelector("svg");
    if (!svg) throw new Error("Mermaid did not return a diagram.");
    prepareSvg(svg);
    app.lastGoodSvg = result.svg;
    els.errorBanner.hidden = true;
  } catch (error) {
    if (serial !== app.renderSerial) return;
    showRenderError(error);
    if (!els.canvas.querySelector("svg")) {
      els.canvas.innerHTML = `<div class="rendering-state"><span></span>Waiting for valid Mermaid source…</div>`;
    }
  }
}

function showRenderError(error) {
  const raw = String(error?.message || error || "The Mermaid syntax could not be rendered.");
  const clean = raw.replace(/\s+/g, " ").replace(/^Error:\s*/i, "").slice(0, 240);
  els.errorMessage.textContent = `${clean} Your last good preview is still here.`;
  els.errorBanner.hidden = false;
}

/* ============================================================
   Native Studio SVG scene (phase 03)
   ------------------------------------------------------------
   Studio-native documents render through this dedicated code
   path: nodes (all 7 shapes), phase outlines, substep clusters,
   multiline labels, badges, and connections are drawn as raw SVG
   directly from the versioned document model. Every element
   carries its opaque document ID as a data-* attribute
   (data-ms-node-id / data-ms-phase-id / data-link-id) — Mermaid's
   generated markup and id conventions are never reused here.
   Layout is a simple deterministic phase-lane arrangement (the
   Smart Snake algorithm is phase 04); manual position overrides
   from doc.overrides.positions take precedence per node.
   ============================================================ */

const SVG_NS = "http://www.w3.org/2000/svg";
const STUDIO_EDGE_COLOR = "#52627A";
const STUDIO_LABEL_BG = "#F7F8FB";
const MIN_CANVAS_ZOOM = 0.05;
const MAX_CANVAS_ZOOM = 20;
const measureCtx = document.createElement("canvas").getContext("2d");

function studioFontStack() {
  return FONT_FAMILIES[app.fontFamily] || FONT_FAMILIES.Inter;
}

function measureTextWidth(text, fontSize, fontWeight = 560, fontStack = studioFontStack()) {
  measureCtx.font = `${fontWeight} ${fontSize}px ${fontStack}`;
  // Small slack so glyph metrics measured before the bundled webfonts finish
  // loading never clip once they swap in.
  return measureCtx.measureText(String(text)).width * 1.04;
}

function labelLines(raw) {
  const kept = String(raw ?? "")
    .split(/<br\s*\/?>|\n/gi)
    .map(part => part.trim())
    .filter(Boolean);
  return kept.length ? kept : [""];
}

// A step's visible label lines: migrated rawText keeps its hand-placed <br> breaks;
// otherwise the plain label is auto-wrapped the same way the Mermaid projection wraps it.
function stepDisplayLines(node) {
  const raw = typeof node.rawText === "string" && node.rawText.length
    ? node.rawText
    : autoWrapText(node.label || "");
  return labelLines(raw);
}

// Computes a node's rendered size for its shape from measured label text. The optional
// font arguments let pure layout code measure with a specific document's font settings
// instead of the live app state (they are identical for the rendered document).
function studioNodeMetrics(node, fontSizeArg, fontStackArg) {
  const lines = stepDisplayLines(node);
  const fontSize = Number(fontSizeArg) || Number(app.fontSize) || 16;
  const fontStack = fontStackArg || studioFontStack();
  const lineHeight = Math.round(fontSize * 1.32);
  const textW = Math.max(12, ...lines.map(line => measureTextWidth(line, fontSize, 560, fontStack)));
  const textH = lines.length * lineHeight;
  const shape = node.shape || "rectangle";
  let width;
  let height;
  if (shape === "diamond") {
    // A rhombus with half-diagonals (textW + pad, textH + pad) fully inscribes the
    // label's bounding rect (u/a + v/b = 1 at a = 2u, b = 2v).
    width = Math.max(2 * textW + 44, 104);
    height = Math.max(2 * textH + 28, 76);
  } else if (shape === "circle") {
    const r = Math.max(textW / 2 + 14, textH / 2 + 14, 26);
    width = r * 2;
    height = r * 2;
  } else if (shape === "hexagon") {
    height = Math.max(textH + 24, 46);
    width = Math.max(textW + 30 + Math.min(height, 44), 110);
  } else if (shape === "stadium") {
    height = Math.max(textH + 22, 46);
    width = Math.max(textW + height + 10, 110);
  } else if (shape === "subroutine") {
    height = Math.max(textH + 24, 46);
    width = Math.max(textW + 48, 116);
  } else if (shape === "parallelogram" || shape === "trapezoid" || shape === "callout") {
    height = Math.max(textH + 26, 48);
    width = Math.max(textW + (shape === "callout" ? 68 : 56), 118);
  } else if (shape === "cylinder" || shape === "document") {
    height = Math.max(textH + 38, 58);
    width = Math.max(textW + 40, 112);
  } else if (shape === "multidocument") {
    height = Math.max(textH + 42, 62);
    width = Math.max(textW + 50, 122);
  } else if (shape === "cloud") {
    height = Math.max(textH + 44, 64);
    width = Math.max(textW + 72, 132);
  } else { // rectangle, rounded
    height = Math.max(textH + 24, 46);
    width = Math.max(textW + 36, 104);
  }
  return { lines, fontSize, lineHeight, textW, textH, shape, width, height };
}

// Builds the centered-at-origin shape element(s) for one node. The primary shape
// element comes first inside the group so nodeShapeBBox()/getNodeShapeType() and
// badge placement read it, exactly like they did for Mermaid's markup.
function buildShapeElement(shape, width, height) {
  const w = width;
  const h = height;
  const extras = [];
  let shapeEl;
  if (shape === "diamond") {
    shapeEl = document.createElementNS(SVG_NS, "polygon");
    shapeEl.setAttribute("points", `0,${-h / 2} ${w / 2},0 0,${h / 2} ${-w / 2},0`);
  } else if (shape === "circle") {
    shapeEl = document.createElementNS(SVG_NS, "circle");
    shapeEl.setAttribute("r", String(w / 2));
  } else if (shape === "hexagon") {
    const slant = Math.min(h / 2, 22);
    shapeEl = document.createElementNS(SVG_NS, "polygon");
    shapeEl.setAttribute("points", [
      `${-w / 2},0`,
      `${-w / 2 + slant},${-h / 2}`,
      `${w / 2 - slant},${-h / 2}`,
      `${w / 2},0`,
      `${w / 2 - slant},${h / 2}`,
      `${-w / 2 + slant},${h / 2}`
    ].join(" "));
  } else if (shape === "parallelogram") {
    const skew = Math.min(20, w * 0.16);
    shapeEl = document.createElementNS(SVG_NS, "polygon");
    shapeEl.setAttribute("points", `${-w / 2 + skew},${-h / 2} ${w / 2},${-h / 2} ${w / 2 - skew},${h / 2} ${-w / 2},${h / 2}`);
  } else if (shape === "trapezoid") {
    const inset = Math.min(22, w * 0.17);
    shapeEl = document.createElementNS(SVG_NS, "polygon");
    shapeEl.setAttribute("points", `${-w / 2 + inset},${-h / 2} ${w / 2 - inset},${-h / 2} ${w / 2},${h / 2} ${-w / 2},${h / 2}`);
  } else if (shape === "callout") {
    const tip = Math.min(24, w * 0.18);
    shapeEl = document.createElementNS(SVG_NS, "path");
    shapeEl.setAttribute("d", `M ${-w / 2} ${-h / 2} H ${w / 2 - tip} L ${w / 2} 0 L ${w / 2 - tip} ${h / 2} H ${-w / 2 + 8} L ${-w / 2} ${h / 2 - 8} Z`);
  } else if (shape === "cylinder") {
    const cap = Math.min(10, h * 0.18);
    shapeEl = document.createElementNS(SVG_NS, "path");
    shapeEl.setAttribute("d", `M ${-w / 2} ${-h / 2 + cap} A ${w / 2} ${cap} 0 0 1 ${w / 2} ${-h / 2 + cap} V ${h / 2 - cap} A ${w / 2} ${cap} 0 0 1 ${-w / 2} ${h / 2 - cap} Z`);
    const top = document.createElementNS(SVG_NS, "ellipse");
    top.setAttribute("cx", "0"); top.setAttribute("cy", String(-h / 2 + cap));
    top.setAttribute("rx", String(w / 2)); top.setAttribute("ry", String(cap));
    extras.push(top);
  } else if (shape === "document" || shape === "multidocument") {
    const wave = Math.min(10, h * 0.17);
    shapeEl = document.createElementNS(SVG_NS, "path");
    shapeEl.setAttribute("d", `M ${-w / 2} ${-h / 2} H ${w / 2} V ${h / 2 - wave} C ${w / 4} ${h / 2 + wave} ${-w / 4} ${h / 2 - wave * 2} ${-w / 2} ${h / 2 - wave / 2} Z`);
    if (shape === "multidocument") {
      for (const offset of [8, 4]) {
        const page = document.createElementNS(SVG_NS, "path");
        page.setAttribute("d", `M ${-w / 2 + offset} ${-h / 2 - offset} H ${w / 2 + offset} V ${h / 2 - wave - offset}`);
        extras.unshift(page);
      }
    }
  } else if (shape === "cloud") {
    shapeEl = document.createElementNS(SVG_NS, "path");
    shapeEl.setAttribute("d", [
      `M ${-w * 0.36} ${h * 0.28}`,
      `C ${-w * 0.55} ${h * 0.24}, ${-w * 0.55} ${-h * 0.12}, ${-w * 0.38} ${-h * 0.18}`,
      `C ${-w * 0.34} ${-h * 0.42}, ${-w * 0.08} ${-h * 0.50}, ${w * 0.05} ${-h * 0.32}`,
      `C ${w * 0.24} ${-h * 0.47}, ${w * 0.46} ${-h * 0.27}, ${w * 0.42} ${-h * 0.06}`,
      `C ${w * 0.58} ${h * 0.02}, ${w * 0.50} ${h * 0.31}, ${w * 0.32} ${h * 0.31}`,
      `Z`
    ].join(" "));
  } else {
    shapeEl = document.createElementNS(SVG_NS, "rect");
    shapeEl.setAttribute("x", String(-w / 2));
    shapeEl.setAttribute("y", String(-h / 2));
    shapeEl.setAttribute("width", String(w));
    shapeEl.setAttribute("height", String(h));
    if (shape === "stadium") {
      shapeEl.setAttribute("rx", String(h / 2));
      shapeEl.setAttribute("ry", String(h / 2));
    } else if (shape === "rounded") {
      shapeEl.setAttribute("rx", "10");
      shapeEl.setAttribute("ry", "10");
    } else {
      shapeEl.setAttribute("rx", "3");
      shapeEl.setAttribute("ry", "3");
    }
    if (shape === "subroutine") {
      for (const barX of [-(w / 2) + 7, w / 2 - 7]) {
        const bar = document.createElementNS(SVG_NS, "path");
        bar.setAttribute("d", `M ${barX} ${-h / 2} V ${h / 2}`);
        extras.push(bar);
      }
    }
  }
  return { shapeEl, extras };
}

// Builds one complete node group: shape + multiline label, tagged with the node's
// opaque document ID and declared shape as stable data attributes. The group uses the
// same translate(cx, cy)-with-centered-shape convention the interaction code
// (nodeCenter / nodeShapeBBox / drag math) has always relied on.
function buildStudioNode(node, kind, pos) {
  const m = studioNodeMetrics(node);
  const style = app.doc.nodeStyles[node.id] || {};
  const fill = style.fill || "#FFFFFF";
  const border = style.border || "#607089";
  const textColor = style.text || "#172033";
  const colorRole = inferColorRole(style);
  const accent = style.accent || "none";

  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", `ms-node ms-node-${kind} ms-accent-${accent}`);
  group.setAttribute("data-ms-node-id", node.id);
  group.setAttribute("data-shape", m.shape);
  group.setAttribute("data-color-role", colorRole);
  group.setAttribute("data-accent", accent);
  group.setAttribute("transform", `translate(${pos.x}, ${pos.y})`);

  const { shapeEl, extras } = buildShapeElement(m.shape, m.width, m.height);
  shapeEl.classList.add("ms-node-shape");
  shapeEl.setAttribute("fill", fill);
  shapeEl.setAttribute("stroke", border);
  shapeEl.setAttribute("stroke-width", "2");
  if (accent === "glow" || accent === "double") {
    const ring = shapeEl.cloneNode(true);
    ring.removeAttribute("class");
    ring.setAttribute("class", "ms-accent-ring");
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", border);
    ring.setAttribute("stroke-width", accent === "double" ? "7" : "5");
    ring.setAttribute("opacity", accent === "double" ? ".28" : ".42");
    group.appendChild(ring);
  }
  group.appendChild(shapeEl);
  extras.forEach(extra => {
    extra.setAttribute("fill", m.shape === "cylinder" ? fill : "none");
    extra.setAttribute("stroke", border);
    extra.setAttribute("stroke-width", "2");
    group.appendChild(extra);
  });

  const text = document.createElementNS(SVG_NS, "text");
  text.setAttribute("class", "ms-node-label");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("fill", textColor);
  text.setAttribute("font-family", studioFontStack());
  text.setAttribute("font-size", String(m.fontSize));
  text.setAttribute("font-weight", "560");
  text.setAttribute("text-rendering", "optimizeLegibility");
  const count = m.lines.length;
  m.lines.forEach((line, index) => {
    const tspan = document.createElementNS(SVG_NS, "tspan");
    tspan.setAttribute("x", "0");
    // Explicit per-line baselines (0.34em ≈ vertical centering) render identically
    // in-app, in exported SVG, and when rasterized to PNG.
    tspan.setAttribute("y", String((index - (count - 1) / 2) * m.lineHeight + m.fontSize * 0.34));
    tspan.textContent = line;
    text.appendChild(tspan);
  });
  group.appendChild(text);
  return group;
}

/* ============================================================
   Smart Snake layout (phase 04)
   ------------------------------------------------------------
   Deterministic boustrophedon arrangement computed as a PURE
   function of the Studio Document: identical documents produce
   identical coordinates and routes on every run, independent of
   viewport size, previous render state, or DOM layout. Main
   steps (ordered by their global `sequence` — the one canonical
   reading order, PRODUCT_CONTRACT.md §2.1) flow left-to-right
   across row 0, right-to-left across row 1, and so on, with
   explicit turn connectors between rows. Each phase's members
   cluster on full rows of their own; a parent step's substeps
   occupy a bounded pocket directly below it inside the row band
   (substeps never escape their parent, §2.2). Connection routes
   are precomputed as polylines:
     - forward connections between visually adjacent steps in a
       row are straight horizontal connectors;
     - forward branches (rejoining and detached, §1) and row
       turns travel through reserved horizontal corridors between
       row bands and vertical side margins beside the rows — each
       connection gets its own lane so reserved routing space
       never overlaps another route or crosses a node;
     - loops (target sequence < source sequence, detected
       structurally per §1) exit the TOP of their source, travel
       corridors/side margins entirely outside the forward path,
       and re-enter their target from the top — never crossing
       through unrelated nodes.
   Node sizes come from measured label text (canvas text metrics
   with the document's own font settings, the same measurement
   path the renderer uses), never assumed constants.
   ============================================================ */

const SNAKE = {
  MAX_ROW_W: 1500,          // fallback row width; documents may request 1200–8000px
  GAP_X: 56,                // horizontal gap between step slots in a row
  LANE_STEP: 28,            // vertical spacing between corridor lanes
  LANE_PAD: 14,             // extra corridor padding around the lane block
  ROW_CLEAR: 32,            // half of the required 64px clearance between snake rows
  PHASE_TITLE_CLEAR: 66,    // clearance above a phase's first row (outline + title band)
  PHASE_OUTLINE_CLEAR: 38,  // clearance below a phase's last row (outline bottom edge)
  EDGE_PAD: 30,             // outer padding above the first / below the last corridor
  MARGIN_PAD: 60,           // first side-margin lane distance beyond the row content
  MARGIN_STEP: 28,          // spacing between side-margin lanes
  POCKET_GAP: 30,           // gap between a parent step and its substep pocket
  CLUSTER_PAD: 16,          // padding reserved inside a substep pocket
  SUB_GAP: 18,              // vertical gap between substeps in a pocket
  PORT_SPREAD: 20,          // spacing between multiple connectors sharing a node edge
  STUB: 3                   // clearance between a route endpoint and the node border
};

// Vertical half-extent of a node shape at horizontal offset `dx` from its center —
// lands route endpoints exactly on the border of non-rectangular shapes.
function shapeHalfHeightAt(m, dx) {
  const ax = Math.abs(dx);
  const halfW = m.width / 2;
  const halfH = m.height / 2;
  if (m.shape === "diamond") return Math.max(0, halfH * (1 - Math.min(1, ax / halfW)));
  if (m.shape === "circle") return ax >= halfW ? 0 : Math.sqrt(Math.max(0, halfW * halfW - ax * ax));
  if (m.shape === "hexagon") {
    const slant = Math.min(halfH, 22);
    const flat = halfW - slant;
    if (ax <= flat) return halfH;
    return Math.max(0, halfH * ((halfW - ax) / slant));
  }
  if (m.shape === "stadium") {
    const r = halfH;
    const flat = Math.max(0, halfW - r);
    if (ax <= flat) return halfH;
    const inRound = ax - flat;
    return inRound >= r ? 0 : Math.sqrt(Math.max(0, r * r - inRound * inRound));
  }
  return halfH;
}

// Boustrophedon / lane arrangement engine, computed as a PURE function of the
// Studio Document. Options select the two lane-family variants (task 05):
//   serpentine (default true) — alternate row direction (the Smart Snake reading);
//     false keeps every row reading in the +x direction (the "Horizontal" mode).
//   transpose (default false) — computes the same arrangement in transposed space
//     and swaps axes on the way out, turning rows into COLUMNS: steps read top to
//     bottom, loops travel side corridors, substep pockets sit beside their parent
//     (the "Vertical" mode). All corridor/lane/pocket routing guarantees hold in
//     every variant because they share this one implementation.
function computeSmartSnakeLayout(doc, options = {}) {
  const { serpentine = true, transpose = false } = options;
  const swapMetrics = m => ({ ...m, width: m.height, height: m.width });
  const fontSize = Number(doc.fontSize) || 16;
  const fontStack = FONT_FAMILIES[doc.fontFamily] || FONT_FAMILIES.Inter;
  const clearanceX = Math.max(48, Number(doc.layout?.clearance?.horizontal) || 48);
  const clearanceY = Math.max(64, Number(doc.layout?.clearance?.vertical) || 64);
  const maxRowWidth = Math.min(8000, Math.max(1200, Number(doc.layout?.maxRowWidth) || SNAKE.MAX_ROW_W));
  const rowClear = Math.max(SNAKE.ROW_CLEAR, clearanceY / 2);

  const stepsSorted = [...doc.steps].sort((a, b) => a.sequence - b.sequence);

  const substepsByParent = new Map();
  (doc.substeps || []).forEach(sub => {
    if (!sub || typeof sub.id !== "string" || typeof sub.parentId !== "string") return;
    if (!substepsByParent.has(sub.parentId)) substepsByParent.set(sub.parentId, []);
    substepsByParent.get(sub.parentId).push(sub);
  });
  substepsByParent.forEach(list => list.sort((a, b) => (a.order || 0) - (b.order || 0)));

  // In transposed space every node's width/height swap so the algorithm's row math
  // reserves the right amount of space; they swap back with the coordinates below.
  const metrics = new Map();
  stepsSorted.forEach(step => {
    const m = studioNodeMetrics(step, fontSize, fontStack);
    metrics.set(step.id, transpose ? swapMetrics(m) : m);
  });
  substepsByParent.forEach(list => list.forEach(sub => {
    const m = studioNodeMetrics(sub, fontSize, fontStack);
    metrics.set(sub.id, transpose ? swapMetrics(m) : m);
  }));

  const positions = new Map();
  const routes = new Map();
  if (!stepsSorted.length) {
    return { positions, metrics, substepsByParent, stepsSorted, routes, rows: [], width: 0, height: 0 };
  }

  // --- Step slots: the node plus its reserved substep pocket directly below it ---
  const slots = new Map();
  stepsSorted.forEach(step => {
    const m = metrics.get(step.id);
    const subs = substepsByParent.get(step.id) || [];
    let clusterW = 0;
    let clusterH = 0;
    if (subs.length) {
      clusterW = Math.max(...subs.map(sub => metrics.get(sub.id).width)) + SNAKE.CLUSTER_PAD * 2;
      clusterH = subs.reduce((sum, sub) => sum + metrics.get(sub.id).height, 0)
        + SNAKE.SUB_GAP * (subs.length - 1) + SNAKE.CLUSTER_PAD * 2;
    }
    slots.set(step.id, {
      slotW: Math.max(m.width, clusterW),
      topHalf: m.height / 2,
      bottomHalf: subs.length ? m.height / 2 + SNAKE.POCKET_GAP + clusterH : m.height / 2,
      hasPocket: subs.length > 0
    });
  });

  // --- Segments: maximal runs of consecutive same-phase steps in sequence order.
  // Each segment starts a fresh row, so a phase always spans full rows of its own.
  const segments = [];
  stepsSorted.forEach(step => {
    const phaseId = step.phaseId || null;
    const last = segments[segments.length - 1];
    if (last && last.phaseId === phaseId) last.steps.push(step);
    else segments.push({ phaseId, steps: [step] });
  });

  // Connection-label pill size, matching updateEdgeLabel()'s rendered pill exactly
  // (same wrap, font, weight, and padding via edgeLabelPillMetrics) so layout-time
  // reservations equal drawn pixels. Transposed space sees the pill's transposed
  // footprint (w/h swapped).
  const labelFontSize = Math.max(12, fontSize - 2);
  const labelPill = label => {
    const m = edgeLabelPillMetrics(label, labelFontSize, fontStack);
    return transpose ? { w: m.h, h: m.w } : { w: m.w, h: m.h };
  };

  // Widest labeled forward connection between each sequence-adjacent pair: when the
  // pair lands adjacent in a row its connector is a straight run through the gap, and
  // the gap must fit the label pill (otherwise the pill hides under the nodes).
  const pairLabelNeed = new Map(); // `${sourceId}>${targetId}` -> pill width
  (doc.connections || []).forEach(conn => {
    if (!conn || !conn.label) return;
    const key = `${conn.sourceId}>${conn.targetId}`;
    const need = labelPill(conn.label).w;
    if (need > (pairLabelNeed.get(key) || 0)) pairLabelNeed.set(key, need);
  });
  const gapBetween = (prevId, nextId) => {
    const need = pairLabelNeed.get(`${prevId}>${nextId}`) || 0;
    return Math.max(SNAKE.GAP_X, clearanceX, need ? Math.ceil(need) + 2 * SNAKE.STUB + 10 : 0);
  };

  // --- Rows: fill each segment's steps in reading order up to the document's
  // poster-width budget (or the standard 1500px fallback).
  // row.gaps[i] is the (label-aware) gap between steps[i-1] and steps[i].
  const rows = [];
  segments.forEach(segment => {
    let current = null;
    segment.steps.forEach(step => {
      const slot = slots.get(step.id);
      const prev = current ? current.steps[current.steps.length - 1] : null;
      const gap = prev ? gapBetween(prev.id, step.id) : 0;
      const extendedW = current ? current.width + gap + slot.slotW : Infinity;
      if (!current || extendedW > maxRowWidth) {
        current = { phaseId: segment.phaseId, firstOfSegment: current === null, steps: [step], gaps: [0], width: slot.slotW };
        rows.push(current);
      } else {
        current.steps.push(step);
        current.gaps.push(gap);
        current.width = extendedW;
      }
    });
  });

  const width = Math.max(...rows.map(row => row.width));

  // --- X coordinates (boustrophedon: even rows read left-to-right, odd rows right-to-left) ---
  const xById = new Map();
  const rowIndexById = new Map();
  const orderInRowById = new Map();
  rows.forEach((row, index) => {
    row.index = index;
    // Serpentine alternates reading direction per row (Smart Snake); the lane
    // variants keep every row reading forward so the flow direction never flips.
    row.dir = serpentine && index % 2 === 1 ? -1 : 1;
    row.topHalf = Math.max(...row.steps.map(step => slots.get(step.id).topHalf));
    row.bottomHalf = Math.max(...row.steps.map(step => slots.get(step.id).bottomHalf));
    let cursor = row.dir === 1 ? 0 : width;
    row.steps.forEach((step, order) => {
      const slot = slots.get(step.id);
      if (order > 0) cursor += row.dir * row.gaps[order];
      xById.set(step.id, cursor + row.dir * (slot.slotW / 2));
      cursor += row.dir * slot.slotW;
      rowIndexById.set(step.id, index);
      orderInRowById.set(step.id, order);
    });
  });

  // --- Pass A: classify every main-step connection and reserve routing space.
  // Corridor c is the horizontal band above row c (corridor rows.length is below the
  // last row); every routed connection gets its own lane there. Side margins provide
  // vertical travel beside the rows for multi-corridor routes. All assignment is done
  // in doc.connections order, so identical documents reserve identical space.
  const seqById = new Map(stepsSorted.map(step => [step.id, step.sequence]));
  const stepIdSet = new Set(stepsSorted.map(step => step.id));
  const corridorLaneCount = new Array(rows.length + 1).fill(0);
  const marginLaneCount = { left: 0, right: 0 };
  const ports = new Map(); // `${stepId}:${top|bottom}` -> [connectionId, ...]
  const plans = [];

  const reservePort = (stepId, side, connId) => {
    const key = `${stepId}:${side}`;
    if (!ports.has(key)) ports.set(key, []);
    ports.get(key).push(connId);
  };

  (doc.connections || []).forEach(conn => {
    // Substep-scoped or malformed connections (and self loops) are left to the live
    // elbow router; the snake precomputes main-sequence routes only.
    if (!conn || !stepIdSet.has(conn.sourceId) || !stepIdSet.has(conn.targetId)) return;
    if (conn.sourceId === conn.targetId) return;
    const rs = rowIndexById.get(conn.sourceId);
    const rt = rowIndexById.get(conn.targetId);
    const isLoop = seqById.get(conn.targetId) < seqById.get(conn.sourceId);

    if (!isLoop && rs === rt && orderInRowById.get(conn.targetId) === orderInRowById.get(conn.sourceId) + 1) {
      plans.push({ conn, kind: "straight" });
      return;
    }

    const plan = { conn };
    if (isLoop) {
      plan.kind = "loop";
      plan.srcSide = "top";
      plan.tgtSide = "top";
      plan.cs = rs; // corridor above the source's row
      plan.ct = rt; // corridor above the target's row
    } else if (rs === rt) {
      plan.kind = "branch";
      plan.srcSide = "bottom";
      plan.tgtSide = "bottom";
      plan.cs = rs + 1; // corridor below the shared row
      plan.ct = rs + 1;
    } else {
      const sourceIsRowEnd = orderInRowById.get(conn.sourceId) === rows[rs].steps.length - 1;
      const targetIsRowStart = orderInRowById.get(conn.targetId) === 0;
      plan.kind = rt === rs + 1 && sourceIsRowEnd && targetIsRowStart ? "turn" : "branch";
      plan.srcSide = "bottom";
      plan.tgtSide = "top";
      plan.cs = rs + 1; // corridor below the source's row
      plan.ct = rt;     // corridor above the target's row
    }
    plan.laneS = corridorLaneCount[plan.cs]++;
    if (plan.ct !== plan.cs) {
      plan.laneT = corridorLaneCount[plan.ct]++;
      const sx = xById.get(conn.sourceId);
      const tx = xById.get(conn.targetId);
      plan.side = sx + tx <= (width - sx) + (width - tx) ? "left" : "right";
      plan.marginLane = marginLaneCount[plan.side]++;
    }
    reservePort(conn.sourceId, plan.srcSide, conn.id);
    reservePort(conn.targetId, plan.tgtSide, conn.id);
    plans.push(plan);
  });

  // Adjacent corridor lanes must clear each other's LABEL PILLS, not just their
  // stroke: a corridor that carries labeled connections widens its lane spacing to
  // the tallest pill routed through it, so a pill on its own lane can never sit on
  // the neighbouring lane's run (the silent strike-through the default 28px step
  // allowed whenever pill height + clearance exceeded it).
  const corridorLaneStep = new Array(rows.length + 1).fill(SNAKE.LANE_STEP);
  plans.forEach(plan => {
    if (plan.kind === "straight" || !plan.conn.label) return;
    const need = Math.min(labelPill(plan.conn.label).h + 10, 280);
    [plan.cs, plan.ct].forEach(corridor => {
      if (corridor != null && need > corridorLaneStep[corridor]) corridorLaneStep[corridor] = need;
    });
  });

  // --- Corridor heights and Y positions, sized from the reserved lane counts plus
  // clearance for phase outlines/title bands so routes never cross either.
  const corridorLaneTop = new Array(rows.length + 1).fill(0);
  let y = 0;
  rows.forEach((row, index) => {
    const above = index > 0 ? rows[index - 1] : null;
    const laneSpace = corridorLaneCount[index] ? corridorLaneCount[index] * corridorLaneStep[index] + SNAKE.LANE_PAD : 0;
    const topClear = !above ? SNAKE.EDGE_PAD : (above.phaseId && row.firstOfSegment ? Math.max(SNAKE.PHASE_OUTLINE_CLEAR, rowClear) : rowClear);
    const bottomClear = row.phaseId && row.firstOfSegment ? Math.max(SNAKE.PHASE_TITLE_CLEAR, rowClear) : rowClear;
    corridorLaneTop[index] = y + topClear;
    y += topClear + laneSpace + bottomClear;
    row.centerY = y + row.topHalf;
    y += row.topHalf + row.bottomHalf;
  });
  const lastRow = rows[rows.length - 1];
  corridorLaneTop[rows.length] = y + (lastRow.phaseId ? Math.max(SNAKE.PHASE_OUTLINE_CLEAR, rowClear) : rowClear);
  const lastLaneCount = corridorLaneCount[rows.length];
  const height = corridorLaneTop[rows.length]
    + (lastLaneCount ? lastLaneCount * corridorLaneStep[rows.length] + SNAKE.LANE_PAD : 0)
    + SNAKE.EDGE_PAD;

  const laneY = (corridor, lane) => corridorLaneTop[corridor] + SNAKE.LANE_PAD / 2 + lane * corridorLaneStep[corridor];
  const marginX = (side, lane) => side === "left"
    ? -(SNAKE.MARGIN_PAD + lane * SNAKE.MARGIN_STEP)
    : width + SNAKE.MARGIN_PAD + lane * SNAKE.MARGIN_STEP;

  // --- Final node coordinates ---
  rows.forEach(row => {
    row.steps.forEach(step => {
      positions.set(step.id, { x: xById.get(step.id), y: row.centerY });
    });
  });

  // Substeps stack inside the pocket reserved directly below their parent (§2.2:
  // one bounded pocket per parent, local to it).
  stepsSorted.forEach(step => {
    const subs = substepsByParent.get(step.id) || [];
    if (!subs.length) return;
    const parent = positions.get(step.id);
    const m = metrics.get(step.id);
    let sy = parent.y + m.height / 2 + SNAKE.POCKET_GAP + SNAKE.CLUSTER_PAD;
    subs.forEach(sub => {
      const sm = metrics.get(sub.id);
      positions.set(sub.id, { x: parent.x, y: sy + sm.height / 2 });
      sy += sm.height + SNAKE.SUB_GAP;
    });
  });

  // Multiple connectors sharing one node edge spread across it instead of stacking
  // on the same point; group membership/order comes from pass A (doc order).
  const portOffset = (stepId, side, connId) => {
    const group = ports.get(`${stepId}:${side}`) || [];
    const index = group.indexOf(connId);
    if (index < 0 || group.length <= 1) return 0;
    const m = metrics.get(stepId);
    const narrow = m.shape === "diamond" || m.shape === "circle" || m.shape === "hexagon";
    const spreadMax = Math.max(12, m.width * (narrow ? 0.3 : 0.42));
    const raw = (index - (group.length - 1) / 2) * SNAKE.PORT_SPREAD;
    return Math.max(-spreadMax, Math.min(spreadMax, raw));
  };

  // --- Pass B: emit each planned route as a concrete polyline ---
  plans.forEach(plan => {
    const conn = plan.conn;
    const s = positions.get(conn.sourceId);
    const t = positions.get(conn.targetId);
    const sm = metrics.get(conn.sourceId);
    const tm = metrics.get(conn.targetId);

    if (plan.kind === "straight") {
      const dir = Math.sign(t.x - s.x) || 1;
      const start = { x: s.x + dir * (sm.width / 2 + SNAKE.STUB), y: s.y };
      const end = { x: t.x - dir * (tm.width / 2 + SNAKE.STUB), y: t.y };
      const mid = { x: (start.x + end.x) / 2, y: s.y };
      routes.set(conn.id, {
        kind: "straight",
        points: [start, end],
        labelPoint: mid,
        handlePoint: mid,
        handleDirection: "y"
      });
      return;
    }

    const points = [];
    const sSlot = slots.get(conn.sourceId);
    const tSlot = slots.get(conn.targetId);
    const offS = portOffset(conn.sourceId, plan.srcSide, conn.id);
    const offT = portOffset(conn.targetId, plan.tgtSide, conn.id);
    const laneYs = laneY(plan.cs, plan.laneS);
    const laneYt = plan.ct === plan.cs ? laneYs : laneY(plan.ct, plan.laneT);
    const sideX = plan.side ? marginX(plan.side, plan.marginLane) : null;
    // Where the first corridor run is headed — picks the pocket-dodge direction.
    const firstRunTargetX = sideX !== null ? sideX : t.x + offT;

    // Exit the source.
    if (plan.srcSide === "top") {
      const px = s.x + offS;
      points.push({ x: px, y: s.y - shapeHalfHeightAt(sm, offS) - SNAKE.STUB });
      points.push({ x: px, y: laneYs });
    } else if (sSlot.hasPocket) {
      // Bottom exits must not pierce the substep pocket below a parent step: leave
      // sideways below the node's centerline, then drop down alongside the pocket.
      const dir = Math.sign(firstRunTargetX - s.x) || 1;
      const stubY = s.y + Math.min(18, sm.height / 2 - 6);
      const dodgeX = s.x + dir * (sSlot.slotW / 2 + 16);
      points.push({ x: s.x + dir * (sm.width / 2 + SNAKE.STUB), y: stubY });
      points.push({ x: dodgeX, y: stubY });
      points.push({ x: dodgeX, y: laneYs });
    } else {
      const px = s.x + offS;
      points.push({ x: px, y: s.y + shapeHalfHeightAt(sm, offS) + SNAKE.STUB });
      points.push({ x: px, y: laneYs });
    }

    // Corridor-to-corridor travel through a side margin.
    if (sideX !== null) {
      points.push({ x: sideX, y: laneYs });
      points.push({ x: sideX, y: laneYt });
    }

    // Enter the target.
    if (plan.tgtSide === "top") {
      const px = t.x + offT;
      points.push({ x: px, y: laneYt });
      points.push({ x: px, y: t.y - shapeHalfHeightAt(tm, offT) - SNAKE.STUB });
    } else if (tSlot.hasPocket) {
      const lastX = points[points.length - 1].x;
      const dir = Math.sign(lastX - t.x) || 1;
      const stubY = t.y + Math.min(18, tm.height / 2 - 6);
      const dodgeX = t.x + dir * (tSlot.slotW / 2 + 16);
      points.push({ x: dodgeX, y: laneYt });
      points.push({ x: dodgeX, y: stubY });
      points.push({ x: t.x + dir * (tm.width / 2 + SNAKE.STUB), y: stubY });
    } else {
      const px = t.x + offT;
      points.push({ x: px, y: laneYt });
      points.push({ x: px, y: t.y + shapeHalfHeightAt(tm, offT) + SNAKE.STUB });
    }

    // Drop zero-length segments (e.g. a corridor run whose endpoints coincide).
    const cleaned = points.filter((point, index) => index === 0
      || Math.abs(point.x - points[index - 1].x) > 0.01
      || Math.abs(point.y - points[index - 1].y) > 0.01);

    // Label and route handle sit on the longest horizontal run.
    let best = null;
    for (let i = 0; i < cleaned.length - 1; i++) {
      const a = cleaned[i];
      const b = cleaned[i + 1];
      if (Math.abs(a.y - b.y) > 0.01) continue;
      const len = Math.abs(b.x - a.x);
      if (!best || len > best.len) best = { len, x: (a.x + b.x) / 2, y: a.y };
    }
    if (!best) {
      const a = cleaned[0];
      const b = cleaned[cleaned.length - 1];
      best = { len: 0, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    routes.set(conn.id, {
      kind: plan.kind,
      points: cleaned,
      labelPoint: { x: best.x, y: best.y },
      handlePoint: { x: best.x, y: best.y },
      handleDirection: "y"
    });
  });

  // --- Pass C: final label placement. The corridor lanes keep route GEOMETRY apart,
  // but a label pill occupies area around its point, and another route's vertical run
  // may legally cross the same corridor region. Each labeled connection's pill slides
  // along its own runs — horizontal runs first, then vertical runs (each longest
  // first, scanning outward from the run's midpoint in fixed steps) — to the first
  // spot clear of every unrelated route segment, every node bound, and every
  // already-placed pill. Processing order is plans order (= doc.connections order),
  // so identical documents place identical labels.
  const LABEL_CLEAR = 3;
  const rectsOverlap = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
  const nodeBounds = [];
  positions.forEach((point, id) => {
    const m = metrics.get(id);
    nodeBounds.push({
      minX: point.x - m.width / 2, maxX: point.x + m.width / 2,
      minY: point.y - m.height / 2, maxY: point.y + m.height / 2
    });
  });
  const segmentBoundsByConn = new Map();
  routes.forEach((route, id) => {
    const segs = [];
    for (let i = 0; i < route.points.length - 1; i++) {
      const a = route.points[i];
      const b = route.points[i + 1];
      segs.push({
        minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x),
        minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y)
      });
    }
    segmentBoundsByConn.set(id, segs);
  });
  const placedPills = [];
  plans.forEach(plan => {
    const conn = plan.conn;
    if (!conn.label) return;
    const route = routes.get(conn.id);
    if (!route) return;
    const pill = labelPill(conn.label);
    const pillAt = (x, yy) => ({
      minX: x - pill.w / 2 - LABEL_CLEAR, maxX: x + pill.w / 2 + LABEL_CLEAR,
      minY: yy - pill.h / 2 - LABEL_CLEAR, maxY: yy + pill.h / 2 + LABEL_CLEAR
    });
    const isClear = rect => {
      for (const bound of nodeBounds) if (rectsOverlap(rect, bound)) return false;
      for (const [otherId, segs] of segmentBoundsByConn) {
        if (otherId === conn.id) continue;
        for (const seg of segs) if (rectsOverlap(rect, seg)) return false;
      }
      for (const placed of placedPills) if (rectsOverlap(rect, placed)) return false;
      return true;
    };
    const hRuns = [];
    const vRuns = [];
    for (let i = 0; i < route.points.length - 1; i++) {
      const a = route.points[i];
      const b = route.points[i + 1];
      if (Math.abs(a.y - b.y) <= 0.01) {
        hRuns.push({ y: a.y, minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), len: Math.abs(b.x - a.x) });
      } else if (Math.abs(a.x - b.x) <= 0.01) {
        vRuns.push({ x: a.x, minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y), len: Math.abs(b.y - a.y) });
      }
    }
    hRuns.sort((a, b) => b.len - a.len);
    vRuns.sort((a, b) => b.len - a.len);
    // Scan a run outward from its midpoint in fixed 8px steps (clamped so the pill
    // stays on the run); toPoint maps the scanned coordinate to a pill center.
    const scanSpan = (lo, hi, mid, toPoint) => {
      for (let offset = 0; offset <= hi - lo + 8; offset += 8) {
        for (const sign of offset === 0 ? [1] : [1, -1]) {
          const v = Math.max(lo, Math.min(hi, mid + sign * offset));
          const point = toPoint(v);
          if (isClear(pillAt(point.x, point.y))) return point;
        }
      }
      return null;
    };
    let chosen = null;
    for (const run of hRuns) {
      const mid = (run.minX + run.maxX) / 2;
      chosen = scanSpan(Math.min(run.minX + pill.w / 2, mid), Math.max(run.maxX - pill.w / 2, mid), mid,
        x => ({ x, y: run.y }));
      if (chosen) break;
    }
    // Horizontal runs can ALL be blocked: in a branch fan the sibling drops sit one
    // PORT_SPREAD (20px) apart while pills are far wider, so a deeper sibling's
    // vertical drop covers every spot a short run offers. The route's own VERTICAL
    // runs (e.g. the drop into the target) are tried next — the pill stays attached
    // to its own line instead of silently defaulting onto the crossing route.
    if (!chosen) {
      for (const run of vRuns) {
        const mid = (run.minY + run.maxY) / 2;
        chosen = scanSpan(Math.min(run.minY + pill.h / 2, mid), Math.max(run.maxY - pill.h / 2, mid), mid,
          yy => ({ x: run.x, y: yy }));
        if (chosen) break;
      }
    }
    // No on-the-route spot is clear (a crowded corridor): nudge the pill just off its
    // own run instead of silently leaving it on top of a crossing route.
    if (!chosen) {
      outer:
      for (const run of hRuns) {
        const mid = (run.minX + run.maxX) / 2;
        const lo = Math.min(run.minX + pill.w / 2, mid);
        const hi = Math.max(run.maxX - pill.w / 2, mid);
        for (const dyStep of [1, -1, 2, -2]) {
          const yy = run.y + dyStep * (pill.h / 2 + 6);
          chosen = scanSpan(lo, hi, mid, x => ({ x, y: yy }));
          if (chosen) break outer;
        }
      }
    }
    if (chosen) route.labelPoint = chosen;
    placedPills.push(pillAt(route.labelPoint.x, route.labelPoint.y));
  });

  // Transposed variant: swap every coordinate (and metric) back to real space.
  // Manual overrides below are stored in real space, so this happens first.
  if (transpose) {
    positions.forEach((point, id) => positions.set(id, { x: point.y, y: point.x }));
    routes.forEach(route => {
      route.points = route.points.map(point => ({ x: point.y, y: point.x }));
      route.labelPoint = { x: route.labelPoint.y, y: route.labelPoint.x };
      route.handlePoint = { x: route.handlePoint.y, y: route.handlePoint.x };
      route.handleDirection = route.handleDirection === "x" ? "y" : "x";
    });
    metrics.forEach((m, id) => metrics.set(id, swapMetrics(m)));
  }

  // Manual overrides (PRODUCT_CONTRACT.md §2.5) layer on top of the computed
  // arrangement per node. They are applied AFTER route computation on purpose: the
  // pure structural routes above stay untouched, and rerouteEdges() falls back to
  // the live elbow router for any connection touching an overridden node.
  positions.forEach((_, id) => {
    const override = doc.overrides && doc.overrides.positions ? doc.overrides.positions[id] : null;
    if (override && Number.isFinite(override.x) && Number.isFinite(override.y)) {
      positions.set(id, { x: override.x, y: override.y });
    }
  });

  return {
    positions,
    metrics,
    substepsByParent,
    stepsSorted,
    routes,
    rows,
    width: transpose ? height : width,
    height: transpose ? width : height
  };
}

// Serializable snapshot of the Smart Snake result for scripted determinism testing
// (window.__MERMAID_STUDIO_TEST__.computeSmartSnake): two calls with the same document
// must produce identical JSON, on any window size.
function snakeLayoutSnapshot(doc) {
  const layout = computeSmartSnakeLayout(doc);
  const round = value => Math.round(value * 100) / 100;
  const positions = {};
  layout.positions.forEach((point, id) => { positions[id] = { x: round(point.x), y: round(point.y) }; });
  const sizes = {};
  layout.metrics.forEach((m, id) => { sizes[id] = { width: round(m.width), height: round(m.height) }; });
  const routes = {};
  layout.routes.forEach((route, id) => {
    routes[id] = { kind: route.kind, points: route.points.map(point => [round(point.x), round(point.y)]) };
  });
  return {
    width: round(layout.width),
    height: round(layout.height),
    rows: layout.rows.map(row => ({
      dir: row.dir,
      phaseId: row.phaseId,
      steps: row.steps.map(step => step.id)
    })),
    positions,
    sizes,
    routes
  };
}

// Layout dispatcher for the visible arrangement menu (task 05):
//   smart-snake — the phase 04 boustrophedon arrangement with precomputed routes;
//   vertical    — the same engine transposed: steps read TOP TO BOTTOM in columns,
//                 with the full corridor/lane routing guarantees (matches the menu
//                 copy "everything flows top to bottom");
//   horizontal  — the same engine without row reversal: steps read LEFT TO RIGHT
//                 on every row (matches "everything flows left to right");
//   freeform    — deterministic Smart Snake base coordinates, but no precomputed
//                 routes: on entering Freeform every node's coordinate is frozen
//                 as a position override (see setArrangement), nothing re-flows on
//                 its own, and every connection uses the live elbow router.
// Per PRODUCT_CONTRACT.md §2.5, switching modes recomputes coordinates only and
// manual overrides always win per node.
function computeStudioLayout(doc) {
  const mode = doc.layoutMode || "smart-snake";
  if (mode === "vertical") return computeSmartSnakeLayout(doc, { serpentine: false, transpose: true });
  if (mode === "horizontal") return computeSmartSnakeLayout(doc, { serpentine: false });
  if (mode === "freeform") {
    const layout = computeSmartSnakeLayout(doc);
    layout.routes = null;
    return layout;
  }
  return computeSmartSnakeLayout(doc);
}

// Renders the full native Studio scene from the authoritative document, then wires the
// existing interaction code (selection, drag, badges, routing) onto the new elements.
function renderStudioScene() {
  const doc = app.doc;
  const layout = computeStudioLayout(doc);
  // Precomputed Smart Snake polylines (if the active arrangement produced them);
  // rerouteEdges() consumes these for untouched connections and falls back to the
  // live elbow router for anything under manual influence.
  app.layoutRoutes = layout.routes || null;

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ms-studio-scene");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", app.title || "Process diagram");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("text-rendering", "optimizeLegibility");
  svg.setAttribute("shape-rendering", "geometricPrecision");

  const title = document.createElementNS(SVG_NS, "title");
  title.textContent = app.title || "Process diagram";
  svg.appendChild(title);

  const defs = document.createElementNS(SVG_NS, "defs");
  const marker = document.createElementNS(SVG_NS, "marker");
  marker.setAttribute("id", "ms-arrowhead");
  marker.setAttribute("viewBox", "0 0 10 10");
  marker.setAttribute("refX", "9");
  marker.setAttribute("refY", "5");
  marker.setAttribute("markerWidth", "7");
  marker.setAttribute("markerHeight", "7");
  marker.setAttribute("orient", "auto-start-reverse");
  marker.setAttribute("markerUnits", "userSpaceOnUse");
  const arrowPath = document.createElementNS(SVG_NS, "path");
  arrowPath.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
  arrowPath.setAttribute("fill", STUDIO_EDGE_COLOR);
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svg.appendChild(defs);

  // Paint order: phase outlines and substep clusters underneath, then connections,
  // then nodes on top.
  const layers = {};
  for (const name of ["ms-phases", "ms-substep-clusters", "ms-substep-links", "ms-edges", "ms-nodes"]) {
    const layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("class", name);
    svg.appendChild(layer);
    layers[name] = layer;
  }

  app.nodeLabels = {};
  layout.stepsSorted.forEach(step => {
    const pos = layout.positions.get(step.id);
    if (!pos) return;
    layers["ms-nodes"].appendChild(buildStudioNode(step, "step", pos));
    app.nodeLabels[step.id] = step.label || step.id;
  });
  layout.substepsByParent.forEach(list => list.forEach(sub => {
    const pos = layout.positions.get(sub.id);
    if (!pos) return;
    layers["ms-nodes"].appendChild(buildStudioNode(sub, "substep", pos));
    app.nodeLabels[sub.id] = sub.label || sub.id;
  }));

  els.canvas.replaceChildren(svg);
  app.currentSvg = svg;

  // Badge geometry and interactivity need the elements attached to the live DOM.
  const groups = getNodeGroups(svg);
  groups.forEach(group => {
    const id = group.dataset.msNodeId;
    if (!id) return;
    addBadge(group, id);
    makeNodeInteractive(group, id, svg);
  });

  rerouteEdges(svg); // draws connections + phase/substep overlays
  updateStudioViewBox(svg);
  applySelectionToSvg();
  updateStats(groups.length);
  updateLayoutState();
  updateVisualBuilderUi();
  applyCanvasTransform();
}

function updateStudioViewBox(svg) {
  let box = null;
  try {
    box = svg.getBBox();
  } catch {}
  if (!box || !box.width || !box.height) {
    svg.setAttribute("viewBox", "0 0 800 600");
    return;
  }
  const pad = 60;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + pad * 2} ${box.height + pad * 2}`);
}

// Shared connection-label pill metrics: long labels wrap to multiple lines (max
// ~38 chars per line) so a sentence-length label becomes a compact block instead
// of a metre-wide strip that no corridor could ever place clear of other routes.
// The LAYOUT reservations (Smart Snake Pass C, corridor lane sizing) and the
// RENDERED pill below both use exactly this function, so reserved space always
// equals drawn pixels.
function edgeLabelPillMetrics(label, fontSize, fontStack = studioFontStack()) {
  const lines = labelLines(autoWrapText(String(label ?? ""), 38));
  const lineHeight = Math.round(fontSize * 1.25);
  const w = Math.max(...lines.map(line => measureTextWidth(line, fontSize, 600, fontStack))) + 12;
  const h = lines.length === 1 ? fontSize + 10 : lines.length * lineHeight + 10;
  return { lines, lineHeight, w, h };
}

// Creates/updates one connection's floating label (background pill + text).
function updateEdgeLabel(edgeGroup, edge, labelPoint) {
  let labelGroup = edgeGroup.querySelector("g.ms-edge-label");
  if (!edge.label) {
    if (labelGroup) labelGroup.remove();
    return;
  }
  const fontSize = Math.max(12, (Number(app.fontSize) || 16) - 2);
  if (!labelGroup) {
    labelGroup = document.createElementNS(SVG_NS, "g");
    labelGroup.setAttribute("class", "ms-edge-label");
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("fill", STUDIO_LABEL_BG);
    rect.setAttribute("rx", "4");
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", "#3B475C");
    text.setAttribute("font-weight", "600");
    labelGroup.append(rect, text);
    edgeGroup.appendChild(labelGroup);
  }
  const rect = labelGroup.querySelector("rect");
  const text = labelGroup.querySelector("text");
  const m = edgeLabelPillMetrics(edge.label, fontSize);
  text.setAttribute("font-family", studioFontStack());
  text.setAttribute("font-size", String(fontSize));
  text.removeAttribute("y");
  if (text.getAttribute("data-label") !== edge.label) {
    text.setAttribute("data-label", edge.label);
    text.replaceChildren();
    m.lines.forEach((line, index) => {
      const tspan = document.createElementNS(SVG_NS, "tspan");
      tspan.setAttribute("x", "0");
      tspan.setAttribute("y", String((index - (m.lines.length - 1) / 2) * m.lineHeight + fontSize * 0.34));
      tspan.textContent = line;
      text.appendChild(tspan);
    });
  }
  rect.setAttribute("x", String(-m.w / 2));
  rect.setAttribute("y", String(-m.h / 2));
  rect.setAttribute("width", String(m.w));
  rect.setAttribute("height", String(m.h));
  labelGroup.setAttribute("transform", `translate(${labelPoint.x}, ${labelPoint.y})`);
}

// One phase member dragged far away must not stretch its phase outline over the
// whole scene (a mega-outline that falsely "contains" other phases' steps). Boxes
// whose removal collapses the outline dramatically AND that sit far from the
// remaining cluster are trimmed from the bounds and marked individually instead.
// Only bounds-extreme members are candidates, so the scan stays cheap during drags.
function trimOutlierBoxes(boxes) {
  if (boxes.length < 4) return { kept: boxes, outliers: [] };
  const boundsOf = list => ({
    minX: Math.min(...list.map(b => b.minX)),
    maxX: Math.max(...list.map(b => b.maxX)),
    minY: Math.min(...list.map(b => b.minY)),
    maxY: Math.max(...list.map(b => b.maxY))
  });
  const areaOf = b => Math.max(1, b.maxX - b.minX) * Math.max(1, b.maxY - b.minY);
  const rectGap = (a, b) => {
    const dx = Math.max(b.minX - a.maxX, a.minX - b.maxX, 0);
    const dy = Math.max(b.minY - a.maxY, a.minY - b.maxY, 0);
    return Math.hypot(dx, dy);
  };
  const kept = [...boxes];
  const outliers = [];
  for (let round = 0; round < 3 && kept.length >= 4; round++) {
    const full = boundsOf(kept);
    const fullArea = areaOf(full);
    let best = null;
    kept.forEach((box, index) => {
      // Only a box on the current bounds can shrink them by being removed.
      if (box.minX > full.minX + 0.5 && box.maxX < full.maxX - 0.5
        && box.minY > full.minY + 0.5 && box.maxY < full.maxY - 0.5) return;
      const rest = kept.filter((_, j) => j !== index);
      const restBounds = boundsOf(rest);
      const restArea = areaOf(restBounds);
      if (restArea / fullArea < 0.45 && rectGap(box, restBounds) > 180 && (!best || restArea < best.restArea)) {
        best = { index, restArea };
      }
    });
    if (!best) break;
    outliers.push(kept[best.index]);
    kept.splice(best.index, 1);
  }
  return { kept, outliers };
}

// Redraws phase outlines, substep cluster outlines, and the implicit substep-chain
// connectors from the CURRENT node positions in the scene, so they follow drags live.
// `geometry` (from collectSceneGeometry) is reused when supplied so overlay updates
// during a drag never re-measure the whole scene.
function updateStudioOverlays(svg, geometry = null) {
  const phaseLayer = svg.querySelector("g.ms-phases");
  const clusterLayer = svg.querySelector("g.ms-substep-clusters");
  const subLinkLayer = svg.querySelector("g.ms-substep-links");
  if (!phaseLayer || !clusterLayer || !subLinkLayer) return;
  const doc = app.doc;

  const geos = new Map();
  if (geometry) {
    geometry.boxById.forEach((box, id) => {
      geos.set(id, { geom: box.geom, shape: geometry.nodeShapeMap.get(id) || "rectangle" });
    });
  } else {
    getNodeGroups(svg).forEach(group => {
      const id = group.dataset.msNodeId;
      if (!id) return;
      geos.set(id, { geom: nodeGeometry(group), shape: getNodeShapeType(group) });
    });
  }
  const rectOf = id => {
    const entry = geos.get(id);
    if (!entry) return null;
    const g = entry.geom;
    return { minX: g.x - g.width / 2, maxX: g.x + g.width / 2, minY: g.y - g.height / 2, maxY: g.y + g.height / 2 };
  };

  const fontSize = Number(app.fontSize) || 16;

  phaseLayer.replaceChildren();
  [...doc.phases].sort((a, b) => a.sequence - b.sequence).forEach(phase => {
    const memberIds = doc.steps.filter(step => step.phaseId === phase.id).map(step => step.id);
    (doc.substeps || []).forEach(sub => {
      if (sub && memberIds.includes(sub.parentId)) memberIds.push(sub.id);
    });
    const boxes = memberIds.map(rectOf).filter(Boolean);
    if (!boxes.length) return;
    const { kept, outliers } = trimOutlierBoxes(boxes);
    const pad = 22;
    const titleH = 32;
    let minX = Math.min(...kept.map(b => b.minX)) - pad;
    let maxX = Math.max(...kept.map(b => b.maxX)) + pad;
    const titleWidth = measureTextWidth(phase.title || "", Math.max(13, fontSize - 2), 700, studioFontStack()) + 36;
    if (maxX - minX < titleWidth) {
      const center = (minX + maxX) / 2;
      minX = center - titleWidth / 2;
      maxX = center + titleWidth / 2;
    }
    const minY = Math.min(...kept.map(b => b.minY)) - pad - titleH;
    const maxY = Math.max(...kept.map(b => b.maxY)) + pad;

    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("class", "ms-phase");
    group.setAttribute("data-ms-phase-id", phase.id);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(minX));
    rect.setAttribute("y", String(minY));
    rect.setAttribute("width", String(maxX - minX));
    rect.setAttribute("height", String(maxY - minY));
    rect.setAttribute("rx", "10");
    rect.setAttribute("fill", "#F8FAFC");
    rect.setAttribute("stroke", "#CBD5E1");
    rect.setAttribute("stroke-width", "1.5");
    const titleBar = document.createElementNS(SVG_NS, "path");
    titleBar.setAttribute("class", "ms-phase-titlebar");
    titleBar.setAttribute("d", `M ${minX + 10} ${minY + 1} H ${maxX - 10} Q ${maxX - 1} ${minY + 1} ${maxX - 1} ${minY + 10} V ${minY + titleH} H ${minX + 1} V ${minY + 10} Q ${minX + 1} ${minY + 1} ${minX + 10} ${minY + 1} Z`);
    titleBar.setAttribute("fill", "#EAF2FF");
    const divider = document.createElementNS(SVG_NS, "path");
    divider.setAttribute("d", `M ${minX + 1} ${minY + titleH} H ${maxX - 1}`);
    divider.setAttribute("stroke", "#CBD5E1");
    divider.setAttribute("stroke-width", "1");
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("class", "ms-phase-title");
    text.setAttribute("x", String((minX + maxX) / 2));
    text.setAttribute("y", String(minY + 21));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", "#1E293B");
    text.setAttribute("font-family", studioFontStack());
    text.setAttribute("font-size", String(Math.max(13, fontSize - 2)));
    text.setAttribute("font-weight", "700");
    text.textContent = phase.title || "";
    group.append(rect, titleBar, divider, text);
    // A trimmed far-flung member still shows its membership: a dashed marker in the
    // phase's outline style rings the outlier instead of engulfing the whole scene.
    outliers.forEach(box => {
      const marker = document.createElementNS(SVG_NS, "rect");
      marker.setAttribute("class", "ms-phase-outlier");
      marker.setAttribute("x", String(box.minX - 8));
      marker.setAttribute("y", String(box.minY - 8));
      marker.setAttribute("width", String(box.maxX - box.minX + 16));
      marker.setAttribute("height", String(box.maxY - box.minY + 16));
      marker.setAttribute("rx", "10");
      marker.setAttribute("fill", "none");
      marker.setAttribute("stroke", "#CBD5E1");
      marker.setAttribute("stroke-width", "1.5");
      marker.setAttribute("stroke-dasharray", "6 4");
      group.appendChild(marker);
    });
    phaseLayer.appendChild(group);
  });

  clusterLayer.replaceChildren();
  subLinkLayer.replaceChildren();
  const byParent = new Map();
  (doc.substeps || []).forEach(sub => {
    if (!sub || typeof sub.id !== "string" || !geos.has(sub.id)) return;
    if (!byParent.has(sub.parentId)) byParent.set(sub.parentId, []);
    byParent.get(sub.parentId).push(sub);
  });
  byParent.forEach((subs, parentId) => {
    subs.sort((a, b) => (a.order || 0) - (b.order || 0));
    const boxes = subs.map(sub => rectOf(sub.id)).filter(Boolean);
    if (boxes.length) {
      const pad = 14;
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("class", "ms-substep-cluster");
      rect.setAttribute("data-parent-id", parentId);
      rect.setAttribute("x", String(Math.min(...boxes.map(b => b.minX)) - pad));
      rect.setAttribute("y", String(Math.min(...boxes.map(b => b.minY)) - pad));
      rect.setAttribute("width", String(Math.max(...boxes.map(b => b.maxX)) - Math.min(...boxes.map(b => b.minX)) + pad * 2));
      rect.setAttribute("height", String(Math.max(...boxes.map(b => b.maxY)) - Math.min(...boxes.map(b => b.minY)) + pad * 2));
      rect.setAttribute("rx", "10");
      rect.setAttribute("fill", "rgba(148,163,184,.08)");
      rect.setAttribute("stroke", "#94A3B8");
      rect.setAttribute("stroke-width", "1.2");
      rect.setAttribute("stroke-dasharray", "5 4");
      clusterLayer.appendChild(rect);
    }
    // Implicit chain connectors (parent → first substep → next…), derived from
    // parentId + order per PRODUCT_CONTRACT.md §2.2 — never authored as connections.
    const chain = [parentId, ...subs.map(sub => sub.id)];
    for (let i = 0; i < chain.length - 1; i++) {
      const fromEntry = geos.get(chain[i]);
      const toEntry = geos.get(chain[i + 1]);
      if (!fromEntry || !toEntry) continue;
      const start = boundaryPoint(fromEntry.geom, toEntry.geom, fromEntry.shape);
      const end = boundaryPoint(toEntry.geom, fromEntry.geom, toEntry.shape);
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("class", "ms-substep-link");
      path.setAttribute("d", `M ${start.x} ${start.y} L ${end.x} ${end.y}`);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", STUDIO_EDGE_COLOR);
      path.setAttribute("stroke-width", "1.5");
      path.setAttribute("stroke-dasharray", "4 3");
      path.setAttribute("marker-end", "url(#ms-arrowhead)");
      subLinkLayer.appendChild(path);
    }
  });
}

// Post-processes a mermaid.render() result. Used ONLY for the legacy/import rendering
// path (legacy-mode documents and hand-typed Mermaid previews) — Studio-native documents
// go through renderStudioScene() instead and never touch Mermaid's generated markup.
function prepareSvg(svg) {
  app.currentSvg = svg;
  app.layoutRoutes = null; // mermaid-rendered scenes have no precomputed Studio routes
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", app.title || "Mermaid process diagram");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("text-rendering", "optimizeLegibility");
  svg.setAttribute("shape-rendering", "geometricPrecision");
  svg.removeAttribute("height");
  svg.removeAttribute("width");
  svg.style.maxWidth = "none";
  svg.style.width = "100%";
  svg.style.height = "100%";

  const oldTitle = svg.querySelector(":scope > title");
  if (oldTitle) oldTitle.remove();
  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  title.textContent = app.title || "Mermaid process diagram";
  svg.insertBefore(title, svg.firstChild);

  const nodes = getNodeGroups(svg);
  app.nodeLabels = {};

  nodes.forEach(group => {
    const id = nodeIdForGroup(group);
    if (!id) return;
    group.dataset.msNodeId = id;
    app.nodeLabels[id] = nodeText(group) || id;

    // SVG DOM Text Auto-Fitting Post-Processing
    const shape = group.querySelector(".label-container, rect, polygon, circle, ellipse, path");
    const textEls = group.querySelectorAll("text");
    if (shape && textEls.length) {
      try {
        let maxTextWidth = 0;
        textEls.forEach(t => {
          const tb = t.getBBox();
          if (tb.width > maxTextWidth) maxTextWidth = tb.width;
        });
        const sb = shape.getBBox();
        const requiredWidth = maxTextWidth + 36;
        if (shape.tagName.toLowerCase() === "rect" && sb.width < requiredWidth) {
          const extra = requiredWidth - sb.width;
          shape.setAttribute("width", String(requiredWidth));
          shape.setAttribute("x", String(sb.x - extra / 2));
        }
      } catch {}
    }

    applyManualPosition(group, id);
    addBadge(group, id);
    makeNodeInteractive(group, id, svg);
  });

  applySelectionToSvg();
  if (Object.keys(app.doc.overrides.positions).length) rerouteEdges(svg);
  updateStats(nodes.length);
  updateLayoutState();
  updateVisualBuilderUi();
  applyCanvasTransform();
}

// Maps the current SVG scene's viewBox into canvas-local CSS pixels (before the
// pan/zoom transform is applied). The SVG fills the canvas (100% x 100%) with the
// default preserveAspectRatio "xMidYMid meet", so one uniform scale factor plus a
// centering offset fully describe where the scene lands in CSS space. Because
// updateStudioViewBox keeps the viewBox equal to the padded content bounds (and
// mermaid does the same for legacy renders), this box IS the content box — the
// fix for the pre-phase-07 quirk where fit/clamp math mixed SVG userspace units
// with CSS pixels.
function sceneCssMapping() {
  const svg = app.currentSvg;
  const wrapper = els.canvasWrapper;
  if (!svg || !wrapper) return null;
  const cw = wrapper.clientWidth;
  const ch = wrapper.clientHeight;
  if (cw <= 0 || ch <= 0) return null;
  const vb = svgViewBox(svg);
  if (!vb.width || !vb.height) return null;
  const s = Math.min(cw / vb.width, ch / vb.height);
  // Studio scenes pad their viewBox 60 userspace units past the content bounds
  // (updateStudioViewBox). The clamp math needs REAL content extents — at high
  // zoom that padding maps to hundreds of CSS px, and a "visible sliver" made
  // entirely of padding is a blank canvas.
  const padUnits = svg.classList.contains("ms-studio-scene") ? 60 : 0;
  const pad = Math.min(padUnits * s, vb.width * s / 2, vb.height * s / 2);
  return {
    s,                                // CSS px per SVG userspace unit (at zoom 1)
    tx: (cw - vb.width * s) / 2,      // scene's CSS x offset inside the canvas
    ty: (ch - vb.height * s) / 2,     // scene's CSS y offset inside the canvas
    width: vb.width * s,              // scene box width in CSS px (at zoom 1)
    height: vb.height * s,            // scene box height in CSS px (at zoom 1)
    pad,                              // padding share of the box, in CSS px (at zoom 1)
    cw,
    ch
  };
}

function applyCanvasTransform() {
  if (!els.canvas) return;

  // Continuous macro→micro vector navigation: 5% through 2000%.
  app.zoomScale = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, app.zoomScale));

  // Content-aware pan clamping: at any zoom level, keep at least a 64px sliver of
  // the ACTUAL scene content — the viewBox minus its blank padding ring — inside
  // the viewport, so content can never be panned irretrievably offscreen (a sliver
  // of pure padding is a blank canvas, not visible content). Falls back to the old
  // viewport-proportional clamp only when no scene is mounted yet.
  const mapping = sceneCssMapping();
  if (mapping) {
    const z = app.zoomScale;
    const pad = mapping.pad || 0;
    const contentW = Math.max(1, mapping.width - pad * 2);
    const contentH = Math.max(1, mapping.height - pad * 2);
    const minVisX = Math.min(64, contentW * z);
    const minVisY = Math.min(64, contentH * z);
    const minPanX = minVisX - z * (mapping.tx + pad + contentW);
    const maxPanX = mapping.cw - minVisX - z * (mapping.tx + pad);
    const minPanY = minVisY - z * (mapping.ty + pad + contentH);
    const maxPanY = mapping.ch - minVisY - z * (mapping.ty + pad);
    app.panX = Math.max(minPanX, Math.min(maxPanX, app.panX));
    app.panY = Math.max(minPanY, Math.min(maxPanY, app.panY));
  } else if (els.canvasWrapper) {
    const rect = els.canvasWrapper.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      app.panX = Math.max(-rect.width * 0.8, Math.min(rect.width * 0.8, app.panX));
      app.panY = Math.max(-rect.height * 0.8, Math.min(rect.height * 0.8, app.panY));
    }
  }

  els.canvas.style.transform = `translate(${app.panX}px, ${app.panY}px) scale(${app.zoomScale})`;

  if (els.zoomResetBtn) {
    els.zoomResetBtn.textContent = `${Math.round(app.zoomScale * 100)}%`;
  }
}

/* --- Canvas interaction fast path -------------------------------------
   High-frequency gestures (trackpad wheel streams, pointer drags) coalesce
   their DOM writes to one applyCanvasTransform() per animation frame, and
   flip the wrapper into `.is-interacting` while a gesture is live. The class
   promotes the canvas to a compositor layer (cheap motion), suspends scene
   hover hit-testing and per-shape transitions, and drops text to fast
   rendering. ~170ms after the last gesture event the class comes off, the
   layer demotes, pan snaps to whole device pixels, and the browser
   re-rasterizes the scene crisp at the current zoom — fast while moving,
   sharp the moment it stops. */
let canvasTransformQueued = false;
function scheduleCanvasTransform() {
  if (canvasTransformQueued) return;
  canvasTransformQueued = true;
  requestAnimationFrame(() => {
    canvasTransformQueued = false;
    applyCanvasTransform();
  });
}

let canvasInteractionIdleTimer = null;
function pulseCanvasInteraction() {
  if (els.canvasWrapper) {
    els.canvasWrapper.classList.remove("is-settled");
    if (!els.canvasWrapper.classList.contains("is-interacting")) {
      els.canvasWrapper.classList.add("is-interacting");
    }
  }
  if (canvasInteractionIdleTimer) clearTimeout(canvasInteractionIdleTimer);
  canvasInteractionIdleTimer = setTimeout(settleCanvasInteraction, 170);
}
function settleCanvasInteraction() {
  canvasInteractionIdleTimer = null;
  if (!els.canvasWrapper) return;
  els.canvasWrapper.classList.remove("is-interacting");
  // Whole-device-pixel resting position: fractional pan offsets soften every
  // glyph and hairline in the scene once the crisp re-raster happens.
  const dpr = window.devicePixelRatio || 1;
  app.panX = Math.round(app.panX * dpr) / dpr;
  app.panY = Math.round(app.panY * dpr) / dpr;
  applyCanvasTransform();
  // One demotion at rest = one crisp re-raster at the current zoom.
  els.canvasWrapper.classList.add("is-settled");
}

function fitDiagramToCanvas(options = {}) {
  if (!app.currentSvg || !els.canvasWrapper) return;
  cancelCameraFlight();

  // Refresh the scene viewBox first so Fit covers nodes dragged beyond the last
  // rendered bounds (Studio scenes only; mermaid legacy SVGs own their viewBox).
  if (app.currentSvg.classList.contains("ms-studio-scene")) {
    updateStudioViewBox(app.currentSvg);
  }

  const mapping = sceneCssMapping();
  if (!mapping) return;

  const padding = 32;
  const availW = Math.max(80, mapping.cw - padding * 2);
  const availH = Math.max(80, mapping.ch - padding * 2);
  const fitScale = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, Math.min(availW / mapping.width, availH / mapping.height)));

  app.zoomScale = fitScale;
  app.panX = (mapping.cw - mapping.width * fitScale) / 2 - mapping.tx * fitScale;
  app.panY = (mapping.ch - mapping.height * fitScale) / 2 - mapping.ty * fitScale;

  applyCanvasTransform();
  if (!options.silent) toast("Fitted diagram to view", "good");
}

function zoomCanvasIn() {
  if (!els.canvasWrapper) return;
  cancelCameraFlight();
  const rect = els.canvasWrapper.getBoundingClientRect();
  const mouseX = rect.width / 2;
  const mouseY = rect.height / 2;

  const oldScale = app.zoomScale;
  const newScale = Math.min(MAX_CANVAS_ZOOM, oldScale * 1.2);
  if (newScale !== oldScale) {
    const k = newScale / oldScale;
    app.panX = mouseX - k * (mouseX - app.panX);
    app.panY = mouseY - k * (mouseY - app.panY);
    app.zoomScale = newScale;
    applyCanvasTransform();
  }
}

function zoomCanvasOut() {
  if (!els.canvasWrapper) return;
  cancelCameraFlight();
  const rect = els.canvasWrapper.getBoundingClientRect();
  const mouseX = rect.width / 2;
  const mouseY = rect.height / 2;

  const oldScale = app.zoomScale;
  const newScale = Math.max(MIN_CANVAS_ZOOM, oldScale / 1.2);
  if (newScale !== oldScale) {
    const k = newScale / oldScale;
    app.panX = mouseX - k * (mouseX - app.panX);
    app.panY = mouseY - k * (mouseY - app.panY);
    app.zoomScale = newScale;
    applyCanvasTransform();
  }
}

function resetCanvasZoom() {
  cancelCameraFlight();
  app.zoomScale = 1.0;
  const mapping = sceneCssMapping();
  if (mapping) {
    // Center the scene content in the viewport at 100%.
    app.panX = (mapping.cw - mapping.width) / 2 - mapping.tx;
    app.panY = (mapping.ch - mapping.height) / 2 - mapping.ty;
  } else {
    app.panX = 0;
    app.panY = 0;
  }
  applyCanvasTransform();
  toast("Reset zoom to 100%");
}

/* --- Briefing camera engine -------------------------------------------
   A briefing stop is a named rectangle in SVG userspace — the exact region of
   the scene that was visible when the stop was captured. Userspace is the one
   coordinate system that survives window resizes, Split/Full Canvas toggles,
   and projector hookups: the camera re-derives concrete pan/zoom values from
   the live sceneCssMapping() every time a stop is applied, so a stop framed on
   a laptop shows the same content on any screen. */

// The scene rectangle (SVG userspace) currently visible in the canvas viewport.
function currentViewportRect() {
  const mapping = sceneCssMapping();
  const svg = app.currentSvg;
  if (!mapping || !svg) return null;
  const vb = svgViewBox(svg);
  const z = app.zoomScale;
  if (!Number.isFinite(z) || z <= 0) return null;
  // Inverse of the render mapping: css = z * (tx + (u - vb.x) * s) + pan.
  const userX = cssX => vb.x + ((cssX - app.panX) / z - mapping.tx) / mapping.s;
  const userY = cssY => vb.y + ((cssY - app.panY) / z - mapping.ty) / mapping.s;
  const x1 = userX(0);
  const y1 = userY(0);
  const x2 = userX(mapping.cw);
  const y2 = userY(mapping.ch);
  const rect = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
  if (![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
  return rect;
}

// Pan/zoom values that center the given userspace rect in the viewport ("meet"
// fit — the whole rect is visible, letterboxed on the shorter axis).
function viewportForRect(rect) {
  const mapping = sceneCssMapping();
  const svg = app.currentSvg;
  if (!mapping || !svg || !rect || !(rect.width > 0) || !(rect.height > 0)) return null;
  const vb = svgViewBox(svg);
  const zoom = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM,
    Math.min(mapping.cw / (rect.width * mapping.s), mapping.ch / (rect.height * mapping.s))));
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return {
    zoomScale: zoom,
    panX: mapping.cw / 2 - zoom * (mapping.tx + (cx - vb.x) * mapping.s),
    panY: mapping.ch / 2 - zoom * (mapping.ty + (cy - vb.y) * mapping.s)
  };
}

let cameraFlightFrame = null;
function cancelCameraFlight() {
  if (cameraFlightFrame != null) {
    cancelAnimationFrame(cameraFlightFrame);
    cameraFlightFrame = null;
  }
}

function reducedMotionPreferred() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// Animated camera move to a userspace rect: the visible-rect center interpolates
// linearly while zoom interpolates in log space, so a long flight reads as one
// smooth pull-back-and-dive instead of a zoom that outruns the pan. Honors
// reduced motion (and options.animate === false) by jumping directly.
function flyToRect(rect, options = {}) {
  const target = viewportForRect(rect);
  if (!target) return false;
  cancelCameraFlight();
  const jump = options.animate === false || reducedMotionPreferred();
  const from = currentViewportRect();
  if (jump || !from) {
    app.zoomScale = target.zoomScale;
    app.panX = target.panX;
    app.panY = target.panY;
    applyCanvasTransform();
    return true;
  }
  const fromCx = from.x + from.width / 2;
  const fromCy = from.y + from.height / 2;
  const toCx = rect.x + rect.width / 2;
  const toCy = rect.y + rect.height / 2;
  const fromZoom = app.zoomScale;
  const toZoom = target.zoomScale;
  // Flight time grows gently with how far the camera travels (in units of the
  // destination view's own size) and how much the zoom changes, clamped to a
  // briefing-friendly 480–1200ms.
  const travel = Math.hypot(toCx - fromCx, toCy - fromCy) / Math.max(1, Math.min(rect.width, rect.height));
  const zoomHop = Math.abs(Math.log(toZoom / Math.max(1e-6, fromZoom)));
  const duration = Math.max(480, Math.min(1200, 480 + travel * 260 + zoomHop * 300));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const start = performance.now();
  const stepFrame = now => {
    cameraFlightFrame = null;
    const t = Math.min(1, (now - start) / duration);
    const e = ease(t);
    const zoom = Math.exp(Math.log(fromZoom) + (Math.log(toZoom) - Math.log(fromZoom)) * e);
    const cx = fromCx + (toCx - fromCx) * e;
    const cy = fromCy + (toCy - fromCy) * e;
    const mapping = sceneCssMapping();
    const svg = app.currentSvg;
    if (!mapping || !svg) return;
    const vb = svgViewBox(svg);
    app.zoomScale = zoom;
    app.panX = mapping.cw / 2 - zoom * (mapping.tx + (cx - vb.x) * mapping.s);
    app.panY = mapping.ch / 2 - zoom * (mapping.ty + (cy - vb.y) * mapping.s);
    if (t < 1) {
      pulseCanvasInteraction();
      applyCanvasTransform();
      cameraFlightFrame = requestAnimationFrame(stepFrame);
    } else {
      // Land exactly on the computed target, then settle to the crisp raster.
      app.zoomScale = toZoom;
      app.panX = target.panX;
      app.panY = target.panY;
      if (canvasInteractionIdleTimer) clearTimeout(canvasInteractionIdleTimer);
      settleCanvasInteraction();
    }
  };
  pulseCanvasInteraction();
  cameraFlightFrame = requestAnimationFrame(stepFrame);
  return true;
}

// Studio-native scenes tag every node group as g.ms-node; g.node only appears in the
// mermaid-rendered legacy/preview path.
function getNodeGroups(svg = app.currentSvg) {
  return svg ? Array.from(svg.querySelectorAll("g.ms-node, g.node")) : [];
}

function nodeIdForGroup(group) {
  // Studio-native nodes carry their opaque document ID as a stable data attribute.
  if (group.dataset && group.dataset.msNodeId) return group.dataset.msNodeId;
  // Mermaid-rendered legacy/preview fallback: derive from Mermaid's generated id.
  const explicit = group.getAttribute("data-id") || group.dataset.id || group.dataset.nodeId;
  if (explicit) return explicit;
  const raw = group.id || "";
  const match = raw.match(/flowchart-(.+?)-\d+$/);
  return match ? match[1] : raw.replace(/^flowchart-/, "") || null;
}

function nodeText(group) {
  return Array.from(group.querySelectorAll("text, tspan"))
    .filter(node => node.tagName.toLowerCase() !== "tspan" || !node.parentElement?.matches("text:has(tspan)"))
    .map(node => node.textContent.trim())
    .filter(Boolean)
    .join(" ") || group.textContent.trim();
}

function parseTranslate(transform) {
  const match = String(transform || "").match(/translate\(\s*(-?[\d.]+)(?:[ ,]+)(-?[\d.]+)\s*\)/);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
}

function nodeCenter(group) {
  return parseTranslate(group.getAttribute("transform"));
}

function applyManualPosition(group, id) {
  const position = app.doc.overrides.positions[id];
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
  group.setAttribute("transform", `translate(${position.x}, ${position.y})`);
}

function nodeShapeBBox(group) {
  const shape = group.querySelector(".label-container, rect, polygon, circle, ellipse, path");
  try {
    const box = shape?.getBBox();
    if (box && box.width > 0 && box.height > 0) {
      const groupMatrix = group.getCTM?.();
      const shapeMatrix = shape.getCTM?.();
      if (groupMatrix && shapeMatrix) {
        const relative = groupMatrix.inverse().multiply(shapeMatrix);
        const corners = [
          new DOMPoint(box.x, box.y),
          new DOMPoint(box.x + box.width, box.y),
          new DOMPoint(box.x + box.width, box.y + box.height),
          new DOMPoint(box.x, box.y + box.height)
        ].map(point => point.matrixTransform(relative));
        const xs = corners.map(point => point.x);
        const ys = corners.map(point => point.y);
        return {
          x: Math.min(...xs),
          y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys)
        };
      }
      return box;
    }
  } catch {}
  try {
    return group.getBBox();
  } catch {
    return { x: -55, y: -24, width: 110, height: 48 };
  }
}

function addBadge(group, id) {
  const kind = app.doc.badges[id];
  if (!kind || kind === "none") return;
  const ns = "http://www.w3.org/2000/svg";
  const box = nodeShapeBBox(group);
  const badge = document.createElementNS(ns, "g");
  const badgeX = box.x + box.width - 2;
  const badgeY = box.y - 4;
  badge.setAttribute("class", `ms-badge ms-badge-${kind}`);
  badge.setAttribute("transform", `translate(${badgeX} ${badgeY})`);
  badge.setAttribute("aria-label", `${kind} highlight`);

  const statusBadges = {
    critical: { label: "⚡ CRITICAL", fill: "#FEF2F2", border: "#EF4444", text: "#7F1D1D" },
    approved: { label: "✓ APPROVED", fill: "#ECFDF5", border: "#10B981", text: "#064E3B" },
    "fix-needed": { label: "⚠ FIX NEEDED", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
    loop: { label: "↺ LOOP", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" }
  };
  const status = statusBadges[kind];
  if (status) {
    const fontSize = 10;
    const width = Math.ceil(measureTextWidth(status.label, fontSize, 750, studioFontStack())) + 18;
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", String(-width)); rect.setAttribute("y", "-13");
    rect.setAttribute("width", String(width)); rect.setAttribute("height", "24");
    rect.setAttribute("rx", "12"); rect.setAttribute("fill", status.fill);
    rect.setAttribute("stroke", status.border); rect.setAttribute("stroke-width", "1.5");
    const text = document.createElementNS(ns, "text");
    text.setAttribute("x", String(-width / 2)); text.setAttribute("y", "4");
    text.setAttribute("text-anchor", "middle"); text.setAttribute("fill", status.text);
    text.setAttribute("font-family", studioFontStack()); text.setAttribute("font-size", String(fontSize));
    text.setAttribute("font-weight", "750"); text.setAttribute("letter-spacing", ".35");
    text.setAttribute("text-rendering", "optimizeLegibility"); text.textContent = status.label;
    badge.setAttribute("aria-label", status.label);
    badge.append(rect, text);
    group.appendChild(badge);
    return;
  }

  if (kind === "star") {
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("r", "13");
    circle.setAttribute("fill", "#FFF8E6");
    circle.setAttribute("stroke", "#D58A13");
    circle.setAttribute("stroke-width", "1.5");
    const star = document.createElementNS(ns, "path");
    star.setAttribute("d", "M0-9 2.65-3.65 8.56-2.78 4.28 1.39 5.29 7.28 0 4.5-5.29 7.28-4.28 1.39-8.56-2.78-2.65-3.65Z");
    star.setAttribute("fill", "#E59A1B");
    badge.append(circle, star);
  } else if (kind === "warning") {
    const triangle = document.createElementNS(ns, "path");
    triangle.setAttribute("d", "M0-13 13 10-13 10Z");
    triangle.setAttribute("fill", "#F7B84B");
    triangle.setAttribute("stroke", "#9E6209");
    triangle.setAttribute("stroke-width", "1.5");
    const mark = document.createElementNS(ns, "text");
    mark.setAttribute("x", "0"); mark.setAttribute("y", "6"); mark.setAttribute("text-anchor", "middle");
    mark.setAttribute("font-family", "Arial, sans-serif"); mark.setAttribute("font-size", "16"); mark.setAttribute("font-weight", "800");
    mark.setAttribute("fill", "#5E3B06"); mark.textContent = "!";
    badge.append(triangle, mark);
  } else if (kind === "check") {
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("r", "13"); circle.setAttribute("fill", "#258D68"); circle.setAttribute("stroke", "#166247"); circle.setAttribute("stroke-width", "1.5");
    const check = document.createElementNS(ns, "path");
    check.setAttribute("d", "M-6 0-2 5 7-6"); check.setAttribute("fill", "none"); check.setAttribute("stroke", "white"); check.setAttribute("stroke-width", "3"); check.setAttribute("stroke-linecap", "round"); check.setAttribute("stroke-linejoin", "round");
    badge.append(circle, check);
  } else if (kind === "stop") {
    const octagon = document.createElementNS(ns, "path");
    octagon.setAttribute("d", "M-5.5-13H5.5L13-5.5V5.5L5.5 13H-5.5L-13 5.5V-5.5Z");
    octagon.setAttribute("fill", "#CB4148"); octagon.setAttribute("stroke", "#8B242A"); octagon.setAttribute("stroke-width", "1.5");
    const mark = document.createElementNS(ns, "text");
    mark.setAttribute("x", "0"); mark.setAttribute("y", "6"); mark.setAttribute("text-anchor", "middle"); mark.setAttribute("font-family", "Arial, sans-serif"); mark.setAttribute("font-size", "16"); mark.setAttribute("font-weight", "800"); mark.setAttribute("fill", "white"); mark.textContent = "!";
    badge.append(octagon, mark);
  }
  group.appendChild(badge);
}

function makeNodeInteractive(group, id, svg) {
  group.setAttribute("tabindex", "0");
  group.setAttribute("role", "button");
  group.setAttribute("aria-label", `${app.nodeLabels[id] || id}. Enter or click to select; double-click to edit; drag or arrow keys to move.`);

  group.addEventListener("pointerdown", event => beginNodePointer(event, group, id, svg));
  group.addEventListener("dblclick", event => {
    event.stopPropagation();
    openEditNodeDialog(id);
  });
  group.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleNodeSelection(id, event.shiftKey || event.metaKey || event.ctrlKey);
      return;
    }
    const delta = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
    if (!delta) return;
    event.preventDefault();
    if (!app.selected.has(id)) toggleNodeSelection(id, false);
    const center = nodeCenter(group);
    const next = { x: center.x + delta[0], y: center.y + delta[1] };
    group.setAttribute("transform", `translate(${next.x}, ${next.y})`);
    app.doc.overrides.positions[id] = next;
    // Keyboard nudges only re-route the moved node's own edges (same incremental
    // path as pointer drags), so repeated arrow presses stay responsive at scale.
    rerouteEdges(svg, { onlyEdgeIds: edgeIdsTouchingNode(id) });
    pushHistory();
    scheduleSave();
    updateLayoutState();
  });
}

function clientToSvg(svg, clientX, clientY) {
  const point = new DOMPoint(clientX, clientY);
  const matrix = svg.getScreenCTM();
  return matrix ? point.matrixTransform(matrix.inverse()) : { x: clientX, y: clientY };
}

function svgViewBox(svg) {
  const vb = svg.viewBox?.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) return { x: vb.x, y: vb.y, width: vb.width, height: vb.height };
  const raw = (svg.getAttribute("viewBox") || "0 0 1000 700").split(/[ ,]+/).map(Number);
  return { x: raw[0] || 0, y: raw[1] || 0, width: raw[2] || 1000, height: raw[3] || 700 };
}

// The set of connection ids that touch one node — the only edges whose routes can
// change while that node moves.
function edgeIdsTouchingNode(id) {
  return new Set(app.doc.connections.filter(c => c.sourceId === id || c.targetId === id).map(c => c.id));
}

function beginNodePointer(event, group, id, svg) {
  if (event.button !== 0) return;
  event.preventDefault();
  event.stopPropagation();
  const additive = event.shiftKey || event.metaKey || event.ctrlKey;
  if (!app.selected.has(id) || additive) toggleNodeSelection(id, additive);
  const startPointer = clientToSvg(svg, event.clientX, event.clientY);
  const origin = nodeCenter(group);
  const box = svgViewBox(svg);
  let moved = false;
  // Per-move work is incremental: scene geometry is measured ONCE at drag start
  // (updated for just the dragged node each move) and only the dragged node's own
  // edges re-route per move — a full-scene pass at 150+ steps costs hundreds of
  // milliseconds per pointermove and froze dragging. pointerup runs one full pass.
  let dragGeometry = null;
  let dragEdgeIds = null;

  // Pointer events can arrive faster than the display refreshes (120Hz+
  // trackpads); coalesce the per-move reroute work to one pass per animation
  // frame so a fast drag never queues more routing than the screen can show.
  let dragPending = null;
  let dragFrameQueued = false;
  const applyDragFrame = () => {
    dragFrameQueued = false;
    if (!dragPending) return;
    const x = Math.max(box.x + 34, Math.min(box.x + box.width - 34, origin.x + dragPending.dx));
    const y = Math.max(box.y + 30, Math.min(box.y + box.height - 30, origin.y + dragPending.dy));
    dragPending = null;
    group.setAttribute("transform", `translate(${x}, ${y})`);
    app.doc.overrides.positions[id] = { x, y };
    updateSceneGeometryEntry(dragGeometry, id, x, y);
    rerouteEdges(svg, { geometry: dragGeometry, onlyEdgeIds: dragEdgeIds });
    updateLayoutState();
  };
  const onMove = moveEvent => {
    const point = clientToSvg(svg, moveEvent.clientX, moveEvent.clientY);
    const dx = point.x - startPointer.x;
    const dy = point.y - startPointer.y;
    if (!moved && Math.hypot(dx, dy) < 2.5) return;
    if (!moved) {
      dragGeometry = collectSceneGeometry(svg);
      dragEdgeIds = edgeIdsTouchingNode(id);
    }
    moved = true;
    els.canvasTip.classList.add("dismissed");
    pulseCanvasInteraction();
    dragPending = { dx, dy };
    if (!dragFrameQueued) {
      dragFrameQueued = true;
      requestAnimationFrame(applyDragFrame);
    }
  };

  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (moved) {
      applyDragFrame(); // land the final coalesced position before settling
      rerouteEdges(svg); // full pass: settle every route against the final position
      pushHistory();
      scheduleSave();
      toast("Manual position saved", "good");
    }
    if (canvasInteractionIdleTimer) clearTimeout(canvasInteractionIdleTimer);
    settleCanvasInteraction();
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp, { once: true });
  window.addEventListener("pointercancel", onUp, { once: true });
}

function clearCanvasSelection() {
  if (!app.selected.size && !app.selectedLink) return;
  const hadLink = Boolean(app.selectedLink);
  app.selected.clear();
  app.selectedLink = null;
  applySelectionToSvg();
  if (hadLink) rerouteEdges(); // removes the deselected connection's route handle
  updateSelectionUi();
  updateVisualBuilderUi();
}

function selectLink(linkId) {
  app.selected.clear();
  app.selectedLink = linkId;
  applySelectionToSvg();
  rerouteEdges(); // shows/positions the selected connection's route handle
  updateSelectionUi();
  updateVisualBuilderUi();
}

function toggleNodeSelection(id, additive) {
  const hadLink = Boolean(app.selectedLink);
  app.selectedLink = null;
  if (!additive) {
    app.selected.clear();
    app.selected.add(id);
  } else if (app.selected.has(id)) {
    app.selected.delete(id);
  } else {
    app.selected.add(id);
  }
  applySelectionToSvg();
  if (hadLink) rerouteEdges(); // removes the now-deselected connection's route handle
  updateSelectionUi();
  updateVisualBuilderUi();
}

function applySelectionToSvg() {
  getNodeGroups().forEach(group => {
    const id = group.dataset.msNodeId || nodeIdForGroup(group);
    group.classList.toggle("is-selected", app.selected.has(id));
    group.setAttribute("aria-pressed", app.selected.has(id) ? "true" : "false");
  });

  if (app.currentSvg) {
    const edges = parseEdges();
    edges.forEach(edge => {
      const isSel = app.selectedLink === edge.id;
      const hitPath = app.currentSvg.querySelector(`.ms-link-hit-path[data-link-id="${edge.id}"]`);
      if (hitPath) {
        hitPath.classList.toggle("is-selected-link-hit", isSel);
        const nextPath = hitPath.nextElementSibling;
        if (nextPath) nextPath.classList.toggle("is-selected-link", isSel);
      }
    });
  }
}

// Speaks a message through the visually-hidden polite aria-live region so
// screen-reader users hear state changes (selection, etc.) that are otherwise
// conveyed visually. Clearing first guarantees repeated identical messages are
// still announced.
function announce(message) {
  if (!els.srAnnouncer) return;
  els.srAnnouncer.textContent = "";
  window.setTimeout(() => {
    els.srAnnouncer.textContent = message;
  }, 30);
}

function announceSelectionChange(count, linkSelected) {
  const signature = linkSelected
    ? `link:${app.selectedLink}`
    : Array.from(app.selected).sort().join(",");
  if (signature === app.lastSelectionSignature) return;
  const hadPrevious = app.lastSelectionSignature !== "";
  app.lastSelectionSignature = signature;

  if (linkSelected) {
    const edge = parseEdges().find(e => e.id === app.selectedLink);
    if (edge) {
      const sourceName = app.nodeLabels[edge.source] || edge.source;
      const targetName = app.nodeLabels[edge.target] || edge.target;
      announce(`Selected connection from ${sourceName} to ${targetName}${edge.label ? `, labeled ${edge.label}` : ""}.`);
    } else {
      announce("Selected 1 connection.");
    }
  } else if (count === 1) {
    const id = Array.from(app.selected)[0];
    announce(`Selected ${app.nodeLabels[id] || stepLabel(id)}.`);
  } else if (count > 1) {
    announce(`${count} steps selected.`);
  } else if (hadPrevious) {
    announce("Selection cleared.");
  }
}

function updateSelectionUi() {
  const count = app.selected.size;
  const linkSelected = Boolean(app.selectedLink);
  announceSelectionChange(count, linkSelected);
  document.querySelectorAll("[data-selection-count]").forEach(element => {
    if (linkSelected) {
      element.textContent = "1 connection selected";
    } else {
      element.textContent = `${count} selected`;
    }
  });
  els.applyCustom.disabled = count === 0;
  document.querySelectorAll(".palette-button, .shape-choice, .highlight-choice").forEach(button => {
    button.disabled = count === 0;
  });
  if (count === 1) {
    const id = Array.from(app.selected)[0];
    const style = app.doc.nodeStyles[id];
    if (style) {
      els.activeColorChip.style.background = style.fill;
      els.activeColorChip.style.borderColor = style.border;
    }
    els.floatingToolbar.hidden = false;
  } else {
    els.floatingToolbar.hidden = true;
  }
}

// Position overrides that represent an actual user adjustment. Coordinates frozen
// automatically on entering Freeform (recorded in overrides.freeformBase and still
// matching it) are bookkeeping, not manual settings the user made.
function countManualPositionOverrides() {
  const positions = (app.doc.overrides || {}).positions || {};
  const base = (app.doc.overrides || {}).freeformBase || {};
  return Object.keys(positions).filter(id => {
    const frozen = base[id];
    const current = positions[id];
    return !(frozen && current && frozen.x === current.x && frozen.y === current.y);
  }).length;
}

function updateLayoutState() {
  const posCount = countManualPositionOverrides();
  const linkCount = Object.keys(app.doc.overrides.routes).length;
  const total = posCount + linkCount;
  els.layoutState.textContent = total ? `${total} manual ${total === 1 ? "setting" : "settings"}` : "Auto layout";
  els.layoutState.classList.toggle("manual", total > 0);
  els.resetLayout.disabled = total === 0;
}

// Reads connections directly from the authoritative Studio Document — never re-derived
// from Mermaid text. `id` is the connection's opaque, creation-time-stable ID (stable
// across reordering and across a second connection between the same two nodes; see
// PRODUCT_CONTRACT.md §2.3). `lineIndex` is each connection's position in the document's
// own connections array, which is exactly the order generateMermaidSource() emits edge
// lines in and therefore exactly the order mermaid.render() draws them in — the only
// correlation rerouteEdges() needs to match a connection to its rendered SVG path.
function parseEdges() {
  return app.doc.connections.map((conn, lineIndex) => ({
    id: conn.id,
    source: conn.sourceId,
    target: conn.targetId,
    label: conn.label || "",
    arrowType: conn.arrowType || "-->",
    lineIndex
  }));
}

function getNodeShapeType(group) {
  // Studio-native nodes declare their shape as a data attribute — no DOM inference.
  if (group.dataset && group.dataset.shape) {
    const declared = group.dataset.shape;
    if (declared === "diamond" || declared === "circle" || declared === "stadium") return declared;
    return "rectangle";
  }
  const shape = group.querySelector(".label-container, rect, polygon, circle, ellipse, path");
  if (!shape) return "rectangle";
  const tag = shape.tagName.toLowerCase();
  if (tag === "polygon") return "diamond";
  if (tag === "circle" || tag === "ellipse") return "circle";
  if (tag === "rect") {
    const rx = shape.getAttribute("rx");
    if (rx && Number(rx) > 12) return "stadium";
  }
  return "rectangle";
}

function lineSegmentIntersectsRect(x1, y1, x2, y2, minX, maxX, minY, maxY) {
  const minSegX = Math.min(x1, x2);
  const maxSegX = Math.max(x1, x2);
  const minSegY = Math.min(y1, y2);
  const maxSegY = Math.max(y1, y2);

  if (maxSegX < minX || minSegX > maxX || maxSegY < minY || minSegY > maxY) return false;
  return true;
}

function doesPathHitObstacle(x1, y1, midX, midY, x2, y2, sourceId, targetId, boxes) {
  for (const box of boxes) {
    if (box.id === sourceId || box.id === targetId) continue;
    const minX = box.minX - 6;
    const maxX = box.maxX + 6;
    const minY = box.minY - 6;
    const maxY = box.maxY + 6;

    if (lineSegmentIntersectsRect(x1, y1, midX, y1, minX, maxX, minY, maxY)) return true;
    if (lineSegmentIntersectsRect(midX, y1, midX, midY, minX, maxX, minY, maxY)) return true;
    if (lineSegmentIntersectsRect(midX, midY, x2, y2, minX, maxX, minY, maxY)) return true;
  }
  return false;
}

function polylineClearOfObstacles(points, sourceId, targetId, boxes) {
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i];
    const q = points[i + 1];
    for (const box of boxes) {
      if (box.id === sourceId || box.id === targetId) continue;
      if (lineSegmentIntersectsRect(p.x, p.y, q.x, q.y, box.minX - 6, box.maxX + 6, box.minY - 6, box.maxY + 6)) {
        return false;
      }
    }
  }
  return true;
}

// When BOTH simple elbow candidates hit obstacles, the live router used to pick one
// anyway and draw straight through unrelated nodes (loops in Freeform, long skips
// around dragged nodes). This searches outward from the pair's bounding band for a
// clear U-shaped detour — over/under the band first (matching the corridor
// convention: backward flow reads as travelling OUTSIDE the row), then around the
// sides — and returns the first clear route. A small per-connection stagger keeps
// two detours in the same area from lying exactly on top of each other.
function findClearElbowDetour(a, b, aShape, bShape, edge, boxes, bendOffset) {
  const spanMinX = Math.min(a.x - a.width / 2, b.x - b.width / 2);
  const spanMaxX = Math.max(a.x + a.width / 2, b.x + b.width / 2);
  const spanMinY = Math.min(a.y - a.height / 2, b.y - b.height / 2);
  const spanMaxY = Math.max(a.y + a.height / 2, b.y + b.height / 2);
  const stagger = (Number(edge.lineIndex) % 5 || 0) * 12;

  // First: the two elbow families with a SHIFTED middle leg, scanning outward from
  // the midpoint — this finds a clear channel between clusters/columns that the
  // exact-midpoint elbows missed.
  const start = boundaryPoint(a, b, aShape);
  const end = boundaryPoint(b, a, bShape);
  const midX0 = start.x + (end.x - start.x) / 2 + bendOffset;
  const midY0 = start.y + (end.y - start.y) / 2 + bendOffset;
  for (let ring = 1; ring <= 12; ring++) {
    for (const sign of [1, -1]) {
      const xM = midX0 + sign * ring * 32;
      const hPoints = [start, { x: xM, y: start.y }, { x: xM, y: end.y }, end];
      if (polylineClearOfObstacles(hPoints, edge.source, edge.target, boxes)) {
        const mid = { x: xM, y: (start.y + end.y) / 2 };
        return {
          d: `M ${hPoints.map(point => `${point.x} ${point.y}`).join(" L ")}`,
          labelPoint: mid,
          handlePoint: mid,
          handleDirection: "x"
        };
      }
      const yM = midY0 + sign * ring * 32;
      const vPoints = [start, { x: start.x, y: yM }, { x: end.x, y: yM }, end];
      if (polylineClearOfObstacles(vPoints, edge.source, edge.target, boxes)) {
        const mid = { x: (start.x + end.x) / 2, y: yM };
        return {
          d: `M ${vPoints.map(point => `${point.x} ${point.y}`).join(" L ")}`,
          labelPoint: mid,
          handlePoint: mid,
          handleDirection: "y"
        };
      }
    }
  }

  for (let ring = 0; ring < 10; ring++) {
    const dist = 34 + stagger + ring * 26;
    const candidates = [
      { axis: "y", value: spanMinY - dist },
      { axis: "y", value: spanMaxY + dist },
      { axis: "x", value: spanMinX - dist },
      { axis: "x", value: spanMaxX + dist }
    ];
    for (const candidate of candidates) {
      if (candidate.axis === "y") {
        const yD = candidate.value + bendOffset;
        const start = boundaryPoint(a, { x: a.x, y: yD }, aShape);
        const end = boundaryPoint(b, { x: b.x, y: yD }, bShape);
        const points = [start, { x: start.x, y: yD }, { x: end.x, y: yD }, end];
        if (polylineClearOfObstacles(points, edge.source, edge.target, boxes)) {
          const mid = { x: (start.x + end.x) / 2, y: yD };
          return {
            d: `M ${points.map(point => `${point.x} ${point.y}`).join(" L ")}`,
            labelPoint: mid,
            handlePoint: mid,
            handleDirection: "y"
          };
        }
      } else {
        const xD = candidate.value + bendOffset;
        const start = boundaryPoint(a, { x: xD, y: a.y }, aShape);
        const end = boundaryPoint(b, { x: xD, y: b.y }, bShape);
        const points = [start, { x: xD, y: start.y }, { x: xD, y: end.y }, end];
        if (polylineClearOfObstacles(points, edge.source, edge.target, boxes)) {
          const mid = { x: xD, y: (start.y + end.y) / 2 };
          return {
            d: `M ${points.map(point => `${point.x} ${point.y}`).join(" L ")}`,
            labelPoint: mid,
            handlePoint: mid,
            handleDirection: "x"
          };
        }
      }
    }
  }
  return null;
}

function makeRouteHandleDraggable(handleEl, linkId, handleDirection, initialPoint, svg) {
  handleEl.onpointerdown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    const startPointer = clientToSvg(svg, event.clientX, event.clientY);
    const existingOffset = Number(app.doc.overrides.routes[linkId]?.bendOffset || 0);
    // A bend drag moves exactly one connection: measure the scene once and
    // reroute only that edge per frame — a full-scene reroute per pointermove
    // is what made handle drags crawl on 100+ step documents.
    const dragGeometry = collectSceneGeometry(svg);
    const onlyThisEdge = new Set([linkId]);
    let bendFrameQueued = false;
    let bendPendingOffset = null;

    const onMove = (moveEvent) => {
      const point = clientToSvg(svg, moveEvent.clientX, moveEvent.clientY);
      const delta = handleDirection === "x" ? (point.x - startPointer.x) : (point.y - startPointer.y);
      bendPendingOffset = Math.round(existingOffset + delta);
      pulseCanvasInteraction();
      if (bendFrameQueued) return;
      bendFrameQueued = true;
      requestAnimationFrame(() => {
        bendFrameQueued = false;
        if (bendPendingOffset === null) return;
        app.doc.overrides.routes[linkId] = {
          ...(app.doc.overrides.routes[linkId] || {}),
          bendOffset: bendPendingOffset
        };
        bendPendingOffset = null;
        rerouteEdges(svg, { geometry: dragGeometry, onlyEdgeIds: onlyThisEdge });
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (bendPendingOffset !== null) {
        app.doc.overrides.routes[linkId] = {
          ...(app.doc.overrides.routes[linkId] || {}),
          bendOffset: bendPendingOffset
        };
        bendPendingOffset = null;
      }
      rerouteEdges(svg); // full pass so every neighboring route settles
      pushHistory();
      scheduleSave();
      updateLayoutState();
      toast("Adjusted route bend offset", "good");
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  };

  // Keyboard equivalent of the drag: arrow keys along the handle's axis adjust
  // the bend offset (Shift for larger jumps), so routing never requires a pointer.
  handleEl.onkeydown = (event) => {
    const step = event.shiftKey ? 40 : 10;
    let delta = 0;
    if (handleDirection === "x") {
      if (event.key === "ArrowLeft") delta = -step;
      else if (event.key === "ArrowRight") delta = step;
    } else {
      if (event.key === "ArrowUp") delta = -step;
      else if (event.key === "ArrowDown") delta = step;
    }
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const current = Number(app.doc.overrides.routes[linkId]?.bendOffset || 0);
    app.doc.overrides.routes[linkId] = {
      ...(app.doc.overrides.routes[linkId] || {}),
      bendOffset: current + delta
    };
    rerouteEdges(svg);
    pushHistory();
    scheduleSave();
    updateLayoutState();
  };
}

// Reads every node's live geometry (center, box, shape) from the scene ONCE, so
// routing and overlay code never re-measures the DOM per edge. During a drag the
// caller keeps one of these and updates just the dragged node's entry per move —
// the fix for whole-scene re-measurement making drags ~2 fps at 150+ steps.
function collectSceneGeometry(svg) {
  const nodeMap = new Map();
  const nodeShapeMap = new Map();
  const boxById = new Map();
  const allNodeBoxes = [];
  getNodeGroups(svg).forEach(group => {
    const id = group.dataset.msNodeId || nodeIdForGroup(group);
    if (!id) return;
    nodeMap.set(id, group);
    const geom = nodeGeometry(group);
    nodeShapeMap.set(id, getNodeShapeType(group));
    const box = {
      id,
      geom,
      minX: geom.x - geom.width / 2,
      maxX: geom.x + geom.width / 2,
      minY: geom.y - geom.height / 2,
      maxY: geom.y + geom.height / 2
    };
    boxById.set(id, box);
    allNodeBoxes.push(box);
  });
  return { nodeMap, nodeShapeMap, boxById, allNodeBoxes };
}

// Moves one node's cached geometry entry to a new center (drag/keyboard moves).
function updateSceneGeometryEntry(geometry, id, x, y) {
  const box = geometry.boxById.get(id);
  if (!box) return;
  box.geom.x = x;
  box.geom.y = y;
  box.minX = x - box.geom.width / 2;
  box.maxX = x + box.geom.width / 2;
  box.minY = y - box.geom.height / 2;
  box.maxY = y + box.geom.height / 2;
}

// Recomputes connection elbow routes, label placement, hit targets, and (when
// selected) route handles directly against the native Studio scene, keyed by each
// connection's opaque ID via data-link-id. The routing math (boundary points, elbow
// candidates, obstacle avoidance, bend offsets) is unchanged from the proven earlier
// implementation — only its DOM targeting moved off Mermaid's generated markup.
// No-ops on mermaid-rendered legacy/preview SVGs (they have no native edge layer).
// `options.geometry` supplies a pre-collected scene geometry; `options.onlyEdgeIds`
// restricts the pass to the given connections (the per-move drag path), leaving all
// untouched edges' DOM alone.
function rerouteEdges(svg = app.currentSvg, options = {}) {
  if (!svg) return;
  const edgeLayer = svg.querySelector("g.ms-edges");
  if (!edgeLayer) return;
  const { geometry = null, onlyEdgeIds = null } = options;

  const parsedEdges = parseEdges();
  const activeEdgeIds = new Set(parsedEdges.map(e => e.id));

  if (!onlyEdgeIds) {
    // Prune orphaned link settings
    for (const key of Object.keys(app.doc.overrides.routes)) {
      if (!activeEdgeIds.has(key)) delete app.doc.overrides.routes[key];
    }
  }

  const geo = geometry || collectSceneGeometry(svg);
  const nodeMap = geo.nodeMap;
  const nodeShapeMap = geo.nodeShapeMap;
  const allNodeBoxes = geo.allNodeBoxes;

  if (!onlyEdgeIds) {
    // Drop scene elements for connections that no longer exist in the document.
    Array.from(edgeLayer.querySelectorAll("g.ms-edge")).forEach(group => {
      if (!activeEdgeIds.has(group.getAttribute("data-link-id"))) group.remove();
    });
  }

  parsedEdges.forEach(edge => {
    if (onlyEdgeIds && !onlyEdgeIds.has(edge.id)) return;
    const sourceGroup = nodeMap.get(edge.source);
    const targetGroup = nodeMap.get(edge.target);
    if (!sourceGroup || !targetGroup) return;

    let edgeGroup = edgeLayer.querySelector(`g.ms-edge[data-link-id="${edge.id}"]`);
    let pathEl;
    if (!edgeGroup) {
      edgeGroup = document.createElementNS(SVG_NS, "g");
      edgeGroup.setAttribute("class", "ms-edge");
      edgeGroup.setAttribute("data-link-id", edge.id);
      const newHitPath = document.createElementNS(SVG_NS, "path");
      newHitPath.setAttribute("class", "ms-link-hit-path");
      newHitPath.setAttribute("fill", "none");
      newHitPath.setAttribute("stroke", "transparent");
      newHitPath.setAttribute("stroke-width", "18");
      pathEl = document.createElementNS(SVG_NS, "path");
      pathEl.setAttribute("class", "ms-edge-path");
      pathEl.setAttribute("fill", "none");
      pathEl.setAttribute("stroke", STUDIO_EDGE_COLOR);
      pathEl.setAttribute("marker-end", "url(#ms-arrowhead)");
      // Order matters: the hit path sits immediately before the visible path — the
      // hover/selection CSS and applySelectionToSvg() rely on that sibling structure.
      edgeGroup.append(newHitPath, pathEl);
      edgeLayer.appendChild(edgeGroup);
    } else {
      pathEl = edgeGroup.querySelector("path.ms-edge-path");
      if (!pathEl) return;
    }

    const a = geo.boxById.get(edge.source).geom;
    const b = geo.boxById.get(edge.target).geom;
    const aShape = nodeShapeMap.get(edge.source) || "rectangle";
    const bShape = nodeShapeMap.get(edge.target) || "rectangle";

    const settings = connectionSettings(edge.id);
    const routeMode = settings.route || "auto";
    const bendOffset = Number(settings.bendOffset || 0);
    edgeGroup.setAttribute("data-route-mode", routeMode);
    edgeGroup.setAttribute("data-route-width", settings.width || "normal");
    edgeGroup.setAttribute("data-route-corridor", settings.corridor || "auto");

    let d = "";
    let labelPoint = { x: 0, y: 0 };
    let handlePoint = { x: 0, y: 0 };
    let handleDirection = "x";

    // Precomputed Smart Snake polyline: used verbatim while the connection and both of
    // its endpoints are untouched by manual overrides, so the deterministic arrangement
    // renders exactly as computed. Any manual influence (a dragged endpoint node, a bend
    // offset, or a forced route mode) falls back to the live elbow router below.
    const pre = app.layoutRoutes ? app.layoutRoutes.get(edge.id) : null;
    const usePre = Boolean(
      pre
      && !app.doc.overrides.positions[edge.source]
      && !app.doc.overrides.positions[edge.target]
      && routeMode === "auto"
      && !bendOffset
    );
    if (usePre) edgeGroup.setAttribute("data-route-kind", pre.kind);
    else edgeGroup.removeAttribute("data-route-kind");

    if (usePre) {
      d = `M ${pre.points.map(point => `${point.x} ${point.y}`).join(" L ")}`;
      labelPoint = pre.labelPoint;
      handlePoint = pre.handlePoint;
      handleDirection = pre.handleDirection;
    } else if (edge.source === edge.target) {
      const sx = a.x + a.width / 2;
      const sy = a.y;
      const off = bendOffset;
      d = `M ${sx} ${sy} C ${sx + 55 + off} ${sy - 48}, ${sx + 55 + off} ${sy + 48}, ${sx} ${sy + 2}`;
      labelPoint = { x: sx + 47 + off, y: sy };
      handlePoint = { x: sx + 55 + off, y: sy };
      handleDirection = "x";
    } else {
      const start = boundaryPoint(a, b, aShape);
      const end = boundaryPoint(b, a, bShape);
      const dx = end.x - start.x;
      const dy = end.y - start.y;

      const hMidX = start.x + dx / 2 + (routeMode === "horizontal" || routeMode === "auto" ? bendOffset : 0);
      const hPath = `M ${start.x} ${start.y} L ${hMidX} ${start.y} L ${hMidX} ${end.y} L ${end.x} ${end.y}`;
      const hLabel = { x: hMidX, y: start.y + dy / 2 };
      const hObstacle = doesPathHitObstacle(start.x, start.y, hMidX, end.y, end.x, end.y, edge.source, edge.target, allNodeBoxes);

      const vMidY = start.y + dy / 2 + (routeMode === "vertical" || routeMode === "auto" ? bendOffset : 0);
      const vPath = `M ${start.x} ${start.y} L ${start.x} ${vMidY} L ${end.x} ${vMidY} L ${end.x} ${end.y}`;
      const vLabel = { x: start.x + dx / 2, y: vMidY };
      const vObstacle = doesPathHitObstacle(start.x, start.y, end.x, vMidY, end.x, end.y, edge.source, edge.target, allNodeBoxes);

      let useHorizontal = false;
      let detour = null;

      if (routeMode === "horizontal") {
        useHorizontal = true;
      } else if (routeMode === "vertical") {
        useHorizontal = false;
      } else if (hObstacle && !vObstacle) {
        useHorizontal = false;
      } else if (!hObstacle && vObstacle) {
        useHorizontal = true;
      } else if (hObstacle && vObstacle) {
        // Both elbows blocked: route around the obstacle band instead of drawing
        // through unrelated nodes (backward loops must never read as forward flow).
        detour = findClearElbowDetour(a, b, aShape, bShape, edge, allNodeBoxes, bendOffset);
        if (!detour) useHorizontal = Math.abs(dx) >= Math.abs(dy);
      } else {
        useHorizontal = Math.abs(dx) >= Math.abs(dy);
      }

      if (detour) {
        d = detour.d;
        labelPoint = detour.labelPoint;
        handlePoint = detour.handlePoint;
        handleDirection = detour.handleDirection;
      } else if (useHorizontal) {
        d = hPath;
        labelPoint = hLabel;
        handlePoint = { x: hMidX, y: start.y + dy / 2 };
        handleDirection = "x";
      } else {
        d = vPath;
        labelPoint = vLabel;
        handlePoint = { x: start.x + dx / 2, y: vMidY };
        handleDirection = "y";
      }
    }

    pathEl.setAttribute("d", d);
    const strokeWidth = settings.width === "thick" ? 4 : settings.width === "thin" ? 1 : 2;
    pathEl.setAttribute("stroke-width", String(strokeWidth));

    updateEdgeLabel(edgeGroup, edge, labelPoint);

    // Hit Path Overlay
    const hitPath = pathEl.previousElementSibling;
    hitPath.setAttribute("d", d);
    hitPath.setAttribute("data-link-id", edge.id);
    hitPath.setAttribute("tabindex", "0");
    hitPath.setAttribute("role", "button");
    const sourceName = app.nodeLabels[edge.source] || edge.source;
    const targetName = app.nodeLabels[edge.target] || edge.target;
    hitPath.setAttribute("aria-label", `Connection from ${sourceName} to ${targetName}${edge.label ? ": " + edge.label : ""}. Press Enter or click to select.`);

    hitPath.onclick = (e) => {
      e.stopPropagation();
      selectLink(edge.id);
    };
    hitPath.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectLink(edge.id);
      }
    };

    const isSelected = app.selectedLink === edge.id;
    pathEl.classList.toggle("is-selected-link", isSelected);
    hitPath.classList.toggle("is-selected-link-hit", isSelected);

    // Route Drag Handle
    let handleEl = pathEl.parentElement.querySelector(`.ms-route-handle[data-link-id="${edge.id}"]`);
    if (isSelected) {
      if (!handleEl) {
        handleEl = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        handleEl.setAttribute("class", "ms-route-handle");
        handleEl.setAttribute("data-link-id", edge.id);
        handleEl.setAttribute("r", "6");
        handleEl.setAttribute("tabindex", "0");
        handleEl.setAttribute("role", "slider");
        pathEl.parentElement.appendChild(handleEl);
      }
      handleEl.setAttribute("aria-label", `Route bend for connection from ${sourceName} to ${targetName}. Drag, or use arrow keys to adjust.`);
      handleEl.setAttribute("aria-orientation", handleDirection === "x" ? "horizontal" : "vertical");
      handleEl.setAttribute("aria-valuenow", String(Math.round(settings.bendOffset)));
      handleEl.setAttribute("cx", String(handlePoint.x));
      handleEl.setAttribute("cy", String(handlePoint.y));
      makeRouteHandleDraggable(handleEl, edge.id, handleDirection, handlePoint, svg);
    } else if (handleEl) {
      handleEl.remove();
    }
  });

  // Phase outlines and substep clusters are derived from node positions, so they
  // must follow every reroute (including live drags).
  updateStudioOverlays(svg, geo);
}

function nodeGeometry(group) {
  const center = nodeCenter(group);
  const box = nodeShapeBBox(group);
  return { x: center.x, y: center.y, width: Math.max(28, box.width), height: Math.max(24, box.height) };
}

function boundaryPoint(from, to, shapeType = "rectangle") {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (!dx && !dy) return { x: from.x, y: from.y };

  const w = from.width / 2 + 3;
  const h = from.height / 2 + 3;

  if (shapeType === "diamond") {
    const scale = 1 / (Math.abs(dx) / w + Math.abs(dy) / h);
    return { x: from.x + dx * scale, y: from.y + dy * scale };
  }

  if (shapeType === "circle") {
    const r = Math.min(w, h);
    const len = Math.hypot(dx, dy) || 1;
    return { x: from.x + (dx / len) * r, y: from.y + (dy / len) * r };
  }

  const xRatio = Math.abs(dx) > 0.001 ? w / Math.abs(dx) : Infinity;
  const yRatio = Math.abs(dy) > 0.001 ? h / Math.abs(dy) : Infinity;
  const scale = Math.min(xRatio, yRatio);
  return { x: from.x + dx * scale, y: from.y + dy * scale };
}

function updateStats(nodeCount = getNodeGroups().length) {
  const edgeCount = parseEdges().length;
  els.stats.textContent = `${nodeCount} ${nodeCount === 1 ? "node" : "nodes"} · ${edgeCount} ${edgeCount === 1 ? "connection" : "connections"}`;
}

function stripStudioStyles(source) {
  const start = source.indexOf(STYLE_START);
  const end = source.indexOf(STYLE_END);
  if (start === -1 || end === -1 || end < start) return source.trimEnd();
  return `${source.slice(0, start).trimEnd()}\n${source.slice(end + STYLE_END.length).trimStart()}`.trimEnd();
}

function safeClassName(id) {
  return `ms_${id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
}

function stepLabel(id) {
  const step = app.doc.steps.find(s => s.id === id);
  if (step) return step.label;
  const sub = (app.doc.substeps || []).find(s => s.id === id);
  return sub ? sub.label : id;
}

function connectionSettings(linkId) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  const routing = conn?.routing || defaultConnectionRouting();
  const bend = app.doc.overrides.routes[linkId] || {};
  return {
    route: routing.mode || "auto",
    width: routing.width || "normal",
    corridor: routing.corridor || "auto",
    bendOffset: Number(bend.bendOffset || 0)
  };
}

function setLinkRoute(linkId, routeMode) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  if (!conn) return toast("Connection not found", "bad");
  conn.routing = { ...defaultConnectionRouting(), ...(conn.routing || {}), mode: routeMode };
  rerouteEdges();
  pushHistory();
  scheduleSave();
  updateVisualBuilderUi();
  updateLayoutState();
  toast(`Set route mode to ${routeMode}`);
}

function setLinkWidth(linkId, width) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  if (!conn) return toast("Connection not found", "bad");
  conn.routing = { ...defaultConnectionRouting(), ...(conn.routing || {}), width };
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateVisualBuilderUi();
  updateLayoutState();
  toast(`Set connection width to ${width}`);
}

function reverseLink(linkId) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  if (!conn) return toast("Connection not found", "bad");

  const temp = conn.sourceId;
  conn.sourceId = conn.targetId;
  conn.targetId = temp;
  // The connection keeps its own opaque ID across the reversal — its route/width override
  // (keyed by that ID) never needs to migrate to a different key.

  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateVisualBuilderUi();
  toast(`Reversed direction (now ${stepLabel(conn.sourceId)} → ${stepLabel(conn.targetId)})`, "good");
}

function deleteLink(linkId) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  if (!conn) return toast("Connection not found", "bad");

  app.doc.connections = app.doc.connections.filter(c => c.id !== linkId);
  delete app.doc.overrides.routes[linkId];
  if (app.selectedLink === linkId) app.selectedLink = null;

  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateVisualBuilderUi();
  toast("Deleted connection", "good");
}

function updateLinkLabel(linkId, newLabel) {
  const conn = app.doc.connections.find(c => c.id === linkId);
  if (!conn) return;
  conn.label = String(newLabel || "").trim();
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
}

function applyPalette(style) {
  if (!app.selected.size) return toast("Select at least one node first", "bad");
  for (const id of app.selected) app.doc.nodeStyles[id] = { ...style, role: inferColorRole(style) };
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  els.activeColorChip.style.background = style.fill;
  els.activeColorChip.style.borderColor = style.border;
  els.colorMenu.open = false;
  toast(`Applied ${style.name ? style.name.toLowerCase() : "custom"} colors`, "good");
}

function validHex(value) {
  const clean = String(value || "").trim().toUpperCase();
  return /^#[0-9A-F]{6}$/.test(clean) ? clean : null;
}

function changeNodeShape(shape) {
  if (!app.selected.size) return toast("Select at least one node first", "bad");
  for (const id of app.selected) {
    // Substeps may change shape too — a diamond substep is a local decision
    // (PRODUCT_CONTRACT.md §2.2.2).
    const step = app.doc.steps.find(s => s.id === id) || (app.doc.substeps || []).find(s => s.id === id);
    if (step) step.shape = shape;
  }
  syncSourceFromDoc();
  repairSpacing({ automatic: true, render: false });
  renderDiagram();
  pushHistory();
  scheduleSave();
  els.shapeMenu.open = false;
  toast(`Changed ${app.selected.size === 1 ? "node" : "nodes"} to ${shape}`, "good");
}

function getShapeTypeFromToken(tokenString) {
  if (tokenString.startsWith("([")) return "stadium";
  if (tokenString.startsWith("((")) return "circle";
  if (tokenString.startsWith("[[")) return "subroutine";
  if (tokenString.startsWith("[(")) return "cylinder";
  if (tokenString.startsWith("[/") && tokenString.endsWith("/]")) return "parallelogram";
  if (tokenString.startsWith("[/") && tokenString.endsWith("\\]")) return "trapezoid";
  if (tokenString.startsWith(">")) return "callout";
  if (tokenString.startsWith("{{")) return "hexagon";
  if (tokenString.startsWith("{")) return "diamond";
  if (tokenString.startsWith("(")) return "rounded";
  return "rectangle";
}

function changeHighlight(kind) {
  if (!app.selected.size) return toast("Select at least one node first", "bad");
  for (const id of app.selected) {
    const style = app.doc.nodeStyles[id] || { role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" };
    if (kind === "none") {
      delete app.doc.badges[id];
      delete style.accent;
    } else {
      app.doc.badges[id] = kind;
      const highlight = HIGHLIGHTS.find(item => item.id === kind);
      if (highlight?.accent) style.accent = highlight.accent;
    }
    app.doc.nodeStyles[id] = style;
  }
  renderDiagram();
  pushHistory();
  scheduleSave();
  els.shapeMenu.open = false;
  toast(kind === "none" ? "Removed highlight" : `Added ${kind} highlight`, "good");
}

/* --- Arrangement (layout mode) Logic ---
   Replaces the old single TD/LR direction toggle as the central layout concept
   (PRODUCT_CONTRACT.md §3, task 05). Switching arrangement recomputes coordinates
   only — never sequence, order, parentId, phases, or connections (§2.5) — and
   manual drag overrides survive every switch until an explicit confirmed reset. */

const ARRANGEMENT_INFO = {
  "smart-snake": { name: "Smart Snake", outcome: "rows snake back and forth so the whole process fits on screen" },
  "vertical": { name: "Vertical", outcome: "everything flows top to bottom" },
  "horizontal": { name: "Horizontal", outcome: "everything flows left to right" },
  "freeform": { name: "Freeform", outcome: "steps stay exactly where you drag them" }
};

function currentArrangement() {
  const mode = app.doc.layoutMode || "smart-snake";
  return ARRANGEMENT_INFO[mode] ? mode : "smart-snake";
}

// Freeform's promise is "nothing moves on its own": on entering it, every node's
// CURRENT coordinate is frozen as a position override, so a later non-structural
// edit (e.g. a label rename that changes a node's measured size) can never re-flow
// the un-dragged nodes. The frozen values are recorded in overrides.freeformBase;
// coordinates the user never actually dragged are released again on leaving
// Freeform so the other arrangement modes keep re-arranging normally.
function freezeFreeformPositions() {
  const layout = computeStudioLayout(app.doc);
  const base = {};
  const round = value => Math.round(value * 100) / 100;
  layout.positions.forEach((point, id) => {
    if (app.doc.overrides.positions[id]) return; // real manual drags stay authoritative
    const frozen = { x: round(point.x), y: round(point.y) };
    app.doc.overrides.positions[id] = frozen;
    base[id] = { ...frozen };
  });
  app.doc.overrides.freeformBase = base;
}

function releaseFreeformPositions() {
  const base = app.doc.overrides.freeformBase || {};
  Object.entries(base).forEach(([id, frozen]) => {
    const current = app.doc.overrides.positions[id];
    if (current && frozen && current.x === frozen.x && current.y === frozen.y) {
      delete app.doc.overrides.positions[id];
    }
  });
  delete app.doc.overrides.freeformBase;
}

function setArrangement(mode) {
  if (!ARRANGEMENT_INFO[mode]) return;
  if (app.doc.legacyMode) {
    toast("This diagram is text-only (Advanced Mermaid). Convert it to a Studio diagram to use arrangements.", "bad");
    return;
  }
  if (els.arrangeMenu) els.arrangeMenu.open = false;
  if (currentArrangement() === mode) {
    updateArrangementUi();
    return;
  }
  if (currentArrangement() === "freeform") releaseFreeformPositions();
  if (mode === "freeform") freezeFreeformPositions();
  app.doc.layoutMode = mode;
  // Keep the compatibility Mermaid projection's reading direction in step with
  // the arrangement the user actually sees.
  if (mode === "vertical") app.doc.direction = "TD";
  if (mode === "horizontal") app.doc.direction = "LR";
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateArrangementUi();
  toast(`Arrangement: ${ARRANGEMENT_INFO[mode].name} — ${ARRANGEMENT_INFO[mode].outcome}`, "good");
}

function updateArrangementUi() {
  if (!els.arrangeLabel) return;
  const legacy = Boolean(app.doc.legacyMode);
  const mode = currentArrangement();
  els.arrangeLabel.textContent = legacy ? "Text only" : ARRANGEMENT_INFO[mode].name;
  if (els.arrangeSummary) {
    els.arrangeSummary.setAttribute("aria-disabled", legacy ? "true" : "false");
    els.arrangeSummary.title = legacy
      ? "Arrangements apply to Studio diagrams. This diagram is text-only (Advanced Mermaid)."
      : "Choose how your steps are arranged on the canvas";
  }
  if (els.arrangeOptions) {
    els.arrangeOptions.querySelectorAll(".arrange-option").forEach(btn => {
      const active = !legacy && btn.dataset.arrange === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
      btn.disabled = legacy;
    });
  }
  // The Advanced Mermaid action reads differently in the two document modes:
  // a Studio document APPLIES text (lossy, disclosed), a legacy document CONVERTS.
  if (els.applyMermaidBtn) {
    els.applyMermaidBtn.textContent = legacy ? "✅ Convert to Studio Diagram" : "✅ Apply Mermaid to Diagram";
  }
}

// Collision gate shared by automatic text/font growth and the visible Fix Spacing
// action. It evaluates the final measured SVG geometry (including manual positions)
// against schema-v1's 48px horizontal / 64px row clearance contract. Only conflicting
// manual overrides are released; untouched authored structure and ordering never move.
function spacingConflicts(layout) {
  const ids = (layout.stepsSorted || []).map(step => step.id).filter(id => layout.positions.has(id) && layout.metrics.has(id));
  const horizontal = Math.max(48, Number(app.doc.layout?.clearance?.horizontal) || 48);
  const vertical = Math.max(64, Number(app.doc.layout?.clearance?.vertical) || 64);
  const conflicts = [];
  for (let i = 0; i < ids.length; i++) {
    const aId = ids[i];
    const a = layout.positions.get(aId);
    const am = layout.metrics.get(aId);
    const aBox = { minX: a.x - am.width / 2, maxX: a.x + am.width / 2, minY: a.y - am.height / 2, maxY: a.y + am.height / 2 };
    for (let j = i + 1; j < ids.length; j++) {
      const bId = ids[j];
      const b = layout.positions.get(bId);
      const bm = layout.metrics.get(bId);
      const bBox = { minX: b.x - bm.width / 2, maxX: b.x + bm.width / 2, minY: b.y - bm.height / 2, maxY: b.y + bm.height / 2 };
      const gapX = Math.max(bBox.minX - aBox.maxX, aBox.minX - bBox.maxX, 0);
      const gapY = Math.max(bBox.minY - aBox.maxY, aBox.minY - bBox.maxY, 0);
      if (gapX < horizontal && gapY < vertical) conflicts.push([aId, bId]);
    }
  }
  return conflicts;
}

function repairSpacing(options = {}) {
  const { automatic = false, render = true } = options;
  if (app.doc.legacyMode) {
    if (!automatic) toast("Fix Spacing applies after this Mermaid text is converted to a Studio diagram.", "bad");
    return 0;
  }
  ensureNativeDocumentDefaults(app.doc);
  const layout = computeStudioLayout(app.doc);
  const conflicts = spacingConflicts(layout);
  const touched = new Set(conflicts.flat());
  let released = 0;

  if (touched.size && currentArrangement() === "freeform") {
    // Freeform coordinates are all frozen overrides. Rebuild one collision-free
    // Smart Snake baseline, then freeze that baseline again so later edits remain
    // stable until another genuine text-growth collision occurs.
    app.doc.overrides.positions = {};
    delete app.doc.overrides.freeformBase;
    const base = computeSmartSnakeLayout(app.doc);
    const frozen = {};
    base.positions.forEach((point, id) => {
      frozen[id] = { x: Math.round(point.x * 100) / 100, y: Math.round(point.y * 100) / 100 };
    });
    app.doc.overrides.positions = deepCopy(frozen);
    app.doc.overrides.freeformBase = deepCopy(frozen);
    released = touched.size;
  } else {
    touched.forEach(id => {
      if (app.doc.overrides.positions[id]) {
        delete app.doc.overrides.positions[id];
        released += 1;
      }
    });
  }

  // Route bends touching a repaired node can preserve the collision visually even
  // after node coordinates are healthy. Release only those bends; route mode/width
  // remain first-class connection metadata on each connection.
  app.doc.connections.forEach(conn => {
    if ((touched.has(conn.sourceId) || touched.has(conn.targetId)) && app.doc.overrides.routes[conn.id]) {
      delete app.doc.overrides.routes[conn.id];
    }
  });

  if (render) {
    syncSourceFromDoc();
    renderDiagram();
    if (!automatic) {
      pushHistory();
      scheduleSave();
    }
  }
  if (!automatic) {
    if (released) toast(`Fixed spacing around ${released} moved ${released === 1 ? "step" : "steps"}`, "good");
    else {
      if (render) rerouteEdges();
      toast("Spacing is already collision-free; routes were refreshed", "good");
    }
  } else if (released) {
    toast(`Spacing adjusted automatically after text growth (${released} ${released === 1 ? "step" : "steps"})`, "good");
  }
  return released;
}

/* --- Visual Builder Helper Logic --- */

// Reads main steps directly from the authoritative Studio Document — never re-derived
// from Mermaid text. `id` is each step's opaque, creation-time-stable ID.
function parseNodesFromSource() {
  return [...app.doc.steps]
    .sort((a, b) => a.sequence - b.sequence)
    .map(step => ({ id: step.id, label: step.label, shape: step.shape }));
}

/* ============================================================
   Beginner-editable structure operations (phase 05)
   ------------------------------------------------------------
   Everything below edits the Studio Document's structural fields
   (sequence / order / parentId / phases) through visible,
   plain-language controls. Users never see an opaque internal ID:
   main steps are always presented by sequence number + label, and
   substeps by a local letter qualified by their parent
   (PRODUCT_CONTRACT.md §2.2.5). Every operation is one discrete,
   undoable history entry (§2.1), and substep connection boundaries
   (§2.2) are enforced by never offering authored arrows into or
   out of a substep cluster.
   ============================================================ */

function findStep(id) { return app.doc.steps.find(s => s.id === id) || null; }
function findSubstep(id) { return (app.doc.substeps || []).find(s => s.id === id) || null; }
function findPhase(id) { return app.doc.phases.find(p => p.id === id) || null; }

function orderedMainSteps() { return [...app.doc.steps].sort((a, b) => a.sequence - b.sequence); }
function orderedPhases() { return [...app.doc.phases].sort((a, b) => a.sequence - b.sequence); }
function substepsOf(parentId) {
  return (app.doc.substeps || [])
    .filter(s => s && s.parentId === parentId)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

function selectedSingleId() {
  return app.selected.size === 1 ? Array.from(app.selected)[0] : null;
}

function renumberFromOrder(orderedSteps) {
  orderedSteps.forEach((step, index) => { step.sequence = index + 1; });
}

// Phase sequence follows the order phases first appear in the global reading order;
// phases with no members keep their relative order after the populated ones.
function renumberPhases() {
  const seen = [];
  orderedMainSteps().forEach(step => {
    if (step.phaseId && !seen.includes(step.phaseId)) seen.push(step.phaseId);
  });
  orderedPhases().forEach(phase => { if (!seen.includes(phase.id)) seen.push(phase.id); });
  app.doc.phases.forEach(phase => { phase.sequence = seen.indexOf(phase.id) + 1; });
}

function renumberSubstepOrders(parentId) {
  substepsOf(parentId).forEach((sub, index) => { sub.order = index + 1; });
}

// Local substep labels: a, b, c … z, aa, ab … (never a global sequence, §2.1).
function substepLetter(index) {
  let n = Math.max(0, index);
  let out = "";
  do {
    out = String.fromCharCode(97 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

function stepDisplayName(step) { return `${step.sequence}. ${step.label}`; }

// Legacy/text-only documents have no structural model to edit (§2.4 strict gate).
function requireStudioDoc() {
  if (!app.doc.legacyMode) return true;
  toast("This diagram is text-only (Advanced Mermaid). Edit it in the Advanced Mermaid tab, or convert it to a Studio diagram first.", "bad");
  return false;
}

// The one commit path for every structural edit: regenerate the Mermaid projection,
// re-render the scene, and record exactly one undoable history entry.
function commitStructuralChange(message, tone = "good") {
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateSelectionUi();
  updateVisualBuilderUi();
  if (message) toast(message, tone);
}

function cssEsc(value) {
  return window.CSS && CSS.escape ? CSS.escape(String(value)) : String(value).replace(/"/g, '\\"');
}

// After a reorder the structure list is rebuilt; put focus back on the same
// control for the same item so keyboard users never lose their place.
function focusListMoveControl(id, dir) {
  if (!els.vbStepsList) return;
  const btn = els.vbStepsList.querySelector(`button[data-move-id="${cssEsc(id)}"][data-dir="${dir}"]`);
  if (btn) btn.focus();
}

function focusInspectorLabelSoon() {
  setTimeout(() => {
    if (els.inspectorLabel && !els.inspectorActiveContent.hidden) {
      els.inspectorLabel.focus();
      els.inspectorLabel.select();
    }
  }, 60);
}

/* --- Phase operations --- */

function addPhase(title) {
  if (!requireStudioDoc()) return;
  const clean = String(title || "").trim();
  if (!clean) {
    toast("Give the phase a name first", "bad");
    if (els.vbNewPhaseName) els.vbNewPhaseName.focus();
    return;
  }
  const id = mintId(app.doc, "phase");
  app.doc.phases.push({ id, title: clean, sequence: app.doc.phases.length + 1 });
  renumberPhases();
  commitStructuralChange(`Added phase "${clean}" — assign steps to it from the step inspector`);
}

function renamePhase(id, title) {
  const phase = findPhase(id);
  const clean = String(title || "").trim();
  if (!phase || !clean || clean === phase.title) {
    updateVisualBuilderUi();
    return;
  }
  phase.title = clean;
  commitStructuralChange(`Renamed phase to "${clean}"`);
}

function movePhase(id, dir) {
  if (!requireStudioDoc()) return false;
  const phase = findPhase(id);
  if (!phase) return false;
  const ordered = orderedMainSteps();
  const chunks = [];
  ordered.forEach(step => {
    const key = step.phaseId || null;
    const last = chunks[chunks.length - 1];
    if (last && last.key === key) last.steps.push(step);
    else chunks.push({ key, steps: [step] });
  });
  const index = chunks.findIndex(chunk => chunk.key === id);
  if (index < 0) {
    // Phase with no steps yet: reorder among the phase list only.
    const phasesOrdered = orderedPhases();
    const i = phasesOrdered.indexOf(phase);
    const j = i + dir;
    if (j < 0 || j >= phasesOrdered.length) {
      toast(dir < 0 ? `"${phase.title}" is already the first phase` : `"${phase.title}" is already the last phase`, "bad");
      return false;
    }
    [phasesOrdered[i], phasesOrdered[j]] = [phasesOrdered[j], phasesOrdered[i]];
    phasesOrdered.forEach((p, k) => { p.sequence = k + 1; });
    commitStructuralChange(`Moved phase "${phase.title}" ${dir < 0 ? "earlier" : "later"}`);
    return true;
  }
  const target = index + dir;
  if (target < 0 || target >= chunks.length) {
    toast(dir < 0 ? `"${phase.title}" is already the first phase` : `"${phase.title}" is already the last phase`, "bad");
    return false;
  }
  [chunks[index], chunks[target]] = [chunks[target], chunks[index]];
  renumberFromOrder(chunks.flatMap(chunk => chunk.steps));
  renumberPhases();
  commitStructuralChange(`Moved phase "${phase.title}" ${dir < 0 ? "earlier" : "later"}`);
  return true;
}

function deletePhase(id) {
  if (!requireStudioDoc()) return;
  const phase = findPhase(id);
  if (!phase) return;
  const memberCount = app.doc.steps.filter(step => step.phaseId === id).length;
  const detail = memberCount
    ? `Its ${memberCount} step${memberCount === 1 ? " stays" : "s stay"} in the diagram, just ungrouped.`
    : "It has no steps.";
  if (!confirm(`Remove phase "${phase.title}"? ${detail}`)) return;
  app.doc.steps.forEach(step => { if (step.phaseId === id) step.phaseId = null; });
  app.doc.phases = app.doc.phases.filter(p => p.id !== id);
  renumberPhases();
  commitStructuralChange(`Removed phase "${phase.title}"${memberCount ? " — its steps are now ungrouped" : ""}`);
}

/* --- Step ordering / grouping operations --- */

// "Add Next": inserts a brand-new step immediately AFTER the given step in the
// global reading order (not at the end of the document), inside the same phase,
// connected from it.
function insertMainStepAfter(afterId, options = {}) {
  if (!requireStudioDoc()) return null;
  const { label = "New Step", shape = "rectangle", paletteName = "Primary", edgeLabel = "", connect = true } = options;
  const cleanLabel = String(label || "").trim() || "New Step";
  const ordered = orderedMainSteps();
  const after = afterId ? findStep(afterId) : null;
  const id = mintId(app.doc, "step");
  const step = { id, label: cleanLabel, shape, sequence: 0, phaseId: after ? after.phaseId || null : null };
  const index = after ? ordered.indexOf(after) : ordered.length - 1;
  ordered.splice(index + 1, 0, step);
  app.doc.steps.push(step);
  renumberFromOrder(ordered);
  renumberPhases();
  if (connect && after) {
    app.doc.connections.push({
      id: mintId(app.doc, "connection"),
      sourceId: after.id,
      targetId: id,
      label: String(edgeLabel || "").trim(),
      arrowType: "-->",
      routing: defaultConnectionRouting()
    });
  }
  const palette = PALETTES.find(p => p.name === paletteName) || PALETTES[7];
  app.doc.nodeStyles[id] = { name: palette.name, role: inferColorRole(palette), fill: palette.fill, border: palette.border, text: palette.text };
  app.selected.clear();
  app.selectedLink = null;
  app.selected.add(id);
  commitStructuralChange(after ? `Added "${cleanLabel}" right after "${after.label}"` : `Added step "${cleanLabel}"`);
  focusInspectorLabelSoon();
  return id;
}

// "Add Substep": creates a child under the given main step (or a new sibling right
// after the given substep — nesting stops at one level, PRODUCT_CONTRACT.md §2.2).
// Substeps chain implicitly by local order; no authored arrows are created.
function addSubstepUnder(refId, label = "New Substep") {
  if (!requireStudioDoc()) return null;
  const refSub = findSubstep(refId);
  const parentId = refSub ? refSub.parentId : refId;
  const parent = findStep(parentId);
  if (!parent) {
    toast("Select a step on the canvas or in the list first", "bad");
    return null;
  }
  if (!Array.isArray(app.doc.substeps)) app.doc.substeps = [];
  const siblings = substepsOf(parentId);
  const id = mintId(app.doc, "step");
  const record = { id, parentId, label: String(label || "").trim() || "New Substep", shape: "rectangle", order: 0 };
  const insertIndex = refSub ? siblings.indexOf(refSub) : siblings.length - 1;
  siblings.splice(insertIndex + 1, 0, record);
  app.doc.substeps.push(record);
  siblings.forEach((s, k) => { s.order = k + 1; });
  app.selected.clear();
  app.selectedLink = null;
  app.selected.add(id);
  commitStructuralChange(`Added a substep under "${parent.label}"`);
  focusInspectorLabelSoon();
  return id;
}

// Move a main step one position earlier/later in the global reading order. At a
// group boundary the step first adopts the neighbouring group so phases always
// stay contiguous blocks; at the very edge of the diagram it steps out of its
// phase instead of doing nothing.
function moveMainStep(id, dir) {
  if (!requireStudioDoc()) return false;
  const step = findStep(id);
  if (!step) return false;
  const ordered = orderedMainSteps();
  const i = ordered.indexOf(step);
  const j = i + dir;
  if (j < 0 || j >= ordered.length) {
    if (step.phaseId) {
      const phase = findPhase(step.phaseId);
      step.phaseId = null;
      renumberPhases();
      commitStructuralChange(`Moved "${step.label}" out of phase "${phase ? phase.title : ""}"`);
      return true;
    }
    toast(dir < 0 ? `"${step.label}" is already the first step` : `"${step.label}" is already the last step`, "bad");
    return false;
  }
  const neighbor = ordered[j];
  if ((neighbor.phaseId || null) === (step.phaseId || null)) {
    ordered[i] = neighbor;
    ordered[j] = step;
    renumberFromOrder(ordered);
    renumberPhases();
    commitStructuralChange(`Moved "${step.label}" ${dir < 0 ? "earlier" : "later"} — now step ${step.sequence}`);
  } else {
    step.phaseId = neighbor.phaseId || null;
    renumberPhases();
    const phase = step.phaseId ? findPhase(step.phaseId) : null;
    commitStructuralChange(phase
      ? `Moved "${step.label}" into phase "${phase.title}"`
      : `Moved "${step.label}" out of its phase`);
  }
  return true;
}

// Move a substep one position earlier/later within its parent's local order.
function moveSubstepLocal(id, dir) {
  if (!requireStudioDoc()) return false;
  const sub = findSubstep(id);
  if (!sub) return false;
  const siblings = substepsOf(sub.parentId);
  const i = siblings.indexOf(sub);
  const j = i + dir;
  if (j < 0 || j >= siblings.length) {
    toast(dir < 0 ? `"${sub.label}" is already the first substep` : `"${sub.label}" is already the last substep`, "bad");
    return false;
  }
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
  siblings.forEach((s, k) => { s.order = k + 1; });
  commitStructuralChange(`Moved substep "${sub.label}" ${dir < 0 ? "earlier" : "later"}`);
  return true;
}

// Assign a step to a phase (or remove it from one). The step is re-sequenced to the
// end of the target phase's block (or just after its former phase) so phases always
// remain contiguous in the reading order.
function assignStepToPhase(stepId, phaseId) {
  if (!requireStudioDoc()) return;
  const step = findStep(stepId);
  if (!step) return;
  const nextPhaseId = phaseId || null;
  if ((step.phaseId || null) === nextPhaseId) return;
  const formerPhaseId = step.phaseId || null;
  const ordered = orderedMainSteps().filter(s => s.id !== stepId);
  step.phaseId = nextPhaseId;
  let insertIndex = ordered.length;
  if (nextPhaseId) {
    let lastMember = -1;
    ordered.forEach((s, i) => { if (s.phaseId === nextPhaseId) lastMember = i; });
    if (lastMember >= 0) insertIndex = lastMember + 1;
  } else if (formerPhaseId) {
    let lastFormer = -1;
    ordered.forEach((s, i) => { if (s.phaseId === formerPhaseId) lastFormer = i; });
    if (lastFormer >= 0) insertIndex = lastFormer + 1;
  }
  ordered.splice(insertIndex, 0, step);
  renumberFromOrder(ordered);
  renumberPhases();
  const phase = nextPhaseId ? findPhase(nextPhaseId) : null;
  commitStructuralChange(phase
    ? `Moved "${step.label}" into phase "${phase.title}"`
    : `Removed "${step.label}" from its phase`);
}

// Promotion (PRODUCT_CONTRACT.md §2.2.4): a substep becomes a main step right after
// its former parent. The node keeps its opaque ID, so its colors, badge, and any
// position override stay attached (§2.3).
function promoteSubstep(id) {
  if (!requireStudioDoc()) return;
  const sub = findSubstep(id);
  if (!sub) return;
  const parent = findStep(sub.parentId);
  app.doc.substeps = app.doc.substeps.filter(s => s.id !== id);
  renumberSubstepOrders(sub.parentId);
  const ordered = orderedMainSteps();
  const step = {
    id: sub.id,
    label: sub.label,
    shape: sub.shape || "rectangle",
    sequence: 0,
    phaseId: parent ? parent.phaseId || null : null
  };
  const index = parent ? ordered.indexOf(parent) : ordered.length - 1;
  ordered.splice(index + 1, 0, step);
  app.doc.steps.push(step);
  renumberFromOrder(ordered);
  renumberPhases();
  commitStructuralChange(`"${step.label}" is now main step ${step.sequence}`);
}

// Pointer drag-reordering target: drop a main step before/after another one,
// adopting the group it lands in.
function reorderStepRelative(dragId, targetId, before) {
  if (!requireStudioDoc()) return;
  const step = findStep(dragId);
  const target = findStep(targetId);
  if (!step || !target || dragId === targetId) return;
  const previousOrder = orderedMainSteps().map(s => s.id);
  const previousPhaseId = step.phaseId || null;
  const ordered = orderedMainSteps().filter(s => s.id !== dragId);
  const ti = ordered.indexOf(target);
  if (ti < 0) return;
  ordered.splice(before ? ti : ti + 1, 0, step);
  const nextPhaseId = target.phaseId || null;
  // A drop back into the step's own current slot changes nothing: no "Moved" toast,
  // no history entry (which would make the next Undo press a visible no-op).
  if (nextPhaseId === previousPhaseId && ordered.every((s, index) => s.id === previousOrder[index])) return;
  step.phaseId = nextPhaseId;
  renumberFromOrder(ordered);
  renumberPhases();
  commitStructuralChange(`Moved "${step.label}" — now step ${step.sequence}`);
}

function reorderSubstepRelative(dragId, targetId, before) {
  if (!requireStudioDoc()) return;
  const sub = findSubstep(dragId);
  const target = findSubstep(targetId);
  if (!sub || !target || dragId === targetId) return;
  if (sub.parentId !== target.parentId) {
    toast("Substeps stay inside their own parent step — use “Make Main Step” to move one elsewhere", "bad");
    return;
  }
  const previousOrder = substepsOf(sub.parentId).map(s => s.id);
  const siblings = substepsOf(sub.parentId).filter(s => s.id !== dragId);
  const ti = siblings.indexOf(target);
  if (ti < 0) return;
  siblings.splice(before ? ti : ti + 1, 0, sub);
  // Same-slot drop: a genuine no-op (see reorderStepRelative above).
  if (siblings.every((s, index) => s.id === previousOrder[index])) return;
  siblings.forEach((s, k) => { s.order = k + 1; });
  commitStructuralChange(`Reordered substep "${sub.label}"`);
}

// "Add Next" / "Add Substep" for whatever is currently selected.
function addNextForSelection() {
  const id = selectedSingleId();
  if (!id) {
    toast("Select one step first, then Add Next inserts right after it", "bad");
    return;
  }
  if (findSubstep(id)) addSubstepUnder(id);
  else insertMainStepAfter(id, { label: "New Step" });
}

function addSubstepForSelection() {
  const id = selectedSingleId();
  if (!id) {
    toast("Select one step first — its substeps live underneath it", "bad");
    return;
  }
  addSubstepUnder(id);
}

function deleteNodeFromDiagram(id) {
  if (!requireStudioDoc()) return;

  // Substeps: no authored connections to clean up (their chain is implicit, §2.2).
  const sub = findSubstep(id);
  if (sub) {
    app.doc.substeps = app.doc.substeps.filter(s => s.id !== id);
    renumberSubstepOrders(sub.parentId);
    delete app.doc.overrides.positions[id];
    delete app.doc.nodeStyles[id];
    delete app.doc.badges[id];
    delete app.nodeLabels[id];
    app.selected.delete(id);
    commitStructuralChange(`Deleted substep "${sub.label}"`);
    return;
  }

  const step = findStep(id);
  if (!step) return;
  const label = step.label;
  const relatedConnIds = app.doc.connections
    .filter(c => c.sourceId === id || c.targetId === id)
    .map(c => c.id);
  const childSubs = substepsOf(id);

  if (relatedConnIds.length > 0 || childSubs.length > 0) {
    const parts = [];
    if (relatedConnIds.length) parts.push(`${relatedConnIds.length} connection${relatedConnIds.length === 1 ? "" : "s"}`);
    if (childSubs.length) parts.push(`${childSubs.length} substep${childSubs.length === 1 ? "" : "s"}`);
    if (!confirm(`Delete step "${label}" and its ${parts.join(" and ")}?`)) {
      return;
    }
  }

  app.doc.steps = app.doc.steps.filter(s => s.id !== id);
  app.doc.connections = app.doc.connections.filter(c => c.sourceId !== id && c.targetId !== id);
  relatedConnIds.forEach(cid => delete app.doc.overrides.routes[cid]);
  childSubs.forEach(child => {
    app.doc.substeps = app.doc.substeps.filter(s => s.id !== child.id);
    delete app.doc.overrides.positions[child.id];
    delete app.doc.nodeStyles[child.id];
    delete app.doc.badges[child.id];
    delete app.nodeLabels[child.id];
    app.selected.delete(child.id);
  });
  delete app.doc.overrides.positions[id];
  delete app.doc.nodeStyles[id];
  delete app.doc.badges[id];
  delete app.nodeLabels[id];
  app.selected.delete(id);
  if (relatedConnIds.includes(app.selectedLink)) app.selectedLink = null;
  renumberFromOrder(orderedMainSteps());
  renumberPhases();

  commitStructuralChange(`Deleted step "${label}"`);
}

// Adds a brand-new main step from the Add card. With a phase chosen, the step is
// sequenced at the end of that phase's block; otherwise it appends after everything.
function addNewNodeToDiagram(label, shape, paletteName, connectFromId, edgeLabel, phaseId = "") {
  if (!requireStudioDoc()) return;
  const cleanLabel = (label || "").trim() || "New Step";
  const ordered = orderedMainSteps();
  const targetPhase = phaseId ? findPhase(phaseId) : null;
  const id = mintId(app.doc, "step");
  const step = { id, label: cleanLabel, shape, sequence: 0, phaseId: targetPhase ? targetPhase.id : null };
  let insertIndex = ordered.length - 1;
  if (targetPhase) {
    let lastMember = -1;
    ordered.forEach((s, i) => { if (s.phaseId === targetPhase.id) lastMember = i; });
    if (lastMember >= 0) insertIndex = lastMember;
  }
  ordered.splice(insertIndex + 1, 0, step);
  app.doc.steps.push(step);
  renumberFromOrder(ordered);
  renumberPhases();

  if (connectFromId && findStep(connectFromId)) {
    app.doc.connections.push({
      id: mintId(app.doc, "connection"),
      sourceId: connectFromId,
      targetId: id,
      label: (edgeLabel || "").trim(),
      arrowType: "-->",
      routing: defaultConnectionRouting()
    });
  }

  const palette = PALETTES.find(p => p.name === paletteName) || PALETTES[7];
  app.doc.nodeStyles[id] = { name: palette.name, role: inferColorRole(palette), fill: palette.fill, border: palette.border, text: palette.text };
  app.selected.clear();
  app.selectedLink = null;
  app.selected.add(id);

  commitStructuralChange(targetPhase
    ? `Added step "${cleanLabel}" to phase "${targetPhase.title}"`
    : `Added step "${cleanLabel}"`);
  focusInspectorLabelSoon();
}

function updateNodeLabelInSource(id, newLabel) {
  const step = findStep(id) || findSubstep(id);
  if (!step) return;
  const cleanLabel = String(newLabel || "").replace(/<br\s*\/?>/gi, " ").trim();
  step.label = cleanLabel || step.label;
  delete step.rawText; // an explicit edit supersedes any migrated original formatting
  app.nodeLabels[id] = step.label;

  syncSourceFromDoc();
  repairSpacing({ automatic: true, render: false });
  renderDiagram();
  pushHistory();
  scheduleSave();
}

function addConnectionBetweenNodes(sourceId, targetId, label = "") {
  if (sourceId === targetId) return toast("Cannot connect node to itself", "bad");
  app.doc.connections.push({
    id: mintId(app.doc, "connection"),
    sourceId,
    targetId,
    label: (label || "").trim(),
    arrowType: "-->",
    routing: defaultConnectionRouting()
  });

  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  toast(`Connected ${stepLabel(sourceId)} to ${stepLabel(targetId)}`, "good");
}

/* --- Structure list (phases → steps → substeps) with drag + keyboard reorder --- */

let vbDrag = null;

function clearDragDecorations() {
  if (!els.vbStepsList) return;
  els.vbStepsList.querySelectorAll(".drag-before, .drag-after, .drag-into, .dragging").forEach(el => {
    el.classList.remove("drag-before", "drag-after", "drag-into", "dragging");
  });
}

// Shared keyboard behavior for structure rows: Enter/Space activates, Arrow
// Up/Down moves focus between rows. Keys from inner buttons/inputs pass through.
function structureRowKeydown(event, onActivate) {
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    onActivate();
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const rows = Array.from(els.vbStepsList.querySelectorAll('[tabindex="0"]'));
    const index = rows.indexOf(event.currentTarget);
    const next = rows[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (next) next.focus();
  }
}

function makeRowActionButton(glyph, ariaLabel, onClick, extraClass = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = glyph;
  btn.title = ariaLabel;
  btn.setAttribute("aria-label", ariaLabel);
  if (extraClass) btn.className = extraClass;
  btn.addEventListener("click", event => {
    event.stopPropagation();
    onClick();
  });
  return btn;
}

function attachRowDragBehavior(row, type, id, onDrop) {
  row.draggable = true;
  row.addEventListener("dragstart", event => {
    vbDrag = { type, id };
    row.classList.add("dragging");
    try {
      event.dataTransfer.setData("text/plain", id);
      event.dataTransfer.effectAllowed = "move";
    } catch {}
  });
  row.addEventListener("dragend", () => {
    vbDrag = null;
    clearDragDecorations();
  });
  row.addEventListener("dragover", event => {
    if (!vbDrag || vbDrag.type !== type || vbDrag.id === id) return;
    event.preventDefault();
    const before = event.offsetY < row.offsetHeight / 2;
    row.classList.toggle("drag-before", before);
    row.classList.toggle("drag-after", !before);
  });
  row.addEventListener("dragleave", () => row.classList.remove("drag-before", "drag-after"));
  row.addEventListener("drop", event => {
    if (!vbDrag || vbDrag.type !== type || vbDrag.id === id) return;
    event.preventDefault();
    const before = event.offsetY < row.offsetHeight / 2;
    const dragId = vbDrag.id;
    vbDrag = null;
    clearDragDecorations();
    onDrop(dragId, before);
  });
}

function buildPhaseHeadRow(phase, isEmpty = false) {
  const row = document.createElement("div");
  row.className = "vb-phase-head";
  row.dataset.phaseId = phase.id;
  row.setAttribute("role", "listitem");
  row.tabIndex = 0;
  row.setAttribute("aria-label", `Phase: ${phase.title}${isEmpty ? " (no steps yet)" : ""}. Press Enter to rename.`);

  const label = document.createElement("span");
  label.className = "vb-row-label";
  label.textContent = `🗂️ ${phase.title}${isEmpty ? " (empty)" : ""}`;
  row.appendChild(label);

  const startRename = () => {
    const input = document.createElement("input");
    input.value = phase.title;
    input.setAttribute("aria-label", `Rename phase ${phase.title}`);
    label.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = commitIt => {
      if (done) return;
      done = true;
      if (commitIt) renamePhase(phase.id, input.value);
      else updateVisualBuilderUi();
    };
    input.addEventListener("keydown", event => {
      event.stopPropagation();
      if (event.key === "Enter") { event.preventDefault(); finish(true); }
      else if (event.key === "Escape") { event.preventDefault(); finish(false); }
    });
    input.addEventListener("blur", () => finish(true));
  };

  const actions = document.createElement("span");
  actions.className = "vb-row-actions";
  actions.appendChild(makeRowActionButton("✏️", `Rename phase "${phase.title}"`, startRename));
  const upBtn = makeRowActionButton("↑", `Move phase "${phase.title}" earlier`, () => {
    if (movePhase(phase.id, -1)) focusListMoveControl(phase.id, "earlier");
  });
  upBtn.dataset.moveId = phase.id;
  upBtn.dataset.dir = "earlier";
  const downBtn = makeRowActionButton("↓", `Move phase "${phase.title}" later`, () => {
    if (movePhase(phase.id, 1)) focusListMoveControl(phase.id, "later");
  });
  downBtn.dataset.moveId = phase.id;
  downBtn.dataset.dir = "later";
  actions.append(upBtn, downBtn);
  actions.appendChild(makeRowActionButton("✕", `Remove phase "${phase.title}" (its steps stay)`, () => deletePhase(phase.id), "vb-row-danger"));
  row.appendChild(actions);

  row.addEventListener("keydown", event => structureRowKeydown(event, startRename));

  // Dropping a step on a phase header moves it into that phase.
  row.addEventListener("dragover", event => {
    if (!vbDrag || vbDrag.type !== "step") return;
    event.preventDefault();
    row.classList.add("drag-into");
  });
  row.addEventListener("dragleave", () => row.classList.remove("drag-into"));
  row.addEventListener("drop", event => {
    if (!vbDrag || vbDrag.type !== "step") return;
    event.preventDefault();
    const dragId = vbDrag.id;
    vbDrag = null;
    clearDragDecorations();
    assignStepToPhase(dragId, phase.id);
  });
  return row;
}

function buildStepRow(step, inPhase) {
  const row = document.createElement("div");
  row.className = `vb-step-row${inPhase ? " in-phase" : ""}${app.selected.has(step.id) ? " selected" : ""}`;
  row.dataset.stepId = step.id;
  row.setAttribute("role", "listitem");
  row.tabIndex = 0;
  row.setAttribute("aria-label", `Step ${step.sequence}: ${step.label}. Press Enter to select.`);

  const label = document.createElement("span");
  label.className = "vb-row-label";
  const strong = document.createElement("strong");
  strong.textContent = `${step.sequence}.`;
  label.append(strong, ` ${step.label}`);
  row.appendChild(label);

  const badge = document.createElement("span");
  badge.className = "vb-step-badge";
  badge.textContent = step.shape === "diamond" ? "decision" : step.shape || "rectangle";
  row.appendChild(badge);

  const actions = document.createElement("span");
  actions.className = "vb-row-actions";
  const upBtn = makeRowActionButton("↑", `Move "${step.label}" earlier`, () => {
    if (moveMainStep(step.id, -1)) focusListMoveControl(step.id, "earlier");
  });
  upBtn.dataset.moveId = step.id;
  upBtn.dataset.dir = "earlier";
  const downBtn = makeRowActionButton("↓", `Move "${step.label}" later`, () => {
    if (moveMainStep(step.id, 1)) focusListMoveControl(step.id, "later");
  });
  downBtn.dataset.moveId = step.id;
  downBtn.dataset.dir = "later";
  actions.append(upBtn, downBtn);
  row.appendChild(actions);

  const selectThis = () => {
    toggleNodeSelection(step.id, false);
    const fresh = els.vbStepsList.querySelector(`[data-step-id="${cssEsc(step.id)}"]`);
    if (fresh) fresh.focus();
  };
  row.addEventListener("click", selectThis);
  row.addEventListener("keydown", event => structureRowKeydown(event, selectThis));
  attachRowDragBehavior(row, "step", step.id, (dragId, before) => reorderStepRelative(dragId, step.id, before));
  return row;
}

function buildSubstepRow(sub, index, inPhase) {
  const row = document.createElement("div");
  row.className = `vb-substep-row${inPhase ? " in-phase" : ""}${app.selected.has(sub.id) ? " selected" : ""}`;
  row.dataset.substepId = sub.id;
  row.setAttribute("role", "listitem");
  row.tabIndex = 0;
  const parent = findStep(sub.parentId);
  const letter = substepLetter(index);
  row.setAttribute("aria-label", `Substep ${letter} of ${parent ? parent.label : "step"}: ${sub.label}. Press Enter to select.`);

  const label = document.createElement("span");
  label.className = "vb-row-label";
  const strong = document.createElement("strong");
  strong.textContent = `↳ ${letter}.`;
  label.append(strong, ` ${sub.label}`);
  row.appendChild(label);

  const badge = document.createElement("span");
  badge.className = "vb-step-badge";
  badge.textContent = sub.shape === "diamond" ? "decision" : "substep";
  row.appendChild(badge);

  const actions = document.createElement("span");
  actions.className = "vb-row-actions";
  const upBtn = makeRowActionButton("↑", `Move substep "${sub.label}" earlier`, () => {
    if (moveSubstepLocal(sub.id, -1)) focusListMoveControl(sub.id, "earlier");
  });
  upBtn.dataset.moveId = sub.id;
  upBtn.dataset.dir = "earlier";
  const downBtn = makeRowActionButton("↓", `Move substep "${sub.label}" later`, () => {
    if (moveSubstepLocal(sub.id, 1)) focusListMoveControl(sub.id, "later");
  });
  downBtn.dataset.moveId = sub.id;
  downBtn.dataset.dir = "later";
  actions.append(upBtn, downBtn);
  row.appendChild(actions);

  const selectThis = () => {
    toggleNodeSelection(sub.id, false);
    const fresh = els.vbStepsList.querySelector(`[data-substep-id="${cssEsc(sub.id)}"]`);
    if (fresh) fresh.focus();
  };
  row.addEventListener("click", selectThis);
  row.addEventListener("keydown", event => structureRowKeydown(event, selectThis));
  attachRowDragBehavior(row, "substep", sub.id, (dragId, before) => reorderSubstepRelative(dragId, sub.id, before));
  return row;
}

function renderStructureList(steps) {
  els.vbStepsList.innerHTML = "";
  if (app.doc.legacyMode) {
    const note = document.createElement("div");
    note.className = "vb-empty-state";
    note.innerHTML = `<p>This diagram is text-only (Advanced Mermaid). Edit it in the Advanced Mermaid tab, or convert it there to unlock structure editing.</p>`;
    els.vbStepsList.appendChild(note);
    return;
  }
  if (!steps.length) {
    const note = document.createElement("div");
    note.className = "vb-empty-state";
    note.innerHTML = `<p>No steps yet — add your first step with the card above.</p>`;
    els.vbStepsList.appendChild(note);
    return;
  }
  const renderedPhaseHeads = new Set();
  steps.forEach(step => {
    const phase = step.phaseId ? findPhase(step.phaseId) : null;
    if (phase && !renderedPhaseHeads.has(phase.id)) {
      renderedPhaseHeads.add(phase.id);
      els.vbStepsList.appendChild(buildPhaseHeadRow(phase));
    }
    els.vbStepsList.appendChild(buildStepRow(step, Boolean(phase)));
    substepsOf(step.id).forEach((sub, index) => {
      els.vbStepsList.appendChild(buildSubstepRow(sub, index, Boolean(phase)));
    });
  });
  // Phases with no steps yet still appear so they can be renamed/reordered/removed.
  orderedPhases().forEach(phase => {
    if (!renderedPhaseHeads.has(phase.id)) els.vbStepsList.appendChild(buildPhaseHeadRow(phase, true));
  });
}

/* --- Briefing stops (presentation walkthrough) -------------------------
   Stops are presentation metadata like badges and node styles: they live in the
   versioned document (so a saved .studio.json replays the same brief anywhere),
   ride through undo/redo as ordinary history snapshots, and never affect layout,
   structure, or the Mermaid projection. Array order IS play order. Legacy
   (text-only) documents may hold stops too — the camera works on any rendered
   scene, so a mermaid-rendered diagram can still be briefed. */

function presentationStops() {
  return app.doc.presentation && Array.isArray(app.doc.presentation.stops) ? app.doc.presentation.stops : [];
}

function findStopById(id) {
  return presentationStops().find(stop => stop.id === id) || null;
}

// Two-decimal userspace coordinates: precise enough for any zoom the camera can
// reach, without turning saved files into 17-significant-digit noise.
function roundedViewRect(rect) {
  const r = value => Math.round(value * 100) / 100;
  return { x: r(rect.x), y: r(rect.y), width: r(rect.width), height: r(rect.height) };
}

// Stops never touch structure or geometry, so no re-render/projection pass is
// needed — but every mutation is still one discrete, undoable history entry.
function commitPresentationChange(message) {
  pushHistory();
  scheduleSave();
  updatePresentationUi();
  if (message) toast(message, "good");
}

function captureStopFromView(title) {
  const rect = currentViewportRect();
  if (!rect) {
    toast("There is no rendered diagram to frame yet.", "bad");
    return null;
  }
  if (!app.doc.presentation || !Array.isArray(app.doc.presentation.stops)) {
    app.doc.presentation = { stops: [] };
  }
  const stops = app.doc.presentation.stops;
  const clean = String(title || "").trim();
  const stop = {
    id: mintId(app.doc, "stop"),
    title: clean || `Stop ${stops.length + 1}`,
    view: roundedViewRect(rect)
  };
  stops.push(stop);
  commitPresentationChange(`Captured briefing stop "${stop.title}" — it plays ${stops.length === 1 ? "first" : `as stop ${stops.length}`}`);
  return deepCopy(stop);
}

function renameStop(id, title) {
  const stop = findStopById(id);
  const clean = String(title || "").trim();
  if (!stop || !clean || clean === stop.title) {
    updatePresentationUi();
    return;
  }
  stop.title = clean;
  commitPresentationChange(`Renamed briefing stop to "${clean}"`);
}

function moveStop(id, dir) {
  const stops = presentationStops();
  const index = stops.findIndex(stop => stop.id === id);
  if (index < 0) return false;
  const target = index + dir;
  if (target < 0 || target >= stops.length) {
    toast(dir < 0 ? "That stop already plays first" : "That stop already plays last", "bad");
    return false;
  }
  [stops[index], stops[target]] = [stops[target], stops[index]];
  commitPresentationChange(`Moved briefing stop "${stops[target].title}" ${dir < 0 ? "earlier" : "later"} in the walkthrough`);
  return true;
}

function updateStopView(id) {
  const stop = findStopById(id);
  if (!stop) return;
  const rect = currentViewportRect();
  if (!rect) {
    toast("There is no rendered diagram to frame yet.", "bad");
    return;
  }
  stop.view = roundedViewRect(rect);
  commitPresentationChange(`Updated briefing stop "${stop.title}" to the current view`);
}

function deleteStop(id) {
  const stops = presentationStops();
  const index = stops.findIndex(stop => stop.id === id);
  if (index < 0) return;
  const [removed] = stops.splice(index, 1);
  commitPresentationChange(`Removed briefing stop "${removed.title}"`);
}

function goToStop(id, options = {}) {
  const stop = findStopById(id);
  if (!stop) return false;
  const moved = flyToRect(stop.view, options);
  if (moved) announce(`Moved the canvas to briefing stop: ${stop.title}`);
  else toast("There is no rendered diagram to move yet.", "bad");
  return moved;
}

function updatePresentationUi() {
  if (!els.vbStopsList) return;
  const stops = presentationStops();
  els.vbStopsList.innerHTML = "";
  if (!stops.length) {
    const empty = document.createElement("p");
    empty.className = "vb-stops-empty";
    empty.textContent = "No stops yet. Pan and zoom the canvas to frame a view, then capture it. Presenting without stops shows a single fitted overview.";
    els.vbStopsList.appendChild(empty);
  } else {
    stops.forEach((stop, index) => els.vbStopsList.appendChild(buildStopRow(stop, index, stops.length)));
  }
  if (els.vbPresentBtn) {
    els.vbPresentBtn.textContent = stops.length ? `▶ Present (${stops.length} stop${stops.length === 1 ? "" : "s"})` : "▶ Present";
  }
}

function buildStopRow(stop, index, total) {
  const row = document.createElement("div");
  row.className = "vb-stop-row";
  row.setAttribute("role", "listitem");

  const go = document.createElement("button");
  go.type = "button";
  go.className = "vb-stop-go";
  go.title = `Fly the canvas to "${stop.title}"`;
  go.textContent = `${index + 1}. ${stop.title}`;
  go.addEventListener("click", () => goToStop(stop.id));
  row.appendChild(go);

  const tools = document.createElement("span");
  tools.className = "vb-stop-tools";
  const addTool = (label, titleText, handler, disabled = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.title = titleText;
    btn.setAttribute("aria-label", titleText);
    btn.disabled = disabled;
    btn.addEventListener("click", handler);
    tools.appendChild(btn);
    return btn;
  };
  addTool("⬆︎", `Play "${stop.title}" earlier`, () => moveStop(stop.id, -1), index === 0);
  addTool("⬇︎", `Play "${stop.title}" later`, () => moveStop(stop.id, 1), index === total - 1);
  addTool("📸", `Update "${stop.title}" to the current canvas view`, () => updateStopView(stop.id));
  addTool("✏️", `Rename "${stop.title}"`, () => beginStopRename(row, go, stop));
  addTool("🗑", `Remove "${stop.title}" from the walkthrough`, () => deleteStop(stop.id));
  row.appendChild(tools);
  return row;
}

// In-place rename: the go-button swaps for a text input; Enter or blur commits,
// Escape restores. Mirrors the structure list's rename affordance.
function beginStopRename(row, goButton, stop) {
  const input = document.createElement("input");
  input.type = "text";
  input.value = stop.title;
  input.maxLength = 80;
  input.className = "vb-stop-rename";
  input.setAttribute("aria-label", "Briefing stop name");
  let finished = false;
  const finish = commit => {
    if (finished) return;
    finished = true;
    if (commit) renameStop(stop.id, input.value);
    else updatePresentationUi();
  };
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); finish(true); }
    else if (event.key === "Escape") { event.preventDefault(); finish(false); }
  });
  input.addEventListener("blur", () => finish(true));
  row.replaceChild(input, goButton);
  input.focus();
  input.select();
}

/* --- Present mode ------------------------------------------------------
   A full-screen briefing walkthrough over the live scene: every panel, toolbar,
   and tip hides (body.is-presenting), the canvas fills the viewport, and the
   camera flies stop-to-stop under keyboard/HUD control. Present never mutates
   the document — it is a pure viewport mode, and the pre-presentation pan/zoom
   is restored exactly on exit. */

let presentState = null; // { index, stops, return:{zoomScale,panX,panY}, usedFullscreen }
let presentResizeTimer = null;

function isPresenting() {
  return Boolean(presentState);
}

// The playlist presented: the document's stops, or — so Present always works,
// even before any stop is captured — one fitted overview of the whole scene.
function presentPlaylist() {
  const stops = presentationStops().map(stop => deepCopy(stop));
  if (stops.length) return stops;
  const svg = app.currentSvg;
  if (!svg) return [];
  const vb = svgViewBox(svg);
  if (!vb.width || !vb.height) return [];
  return [{ id: "overview", title: app.title || "Overview", view: { x: vb.x, y: vb.y, width: vb.width, height: vb.height } }];
}

// Hiding the editor panel resizes the canvas wrapper (its grid transition
// animates), so camera targets must be computed on settled geometry — the same
// polling pattern the Split View ⇄ Full Canvas toggle uses, and setTimeout for
// the same reason (frame callbacks may be throttled in background/headless).
function settleWrapperThen(done) {
  let prevWidth = -1;
  let prevHeight = -1;
  const settle = remaining => {
    const w = els.canvasWrapper ? els.canvasWrapper.clientWidth : 0;
    const h = els.canvasWrapper ? els.canvasWrapper.clientHeight : 0;
    if ((w !== prevWidth || h !== prevHeight) && remaining > 0) {
      prevWidth = w;
      prevHeight = h;
      window.setTimeout(() => settle(remaining - 1), 40);
      return;
    }
    done();
  };
  window.setTimeout(() => settle(12), 0);
}

function enterPresentMode() {
  if (isPresenting()) return;
  const playlist = presentPlaylist();
  if (!playlist.length) {
    toast("There is no rendered diagram to present yet.", "bad");
    return;
  }
  commitPendingHistory();
  cancelCameraFlight();
  presentState = {
    index: -1,
    stops: playlist,
    return: { zoomScale: app.zoomScale, panX: app.panX, panY: app.panY },
    usedFullscreen: false
  };
  document.body.classList.add("is-presenting");
  if (els.presentHud) els.presentHud.hidden = false;
  // Fullscreen is best-effort projection polish; the walkthrough is identical
  // without it (denied promise, no API, or iframe restrictions all degrade
  // silently to the in-window full-canvas stage).
  try {
    if (document.documentElement.requestFullscreen) {
      presentState.usedFullscreen = true;
      const request = document.documentElement.requestFullscreen();
      if (request && request.catch) request.catch(() => { if (presentState) presentState.usedFullscreen = false; });
    }
  } catch {}
  document.addEventListener("keydown", onPresentKeydown, true);
  document.addEventListener("fullscreenchange", onPresentFullscreenChange);
  window.addEventListener("resize", onPresentResize);
  settleWrapperThen(() => showPresentStop(0, {}));
}

function exitPresentMode() {
  if (!presentState) return;
  const state = presentState;
  presentState = null;
  cancelCameraFlight();
  clearTimeout(presentResizeTimer);
  document.removeEventListener("keydown", onPresentKeydown, true);
  document.removeEventListener("fullscreenchange", onPresentFullscreenChange);
  window.removeEventListener("resize", onPresentResize);
  document.body.classList.remove("is-presenting");
  if (els.presentHud) els.presentHud.hidden = true;
  if (state.usedFullscreen && document.fullscreenElement) {
    try { document.exitFullscreen(); } catch {}
  }
  // Return to the exact pre-presentation viewport once the panels are back.
  settleWrapperThen(() => {
    app.zoomScale = state.return.zoomScale;
    app.panX = state.return.panX;
    app.panY = state.return.panY;
    applyCanvasTransform();
  });
  announce("Presentation ended");
  if (els.presentBtn) els.presentBtn.focus();
}

function showPresentStop(index, options = {}) {
  if (!presentState) return;
  const total = presentState.stops.length;
  const clamped = Math.max(0, Math.min(total - 1, index));
  presentState.index = clamped;
  const stop = presentState.stops[clamped];
  if (els.presentStopTitle) els.presentStopTitle.textContent = stop.title;
  if (els.presentCounter) els.presentCounter.textContent = `${clamped + 1} / ${total}`;
  if (els.presentPrevBtn) els.presentPrevBtn.disabled = clamped === 0;
  if (els.presentNextBtn) els.presentNextBtn.disabled = clamped === total - 1;
  flyToRect(stop.view, options);
  announce(`Stop ${clamped + 1} of ${total}: ${stop.title}`);
}

function presentNext(options = {}) {
  if (presentState) showPresentStop(presentState.index + 1, options);
}

function presentPrev(options = {}) {
  if (presentState) showPresentStop(presentState.index - 1, options);
}

function onPresentKeydown(event) {
  if (!presentState) return;
  // A focused HUD button owns Enter/Space (its native click already advances).
  const onHudButton = event.target instanceof Element && event.target.closest("#present-hud button");
  const key = event.key;
  let handled = true;
  if (key === "Escape") exitPresentMode();
  else if ((key === "ArrowRight" || key === "ArrowDown" || key === "PageDown" || ((key === " " || key === "Enter") && !onHudButton))) presentNext();
  else if (key === "ArrowLeft" || key === "ArrowUp" || key === "PageUp") presentPrev();
  else if (key === "Home") showPresentStop(0);
  else if (key === "End") showPresentStop(presentState.stops.length - 1);
  else handled = false;
  if (handled) {
    event.preventDefault();
    event.stopPropagation();
  }
}

// Esc inside real fullscreen can exit fullscreen without delivering a keydown;
// treat losing the fullscreen we requested as ending the presentation.
function onPresentFullscreenChange() {
  if (presentState && presentState.usedFullscreen && !document.fullscreenElement) exitPresentMode();
}

// Projector hookups and window resizes reframe the active stop on the new
// geometry (debounced past the resize storm), so the framing never drifts.
function onPresentResize() {
  clearTimeout(presentResizeTimer);
  presentResizeTimer = setTimeout(() => {
    if (presentState && presentState.index >= 0) showPresentStop(presentState.index, { animate: false });
  }, 160);
}

function updateVisualBuilderUi() {
  const steps = orderedMainSteps();
  const substepTotal = (app.doc.substeps || []).length;
  const edges = parseEdges();

  els.vbStepCount.textContent = String(steps.length + substepTotal);

  // Briefing stops render alongside structure so undo/redo, file open, and
  // library switches always refresh the walkthrough list too.
  updatePresentationUi();

  // Visible option labels use sequence numbers and titles — never internal IDs.
  const selectedConnectFrom = els.vbConnectFrom.value;
  els.vbConnectFrom.innerHTML = `<option value="">(None — Standalone)</option>`;
  steps.forEach(step => {
    const opt = document.createElement("option");
    opt.value = step.id;
    opt.textContent = stepDisplayName(step);
    els.vbConnectFrom.appendChild(opt);
  });
  if (selectedConnectFrom) els.vbConnectFrom.value = selectedConnectFrom;

  if (els.vbAddPhaseSelect) {
    const selectedPhase = els.vbAddPhaseSelect.value;
    els.vbAddPhaseSelect.innerHTML = `<option value="">(No phase — after the last step)</option>`;
    orderedPhases().forEach(phase => {
      const opt = document.createElement("option");
      opt.value = phase.id;
      opt.textContent = phase.title || "Untitled phase";
      els.vbAddPhaseSelect.appendChild(opt);
    });
    if (selectedPhase) els.vbAddPhaseSelect.value = selectedPhase;
  }

  renderStructureList(steps);

  if (app.selectedLink) {
    const edge = edges.find(e => e.id === app.selectedLink);
    if (edge) {
      els.inspectorActiveContent.hidden = true;
      els.inspectorEmptyContent.hidden = true;
      if (els.inspectorLinkContent) els.inspectorLinkContent.hidden = false;

      els.inspectorTitle.textContent = `🔍 Connection Inspector`;
      els.inspectorSubtitle.textContent = `Arrow from "${stepLabel(edge.source)}" to "${stepLabel(edge.target)}"`;
      if (els.inspectorLinkLabel) els.inspectorLinkLabel.value = edge.label || "";

      const settings = connectionSettings(edge.id);
      const currentRoute = settings.route || "auto";
      const currentWidth = settings.width || "normal";

      if (els.inspectorLinkRoutePicker) {
        els.inspectorLinkRoutePicker.querySelectorAll("button").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.route === currentRoute);
        });
      }

      if (els.inspectorLinkWidthPicker) {
        els.inspectorLinkWidthPicker.querySelectorAll("button").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.width === currentWidth);
        });
      }
    } else {
      app.selectedLink = null;
      if (els.inspectorLinkContent) els.inspectorLinkContent.hidden = true;
      els.inspectorEmptyContent.hidden = false;
    }
  } else if (app.selected.size === 1) {
    if (els.inspectorLinkContent) els.inspectorLinkContent.hidden = true;
    const id = Array.from(app.selected)[0];
    const step = findStep(id);
    const sub = step ? null : findSubstep(id);
    const isSubstep = Boolean(sub);
    const node = step || sub || { id, label: app.nodeLabels[id] || "Selected step", shape: "rectangle" };

    els.inspectorActiveContent.hidden = false;
    els.inspectorEmptyContent.hidden = true;
    // Users never see internal IDs: main steps are named by sequence number,
    // substeps by a parent-qualified letter (PRODUCT_CONTRACT.md §2.2.5).
    if (isSubstep) {
      const parent = findStep(sub.parentId);
      const letter = substepLetter(substepsOf(sub.parentId).indexOf(sub));
      els.inspectorTitle.textContent = `🔍 Substep Inspector`;
      els.inspectorSubtitle.textContent = `Substep ${letter} of "${parent ? parent.label : "its step"}"`;
    } else if (step) {
      els.inspectorTitle.textContent = `🔍 Step Inspector`;
      els.inspectorSubtitle.textContent = `Step ${step.sequence} of ${steps.length}${step.shape === "diamond" ? " — a decision" : ""}`;
    } else {
      els.inspectorTitle.textContent = `🔍 Step Inspector`;
      els.inspectorSubtitle.textContent = "Editing the selected step";
    }
    els.inspectorLabel.value = node.label;

    els.inspectorShapePicker.innerHTML = "";
    SHAPES.forEach(s => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `vb-shape-btn ${node.shape === s.id ? "active" : ""}`;
      btn.textContent = s.label;
      btn.addEventListener("click", () => changeNodeShape(s.id));
      els.inspectorShapePicker.appendChild(btn);
    });

    els.inspectorColorPicker.innerHTML = "";
    PALETTES.forEach(p => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vb-color-chip-btn";
      btn.innerHTML = `<span class="dot" style="background:${p.fill}; border-color:${p.border}"></span><span>${p.name}</span>`;
      btn.addEventListener("click", () => applyPalette(p));
      els.inspectorColorPicker.appendChild(btn);
    });

    els.inspectorBadgePicker.innerHTML = "";
    HIGHLIGHTS.forEach(h => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `vb-badge-chip-btn ${app.doc.badges[id] === h.id ? "active" : ""}`;
      btn.textContent = `${h.glyph} ${h.label}`;
      btn.addEventListener("click", () => changeHighlight(h.id));
      els.inspectorBadgePicker.appendChild(btn);
    });

    // Phase membership (main steps only — substeps belong to their parent).
    if (els.inspectorPhaseField) {
      els.inspectorPhaseField.hidden = isSubstep || !step;
      if (step && els.inspectorPhaseSelect) {
        els.inspectorPhaseSelect.innerHTML = `<option value="">(No phase)</option>`;
        orderedPhases().forEach(phase => {
          const opt = document.createElement("option");
          opt.value = phase.id;
          opt.textContent = phase.title || "Untitled phase";
          els.inspectorPhaseSelect.appendChild(opt);
        });
        els.inspectorPhaseSelect.value = step.phaseId || "";
      }
    }

    // Authored arrows are a main-step concept: substep chains are implicit, and no
    // connection may cross a substep cluster boundary (PRODUCT_CONTRACT.md §2.2) —
    // so a selected substep simply never offers arrow controls.
    if (els.inspectorConnectionsField) els.inspectorConnectionsField.hidden = isSubstep;
    if (els.inspectorAddConnField) els.inspectorAddConnField.hidden = isSubstep;
    els.inspectorConnectionsList.innerHTML = "";
    els.inspectorTargetSelect.innerHTML = "";
    if (!isSubstep) {
      const nodeEdges = edges.filter(e => e.source === id || e.target === id);
      if (!nodeEdges.length) {
        els.inspectorConnectionsList.innerHTML = `<div class="vb-empty-state" style="padding:8px; font-size:10.5px">No connected arrows for this step yet</div>`;
      } else {
        nodeEdges.forEach(e => {
          const isOutgoing = e.source === id;
          const otherId = isOutgoing ? e.target : e.source;
          const item = document.createElement("div");
          item.className = "vb-conn-item";
          const desc = document.createElement("span");
          desc.textContent = `${isOutgoing ? "➡️ To" : "⬅️ From"} "${stepLabel(otherId)}"`;
          const input = document.createElement("input");
          input.type = "text";
          input.value = e.label || "";
          input.placeholder = "Label";
          input.setAttribute("aria-label", `Arrow label ${isOutgoing ? "to" : "from"} ${stepLabel(otherId)}`);
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "vb-conn-del-btn";
          delBtn.title = "Delete Arrow";
          delBtn.setAttribute("aria-label", `Delete arrow ${isOutgoing ? "to" : "from"} ${stepLabel(otherId)}`);
          delBtn.textContent = "×";
          item.append(desc, input, delBtn);
          // Target this exact connection by its opaque ID (e.id), never by the source/target
          // pair — two connections between the same two steps must stay independently
          // addressable (PRODUCT_CONTRACT.md §2.3).
          input.addEventListener("change", () => updateLinkLabel(e.id, input.value));
          delBtn.addEventListener("click", () => deleteLink(e.id));
          els.inspectorConnectionsList.appendChild(item);
        });
      }

      steps.filter(s => s.id !== id).forEach(s => {
        const opt = document.createElement("option");
        opt.value = s.id;
        opt.textContent = stepDisplayName(s);
        els.inspectorTargetSelect.appendChild(opt);
      });
    }

    if (els.inspectorPromoteBtn) els.inspectorPromoteBtn.hidden = !isSubstep;
    if (els.inspectorAddSubstepBtn) els.inspectorAddSubstepBtn.textContent = isSubstep ? "↳ Add Substep After" : "↳ Add Substep";
    if (els.inspectorAddNextBtn) els.inspectorAddNextBtn.textContent = isSubstep ? "➕ Add Next Substep" : "➕ Add Next Step";
    if (els.inspectorDeleteBtn) els.inspectorDeleteBtn.textContent = isSubstep ? "🗑️ Delete Substep" : "🗑️ Delete Step";
  } else {
    if (els.inspectorLinkContent) els.inspectorLinkContent.hidden = true;
    els.inspectorActiveContent.hidden = true;
    els.inspectorEmptyContent.hidden = false;
    if (app.selected.size > 1) {
      els.inspectorTitle.textContent = `🔍 Multi-Step Selection (${app.selected.size})`;
      els.inspectorSubtitle.textContent = "Use top toolbar controls to format multiple steps";
    } else {
      els.inspectorTitle.textContent = `🔍 Selected Step Inspector`;
      els.inspectorSubtitle.textContent = "Click any node on the canvas to inspect & edit";
    }
  }
}

function openEditNodeDialog(id) {
  app.dialogNodeId = id;
  const node = findStep(id) || findSubstep(id) || { id, label: app.nodeLabels[id] || "Step", shape: "rectangle" };

  els.dialogLabel.value = node.label;
  
  els.dialogShapePicker.innerHTML = "";
  SHAPES.forEach(s => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `vb-shape-btn ${node.shape === s.id ? "active" : ""}`;
    btn.textContent = s.label;
    btn.addEventListener("click", () => {
      els.dialogShapePicker.querySelectorAll(".vb-shape-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      changeNodeShape(s.id);
    });
    els.dialogShapePicker.appendChild(btn);
  });

  els.dialogColorPicker.innerHTML = "";
  PALETTES.forEach(p => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vb-color-chip-btn";
    btn.innerHTML = `<span class="dot" style="background:${p.fill}; border-color:${p.border}"></span><span>${p.name}</span>`;
    btn.addEventListener("click", () => applyPalette(p));
    els.dialogColorPicker.appendChild(btn);
  });

  els.editDialog.showModal();
}

/* --- Save File & Open File (Local Folder Support) --- */

function saveDiagramToFile() {
  const packageData = normalizedSnapshot();
  const jsonString = JSON.stringify(packageData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const filename = `${(app.title || "diagram").replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase()}.json`;
  downloadBlob(blob, filename);
  toast(`Saved ${filename} to your downloads / project folder`, "good");
}

/* --- Mermaid (.mmd) export — PRODUCT_CONTRACT.md §2.4: lossy by design, never silent.
   The export reads the live Studio document through the pure generateMermaidSource()
   projection and NEVER mutates it. For Studio documents a compatibility summary
   enumerating exactly what Mermaid cannot hold (substep grouping, arrangement
   coordinates, manual position/route overrides) is shown BEFORE anything is written.
   Legacy/text-only documents export their untouched source byte-identical. --- */

let mermaidExportPop = null;

function closeMermaidExportConfirm() {
  if (!mermaidExportPop) return;
  mermaidExportPop.remove();
  mermaidExportPop = null;
  document.removeEventListener("keydown", onMermaidExportKeydown, true);
  document.removeEventListener("pointerdown", onMermaidExportOutside, true);
  if (els.exportMermaidBtn) els.exportMermaidBtn.focus();
}

function onMermaidExportKeydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeMermaidExportConfirm();
  }
}

function onMermaidExportOutside(event) {
  if (mermaidExportPop && !mermaidExportPop.contains(event.target)
    && event.target !== els.exportMermaidBtn
    && !(els.exportMermaidBtn && els.exportMermaidBtn.contains(event.target))) {
    closeMermaidExportConfirm();
  }
}

// The exact §2.4 losses that apply to the CURRENT document, in user language.
function mermaidExportLosses() {
  const losses = [];
  const portableShapes = new Set(["rectangle", "rounded", "stadium", "subroutine", "diamond", "circle", "hexagon", "parallelogram", "cylinder", "trapezoid", "callout"]);
  const nativeOnly = [...app.doc.steps, ...(app.doc.substeps || [])].filter(node => !portableShapes.has(node.shape || "rectangle"));
  if (nativeOnly.length) {
    losses.push(`${nativeOnly.length} Studio-native ${nativeOnly.length === 1 ? "shape becomes" : "shapes become"} a rectangle in Mermaid text (document, file package, or cloud); Studio JSON/SVG/PDF keeps the exact shape`);
  }
  const subCount = (app.doc.substeps || []).length;
  if (subCount) {
    losses.push(`${subCount} substep${subCount === 1 ? " loses its" : "s lose their"} grouping — every box and arrow stays in the file, but they become ordinary steps inside their parent's phase`);
  }
  const arrangement = ARRANGEMENT_INFO[currentArrangement()];
  losses.push(`${arrangement.name} arrangement coordinates are dropped — Mermaid has no coordinate syntax, so whoever opens the file re-lays it out`);
  const overrideCount = countManualPositionOverrides()
    + Object.keys((app.doc.overrides || {}).routes || {}).length;
  if (overrideCount) {
    losses.push(`${overrideCount} manual position/route adjustment${overrideCount === 1 ? " is" : "s are"} dropped`);
  }
  const badgeCount = Object.keys(app.doc.badges || {}).length;
  if (badgeCount) {
    losses.push(`${badgeCount} status badge${badgeCount === 1 ? " is" : "s are"} dropped — Mermaid text has no badge or glow/accent concept`);
  }
  const routedCount = (app.doc.connections || []).filter(conn => {
    const routing = conn.routing || {};
    return (routing.mode && routing.mode !== "auto") || (routing.corridor && routing.corridor !== "auto");
  }).length;
  if (routedCount) losses.push(`${routedCount} connection routing preference${routedCount === 1 ? " is" : "s are"} dropped — Mermaid recomputes corridors`);
  return losses;
}

// Produces the Mermaid text to write, without touching the live document. Legacy
// documents export their original text byte-identical (§2.4 strict gate).
function mermaidExportText() {
  return app.doc.legacyMode
    ? (typeof app.doc.legacySource === "string" ? app.doc.legacySource : "")
    : generateMermaidSource(app.doc);
}

function performMermaidExport() {
  const text = mermaidExportText();
  const name = filename("mmd");
  downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), name);
  toast(`Saved ${name}`, "good");
}

function openMermaidExportConfirm() {
  closeMermaidExportConfirm();
  const losses = mermaidExportLosses();
  const pop = document.createElement("div");
  pop.id = "mermaid-export-confirm-pop";
  pop.className = "confirm-pop";
  pop.setAttribute("role", "alertdialog");
  pop.setAttribute("aria-label", "Mermaid export compatibility summary");
  pop.innerHTML = `
    <p class="confirm-pop-text">Export this diagram as Mermaid text (.mmd)?</p>
    <p class="confirm-pop-hint">Mermaid cannot hold everything a Studio diagram can. This export will mean:</p>
    <ul class="confirm-pop-list">${losses.map(item => `<li>${item}</li>`).join("")}</ul>
    <p class="confirm-pop-hint">Your diagram here is not changed by exporting. Use 💾 Save File (.json) to keep everything.</p>
    <div class="confirm-pop-actions">
      <button type="button" id="mermaid-export-cancel" class="tool-button">Cancel</button>
      <button type="button" id="mermaid-export-confirm" class="primary">Export .mmd</button>
    </div>`;
  document.body.appendChild(pop);
  const anchor = els.exportMermaidBtn
    ? els.exportMermaidBtn.getBoundingClientRect()
    : { left: 16, bottom: 16 };
  pop.style.top = `${Math.round(Math.min(anchor.bottom + 8, Math.max(8, window.innerHeight - pop.offsetHeight - 8)))}px`;
  pop.style.left = `${Math.round(Math.max(8, Math.min(anchor.left, window.innerWidth - pop.offsetWidth - 8)))}px`;
  mermaidExportPop = pop;
  pop.querySelector("#mermaid-export-cancel").addEventListener("click", closeMermaidExportConfirm);
  pop.querySelector("#mermaid-export-confirm").addEventListener("click", () => {
    closeMermaidExportConfirm();
    performMermaidExport();
  });
  document.addEventListener("keydown", onMermaidExportKeydown, true);
  document.addEventListener("pointerdown", onMermaidExportOutside, true);
  pop.querySelector("#mermaid-export-cancel").focus();
}

function requestMermaidExport() {
  if (app.doc.legacyMode) {
    // Legacy text IS Mermaid already — it exports byte-identical with nothing lost,
    // so there is no compatibility summary to show.
    performMermaidExport();
    return;
  }
  if (!(app.doc.steps || []).length) {
    toast("There is nothing to export yet — add a step first.");
    return;
  }
  openMermaidExportConfirm();
}

function openDiagramFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const content = e.target.result;
      if (!content || typeof content !== "string") {
        toast("Could not read file. Ensure it contains valid text or diagram JSON.", "bad");
        return;
      }

      if (file.name.endsWith(".json")) {
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch {
          toast("Selected JSON file is malformed. Check structure and try again.", "bad");
          return;
        }

        // Malformed, partially-migrated, or future-schemaVersion JSON is rejected here with
        // a clear message and never touches the currently-loaded diagram.
        const result = coerceToStudioDocument(parsed);
        if (!result.ok) {
          toast(`Could not open "${file.name}": ${result.error}`, "bad");
          return;
        }
        // Checkpoint the in-progress edit (if any) before switching documents, then
        // checkpoint the freshly-opened document itself, so undo/redo never crosses the
        // file-open boundary into an unrelated prior document's history.
        commitPendingHistory();
        restoreSnapshot(result.doc);
        pushHistory();
        updateWorkspacePath(null);
        toast(`Opened diagram "${result.doc.title || file.name}"`, "good");
        if (result.migratedFromLegacy) toast("Converted to the current Studio document format.", "good");
        if (result.doc.conversionNotice) toast(result.doc.conversionNotice, "");
        return;
      }

      // .mmd / .mermaid / .txt: import as raw Mermaid, converted through the same
      // one-time migration path used for legacy saves.
      let doc;
      try {
        doc = migrateLegacyDataToDoc({
          id: `diag-${Date.now()}`,
          title: file.name.replace(/\.[^/.]+$/, ""),
          source: content,
          fontFamily: app.fontFamily || "Inter",
          fontSize: app.fontSize || 16,
          positions: {},
          nodeStyles: {},
          badges: {},
          linkSettings: {}
        });
      } catch {
        toast(`Could not parse "${file.name}" as Mermaid.`, "bad");
        return;
      }
      commitPendingHistory();
      restoreSnapshot(doc);
      pushHistory();
      updateWorkspacePath(null);
      toast(`Opened Mermaid file "${file.name}"`, "good");
      if (doc.conversionNotice) toast(doc.conversionNotice, "");
    } catch {
      toast("Could not read file. Ensure it is a valid Mermaid (.mmd) or Mermaid Studio (.json) file.", "bad");
    }
  };
  reader.readAsText(file);
}

/* --- SVG Export & Helpers --- */

function collectFontFaceCss() {
  const rules = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules || [])) {
        if (rule.type === CSSRule.FONT_FACE_RULE) rules.push(rule.cssText);
      }
    } catch {}
  }
  return rules.join("\n");
}

function exportSvgMarkup() {
  const svg = app.currentSvg;
  if (!svg) throw new Error("There is no valid diagram to export yet.");
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.querySelectorAll(".is-selected").forEach(node => node.classList.remove("is-selected"));
  // Interaction-only affordances (invisible click targets, route drag handles) never
  // belong in an exported image.
  clone.querySelectorAll(".ms-link-hit-path, .ms-route-handle").forEach(node => node.remove());
  clone.querySelectorAll(".is-selected-link, .is-selected-link-hit").forEach(node => {
    node.classList.remove("is-selected-link", "is-selected-link-hit");
  });
  clone.querySelectorAll("[tabindex], [aria-pressed], [role=button]").forEach(node => {
    node.removeAttribute("tabindex");
    node.removeAttribute("aria-pressed");
    if (node.getAttribute("role") === "button") node.removeAttribute("role");
  });
  // Export bounds always come from the scene's FULL content bounding box (same padding
  // rule as updateStudioViewBox), never from the on-screen pan/zoom viewport — panning
  // or zooming the canvas must never crop or shift the exported image.
  let box = svgViewBox(svg);
  try {
    const bb = svg.getBBox();
    if (bb && bb.width > 0 && bb.height > 0) {
      const pad = 60;
      box = { x: bb.x - pad, y: bb.y - pad, width: bb.width + pad * 2, height: bb.height + pad * 2 };
    }
  } catch {}
  clone.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
  clone.setAttribute("width", String(box.width));
  clone.setAttribute("height", String(box.height));
  clone.removeAttribute("style");

  const ns = "http://www.w3.org/2000/svg";
  let defs = clone.querySelector(":scope > defs");
  if (!defs) {
    defs = document.createElementNS(ns, "defs");
    clone.insertBefore(defs, clone.firstChild);
  }
  const style = document.createElementNS(ns, "style");
  style.textContent = collectFontFaceCss();
  defs.appendChild(style);
  const pattern = document.createElementNS(ns, "pattern");
  pattern.setAttribute("id", "ms-export-grid");
  pattern.setAttribute("width", "18"); pattern.setAttribute("height", "18");
  pattern.setAttribute("patternUnits", "userSpaceOnUse");
  const dot = document.createElementNS(ns, "circle");
  dot.setAttribute("cx", "1"); dot.setAttribute("cy", "1"); dot.setAttribute("r", ".75"); dot.setAttribute("fill", "#D8DDE7");
  pattern.appendChild(dot);
  defs.appendChild(pattern);
  const background = document.createElementNS(ns, "rect");
  background.setAttribute("x", String(box.x)); background.setAttribute("y", String(box.y));
  background.setAttribute("width", String(box.width)); background.setAttribute("height", String(box.height));
  background.setAttribute("fill", "#F7F8FB");
  const grid = document.createElementNS(ns, "rect");
  grid.setAttribute("x", String(box.x)); grid.setAttribute("y", String(box.y));
  grid.setAttribute("width", String(box.width)); grid.setAttribute("height", String(box.height));
  grid.setAttribute("fill", "url(#ms-export-grid)");
  const insertBefore = Array.from(clone.childNodes).find(node => node !== defs && node.nodeName.toLowerCase() !== "title") || null;
  clone.insertBefore(background, insertBefore);
  clone.insertBefore(grid, insertBefore);
  return { markup: new XMLSerializer().serializeToString(clone), box };
}

function filename(extension) {
  const base = (app.title || firstNodeLabel() || `mermaid-diagram-${timestamp()}`)
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64)
    .toLowerCase();
  return `${base || `mermaid-diagram-${timestamp()}`}.${extension}`;
}

function firstNodeLabel() {
  return Object.values(app.nodeLabels)[0] || "";
}

function timestamp() {
  const now = new Date();
  return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function pngCrc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xEDB88320 : 0);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Canvas encoders normally mark PNGs as 96 DPI even when the pixel dimensions are
// print-ready. Insert a standards-compliant pHYs chunk (pixels per metre) immediately
// after IHDR so print/layout software reads the document's 300+ DPI intent correctly.
async function setPngDpi(blob, dpi) {
  const source = new Uint8Array(await blob.arrayBuffer());
  if (source.length < 33 || source[0] !== 137 || source[1] !== 80 || source[2] !== 78 || source[3] !== 71) return blob;
  const ppm = Math.round(Math.max(300, Number(dpi) || 300) / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // pHYs
  view.setUint32(8, ppm); view.setUint32(12, ppm); chunk[16] = 1;
  view.setUint32(17, pngCrc32(chunk.slice(4, 17)));
  return new Blob([source.slice(0, 33), chunk, source.slice(33)], { type: "image/png" });
}

async function savePng() {
  const original = els.exportPng.innerHTML;
  els.exportPng.disabled = true;
  els.exportPng.textContent = "Preparing…";
  try {
    const { markup, box } = exportSvgMarkup();
    const blob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("The browser could not prepare the PNG."));
      image.src = url;
    });
    const exportSpec = ensureNativeDocumentDefaults(app.doc).exportSettings;
    const desiredWidth = Math.max(1, box.width);
    const desiredHeight = Math.max(1, box.height);
    const targetScale = Math.max(2, exportSpec.minRasterBounds / Math.max(desiredWidth, desiredHeight));
    const budgetScale = Math.min(
      exportSpec.maxRasterSide / desiredWidth,
      exportSpec.maxRasterSide / desiredHeight,
      Math.sqrt(exportSpec.maxRasterPixels / (desiredWidth * desiredHeight))
    );
    const scale = Math.max(0.01, Math.min(targetScale, budgetScale));
    const width = Math.max(1, Math.floor(desiredWidth * scale));
    const height = Math.max(1, Math.floor(width * box.height / box.width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#F7F8FB";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    URL.revokeObjectURL(url);
    const encoded = await new Promise(resolve => canvas.toBlob(resolve, "image/png", 1));
    if (!encoded) throw new Error("The browser could not encode the PNG.");
    const png = await setPngDpi(encoded, exportSpec.rasterDpi);
    downloadBlob(png, filename("png"));
    toast(`Saved ${filename("png")} at ${width} × ${height} · ${exportSpec.rasterDpi} DPI`, "good");
  } catch (error) {
    toast(error.message || "PNG export failed", "bad");
  } finally {
    els.exportPng.disabled = false;
    els.exportPng.innerHTML = original;
  }
}

function saveSvg() {
  try {
    const { markup } = exportSvgMarkup();
    downloadBlob(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }), filename("svg"));
    toast(`Saved ${filename("svg")}`, "good");
  } catch (error) {
    toast(error.message || "SVG export failed", "bad");
  }
}

function printPdf() {
  try {
    const { markup } = exportSvgMarkup();
    document.querySelector("#ms-print-stage")?.remove();
    const stage = document.createElement("section");
    stage.id = "ms-print-stage";
    stage.setAttribute("aria-label", "Vector diagram prepared for print or PDF");
    stage.innerHTML = markup;
    document.body.appendChild(stage);
    const cleanup = () => {
      stage.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    requestAnimationFrame(() => window.print());
  } catch (error) {
    toast(error.message || "Could not prepare the vector PDF print view", "bad");
  }
}

/* --- Briefing HTML export ----------------------------------------------
   A self-contained, offline briefing web page: the full exported SVG scene
   (fonts embedded by exportSvgMarkup) plus the walkthrough stops and a minimal
   viewer — keyboard/HUD stop navigation with the same animated camera, free
   pan/zoom, no editing. It carries the same no-network CSP posture as the app
   itself, so the file can be emailed or put on a share drive and simply opened. */

function briefingPlaylist(box) {
  const stops = presentationStops().map(stop => deepCopy(stop));
  if (stops.length) return stops;
  return [{ id: "overview", title: app.title || "Overview", view: { x: box.x, y: box.y, width: box.width, height: box.height } }];
}

function buildBriefingHtml() {
  const { markup, box } = exportSvgMarkup();
  const stops = briefingPlaylist(box);
  const title = app.title || "Process Diagram";
  // <-escaping keeps any label text (or a literal script-close tag) from
  // terminating the inline data block. The viewer's own script tags are built
  // through a runtime join (below) so the minified app bundle never carries a
  // literal script tag inside a string: build.mjs only escapes the closing
  // form, the verify suite locates the app's real script tag by searching the
  // built HTML, and esbuild constant-folds any literal-only concatenation.
  const scriptTag = ["scr", "ipt"].join("");
  const data = JSON.stringify({
    title,
    box: { x: box.x, y: box.y, width: box.width, height: box.height },
    stops
  }).replace(/</g, "\\u003c");
  const esc = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:,">
<title>${esc(title)} — Briefing</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 100%; height: 100%; overflow: hidden; }
  body { background: #F7F8FB; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  #stage { position: absolute; inset: 0; overflow: hidden; cursor: grab; touch-action: none; }
  #stage.dragging { cursor: grabbing; }
  #scene { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
  #scene svg { display: block; }
  .hud {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 10;
    display: flex; align-items: center; gap: 10px; padding: 8px 12px;
    background: rgba(23,31,51,0.92); color: #eef2fa;
    border: 1px solid rgba(255,255,255,0.14); border-radius: 12px;
    box-shadow: 0 8px 28px rgba(10,16,30,0.4);
    opacity: 0.35; transition: opacity .18s ease;
  }
  .hud:hover, .hud:focus-within { opacity: 1; }
  .hud button {
    height: 30px; min-width: 30px; padding: 0 9px; display: grid; place-items: center;
    font-size: 15px; color: #eef2fa; background: rgba(255,255,255,0.1);
    border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; cursor: pointer;
  }
  .hud button:hover:not(:disabled) { background: rgba(255,255,255,0.22); }
  .hud button:disabled { opacity: .35; cursor: default; }
  .hud button:focus-visible { outline: 2px solid #9cc0ff; outline-offset: 1px; }
  .hud-info { display: grid; gap: 1px; min-width: 130px; max-width: 48vw; text-align: center; }
  .hud-info strong { font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hud-info span { font-size: 10px; color: #b7c3da; }
  .hud-hint { font-size: 10px; color: #93a1bd; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .hud { transition: none; } }
</style>
</head>
<body>
<div id="stage" aria-label="Process diagram briefing. Use the left and right arrow keys to move between stops."><div id="scene">${markup}</div></div>
<div class="hud" role="toolbar" aria-label="Briefing controls">
  <button type="button" id="prev" title="Previous stop (Left arrow)" aria-label="Previous stop">‹</button>
  <div class="hud-info" aria-live="polite"><strong id="stop-title"></strong><span id="counter"></span></div>
  <button type="button" id="next" title="Next stop (Right arrow or Space)" aria-label="Next stop">›</button>
  <span class="hud-hint" aria-hidden="true">→ next · ← back · drag to pan · Ctrl+scroll to zoom · 0 reframe</span>
</div>
<${scriptTag}>
"use strict";
const DATA = ${data};
const BOX = DATA.box;
const STOPS = DATA.stops;
const scene = document.getElementById("scene");
const stage = document.getElementById("stage");
const stopTitle = document.getElementById("stop-title");
const counter = document.getElementById("counter");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
let z = 1, px = 0, py = 0, index = 0, flight = null;
const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function apply() { scene.style.transform = "translate(" + px + "px, " + py + "px) scale(" + z + ")"; }
function cameraFor(rect) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const zoom = Math.min(vw / rect.width, vh / rect.height);
  return {
    z: zoom,
    px: vw / 2 - zoom * (rect.x + rect.width / 2 - BOX.x),
    py: vh / 2 - zoom * (rect.y + rect.height / 2 - BOX.y)
  };
}
function visibleRect() {
  const vw = window.innerWidth, vh = window.innerHeight;
  return { x: BOX.x + (0 - px) / z, y: BOX.y + (0 - py) / z, width: vw / z, height: vh / z };
}
function cancelFlight() { if (flight != null) { cancelAnimationFrame(flight); flight = null; } }
function flyTo(rect, animate) {
  cancelFlight();
  const target = cameraFor(rect);
  if (animate === false || reduced) { z = target.z; px = target.px; py = target.py; apply(); return; }
  const from = visibleRect();
  const fromCx = from.x + from.width / 2, fromCy = from.y + from.height / 2;
  const toCx = rect.x + rect.width / 2, toCy = rect.y + rect.height / 2;
  const fromZ = z, toZ = target.z;
  const travel = Math.hypot(toCx - fromCx, toCy - fromCy) / Math.max(1, Math.min(rect.width, rect.height));
  const zoomHop = Math.abs(Math.log(toZ / Math.max(1e-6, fromZ)));
  const duration = Math.max(480, Math.min(1200, 480 + travel * 260 + zoomHop * 300));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const start = performance.now();
  const stepFrame = now => {
    flight = null;
    const t = Math.min(1, (now - start) / duration);
    const e = ease(t);
    z = Math.exp(Math.log(fromZ) + (Math.log(toZ) - Math.log(fromZ)) * e);
    const cx = fromCx + (toCx - fromCx) * e;
    const cy = fromCy + (toCy - fromCy) * e;
    px = window.innerWidth / 2 - z * (cx - BOX.x);
    py = window.innerHeight / 2 - z * (cy - BOX.y);
    apply();
    if (t < 1) flight = requestAnimationFrame(stepFrame);
    else { z = toZ; px = target.px; py = target.py; apply(); }
  };
  flight = requestAnimationFrame(stepFrame);
}
function show(i, animate) {
  index = Math.max(0, Math.min(STOPS.length - 1, i));
  const stop = STOPS[index];
  stopTitle.textContent = stop.title;
  counter.textContent = (index + 1) + " / " + STOPS.length;
  prevBtn.disabled = index === 0;
  nextBtn.disabled = index === STOPS.length - 1;
  flyTo(stop.view, animate);
}
prevBtn.addEventListener("click", () => show(index - 1));
nextBtn.addEventListener("click", () => show(index + 1));
document.addEventListener("keydown", event => {
  const key = event.key;
  const onButton = event.target instanceof Element && event.target.closest(".hud button");
  let handled = true;
  if (key === "ArrowRight" || key === "ArrowDown" || key === "PageDown" || ((key === " " || key === "Enter") && !onButton)) show(index + 1);
  else if (key === "ArrowLeft" || key === "ArrowUp" || key === "PageUp") show(index - 1);
  else if (key === "Home") show(0);
  else if (key === "End") show(STOPS.length - 1);
  else if (key === "0") show(index, false);
  else handled = false;
  if (handled) event.preventDefault();
});
let dragging = false, sx = 0, sy = 0, spx = 0, spy = 0;
stage.addEventListener("pointerdown", event => {
  if (event.button !== 0 || (event.target instanceof Element && event.target.closest(".hud"))) return;
  cancelFlight();
  dragging = true;
  stage.classList.add("dragging");
  try { stage.setPointerCapture(event.pointerId); } catch {}
  sx = event.clientX; sy = event.clientY; spx = px; spy = py;
});
stage.addEventListener("pointermove", event => {
  if (!dragging) return;
  px = spx + (event.clientX - sx);
  py = spy + (event.clientY - sy);
  apply();
});
const endDrag = () => { dragging = false; stage.classList.remove("dragging"); };
stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);
stage.addEventListener("wheel", event => {
  event.preventDefault();
  cancelFlight();
  if (event.ctrlKey || event.metaKey) {
    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    const next = Math.max(0.02, Math.min(24, z * factor));
    const k = next / z;
    px = event.clientX - k * (event.clientX - px);
    py = event.clientY - k * (event.clientY - py);
    z = next;
  } else {
    px -= event.deltaX;
    py -= event.deltaY;
  }
  apply();
}, { passive: false });
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => show(index, false), 160);
});
show(0, false);
</${scriptTag}>
</body>
</html>
`;
}

function exportBriefingHtml() {
  try {
    const html = buildBriefingHtml();
    const name = filename("briefing.html");
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), name);
    const stopCount = presentationStops().length;
    toast(`Saved ${name} — ${stopCount || "1 overview"} stop${stopCount === 1 ? "" : "s"}, plays offline in any browser`, "good");
  } catch (error) {
    toast(error.message || "Briefing export failed", "bad");
  }
}

function syncControlsFromState() {
  els.title.value = app.title;
  els.fontFamily.value = app.fontFamily;
  els.fontSize.value = String(app.fontSize);
  updateArrangementUi();
}

function populateControls() {
  PALETTES.forEach(palette => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-button";
    button.style.setProperty("--swatch-fill", palette.fill);
    button.style.setProperty("--swatch-border", palette.border);
    button.innerHTML = `<span class="palette-swatch" aria-hidden="true"></span><span>${palette.name}</span>`;
    button.addEventListener("click", () => applyPalette(palette));
    els.paletteGrid.appendChild(button);
  });

  SHAPES.forEach(shape => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "shape-choice";
    button.innerHTML = `<span class="shape-sample ${shape.id}"><b>${shape.sample}</b></span><span>${shape.label}</span>`;
    button.addEventListener("click", () => changeNodeShape(shape.id));
    els.shapeGrid.appendChild(button);
  });

  HIGHLIGHTS.forEach(highlight => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "highlight-choice";
    button.innerHTML = `<span class="badge-preview ${highlight.id}" aria-hidden="true">${highlight.glyph}</span><span>${highlight.label}</span>`;
    button.addEventListener("click", () => changeHighlight(highlight.id));
    els.highlightGrid.appendChild(button);
  });

  // The beginner Add card uses the same complete semantic catalog as the toolbar
  // and inspector; no shape is hidden behind code-only Mermaid syntax.
  if (els.vbShapePicker) {
    els.vbShapePicker.replaceChildren();
    SHAPES.forEach((shape, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `vb-shape-btn ${index === 0 ? "active" : ""}`;
      btn.dataset.shape = shape.id;
      btn.title = shape.label;
      btn.textContent = shape.label;
      els.vbShapePicker.appendChild(btn);
    });
  }

  els.vbColorPicker.innerHTML = "";
  PALETTES.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `vb-color-chip-btn ${idx === 7 ? "active" : ""}`;
    btn.innerHTML = `<span class="dot" style="background:${p.fill}; border-color:${p.border}"></span><span>${p.name}</span>`;
    btn.addEventListener("click", () => {
      els.vbColorPicker.querySelectorAll(".vb-color-chip-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      app.activeColor = p.name;
    });
    els.vbColorPicker.appendChild(btn);
  });
}

function bindColorPair(picker, textInput) {
  picker.addEventListener("input", () => { textInput.value = picker.value.toUpperCase(); });
  textInput.addEventListener("change", () => {
    const value = validHex(textInput.value);
    if (value) {
      textInput.value = value;
      picker.value = value;
    } else {
      textInput.value = picker.value.toUpperCase();
      toast("Use a six-digit hex color such as #2F6FEB", "bad");
    }
  });
}

populateControls();
bindColorPair(els.customFillPicker, els.customFill);
bindColorPair(els.customBorderPicker, els.customBorder);
bindColorPair(els.customTextPicker, els.customText);
renderLibraryDropdown();
syncControlsFromState();

/* --- Event Listeners --- */

els.applyCustom.addEventListener("click", () => {
  const fill = validHex(els.customFill.value);
  const border = validHex(els.customBorder.value);
  const text = validHex(els.customText.value);
  if (!fill || !border || !text) return toast("Check the three custom hex colors", "bad");
  applyPalette({ fill, border, text, name: "custom" });
});

els.title.addEventListener("input", () => {
  app.title = els.title.value.trimStart();
  scheduleHistory();
  scheduleSave();
  if (app.currentSvg) app.currentSvg.setAttribute("aria-label", app.title || "Mermaid process diagram");
});

els.presetSelector.addEventListener("change", () => {
  const key = els.presetSelector.value;
  const preset = PRESETS[key];
  if (!preset) return;

  if (app.doc.steps.length > 0) {
    if (!confirm("Switching templates will replace your current diagram code and positions. Continue?")) {
      return;
    }
  }

  commitPendingHistory();
  const doc = documentFromPreset(preset, {
    id: app.id || `diag-${Date.now()}`,
    title: preset.title,
    fontFamily: app.fontFamily || "Inter",
    fontSize: app.fontSize || 16
  });
  restoreSnapshot(doc);
  pushHistory();
  updateWorkspacePath(null);
  updateSelectionUi();
  toast(`Loaded template: ${preset.title}`, "good");
});

els.librarySelect.addEventListener("change", () => {
  const selectedId = els.librarySelect.value;
  const list = loadLibrary();
  const target = list.find(item => item.id === selectedId);
  if (!target) return;
  // Library entries saved by a pre-phase-02 build of this app are still the old
  // {source, positions, ...} shape; migrate them the same way an opened file is migrated.
  const result = coerceToStudioDocument(target);
  if (!result.ok) {
    toast(`Could not load "${target.title || selectedId}": ${result.error}`, "bad");
    return;
  }
  // Checkpoint before and after switching documents so undo/redo never crosses the
  // library-open boundary into an unrelated prior document's history.
  commitPendingHistory();
  restoreSnapshot(result.doc);
  pushHistory();
  updateWorkspacePath(null);
  toast(`Loaded diagram "${result.doc.title}"`, "good");
});

/* New Diagram Button */
els.topbarNewBtn.addEventListener("click", () => {
  els.newDialogTitle.value = "New Diagram";
  els.newDiagramDialog.showModal();
});

function createNewDiagram(title, templateKey = "blank") {
  commitPendingHistory();

  const preset = PRESETS[templateKey] || PRESETS["blank"];

  const doc = documentFromPreset(preset, {
    id: `diag-${Date.now()}`,
    title,
    fontFamily: app.fontFamily || "Inter",
    fontSize: app.fontSize || 16
  });

  restoreSnapshot(doc);
  pushHistory();
  updateWorkspacePath(null);
  toast(`Created new diagram "${title}"`, "good");
}

els.newDiagramForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = els.newDialogTitle.value.trim() || "New Diagram";
  createNewDiagram(title, els.newDialogTemplate.value || "blank");
  els.newDiagramDialog.close();
});

els.newDialogCancelBtn.addEventListener("click", () => els.newDiagramDialog.close());
els.closeNewDialogX.addEventListener("click", () => els.newDiagramDialog.close());

function closeWelcome() {
  els.welcomeScreen.hidden = true;
}

function titleFromWelcomePrompt(value) {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (!clean) return "My Diagram";
  return clean.length > 72 ? `${clean.slice(0, 69).trim()}…` : clean;
}

els.welcomeCreateBtn.addEventListener("click", () => {
  const prompt = els.welcomePrompt.value.trim();
  if (!prompt && !app.aiSource) {
    els.welcomePrompt.focus();
    return;
  }
  if (app.localAiReady) {
    openAiAssistant(prompt);
  } else {
    createNewDiagram(titleFromWelcomePrompt(prompt));
    closeWelcome();
  }
});

document.querySelectorAll("[data-welcome-example]").forEach(button => {
  button.addEventListener("click", () => {
    els.welcomePrompt.value = button.dataset.welcomeExample || "";
    els.welcomePrompt.focus();
  });
});

els.welcomeTemplateBtn.addEventListener("click", () => {
  els.newDialogTitle.value = "New Diagram";
  els.newDiagramDialog.showModal();
});
els.welcomeEditorBtn.addEventListener("click", closeWelcome);
els.welcomeOpenFileBtn.addEventListener("click", () => els.importFileInput.click());
els.welcomeSourceButton.addEventListener("click", () => els.welcomeSourceInput.click());
els.welcomeSourceInput.addEventListener("change", () => attachAiSourceFile(els.welcomeSourceInput.files?.[0]));

els.aiStudioBtn.addEventListener("click", () => openAiAssistant());
els.aiGenerateBtn.addEventListener("click", generateAiJson);
els.aiImportBtn.addEventListener("click", importAiJson);
els.aiCloseBtn.addEventListener("click", () => els.aiDialog.close());
els.aiCloseX.addEventListener("click", () => els.aiDialog.close());
els.aiSourceButton.addEventListener("click", () => els.aiSourceInput.click());
els.aiSourceInput.addEventListener("change", () => attachAiSourceFile(els.aiSourceInput.files?.[0]));
els.aiSourceRemove.addEventListener("click", removeAiSource);
els.aiJsonOutput.addEventListener("input", () => {
  try {
    const parsed = JSON.parse(els.aiJsonOutput.value);
    els.aiImportBtn.disabled = !parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges);
  } catch {
    els.aiImportBtn.disabled = true;
  }
});

function enableSourceDropTarget(element) {
  if (!element) return;
  element.addEventListener("dragover", event => {
    if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  element.addEventListener("drop", event => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    event.preventDefault();
    attachAiSourceFile(file);
  });
}

enableSourceDropTarget(els.welcomePrompt);
enableSourceDropTarget(els.aiSourceState?.closest(".ai-source-panel"));

els.workspaceOpenBtn.addEventListener("click", async () => {
  try {
    await refreshWorkspaceFiles();
    els.workspaceDialog.showModal();
  } catch (error) {
    toast(`Could not load the workspace: ${error.message}`, "bad");
  }
});
els.workspaceSaveBtn.addEventListener("click", saveCurrentToWorkspace);
els.workspaceRefreshBtn.addEventListener("click", () => refreshWorkspaceFiles().catch(error => toast(error.message, "bad")));
els.workspaceCloseBtn.addEventListener("click", () => els.workspaceDialog.close());
els.workspaceCloseX.addEventListener("click", () => els.workspaceDialog.close());

/* Save File & Open File */
els.saveFileBtn.addEventListener("click", saveDiagramToFile);
if (els.exportMermaidBtn) els.exportMermaidBtn.addEventListener("click", requestMermaidExport);
els.openFileBtn.addEventListener("click", () => els.importFileInput.click());
els.importFileInput.addEventListener("change", e => {
  const file = e.target.files?.[0];
  if (file) {
    openDiagramFile(file);
    els.importFileInput.value = "";
  }
});

/* Arrangement menu */
if (els.arrangeOptions) {
  els.arrangeOptions.querySelectorAll(".arrange-option").forEach(btn => {
    btn.addEventListener("click", () => setArrangement(btn.dataset.arrange));
  });
}
if (els.arrangeSummary) {
  // A <summary> cannot be natively disabled; block opening the menu for
  // text-only (legacy) diagrams and explain why instead.
  els.arrangeSummary.addEventListener("click", event => {
    if (app.doc.legacyMode) {
      event.preventDefault();
      toast("This diagram is text-only (Advanced Mermaid). Convert it to a Studio diagram to use arrangements.", "bad");
    }
  });
}

/* Canvas Maximize Toggle.
   Contract: switching between Split View and Full Canvas must NOT jump the view —
   zoom/pan stay anchored on the same scene content unless the user explicitly asks
   for Arrange or Fit. Because the SVG fills the canvas with "meet" scaling, a
   wrapper resize changes the userspace→CSS mapping; we compensate pan/zoom so the
   scene stays exactly where it was on screen. The wrapper resize animates
   (transition on grid-template-columns), so we wait for its size to settle before
   measuring the "after" mapping. */
els.toggleMaximizeCanvasBtn.addEventListener("click", () => {
  const before = sceneCssMapping();
  const beforeZoom = app.zoomScale;
  const beforePanX = app.panX;
  const beforePanY = app.panY;

  app.isMaximized = !app.isMaximized;
  els.workspace.classList.toggle("canvas-maximized", app.isMaximized);
  els.maxCanvasLabel.textContent = app.isMaximized ? "Split View" : "Full Canvas";

  // setTimeout (not requestAnimationFrame) so the compensation still runs when
  // frame callbacks are throttled or suppressed (background tabs, headless).
  let prevWidth = -1;
  const settle = remaining => {
    const width = els.canvasWrapper ? els.canvasWrapper.clientWidth : 0;
    if (width !== prevWidth && remaining > 0) {
      prevWidth = width;
      window.setTimeout(() => settle(remaining - 1), 40);
      return;
    }
    const after = sceneCssMapping();
    if (before && after && after.s > 0) {
      const newZoom = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, beforeZoom * (before.s / after.s)));
      app.panX = beforePanX + beforeZoom * before.tx - newZoom * after.tx;
      app.panY = beforePanY + beforeZoom * before.ty - newZoom * after.ty;
      app.zoomScale = newZoom;
    }
    applyCanvasTransform();
  };
  window.setTimeout(() => settle(12), 0);

  toast(app.isMaximized ? "Maximized canvas to 100% width" : "Restored split view");
});

/* Canvas Zoom & Pan Floating Controls */
els.zoomInBtn.addEventListener("click", zoomCanvasIn);
els.zoomOutBtn.addEventListener("click", zoomCanvasOut);
els.zoomResetBtn.addEventListener("click", resetCanvasZoom);
els.zoomFitCanvasBtn.addEventListener("click", fitDiagramToCanvas);

/* Background Pointer Panning for Canvas */
let isCanvasPanning = false;
let startPanPointer = { x: 0, y: 0 };
let startPanPos = { x: 0, y: 0 };

if (els.canvasWrapper) {
  els.canvasWrapper.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;

    const target = event.target;
    if (
      target.closest("g.node") ||
      target.closest(".ms-route-handle") ||
      target.closest(".ms-link-hit-path") ||
      target.closest("button") ||
      target.closest("input") ||
      target.closest("select") ||
      target.closest(".canvas-zoom-controls") ||
      target.closest(".canvas-floating-toolbar") ||
      target.closest(".canvas-quick-add-bar")
    ) {
      return;
    }

    isCanvasPanning = true;
    cancelCameraFlight();
    els.canvasWrapper.classList.add("is-panning");
    try {
      els.canvasWrapper.setPointerCapture(event.pointerId);
    } catch {}
    startPanPointer = { x: event.clientX, y: event.clientY };
    startPanPos = { x: app.panX, y: app.panY };
  });

  els.canvasWrapper.addEventListener("pointermove", event => {
    if (!isCanvasPanning) return;
    const dx = event.clientX - startPanPointer.x;
    const dy = event.clientY - startPanPointer.y;
    app.panX = startPanPos.x + dx;
    app.panY = startPanPos.y + dy;
    pulseCanvasInteraction();
    scheduleCanvasTransform();
  });

  const endCanvasPan = event => {
    if (!isCanvasPanning) return;
    isCanvasPanning = false;
    els.canvasWrapper.classList.remove("is-panning");
    // A pointer gesture has a definite end — settle to the crisp raster now
    // instead of waiting out the idle timer (wheel streams still use it).
    if (canvasInteractionIdleTimer) clearTimeout(canvasInteractionIdleTimer);
    settleCanvasInteraction();
    try {
      if (event?.pointerId) els.canvasWrapper.releasePointerCapture(event.pointerId);
    } catch {}
  };

  els.canvasWrapper.addEventListener("pointerup", endCanvasPan);
  els.canvasWrapper.addEventListener("pointercancel", endCanvasPan);

  /* Pointer-Centered Zoom & Wheel Pan */
  els.canvasWrapper.addEventListener("wheel", event => {
    event.preventDefault();
    cancelCameraFlight();
    const rect = els.canvasWrapper.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    if (event.ctrlKey || event.metaKey) {
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      const oldScale = app.zoomScale;
      const newScale = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, oldScale * factor));

      if (newScale !== oldScale) {
        const k = newScale / oldScale;
        app.panX = mouseX - k * (mouseX - app.panX);
        app.panY = mouseY - k * (mouseY - app.panY);
        app.zoomScale = newScale;
        pulseCanvasInteraction();
        scheduleCanvasTransform();
      }
    } else {
      app.panX -= event.deltaX;
      app.panY -= event.deltaY;
      pulseCanvasInteraction();
      scheduleCanvasTransform();
    }
  }, { passive: false });

  /* Keyboard Navigation on Canvas Wrapper */
  els.canvasWrapper.addEventListener("keydown", event => {
    if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA" || document.activeElement.closest(".cm-editor"))) {
      return;
    }

    // Escape clears the current selection from anywhere inside the canvas region
    // (keyboard equivalent of clicking the empty background).
    if (event.key === "Escape") {
      if (app.selected.size || app.selectedLink) {
        event.preventDefault();
        clearCanvasSelection();
      }
      return;
    }

    // Pan/zoom shortcuts belong to the wrapper itself. When focus is on a child
    // (a node group, connection hit path, route handle, or zoom button), that
    // element owns its keys — do not also pan the canvas on the same keystroke.
    if (event.target !== els.canvasWrapper) return;

    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", "+", "=", "-", "0", "f"].includes(key)) {
      if (key === "arrowleft") { event.preventDefault(); app.panX += 40; pulseCanvasInteraction(); scheduleCanvasTransform(); }
      else if (key === "arrowright") { event.preventDefault(); app.panX -= 40; pulseCanvasInteraction(); scheduleCanvasTransform(); }
      else if (key === "arrowup") { event.preventDefault(); app.panY += 40; pulseCanvasInteraction(); scheduleCanvasTransform(); }
      else if (key === "arrowdown") { event.preventDefault(); app.panY -= 40; pulseCanvasInteraction(); scheduleCanvasTransform(); }
      else if (key === "+" || key === "=") { event.preventDefault(); zoomCanvasIn(); }
      else if (key === "-") { event.preventDefault(); zoomCanvasOut(); }
      else if (key === "0") { event.preventDefault(); resetCanvasZoom(); }
      else if (key === "f") { event.preventDefault(); fitDiagramToCanvas(); }
    }
  });
}

els.fontFamily.addEventListener("change", () => {
  app.fontFamily = els.fontFamily.value;
  app.doc.fontFamily = app.fontFamily;
  repairSpacing({ automatic: true, render: false });
  renderDiagram();
  pushHistory();
  scheduleSave();
});

els.fontSize.addEventListener("change", () => {
  app.fontSize = Number(els.fontSize.value);
  app.doc.fontSize = app.fontSize;
  repairSpacing({ automatic: true, render: false });
  renderDiagram();
  pushHistory();
  scheduleSave();
});

els.undo.addEventListener("click", undo);
els.redo.addEventListener("click", redo);
// Arrange/Reset is an explicit, CONFIRMABLE action (PRODUCT_CONTRACT.md §2.5): the
// button opens an in-app confirm popover (not a native confirm(), which can neither be
// styled nor driven by scripted tests) with a Cancel path; only confirming clears the
// manual overrides, and the whole reset stays undoable in one step via the single
// pushHistory() below.
function performLayoutReset() {
  // Clears manual position and route overrides only — it never touches
  // sequence/order/parentId/phases/connections (PRODUCT_CONTRACT.md §2.5).
  app.doc.overrides.positions = {};
  app.doc.overrides.routes = {};
  delete app.doc.overrides.freeformBase;
  // In Freeform the reset returns nodes to the base coordinates and immediately
  // re-freezes them, keeping Freeform's "nothing moves on its own" promise intact.
  if (!app.doc.legacyMode && currentArrangement() === "freeform") freezeFreeformPositions();
  syncSourceFromDoc();
  renderDiagram();
  pushHistory();
  scheduleSave();
  updateLayoutState();
  toast("Restored the automatic arrangement", "good");
}

let resetConfirmPop = null;

function closeResetLayoutConfirm() {
  if (!resetConfirmPop) return;
  resetConfirmPop.remove();
  resetConfirmPop = null;
  document.removeEventListener("keydown", onResetConfirmKeydown, true);
  document.removeEventListener("pointerdown", onResetConfirmOutside, true);
}

function onResetConfirmKeydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeResetLayoutConfirm();
  }
}

function onResetConfirmOutside(event) {
  if (resetConfirmPop && !resetConfirmPop.contains(event.target) && event.target !== els.resetLayout && !els.resetLayout.contains(event.target)) {
    closeResetLayoutConfirm();
  }
}

function openResetLayoutConfirm() {
  const posCount = Object.keys(app.doc.overrides.positions).length;
  const routeCount = Object.keys(app.doc.overrides.routes).length;
  const total = posCount + routeCount;
  const pop = document.createElement("div");
  pop.id = "reset-layout-confirm-pop";
  pop.className = "confirm-pop";
  pop.setAttribute("role", "alertdialog");
  pop.setAttribute("aria-label", "Confirm automatic arrangement reset");
  pop.innerHTML = `
    <p class="confirm-pop-text">Clear ${total} manual ${total === 1 ? "setting" : "settings"} and restore the automatic arrangement?</p>
    <p class="confirm-pop-hint">You can undo this in one step.</p>
    <div class="confirm-pop-actions">
      <button type="button" id="reset-layout-cancel" class="tool-button">Cancel</button>
      <button type="button" id="reset-layout-confirm" class="primary">Reset layout</button>
    </div>`;
  document.body.appendChild(pop);
  const anchor = els.resetLayout.getBoundingClientRect();
  pop.style.top = `${Math.round(anchor.bottom + 8)}px`;
  pop.style.left = `${Math.round(Math.max(8, Math.min(anchor.left, window.innerWidth - pop.offsetWidth - 8)))}px`;
  resetConfirmPop = pop;
  pop.querySelector("#reset-layout-cancel").addEventListener("click", closeResetLayoutConfirm);
  pop.querySelector("#reset-layout-confirm").addEventListener("click", () => {
    closeResetLayoutConfirm();
    performLayoutReset();
  });
  document.addEventListener("keydown", onResetConfirmKeydown, true);
  document.addEventListener("pointerdown", onResetConfirmOutside, true);
  pop.querySelector("#reset-layout-confirm").focus();
}

els.resetLayout.addEventListener("click", () => {
  if (resetConfirmPop) { closeResetLayoutConfirm(); return; }
  if (!Object.keys(app.doc.overrides.positions).length && !Object.keys(app.doc.overrides.routes).length) return;
  openResetLayoutConfirm();
});
if (els.fixSpacing) els.fixSpacing.addEventListener("click", () => repairSpacing());

/* --- Advanced Mermaid: apply typed text back into the Studio document.
   PRODUCT_CONTRACT.md §2.4 makes this lossy BY DESIGN and never silent: the
   confirm popover below enumerates exactly what is lost (substep grouping
   flattens; Smart Snake coordinates and manual position/route overrides drop)
   BEFORE anything is destroyed, and the whole apply is one undoable step. --- */

let applyMermaidPop = null;

function closeApplyMermaidConfirm() {
  if (!applyMermaidPop) return;
  applyMermaidPop.remove();
  applyMermaidPop = null;
  document.removeEventListener("keydown", onApplyMermaidKeydown, true);
  document.removeEventListener("pointerdown", onApplyMermaidOutside, true);
  if (els.applyMermaidBtn) els.applyMermaidBtn.focus();
}

function onApplyMermaidKeydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeApplyMermaidConfirm();
  }
}

function onApplyMermaidOutside(event) {
  if (applyMermaidPop && !applyMermaidPop.contains(event.target)
    && event.target !== els.applyMermaidBtn && !els.applyMermaidBtn.contains(event.target)) {
    closeApplyMermaidConfirm();
  }
}

function performApplyMermaid(text) {
  let doc;
  try {
    doc = migrateLegacyDataToDoc({
      id: app.id || `diag-${Date.now()}`,
      title: app.title,
      source: text,
      fontFamily: app.fontFamily || "Inter",
      fontSize: app.fontSize || 16,
      positions: {}, // §2.4: Smart Snake coordinates and manual overrides drop
      nodeStyles: deepCopy(app.doc.nodeStyles || {}), // colors survive for kept node names
      badges: deepCopy(app.doc.badges || {}),
      linkSettings: {}
    });
  } catch {
    toast("Could not read that Mermaid text — fix the syntax and try again. Your diagram is unchanged.", "bad");
    return;
  }
  const check = validateDoc(doc);
  if (!check.valid) {
    toast(`Could not apply that Mermaid text (${check.error}). Your diagram is unchanged.`, "bad");
    return;
  }
  commitPendingHistory();
  restoreSnapshot(doc);
  pushHistory();
  if (doc.legacyMode) {
    toast("Applied as text-only (Advanced Mermaid) — the text uses features outside the Studio subset.", "");
    if (doc.conversionNotice) toast(doc.conversionNotice, "");
  } else {
    toast("Applied the Mermaid text to the diagram", "good");
    if (doc.conversionNotice) toast(doc.conversionNotice, "");
  }
}

function openApplyMermaidConfirm(text) {
  closeApplyMermaidConfirm();
  const subCount = (app.doc.substeps || []).length;
  const overrideCount = countManualPositionOverrides()
    + Object.keys(app.doc.overrides.routes || {}).length;
  const losses = [];
  if (subCount) {
    losses.push(`${subCount} substep${subCount === 1 ? "" : "s"} lose their grouping — every box and arrow stays, but they become ordinary steps`);
  }
  losses.push("Smart Snake coordinates are recomputed from scratch");
  if (overrideCount) {
    losses.push(`${overrideCount} manual position/route adjustment${overrideCount === 1 ? " is" : "s are"} dropped`);
  }

  const pop = document.createElement("div");
  pop.id = "apply-mermaid-confirm-pop";
  pop.className = "confirm-pop";
  pop.setAttribute("role", "alertdialog");
  pop.setAttribute("aria-label", "Confirm applying Mermaid text to the diagram");
  pop.innerHTML = `
    <p class="confirm-pop-text">Replace the diagram with this Mermaid text?</p>
    <p class="confirm-pop-hint">Mermaid cannot hold everything, so applying it means:</p>
    <ul class="confirm-pop-list">${losses.map(item => `<li>${item}</li>`).join("")}</ul>
    <p class="confirm-pop-hint">You can undo this in one step.</p>
    <div class="confirm-pop-actions">
      <button type="button" id="apply-mermaid-cancel" class="tool-button">Cancel</button>
      <button type="button" id="apply-mermaid-confirm" class="primary">Apply anyway</button>
    </div>`;
  document.body.appendChild(pop);
  const anchor = els.applyMermaidBtn.getBoundingClientRect();
  pop.style.top = `${Math.round(Math.max(8, anchor.top - pop.offsetHeight - 8))}px`;
  pop.style.left = `${Math.round(Math.max(8, Math.min(anchor.left, window.innerWidth - pop.offsetWidth - 8)))}px`;
  applyMermaidPop = pop;
  pop.querySelector("#apply-mermaid-cancel").addEventListener("click", closeApplyMermaidConfirm);
  pop.querySelector("#apply-mermaid-confirm").addEventListener("click", () => {
    closeApplyMermaidConfirm();
    performApplyMermaid(text);
  });
  document.addEventListener("keydown", onApplyMermaidKeydown, true);
  document.addEventListener("pointerdown", onApplyMermaidOutside, true);
  pop.querySelector("#apply-mermaid-cancel").focus();
}

function requestApplyMermaid() {
  const text = app.editor ? app.editor.state.doc.toString() : app.source;
  if (app.doc.legacyMode) {
    // Legacy content stays byte-identical until the user explicitly asks to
    // convert — this button IS that explicit ask (§2.4).
    const reasons = detectUnsupportedMermaidConstructs(text);
    if (reasons.length) {
      toast(`Can't convert to a Studio diagram yet — this text still uses: ${reasons.join("; ")}.`, "bad");
      return;
    }
    performApplyMermaid(text);
    return;
  }
  if (!app.sourceDirty) {
    toast("The diagram already matches this Mermaid text — nothing to apply.");
    return;
  }
  openApplyMermaidConfirm(text);
}

if (els.applyMermaidBtn) els.applyMermaidBtn.addEventListener("click", requestApplyMermaid);
els.zoomFit.addEventListener("click", fitDiagramToCanvas);
els.exportPng.addEventListener("click", savePng);
els.exportSvg.addEventListener("click", saveSvg);
if (els.printPdf) els.printPdf.addEventListener("click", printPdf);

els.restore.addEventListener("click", () => {
  if (!confirm("Restore the complete bundled example? Your current diagram will be replaced.")) return;
  commitPendingHistory();
  restoreSnapshot(deepCopy(DEFAULT_DOC));
  pushHistory();
  toast("Restored the complete example", "good");
});

/* Panel Mode Switching */

els.tabVisualBtn.addEventListener("click", () => {
  els.tabVisualBtn.classList.add("active");
  els.tabVisualBtn.setAttribute("aria-selected", "true");
  els.tabCodeBtn.classList.remove("active");
  els.tabCodeBtn.setAttribute("aria-selected", "false");
  els.visualView.hidden = false;
  els.codeView.hidden = true;
});

els.tabCodeBtn.addEventListener("click", () => {
  els.tabCodeBtn.classList.add("active");
  els.tabCodeBtn.setAttribute("aria-selected", "true");
  els.tabVisualBtn.classList.remove("active");
  els.tabVisualBtn.setAttribute("aria-selected", "false");
  els.codeView.hidden = false;
  els.visualView.hidden = true;
  if (app.editor) app.editor.focus();
});

els.quickAddBtn.addEventListener("click", () => {
  els.tabVisualBtn.click();
  els.vbAddLabel.focus();
});

/* Shape Picker in Add Card */
els.vbShapePicker.querySelectorAll(".vb-shape-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    els.vbShapePicker.querySelectorAll(".vb-shape-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    app.activeShape = btn.dataset.shape;
  });
});

/* Add Node Button in Add Card */
els.vbAddNodeBtn.addEventListener("click", () => {
  const label = els.vbAddLabel.value;
  const shape = app.activeShape || "rectangle";
  const color = app.activeColor || "Primary";
  const connectFrom = els.vbConnectFrom.value;
  const edgeText = els.vbEdgeText.value;
  const phaseId = els.vbAddPhaseSelect ? els.vbAddPhaseSelect.value : "";

  addNewNodeToDiagram(label, shape, color, connectFrom, edgeText, phaseId);
  els.vbAddLabel.value = "";
  els.vbEdgeText.value = "";
});

/* Phases card: create a phase by name (button click or Enter in the field) */
if (els.vbAddPhaseBtn) {
  els.vbAddPhaseBtn.addEventListener("click", () => {
    addPhase(els.vbNewPhaseName ? els.vbNewPhaseName.value : "");
    if (els.vbNewPhaseName) {
      els.vbNewPhaseName.value = "";
      els.vbNewPhaseName.focus();
    }
  });
}
if (els.vbNewPhaseName) {
  els.vbNewPhaseName.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      els.vbAddPhaseBtn.click();
    }
  });
}

/* Present / briefing stop controls */
if (els.vbCaptureStopBtn) {
  els.vbCaptureStopBtn.addEventListener("click", () => {
    const captured = captureStopFromView(els.vbNewStopName ? els.vbNewStopName.value : "");
    if (captured && els.vbNewStopName) {
      els.vbNewStopName.value = "";
      els.vbNewStopName.focus();
    }
  });
}
if (els.vbNewStopName) {
  els.vbNewStopName.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      els.vbCaptureStopBtn.click();
    }
  });
}
if (els.presentBtn) els.presentBtn.addEventListener("click", enterPresentMode);
if (els.vbPresentBtn) els.vbPresentBtn.addEventListener("click", enterPresentMode);
if (els.vbExportBriefingBtn) els.vbExportBriefingBtn.addEventListener("click", exportBriefingHtml);
if (els.presentPrevBtn) els.presentPrevBtn.addEventListener("click", () => presentPrev());
if (els.presentNextBtn) els.presentNextBtn.addEventListener("click", () => presentNext());
if (els.presentExitBtn) els.presentExitBtn.addEventListener("click", exitPresentMode);

/* Inspector Actions */
els.inspectorLabel.addEventListener("change", () => {
  if (app.selected.size === 1) {
    const id = Array.from(app.selected)[0];
    updateNodeLabelInSource(id, els.inspectorLabel.value);
  }
});

els.inspectorAddConnBtn.addEventListener("click", () => {
  if (app.selected.size === 1) {
    const sourceId = Array.from(app.selected)[0];
    const targetId = els.inspectorTargetSelect.value;
    const label = els.inspectorTargetLabel.value;
    if (targetId) {
      addConnectionBetweenNodes(sourceId, targetId, label);
      els.inspectorTargetLabel.value = "";
    }
  }
});

// "Add Next" inserts right after the selected item in reading order (a sibling
// substep when a substep is selected); "Add Substep" nests under the selection.
els.inspectorAddNextBtn.addEventListener("click", addNextForSelection);
if (els.inspectorAddSubstepBtn) els.inspectorAddSubstepBtn.addEventListener("click", addSubstepForSelection);

if (els.inspectorMoveEarlierBtn) {
  els.inspectorMoveEarlierBtn.addEventListener("click", () => {
    const id = selectedSingleId();
    if (!id) return;
    if (findSubstep(id)) moveSubstepLocal(id, -1);
    else moveMainStep(id, -1);
    // Focus stays on this (static) button; canvas selection is unchanged, so the
    // moved item remains selected and highlighted after the re-render.
  });
}

if (els.inspectorMoveLaterBtn) {
  els.inspectorMoveLaterBtn.addEventListener("click", () => {
    const id = selectedSingleId();
    if (!id) return;
    if (findSubstep(id)) moveSubstepLocal(id, 1);
    else moveMainStep(id, 1);
  });
}

if (els.inspectorPromoteBtn) {
  els.inspectorPromoteBtn.addEventListener("click", () => {
    const id = selectedSingleId();
    if (id && findSubstep(id)) promoteSubstep(id);
  });
}

if (els.inspectorPhaseSelect) {
  els.inspectorPhaseSelect.addEventListener("change", () => {
    const id = selectedSingleId();
    if (id && findStep(id)) assignStepToPhase(id, els.inspectorPhaseSelect.value || null);
  });
}

els.inspectorDeleteBtn.addEventListener("click", () => {
  if (app.selected.size === 1) {
    const id = Array.from(app.selected)[0];
    deleteNodeFromDiagram(id);
  }
});

/* Link Inspector Actions */
if (els.inspectorLinkLabel) {
  els.inspectorLinkLabel.addEventListener("change", () => {
    if (app.selectedLink) updateLinkLabel(app.selectedLink, els.inspectorLinkLabel.value);
  });
}

if (els.inspectorLinkRoutePicker) {
  els.inspectorLinkRoutePicker.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      if (app.selectedLink) setLinkRoute(app.selectedLink, btn.dataset.route);
    });
  });
}

if (els.inspectorLinkWidthPicker) {
  els.inspectorLinkWidthPicker.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      if (app.selectedLink) setLinkWidth(app.selectedLink, btn.dataset.width);
    });
  });
}

if (els.inspectorLinkReverseBtn) {
  els.inspectorLinkReverseBtn.addEventListener("click", () => {
    if (app.selectedLink) reverseLink(app.selectedLink);
  });
}

if (els.inspectorLinkDeleteBtn) {
  els.inspectorLinkDeleteBtn.addEventListener("click", () => {
    if (app.selectedLink) deleteLink(app.selectedLink);
  });
}

/* Canvas Quick Bar: with a step selected, the new step is inserted right after it
   in the reading order; otherwise it appends after the last step. */
document.querySelectorAll(".quick-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const shape = chip.dataset.quickShape || "rectangle";
    const selectedId = selectedSingleId();
    if (selectedId && findStep(selectedId)) {
      insertMainStepAfter(selectedId, { label: "New Step", shape });
    } else if (selectedId && findSubstep(selectedId)) {
      addSubstepUnder(selectedId);
    } else {
      addNewNodeToDiagram("New Step", shape, "Primary", "", "", "");
    }
  });
});

/* Canvas Floating Toolbar Actions */
els.cftEditBtn.addEventListener("click", () => {
  if (app.selected.size === 1) {
    openEditNodeDialog(Array.from(app.selected)[0]);
  }
});

els.cftNextBtn.addEventListener("click", addNextForSelection);

els.cftColorBtn.addEventListener("click", () => {
  els.colorMenu.open = true;
});

els.cftShapeBtn.addEventListener("click", () => {
  els.shapeMenu.open = true;
});

els.cftDeleteBtn.addEventListener("click", () => {
  if (app.selected.size === 1) {
    deleteNodeFromDiagram(Array.from(app.selected)[0]);
  }
});

/* Double Click Dialog Submit & Cancel */
els.editForm.addEventListener("submit", event => {
  event.preventDefault();
  if (app.dialogNodeId) {
    updateNodeLabelInSource(app.dialogNodeId, els.dialogLabel.value);
    els.editDialog.close();
  }
});

els.dialogCancelBtn.addEventListener("click", () => els.editDialog.close());
els.closeDialogX.addEventListener("click", () => els.editDialog.close());

document.addEventListener("pointerdown", event => {
  for (const details of [els.colorMenu, els.shapeMenu, els.arrangeMenu]) {
    if (details && details.open && !details.contains(event.target)) details.open = false;
  }
});

document.addEventListener("keydown", event => {
  const modifier = event.metaKey || event.ctrlKey;
  if (modifier && !event.altKey && event.key.toLowerCase() === "z") {
    event.preventDefault();
    event.stopPropagation();
    event.shiftKey ? redo() : undo();
  } else if (modifier && !event.altKey && event.key.toLowerCase() === "y") {
    event.preventDefault();
    event.stopPropagation();
    redo();
  } else if (event.key === "Escape") {
    els.colorMenu.open = false;
    els.shapeMenu.open = false;
    if (els.arrangeMenu) els.arrangeMenu.open = false;
    if (els.editDialog.open) els.editDialog.close();
    if (els.newDiagramDialog.open) els.newDiagramDialog.close();
    if (els.aiDialog.open) els.aiDialog.close();
    if (els.workspaceDialog.open) els.workspaceDialog.close();
  }
}, true);

window.addEventListener("beforeunload", () => {
  try {
    const snap = normalizedSnapshot();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    updateLibraryEntry();
  } catch {}
});

/* Initialization */
syncSourceFromDoc();
pushHistory();
updateSelectionUi();
updateLayoutState();
scheduleSave();
renderDiagram();
if (bootWarning) toast(bootWarning, "bad");
// New visitors begin with one focused choice instead of the full editor. Existing
// saved work remains untouched underneath and experienced users can skip directly in.
if (els.welcomeScreen) els.welcomeScreen.hidden = false;
updateWorkspacePath(null);
refreshLocalWorkspaceStatus();

// Node sizing measures label text against the bundled webfonts; re-render once they
// finish loading so the first paint's fallback-font metrics are corrected.
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    if (!app.doc.legacyMode && !app.sourceDirty) {
      repairSpacing({ automatic: true, render: false });
      renderDiagram();
    }
  }).catch(() => {});
}

window.__MERMAID_STUDIO_TEST__ = {
  getState: () => normalizedSnapshot(),
  getDoc: () => deepCopy(app.doc),
  coerceToStudioDocument: raw => coerceToStudioDocument(raw),
  migrateLegacyDataToDoc: legacy => migrateLegacyDataToDoc(legacy),
  getSvg: () => app.currentSvg,
  isStudioScene: () => Boolean(app.currentSvg && app.currentSvg.classList.contains("ms-studio-scene")),
  // Smart Snake determinism hook (phase 04): computes the pure layout snapshot for the
  // given document (default: the live document). Identical input documents must yield
  // identical JSON on every call, on any window size.
  computeSmartSnake: docJson => snakeLayoutSnapshot(docJson ? deepCopy(docJson) : deepCopy(app.doc)),
  // The PRODUCT_CONTRACT.md §4 complex benchmark fixture (5 phases · 60 steps ·
  // 15 substeps · 4 decisions · 3 branches · 2 loops). loadBenchmark() makes it the
  // live document through the real validation gate; getBenchmarkDoc() returns a copy
  // without touching the current diagram.
  getBenchmarkDoc: () => makeBenchmarkDoc(),
  loadBenchmark: () => {
    const result = coerceToStudioDocument(makeBenchmarkDoc());
    if (!result.ok) throw new Error(result.error);
    commitPendingHistory();
    restoreSnapshot(result.doc);
    pushHistory();
    return deepCopy(app.doc);
  },
  // Loads any raw document through the real validation gate (undoable), the
  // arbitrary-document sibling of loadBenchmark().
  loadDocument: raw => {
    const result = coerceToStudioDocument(deepCopy(raw));
    if (!result.ok) throw new Error(result.error);
    commitPendingHistory();
    restoreSnapshot(result.doc);
    pushHistory();
    return deepCopy(app.doc);
  },
  getNodeIds: () => getNodeGroups().map(nodeIdForGroup),
  parseEdges: () => parseEdges(),
  select: id => toggleNodeSelection(id, false),
  selectLink: id => selectLink(id),
  setLinkRoute: (id, route) => setLinkRoute(id, route),
  setLinkWidth: (id, width) => setLinkWidth(id, width),
  reverseLink: id => reverseLink(id),
  deleteLink: id => deleteLink(id),
  getLinkSettings: () => app.doc.overrides.routes,
  getPanState: () => ({ zoomScale: app.zoomScale, panX: app.panX, panY: app.panY }),
  fitCanvas: () => fitDiagramToCanvas(),
  // Viewport & accessibility hooks (phase 07)
  sceneCssMapping: () => sceneCssMapping(),
  clearCanvasSelection: () => clearCanvasSelection(),
  resetCanvasZoom: () => resetCanvasZoom(),
  getAnnouncement: () => (els.srAnnouncer ? els.srAnnouncer.textContent : null),
  toggleMaximize: () => els.toggleMaximizeCanvasBtn.click(),
  setZoom: (scale, px = 0, py = 0) => {
    app.zoomScale = scale;
    app.panX = px;
    app.panY = py;
    applyCanvasTransform();
  },
  applyPalette: name => {
    const palette = PALETTES.find(item => item.name === name);
    if (palette) applyPalette(palette);
  },
  highlight: changeHighlight,
  shape: changeNodeShape,
  rerender: renderDiagram,
  // Structure & arrangement hooks (phase 05)
  setArrangement: mode => setArrangement(mode),
  getArrangement: () => currentArrangement(),
  addPhase: title => addPhase(title),
  renamePhase: (id, title) => renamePhase(id, title),
  movePhase: (id, dir) => movePhase(id, dir),
  moveStep: (id, dir) => moveMainStep(id, dir),
  moveSubstep: (id, dir) => moveSubstepLocal(id, dir),
  insertStepAfter: (id, options) => insertMainStepAfter(id, options || {}),
  addSubstepUnder: id => addSubstepUnder(id),
  reorderStepRelative: (dragId, targetId, before) => reorderStepRelative(dragId, targetId, before),
  reorderSubstepRelative: (dragId, targetId, before) => reorderSubstepRelative(dragId, targetId, before),
  getHistoryDepth: () => ({ length: app.history.length, index: app.historyIndex }),
  assignStepToPhase: (id, phaseId) => assignStepToPhase(id, phaseId),
  promoteSubstep: id => promoteSubstep(id),
  requestApplyMermaid: () => requestApplyMermaid(),
  // Mermaid export hooks (phase 06): the confirm-gated UI flow and the pure text
  // projection it writes (never mutates the live document).
  requestMermaidExport: () => requestMermaidExport(),
  getMermaidExportText: () => mermaidExportText(),
  getMermaidExportLosses: () => mermaidExportLosses(),
  exportSvgMarkup,
  // Present mode & briefing stops. Camera hooks default to animate:false so
  // assertions read final pan/zoom values without waiting out a flight.
  getPresentation: () => deepCopy(app.doc.presentation),
  getViewportRect: () => currentViewportRect(),
  captureStopFromView: title => captureStopFromView(title),
  renameStop: (id, title) => renameStop(id, title),
  moveStop: (id, dir) => moveStop(id, dir),
  updateStopView: id => updateStopView(id),
  deleteStop: id => deleteStop(id),
  goToStop: (id, options) => goToStop(id, options || { animate: false }),
  enterPresentMode: () => enterPresentMode(),
  exitPresentMode: () => exitPresentMode(),
  isPresenting: () => isPresenting(),
  getPresentIndex: () => (presentState ? presentState.index : -1),
  showPresentStop: (index, options) => showPresentStop(index, options || { animate: false }),
  presentNext: options => presentNext(options || { animate: false }),
  presentPrev: options => presentPrev(options || { animate: false }),
  buildBriefingHtml: () => buildBriefingHtml()
};
