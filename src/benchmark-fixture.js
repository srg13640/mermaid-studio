/* ============================================================
   Complex benchmark fixture (PRODUCT_CONTRACT.md §4)
   ------------------------------------------------------------
   The concrete, shared reference diagram every later phase and
   the final QA pass test against. It scales the shipped
   PRESETS["change-request-short"] example change-request
   approval process up to the contract's composition target:

     5 phases · 60 main steps · 15 substeps · 4 decisions ·
     3 branches (1 detached + 2 rejoining) · 2 return loops

   This module is intentionally dependency-free and DOM-free so
   the same fixture can be imported by the app bundle
   (window.__MERMAID_STUDIO_TEST__.loadBenchmark()) and by node
   scripts (scripts/verify-offline.mjs, scripts/emit-benchmark-
   fixture.mjs). Every ID and the timestamp are fixed so the
   produced document is byte-stable across runs.

   Structural conventions (all per PRODUCT_CONTRACT.md):
   - Steps are nd_1 … nd_60 where the number equals the step's
     global `sequence`. Substeps are nd_61 … nd_75. Phases are
     ph_1 … ph_5. Connections are cn_1 … cn_63 in table order.
   - Primary continuation = the outgoing connection whose target
     has the smallest sequence greater than the source's (§1), so
     the decision fan-outs below are ordered to make the intended
     path primary (e.g. nd_44 → nd_45 "Delegated Approval").
   - Loops are the two structurally-backward connections
     (nd_18 → nd_15 and nd_30 → nd_27): target sequence < source
     sequence, never hand-flagged.
   - The one detached branch is nd_4 → nd_13 ("No" →
     "Return Request to Requester", a dead end with no outgoing
     connection). The two rejoining branches are nd_44 → nd_46
     and nd_44 → nd_47, whose paths rejoin at nd_49 in phase 5.
   ============================================================ */

export const BENCHMARK_DOC_ID = "benchmark-complex-v1";

const STYLE = {
  info: { role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" },
  progress: { role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  decision: { role: "primary", fill: "#F1EAFE", border: "#7E57C2", text: "#4D337D" },
  milestone: { role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  complete: { role: "success", fill: "#ECFDF5", border: "#10B981", text: "#064E3B" },
  blocked: { role: "danger", fill: "#FEF2F2", border: "#EF4444", text: "#7F1D1D" }
};

// Step spec: [label, shape, styleKey, badge, substep labels]
const PHASE_SPECS = [
  {
    title: "1. Request Initiation & Drafting",
    steps: [
      ["Validated Business Need", "stadium", "info"],
      ["Portfolio Lead Directs Request Initiation"],
      ["Confirm Sponsor & Business Unit Alignment", "rounded"],
      ["Need Validated by Business Unit?", "diamond", "decision"], // Decision 1
      ["Change Owner Assembles Drafting Team"],
      ["Change Owner Drafts Change Request", "rectangle", "progress", null,
        ["Gather Source Data & References", "Draft Request Narrative", "Conduct Peer Edit & Rewrite"]],
      ["Change Owner Develops Solution Architecture", "rectangle", "progress", null,
        ["Develop Context View", "Develop System View", "Develop Data View"]],
      ["Align Need to Product Strategy"],
      ["Consolidate Impact Assessment", "rectangle", "progress", null,
        ["Process & Structure Findings", "Training & Tooling Findings", "Ownership & Staffing Findings", "Infrastructure & Policy Findings"]],
      ["Draft Cost Informed Analysis"],
      ["Internal Peer Review Panel"],
      ["Incorporate Peer Review Findings"],
      ["Return Request to Requester", "rectangle", "blocked", "stop"] // detached branch dead end
    ]
  },
  {
    title: "2. Draft Review & Review Board",
    steps: [
      ["Package Request for Review Board"],
      ["Change Owner Revises Request Package", "rectangle", "blocked", "warning"], // Loop 1 target
      ["Submit to Standards Office for Quality Review", "rectangle", "info"],
      ["Standards Office Compliance Screening"],
      ["Standards Quality Review Passed?", "diamond", "decision"], // Decision 2
      ["Schedule Review Board Calendar Slot"],
      ["Technical Review Board (Tier 1)", "subroutine", "milestone", "star"],
      ["Capture Review Board Directed Changes"],
      ["Develop Submission Memo", "rectangle", "progress", null,
        ["Draft Memo Narrative", "Complete Legal & Compliance Review"]],
      ["Portfolio Lead Endorses Submission Package"],
      ["Deliver Package to Records Coordinator"]
    ]
  },
  {
    title: "3. Register Upload & Enterprise Review",
    steps: [
      ["Records Coordinator Uploads to Change Register", "rectangle", "info"],
      ["Assign Register Tracking Due Date", "rounded"],
      ["Portfolio Lead & Change Owner Adjudicate Comments", "rectangle", "progress", "warning", // Loop 2 target
        ["Identify Critical Comments", "Draft Comment Resolutions", "Confirm Resolutions with Change Owner"]],
      ["Enterprise Stakeholder Review — 14 Days", "rectangle", "info"],
      ["Collect Review Comment Matrix"],
      ["Review Comments Received?", "diamond", "decision"], // Decision 3
      ["Consolidate Adjudication Record"],
      ["Update Request with Final Edits"],
      ["Verify Register Record Currency"],
      ["Confirm Review Exit Criteria", "hexagon"],
      ["Brief Portfolio Lead on Review Outcome"],
      ["Prepare Decision Forum Pre-Read"]
    ]
  },
  {
    title: "4. Executive Decision Forums",
    steps: [
      ["Transmit Package to Governance Office"],
      ["Governance Office Sync & Scheduling", "rectangle", "info"],
      ["Publish Forum Calendar & Agenda"],
      ["Prepare Steering Committee Pre-Read"],
      ["Conduct Steering Committee Pre-Briefs"],
      ["Steering Committee Review (Tier 2)", "subroutine", "milestone", "star"],
      ["Capture Steering Committee Results"],
      ["Steering Co-Chairs Routing Decision", "diamond", "decision"], // Decision 4 (3-way fork)
      ["Prepare Delegated Approval Memo"], // primary continuation of Decision 4
      ["Executive Portfolio Review (Tier 3)", "subroutine", "milestone", "star"], // rejoining branch
      ["Executive Approval Council (Tier 3)", "subroutine", "milestone", "star"], // rejoining branch
      ["Record Forum Decision Memo"]
    ]
  },
  {
    title: "5. Post-Approval & Publishing",
    steps: [
      ["Governance Office Issues Approval Summary", "stadium", "complete", "check"], // rejoin point
      ["Distribute Approval Summary to Stakeholders"],
      ["Generate Registry ID & Archive in Register"],
      ["Update Register Record Status", "rounded"],
      ["Transmit to Partner Portal for Cross-Org Review"],
      ["Monitor Cross-Org Review Feedback"],
      ["Publish Approved Change Request"],
      ["Notify Change Owner & Business Sponsor"],
      ["Update Portfolio Requests Dashboard"],
      ["Archive Working Files & Artifacts"],
      ["Conduct Process Retrospective"],
      ["Close Change Request", "stadium", "complete", "check"]
    ]
  }
];

// [sourceSequence, targetSequence, label]
const CONNECTION_SPECS = [
  [1, 2], [2, 3], [3, 4],
  [4, 5, "Yes"],
  [4, 13, "No"], // detached branch → dead end
  [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12],
  [12, 14], // phase 1 → phase 2 (skips the dead-end nd_13)
  [14, 16], [15, 16], [16, 17], [17, 18],
  [18, 19, "Passed"],
  [18, 15, "Needs Work"], // Loop 1 (backward: 15 < 18)
  [19, 20], [20, 21], [21, 22], [22, 23], [23, 24],
  [24, 25], // phase 2 → phase 3
  [25, 26], [26, 28], [27, 28], [28, 29], [29, 30],
  [30, 31, "All Resolved"],
  [30, 27, "Critical Comments"], // Loop 2 (backward: 27 < 30)
  [31, 32], [32, 33], [33, 34], [34, 35], [35, 36],
  [36, 37], // phase 3 → phase 4
  [37, 38], [38, 39], [39, 40], [40, 41], [41, 42], [42, 43], [43, 44],
  [44, 45, "Delegated Approval"], // primary continuation (smallest forward sequence)
  [44, 46, "Portfolio Review"], // rejoining branch
  [44, 47, "Individual Approval"], // rejoining branch
  [45, 48],
  [46, 49], [47, 49], [48, 49], // branches rejoin at the phase-5 approval summary
  [49, 50], [50, 51], [51, 52], [52, 53], [53, 54], [54, 55], [55, 56], [56, 57], [57, 58], [58, 59], [59, 60]
];

export function makeBenchmarkDoc() {
  const doc = {
    schemaVersion: 1,
    id: BENCHMARK_DOC_ID,
    title: "Complex Benchmark — Change Request Process (60 Steps)",
    fontFamily: "Inter",
    fontSize: 16,
    direction: "LR",
    layoutMode: "smart-snake",
    density: "comfortable",
    layout: {
      algorithm: "smart-snake",
      autoRepair: true,
      clearance: { horizontal: 48, vertical: 64 },
      routing: { forward: "reserved-corridors", backward: "outer-side-margins" }
    },
    exportSettings: { rasterDpi: 300, minRasterBounds: 3000, maxRasterSide: 30000, maxRasterPixels: 64000000 },
    phases: [],
    steps: [],
    substeps: [],
    connections: [],
    overrides: { positions: {}, routes: {} },
    nodeStyles: {},
    badges: {},
    meta: { nextIds: { step: 1, phase: 1, connection: 1 } },
    conversionNotice: null,
    legacyMode: false,
    legacySource: null,
    updatedAt: 1753056000000 // fixed so the fixture is byte-stable across runs
  };

  let sequence = 0;
  const pendingSubsteps = [];
  PHASE_SPECS.forEach((phaseSpec, phaseIndex) => {
    const phaseId = `ph_${phaseIndex + 1}`;
    doc.phases.push({ id: phaseId, title: phaseSpec.title, sequence: phaseIndex + 1 });
    phaseSpec.steps.forEach(spec => {
      const [label, shape, styleKey, badge, subLabels] = spec;
      sequence += 1;
      const id = `nd_${sequence}`;
      doc.steps.push({ id, label, shape: shape || "rectangle", sequence, phaseId });
      doc.nodeStyles[id] = { ...(styleKey ? STYLE[styleKey] : STYLE.info) };
      if (badge) {
        doc.badges[id] = badge;
        doc.nodeStyles[id] = { ...(doc.nodeStyles[id] || STYLE.info), accent: badge === "warning" || badge === "stop" ? "glow" : "double" };
      }
      if (subLabels) pendingSubsteps.push({ parentId: id, labels: subLabels });
    });
  });
  if (sequence !== 60) throw new Error(`benchmark fixture drift: ${sequence} main steps (expected 60)`);

  let subCount = 0;
  pendingSubsteps.forEach(entry => {
    entry.labels.forEach((label, index) => {
      subCount += 1;
      doc.substeps.push({
        id: `nd_${60 + subCount}`,
        parentId: entry.parentId,
        label,
        shape: "rectangle",
        order: index + 1
      });
      doc.nodeStyles[`nd_${60 + subCount}`] = { ...STYLE.info };
    });
  });
  if (subCount !== 15) throw new Error(`benchmark fixture drift: ${subCount} substeps (expected 15)`);

  CONNECTION_SPECS.forEach((spec, index) => {
    const [sourceSeq, targetSeq, label] = spec;
    doc.connections.push({
      id: `cn_${index + 1}`,
      sourceId: `nd_${sourceSeq}`,
      targetId: `nd_${targetSeq}`,
      label: label || "",
      arrowType: "-->",
      routing: { mode: "auto", width: "normal", corridor: "auto" }
    });
  });

  doc.meta.nextIds = { step: 61 + subCount, phase: 6, connection: CONNECTION_SPECS.length + 1 };

  // Self-check the contract §4 composition so any future edit that drifts from the
  // benchmark spec fails loudly instead of silently invalidating later phases' tests.
  const seqById = new Map(doc.steps.map(step => [step.id, step.sequence]));
  const outgoing = new Map();
  doc.connections.forEach(conn => {
    if (!outgoing.has(conn.sourceId)) outgoing.set(conn.sourceId, []);
    outgoing.get(conn.sourceId).push(conn);
  });
  const loops = doc.connections.filter(conn => seqById.get(conn.targetId) < seqById.get(conn.sourceId));
  const decisions = doc.steps.filter(step => step.shape === "diamond" && (outgoing.get(step.id) || []).length >= 2);
  const branches = [];
  doc.steps.forEach(step => {
    const forward = (outgoing.get(step.id) || []).filter(conn => seqById.get(conn.targetId) > step.sequence);
    if (forward.length < 2) return;
    const primary = forward.reduce((best, conn) => (seqById.get(conn.targetId) < seqById.get(best.targetId) ? conn : best), forward[0]);
    forward.forEach(conn => { if (conn !== primary) branches.push(conn); });
  });
  const detached = branches.filter(conn => !(outgoing.get(conn.targetId) || []).length);
  if (loops.length !== 2 || decisions.length !== 4 || branches.length !== 3 || detached.length !== 1) {
    throw new Error(
      `benchmark fixture drift: loops=${loops.length} decisions=${decisions.length} branches=${branches.length} detached=${detached.length}`
    );
  }

  return doc;
}
