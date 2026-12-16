import { useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PostCard } from "@/components/social/PostCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { font, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import type { PostWithAuthor } from "@/shared/types";

interface SavedPost {
  post_id: string;
  posts: (PostWithAuthor & { projects: null }) | null;
}

export default function BookmarksScreen() {
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<SavedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const postsRes = await supabase
      .from("post_saves")
      .select("post_id, created_at, posts(*, profiles(id, username, full_name, avatar_url), post_collaborators(profiles(id, username, full_name, avatar_url)))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (postsRes.error) {
      setError(postsRes.error.message ?? "Could not load saved posts.");
    } else {
      setPosts(
        ((postsRes.data ?? []) as unknown as SavedPost[]).filter((item) => Boolean(item.posts?.id))
      );
      setError(null);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePostSaveChange = useCallback((postId: string, saved: boolean) => {
    if (!saved) {
      setPosts((current) => current.filter((item) => item.post_id !== postId));
    }
  }, []);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <ErrorState message={error} onRetry={load} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <Text style={[styles.title, { color: theme.ink }]}>Saved</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>Posts you've saved.</Text>

      {posts.length === 0 ? (
        <EmptyState
          icon={<Icon name="bookmark-outline" size={48} color={theme.faint} />}
          title="No saved posts"
          description="Save posts from Home to find them here."
        />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.post_id}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
          renderItem={({ item }) =>
            item.posts ? (
              <PostCard post={item.posts} onSaveChange={handlePostSaveChange} />
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontFamily: font.display,
    fontSize: 24,
    fontWeight: "normal",
    letterSpacing: -0.3,
    marginTop: spacing.lg,
  },
  sub: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: spacing.md,
  },
});
