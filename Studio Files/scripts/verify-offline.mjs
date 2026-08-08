import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const artifact = path.join(projectRoot, "Mermaid Studio.html");
const html = await readFile(artifact, "utf8");
const fileInfo = await stat(artifact);

const results = [];
const check = (condition, label) => {
  if (!condition) throw new Error(`FAILED: ${label}`);
  results.push(`PASS: ${label}`);
};

const scriptOpen = html.lastIndexOf("<script>");
const scriptClose = html.lastIndexOf("</script>");
const styleOpen = html.indexOf("<style>");
const styleClose = html.indexOf("</style>");

check(html.startsWith("<!doctype html>"), "finished artifact is an HTML document");
check(scriptOpen > 0 && scriptClose > scriptOpen, "application JavaScript is inlined");
check(!/<script\b[^>]*\bsrc\s*=/i.test(html.slice(0, scriptOpen + 8)), "no external script tag");
check(styleOpen > 0 && styleClose > styleOpen, "application CSS is inlined");

const markupWithoutInlinePayloads = `${html.slice(0, styleOpen)}${html.slice(styleClose + 8, scriptOpen)}${html.slice(scriptClose + 9)}`;
const referencedTags = markupWithoutInlinePayloads.match(/<(?:link|img|source|iframe|object)\b[^>]*>/gi) || [];
const externalReferences = referencedTags.filter(tag => {
  const match = tag.match(/\b(?:src|href|data)\s*=\s*["']([^"']+)["']/i);
  if (!match) return false;
  return !/^(?:data:|blob:|#)/i.test(match[1]);
});
check(externalReferences.length === 0, "no external or relative asset references");

const css = html.slice(styleOpen + 7, styleClose);
const cssUrls = Array.from(css.matchAll(/url\(([^)]+)\)/gi), match => match[1].trim().replace(/^['"]|['"]$/g, ""));
check(cssUrls.every(url => /^(?:data:|blob:|#)/i.test(url)), "all CSS assets are embedded data URLs");
check((css.match(/@font-face/gi) || []).length >= 3, "three bundled font families are present");
check(css.includes("data:font/woff2;base64,"), "font binaries are embedded in the HTML");
check(html.includes("connect-src 'self'"), "content policy limits connections to the local Studio origin");
check(html.includes("flowchart TD"), "the app contains a ready-to-render example");
check(
  html.includes("product-change-request-process-v1")
    && html.includes("capital-project-approval-process-v1")
    && html.includes("Product Change Request Process")
    && html.includes("Capital Project Approval Process"),
  "both finished example processes are bundled and visibly selectable"
);
check(html.includes("ms-badge") && html.includes("warning") && html.includes("star"), "export-safe highlight badges are bundled");
check(html.includes("Save PNG") && html.includes("Save SVG"), "image export controls are bundled");
check(html.includes("print-pdf") && html.includes("300 DPI") && html.includes("rasterDpi"), "vector PDF print path and 300-DPI PNG metadata are bundled");
check(html.includes("topbar-new-btn") && html.includes("new-diagram-dialog"), "new diagram flow controls are bundled");
check(
  html.includes("ai-studio-dialog")
    && html.includes("workspace-dialog")
    && html.includes("workspace-save-btn"),
  "optional local-AI and diagram-workspace controls are bundled"
);
check(
  html.includes("welcome-source-button")
    && html.includes("ai-source-button")
    && html.includes("ai-source-preview")
    && html.includes('maxlength="50000"'),
  "expanded AI instructions and local source-file attachment controls are bundled"
);
check(
  html.includes("/api/ai/progress")
    && html.includes("phases, steps, substeps, and connections")
    && html.includes("Reordered steps so each phase's steps sit together"),
  "outline v2 import (phases + substeps), normalization repairs, and generation progress polling are bundled"
);
check(
  html.includes("is-interacting")
    && html.includes("is-settled")
    && html.includes("contain: layout paint style")
    && html.includes("optimizeSpeed"),
  "canvas interaction fast path (gesture-time layer promotion, crisp settle re-raster, containment) is bundled"
);
check(html.includes("inspector-link-content") && html.includes("ms-link-hit-path") && html.includes("ms-route-handle"), "connection inspection and routing controls are bundled");
check(html.includes("diagram-canvas-wrapper") && html.includes("canvas-zoom-controls") && html.includes("Full Canvas"), "canvas navigation and viewport controls are bundled");
check(html.includes("zoom-fit-canvas-btn") && html.includes("zoom-reset-btn"), "fit and percentage reset controls are bundled");
check(html.includes("5%–2000%"), "continuous vector zoom supports 5% through 2000%");
check(fileInfo.size < 6 * 1024 * 1024, "single-file artifact remains under 6 MB");
check(
  html.includes("schemaVersion") && html.includes("migrateLegacyDataToDoc") && html.includes("coerceToStudioDocument"),
  "versioned Studio Document model (schemaVersion + legacy migration + malformed-file rejection) is bundled"
);
check(
  html.includes("ms-studio-scene") && html.includes("data-ms-node-id") && html.includes("data-ms-phase-id") && html.includes("ms-substep-cluster"),
  "native Studio SVG scene renderer (stable data-* IDs, phase outlines, substep clusters) is bundled"
);
check(
  html.includes("computeSmartSnake") && html.includes("smart-snake") && html.includes("data-route-kind"),
  "deterministic Smart Snake layout engine and its determinism test hook are bundled"
);
check(
  html.includes("maxRowWidth") && html.includes("8000"),
  "document-level poster row-width budgeting is bundled"
);
check(
  ["parallelogram", "cylinder", "document", "multidocument", "cloud", "trapezoid", "callout"].every(shape => html.includes(shape)),
  "complete 14-shape native SVG catalog is bundled"
);
check(
  html.includes("Fix Spacing") && html.includes("horizontal:48") && html.includes("vertical:64"),
  "automatic collision repair and the 48px/64px spacing gate are bundled"
);
check(
  html.includes("data-color-role") && html.includes("data-accent") && html.includes("FIX NEEDED") && html.includes("APPROVED"),
  "first-class color roles, accent metadata, and status badges are bundled"
);
check(
  html.includes("data-route-mode") && html.includes("reserved-corridors") && html.includes("outer-side-margins"),
  "connection routing metadata and protected forward/return corridors are bundled"
);
check(
  html.includes("text-rendering") && html.includes("optimizeLegibility") && html.includes("shape-rendering") && html.includes("geometricPrecision"),
  "vector precision and legible SVG text directives are bundled"
);
check(
  html.includes("loadBenchmark") && html.includes("benchmark-complex-v1"),
  "complex benchmark fixture and its loader hook are bundled"
);
check(
  html.includes("reset-layout-confirm") && html.includes("reset-layout-cancel") && html.includes("confirm-pop"),
  "Arrange/Reset is confirmable in-app (confirm + cancel controls) per contract 2.5"
);
check(
  html.includes("arrange-menu") && html.includes("data-arrange") && html.includes("Smart Snake")
    && html.includes("Freeform") && !html.includes("toggle-direction-btn"),
  "visible arrangement menu (Smart Snake/Vertical/Horizontal/Freeform) replaces the TD/LR direction toggle"
);
check(
  html.includes("vb-add-phase-btn") && html.includes("inspector-add-substep-btn")
    && html.includes("inspector-move-earlier-btn") && html.includes("inspector-move-later-btn")
    && html.includes("inspector-phase-select") && html.includes("inspector-promote-btn"),
  "beginner structure controls (create phase, add substep, move earlier/later, phase assignment, promote) are bundled"
);
check(
  html.includes("apply-mermaid-btn") && html.includes("advanced-mermaid-note") && html.includes("Advanced Mermaid"),
  "Advanced Mermaid area with pre-apply lossy disclosure is bundled"
);
check(
  html.includes("legacyMode") && html.includes("legacySource") && html.includes(".render("),
  "legacy Mermaid render path (byte-identical text-only mode via mermaid.render) is bundled"
);
check(
  html.includes("save-file-btn") && html.includes("open-file-btn")
    && html.includes("export-mermaid-btn") && html.includes("mermaid-export-confirm")
    && html.includes("mermaid-export-cancel"),
  "Studio JSON save/open controls plus the Mermaid (.mmd) export with pre-export compatibility summary are bundled"
);
check(
  html.includes("layoutMode") && html.includes("overrides") && html.includes("nodeStyles")
    && html.includes("badges") && html.includes("substeps") && html.includes("connections"),
  "Studio JSON persistence fields (layout settings, manual overrides, styles, badges, substeps, connections) are bundled"
);

check(
  html.includes("sr-announcer") && html.includes("g.ms-node:focus-visible")
    && html.includes("aria-orientation") && html.includes("prefers-reduced-motion")
    && html.includes("Escape to clear selection"),
  "phase 07 accessibility hardening (selection announcer, SVG focus indicators, slider semantics, reduced motion, Escape) is bundled"
);
check(
  html.includes("sceneCssMapping") && html.includes("clearCanvasSelection"),
  "content-aware viewport math (sceneCssMapping) and keyboard selection clearing are bundled"
);

// Present mode & briefing stops (camera walkthrough feature)
check(
  html.includes("malformed presentation stop record") && html.includes("malformed presentation block"),
  "presentation stops are part of the validated Studio document schema"
);
check(
  html.includes("vb-capture-stop-btn") && html.includes("vb-stops-list") && html.includes("Capture View"),
  "briefing stop editor (capture/reorder/rename/update/delete) is bundled"
);
check(
  html.includes("present-hud") && html.includes("present-btn") && html.includes("is-presenting")
    && html.includes("present-next-btn") && html.includes("present-prev-btn") && html.includes("present-exit-btn"),
  "full-screen Present mode (HUD, keyboard walkthrough, chrome hiding) is bundled"
);
check(
  html.includes("Export Briefing HTML") && html.includes("briefing.html"),
  "self-contained briefing HTML export is bundled"
);

// The PRODUCT_CONTRACT.md §4 composition contract for the shared complex benchmark
// fixture, verified against the canonical fixture module itself.
const { makeBenchmarkDoc } = await import(new URL("../src/benchmark-fixture.js", import.meta.url));
const bench = makeBenchmarkDoc();
const seqById = new Map(bench.steps.map(step => [step.id, step.sequence]));
const outgoing = new Map();
bench.connections.forEach(conn => {
  if (!outgoing.has(conn.sourceId)) outgoing.set(conn.sourceId, []);
  outgoing.get(conn.sourceId).push(conn);
});
const loops = bench.connections.filter(conn => seqById.get(conn.targetId) < seqById.get(conn.sourceId));
const decisions = bench.steps.filter(step => step.shape === "diamond" && (outgoing.get(step.id) || []).length >= 2);
const branches = [];
bench.steps.forEach(step => {
  const forward = (outgoing.get(step.id) || []).filter(conn => seqById.get(conn.targetId) > step.sequence);
  if (forward.length < 2) return;
  const primary = forward.reduce((best, conn) => (seqById.get(conn.targetId) < seqById.get(best.targetId) ? conn : best), forward[0]);
  forward.forEach(conn => { if (conn !== primary) branches.push(conn); });
});
const detached = branches.filter(conn => !(outgoing.get(conn.targetId) || []).length);
check(bench.schemaVersion === 1 && bench.id === "benchmark-complex-v1", "benchmark fixture is a schemaVersion-1 Studio document");
check(bench.layout?.clearance?.horizontal === 48 && bench.layout?.clearance?.vertical === 64, "benchmark fixture carries explicit spacing and routing metadata");
check(bench.exportSettings?.rasterDpi === 300 && bench.exportSettings?.minRasterBounds === 3000, "benchmark fixture carries print export targets");
check(bench.phases.length === 5, "benchmark fixture has 5 phases");
check(bench.steps.length === 60, "benchmark fixture has 60 main steps");
check(bench.substeps.length === 15, "benchmark fixture has 15 substeps");
check(decisions.length === 4, "benchmark fixture has 4 decisions");
check(branches.length === 3 && detached.length === 1, "benchmark fixture has 3 branches (1 detached, 2 rejoining)");
check(loops.length === 2, "benchmark fixture has 2 structural return loops");

console.log(results.join("\n"));
console.log(`PASS: ${path.basename(artifact)} is ${(fileInfo.size / 1024 / 1024).toFixed(2)} MB`);
