import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(SCRIPT_DIR, "..");
const DEFAULT_OUTPUT = path.join(
  PROJECT_DIR,
  "diagrams",
  "Product-Change-Request-Process.studio.json"
);

const STYLE = {
  primary: { name: "Primary", role: "primary", fill: "#EAF2FF", border: "#2F6FEB", text: "#17315C" },
  success: { name: "Success", role: "success", fill: "#ECFDF5", border: "#10B981", text: "#064E3B" },
  warning: { name: "Warning", role: "warning", fill: "#FEF3C7", border: "#F59E0B", text: "#78350F" },
  danger: { name: "Danger", role: "danger", fill: "#FEF2F2", border: "#EF4444", text: "#7F1D1D" },
  muted: { name: "Muted", role: "muted", fill: "#F1F5F9", border: "#94A3B8", text: "#334155" }
};

// Keep the canvas readable: detailed source notes remain on every applicable
// step as `details`, while only these high-value pockets render as child nodes.
const VISUAL_SUBSTEP_KEYS = new Set([
  "businessInputs",
  "needsEstimate",
  "impact",
  "epochs",
  "briefFramework",
  "team",
  "standardsReview",
  "trbPrep",
  "circulation",
  "registryId"
]);

// [key, label, shape, style, badge, substeps]
const PHASES = [
  {
    title: "1. Strategic Direction & Continuous Analysis",
    steps: [
      ["mandate", "Executive Modernization Directive", "callout", "primary", "critical", [
        "Reexamine and retire unnecessary requirements",
        "Prioritize customer impact and core products",
        "Unify intake, design and delivery"
      ]],
      ["guidance", "Strategy & Portfolio Guidance Bundle", "multidocument", "muted", null, [
        "Corporate strategy, annual plan and objectives",
        "Portfolio roadmap and prioritized business problems",
        "Product strategy and required outcomes"
      ]],
      ["market", "Market & Competitive Environment", "cloud", "muted"],
      ["businessInputs", "Business Unit Prioritized Need Inputs", "parallelogram", "primary", null, [
        "Business unit prioritized need lists",
        "Annual needs assessment",
        "Portfolio traceability into the running estimate"
      ]],
      ["learning", "Research, Modeling, Pilots & Lessons Learned", "multidocument", "primary", null, [
        "Research and analytic studies",
        "Modeling and simulations",
        "Observations, insights, findings and implications"
      ]],
      ["needsEstimate", "Continuous Needs Analysis Running Estimate", "subroutine", "warning", "critical", [
        "Integrate business-critical tasks and scenarios",
        "Assess business risk against market conditions",
        "Maintain needs and recommended impact approaches"
      ]],
      ["backlog", "Needs Backlog — System of Record", "cylinder", "primary", null, [
        "Vetted business-need record",
        "Recommended solution-approach record",
        "Enterprise system-of-record traceability"
      ]],
      ["concept", "Concept Framing & Functional Area Analysis", "rectangle", "warning", null, [
        "Define what the organization must be able to do",
        "Derive tasks, conditions and standards",
        "Prioritize concept-required outcomes"
      ]],
      ["needsAnalysis", "Gap Identification & Functional Needs Analysis", "rectangle", "warning", null, [
        "Compare required outcomes to current and planned systems",
        "Identify achievable tasks to sustain in the plan",
        "Characterize tasks not achieved as gaps"
      ]],
      ["risk", "Characterize Business Risk & Prioritize Needs", "rectangle", "warning"],
      ["needGate", "Business Need Validated for Further Development?", "diamond", "primary", "critical"],
      ["sustain", "Sustain Current / Planned Systems", "stadium", "success", "approved"]
    ]
  },
  {
    title: "2. Solution Identification, Experimentation & Trade Space",
    steps: [
      ["impact", "Initial Cross-Functional Impact Assessment", "hexagon", "warning", null, [
        "Process, structure, training and tooling",
        "Ownership, staffing and infrastructure",
        "Policy and implementation resources"
      ]],
      ["processFixGate", "Acceptable Process-Only Fix Exists?", "diamond", "primary"],
      ["processFix", "Implement & Monitor Process-Only Mitigation", "rounded", "success", "approved"],
      ["buildStart", "Record Rejected Options; Identify Build Concepts", "document", "warning"],
      ["solutionAnalysis", "Solution Identification & Options Analysis", "subroutine", "warning", "critical", [
        "Identify suitable, feasible and acceptable approaches",
        "Integrate build and process-only options",
        "Preserve platform and partner interoperability"
      ]],
      ["epochs", "Compare Approaches Across Time Horizons", "subroutine", "primary", null, [
        "Near term: 0–1 years",
        "Mid term: 1–3 years",
        "Long term: 3–5 years"
      ]],
      ["assess", "Solution Assessment Against Demanding Scenarios", "subroutine", "warning", null, [
        "Compare option packages and configurations",
        "Link alternatives to business problems and required outcomes",
        "Test optionality, flexibility and agility"
      ]],
      ["experiment", "Pilot, Model & Collect Decision Evidence", "subroutine", "warning", null, [
        "Persistent piloting and learning events",
        "Modeling, simulation and scenario analysis",
        "Capture measures, observations and findings"
      ]],
      ["evidenceGate", "Evidence Supports the Approach?", "diamond", "primary", "critical"],
      ["refine", "Refine / Retest Solution Approach", "rectangle", "danger", "loop"],
      ["trade", "Trade-Off Analysis", "subroutine", "warning", null, [
        "Business and delivery risk",
        "Procurement, affordability and budget risk",
        "Cost, schedule and technical constraints"
      ]],
      ["useConcept", "Refine Rollout Concept & Target Outcomes", "document", "primary", null, [
        "Team concept of use: time-phased adoption",
        "System concept of use: testable acceptance criteria and reliability context",
        "Attributes, priorities, measures and decision trade space"
      ]],
      ["recommend", "Recommendations to Sponsor, Portfolio Lead & Review Board", "multidocument", "primary", null, [
        "Updated solution design and refined required outcomes",
        "Clear functional requirements",
        "Invest, maintain or retire recommendations"
      ]],
      ["docGate", "Formal Change Document Needed?", "diamond", "primary", "critical"]
    ]
  },
  {
    title: "3. Document Framework, Architecture & Development",
    steps: [
      ["initiate", "Portfolio Lead Directs Change Document Initiation", "stadium", "primary", "critical", [
        "Prioritize initiation within the portfolio",
        "Coordinate with the Change Owner and Procurement",
        "Bottom-up team or top-down leadership start"
      ]],
      ["docPath", "Select Change Document Path", "diamond", "primary"],
      ["briefFramework", "Change Brief Framework", "multidocument", "primary", null, [
        "Brief: solution-agnostic overarching need",
        "Detail: nested component need and pilot trace",
        "Appendix: specific desired solution characteristics",
        "Table: measurable minimum and target requirements"
      ]],
      ["programSpec", "Program Change Specification", "document", "primary", null, [
        "Used outside an established brief framework",
        "Supports transition across formal delivery pathways",
        "Includes portfolio and legally required performance content"
      ]],
      ["legacy", "Legacy Specification Change / Update", "document", "muted", null, [
        "Prior-format specifications and other valid legacy formats",
        "Change, update, revision, withdrawal or retirement"
      ]],
      ["team", "Form Integrated Drafting Team", "subroutine", "warning", null, [
        "Change Owner owns document writing and requirements",
        "Standards Office supports analysis and standards",
        "Enablement team integrates impact requirements and solutions",
        "Portfolio Lead and Procurement collaborate on portfolio direction"
      ]],
      ["draft", "Change Owner Drafts Request Package", "document", "warning"],
      ["architecture", "Develop Solution Architecture Model", "subroutine", "warning", null, [
        "Represent requirements in the solution architecture",
        "Include in the integrated digital architecture model"
      ]],
      ["sysArch", "Align Portfolio System-Level Architectures", "subroutine", "primary", null, [
        "Architecture, portfolio and product-team stewardship",
        "Maintain alignment with the integrated digital model"
      ]],
      ["supportDocs", "Consolidate Analysis & Supporting Documentation", "multidocument", "warning", null, [
        "Impact assessment and rollout concept",
        "Training and enablement plans as applicable",
        "Lifecycle cost estimate and required analyses"
      ]],
      ["draftGate", "Draft Complete, Traceable & Decision-Ready?", "diamond", "primary"],
      ["reviseDraft", "Revise / Complete Draft Package", "trapezoid", "danger", "fix-needed"]
    ]
  },
  {
    title: "4. Standards Office Review & Technical Review Board",
    steps: [
      ["submitStandards", "Change Owner Submits Package to Standards Office", "parallelogram", "primary"],
      ["standardsReview", "Standards Office Rubric & Standards Review", "subroutine", "warning", null, [
        "Concept continuity; policy and regulatory coverage",
        "Administrative correctness and completeness",
        "Performance attributes and functional requirements",
        "Cross-functional interests and unresolved concerns"
      ]],
      ["trbGate", "Package Ready for the Review Board?", "diamond", "primary"],
      ["correct", "Correct Deficiencies / Cross-Functional Issues", "trapezoid", "danger", "fix-needed"],
      ["trbPrep", "Schedule & Assemble the 7-Minute Drill", "multidocument", "warning", null, [
        "Change request document",
        "Summary overview and one-page summary",
        "Impact assessment and document rubric"
      ]],
      ["trb", "Tier 1 Technical Review Board", "subroutine", "warning", "critical", [
        "Weekly forum chaired by the Standards Office Director",
        "Change Owner presents new or updated package",
        "Standards teams surface portfolio actions and issues"
      ]],
      ["forwardGate", "Director Approves Forward to Enterprise Review?", "diamond", "primary", "critical"],
      ["trbChanges", "Incorporate Review Board Guidance", "trapezoid", "danger", "loop"],
      ["handoff", "Portfolio Lead Submission & Coordinator Handoff", "multidocument", "primary", null, [
        "Sponsor coordinates the submission memo",
        "Portfolio Lead reviews and approves the memo",
        "Standards analyst performs final review",
        "Analyst forwards the package to the Records Coordinator"
      ]]
    ]
  },
  {
    title: "5. Register Circulation & Governance Synchronization",
    steps: [
      ["register", "Coordinator Enters Package in the Change Register", "cylinder", "primary", "critical"],
      ["releaseSync", "Release Review & Start Governance Scheduling", "circle", "primary"],
      ["circulation", "Enterprise Stakeholder Review — About 14 Business Days", "subroutine", "warning", null, [
        "Critical or blocking comments require executive endorsement",
        "Other comments may be endorsed by a senior manager",
        "Expedited requests may use a shorter review"
      ]],
      ["govSync", "Governance Office Sync & Forum Scheduling", "subroutine", "primary", null, [
        "Weekly integration and synchronization",
        "Align requirements, procurement and funding",
        "Schedule forums under delegated-authority guidance"
      ]],
      ["comments", "Review Closes; Coordinator Downloads Comments", "document", "primary"],
      ["commentGate", "Critical or Blocking Comments?", "diamond", "primary"],
      ["adjudicate", "Portfolio Lead & Change Owner Adjudicate and Certify Comments", "trapezoid", "warning", "fix-needed", [
        "Coordinate adjudication — up to 14 business days",
        "Certify by the Portfolio Lead or a delegate",
        "Preserve version control in the Change Register"
      ]],
      ["exitGate", "Review Exit Criteria Met?", "diamond", "primary", "critical"],
      ["forumReadAhead", "Prepare Decision Forum Pre-Read", "multidocument", "primary", null, [
        "Updated request package",
        "Comment adjudication record",
        "Decision and resource implications"
      ]]
    ]
  },
  {
    title: "6. Executive Decision Forums & Approval Routing",
    steps: [
      ["steering", "Tier 2 Steering Committee Validation", "subroutine", "warning", "critical", [
        "Co-chaired by the Product, Governance and Operations leads",
        "Validate the request and identify resource implications",
        "Weekly rotation through portfolios"
      ]],
      ["steeringRecord", "Record Request & Resource Implications", "document", "primary"],
      ["routeGate", "Steering Co-Chairs Approval Routing Decision", "diamond", "primary", "critical"],
      ["delegated", "Delegated Approval Path", "document", "success"],
      ["portfolioReview", "Tier 3 Executive Portfolio Review", "subroutine", "warning", "critical", [
        "Holistic, funding-informed portfolio review",
        "Market priorities, trade space and retirement",
        "Brief framework and delegated-authority decisions"
      ]],
      ["approvalCouncil", "Tier 3 Executive Approval Council", "subroutine", "warning", "critical", [
        "Complex, cross-portfolio or high-cost request",
        "Greater scrutiny than the portfolio review",
        "Chaired by the executive sponsor; delegation may apply"
      ]],
      ["forumSummary", "Forum Decision / Governance Approval Summary", "document", "primary"],
      ["approvalGate", "Final Approval Granted?", "diamond", "primary", "critical"],
      ["forumRework", "Portfolio Lead & Change Owner Execute Directed Changes", "trapezoid", "danger", "loop"]
    ]
  },
  {
    title: "7. Post-Approval Publication & Partner Review",
    steps: [
      ["approvedToCoordinator", "Approved Request & Summary to Coordinator", "stadium", "success", "approved"],
      ["registryId", "Generate Registry ID & Final Register Record", "cylinder", "success", "approved", [
        "Managed by the Governance Office",
        "Persistent request reference number",
        "Registry status does not authorize spending"
      ]],
      ["validationPage", "Complete Validation Page & Cover", "document", "success", null, [
        "Insert the approval summary",
        "Add the registry ID and approval date",
        "Add the partner review designator when assigned"
      ]],
      ["publishBundle", "Publish, Transmit & Archive Approved Package", "multidocument", "success", null, [
        "Transmit the registry ID to the enterprise catalog",
        "Move the package to the approved-documents archive",
        "Register the approved document in the data catalog"
      ]],
      ["partnerPortal", "Coordinator Enters Document in the Partner Portal", "cloud", "muted"],
      ["partnerReview", "Partner Organization Review", "subroutine", "muted"],
      ["partnerGate", "Partner Review Changes Required?", "diamond", "primary"],
      ["partnerChanges", "Owner Adjusts; Coordinator Resubmits to the Register", "trapezoid", "warning", "loop"],
      ["authoritative", "Register Authoritative Approved Request Record", "stadium", "success", "approved"]
    ]
  },
  {
    title: "8. Transition, Innovation & Continuous Feedback",
    steps: [
      ["transition", "Approved Request Enters Delivery Interfaces", "rounded", "primary", null, [
        "Delivery pathway and product-team execution",
        "Budget competition and resource alignment",
        "Prototyping, piloting and technology maturation"
      ]],
      ["pilotProgram", "Optional Pilot / Innovation On-Ramp", "hexagon", "muted", null, [
        "Structured innovation pathway",
        "Prototype with operational users",
        "Transition promising technology toward scale"
      ]],
      ["deliveryInterface", "Downstream Delivery & Rollout Interface", "cloud", "muted", null, [
        "Delivery-team design and impact integration",
        "Portfolio review, budget and rollout interfaces",
        "Rollout, early adoption and full adoption — outside this example's detail"
      ]],
      ["fieldEvidence", "Capture Pilot, Test & User Evidence", "multidocument", "primary"],
      ["threadUpdate", "Update Backlog / Digital Thread Evidence Links", "cylinder", "primary", null, [
        "Connect concept, need, solution and requirement",
        "Link evidence, decisions and authoritative artifacts",
        "Preserve ownership, version and source lineage"
      ]],
      ["changeGate", "Request or Business Need Changed?", "diamond", "primary", "critical"],
      ["changeRequest", "Submit Change Request or New Need", "parallelogram", "warning", "loop"],
      ["monitor", "Continue Lifecycle Monitoring", "stadium", "success"]
    ]
  }
];

// [sourceKey, targetKey, label, kind]
const EDGES = [
  ["mandate", "needsEstimate", "mandates continuous analysis", "support"],
  ["guidance", "concept", "frames required outcomes", "support"],
  ["market", "needsEstimate", "drives market-based assessment", "support"],
  ["market", "concept", "informs scenarios", "support"],
  ["businessInputs", "needsEstimate", "integrate prioritized need inputs", "support"],
  ["learning", "needsEstimate", "observations and findings", "support"],
  ["needsEstimate", "backlog", "maintain running estimate", "primary"],
  ["backlog", "concept", "prioritized need context", "primary"],
  ["concept", "needsAnalysis", "required outcomes and standards", "primary"],
  ["needsAnalysis", "risk", "characterized shortfalls", "primary"],
  ["risk", "needGate", "prioritized needs", "primary"],
  ["needGate", "impact", "Yes — develop further", "primary"],
  ["needGate", "sustain", "No — current systems suffice", "branch"],
  ["sustain", "needsEstimate", "monitor against changing conditions", "loop"],

  ["impact", "processFixGate", "assess process-only fix first", "primary"],
  ["processFixGate", "processFix", "Yes", "branch"],
  ["processFixGate", "buildStart", "No", "primary"],
  ["buildStart", "solutionAnalysis", "open build trade space", "primary"],
  ["solutionAnalysis", "epochs", "prioritized approaches", "primary"],
  ["epochs", "assess", "compare viable options", "primary"],
  ["assess", "experiment", "test in demanding scenarios", "primary"],
  ["experiment", "evidenceGate", "evidence package", "primary"],
  ["evidenceGate", "trade", "Yes", "primary"],
  ["evidenceGate", "refine", "No — refine / retest", "loop"],
  ["refine", "solutionAnalysis", "return to solution analysis", "loop"],
  ["trade", "useConcept", "selected decision space", "primary"],
  ["useConcept", "recommend", "requirements basis", "primary"],
  ["recommend", "docGate", "recommendation", "primary"],
  ["docGate", "initiate", "Yes — initiate document", "primary"],
  ["docGate", "processFix", "No — process-only path", "branch"],
  ["processFix", "fieldEvidence", "measure business effect", "support"],

  ["initiate", "docPath", "portfolio direction", "primary"],
  ["docPath", "briefFramework", "brief framework", "primary"],
  ["docPath", "programSpec", "program specification", "branch"],
  ["docPath", "legacy", "legacy change", "branch"],
  ["briefFramework", "team", "selected brief tier / package", "primary"],
  ["programSpec", "team", "specification package", "branch"],
  ["legacy", "team", "change package", "branch"],
  ["team", "draft", "integrated drafting", "primary"],
  ["draft", "architecture", "requirements architecture", "primary"],
  ["architecture", "sysArch", "integrated-model handoff", "primary"],
  ["sysArch", "supportDocs", "aligned architecture", "primary"],
  ["supportDocs", "draftGate", "complete package", "primary"],
  ["draftGate", "submitStandards", "Yes — submit", "primary"],
  ["draftGate", "reviseDraft", "No — complete gaps", "loop"],
  ["reviseDraft", "draft", "return to drafting", "loop"],

  ["submitStandards", "standardsReview", "quality review", "primary"],
  ["standardsReview", "trbGate", "rubric findings", "primary"],
  ["trbGate", "trbPrep", "Ready", "primary"],
  ["trbGate", "correct", "Deficiencies", "loop"],
  ["correct", "submitStandards", "resubmit", "loop"],
  ["trbPrep", "trb", "brief package", "primary"],
  ["trb", "forwardGate", "board guidance", "primary"],
  ["forwardGate", "handoff", "Approved", "primary"],
  ["forwardGate", "trbChanges", "Rework / re-brief", "loop"],
  ["trbChanges", "submitStandards", "updated package", "loop"],
  ["handoff", "register", "release to the Coordinator", "primary"],

  ["register", "releaseSync", "register record created", "primary"],
  ["releaseSync", "circulation", "enterprise review", "primary"],
  ["releaseSync", "govSync", "concurrent scheduling", "branch"],
  ["circulation", "comments", "review closes", "primary"],
  ["comments", "commentGate", "comment matrix", "primary"],
  ["commentGate", "adjudicate", "Yes", "primary"],
  ["commentGate", "exitGate", "No / resolved", "branch"],
  ["adjudicate", "exitGate", "certified adjudication", "primary"],
  ["exitGate", "forumReadAhead", "Met", "primary"],
  ["exitGate", "adjudicate", "Not met", "loop"],
  ["govSync", "forumReadAhead", "scheduled forum", "branch"],
  ["forumReadAhead", "steering", "decision pre-read", "primary"],

  ["steering", "steeringRecord", "validation result", "primary"],
  ["steeringRecord", "routeGate", "co-chair decision space", "primary"],
  ["routeGate", "delegated", "Delegated approval", "primary"],
  ["routeGate", "portfolioReview", "Portfolio review", "branch"],
  ["routeGate", "approvalCouncil", "Individual / complex review", "branch"],
  ["delegated", "forumSummary", "decision", "branch"],
  ["portfolioReview", "forumSummary", "portfolio review decision", "branch"],
  ["approvalCouncil", "forumSummary", "approval council decision", "branch"],
  ["forumSummary", "approvalGate", "recorded outcome", "primary"],
  ["approvalGate", "approvedToCoordinator", "Approved", "primary"],
  ["approvalGate", "forumRework", "Directed changes", "loop"],
  ["approvalGate", "refine", "Deferred / more analysis", "loop"],
  ["forumRework", "register", "update the register and reschedule", "loop"],

  ["approvedToCoordinator", "registryId", "finalize", "primary"],
  ["registryId", "validationPage", "assigned lifecycle ID", "primary"],
  ["validationPage", "publishBundle", "final approved package", "primary"],
  ["publishBundle", "partnerPortal", "organization-level approval", "branch"],
  ["partnerPortal", "partnerReview", "partner review", "branch"],
  ["partnerReview", "partnerGate", "review outcome", "branch"],
  ["partnerGate", "authoritative", "No changes", "primary"],
  ["partnerGate", "partnerChanges", "Changes required", "loop"],
  ["partnerChanges", "authoritative", "Coordinator submits adjusted register record", "loop"],
  ["publishBundle", "authoritative", "publish and archive", "primary"],

  ["authoritative", "transition", "approved request", "primary"],
  ["transition", "deliveryInterface", "delivery / funding / rollout", "primary"],
  ["transition", "pilotProgram", "optional innovation path", "branch"],
  ["pilotProgram", "fieldEvidence", "prototype and user feedback", "branch"],
  ["deliveryInterface", "fieldEvidence", "field / delivery outcomes", "primary"],
  ["fieldEvidence", "threadUpdate", "evidence and lessons", "primary"],
  ["threadUpdate", "changeGate", "current lifecycle picture", "primary"],
  ["changeGate", "changeRequest", "Yes", "primary"],
  ["changeGate", "monitor", "No", "branch"],
  ["changeRequest", "needsEstimate", "new or changed need", "loop"],
  ["changeRequest", "initiate", "change existing request", "loop"],
  ["monitor", "fieldEvidence", "continuous learning", "loop"]
];

// Keep prose only where it carries decision or routing meaning. Ordinary adjacent
// process arrows read cleanly without pills; suppressing those labels also keeps
// the reserved routing corridors compact in a diagram of this scale.
const LABELED_PRIMARY_SOURCES = new Set([
  "needGate", "processFixGate", "evidenceGate", "docGate", "docPath", "draftGate",
  "trbGate", "forwardGate", "commentGate", "exitGate", "routeGate",
  "approvalGate", "partnerGate", "changeGate"
]);

function makeDocument() {
  const document = {
    schemaVersion: 1,
    id: "product-change-request-process-v1",
    title: "Product Change Request Process — End-to-End Change Lifecycle",
    fontFamily: "Inter",
    fontSize: 16,
    direction: "LR",
    layoutMode: "smart-snake",
    density: "comfortable",
    layout: {
      algorithm: "smart-snake",
      autoRepair: true,
      maxRowWidth: 4200,
      clearance: { horizontal: 56, vertical: 76 },
      routing: { forward: "reserved-corridors", backward: "outer-side-margins" }
    },
    exportSettings: {
      rasterDpi: 300,
      minRasterBounds: 3600,
      maxRasterSide: 30000,
      maxRasterPixels: 64000000
    },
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
    updatedAt: Date.UTC(2026, 6, 21, 18, 0, 0),
    provenance: {
      authority: {
        title: "Example Change Governance Handbook (illustrative)",
        date: "2026-07-15"
      },
      rules: [
        "This diagram is a fictional illustrative example and does not describe any real organization's process.",
        "The change-brief family is shown as a framework; the diagram does not imply that every approved brief passes through every nested tier.",
        "Pilot programs, delivery, budgeting and rollout are muted downstream interfaces because this example does not define their internal workflows.",
        "No costs, schedules, approvals or acceptance criteria shown are real."
      ]
    }
  };

  const byKey = new Map();
  let nodeOrdinal = 0;
  const pendingSubsteps = [];

  PHASES.forEach((phaseSpec, phaseIndex) => {
    const phaseId = `ph_${phaseIndex + 1}`;
    document.phases.push({ id: phaseId, title: phaseSpec.title, sequence: phaseIndex + 1 });
    phaseSpec.steps.forEach(([key, label, shape = "rectangle", styleName = "primary", badge, substeps]) => {
      nodeOrdinal += 1;
      const id = `nd_${nodeOrdinal}`;
      byKey.set(key, { id, sequence: nodeOrdinal });
      const step = { id, label, shape, sequence: nodeOrdinal, phaseId };
      if (substeps?.length) step.details = [...substeps];
      document.steps.push(step);
      document.nodeStyles[id] = { ...STYLE[styleName] };
      if (badge) {
        document.badges[id] = badge;
        const accent = badge === "critical" ? "glow" : badge === "fix-needed" ? "elevated" : "double";
        document.nodeStyles[id].accent = accent;
      }
      if (substeps?.length && VISUAL_SUBSTEP_KEYS.has(key)) {
        pendingSubsteps.push({ parentId: id, substeps, styleName });
      }
    });
  });

  pendingSubsteps.forEach(({ parentId, substeps, styleName }) => {
    substeps.forEach((label, index) => {
      nodeOrdinal += 1;
      const id = `nd_${nodeOrdinal}`;
      document.substeps.push({ id, parentId, label, shape: "rectangle", order: index + 1 });
      document.nodeStyles[id] = { ...STYLE[styleName === "danger" ? "warning" : styleName] };
    });
  });

  EDGES.forEach(([sourceKey, targetKey, label = "", kind = "primary"], index) => {
    const source = byKey.get(sourceKey);
    const target = byKey.get(targetKey);
    if (!source || !target) throw new Error(`Unknown edge endpoint: ${sourceKey} -> ${targetKey}`);
    const backward = target.sequence < source.sequence;
    const visibleLabel = kind === "primary" && !LABELED_PRIMARY_SOURCES.has(sourceKey) ? "" : label;
    document.connections.push({
      id: `cn_${index + 1}`,
      sourceId: source.id,
      targetId: target.id,
      label: visibleLabel,
      arrowType: "-->",
      routing: {
        mode: "auto",
        width: kind === "primary" ? "thick" : kind === "support" ? "thin" : "normal",
        corridor: backward || kind === "loop" ? "outer-side-margin" : kind === "support" ? "support-lane" : "reserved"
      }
    });
  });

  document.meta.nextIds = {
    step: nodeOrdinal + 1,
    phase: document.phases.length + 1,
    connection: document.connections.length + 1
  };

  const mainIds = new Set(document.steps.map(step => step.id));
  const allIds = new Set([...mainIds, ...document.substeps.map(step => step.id)]);
  if (allIds.size !== document.steps.length + document.substeps.length) throw new Error("Duplicate node ID");
  if (document.steps.length !== 82) throw new Error(`Expected 82 main steps, found ${document.steps.length}`);
  if (document.phases.length !== 8) throw new Error(`Expected 8 phases, found ${document.phases.length}`);
  document.connections.forEach(connection => {
    if (!mainIds.has(connection.sourceId) || !mainIds.has(connection.targetId)) {
      throw new Error(`Dangling connection ${connection.id}`);
    }
  });

  return document;
}

const outputPath = path.resolve(process.argv[2] || DEFAULT_OUTPUT);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(makeDocument(), null, 2)}\n`, "utf8");
console.log(outputPath);
