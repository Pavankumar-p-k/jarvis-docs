import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PostCard } from "@/components/social/PostCard";
import { Avatar } from "@/components/ui/Avatar";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { recordFeedEvents } from "@/lib/feed/feed-events";
import type { CommentWithAuthor, PostWithAuthor } from "@/shared/types";
import { timeAgo } from "@/shared/social-utils";

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, user } = useAuth();
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState<PostWithAuthor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentWithAuthor[]>([]);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const openRecorded = useRef(false);

  const fetchPost = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);

    const { data, error: fetchError } = await supabase
      .from("posts")
      .select("*, profiles:author_id(id, username, full_name, avatar_url), post_collaborators(profiles(id, username, full_name, avatar_url))")
      .eq("id", id)
      .single();

    if (fetchError) {
      setError("Could not load this post.");
      setLoading(false);
      return;
    }

    setPost(data as unknown as PostWithAuthor);

    const { data: commentData } = await supabase
      .from("post_comments")
      .select("*, profiles(id, username, full_name, avatar_url)")
      .eq("post_id", id)
      .order("created_at", { ascending: true });
    setComments((commentData ?? []) as unknown as CommentWithAuthor[]);
    setLoading(false);

    // Feed engine: record the open event once per view (best-effort).
    if (user && !openRecorded.current && typeof id === "string") {
      openRecorded.current = true;
      recordFeedEvents(supabase, user.id, [id], "open").catch(() => {});
    }
  }, [id, user]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const submitComment = useCallback(async () => {
    if (!user || !post || !commentText.trim() || submittingComment) return;
    if (commentText.trim().length > 1000) {
      setError("Comment should be under 1000 characters.");
      return;
    }
    setSubmittingComment(true);
    const { data, error: insertError } = await supabase
      .from("post_comments")
      .insert({ post_id: post.id, user_id: user.id, content: commentText.trim() })
      .select("*, profiles(id, username, full_name, avatar_url)")
      .single();
    if (insertError) {
      setError(insertError.message);
    } else if (data) {
      setComments((current) => [...current, data as unknown as CommentWithAuthor]);
      setCommentText("");
      setPost((current) =>
        current ? { ...current, comment_count: current.comment_count + 1 } : current
      );
    }
    setSubmittingComment(false);
  }, [user, post, commentText, submittingComment]);

  const deleteComment = useCallback(async (commentId: string) => {
    const { error: deleteError } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", commentId);
    if (!deleteError) {
      setComments((current) => current.filter((item) => item.id !== commentId));
      setPost((current) =>
        current ? { ...current, comment_count: Math.max(0, current.comment_count - 1) } : current
      );
    }
  }, []);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  if (error || !post) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <ErrorState message={error ?? "Post not found."} onRetry={fetchPost} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.paper }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={fetchPost}
          tintColor={theme.muted}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <PostCard post={post} />

      {/* Comments */}
      <View style={[styles.commentsCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={[styles.overline, { color: theme.faint }]}>
          Comments · {comments.length}
        </Text>

        {user ? (
          <View style={styles.composerRow}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Add a comment..."
              placeholderTextColor={theme.faint}
              maxLength={1000}
              style={[styles.commentInput, { backgroundColor: theme.surface2, color: theme.ink }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send comment"
              onPress={() => void submitComment()}
              disabled={submittingComment || !commentText.trim()}
              style={[styles.sendBtn, { backgroundColor: theme.accent, opacity: !commentText.trim() ? 0.4 : 1 }]}
            >
              {submittingComment ? (
                <ActivityIndicator size="small" color={theme.paper} />
              ) : (
                <Text style={[styles.sendText, { color: theme.paper }]}>Send</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <Text style={[styles.loginHint, { color: theme.muted }]}>Login to comment.</Text>
        )}

        {comments.length === 0 ? (
          <Text style={[styles.emptyComments, { color: theme.faint }]}>
            No comments yet. Start the conversation.
          </Text>
        ) : (
          comments.map((comment) => (
            <View key={comment.id} style={styles.commentRow}>
              <Avatar
                url={comment.profiles?.avatar_url}
                name={comment.profiles?.full_name ?? comment.profiles?.username}
                size={32}
              />
              <View style={styles.commentBody}>
                <View style={styles.commentTop}>
                  <Text style={[styles.commentAuthor, { color: theme.ink }]} numberOfLines={1}>
                    {comment.profiles?.full_name || "Student"}
                  </Text>
                  <Text style={[styles.commentTime, { color: theme.faint }]}>
                    {timeAgo(comment.created_at)}
                  </Text>
                  {user?.id === comment.user_id ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete comment"
                      onPress={() => void deleteComment(comment.id)}
                    >
                      <Text style={[styles.deleteText, { color: theme.faint }]}>Delete</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Text style={[styles.commentText, { color: theme.muted }]}>
                  {comment.content}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.lg },
  commentsCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginTop: spacing.md,
    padding: spacing.lg,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  composerRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  commentInput: {
    borderRadius: 8,
    flex: 1,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  sendBtn: {
    alignItems: "center",
    borderRadius: 9999,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  sendText: {
    fontSize: 14,
    fontWeight: "700",
  },
  loginHint: {
    fontSize: 14,
    marginTop: spacing.md,
  },
  emptyComments: {
    fontSize: 14,
    marginTop: spacing.md,
  },
  commentRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  commentBody: {
    flex: 1,
  },
  commentTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  commentAuthor: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
  },
  commentTime: {
    fontSize: 11,
  },
  deleteText: {
    fontSize: 11,
    fontWeight: "600",
  },
  commentText: {
    fontSize: 14,
    lineHeight: 22,
    marginTop: 2,
  },
});
