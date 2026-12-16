import type { FeedSupabaseClient } from "./feed-types";

export type FeedEventType = "impression" | "open";

/**
 * Minimal consumption tracking: impressions for delivered page items and
 * opens for detail views. Best-effort fire-and-forget — feed ranking never
 * blocks on it, and failures are swallowed by callers.
 */
export async function recordFeedEvents(
  client: FeedSupabaseClient,
  viewerId: string | null,
  postIds: string[],
  eventType: FeedEventType,
): Promise<void> {
  if (!viewerId || postIds.length === 0) {
    return;
  }
  const unique = [...new Set(postIds)];
  await client.from("feed_events").insert(
    unique.map((post_id) => ({ user_id: viewerId, post_id, event_type: eventType })),
  );
}
