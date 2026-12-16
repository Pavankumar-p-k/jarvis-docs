import { FEED_POOL } from "./feed-config";
import { diversifyRanked, mergePageIds, paginateRanked, sortRanked } from "./feed-rank";
import { scoreCandidate } from "./feed-score";
import type { FeedCandidate, FeedPage, FeedSupabaseClient, FeedViewerContext } from "./feed-types";
import type { PostWithAuthor } from "@/lib/types";

export interface LoadFeedPageArgs {
  client: FeedSupabaseClient;
  viewerId: string | null;
  limit?: number;
  cursor?: string | null;
  /** Ids already delivered this session (dedupe guard). */
  seenIds?: string[];
  nowMs?: number;
}

export interface LoadedFeedPage extends FeedPage {
  /** Ids in this page — callers record impressions for these (best-effort). */
  deliveredIds: string[];
}

function toCandidate(post: PostWithAuthor): FeedCandidate {
  const profiles = post.profiles;
  return {
    post,
    authorId: post.author_id,
    postType: post.post_type,
    createdAtMs: Date.parse(post.created_at),
    likeCount: post.like_count ?? 0,
    commentCount: post.comment_count ?? 0,
    hasImage: Boolean(post.image_url),
    hasProject: Boolean(post.project_id ?? post.projects),
    hasTitle: Boolean(post.title),
    authorHasAvatar: Boolean(profiles?.avatar_url),
    authorHasName: Boolean(profiles?.full_name),
  };
}

/**
 * One feed request = a small batch of queries (follows, pool, signals),
 * then pure ranking. No N+1: signals are fetched per-viewer, never per-post.
 * RLS is never bypassed — every query runs as the signed-in client.
 */
export async function loadFeedPage(args: LoadFeedPageArgs): Promise<LoadedFeedPage> {
  const { client, viewerId } = args;
  const limit = Math.min(Math.max(args.limit ?? FEED_POOL.PAGE_SIZE, 1), 50);
  const nowMs = args.nowMs ?? Date.now();
  const sessionSeen = new Set(args.seenIds ?? []);

  // --- Viewer signals (batched, bounded).
  const followedIds = new Set<string>();
  const interactedAuthorIds = new Set<string>();
  const seenCounts = new Map<string, number>();

  if (viewerId) {
    const [followsRes, likesRes, commentsRes, savesRes, seenRes] = await Promise.all([
      client.from("follows").select("following_id").eq("follower_id", viewerId).limit(2000),
      client
        .from("post_likes")
        .select("post_id, posts(author_id)")
        .eq("user_id", viewerId)
        .limit(2000),
      client
        .from("post_comments")
        .select("post_id, posts(author_id)")
        .eq("user_id", viewerId)
        .limit(1000),
      client.from("post_saves").select("post_id, posts(author_id)").eq("user_id", viewerId).limit(2000),
      client.from("feed_events").select("post_id").eq("user_id", viewerId).limit(5000),
    ]);

    for (const row of ((followsRes.data ?? []) as { following_id: string }[])) {
      followedIds.add(row.following_id);
    }
    const touchAuthor = (value: unknown) => {
      const author = (value as { author_id?: string } | null)?.author_id;
      if (author && author !== viewerId) {
        interactedAuthorIds.add(author);
      }
    };
    for (const row of ((likesRes.data ?? []) as { post_id: string; posts: unknown }[])) {
      touchAuthor(row.posts);
    }
    for (const row of ((commentsRes.data ?? []) as { post_id: string; posts: unknown }[])) {
      touchAuthor(row.posts);
    }
    for (const row of ((savesRes.data ?? []) as { post_id: string; posts: unknown }[])) {
      touchAuthor(row.posts);
    }
    for (const row of ((seenRes.data ?? []) as { post_id: string }[])) {
      seenCounts.set(row.post_id, (seenCounts.get(row.post_id) ?? 0) + 1);
    }
  }

  // --- Candidate pool: one bounded recency query, then rule-filter in memory.
  // Affiliated posts (own + attached) are always eligible; discovery posts
  // must be inside the recency window. Deleted/private rows never appear
  // because the select itself runs under RLS.
  const { data: poolRows, error: poolError } = await client
    .from("posts")
    .select("*, profiles(id, username, full_name, avatar_url), projects(id, title), post_collaborators(profiles(id, username, full_name, avatar_url))")
    .order("created_at", { ascending: false })
    .limit(FEED_POOL.MAX_CANDIDATES);

  if (poolError) {
    throw new Error(poolError.message);
  }

  const cutoffMs = nowMs - FEED_POOL.DISCOVERY_MAX_AGE_DAYS * 24 * 3_600_000;
  const affiliated = new Set<string>([...followedIds]);
  if (viewerId) {
    affiliated.add(viewerId);
  }

  const candidates: FeedCandidate[] = [];
  for (const row of ((poolRows ?? []) as unknown as PostWithAuthor[])) {
    const createdMs = Date.parse(row.created_at);
    const isAffiliated = affiliated.has(row.author_id);
    if (!isAffiliated && createdMs < cutoffMs) {
      continue;
    }
    candidates.push(toCandidate(row));
  }

  // --- Rank: score, sort, diversify, slice.
  const ctx: FeedViewerContext = { viewerId, followedIds, interactedAuthorIds, seenCounts };
  const ranked = sortRanked(candidates.map((candidate) => scoreCandidate(candidate, ctx, nowMs)));
  const diversified = diversifyRanked(ranked);
  const page = paginateRanked(diversified, limit, args.cursor ?? null, sessionSeen);

  return { ...page, deliveredIds: page.items.map((item) => item.id) };
}

export { mergePageIds };
