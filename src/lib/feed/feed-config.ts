/**
 * ShowAt social feed — tunable ranking constants in one place.
 *
 * Reasoning (all signals already exist in the ShowAt schema):
 * - Relationship dominates: seeing people you attached to (and yourself)
 *   matters more than raw popularity. No random numbers anywhere.
 * - Freshness uses smooth exponential decay (half-life ~25h): new posts
 *   surface fast, but strong older posts can still rank.
 * - Engagement is log-scaled from the existing like_count/comment_count
 *   counters so mega-popular posts can't swallow the feed.
 * - Content/author bonuses are small quality nudges, never punishments:
 *   a brand-new user with zero activity still scores the freshness baseline.
 * - Seen penalty is per-event and capped: seen posts sink, never vanish.
 * - Repetition is handled structurally (diversify step), not by score.
 */
export const FEED_WEIGHTS = {
  /** Own post — strongest relationship signal. */
  REL_OWN: 6,
  /** Attached/followed author. */
  REL_ATTACHED: 4,
  /** Viewer previously liked/commented/saved this author's posts. */
  REL_INTERACTED: 2,
  /** Freshness multiplier: FRESHNESS_WEIGHT * exp(-ageHours / FRESHNESS_HALFLIFE_H). */
  FRESHNESS_WEIGHT: 3,
  FRESHNESS_HALFLIFE_H: 36,
  /** Engagement multiplier on log-scaled counters. */
  ENGAGEMENT_WEIGHT: 2,
  /** Extra weight of comments relative to likes inside engagement. */
  COMMENT_FACTOR: 0.7,
  /** Content quality nudges (small, non-punishing). */
  CONTENT_IMAGE_BONUS: 0.3,
  CONTENT_PROJECT_BONUS: 0.5,
  CONTENT_TITLE_BONUS: 0.2,
  /** Author completeness nudges (small, non-punishing). */
  AUTHOR_AVATAR_BONUS: 0.4,
  AUTHOR_NAME_BONUS: 0.2,
  /** Seen penalty per recorded impression/open event. */
  SEEN_PENALTY_PER_EVENT: 1.5,
  /** Cap so heavily-seen posts sink without special-casing. */
  SEEN_PENALTY_MAX_EVENTS: 4,
} as const;

/** Candidate pool bounds: recent window + always-include affiliated authors. */
export const FEED_POOL = {
  /** Max rows pulled for ranking (single bounded query, no N+1). */
  MAX_CANDIDATES: 800,
  /** Non-affiliated posts older than this are out of the pool (smooth decay handles the rest). */
  DISCOVERY_MAX_AGE_DAYS: 90,
  /** Default page size shared by web + mobile. */
  PAGE_SIZE: 10,
} as const;

/** Diversity constraints (greedy, with graceful fallback when pool is thin). */
export const FEED_DIVERSITY = {
  /** Same author may not reappear within this many consecutive slots. */
  AUTHOR_GAP: 3,
  /** Same post type may not reappear within this many consecutive slots. */
  POST_TYPE_GAP: 4,
} as const;
