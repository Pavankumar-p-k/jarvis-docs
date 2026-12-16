// Classifies a file into a section from its MIME type and extension.
// Pure functions — no I/O, fully offline.

import type { SectionKey } from "./types";

const EXTENSIONS: Record<string, SectionKey> = {
  // Images
  jpg: "images",
  jpeg: "images",
  png: "images",
  gif: "images",
  webp: "images",
  bmp: "images",
  heic: "images",
  heif: "images",
  avif: "images",
  svg: "images",
  tiff: "images",
  // Video
  mp4: "videos",
  mkv: "videos",
  mov: "videos",
  avi: "videos",
  webm: "videos",
  m4v: "videos",
  flv: "videos",
  "3gp": "videos",
  // Audio
  mp3: "audio",
  m4a: "audio",
  wav: "audio",
  ogg: "audio",
  opus: "audio",
  flac: "audio",
  aac: "audio",
  amr: "audio",
  // Docs (documents, sheets, slides, pdf, markdown, text)
  pdf: "docs",
  doc: "docs",
  docx: "docs",
  xls: "docs",
  xlsx: "docs",
  ppt: "docs",
  pptx: "docs",
  odt: "docs",
  ods: "docs",
  odp: "docs",
  csv: "docs",
  tsv: "docs",
  rtf: "docs",
  txt: "docs",
  md: "docs",
  markdown: "docs",
  epub: "docs",
  // Code
  js: "code",
  jsx: "code",
  ts: "code",
  tsx: "code",
  json: "code",
  py: "code",
  java: "code",
  c: "code",
  h: "code",
  cpp: "code",
  hpp: "code",
  cs: "code",
  go: "code",
  rs: "code",
  rb: "code",
  php: "code",
  swift: "code",
  kt: "code",
  kts: "code",
  html: "code",
  htm: "code",
  css: "code",
  scss: "code",
  sh: "code",
  bash: "code",
  zsh: "code",
  sql: "code",
  xml: "code",
  yml: "code",
  yaml: "code",
  toml: "code",
  ini: "code",
  cfg: "code",
  env: "code",
  lua: "code",
  dart: "code",
  scala: "code",
  pl: "code",
  r: "code",
  ipynb: "code",
  // Archives
  zip: "archives",
  rar: "archives",
  "7z": "archives",
  tar: "archives",
  gz: "archives",
  bz2: "archives",
  xz: "archives",
  iso: "archives",
  apk: "archives",
};

const MIME_PREFIXES: [string, SectionKey][] = [
  ["image/", "images"],
  ["video/", "videos"],
  ["audio/", "audio"],
  ["application/pdf", "docs"],
  ["text/", "docs"],
];

/** Extension without the dot, lowercased. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

/**
 * Section for a file. MIME wins when it is specific enough, otherwise the
 * extension decides; `code` beats `docs` for text files with a code extension
 * (MIME for those is usually text/plain or application/octet-stream).
 */
export function classify(name: string, mime?: string | null): SectionKey {
  const ext = extensionOf(name);

  // Extensions that MIME types cannot distinguish (both often text/plain).
  if (ext && EXTENSIONS[ext]) {
    const byExt = EXTENSIONS[ext];
    if (byExt === "code" || byExt === "archives" || byExt === "videos" || byExt === "audio") {
      return byExt;
    }
    // Fall through so a PDF named .bin still lands in docs when MIME says so.
    if (byExt === "images" && mime?.startsWith("text/")) {
      // unusual, trust extension
    }
  }

  if (mime) {
    const lower = mime.toLowerCase();
    for (const [prefix, section] of MIME_PREFIXES) {
      if (lower.startsWith(prefix)) return section;
    }
    if (
      lower.includes("word") ||
      lower.includes("sheet") ||
      lower.includes("presentation") ||
      lower.includes("opendocument") ||
      lower.includes("zip") ||
      lower.includes("archive") ||
      lower.includes("compressed")
    ) {
      return lower.includes("zip") || lower.includes("archive") || lower.includes("compressed")
        ? "archives"
        : "docs";
    }
  }

  if (ext && EXTENSIONS[ext]) return EXTENSIONS[ext];

  // No extension and no useful MIME: treat as a plain document.
  return "other";
}

export const SECTIONS: { key: SectionKey; label: string; icon: string }[] = [
  { key: "images", label: "Images", icon: "image-outline" },
  { key: "videos", label: "Videos", icon: "videocam-outline" },
  { key: "docs", label: "Docs", icon: "document-text-outline" },
  { key: "audio", label: "Audio", icon: "musical-notes-outline" },
  { key: "code", label: "Code", icon: "code-slash-outline" },
  { key: "archives", label: "Archives", icon: "archive-outline" },
  { key: "downloads", label: "Downloads", icon: "download-outline" },
  { key: "other", label: "Other", icon: "file-tray-full-outline" },
];

export function sectionLabel(key: SectionKey): string {
  return SECTIONS.find((s) => s.key === key)?.label ?? "Files";
}
