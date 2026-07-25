import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUTPUT = path.join(ROOT, "diagrams", "Capital-Project-Approval-Process.studio.json");

const STYLE = {
  primary: { name: "Primary", role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" },
  success: { name: "Approved", role: "success", fill: "#ECFDF5", border: "#10B981", text: "#064E3B" },
  warning: { name: "Decision", role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  danger: { name: "Rework", role: "danger", fill: "#FEF2F2", border: "#EF4444", text: "#7F1D1D" },
  muted: { name: "Synchronization", role: "muted", fill: "#F1F5F9", border: "#94A3B8", text: "#334155" }
};

const PHASES = [
  { id: "concept", title: "1. Concept — Business Case Development" },
  { id: "design", title: "2. Design — Design Package & Delivery Plan" },
  { id: "validation", title: "3. Validation — Annual Portfolio Review" },
  { id: "funding", title: "4. Funding — Budget Cycle & Finance Review" },
  { id: "execution", title: "5. Execution — Rollout to Full Adoption" },
  { id: "sync", title: "6. Synchronization — Portfolio Council & Program Oversight" }
];

// Illustrative capital-project governance model; every step, duration and edge below is fictional.
// key, order, phase, type, title, duration, critical, brief, detail, outputs
const STEPS = [
  ["need",10,"concept","input","Business Need Identification","Source activity",true,"Teams, business units and operations identify gaps.","The business gap is the demand signal for a new or changed program.",["Need statement","Business demand signal"]],
  ["concepts",11,"concept","input","Product Operating Concepts","As required",false,"Future operating concepts and market analysis shape the business case.","Concept work supplies the business logic, market assumptions, and the theory of how the program will operate.",["Concept frame","Market assumptions"]],
  ["exec-guidance",12,"concept","input","Executive Sponsor Directives","Guidance driven",false,"Executive leadership guidance steers priorities.","Sponsor guidance tests alignment with corporate priorities and transformation direction.",["Priority guidance","Decision constraints"]],
  ["case",20,"concept","workbook","Business Case Workbook Development","6–12 months",true,"The business case captures initial requirements and the conceptual program design.","The workbook translates a need and concept into program-level requirements that can be refined, piloted, and handed to the design authority.",["Initial business requirements","Conceptual program design"]],
  ["case-gate",30,"concept","gate","Business Case Approval Gate","Decision point",true,"Determines whether the business case earns a path forward.","Approval sends the case into piloting; disapproval returns it to need and concept refinement.",["Approve","Return for refinement"]],
  ["case-pilot",40,"concept","experiment","Business Case Pilot Study","Event based",true,"Structured piloting tests readiness for design handoff.","Limited pilots, focused studies, and cross-team assessments can mature the concept.",["Pilot findings","Readiness evidence"]],
  ["pilot-outcome",50,"concept","gate","Pilot Outcome Review","Decision point",true,"Validated concepts move to design; immature concepts iterate.","This gate controls the handoff between piloting and formal design.",["Validate for design","Refine business case"]],

  ["practice",58,"design","analysis","Practice Area Expert Analysis","Parallel input",false,"Practice areas perform functional-area analysis.","Expert review reduces blind spots in the design impact assessment.",["Functional assessment","Expert input"]],
  ["standards",59,"design","analysis","Standards & Policy Assessment","Parallel input",false,"The standards team reviews policy impacts and updates.","The assessment determines whether existing standards support the program or require change.",["Policy impacts","Update requirements"]],
  ["design-pkg",60,"design","workbook","Design Package Development","12–18 months",true,"The design package conducts full cross-functional impact analysis.","The design is tested across process, structure, training, tooling, ownership, staffing, infrastructure, and policy.",["Impact analysis","Design recommendation"]],
  ["design-gate",70,"design","gate","Design Review Gate","Decision point",true,"Determines whether the design package is mature enough to become a delivery plan.","A mature design advances; immature work returns for additional impact refinement.",["Approve for delivery plan","Refine impact analysis"]],
  ["training",75,"design","support","Training & Enablement Development","Parallel input",false,"Develop training requirements, certification, and enablement plans.","Training analysis determines whether the program can be supported at scale.",["Training pathway","Certification requirements"]],
  ["procurement",76,"design","support","Procurement & Vendor Coordination","Parallel input",false,"Coordinate equipment requirements, procurement timing, and rollout plans.","Procurement coordination tests supply availability against the proposed timeline.",["Equipment requirements","Rollout assumptions"]],
  ["modeling",77,"design","support","Simulation & Modeling","Parallel input",false,"Operational modeling validates the design.","Modeling tests program logic before it is hardened into a formal plan.",["Scenario results","Operational validation"]],
  ["delivery-plan",80,"design","dataset","Delivery Plan Development","6–12 months",true,"The delivery office converts the design package into a formal delivery plan.","The package develops staffing tables, equipment lists, phasing, training pathways, and site details.",["Staffing plan development","Equipment and tooling tables","Phasing schedule"]],
  ["design-authority",90,"design","gate","Design Authority Approval","Decision point",true,"Approves delivery-plan readiness for portfolio submission.","This is the final design-owned readiness check before the annual portfolio review cycle.",["Approve for portfolio review","Refine delivery plan"]],

  ["review-sub",100,"validation","package","Portfolio Review Submission Package","Annual review cycle",true,"The delivery plan enters the annual portfolio review panel.","The package moves the design into enterprise-wide demand and resourcing analysis.",["Review package","Panel entry"]],
  ["review1",110,"validation","analysis","Portfolio Review Stage 1 — Demand Analysis","6–9 months",true,"Conduct demand and scenario-based resourcing analysis.","Stage 1 applies allocation rules, scenarios, risk assessment, and cross-portfolio inputs.",["Demand analysis","Risk assessment"]],
  ["audit",111,"validation","support","Independent Audit Review","Annual",false,"A structured independent review audits the portfolio.","Audit findings can inform review analysis and portfolio decisions.",["Audit findings","Portfolio review"]],
  ["review2",120,"validation","analysis","Portfolio Review Stage 2 — Resourcing Analysis","6–9 months",true,"Assess resourcing and supportability.","Stage 2 matches demand to options and tests staffing, tooling, support, training, and siting feasibility.",["Supportability assessment","Trade-off validation"]],
  ["exec-approval",130,"validation","gate","Executive Committee Approval","Decision point",true,"Final portfolio approval through the senior decision process.","The decision advances the plan into the budget cycle, defers it, or returns it for refinement.",["Approve for budget cycle","Defer to next cycle"]],

  ["planning",140,"funding","phase","Budget Cycle — Planning Phase","6–12 months",true,"Integrate the approved design into the annual plan and long-range planning.","Planning translates the approved design into the programming context.",["Annual plan alignment","Long-range plan"]],
  ["programming",150,"funding","phase","Budget Cycle — Programming Phase","12–18 months",true,"Develop the multi-year program and coordinate it.","Programming builds the five-year program for submission through the budget cycle.",["Program position","Finance submission"]],
  ["budgeting",160,"funding","phase","Budget Cycle — Budgeting Phase","12–18 months",true,"Develop the budget request and its justification.","Budgeting turns the programmed plan into a request for authorization and funding.",["Budget justification","Funding request"]],
  ["funding-gate",170,"funding","gate","Board Authorization & Funding Release","Decision point",true,"Determines whether the organizational change is funded.","Without authorization and released funding, the change re-enters the programming cycle.",["Funded execution","Re-cycle if unfunded"]],

  ["execution",180,"execution","execution","Rollout Execution","12–36 months to initial rollout",true,"Execute site, staffing, equipment, and facilities actions.","Execution turns the design into delivered structure through publication, ordering, rollout, siting, and facilities work.",["Rollout execution","Delivered structure"]],
  ["pathfinder",181,"execution","feedback","Pathfinder Site Early Adoption","Pathfinder activity",false,"A pilot site adopts the change before full rollout.","Pathfinder lessons feed back to design, standards, and training.",["Operational lessons","Design feedback"]],
  ["initial-rollout",190,"execution","rollout","Initial Rollout Complete","Milestone",true,"The site is operating with its core functions.","Initial rollout marks the first usable delivered outcome.",["Initial rollout"]],
  ["full-rollout",200,"execution","rollout","Full Rollout Complete","5–8 years from concept",true,"The program is fully staffed, equipped, and trained.","Full rollout is the end state of this example's critical path.",["Full rollout"]],

  ["portfolio-council",300,"sync","sync","Annual Portfolio Council","Annual",false,"Synchronizes the Confirm, Lock, and Plan horizons.","The council coordinates review status, finalization windows, future concepts, delivery-plan development, and pathfinder feedback.",["Horizon synchronization","Cross-cycle alignment"]],
  ["oversight",310,"sync","sync","Program Oversight Board","Continuous",false,"Coordinates planned change, pathfinder work, and concept-driven change.","The oversight layer connects piloting, design, field feedback, and synchronization events.",["Oversight","Synchronization control"]]
];

// source, target, label, kind
const EDGES = [
  ["need","case","feeds into","critical"],["concepts","case","informs","support"],["exec-guidance","case","guides priorities","support"],
  ["case","case-gate","submits for approval","critical"],["case-gate","case-pilot","Approved — pilot","critical"],["case-gate","need","Disapproved — return","feedback"],
  ["case-pilot","pilot-outcome","results inform","critical"],["pilot-outcome","design-pkg","Validated — handoff","critical"],["pilot-outcome","case","Refine business case","feedback"],
  ["practice","design-pkg","contributes","support"],["standards","design-pkg","assesses","support"],["design-pkg","design-gate","submits for approval","critical"],
  ["design-gate","delivery-plan","Approved — convert","critical"],["design-gate","practice","Refine impact analysis","feedback"],["training","delivery-plan","training input","support"],
  ["procurement","delivery-plan","procurement input","support"],["modeling","delivery-plan","modeling input","support"],["delivery-plan","design-authority","submits for approval","critical"],
  ["design-authority","review-sub","Approved — submit","critical"],["design-authority","modeling","Refine delivery plan","feedback"],["review-sub","review1","enters cycle","critical"],
  ["audit","review1","informs","support"],["review1","review2","demand to resourcing","critical"],["review2","exec-approval","portfolio review report","critical"],
  ["exec-approval","planning","Approved — budget cycle","critical"],["exec-approval","review2","Deferred — next cycle","feedback"],["planning","programming","annual plan to program","critical"],
  ["programming","budgeting","program to budget request","critical"],["budgeting","funding-gate","submit for authorization","critical"],["funding-gate","execution","Funded — execute","critical"],
  ["funding-gate","programming","Unfunded — recycle","feedback"],["execution","initial-rollout","achieves","critical"],["initial-rollout","full-rollout","matures to","critical"],
  ["execution","pathfinder","may designate","support"],["pathfinder","design-pkg","lessons feed back","feedback"],["pathfinder","standards","standards updates","feedback"],
  ["pathfinder","training","training updates","feedback"],["portfolio-council","delivery-plan","reviews delivery plans","sync"],["portfolio-council","review1","syncs review cycle","sync"],
  ["portfolio-council","pathfinder","incorporates feedback","sync"],["concepts","portfolio-council","future concepts","sync"],["oversight","portfolio-council","coordinates","sync"]
];

const DECISIONS = new Set(["case-gate","pilot-outcome","design-gate","design-authority","exec-approval","funding-gate"]);
const VISIBLE_DETAILS = new Set(["case","case-pilot","design-pkg","delivery-plan","review1","review2","execution","portfolio-council"]);

function shapeFor(type, key) {
  if (type === "gate") return "diamond";
  if (type === "input") return "parallelogram";
  if (type === "workbook") return "document";
  if (type === "experiment") return "hexagon";
  if (type === "analysis") return "subroutine";
  if (type === "dataset") return "cylinder";
  if (type === "package") return "multidocument";
  if (type === "phase") return "subroutine";
  if (type === "execution") return "trapezoid";
  if (type === "feedback") return "circle";
  if (type === "rollout") return key === "full-rollout" ? "stadium" : "rounded";
  if (type === "sync") return "cloud";
  return "rectangle";
}

function styleFor(type, critical) {
  if (type === "gate") return "warning";
  if (type === "rollout") return "success";
  if (type === "feedback") return "danger";
  if (type === "sync") return "muted";
  return critical ? "primary" : "muted";
}

function makeDocument() {
  const document = {
    schemaVersion: 1,
    id: "capital-project-approval-process-v1",
    title: "Capital Project Approval Process — Proposal to Rollout",
    fontFamily: "Inter",
    fontSize: 16,
    direction: "LR",
    layoutMode: "smart-snake",
    density: "comfortable",
    layout: {
      algorithm: "smart-snake",
      autoRepair: true,
      maxRowWidth: 3600,
      clearance: { horizontal: 56, vertical: 76 },
      routing: { forward: "reserved-corridors", backward: "outer-side-margins" }
    },
    exportSettings: { rasterDpi: 300, minRasterBounds: 3600, maxRasterSide: 30000, maxRasterPixels: 64000000 },
    phases: PHASES.map((phase, index) => ({ id: `ph_${index + 1}`, title: phase.title, sequence: index + 1 })),
    steps: [], substeps: [], connections: [], overrides: { positions: {}, routes: {} }, nodeStyles: {}, badges: {},
    meta: { nextIds: { step: 1, phase: PHASES.length + 1, connection: EDGES.length + 1 } },
    conversionNotice: null, legacyMode: false, legacySource: null, updatedAt: Date.UTC(2026, 6, 22, 6, 0, 0),
    provenance: {
      authority: {
        title: "Example Capital Project Governance Model (illustrative)"
      },
      rules: [
        "This diagram is a fictional illustrative example and does not describe any real organization's process.",
        "Durations are illustrative estimates, not commitments.",
        "Capital project approval is shown as a distinct pathway that interfaces with, but is not replaced by, the Product Change Request Process.",
        "Approval, programming, budgeting, authorization and funding release are separate gates; no gate implies the next has occurred."
      ]
    }
  };

  const phaseId = new Map(PHASES.map((phase, index) => [phase.id, `ph_${index + 1}`]));
  const byKey = new Map();
  let ordinal = 0;
  for (const [key, order, phase, type, title, duration, critical, brief, detail, outputs] of [...STEPS].sort((a,b) => a[1] - b[1])) {
    ordinal += 1;
    const id = `nd_${ordinal}`;
    byKey.set(key, { id, sequence: ordinal });
    document.steps.push({
      id, label: title, shape: shapeFor(type, key), sequence: ordinal, phaseId: phaseId.get(phase),
      details: [`Timing: ${duration}`, brief, detail, ...outputs.map(output => `Output: ${output}`)]
    });
    const styleName = styleFor(type, critical);
    document.nodeStyles[id] = { ...STYLE[styleName] };
    if (type === "gate" || ["case","design-pkg","delivery-plan"].includes(key)) {
      document.badges[id] = "critical";
      document.nodeStyles[id].accent = "glow";
    } else if (["initial-rollout","full-rollout"].includes(key)) {
      document.badges[id] = "approved";
      document.nodeStyles[id].accent = "double";
    } else if (type === "feedback") {
      document.badges[id] = "loop";
      document.nodeStyles[id].accent = "double";
    }
    if (VISIBLE_DETAILS.has(key)) {
      const labels = [`Timing — ${duration}`, ...outputs.map(output => `Output — ${output}`)];
      labels.forEach((label, index) => {
        ordinal += 1;
        const subId = `nd_${ordinal}`;
        document.substeps.push({ id: subId, parentId: id, label, shape: index === 0 ? "callout" : "rectangle", order: index + 1 });
        document.nodeStyles[subId] = { ...STYLE[styleName === "danger" ? "warning" : styleName] };
      });
    }
  }

  EDGES.forEach(([sourceKey, targetKey, label, kind], index) => {
    const source = byKey.get(sourceKey);
    const target = byKey.get(targetKey);
    if (!source || !target) throw new Error(`Unknown edge endpoint ${sourceKey} -> ${targetKey}`);
    const backward = target.sequence < source.sequence;
    const keepLabel = kind !== "critical" || DECISIONS.has(sourceKey);
    document.connections.push({
      id: `cn_${index + 1}`, sourceId: source.id, targetId: target.id, label: keepLabel ? label : "", arrowType: "-->",
      routing: {
        mode: "auto",
        width: kind === "critical" ? "thick" : kind === "support" || kind === "sync" ? "thin" : "normal",
        corridor: backward || kind === "feedback" ? "outer-side-margin" : kind === "support" || kind === "sync" ? "support-lane" : "reserved"
      }
    });
  });

  document.meta.nextIds.step = ordinal + 1;
  if (document.steps.length !== 31) throw new Error(`Expected 31 steps, found ${document.steps.length}`);
  if (document.connections.length !== 42) throw new Error(`Expected 42 connections, found ${document.connections.length}`);
  const outgoing = new Map();
  document.connections.forEach(conn => outgoing.set(conn.sourceId, (outgoing.get(conn.sourceId) || 0) + 1));
  const badDecision = document.steps.find(step => step.shape === "diamond" && (outgoing.get(step.id) || 0) < 2);
  if (badDecision) throw new Error(`Decision ${badDecision.id} has fewer than two exits`);
  return document;
}

const outputPath = path.resolve(process.argv[2] || DEFAULT_OUTPUT);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(makeDocument(), null, 2)}\n`, "utf8");
console.log(outputPath);
