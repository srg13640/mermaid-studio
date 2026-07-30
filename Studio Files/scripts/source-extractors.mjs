import path from "node:path";
import { spawn } from "node:child_process";
import JSZip from "jszip";
import mammoth from "mammoth";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

export const MAX_SOURCE_FILE_BYTES = 30 * 1024 * 1024;
export const MAX_EXTRACTED_CHARACTERS = 180_000;
const MAX_ZIP_EXPANDED_BYTES = 150 * 1024 * 1024;

export const SOURCE_FILE_ACCEPT = [
  ".txt", ".md", ".markdown", ".csv", ".tsv", ".json", ".yaml", ".yml",
  ".html", ".htm", ".xml", ".rtf", ".doc", ".docx",
  ".pptx", ".pptm", ".ppsx", ".potx",
  ".xlsx", ".xlsm", ".xltx",
  ".pdf", ".odt", ".ods", ".odp"
].join(",");

const PLAIN_TEXT_EXTENSIONS = new Set([
  ".txt", ".md", ".markdown", ".csv", ".tsv", ".json", ".yaml", ".yml", ".xml"
]);
const HTML_EXTENSIONS = new Set([".html", ".htm"]);
const WORD_EXTENSIONS = new Set([".docx"]);
const POWERPOINT_EXTENSIONS = new Set([".pptx", ".pptm", ".ppsx", ".potx"]);
const EXCEL_EXTENSIONS = new Set([".xlsx", ".xlsm", ".xltx"]);
const ODF_EXTENSIONS = new Set([".odt", ".ods", ".odp"]);
const TEXTUTIL_EXTENSIONS = new Set([".doc", ".rtf"]);
const UNSUPPORTED_LEGACY = new Map([
  [".ppt", "Legacy PowerPoint .ppt files are not readable yet. Save or export the file as .pptx, then attach it again."],
  [".xls", "Legacy Excel .xls files are not readable yet. Save or export the file as .xlsx, then attach it again."],
  [".xlsb", "Binary Excel .xlsb files are not readable yet. Save or export the file as .xlsx, then attach it again."]
]);

function decodeXmlEntities(value) {
  return String(value || "")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function stripMarkup(value) {
  return decodeXmlEntities(
    String(value || "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<(?:br|hr)\b[^>]*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|li|tr|h[1-6]|text:p|text:h|table:table-row)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  );
}

function normalizeText(value) {
  return String(value || "")
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function naturalPathSort(left, right) {
  return left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
}

function xmlAttribute(fragment, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = String(fragment || "").match(new RegExp(`(?:^|\\s)${escaped}="([^"]*)"`, "i"));
  return match ? decodeXmlEntities(match[1]) : "";
}

function xmlTagValues(xml, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matcher = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "gi");
  return [...String(xml || "").matchAll(matcher)].map(match => stripMarkup(match[1])).filter(Boolean);
}

async function loadSafeZip(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  let expandedBytes = 0;
  for (const file of Object.values(zip.files)) {
    expandedBytes += Number(file?._data?.uncompressedSize || 0);
    if (expandedBytes > MAX_ZIP_EXPANDED_BYTES) {
      throw new Error("This compressed document expands beyond the 150 MB safety limit");
    }
  }
  return zip;
}

async function zipText(zip, fileName) {
  const file = zip.file(fileName);
  return file ? file.async("string") : "";
}

async function extractDocx(buffer) {
  await loadSafeZip(buffer);
  const result = await mammoth.extractRawText({ buffer });
  return {
    text: result.value,
    warnings: (result.messages || []).map(message => String(message.message || message)).slice(0, 8),
    kind: "Word document"
  };
}

async function extractPowerPoint(buffer) {
  const zip = await loadSafeZip(buffer);
  const slideFiles = Object.keys(zip.files)
    .filter(name => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort(naturalPathSort);
  if (!slideFiles.length) throw new Error("No readable slides were found in this PowerPoint file");

  const sections = [];
  for (let index = 0; index < slideFiles.length; index += 1) {
    const slideXml = await zipText(zip, slideFiles[index]);
    const slideText = xmlTagValues(slideXml, "a:t").join("\n");
    const slideNumber = Number(slideFiles[index].match(/slide(\d+)\.xml/i)?.[1] || index + 1);
    const notesXml = await zipText(zip, `ppt/notesSlides/notesSlide${slideNumber}.xml`);
    const noteLines = xmlTagValues(notesXml, "a:t")
      .filter(line => !/^(?:Click to edit|Second level|Third level|Fourth level|Fifth level)$/i.test(line));
    sections.push([
      `--- Slide ${slideNumber} ---`,
      slideText,
      noteLines.length ? `Speaker notes:\n${noteLines.join("\n")}` : ""
    ].filter(Boolean).join("\n"));
  }
  return { text: sections.join("\n\n"), warnings: [], kind: "PowerPoint presentation" };
}

function resolveWorkbookTarget(target) {
  const clean = String(target || "").replace(/^\/+/, "");
  if (clean.startsWith("xl/")) return path.posix.normalize(clean);
  return path.posix.normalize(path.posix.join("xl", clean));
}

async function extractExcel(buffer) {
  const zip = await loadSafeZip(buffer);
  const sharedXml = await zipText(zip, "xl/sharedStrings.xml");
  const sharedStrings = [...sharedXml.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/gi)]
    .map(match => xmlTagValues(match[1], "t").join(""));

  const relationsXml = await zipText(zip, "xl/_rels/workbook.xml.rels");
  const relationTargets = new Map(
    [...relationsXml.matchAll(/<Relationship\b([^>]*)\/?>/gi)]
      .map(match => [xmlAttribute(match[1], "Id"), resolveWorkbookTarget(xmlAttribute(match[1], "Target"))])
      .filter(([id, target]) => id && target)
  );
  const workbookXml = await zipText(zip, "xl/workbook.xml");
  let sheets = [...workbookXml.matchAll(/<sheet\b([^>]*)\/?>/gi)].map((match, index) => ({
    name: xmlAttribute(match[1], "name") || `Sheet ${index + 1}`,
    target: relationTargets.get(xmlAttribute(match[1], "r:id"))
  })).filter(sheet => sheet.target && zip.file(sheet.target));

  if (!sheets.length) {
    sheets = Object.keys(zip.files)
      .filter(name => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
      .sort(naturalPathSort)
      .map((target, index) => ({ name: `Sheet ${index + 1}`, target }));
  }
  if (!sheets.length) throw new Error("No readable worksheets were found in this Excel file");

  const sections = [];
  for (const sheet of sheets) {
    const xml = await zipText(zip, sheet.target);
    const rows = [];
    for (const rowMatch of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)) {
      const cells = [];
      for (const cellMatch of rowMatch[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/gi)) {
        const attributes = cellMatch[1];
        const cellXml = cellMatch[2];
        const reference = xmlAttribute(attributes, "r") || `Cell ${cells.length + 1}`;
        const type = xmlAttribute(attributes, "t");
        let value = "";
        if (type === "inlineStr") {
          value = xmlTagValues(cellXml, "t").join("");
        } else {
          value = xmlTagValues(cellXml, "v")[0] || "";
          if (type === "s" && Number.isInteger(Number(value))) {
            value = sharedStrings[Number(value)] ?? value;
          }
        }
        if (value !== "") cells.push(`${reference}: ${value}`);
      }
      if (cells.length) rows.push(cells.join(" | "));
    }
    sections.push(`--- Sheet: ${sheet.name} ---\n${rows.join("\n") || "(No populated cells)"}`);
  }
  return { text: sections.join("\n\n"), warnings: [], kind: "Excel workbook" };
}

async function extractPdf(buffer) {
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: pdfjs.VerbosityLevel.ERRORS
  });
  const document = await task.promise;
  const sections = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      let pageText = "";
      for (const item of content.items || []) {
        if (!("str" in item)) continue;
        pageText += item.str;
        pageText += item.hasEOL ? "\n" : " ";
      }
      sections.push(`--- Page ${pageNumber} ---\n${pageText.trim()}`);
      page.cleanup();
      if (sections.join("\n").length > MAX_EXTRACTED_CHARACTERS * 1.1) break;
    }
  } finally {
    document.cleanup?.();
    await task.destroy();
  }
  return { text: sections.join("\n\n"), warnings: [], kind: "PDF document" };
}

async function extractOdf(buffer, extension) {
  const zip = await loadSafeZip(buffer);
  const content = await zipText(zip, "content.xml");
  if (!content) throw new Error("No readable content.xml was found in this OpenDocument file");
  const kind = extension === ".odp"
    ? "OpenDocument presentation"
    : extension === ".ods"
      ? "OpenDocument spreadsheet"
      : "OpenDocument text";
  return { text: stripMarkup(content), warnings: [], kind };
}

async function extractWithTextutil(buffer, extension) {
  return new Promise((resolve, reject) => {
    const child = spawn("/usr/bin/textutil", ["-convert", "txt", "-stdin", "-stdout"], {
      stdio: ["pipe", "pipe", "pipe"]
    });
    const stdout = [];
    const stderr = [];
    let settled = false;
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      if (!settled) reject(new Error("Document extraction exceeded the 30-second safety limit"));
      settled = true;
    }, 30_000);
    child.stdout.on("data", chunk => stdout.push(chunk));
    child.stderr.on("data", chunk => stderr.push(chunk));
    child.on("error", error => {
      clearTimeout(timer);
      if (!settled) reject(error);
      settled = true;
    });
    child.on("close", code => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (code !== 0) {
        reject(new Error(Buffer.concat(stderr).toString("utf8").trim() || `textutil exited with status ${code}`));
        return;
      }
      resolve({
        text: Buffer.concat(stdout).toString("utf8"),
        warnings: [],
        kind: extension === ".doc" ? "Word document" : "Rich Text document"
      });
    });
    child.stdin.end(buffer);
  });
}

function decodedUpload(dataBase64) {
  const encoded = String(dataBase64 || "").replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  if (!encoded) throw new Error("The attached file was empty");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new Error("The attached file was not valid base64 data");
  const buffer = Buffer.from(encoded, "base64");
  if (!buffer.length) throw new Error("The attached file was empty");
  if (buffer.length > MAX_SOURCE_FILE_BYTES) throw new Error("Source files are limited to 30 MB");
  return buffer;
}

export async function extractSourceDocument({ name, mimeType, dataBase64 } = {}) {
  const safeName = path.basename(String(name || "source")).replace(/[\u0000-\u001f]/g, "").slice(0, 220);
  const extension = path.extname(safeName).toLowerCase();
  if (UNSUPPORTED_LEGACY.has(extension)) throw new Error(UNSUPPORTED_LEGACY.get(extension));
  if (!SOURCE_FILE_ACCEPT.split(",").includes(extension)) {
    throw new Error(`Unsupported file type "${extension || "unknown"}". Attach a text, Word, PowerPoint, Excel, PDF, or OpenDocument file.`);
  }

  const buffer = decodedUpload(dataBase64);
  let result;
  if (PLAIN_TEXT_EXTENSIONS.has(extension)) {
    result = { text: buffer.toString("utf8"), warnings: [], kind: "Text document" };
  } else if (HTML_EXTENSIONS.has(extension)) {
    result = { text: stripMarkup(buffer.toString("utf8")), warnings: [], kind: "HTML document" };
  } else if (WORD_EXTENSIONS.has(extension)) {
    result = await extractDocx(buffer);
  } else if (POWERPOINT_EXTENSIONS.has(extension)) {
    result = await extractPowerPoint(buffer);
  } else if (EXCEL_EXTENSIONS.has(extension)) {
    result = await extractExcel(buffer);
  } else if (extension === ".pdf") {
    result = await extractPdf(buffer);
  } else if (ODF_EXTENSIONS.has(extension)) {
    result = await extractOdf(buffer, extension);
  } else if (TEXTUTIL_EXTENSIONS.has(extension)) {
    result = await extractWithTextutil(buffer, extension);
  } else {
    throw new Error(`No extractor is available for ${extension}`);
  }

  const completeText = normalizeText(result.text);
  if (!completeText) {
    throw new Error("No readable text was found. Scanned/image-only documents need OCR before attaching.");
  }
  const truncated = completeText.length > MAX_EXTRACTED_CHARACTERS;
  const text = truncated ? completeText.slice(0, MAX_EXTRACTED_CHARACTERS) : completeText;
  const warnings = [...(result.warnings || [])];
  if (truncated) warnings.push(`Text was limited to the first ${MAX_EXTRACTED_CHARACTERS.toLocaleString()} characters.`);
  return {
    name: safeName,
    mimeType: String(mimeType || "application/octet-stream").slice(0, 120),
    extension,
    kind: result.kind,
    bytes: buffer.length,
    characters: text.length,
    truncated,
    text,
    warnings
  };
}
