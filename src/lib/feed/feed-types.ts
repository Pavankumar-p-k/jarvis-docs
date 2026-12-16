import type { PostWithAuthor } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Minimal structural Supabase client for the feed engine. Web and mobile
 * install separate copies of @supabase/supabase-js whose client classes are
 * not mutually assignable, so the engine depends only on this shape
 * (implemented by both) instead of either concrete class.
 */
export interface FeedSupabaseClient {
  from: (table: string) => any;
}

/** A post plus the pre-fetched signals needed for deterministic scoring. */
export interface FeedCandidate {
  post: PostWithAuthor;
  authorId: string;
  postType: string;
  createdAtMs: number;
  likeCount: number;
  commentCount: number;
  hasImage: boolean;
  hasProject: boolean;
  hasTitle: boolean;
  authorHasAvatar: boolean;
  authorHasName: boolean;
}

/** Viewer-side signals (runtime only — never serialized into cursors). */
export interface FeedViewerContext {
  viewerId: string | null;
  followedIds: Set<string>;
  interactedAuthorIds: Set<string>;
  /** postId -> number of recorded impression/open events. */
  seenCounts: Map<string, number>;
}

export interface ScoreParts {
  relationship: number;
  freshness: number;
  engagement: number;
  content: number;
  author: number;
  seenPenalty: number;
}

export interface ScoredCandidate {
  candidate: FeedCandidate;
  score: number;
  parts: ScoreParts;
}

/** Ranking boundary: score DESC, createdAt DESC, id DESC (stable, no randomness). */
export interface FeedCursor {
  s: number;
  t: number;
  id: string;
}

export interface FeedPage {
  items: PostWithAuthor[];
  /** Opaque cursor for the next page; null when exhausted. */
  nextCursor: string | null;
  hasMore: boolean;
}

function toHex(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i++) {
    out += input.charCodeAt(i).toString(16).padStart(4, "0");
  }
  return out;
}

function fromHex(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i += 4) {
    out += String.fromCharCode(parseInt(input.slice(i, i + 4), 16));
  }
  return out;
}

/** Opaque cursor codec — hex JSON (no btoa/atob, works on web + React Native). */
export function encodeCursor(cursor: FeedCursor): string {
  return `f1.${toHex(JSON.stringify(cursor))}`;
}

export function decodeCursor(raw: string | null | undefined): FeedCursor | null {
  if (!raw || !raw.startsWith("f1.")) {
    return null;
  }
  try {
    const parsed = JSON.parse(fromHex(raw.slice(3))) as Partial<FeedCursor>;
    if (typeof parsed.s !== "number" || typeof parsed.t !== "number" || typeof parsed.id !== "string") {
      return null;
    }
    return { s: parsed.s, t: parsed.t, id: parsed.id };
  } catch {
    return null;
  }
}
