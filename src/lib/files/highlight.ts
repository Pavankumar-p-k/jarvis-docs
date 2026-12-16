// Offline syntax highlighting: highlight.js core with a curated language set
// (registering everything would add ~1.6 MB to the bundle). Produces HTML
// that the WebView renders — no CDN, no remote styles.

import hljs from "highlight.js/lib/core";

import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import lua from "highlight.js/lib/languages/lua";
import php from "highlight.js/lib/languages/php";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

let registered = false;

function ensureRegistered() {
  if (registered) return;
  hljs.registerLanguage("bash", bash);
  hljs.registerLanguage("c", c);
  hljs.registerLanguage("cpp", cpp);
  hljs.registerLanguage("csharp", csharp);
  hljs.registerLanguage("css", css);
  hljs.registerLanguage("go", go);
  hljs.registerLanguage("java", java);
  hljs.registerLanguage("javascript", javascript);
  hljs.registerLanguage("json", json);
  hljs.registerLanguage("kotlin", kotlin);
  hljs.registerLanguage("lua", lua);
  hljs.registerLanguage("php", php);
  hljs.registerLanguage("python", python);
  hljs.registerLanguage("ruby", ruby);
  hljs.registerLanguage("rust", rust);
  hljs.registerLanguage("sql", sql);
  hljs.registerLanguage("swift", swift);
  hljs.registerLanguage("typescript", typescript);
  hljs.registerLanguage("xml", xml);
  hljs.registerLanguage("yaml", yaml);
  registered = true;
}

const EXT_TO_LANGUAGE: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  json: "json",
  py: "python",
  java: "java",
  kt: "kotlin",
  kts: "kotlin",
  c: "c",
  h: "c",
  cpp: "cpp",
  hpp: "cpp",
  cc: "cpp",
  cs: "csharp",
  go: "go",
  rs: "rust",
  rb: "ruby",
  php: "php",
  swift: "swift",
  lua: "lua",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  sql: "sql",
  html: "xml",
  htm: "xml",
  xml: "xml",
  svg: "xml",
  css: "css",
  scss: "css",
  yml: "yaml",
  yaml: "yaml",
};

export function languageForFilename(name: string): string | null {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return null;
  return EXT_TO_LANGUAGE[name.slice(dot + 1).toLowerCase()] ?? null;
}

/** HTML-escape — highlight.js only escapes the parts it highlights. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Highlights source code and wraps it in a complete, self-contained HTML
 * document (inline CSS only — nothing is fetched at runtime).
 */
export function highlightToHtml(source: string, filename: string, isDark: boolean): string {
  ensureRegistered();
  const language = languageForFilename(filename);
  let body: string;
  try {
    if (language) {
      body = hljs.highlight(source, { language, ignoreIllegals: true }).value;
    } else {
      body = hljs.highlightAuto(source).value;
    }
  } catch {
    body = escapeHtml(source);
  }

  const bg = isDark ? "#0a0a0a" : "#ffffff";
  const fg = isDark ? "#e4e4e7" : "#18181b";
  const muted = isDark ? "#71717a" : "#a1a1aa";

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: ${bg}; color: ${fg};
    font-family: "SpaceGrotesk", "SF Mono", "Roboto Mono", monospace;
    font-size: 13px; line-height: 1.55; -webkit-text-size-adjust: 100%; }
  pre { margin: 0; padding: 16px; white-space: pre-wrap; word-break: break-word; }
  code { font-family: inherit; }
  .hljs-comment, .hljs-quote { color: ${muted}; font-style: italic; }
  .hljs-keyword, .hljs-selector-tag, .hljs-literal, .hljs-doctag { color: #c084fc; }
  .hljs-string, .hljs-regexp, .hljs-addition { color: #4ade80; }
  .hljs-number, .hljs-symbol, .hljs-bullet, .hljs-attr { color: #fbbf24; }
  .hljs-title, .hljs-section, .hljs-name, .hljs-function { color: #60a5fa; }
  .hljs-type, .hljs-class .hljs-title, .hljs-tag { color: #38bdf8; }
  .hljs-attribute, .hljs-variable, .hljs-template-variable { color: #f472b6; }
  .hljs-built_in, .hljs-builtin-name { color: #22d3ee; }
  .hljs-meta { color: ${muted}; }
  .hljs-deletion { color: #f87171; }
</style></head>
<body><pre><code class="hljs language-${language ?? "plaintext"}">${body}</code></pre></body></html>`;
}

/** Plain text as a self-contained HTML document (offline, no remote CSS). */
export function textToHtml(source: string, isDark: boolean): string {
  const bg = isDark ? "#0a0a0a" : "#ffffff";
  const fg = isDark ? "#e4e4e7" : "#18181b";
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { margin: 0; padding: 16px; background: ${bg}; color: ${fg};
    font-family: "SpaceGrotesk", system-ui, sans-serif; font-size: 14px;
    line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
</style></head>
<body>${escapeHtml(source)}</body></html>`;
}
