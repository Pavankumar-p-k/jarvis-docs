// Throwaway generator for on-device preview test files (docx/xlsx/pptx/md/csv).
// Run: node scripts/gen-test-files.mjs  -> writes scripts/_testfiles/
import JSZip from "jszip";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "_testfiles");
await mkdir(out, { recursive: true });

const CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
const REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const X = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const xml = (s) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${s}`;

// ---------------------------------------------------------------- docx
async function makeDocx() {
  const z = new JSZip();
  z.file("[Content_Types].xml", xml(
    `<Types xmlns="${CT_NS}">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`));
  z.folder("_rels").file(".rels", xml(
    `<Relationships xmlns="${REL_NS}">` +
    `<Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`));
  const para = (t, bold) => `<w:p><w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
  z.folder("word").file("document.xml", xml(
    `<w:document xmlns:w="${W}"><w:body>` +
    `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>ShowAt Offline Preview Test</w:t></w:r></w:p>` +
    para("This DOCX was generated locally and previewed fully on-device.", false) +
    para("Bold line: the quick brown fox jumps over the lazy dog.", true) +
    para("• bullet-style line one\n• line two with numbers 12345", false) +
    `<w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr>` +
    `</w:body></w:document>`));
  return z.generateAsync({ type: "nodebuffer" });
}

// ---------------------------------------------------------------- xlsx
async function makeXlsx() {
  const z = new JSZip();
  z.file("[Content_Types].xml", xml(
    `<Types xmlns="${CT_NS}">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `</Types>`));
  z.folder("_rels").file(".rels", xml(
    `<Relationships xmlns="${REL_NS}">` +
    `<Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`));
  const xl = z.folder("xl");
  xl.file("workbook.xml", xml(
    `<workbook xmlns="${X}" xmlns:r="${R}"><sheets>` +
    `<sheet name="Inventory" sheetId="1" r:id="rId1"/>` +
    `</sheets></workbook>`));
  xl.folder("_rels").file("workbook.xml.rels", xml(
    `<Relationships xmlns="${REL_NS}">` +
    `<Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/>` +
    `</Relationships>`));
  const str = (r, c, v) => `<c r="${c}${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
  const num = (r, c, v) => `<c r="${c}${r}"><v>${v}</v></c>`;
  const rows = [
    `<row r="1">${str(1, "A", "Item")}${str(1, "B", "Qty")}${str(1, "C", "Price")}</row>`,
    `<row r="2">${str(2, "A", "Notebook")}${num(2, "B", 12)}${num(2, "C", 49.5)}</row>`,
    `<row r="3">${str(3, "A", "Pen")}${num(3, "B", 40)}${num(3, "C", 12.75)}</row>`,
    `<row r="4">${str(4, "A", "Backpack")}${num(4, "B", 3)}${num(4, "C", 899)}</row>`,
    `<row r="5">${str(5, "A", "Total")}${num(5, "B", 55)}${num(5, "C", 961.25)}</row>`,
  ].join("");
  xl.folder("worksheets").file("sheet1.xml", xml(
    `<worksheet xmlns="${X}"><sheetData>${rows}</sheetData></worksheet>`));
  return z.generateAsync({ type: "nodebuffer" });
}

// ---------------------------------------------------------------- pptx
async function makePptx() {
  const z = new JSZip();
  z.file("[Content_Types].xml", xml(
    `<Types xmlns="${CT_NS}">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
    `<Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>` +
    `<Override PartName="/ppt/slides/slide2.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>` +
    `</Types>`));
  z.folder("_rels").file(".rels", xml(
    `<Relationships xmlns="${REL_NS}">` +
    `<Relationship Id="rId1" Type="${R}/officeDocument" Target="ppt/presentation.xml"/>` +
    `</Relationships>`));
  const ppt = z.folder("ppt");
  ppt.file("presentation.xml", xml(
    `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="${R}">` +
    `<p:sldIdLst>` +
    `<p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/>` +
    `</p:sldIdLst></p:presentation>`));
  ppt.folder("_rels").file("presentation.xml.rels", xml(
    `<Relationships xmlns="${REL_NS}">` +
    `<Relationship Id="rId1" Type="${R}/slide" Target="slides/slide1.xml"/>` +
    `<Relationship Id="rId2" Type="${R}/slide" Target="slides/slide2.xml"/>` +
    `</Relationships>`));
  const sp = (name, text, x, y) =>
    `<p:sp><p:nvSpPr><p:cNvPr id="2" name="${name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:off x="${x}" y="${y}"/><a:ext cx="8000000" cy="1200000"/></a:xfrm></p:spPr>` +
    `<p:txBody><a:bodyPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/><a:lstStyle xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/>` +
    `<a:p xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;
  const P = "http://schemas.openxmlformats.org/presentationml/2006/main";
  const slide = (title, body) =>
    xml(`<p:sld xmlns:p="${P}" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${R}">` +
    `<p:cSld><p:spTree>` +
    `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
    `<p:grpSpPr/>` +
    sp("Title", title, 838200, 457200) + sp("Body", body, 838200, 2000000) +
    `</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/></p:clrMapOvr></p:sld>`);
  const slides = ppt.folder("slides");
  slides.file("slide1.xml", slide("ShowAt PPTX Preview", "Slide one — rendered fully offline on the phone."));
  slides.file("slide2.xml", slide("Second Slide", "No network, no third-party apps."));
  return z.generateAsync({ type: "nodebuffer" });
}

// ---------------------------------------------------------------- outputs
const files = {
  "showat-test.docx": await makeDocx(),
  "showat-test.xlsx": await makeXlsx(),
  "showat-test.pptx": await makePptx(),
  "showat-test.md": Buffer.from(
    "# ShowAt Markdown Preview\n\nThis file is rendered **fully offline** by the bundled viewer.\n\n## Features\n\n- Bold, *italic*, `inline code`\n- Lists and [links](https://example.com)\n\n| Column A | Column B |\n| -------- | -------- |\n| cell 1   | cell 2   |\n\n> Blockquote: files never leave the phone.\n", "utf8"),
  "showat-test.csv": Buffer.from(
    "Name,City,Score\nAnil,Bengaluru,91\nDeepa,Mumbai,88\nRavi,Chennai,76\n", "utf8"),
};

for (const [name, buf] of Object.entries(files)) {
  await writeFile(path.join(out, name), buf);
  console.log(`${name} (${buf.length} bytes)`);
}
console.log(`-> ${out}`);
