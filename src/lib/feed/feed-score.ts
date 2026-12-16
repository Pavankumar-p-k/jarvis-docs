import { FEED_WEIGHTS } from "./feed-config";
import type { FeedCandidate, FeedViewerContext, ScoredCandidate } from "./feed-types";

/**
 * Deterministic personalized score. Pure function of (candidate, context, now):
 * same inputs always produce the same score. No randomness, no I/O.
 */
export function scoreCandidate(
  candidate: FeedCandidate,
  ctx: FeedViewerContext,
  nowMs: number,
): ScoredCandidate {
  const w = FEED_WEIGHTS;

  // --- Relationship: own > attached > previously interacted > unknown baseline.
  let relationship = 0;
  if (ctx.viewerId) {
    if (candidate.authorId === ctx.viewerId) {
      relationship = w.REL_OWN;
    } else if (ctx.followedIds.has(candidate.authorId)) {
      relationship = w.REL_ATTACHED;
    }
    if (candidate.authorId !== ctx.viewerId && ctx.interactedAuthorIds.has(candidate.authorId)) {
      relationship += w.REL_INTERACTED;
    }
  }

  // --- Freshness: smooth exponential decay (never a hard hide-old cutoff).
  const ageHours = Math.max(0, (nowMs - candidate.createdAtMs) / 3_600_000);
  const freshness = w.FRESHNESS_WEIGHT * Math.exp(-ageHours / w.FRESHNESS_HALFLIFE_H);

  // --- Engagement: log-scaled counters so popularity can't dominate.
  const engagement =
    w.ENGAGEMENT_WEIGHT *
    (Math.log1p(Math.max(0, candidate.likeCount)) +
      w.COMMENT_FACTOR * Math.log1p(Math.max(0, candidate.commentCount)));

  // --- Content: small quality nudges, never punishments.
  let content = 0;
  if (candidate.hasImage) {
    content += w.CONTENT_IMAGE_BONUS;
  }
  if (candidate.hasProject) {
    content += w.CONTENT_PROJECT_BONUS;
  }
  if (candidate.hasTitle) {
    content += w.CONTENT_TITLE_BONUS;
  }

  // --- Author: completeness nudges only; new users keep the baseline.
  let author = 0;
  if (candidate.authorHasAvatar) {
    author += w.AUTHOR_AVATAR_BONUS;
  }
  if (candidate.authorHasName) {
    author += w.AUTHOR_NAME_BONUS;
  }

  // --- Seen: per-event penalty, capped; seen posts sink, never vanish.
  const seenEvents = ctx.viewerId ? (ctx.seenCounts.get(candidate.post.id) ?? 0) : 0;
  const seenPenalty = -Math.min(seenEvents, w.SEEN_PENALTY_MAX_EVENTS) * w.SEEN_PENALTY_PER_EVENT;

  const score = relationship + freshness + engagement + content + author + seenPenalty;

  return {
    candidate,
    score,
    parts: { relationship, freshness, engagement, content, author, seenPenalty },
  };
}
