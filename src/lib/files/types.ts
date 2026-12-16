// Core types for the offline Files manager.

/** Category a file falls into — drives the section chips and browsing screens. */
export type SectionKey =
  | "images"
  | "videos"
  | "docs"
  | "audio"
  | "code"
  | "archives"
  | "downloads"
  | "other";

/** Where the entry came from: the device media store or a picked SAF folder. */
export type FileSource = "media" | "saf";

export type FileEntry = {
  /** Stable id: MediaStore asset id (a content:// URI) or the SAF document URI. */
  id: string;
  name: string;
  /** URI that can be opened right now (content:// or file://). */
  uri: string;
  mime: string | null;
  /** Bytes. 0 when the source doesn't report a size (MediaStore metadata). */
  size: number;
  /** Milliseconds since epoch, or null when unknown. */
  modifiedAt: number | null;
  section: SectionKey;
  source: FileSource;
  /** Path relative to the picked folder, e.g. "Work/report.docx". */
  path?: string;
};

export type FileIndex = {
  /** When the index was last built (ms since epoch). */
  scannedAt: number;
  entries: FileEntry[];
  /** Persisted SAF tree URIs the user granted. */
  trees: string[];
};

export const EMPTY_INDEX: FileIndex = { scannedAt: 0, entries: [], trees: [] };
