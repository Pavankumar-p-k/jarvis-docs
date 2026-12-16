import { FEED_DIVERSITY } from "./feed-config";
import { decodeCursor, encodeCursor } from "./feed-types";
import type { FeedCursor, FeedPage, ScoredCandidate } from "./feed-types";
import type { PostWithAuthor } from "@/lib/types";

/** Deterministic order: score DESC, createdAt DESC, id DESC. */
export function compareScored(a: ScoredCandidate, b: ScoredCandidate): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  const timeA = a.candidate.createdAtMs;
  const timeB = b.candidate.createdAtMs;
  if (timeB !== timeA) {
    return timeB - timeA;
  }
  return b.candidate.post.id < a.candidate.post.id ? -1 : b.candidate.post.id > a.candidate.post.id ? 1 : 0;
}

export function sortRanked(items: ScoredCandidate[]): ScoredCandidate[] {
  return [...items].sort(compareScored);
}

/**
 * Greedy diversity pass: walk the ranked list, always taking the highest
 * remaining item under tiered constraints —
 *   tier 0: satisfies both author + post-type gaps (ideal),
 *   tier 1: satisfies the author gap (author diversity is REQUIRED),
 *   tier 2: satisfies the post-type gap only,
 *   tier 3: highest remaining (thin pool — never drop posts for diversity).
 */
export function diversifyRanked(items: ScoredCandidate[]): ScoredCandidate[] {
  const remaining = [...items];
  const out: ScoredCandidate[] = [];
  const recentAuthors: string[] = [];
  const recentTypes: string[] = [];

  const authorWindow = (id: string) => recentAuthors.slice(-(FEED_DIVERSITY.AUTHOR_GAP - 1)).includes(id);
  const typeWindow = (type: string) => recentTypes.slice(-(FEED_DIVERSITY.POST_TYPE_GAP - 1)).includes(type);

  // Slots since last occurrence (higher = longer ago = preferred on fallback).
  const distanceSince = (list: string[], value: string): number => {
    const last = list.lastIndexOf(value);
    return last === -1 ? list.length + 1 : list.length - 1 - last;
  };

  while (remaining.length > 0) {
    // remaining stays score-ordered, so first match in each tier is top-scored.
    const pick =
      remaining.find((item) => !authorWindow(item.candidate.authorId) && !typeWindow(item.candidate.postType)) ??
      [...remaining]
        .filter((item) => !authorWindow(item.candidate.authorId))
        .sort((a, b) => distanceSince(recentTypes, b.candidate.postType) - distanceSince(recentTypes, a.candidate.postType))[0] ??
      [...remaining]
        .filter((item) => !typeWindow(item.candidate.postType))
        .sort((a, b) => distanceSince(recentAuthors, b.candidate.authorId) - distanceSince(recentAuthors, a.candidate.authorId))[0] ??
      remaining[0];
    const pickIndex = remaining.indexOf(pick);
    const [picked] = remaining.splice(pickIndex, 1);
    out.push(picked);
    recentAuthors.push(picked.candidate.authorId);
    recentTypes.push(picked.candidate.postType);
  }

  return out;
}

function isAfterCursor(item: ScoredCandidate, cursor: FeedCursor): boolean {
  if (item.score !== cursor.s) {
    return item.score < cursor.s;
  }
  if (item.candidate.createdAtMs !== cursor.t) {
    return item.candidate.createdAtMs < cursor.t;
  }
  return item.candidate.post.id < cursor.id;
}

/**
 * Slice a diversified ranked list into a cursor page.
 * `seenIds` (already delivered this session) are skipped but never lost:
 * skipping keeps "no duplicates" even if scores shifted between requests.
 */
export function paginateRanked(
  diversified: ScoredCandidate[],
  limit: number,
  cursorRaw: string | null | undefined,
  seenIds: Set<string>,
): FeedPage {
  const cursor = decodeCursor(cursorRaw);
  const items: PostWithAuthor[] = [];
  let last: ScoredCandidate | null = null;

  for (const item of diversified) {
    if (seenIds.has(item.candidate.post.id)) {
      continue;
    }
    if (cursor && !isAfterCursor(item, cursor)) {
      continue;
    }
    items.push(item.candidate.post);
    last = item;
    if (items.length >= Math.max(1, limit)) {
      break;
    }
  }

  // hasMore: anything deliverable left after this page?
  let hasMore = false;
  if (last) {
    const boundary: FeedCursor = {
      s: last.score,
      t: last.candidate.createdAtMs,
      id: last.candidate.post.id,
    };
    hasMore = diversified.some(
      (item) => !seenIds.has(item.candidate.post.id) && isAfterCursor(item, boundary),
    );
  }

  return {
    items,
    nextCursor: last ? encodeCursor({ s: last.score, t: last.candidate.createdAtMs, id: last.candidate.post.id }) : null,
    hasMore,
  };
}

/** Session merge: append only unseen ids (refresh replaces instead). */
export function mergePageIds(prevIds: string[], page: PostWithAuthor[]): { ids: string[]; fresh: PostWithAuthor[] } {
  const known = new Set(prevIds);
  const fresh = page.filter((post) => !known.has(post.id));
  return { ids: [...prevIds, ...fresh.map((post) => post.id)], fresh };
}
