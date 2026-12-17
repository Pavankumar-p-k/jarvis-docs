// Builds the offline document-viewer bundle used by OfficePreview.
//
//   node scripts/build-office-viewer.mjs
//
// Vendors anyview + its format parsers (mammoth, xlsx, jszip, papaparse,
// dompurify, react-markdown, remark-gfm) plus viewer.css into
// assets/office-viewer.json, which the app inlines into a WebView page.
// Output is 100% self-contained: no CDN, no network fetches at preview time.

import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const result = await build({
  entryPoints: [path.join(root, "scripts", "office-viewer", "entry.jsx")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["chrome110"],
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  // shiki is intentionally absent (see shiki-stub.mjs).
  alias: { shiki: path.join(root, "scripts", "office-viewer", "shiki-stub.mjs") },
  write: false,
  logLevel: "info",
});

// With write:false and no outfile, esbuild names the single output "<stdout>".
const jsFile =
  result.outputFiles.find((f) => f.path.endsWith(".js")) ?? result.outputFiles[0];
if (!jsFile || result.outputFiles.length !== 1) {
  throw new Error(
    `unexpected esbuild outputs: ${result.outputFiles.map((f) => f.path).join(", ")}`
  );
}

const css = await readFile(
  path.join(root, "node_modules", "anyview", "dist", "viewer.css"),
  "utf8"
);

const outFile = path.join(root, "assets", "office-viewer.json");
await writeFile(outFile, JSON.stringify({ js: jsFile.text, css }));

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
console.log(
  `office-viewer: js ${kb(jsFile.text.length)} + css ${kb(css.length)} -> ${path.relative(root, outFile)}`
);
