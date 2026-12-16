import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { FEED_POOL } from "@/lib/feed/feed-config";
import { loadFeedPage, mergePageIds } from "@/lib/feed/feed-data";
import { recordFeedEvents } from "@/lib/feed/feed-events";
import type { PostWithAuthor } from "@/shared/types";

export type FeedState = {
  posts: PostWithAuthor[];
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  refresh: () => void;
  loadMore: () => void;
};

/**
 * Home feed state — same FeedState API as before, now backed by the shared
 * ShowAt feed engine (src/lib/feed), identical ranking to web.
 */
export function useFeed(): FeedState {
  const { user } = useAuth();
  const viewerId = user?.id ?? null;
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const sessionIds = useRef<string[]>([]);
  const impressioned = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  const trackImpressions = useCallback(
    (deliveredIds: string[]) => {
      if (!viewerId) {
        return;
      }
      const fresh = deliveredIds.filter((id) => !impressioned.current.has(id));
      if (fresh.length === 0) {
        return;
      }
      for (const id of fresh) {
        impressioned.current.add(id);
      }
      recordFeedEvents(supabase, viewerId, fresh, "impression").catch(() => {
        // Best-effort only.
      });
    },
    [viewerId],
  );

  const fetchPage = useCallback(
    async (nextCursor: string | null, append: boolean) => {
      try {
        const page = await loadFeedPage({
          client: supabase,
          viewerId,
          limit: FEED_POOL.PAGE_SIZE,
          cursor: nextCursor,
          seenIds: append ? sessionIds.current : [],
        });
        if (!mountedRef.current) return;
        if (append) {
          const merged = mergePageIds(sessionIds.current, page.items);
          sessionIds.current = merged.ids;
          setPosts((prev) => [...prev, ...merged.fresh]);
          trackImpressions(merged.fresh.map((item) => item.id));
        } else {
          sessionIds.current = page.items.map((item) => item.id);
          setPosts(page.items);
          trackImpressions(page.deliveredIds);
        }
        setCursor(page.nextCursor);
        setHasMore(page.hasMore);
        setError(null);
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err instanceof Error ? err.message : "Could not load the feed.");
      } finally {
        if (!mountedRef.current) return;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [viewerId, trackImpressions],
  );

  const refresh = useCallback(() => {
    setRefreshing(true);
    setError(null);
    fetchPage(null, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetchPage(cursor, true);
  }, [loadingMore, hasMore, cursor, fetchPage]);

  useEffect(() => {
    mountedRef.current = true;
    setLoading(true);
    fetchPage(null, false);
    return () => {
      mountedRef.current = false;
    };
  }, [fetchPage]);

  return { posts, loading, refreshing, loadingMore, hasMore, error, refresh, loadMore };
}
