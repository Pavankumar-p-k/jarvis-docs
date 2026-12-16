import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ToolWithStats } from "@/shared/types";

export type ExploreTab = "tools" | "posts";

export interface PostResult {
  id: string;
  content: string;
  title: string | null;
  image_url: string | null;
  is_pinned: boolean | null;
  post_type: string;
  created_at: string;
  profiles: { id: string; username: string | null; full_name: string | null } | null;
}

const BROWSE_LIMIT = 18;

export type ExploreState = {
  loading: boolean;
  error: string | null;
  tools: ToolWithStats[];
  posts: PostResult[];
  refresh: () => void;
};

export function useExploreBrowse(
  tab: ExploreTab,
  category: string
): ExploreState {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tools, setTools] = useState<ToolWithStats[]>([]);
  const [posts, setPosts] = useState<PostResult[]>([]);
  const mountedRef = useRef(true);

  const fetchBrowse = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (tab === "tools") {
        let q = supabase
          .from("tools")
          .select("*")
          .eq("status", "published")
          .order("avg_rating", { ascending: false })
          .limit(BROWSE_LIMIT);
        if (category !== "All") q = q.eq("category", category);
        const { data, error: e } = await q;
        if (!mountedRef.current) return;
        if (e) throw e;
        setTools((data as ToolWithStats[]) ?? []);
      } else {
        const { data, error: e } = await supabase
          .from("posts")
          .select("id, content, title, image_url, is_pinned, post_type, created_at, profiles(id, username, full_name)")
          .order("created_at", { ascending: false })
          .limit(BROWSE_LIMIT);
        if (!mountedRef.current) return;
        if (e) throw e;
        setPosts(((data ?? []) as unknown) as PostResult[]);
      }
      setError(null);
    } catch (err: any) {
      if (mountedRef.current) setError(err?.message ?? "Something went wrong");
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [tab, category]);

  useEffect(() => {
    mountedRef.current = true;
    fetchBrowse();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchBrowse]);

  return { loading, error, tools, posts, refresh: fetchBrowse };
}

export type SearchState = {
  loading: boolean;
  error: string | null;
  tools: ToolWithStats[];
  posts: PostResult[];
};

export function useExploreSearch(query: string): SearchState {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tools, setTools] = useState<ToolWithStats[]>([]);
  const [posts, setPosts] = useState<PostResult[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (query.length < 2) {
      setTools([]);
      setPosts([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const term = `%${query}%`;

    async function run() {
      setLoading(true);
      setError(null);

      try {
        const [poRes, tRes] = await Promise.all([
          supabase
            .from("posts")
            .select("id, content, title, image_url, is_pinned, post_type, created_at, profiles(id, username, full_name)")
            .ilike("content", term)
            .limit(12),
          supabase
            .from("tools")
            .select("*")
            .eq("status", "published")
            .or(
              `name.ilike.${term},category.ilike.${term},short_description.ilike.${term},tags.cs.{${query}}`
            )
            .limit(12),
        ]);

        if (cancelled) return;

        setPosts(((poRes.data ?? []) as unknown) as PostResult[]);
        setTools((tRes.data as ToolWithStats[]) ?? []);
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? "Search failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [query]);

  return { loading, error, tools, posts };
}
