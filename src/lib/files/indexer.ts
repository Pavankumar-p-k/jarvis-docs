// Builds the offline file index from two local sources:
//   1. MediaStore (photos, videos, audio) via expo-media-library
//   2. Folders the user granted with the Storage Access Framework (docs,
//      code, archives, downloads) via expo-saf-scan
// The index is cached on disk so Files opens instantly without a rescan.
// Nothing here touches the network.

import { Platform } from "react-native";
import * as MediaLibrary from "expo-media-library";
import { File, Paths } from "expo-file-system";
import * as SafScan from "expo-saf-scan";
import { classify } from "./sections";
import type { FileEntry, FileIndex, SectionKey } from "./types";

const INDEX_FILE = "files-index.json";
/** Caps so a huge library can never lock up the UI. */
const MEDIA_LIMIT = 4000;
const MAX_TREE_ENTRIES = 6000;

const INDEX_PATH = () => new File(Paths.cache, INDEX_FILE);

// ---------------------------------------------------------------- media store

type MediaMeta = {
  id: string;
  filename: string | null;
  mediaType: MediaLibrary.MediaType;
  creationTime: number | null;
  modificationTime: number | null;
};

function sectionForMedia(meta: MediaMeta): SectionKey {
  const name = meta.filename ?? "";
  const byExt = classify(name, null);
  if (meta.mediaType === MediaLibrary.MediaType.IMAGE) {
    return byExt === "docs" || byExt === "code" ? byExt : "images";
  }
  if (meta.mediaType === MediaLibrary.MediaType.VIDEO) return "videos";
  if (meta.mediaType === MediaLibrary.MediaType.AUDIO) return "audio";
  return byExt;
}

async function scanMedia(): Promise<FileEntry[]> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return [];
  const { granted } = await MediaLibrary.getPermissionsAsync();
  if (!granted) return [];

  const metas = await new MediaLibrary.Query()
    .within(MediaLibrary.AssetField.MEDIA_TYPE, [
      MediaLibrary.MediaType.IMAGE,
      MediaLibrary.MediaType.VIDEO,
      MediaLibrary.MediaType.AUDIO,
    ])
    .orderBy({ key: MediaLibrary.AssetField.CREATION_TIME, ascending: false })
    .limit(MEDIA_LIMIT)
    .exeForMetadata();

  return (metas as MediaMeta[]).map((meta) => {
    const name = meta.filename ?? "unnamed";
    return {
      // On Android the asset id IS a content:// URI, usable as an image or
      // video source and readable by expo-file-system.
      id: meta.id,
      name,
      uri: meta.id,
      mime: null,
      size: 0,
      modifiedAt: meta.modificationTime ?? meta.creationTime,
      section: sectionForMedia(meta),
      source: "media" as const,
    };
  });
}

// ------------------------------------------------------------------ saf trees

async function scanTrees(trees: string[]): Promise<FileEntry[]> {
  if (!SafScan.isAvailable) return [];
  const out: FileEntry[] = [];

  for (const tree of trees) {
    if (!SafScan.hasAccess(tree)) continue;
    let entries: SafScan.SafEntry[];
    try {
      entries = await SafScan.listAsync(tree, { recursive: true });
    } catch {
      continue; // revoked or unreadable — skip this folder
    }
    for (const entry of entries) {
      if (entry.isDirectory) continue;
      if (out.length >= MAX_TREE_ENTRIES) return out;
      out.push({
        id: entry.uri,
        name: entry.name,
        uri: entry.uri,
        mime: entry.mimeType,
        size: entry.size,
        modifiedAt: entry.lastModified,
        section: classify(entry.name, entry.mimeType),
        source: "saf",
        path: entry.path,
      });
    }
  }
  return out;
}

// ------------------------------------------------------------- merge + dedupe

/** Location wins for Downloads: a file inside a Download folder is a download. */
function applyDownloadLocation(entries: FileEntry[]): FileEntry[] {
  return entries.map((entry) => {
    const segments = (entry.path ?? "").split("/").filter(Boolean);
    const inDownload = segments.some((s) => s.toLowerCase() === "download" || s.toLowerCase() === "downloads");
    return inDownload && entry.section !== "images" && entry.section !== "videos" && entry.section !== "audio"
      ? { ...entry, section: "downloads" as SectionKey }
      : entry;
  });
}

function dedupe(entries: FileEntry[]): FileEntry[] {
  const seen = new Set<string>();
  const out: FileEntry[] = [];
  for (const entry of entries) {
    const key = `${entry.name}:${entry.size}:${entry.modifiedAt ?? 0}`;
    if (entry.size > 0 && seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
  }
  return out;
}

// ------------------------------------------------------------------ build/cache

/** Full rescan of every granted source. */
export async function buildIndex(existingTrees: string[]): Promise<FileIndex> {
  const [media, saf] = await Promise.all([scanMedia(), scanTrees(existingTrees)]);
  const entries = dedupe(applyDownloadLocation([...media, ...saf])).sort(
    (a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0)
  );
  return { scannedAt: Date.now(), entries, trees: existingTrees };
}

/** Last index written to disk, or null when missing/corrupt. */
export async function loadCachedIndex(): Promise<FileIndex | null> {
  try {
    const file = INDEX_PATH();
    if (!file.exists) return null;
    const parsed = JSON.parse(await file.text()) as FileIndex;
    if (!parsed || !Array.isArray(parsed.entries)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveIndex(index: FileIndex): Promise<void> {
  try {
    const file = INDEX_PATH();
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify(index));
  } catch {
    // Cache is best-effort — a failed write only costs a slower next launch.
  }
}

/** Persisted SAF tree URIs (survives restarts; Android keeps the grant). */
export async function loadTrees(): Promise<string[]> {
  try {
    const file = new File(Paths.cache, "files-trees.json");
    if (!file.exists) return [];
    const parsed = JSON.parse(await file.text()) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveTrees(trees: string[]): Promise<void> {
  try {
    const file = new File(Paths.cache, "files-trees.json");
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify(trees));
  } catch {
    // Best-effort.
  }
}
