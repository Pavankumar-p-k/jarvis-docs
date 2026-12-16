import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { MobileButton } from "@/components/MobileButton";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { PostWithAuthor } from "@/shared/types";

type ContentTab = "posts" | "tools";

interface LibraryTool {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  category: string;
}

export function ProfileContent({
  profileId,
  isOwn,
  theme,
  onCounts,
}: {
  profileId: string;
  isOwn: boolean;
  theme: any;
  onCounts?: (postCount: number) => void;
}) {
  const [activeTab, setActiveTab] = useState<ContentTab>("posts");
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [tools, setTools] = useState<LibraryTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Collab posts appear on the collaborator's profile too.
    const { data: collabRows } = await supabase
      .from("post_collaborators")
      .select("post_id")
      .eq("user_id", profileId)
      .limit(100);
    const collabIds = ((collabRows ?? []) as { post_id: string }[]).map((row) => row.post_id);

    let postsQuery = supabase
      .from("posts")
      .select("*, profiles(id, username, full_name, avatar_url), post_collaborators(profiles(id, username, full_name, avatar_url))")
      .order("created_at", { ascending: false })
      .limit(30);
    postsQuery =
      collabIds.length > 0
        ? postsQuery.or(`author_id.eq.${profileId},id.in.(${collabIds.join(",")})`)
        : postsQuery.eq("author_id", profileId);

    const postsRes = await postsQuery;
    if (postsRes.error) {
      setError(postsRes.error.message);
    } else {
      const loaded = ((postsRes.data as unknown as PostWithAuthor[]) ?? []).sort(
        (a, b) => Number(b.is_pinned ?? false) - Number(a.is_pinned ?? false),
      );
      setPosts(loaded);
      onCounts?.(loaded.length);
    }
    setLoading(false);
  }, [profileId, onCounts]);

  const loadLibrary = useCallback(async () => {
    if (activeTab !== "tools") return;
    setLibraryLoading(true);
    const { data } = await supabase
      .from("tool_bookmarks")
      .select("tools(id, name, slug, short_description, category)")
      .eq("user_id", profileId)
      .limit(50);
    const list = ((data ?? []) as unknown as { tools: LibraryTool | null }[])
      .map((row) => row.tools)
      .filter((t): t is LibraryTool => Boolean(t?.id));
    setTools(list);
    setLibraryLoading(false);
  }, [activeTab, profileId]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  return (
    <View>
      {/* Segmented tabs */}
      <View style={[styles.segmented, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        {(
          [
            { key: "posts", label: "Posts" },
            { key: "tools", label: "Tools" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.segButton, active && { backgroundColor: theme.ink }]}
            >
              <Text
                style={[styles.segText, { color: active ? theme.paper : theme.muted }]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {error ? (
          <ErrorState onRetry={loadContent} />
        ) : loading ? (
          <View style={[styles.loadingCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <View style={[styles.skeletonBar, { backgroundColor: theme.surface2, width: "75%" }]} />
            <View style={[styles.skeletonBar, { backgroundColor: theme.surface2, width: "50%" }]} />
          </View>
        ) : activeTab === "tools" ? (
          libraryLoading ? (
            <View style={[styles.loadingCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <View style={[styles.skeletonBar, { backgroundColor: theme.surface2, width: "66%" }]} />
              <View style={[styles.skeletonBar, { backgroundColor: theme.surface2, width: "50%" }]} />
            </View>
          ) : tools.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text style={[styles.emptyText, { color: theme.muted }]}>No tools saved yet.</Text>
              <MobileButton label="Browse Tools" variant="ghost" onPress={() => router.push("/explore")} />
            </View>
          ) : (
            <View style={styles.libraryGrid}>
              {tools.map((tool) => (
                <View
                  key={tool.id}
                  style={[styles.libraryCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
                >
                  <Text style={[styles.overline, { color: theme.faint }]} numberOfLines={1}>
                    {tool.category}
                  </Text>
                  <Text style={[styles.libraryTitle, { color: theme.ink }]} numberOfLines={1}>
                    {tool.name}
                  </Text>
                  <Text style={[styles.libraryDesc, { color: theme.muted }]} numberOfLines={2}>
                    {tool.short_description}
                  </Text>
                </View>
              ))}
            </View>
          )
        ) : posts.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              {isOwn ? "You haven't posted yet." : "No posts yet."}
            </Text>
            {isOwn ? (
              <MobileButton label="Create Post" onPress={() => router.push("/create-post")} />
            ) : null}
          </View>
        ) : (
          <PostTiles posts={posts} />
        )}
      </View>
    </View>
  );
}

function PostTiles({ posts }: { posts: PostWithAuthor[] }) {
  const { theme } = useAuth();
  return (
    <View style={styles.postsGrid}>
      {posts.map((post) => (
        <Pressable
          key={post.id}
          accessibilityRole="button"
          accessibilityLabel={post.title || post.content.slice(0, 40) || "Post"}
          onPress={() => router.push({ pathname: "/post/[id]", params: { id: post.id } } as any)}
          style={[
            styles.postTile,
            { backgroundColor: theme.surface2, borderColor: theme.line },
          ]}
        >
          {post.image_url ? (
            <Image source={{ uri: post.image_url }} style={styles.postTileImage} />
          ) : (
            <View style={styles.postTileFallback}>
              <Text style={[styles.tileOverline, { color: theme.faint }]} numberOfLines={1}>
                {post.post_type.replace(/_/g, " ")}
              </Text>
              <Text style={[styles.postTileTitle, { color: theme.ink }]} numberOfLines={3}>
                {post.title || post.content}
              </Text>
            </View>
          )}
          {post.is_pinned ? (
            <View style={styles.pinnedBadge}>
              <Icon name="pin-outline" size={12} color="#fff" />
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    padding: 4,
  },
  segButton: {
    borderRadius: radius.full,
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  segText: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  content: {
    marginTop: spacing.lg,
  },
  loadingCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  skeletonBar: {
    borderRadius: radius.sm,
    height: 16,
  },
  emptyCard: {
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
  postsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  postTile: {
    aspectRatio: 1,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexGrow: 1,
    overflow: "hidden",
    width: "48%",
  },
  postTileImage: {
    height: "100%",
    width: "100%",
  },
  postTileFallback: {
    height: "100%",
    justifyContent: "center",
    padding: spacing.sm,
    width: "100%",
  },
  tileOverline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  postTileTitle: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 16,
    marginTop: 4,
  },
  pinnedBadge: {
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: radius.full,
    left: 6,
    padding: 4,
    position: "absolute",
    top: 6,
  },
  libraryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  libraryCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    flexGrow: 1,
    padding: spacing.lg,
    width: "48%",
  },
  libraryTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  libraryDesc: {
    fontSize: 12,
    lineHeight: 20,
    marginTop: 4,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
