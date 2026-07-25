import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
    ".woff": "dataurl",
    ".woff2": "dataurl",
    ".ttf": "dataurl",
    ".svg": "dataurl"
  },
  logLevel: "info"
});

await build({
  entryPoints: [path.join(sourceDir, "fonts.css")],
  bundle: true,
  minify: true,
  outfile: path.join(tempDir, "fonts.css"),
  loader: {
    ".woff": "dataurl",
    ".woff2": "dataurl",
    ".ttf": "dataurl"
  },
  logLevel: "info"
});

const [template, fonts, css, js] = await Promise.all([
  readFile(path.join(sourceDir, "template.html"), "utf8"),
  readFile(path.join(tempDir, "fonts.css"), "utf8"),
  readFile(path.join(sourceDir, "styles.css"), "utf8"),
  readFile(path.join(tempDir, "app.js"), "utf8")
]);

const html = template
  .replace("/* __MERMAID_STUDIO_CSS__ */", () => `${fonts}\n${css}`)
  .replace("/* __MERMAID_STUDIO_JS__ */", () => js.replaceAll("</script", "<\\/script"));

const output = path.join(projectRoot, "Mermaid Studio.html");
await writeFile(output, html, "utf8");

const sizeMb = (Buffer.byteLength(html) / (1024 * 1024)).toFixed(2);
console.log(`Built ${output} (${sizeMb} MB)`);
