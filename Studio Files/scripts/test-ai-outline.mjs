/* Deterministic tests for the AI outline pipeline — no Ollama required.
   Covers the shared core (normalization, cleanup, chunking, note merging)
   and the full studio-server generation flow against a scripted stub model
   server standing in for Ollama.

   Run: npm run test:ai   (or: node scripts/test-ai-outline.mjs) */

import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizeOutline,
  outlineFromStudioDocument,
  cleanExtractedSourceText,
  chunkSourceText,
  mergeCondensedNotes,
  OUTLINE_LIMITS
} from "../src/ai-outline-core.js";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;
function check(title, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`  ✓ ${title}`);
    })
    .catch(error => {
      console.error(`  ✗ ${title}`);
      console.error(`    ${error.message}`);
      process.exitCode = 1;
    });
}

/* ---------------------------------------------------------------- */
console.log("cleanExtractedSourceText");

await check("strips repeated banners, running headers, and page numbers", () => {
  const pages = [];
  for (let page = 1; page <= 8; page += 1) {
    pages.push([
      `--- Page ${page} ---`,
      "UNCLASSIFIED",
      "Force Design Update (FDU) Writer's Guide",
      `${page}`,
      `Step ${page}: The FMP develops the packet on page ${page}.`,
      "UNCLASSIFIED"
    ].join("\n"));
  }
  const { text, removedLines } = cleanExtractedSourceText(pages.join("\n\n"));
  assert.ok(!text.includes("UNCLASSIFIED"), "banner should be removed");
  assert.ok(!text.includes("Writer's Guide"), "running header should be removed");
  assert.ok(!text.includes("--- Page 3 ---"), "page markers should be removed");
  assert.ok(text.includes("Step 5: The FMP develops the packet on page 5."), "content must survive");
  assert.ok(removedLines >= 24, `expected ≥24 removed lines, got ${removedLines}`);
});

await check("leaves ordinary prose untouched", () => {
  const prose = "Capture the request.\n\nReview the request for completeness.\n\nApprove it.";
  const { text, removedLines } = cleanExtractedSourceText(prose);
  assert.equal(text, prose);
  assert.equal(removedLines, 0);
});

/* ---------------------------------------------------------------- */
console.log("chunkSourceText");

await check("short text stays a single chunk", () => {
  const chunks = chunkSourceText("A short process description.", { targetChars: 16000 });
  assert.equal(chunks.length, 1);
});

await check("long text splits at paragraph boundaries and covers everything", () => {
  const paragraphs = Array.from({ length: 120 }, (_, index) =>
    `Paragraph ${index + 1}. ${"The step is described in detail here. ".repeat(12)}`);
  const source = paragraphs.join("\n\n");
  const chunks = chunkSourceText(source, { targetChars: 8000 });
  assert.ok(chunks.length > 3, `expected several chunks, got ${chunks.length}`);
  for (const chunk of chunks) {
    assert.ok(chunk.text.length <= 8000 * 1.3, "chunk stays near the target size");
    assert.ok(chunk.text.startsWith("Paragraph"), "chunks start on paragraph boundaries");
  }
  const rejoined = chunks.map(chunk => chunk.text).join("\n\n");
  for (const marker of ["Paragraph 1.", "Paragraph 60.", "Paragraph 120."]) {
    assert.ok(rejoined.includes(marker), `${marker} must be covered`);
  }
});

await check("chunk count is capped by merging the tail", () => {
  const source = Array.from({ length: 400 }, (_, index) => `P${index} ${"x ".repeat(400)}`).join("\n\n");
  const chunks = chunkSourceText(source, { targetChars: 1000, maxChunks: 6 });
  assert.ok(chunks.length <= 6, `expected ≤6 chunks, got ${chunks.length}`);
});

/* ---------------------------------------------------------------- */
console.log("normalizeOutline (v2)");

await check("happy path keeps phases, substeps, and reports stats", () => {
  const { outline, warnings, stats } = normalizeOutline({
    title: "FDU Process",
    diagramType: "process",
    phases: [
      { key: "development", title: "Development (FMP)" },
      { key: "staffing", title: "Staffing (CAC FDD)" }
    ],
    nodes: [
      { key: "identify_gap", label: "Identify capability gap", kind: "start", phase: "development", substeps: ["Compare CRCs to programmed force"] },
      { key: "develop_packet", label: "Develop FDU packet", kind: "process", phase: "development", substeps: ["Draft ODACP", "Build URS"] },
      { key: "info_brief", label: "FDU Information Brief", kind: "decision", phase: "staffing" },
      { key: "field_staffing", label: "Worldwide field staffing", kind: "process", phase: "staffing" }
    ],
    edges: [
      { from: "identify_gap", to: "develop_packet", label: "" },
      { from: "develop_packet", to: "info_brief", label: "" },
      { from: "info_brief", to: "field_staffing", label: "Sufficiently developed" },
      { from: "info_brief", to: "develop_packet", label: "Returned for development" }
    ]
  });
  assert.equal(outline.phases.length, 2);
  assert.equal(outline.nodes.length, 4);
  assert.equal(stats.substeps, 3);
  assert.equal(stats.loops, 1, "the return edge counts as a loop");
  assert.equal(warnings.length, 0, `expected no warnings, got: ${warnings.join(" | ")}`);
});

await check("v1 flat outlines still normalize (no phases key added)", () => {
  const { outline } = normalizeOutline({
    title: "Flat",
    diagramType: "process",
    nodes: [
      { key: "a", label: "Start", kind: "start" },
      { key: "b", label: "End", kind: "end" }
    ],
    edges: [{ from: "a", to: "b", label: "" }]
  });
  assert.ok(!("phases" in outline));
  assert.equal(outline.nodes.length, 2);
});

await check("repairs edge typos, drops unknown references and self-loops", () => {
  const { outline, warnings } = normalizeOutline({
    title: "Repairs",
    diagramType: "process",
    nodes: [
      { key: "collect_inputs", label: "Collect inputs", kind: "start" },
      { key: "review_board", label: "Review board", kind: "process" }
    ],
    edges: [
      { from: "collect_inputs", to: "reviw_board", label: "" },
      { from: "review_board", to: "review_board", label: "" },
      { from: "nowhere_real", to: "collect_inputs", label: "" }
    ]
  });
  assert.equal(outline.edges.length, 1, "typo edge kept, self-loop and unknown dropped");
  assert.deepEqual(outline.edges[0], { from: "collect_inputs", to: "review_board", label: "" });
  assert.ok(warnings.some(warning => warning.includes("typo")));
  assert.ok(warnings.some(warning => warning.includes("self-loop")));
});

await check("auto-declares phases nodes reference but the phase list omits", () => {
  const { outline, warnings } = normalizeOutline({
    title: "Auto phases",
    diagramType: "process",
    nodes: [
      { key: "a", label: "One", kind: "process", phase: "Development" },
      { key: "b", label: "Two", kind: "process", phase: "Development" },
      { key: "c", label: "Three", kind: "process", phase: "Implementation" }
    ],
    edges: [
      { from: "a", to: "b", label: "" },
      { from: "b", to: "c", label: "" }
    ]
  });
  assert.equal(outline.phases.length, 2);
  assert.deepEqual(outline.phases.map(phase => phase.title), ["Development", "Implementation"]);
  assert.ok(warnings.some(warning => warning.includes("phase")));
});

await check("reorders interleaved phase members and says so", () => {
  const { outline, warnings } = normalizeOutline({
    title: "Contiguity",
    diagramType: "process",
    phases: [
      { key: "p1", title: "Phase 1" },
      { key: "p2", title: "Phase 2" }
    ],
    nodes: [
      { key: "a", label: "A", kind: "process", phase: "p1" },
      { key: "b", label: "B", kind: "process", phase: "p2" },
      { key: "c", label: "C", kind: "process", phase: "p1" },
      { key: "d", label: "D", kind: "process", phase: "p2" }
    ],
    edges: [{ from: "a", to: "b", label: "" }]
  });
  assert.deepEqual(outline.nodes.map(node => node.key), ["a", "c", "b", "d"]);
  assert.ok(warnings.some(warning => warning.includes("Reordered")));
});

await check("caps substeps per node and in total", () => {
  const nodes = Array.from({ length: 12 }, (_, index) => ({
    key: `n${index}`,
    label: `Node ${index}`,
    kind: "process",
    substeps: Array.from({ length: 12 }, (_, sub) => `Sub ${index}.${sub}`)
  }));
  const { outline, stats } = normalizeOutline({ title: "Caps", diagramType: "process", nodes, edges: [] });
  for (const node of outline.nodes) {
    assert.ok((node.substeps?.length || 0) <= OUTLINE_LIMITS.substepsPerNode);
  }
  assert.ok(stats.substeps <= OUTLINE_LIMITS.substepsTotal);
});

await check("warns about unlabeled decision fans and keeps them intact", () => {
  const { outline, warnings } = normalizeOutline({
    title: "Decision",
    diagramType: "process",
    nodes: [
      { key: "q", label: "Approved?", kind: "decision" },
      { key: "yes", label: "Proceed", kind: "process" },
      { key: "no", label: "Rework", kind: "process" }
    ],
    edges: [
      { from: "q", to: "yes", label: "" },
      { from: "q", to: "no", label: "" }
    ]
  });
  assert.equal(outline.edges.length, 2);
  assert.ok(warnings.some(warning => warning.includes("no outcome labels")));
});

await check("throws when fewer than two usable nodes remain", () => {
  assert.throws(() => normalizeOutline({ title: "x", nodes: [{ key: "only", label: "One", kind: "process" }], edges: [] }));
});

/* ---------------------------------------------------------------- */
console.log("mergeCondensedNotes");

await check("merges duplicate steps and unions their detail", () => {
  const merged = mergeCondensedNotes([
    {
      phases: ["Development"],
      steps: [
        { name: "FDU Information Brief", phase: "", substeps: ["Review packet"], decision: "", outcomes: [] }
      ],
      loops: ["Packet returns to FMP when incomplete"]
    },
    {
      phases: ["Development", "Staffing"],
      steps: [
        { name: "FDU information brief", phase: "Staffing", actor: "CAC FDD", substeps: ["Set ground rules"], decision: "Sufficiently developed for WFS?", outcomes: ["Yes", "No"] }
      ],
      loops: ["Packet returns to FMP when incomplete"]
    }
  ]);
  assert.deepEqual(merged.phases, ["Development", "Staffing"]);
  assert.equal(merged.steps.length, 1, "case-insensitive duplicate step names merge");
  assert.equal(merged.steps[0].phase, "Staffing");
  assert.equal(merged.steps[0].actor, "CAC FDD");
  assert.deepEqual(merged.steps[0].substeps, ["Review packet", "Set ground rules"]);
  assert.equal(merged.steps[0].decision, "Sufficiently developed for WFS?");
  assert.equal(merged.loops.length, 1, "duplicate loops dedupe");
});

/* ---------------------------------------------------------------- */
console.log("outlineFromStudioDocument");

await check("round-trips a document with phases and substeps into outline form", () => {
  const doc = {
    title: "Round Trip",
    phases: [
      { id: "ph_1", title: "Alpha", sequence: 1 },
      { id: "ph_2", title: "Beta", sequence: 2 }
    ],
    steps: [
      { id: "nd_1", label: "Start here", shape: "stadium", sequence: 1, phaseId: "ph_1" },
      { id: "nd_2", label: "Decide", shape: "diamond", sequence: 2, phaseId: "ph_1" },
      { id: "nd_3", label: "Finish", shape: "stadium", sequence: 3, phaseId: "ph_2" }
    ],
    substeps: [
      { id: "nd_4", parentId: "nd_2", label: "Check inputs", shape: "rectangle", order: 1 }
    ],
    connections: [
      { id: "cn_1", sourceId: "nd_1", targetId: "nd_2", label: "" },
      { id: "cn_2", sourceId: "nd_2", targetId: "nd_3", label: "Yes" },
      { id: "cn_3", sourceId: "nd_2", targetId: "nd_1", label: "No" }
    ]
  };
  const outline = outlineFromStudioDocument(doc);
  assert.equal(outline.phases.length, 2);
  assert.deepEqual(outline.nodes.map(node => node.kind), ["start", "decision", "end"]);
  assert.deepEqual(outline.nodes[1].substeps, ["Check inputs"]);
  assert.equal(outline.edges.length, 3);
  /* The projection must itself be a valid model outline. */
  const { outline: renormalized, warnings } = normalizeOutline(outline);
  assert.equal(renormalized.nodes.length, 3);
  assert.equal(warnings.length, 0, `round-trip should be warning-free, got: ${warnings.join(" | ")}`);
});

/* ---------------------------------------------------------------- */
console.log("studio-server generation flow (stub model server)");

/* A scripted stand-in for Ollama: answers /api/tags and /api/generate, and
   records every generate request it received. The first assembly reply is
   deliberately invalid JSON to prove the corrective retry works. */
function startStubOllama() {
  const seen = [];
  let assemblyAttempts = 0;
  const condenseReply = index => JSON.stringify({
    phases: ["Development", "Staffing"],
    steps: [
      {
        name: `Step ${index + 1} from section`,
        phase: index === 0 ? "Development" : "Staffing",
        actor: "FMP",
        kind: "process",
        substeps: [`Detail ${index + 1}a`, `Detail ${index + 1}b`],
        decision: "",
        outcomes: []
      }
    ],
    loops: index === 0 ? ["Packet returns to the FMP when incomplete"] : []
  });
  const outlineReply = JSON.stringify({
    title: "Stubbed Process",
    diagramType: "process",
    phases: [
      { key: "development", title: "Development" },
      { key: "staffing", title: "Staffing" }
    ],
    nodes: [
      { key: "start", label: "Identify gap", kind: "start", phase: "development", substeps: ["Detail 1a"] },
      { key: "brief", label: "Information brief", kind: "decision", phase: "staffing" },
      { key: "wfs", label: "Field staffing", kind: "process", phase: "staffing" }
    ],
    edges: [
      { from: "start", to: "brief", label: "" },
      { from: "brief", to: "wfs", label: "Approved" },
      { from: "brief", to: "start", label: "Returned" }
    ]
  });
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", chunk => { body += chunk; });
    request.on("end", () => {
      if (request.url === "/api/tags") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ models: [{ name: "stub-model" }] }));
        return;
      }
      if (request.url === "/api/generate") {
        const parsed = JSON.parse(body);
        seen.push(parsed);
        const isCondense = parsed.format?.properties?.steps && !parsed.format?.properties?.nodes;
        let reply;
        if (isCondense) {
          const match = parsed.prompt.match(/SECTION (\d+) of/);
          reply = condenseReply(match ? Number(match[1]) - 1 : 0);
        } else {
          assemblyAttempts += 1;
          reply = assemblyAttempts === 1 ? "```json\n{ definitely not json" : outlineReply;
        }
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({
          response: reply,
          prompt_eval_count: 100,
          eval_count: 50,
          total_duration: 5e8,
          load_duration: 1e8
        }));
        return;
      }
      response.writeHead(404);
      response.end();
    });
  });
  return new Promise(resolve => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, seen }));
  });
}

async function waitForServer(port, tries = 40) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error("studio-server did not come up");
}

await check("long source triggers condense passes, retry, and a normalized outline", async () => {
  const stub = await startStubOllama();
  const studioPort = 4381;
  const child = spawn(process.execPath, [path.join(SCRIPT_DIR, "studio-server.mjs")], {
    env: {
      ...process.env,
      MERMAID_STUDIO_PORT: String(studioPort),
      MERMAID_STUDIO_NO_OPEN: "1",
      MERMAID_STUDIO_OLLAMA_URL: `http://127.0.0.1:${stub.port}`,
      MERMAID_STUDIO_MODEL: "stub-model"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let childLog = "";
  child.stdout.on("data", chunk => { childLog += chunk; });
  child.stderr.on("data", chunk => { childLog += chunk; });
  try {
    await waitForServer(studioPort);

    /* A source comfortably above the single-shot limit → multi-pass. */
    const longSource = Array.from({ length: 260 }, (_, index) =>
      `Paragraph ${index + 1}. ${"This section describes one part of the process in detail. ".repeat(3)}`).join("\n\n");
    assert.ok(longSource.length > 20000);

    const response = await fetch(`http://127.0.0.1:${studioPort}/api/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Map the process with phases and substeps.",
        sourceDocument: { name: "big-guide.pdf", kind: "PDF document", text: longSource }
      }),
      signal: AbortSignal.timeout(30000)
    });
    const result = await response.json();
    assert.equal(result.ok, true, `generation failed: ${result.error} — server log: ${childLog.slice(0, 400)}`);

    const condenseCalls = stub.seen.filter(call => call.format?.properties?.steps && !call.format?.properties?.nodes);
    const assemblyCalls = stub.seen.filter(call => call.format?.properties?.nodes);
    assert.ok(condenseCalls.length >= 2, `expected ≥2 condense calls, got ${condenseCalls.length}`);
    assert.equal(assemblyCalls.length, 2, "invalid first assembly must trigger exactly one retry");
    assert.ok(assemblyCalls[1].prompt.includes("not valid JSON"), "retry prompt carries the parse error");
    assert.ok(assemblyCalls[0].prompt.includes("STEPS (in document order)"), "assembly consumes condensed notes");
    assert.ok(assemblyCalls[0].prompt.includes("RETURN/REWORK PATHS"), "assembly sees recorded loops");

    assert.equal(result.outline.title, "Stubbed Process");
    assert.equal(result.outline.phases.length, 2);
    assert.equal(result.outline.nodes.length, 3);
    assert.equal(result.stats.loops, 1, "the Returned edge is a loop");
    assert.ok(result.sections >= 2);
    assert.ok(result.warnings.some(warning => warning.includes("retry")), "retry surfaced as a warning");

    const progress = await (await fetch(`http://127.0.0.1:${studioPort}/api/ai/progress`)).json();
    assert.equal(progress.progress.done, true);
    assert.equal(progress.progress.stage, "done");
  } finally {
    child.kill("SIGTERM");
    stub.server.close();
  }
});

await check("short source stays single-shot with the full text inline", async () => {
  const stub = await startStubOllama();
  const studioPort = 4382;
  const child = spawn(process.execPath, [path.join(SCRIPT_DIR, "studio-server.mjs")], {
    env: {
      ...process.env,
      MERMAID_STUDIO_PORT: String(studioPort),
      MERMAID_STUDIO_NO_OPEN: "1",
      MERMAID_STUDIO_OLLAMA_URL: `http://127.0.0.1:${stub.port}`,
      MERMAID_STUDIO_MODEL: "stub-model"
    },
    stdio: ["ignore", "ignore", "ignore"]
  });
  try {
    await waitForServer(studioPort);
    const response = await fetch(`http://127.0.0.1:${studioPort}/api/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Map this workflow.",
        sourceDocument: { name: "notes.txt", kind: "Text document", text: "Capture the request.\n\nReview it.\n\nApprove it." }
      }),
      signal: AbortSignal.timeout(30000)
    });
    const result = await response.json();
    assert.equal(result.ok, true, `generation failed: ${result.error}`);
    const condenseCalls = stub.seen.filter(call => call.format?.properties?.steps && !call.format?.properties?.nodes);
    const assemblyCalls = stub.seen.filter(call => call.format?.properties?.nodes);
    assert.equal(condenseCalls.length, 0, "short sources skip the condense pass");
    assert.ok(assemblyCalls[0].prompt.includes("BEGIN ATTACHED SOURCE"), "full text goes inline");
    assert.equal(result.sections, 1);
  } finally {
    child.kill("SIGTERM");
    stub.server.close();
  }
});

console.log(`\n${passed} checks passed${process.exitCode ? " — WITH FAILURES" : ""}.`);
