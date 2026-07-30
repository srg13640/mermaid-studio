// Regenerates test-fixtures/benchmark-complex.json from the canonical fixture module
// (src/benchmark-fixture.js). The JSON file is a convenience copy for tooling and for
// loading through the app's normal "Open file" flow; the module is the source of truth.
//   node scripts/emit-benchmark-fixture.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeBenchmarkDoc } from "../src/benchmark-fixture.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(projectRoot, "test-fixtures");
await mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, "benchmark-complex.json");
await writeFile(outFile, `${JSON.stringify(makeBenchmarkDoc(), null, 2)}\n`, "utf8");
console.log(`Wrote ${outFile}`);
