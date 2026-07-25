// Lite single-file bundler.
//
// Difference from the full Mermaid Studio build (../scripts/build.mjs):
//   * No Mermaid, no CodeMirror  -> app.js no longer imports them (~3.5 MB gone)
//   * No font bundling step       -> system font stack instead (~0.7 MB gone)
// The result is one self-contained .html with inlined JS + CSS and nothing else.
//
// esbuild is resolved from the parent project's node_modules (Node walks up the
// directory tree), so this folder needs no install of its own.
import { build, transform } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const tempDir = path.join(projectRoot, ".build");
const sourceDir = path.join(projectRoot, "src");

await mkdir(tempDir, { recursive: true });

await build({
  entryPoints: [path.join(sourceDir, "app.js")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["safari16", "chrome110", "firefox110"],
  outfile: path.join(tempDir, "app.js"),
  loader: {
    ".svg": "dataurl"
  },
  logLevel: "info"
});

const [template, cssRaw, js] = await Promise.all([
  readFile(path.join(sourceDir, "template.html"), "utf8"),
  readFile(path.join(sourceDir, "styles.css"), "utf8"),
  readFile(path.join(tempDir, "app.js"), "utf8")
]);

const css = (await transform(cssRaw, { loader: "css", minify: true })).code;

const html = template
  .replace("/* __MERMAID_STUDIO_CSS__ */", () => css)
  .replace("/* __MERMAID_STUDIO_JS__ */", () => js.replaceAll("</script", "<\\/script"));

const output = path.join(projectRoot, "Mermaid Studio (Lite).html");
await writeFile(output, html, "utf8");

const bytes = Buffer.byteLength(html);
const sizeKb = (bytes / 1024).toFixed(0);
console.log(`Built ${output}`);
console.log(`  ${bytes.toLocaleString()} bytes  (${sizeKb} KB)`);
