/* Shared AI-outline core for Mermaid Studio.
   Used by BOTH the local server (scripts/studio-server.mjs) and the app bundle
   (src/app.js). It defines the outline JSON contract the local model is asked
   to produce, and the normalization/repair pipeline that turns imperfect model
   output into an outline the importer can always compile.

   Outline format (version 2 — supersedes the flat v1 nodes+edges outline;
   v1 outlines remain valid because "phases" and per-node "phase"/"substeps"
   are optional):

   {
     "title": "Force Design Update (FDU) Process",
     "diagramType": "process" | "decision" | "mind_map",
     "phases": [ { "key": "development", "title": "Development (FMP)" } ],
     "nodes": [
       {
         "key": "identify_gap",
         "label": "Identify capability gap",
         "kind": "start|process|decision|document|system|end",
         "phase": "development",            // optional phase key
         "substeps": ["Validate against CRCs", "Collect SL guidance"]
       }
     ],
     "edges": [ { "from": "identify_gap", "to": "fmp_analysis", "label": "" } ]
   }

   Semantics the renderer derives (PRODUCT_CONTRACT.md):
   - Node order in "nodes" is the reading order (global sequence).
   - A phase groups consecutive nodes; normalization re-orders nodes so each
     phase's members sit together (warning included when it must).
   - An edge whose target appears EARLIER in "nodes" than its source renders
     as a return loop. Decisions are diamond nodes with 2+ outgoing edges;
     their outgoing edges should carry outcome labels.
   - Substeps are one level deep, local to their parent, and connect
     implicitly (parent → first substep → next …) — they never take part in
     "edges". */

export const OUTLINE_LIMITS = {
  nodes: 40,
  edges: 90,
  phases: 12,
  substepsPerNode: 8,
  substepsTotal: 60
};

export const OUTLINE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    diagramType: { type: "string", enum: ["process", "decision", "mind_map"] },
    phases: {
      type: "array",
      maxItems: OUTLINE_LIMITS.phases,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          key: { type: "string" },
          title: { type: "string" }
        },
        required: ["key", "title"]
      }
    },
    nodes: {
      type: "array",
      minItems: 2,
      maxItems: OUTLINE_LIMITS.nodes,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          key: { type: "string" },
          label: { type: "string" },
          kind: { type: "string", enum: ["start", "process", "decision", "document", "system", "end"] },
          phase: { type: "string" },
          substeps: {
            type: "array",
            maxItems: OUTLINE_LIMITS.substepsPerNode,
            items: { type: "string" }
          }
        },
        required: ["key", "label", "kind"]
      }
    },
    edges: {
      type: "array",
      maxItems: OUTLINE_LIMITS.edges,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          label: { type: "string" }
        },
        required: ["from", "to", "label"]
      }
    }
  },
  required: ["title", "diagramType", "nodes", "edges"]
};

/* Schema for the condense (map) pass over one section of a long source
   document. Deliberately close to plain note-taking: small local models are
   far more reliable extracting per-section facts than composing a whole
   diagram from 60k characters in one shot. */
export const CONDENSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    phases: { type: "array", maxItems: 8, items: { type: "string" } },
    steps: {
      type: "array",
      maxItems: 25,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          phase: { type: "string" },
          actor: { type: "string" },
          kind: { type: "string", enum: ["start", "process", "decision", "document", "system", "end"] },
          substeps: { type: "array", maxItems: 8, items: { type: "string" } },
          decision: { type: "string" },
          outcomes: { type: "array", maxItems: 5, items: { type: "string" } }
        },
        required: ["name"]
      }
    },
    loops: { type: "array", maxItems: 8, items: { type: "string" } }
  },
  required: ["steps"]
};

const NODE_KINDS = ["start", "process", "decision", "document", "system", "end"];

function cleanInline(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function normalizeKey(value, fallback) {
  const key = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return key || fallback;
}

export function editDistance(left, right) {
  const a = String(left || "");
  const b = String(right || "");
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1)
      );
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[b.length];
}

/* Resolve a model-written reference against the set of real keys, repairing
   close typos (bounded edit distance, unambiguous winner) the way the v1
   server did — it measurably rescues small-model output. */
export function resolveReferenceKey(value, aliases, usedKeys, warnings, what = "key") {
  const original = String(value || "");
  const normalized = aliases.get(original) || normalizeKey(original, "");
  if (usedKeys.has(normalized)) return normalized;

  const candidates = [...usedKeys]
    .map(key => ({ key, distance: editDistance(normalized, key) }))
    .sort((a, b) => a.distance - b.distance || a.key.localeCompare(b.key));
  const closest = candidates[0];
  const runnerUp = candidates[1];
  const tolerance = Math.max(2, Math.floor(Math.max(normalized.length, closest?.key.length || 0) * 0.18));
  if (closest && closest.distance <= tolerance && (!runnerUp || closest.distance < runnerUp.distance)) {
    warnings.push(`Repaired a model ${what} typo (${original || "?"} → ${closest.key}).`);
    return closest.key;
  }
  return normalized;
}

/* Full normalization of a raw model outline (v1 or v2) into an importable
   outline. Never throws for repairable damage; throws only when fewer than
   two usable nodes remain. Returns { outline, warnings }. */
export function normalizeOutline(raw) {
  const warnings = [];
  const limits = OUTLINE_LIMITS;

  const sourceNodes = Array.isArray(raw?.nodes) ? raw.nodes.slice(0, limits.nodes) : [];
  if (Array.isArray(raw?.nodes) && raw.nodes.length > limits.nodes) {
    warnings.push(`Kept the first ${limits.nodes} of ${raw.nodes.length} nodes (renderer limit).`);
  }
  if (sourceNodes.length < 2) throw new Error("The model did not return at least two usable nodes");

  /* --- Phases ------------------------------------------------------ */
  const phaseKeys = new Set();
  const phaseAliases = new Map();
  const phases = [];
  const declaredPhases = Array.isArray(raw?.phases) ? raw.phases.slice(0, limits.phases) : [];
  declaredPhases.forEach((phase, index) => {
    const originalKey = String(phase?.key ?? phase?.title ?? `phase_${index + 1}`);
    let key = normalizeKey(originalKey, `phase_${index + 1}`);
    if (phaseKeys.has(key)) {
      let suffix = 2;
      while (phaseKeys.has(`${key}_${suffix}`)) suffix += 1;
      key = `${key}_${suffix}`;
      warnings.push(`Renamed a duplicate phase key to ${key}.`);
    }
    const title = cleanInline(phase?.title || originalKey, 80) || `Phase ${index + 1}`;
    phaseKeys.add(key);
    if (!phaseAliases.has(originalKey)) phaseAliases.set(originalKey, key);
    phaseAliases.set(key, key);
    phases.push({ key, title });
  });

  /* --- Nodes ------------------------------------------------------- */
  const usedKeys = new Set();
  const aliases = new Map();
  let substepTotal = 0;
  const nodes = sourceNodes.map((node, index) => {
    const original = String(node?.key || `node_${index + 1}`);
    let key = normalizeKey(original, `node_${index + 1}`);
    if (usedKeys.has(key)) {
      let suffix = 2;
      while (usedKeys.has(`${key}_${suffix}`)) suffix += 1;
      key = `${key}_${suffix}`;
      warnings.push(`Renamed a duplicate node key to ${key}.`);
    }
    usedKeys.add(key);
    if (!aliases.has(original)) aliases.set(original, key);
    aliases.set(key, key);
    const kind = NODE_KINDS.includes(node?.kind) ? node.kind : "process";
    const label = cleanInline(node?.label, 120) || `Step ${index + 1}`;

    const entry = { key, label, kind };

    /* Phase reference: typo-repair against declared phases; unknown but
       plausible phase names auto-declare a phase (models often skip the
       phases array and only tag nodes). */
    const phaseRef = cleanInline(node?.phase, 80);
    if (phaseRef) {
      let resolved = phaseAliases.get(phaseRef) || normalizeKey(phaseRef, "");
      if (!phaseKeys.has(resolved)) {
        const repaired = resolveReferenceKey(phaseRef, phaseAliases, phaseKeys, [], "phase key");
        if (phaseKeys.has(repaired)) {
          warnings.push(`Repaired a phase reference typo (${phaseRef} → ${repaired}).`);
          resolved = repaired;
        } else if (phases.length < limits.phases && resolved) {
          phases.push({ key: resolved, title: cleanInline(node.phase, 80) });
          phaseKeys.add(resolved);
          phaseAliases.set(phaseRef, resolved);
          phaseAliases.set(resolved, resolved);
          warnings.push(`Added the phase "${cleanInline(node.phase, 80)}" that nodes referenced but the phase list omitted.`);
        } else {
          resolved = "";
          warnings.push(`Left "${label}" ungrouped — it referenced an unknown phase (${phaseRef}).`);
        }
      }
      if (resolved) entry.phase = resolved;
    }

    /* Substeps: short phrases, deduplicated, bounded per node and overall. */
    if (Array.isArray(node?.substeps) && node.substeps.length) {
      const seen = new Set();
      const substeps = [];
      for (const sub of node.substeps) {
        const text = cleanInline(sub, 110);
        if (!text) continue;
        const signature = text.toLowerCase();
        if (seen.has(signature)) continue;
        seen.add(signature);
        substeps.push(text);
        if (substeps.length >= limits.substepsPerNode) break;
      }
      if (substepTotal + substeps.length > limits.substepsTotal) {
        const room = Math.max(0, limits.substepsTotal - substepTotal);
        if (room < substeps.length) {
          warnings.push(`Trimmed substeps on "${label}" to stay within the ${limits.substepsTotal}-substep renderer limit.`);
        }
        substeps.length = room;
      }
      substepTotal += substeps.length;
      if (substeps.length) entry.substeps = substeps;
    }
    return entry;
  });

  /* Drop declared phases no node ended up using. */
  const usedPhaseKeys = new Set(nodes.map(node => node.phase).filter(Boolean));
  const keptPhases = phases.filter(phase => usedPhaseKeys.has(phase.key));
  if (keptPhases.length !== phases.length) {
    warnings.push("Removed phases that had no steps assigned to them.");
  }

  /* --- Phase contiguity ------------------------------------------- */
  /* The renderer gives each phase full rows of its own; interleaved phase
     membership reads as scrambled bands. Stable-reorder so each phase's
     nodes are consecutive, phases in declared order, ungrouped nodes keeping
     their neighborhood. Skip entirely when already contiguous. */
  const phaseRank = new Map(keptPhases.map((phase, index) => [phase.key, index]));
  const contiguous = (() => {
    let last = -1;
    const seen = new Set();
    for (const node of nodes) {
      if (!node.phase) continue;
      const rank = phaseRank.get(node.phase);
      if (rank !== last && seen.has(rank)) return false;
      if (rank !== last) { seen.add(rank); last = rank; }
    }
    return true;
  })();
  let orderedNodes = nodes;
  if (!contiguous) {
    const anchored = nodes.map((node, index) => {
      let anchor;
      if (node.phase) {
        anchor = phaseRank.get(node.phase);
      } else {
        /* An ungrouped node keeps the rank of the nearest grouped node
           before it, so preambles stay in front and interstitials stay put. */
        anchor = -1;
        for (let back = index; back >= 0; back -= 1) {
          if (nodes[back].phase) { anchor = phaseRank.get(nodes[back].phase); break; }
        }
      }
      return { node, anchor, index };
    });
    orderedNodes = anchored
      .sort((a, b) => (a.anchor - b.anchor) || (a.index - b.index))
      .map(item => item.node);
    warnings.push("Reordered steps so each phase's steps sit together in reading order.");
  }
  const orderOf = new Map(orderedNodes.map((node, index) => [node.key, index]));

  /* --- Edges ------------------------------------------------------- */
  const edges = [];
  const edgeKeys = new Set();
  const rawEdges = Array.isArray(raw?.edges) ? raw.edges : [];
  if (rawEdges.length > limits.edges) {
    warnings.push(`Kept the first ${limits.edges} of ${rawEdges.length} connections (renderer limit).`);
  }
  for (const edge of rawEdges.slice(0, limits.edges)) {
    const from = resolveReferenceKey(edge?.from, aliases, usedKeys, warnings, "node key");
    const to = resolveReferenceKey(edge?.to, aliases, usedKeys, warnings, "node key");
    if (!usedKeys.has(from) || !usedKeys.has(to)) {
      warnings.push(`Discarded a connection that referenced an unknown node (${edge?.from || "?"} → ${edge?.to || "?"}).`);
      continue;
    }
    if (from === to) {
      warnings.push(`Discarded an accidental self-loop on ${from}.`);
      continue;
    }
    const label = cleanInline(edge?.label, 80);
    const signature = `${from}|${to}|${label}`;
    if (edgeKeys.has(signature)) continue;
    edgeKeys.add(signature);
    edges.push({ from, to, label });
  }

  if (!edges.length) {
    for (let index = 0; index < orderedNodes.length - 1; index += 1) {
      edges.push({ from: orderedNodes[index].key, to: orderedNodes[index + 1].key, label: "" });
    }
    warnings.push("No valid model connections remained, so Studio created a simple reading-order chain.");
  }

  const diagramType = ["process", "decision", "mind_map"].includes(raw?.diagramType) ? raw.diagramType : "process";
  if (diagramType !== "mind_map") {
    const connectedKeys = new Set(edges.flatMap(edge => [edge.from, edge.to]));
    for (let index = 0; index < orderedNodes.length; index += 1) {
      const node = orderedNodes[index];
      if (connectedKeys.has(node.key)) continue;
      const neighbor = index > 0 ? orderedNodes[index - 1] : orderedNodes[index + 1];
      if (!neighbor) continue;
      const from = index > 0 ? neighbor.key : node.key;
      const to = index > 0 ? node.key : neighbor.key;
      const signature = `${from}|${to}|`;
      if (!edgeKeys.has(signature)) {
        edges.push({ from, to, label: "" });
        edgeKeys.add(signature);
      }
      connectedKeys.add(from);
      connectedKeys.add(to);
      warnings.push(`Connected the isolated step "${node.label}" in reading order.`);
    }
  }

  /* Decisions with 2+ outgoing edges but no outcome labels are legal, just
     hard to read — surface it for review rather than inventing labels. */
  for (const node of orderedNodes) {
    if (node.kind !== "decision") continue;
    const outgoing = edges.filter(edge => edge.from === node.key);
    if (outgoing.length >= 2 && outgoing.every(edge => !edge.label)) {
      warnings.push(`Decision "${node.label}" has ${outgoing.length} branches with no outcome labels — worth labeling before you import.`);
    }
  }

  const outline = {
    title: cleanInline(raw?.title, 90) || "AI Generated Diagram",
    diagramType,
    nodes: orderedNodes,
    edges
  };
  if (keptPhases.length) outline.phases = keptPhases;

  /* Loop metric: purely informational, helps the review step. */
  const loopCount = edges.filter(edge => orderOf.get(edge.to) < orderOf.get(edge.from)).length;
  return { outline, warnings, stats: {
    nodes: orderedNodes.length,
    substeps: substepTotal,
    edges: edges.length,
    phases: keptPhases.length,
    loops: loopCount
  } };
}

/* Project a Studio document back into outline v2 form. Used to hand the
   model the CURRENT diagram in the exact format it must produce, which makes
   "revise" mode a faithful round-trip instead of a lossy paraphrase. */
export function outlineFromStudioDocument(doc) {
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.steps) || doc.steps.length === 0) return null;
  const phases = [...(doc.phases || [])]
    .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
    .map(phase => ({ key: normalizeKey(phase.id, phase.id), title: cleanInline(phase.title, 80) }));
  const phaseKeyById = new Map((doc.phases || []).map(phase => [phase.id, normalizeKey(phase.id, phase.id)]));

  const steps = [...doc.steps].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
  const minSequence = steps.length ? steps[0].sequence : 0;
  const substepsByParent = new Map();
  for (const sub of doc.substeps || []) {
    if (!substepsByParent.has(sub.parentId)) substepsByParent.set(sub.parentId, []);
    substepsByParent.get(sub.parentId).push(sub);
  }
  const kindOfStep = step => {
    const shape = step.shape || "rectangle";
    if (shape === "diamond") return "decision";
    if (shape === "stadium") return step.sequence === minSequence ? "start" : "end";
    if (shape === "document" || shape === "multidocument") return "document";
    if (shape === "cloud" || shape === "cylinder") return "system";
    return "process";
  };

  const nodes = steps.slice(0, OUTLINE_LIMITS.nodes).map(step => {
    const entry = {
      key: normalizeKey(step.id, step.id),
      label: cleanInline(step.label, 120),
      kind: kindOfStep(step)
    };
    if (step.phaseId && phaseKeyById.has(step.phaseId)) entry.phase = phaseKeyById.get(step.phaseId);
    const children = (substepsByParent.get(step.id) || [])
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .slice(0, OUTLINE_LIMITS.substepsPerNode)
      .map(sub => cleanInline(sub.label, 110))
      .filter(Boolean);
    if (children.length) entry.substeps = children;
    return entry;
  });
  const keyOfStepId = new Map(steps.map(step => [step.id, normalizeKey(step.id, step.id)]));
  const edges = (doc.connections || [])
    .filter(connection => keyOfStepId.has(connection.sourceId) && keyOfStepId.has(connection.targetId))
    .slice(0, OUTLINE_LIMITS.edges)
    .map(connection => ({
      from: keyOfStepId.get(connection.sourceId),
      to: keyOfStepId.get(connection.targetId),
      label: cleanInline(connection.label, 80)
    }));

  const outline = {
    title: cleanInline(doc.title, 90) || "Untitled Diagram",
    diagramType: "process",
    nodes,
    edges
  };
  if (phases.length) outline.phases = phases;
  return outline;
}

/* --- Source-text preparation ------------------------------------------- */

/* Strip page furniture that repeats across an extracted document: page-break
   markers, classification banners, running headers/footers, bare page
   numbers. A 31-page PDF loses ~90 junk lines here — attention a small
   model badly needs back. */
export function cleanExtractedSourceText(rawText) {
  const text = String(rawText || "");
  const lines = text.split("\n");
  const pageMarker = /^---\s*(?:Page|Slide|Sheet:?)\s*.{0,40}---$/i;
  const pageCount = lines.filter(line => pageMarker.test(line.trim())).length;

  const frequency = new Map();
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || pageMarker.test(trimmed)) continue;
    if (trimmed.length < 3 || trimmed.length > 90) continue;
    frequency.set(trimmed, (frequency.get(trimmed) || 0) + 1);
  }
  const repeatThreshold = Math.max(3, Math.ceil((pageCount || 1) * 0.25));
  const furniture = new Set(
    [...frequency.entries()]
      .filter(([, count]) => count >= repeatThreshold)
      .map(([line]) => line)
  );

  const kept = [];
  let removed = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (pageMarker.test(trimmed)) { kept.push(""); continue; }
    if (furniture.has(trimmed)) { removed += 1; continue; }
    if (/^\d{1,4}$/.test(trimmed) && pageCount > 1) { removed += 1; continue; }
    kept.push(line);
  }
  const cleaned = kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return {
    text: cleaned,
    removedLines: removed,
    furniture: [...furniture].slice(0, 12)
  };
}

/* Split a long cleaned source into section chunks at paragraph boundaries.
   Chunks feed the condense pass; boundaries at blank lines keep steps whole. */
export function chunkSourceText(text, { targetChars = 16000, maxChunks = 14 } = {}) {
  const whole = String(text || "").trim();
  if (!whole) return [];
  if (whole.length <= targetChars * 1.25) return [{ index: 0, text: whole }];

  const paragraphs = whole.split(/\n\n+/);
  const chunks = [];
  let current = [];
  let currentLength = 0;
  const push = () => {
    if (!current.length) return;
    chunks.push({ index: chunks.length, text: current.join("\n\n") });
    current = [];
    currentLength = 0;
  };
  for (const paragraph of paragraphs) {
    if (paragraph.length > targetChars) {
      /* One giant paragraph: hard-split on line boundaries. */
      push();
      const paragraphLines = paragraph.split("\n");
      let piece = [];
      let pieceLength = 0;
      for (const line of paragraphLines) {
        if (pieceLength + line.length > targetChars && piece.length) {
          chunks.push({ index: chunks.length, text: piece.join("\n") });
          piece = [];
          pieceLength = 0;
        }
        piece.push(line);
        pieceLength += line.length + 1;
      }
      if (piece.length) chunks.push({ index: chunks.length, text: piece.join("\n") });
      continue;
    }
    if (currentLength + paragraph.length > targetChars && current.length) push();
    current.push(paragraph);
    currentLength += paragraph.length + 2;
  }
  push();

  /* Cap the pass count for pathological inputs by merging the tail. */
  while (chunks.length > maxChunks) {
    const tail = chunks.pop();
    chunks[chunks.length - 1].text += `\n\n${tail.text}`;
  }
  return chunks.map((chunk, index) => ({ index, text: chunk.text }));
}

/* Merge per-chunk condense notes into one ordered digest. Documents repeat
   step names between overview and detail sections; duplicates merge instead
   of stacking. */
export function mergeCondensedNotes(perChunkNotes) {
  const phases = [];
  const phaseSeen = new Set();
  const steps = [];
  const stepBySignature = new Map();
  const loops = [];
  const loopSeen = new Set();

  for (const notes of perChunkNotes) {
    if (!notes || typeof notes !== "object") continue;
    for (const phase of Array.isArray(notes.phases) ? notes.phases : []) {
      const title = cleanInline(phase, 80);
      const signature = title.toLowerCase();
      if (!title || phaseSeen.has(signature)) continue;
      phaseSeen.add(signature);
      phases.push(title);
    }
    for (const step of Array.isArray(notes.steps) ? notes.steps : []) {
      const name = cleanInline(step?.name, 100);
      if (!name) continue;
      const signature = name.toLowerCase();
      const entry = stepBySignature.get(signature);
      if (!entry) {
        const fresh = {
          name,
          phase: cleanInline(step?.phase, 80),
          actor: cleanInline(step?.actor, 60),
          kind: NODE_KINDS.includes(step?.kind) ? step.kind : "",
          substeps: [],
          decision: cleanInline(step?.decision, 120),
          outcomes: []
        };
        for (const sub of Array.isArray(step?.substeps) ? step.substeps : []) {
          const text = cleanInline(sub, 110);
          if (text && !fresh.substeps.some(existing => existing.toLowerCase() === text.toLowerCase())) {
            fresh.substeps.push(text);
          }
        }
        for (const outcome of Array.isArray(step?.outcomes) ? step.outcomes : []) {
          const text = cleanInline(outcome, 60);
          if (text && !fresh.outcomes.includes(text)) fresh.outcomes.push(text);
        }
        fresh.substeps = fresh.substeps.slice(0, 8);
        stepBySignature.set(signature, fresh);
        steps.push(fresh);
      } else {
        if (!entry.phase) entry.phase = cleanInline(step?.phase, 80);
        if (!entry.actor) entry.actor = cleanInline(step?.actor, 60);
        if (!entry.kind && NODE_KINDS.includes(step?.kind)) entry.kind = step.kind;
        if (!entry.decision) entry.decision = cleanInline(step?.decision, 120);
        for (const sub of Array.isArray(step?.substeps) ? step.substeps : []) {
          const text = cleanInline(sub, 110);
          if (text && entry.substeps.length < 8 &&
              !entry.substeps.some(existing => existing.toLowerCase() === text.toLowerCase())) {
            entry.substeps.push(text);
          }
        }
        for (const outcome of Array.isArray(step?.outcomes) ? step.outcomes : []) {
          const text = cleanInline(outcome, 60);
          if (text && entry.outcomes.length < 5 && !entry.outcomes.includes(text)) entry.outcomes.push(text);
        }
      }
    }
    for (const loop of Array.isArray(notes.loops) ? notes.loops : []) {
      const text = cleanInline(loop, 160);
      const signature = text.toLowerCase();
      if (!text || loopSeen.has(signature)) continue;
      loopSeen.add(signature);
      loops.push(text);
    }
  }
  return { phases, steps: steps.slice(0, 60), loops };
}
