import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  Modal,
  Linking,
  StyleSheet,
} from "react-native";
import { memo } from "react";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { FillBookmark, FillHeart } from "@/components/ui/FillIcons";
import { radius, shadows, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { useConversations } from "@/hooks/useConversations";
import type { PostWithAuthor } from "@/shared/types";
import { timeAgo, POST_TYPE_LABELS, POST_TYPE_BADGES } from "@/shared/social-utils";
import { buildShareContent } from "@/shared/messaging";

const MAX_PINS = 3;

function PostCardInner({
  post,
  onDeleted,
  onSaveChange,
}: {
  post: PostWithAuthor;
  onDeleted?: (id: string) => void;
  onSaveChange?: (id: string, saved: boolean) => void;
}) {
  const { user, theme } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [saved, setSaved] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [pinned, setPinned] = useState(Boolean(post.is_pinned));
  const [pinBusy, setPinBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [chatPickerOpen, setChatPickerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [imageHeight, setImageHeight] = useState<number | null>(null);
  const { conversations } = useConversations(chatPickerOpen ? (user?.id ?? null) : null);

  const author = post.profiles;
  const badgeKind = POST_TYPE_BADGES[post.post_type] ?? "pill-neutral";
  const badgeColors =
    badgeKind === "pill-accent"
      ? { bg: theme.accentSoft, fg: theme.ink }
      : badgeKind === "pill-success"
        ? { bg: theme.surface2, fg: theme.success }
        : { bg: theme.surface2, fg: theme.muted };
  const isOwn = user?.id === post.author_id;
  const shareTitle = post.title || post.content.slice(0, 60) || "Post";
  const shareUrl = `showat://post/${post.id}`;

  // Initial liked/saved status.
  useEffect(() => {
    if (!user) {
      setLiked(false);
      setSaved(false);
      return;
    }
    let active = true;
    supabase
      .from("post_likes")
      .select("id")
      .eq("post_id", post.id)
      .eq("user_id", user.id)
      .limit(1)
      .then(({ data }) => {
        if (active) setLiked(Array.isArray(data) && data.length > 0);
      });
    supabase
      .from("post_saves")
      .select("id")
      .eq("post_id", post.id)
      .eq("user_id", user.id)
      .limit(1)
      .then(({ data }) => {
        if (active) setSaved(Array.isArray(data) && data.length > 0);
      });
    return () => {
      active = false;
    };
  }, [post.id, user]);

  const toggleLike = useCallback(async () => {
    if (!user) return;
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => (nextLiked ? c + 1 : c - 1));

    const { error } = nextLiked
      ? await supabase
          .from("post_likes")
          .insert({ post_id: post.id, user_id: user.id })
      : await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", user.id);

    if (error) {
      if (nextLiked && (error as { code?: string }).code === "23505") {
        setLiked(true);
      } else {
        setLiked(!nextLiked);
        setLikeCount((c) => (nextLiked ? c - 1 : c + 1));
      }
    }
  }, [liked, post.id, user]);

  const toggleSave = useCallback(async () => {
    if (!user || saveBusy) return;
    setSaveBusy(true);
    if (saved) {
      const { error } = await supabase
        .from("post_saves")
        .delete()
        .eq("user_id", user.id)
        .eq("post_id", post.id);
      if (!error) {
        setSaved(false);
        onSaveChange?.(post.id, false);
      }
    } else {
      const { error } = await supabase
        .from("post_saves")
        .insert({ user_id: user.id, post_id: post.id });
      if (!error) {
        setSaved(true);
        onSaveChange?.(post.id, true);
      } else if ((error as { code?: string }).code === "23505") {
        setSaved(true);
        onSaveChange?.(post.id, true);
      }
    }
    setSaveBusy(false);
  }, [user, saveBusy, saved, post.id, onSaveChange]);

  const togglePin = useCallback(async () => {
    if (!isOwn || !user || pinBusy) return;
    setPinBusy(true);
    setNotice(null);
    if (!pinned) {
      const { count } = await supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id)
        .eq("is_pinned", true);
      if ((count ?? 0) >= MAX_PINS) {
        setNotice(`You can pin up to ${MAX_PINS} posts. Unpin one first.`);
        setPinBusy(false);
        return;
      }
    }
    const { error } = await supabase
      .from("posts")
      .update({ is_pinned: !pinned })
      .eq("id", post.id);
    if (error) {
      setNotice("Could not update pin. Try again.");
    } else {
      setPinned((current) => !current);
    }
    setMenuOpen(false);
    setPinBusy(false);
  }, [isOwn, user, pinBusy, pinned, post.id]);

  const deletePost = useCallback(async () => {
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    setMenuOpen(false);
    if (!error) onDeleted?.(post.id);
  }, [post.id, onDeleted]);

  const copyLink = useCallback(async () => {
    try {
      await Clipboard.setStringAsync(shareUrl);
    } catch {
      // Clipboard unavailable — still show feedback.
    }
    setCopied(true);
    setTimeout(() => setShareOpen(false), 400);
  }, [shareUrl]);

  const shareWhatsApp = useCallback(() => {
    const text = shareTitle ? `${shareTitle} ${shareUrl}` : shareUrl;
    setShareOpen(false);
    void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
  }, [shareTitle, shareUrl]);

  const shareToChat = useCallback(
    async (conversationId: string) => {
      if (!user || sharing) return;
      setSharing(true);
      const { error } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: buildShareContent({ kind: "post", id: post.id }),
      });
      setSharing(false);
      if (!error) {
        setChatPickerOpen(false);
        setShareOpen(false);
        router.push(`/chat/${conversationId}`);
      }
    },
    [user, sharing, post.id]
  );

  const onImageLoad = useCallback(
    (e: { nativeEvent: { source: { width: number; height: number } } }) => {
      const { width, height } = e.nativeEvent.source;
      if (width > 0) setImageHeight(Math.min(400, Math.round((360 / width) * height)));
    },
    []
  );

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.line },
      ]}
    >
      {/* Author row */}
      <View style={styles.authorRow}>
        <Avatar
          url={author?.avatar_url}
          name={author?.full_name ?? author?.username}
          size={40}
          radius={12}
        />
        <View style={styles.authorInfo}>
          <Text style={[styles.authorName, { color: theme.ink }]} numberOfLines={1}>
            {author?.full_name || author?.username || "User"}
          </Text>
          <Text style={[styles.username, { color: theme.faint }]} numberOfLines={1}>
            @{author?.username ?? "user"} · {timeAgo(post.created_at)}
          </Text>
          {Array.isArray(post.post_collaborators) && post.post_collaborators.length > 0 ? (
            <Text style={[styles.collabLine, { color: theme.faint }]} numberOfLines={1}>
              with{" "}
              {(post.post_collaborators as { profiles?: { username?: string | null } | null }[])
                .filter((c) => c.profiles?.username)
                .slice(0, 3)
                .map((c) => `@${c.profiles?.username}`)
                .join(", ")}
            </Text>
          ) : null}
          <View style={styles.badgeRow}>
            {pinned ? (
              <View style={[styles.pill, { backgroundColor: theme.accentSoft }]}>
                <Icon name="pin-outline" size={12} color={theme.ink} />
                <Text style={[styles.pillText, { color: theme.ink }]}>Pinned</Text>
              </View>
            ) : null}
            {post.post_type !== "normal" && (
              <View style={[styles.pill, { backgroundColor: badgeColors.bg }]}>
                <Text style={[styles.pillText, { color: badgeColors.fg }]}>
                  {POST_TYPE_LABELS[post.post_type]}
                </Text>
              </View>
            )}
          </View>
        </View>
        {isOwn && (
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Post options"
              onPress={() => {
                setNotice(null);
                setMenuOpen((open) => !open);
              }}
              style={styles.menuButton}
            >
              <Icon name="ellipsis-horizontal" size={20} color={theme.faint} />
            </Pressable>
            {menuOpen ? (
              <View
                style={[
                  styles.menu,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit post"
                  onPress={() => {
                    setMenuOpen(false);
                    router.push(`/create-post?edit=${post.id}`);
                  }}
                  style={styles.menuItem}
                >
                  <Text style={[styles.menuItemText, { color: theme.ink }]}>
                    Edit post
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={togglePin}
                  disabled={pinBusy}
                  style={styles.menuItem}
                >
                  <Text style={[styles.menuItemText, { color: theme.ink }]}>
                    {pinned ? "Unpin" : "Pin to profile"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={deletePost}
                  style={styles.menuItem}
                >
                  <Text style={[styles.menuItemText, { color: theme.danger }]}>
                    Delete
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      </View>
      {notice ? (
        <Text style={[styles.notice, { color: theme.danger }]}>{notice}</Text>
      ) : null}

      {/* Title */}
      {post.title ? (
        <Text style={[styles.title, { color: theme.ink }]} numberOfLines={2}>
          {post.title}
        </Text>
      ) : null}

      {/* Content → post detail (web wraps body in a link) */}
      <Pressable onPress={() => router.push(`/post/${post.id}`)}>
        <Text style={[styles.content, { color: theme.muted }]}>{post.content}</Text>
      </Pressable>

      {/* Image → post detail */}
      {post.image_url ? (
        <Pressable onPress={() => router.push(`/post/${post.id}`)}>
          <View
            style={[
              styles.imageWrap,
              {
                backgroundColor: theme.surface2,
                borderTopColor: theme.line,
                borderBottomColor: theme.line,
              },
            ]}
          >
          <Image
            source={{ uri: post.image_url }}
            accessibilityLabel="Post image"
            fadeDuration={250}
            onLoad={onImageLoad}
              style={[styles.image, { height: imageHeight ?? 200 }]}
              resizeMode="contain"
            />
          </View>
        </Pressable>
      ) : null}

      {/* Tags */}
      {post.tags.length > 0 ? (
        <View style={styles.tagsRow}>
          {post.tags.map((tag) => (
            <Text
              key={tag}
              style={[
                styles.chip,
                {
                  color: theme.muted,
                  backgroundColor: theme.surface,
                  borderColor: theme.line,
                },
              ]}
            >
              #{tag}
            </Text>
          ))}
        </View>
      ) : null}

      {/* Action row */}
      <View style={[styles.actionsRow, { borderTopColor: theme.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={liked ? "Unlike post" : "Like post"}
          onPress={toggleLike}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
        >
          <FillHeart
            size={20}
            filled={liked}
            activeColor={theme.like}
            inactiveColor={theme.faint}
          />
          {likeCount > 0 ? (
            <Text
              style={[styles.actionCount, { color: liked ? theme.like : theme.faint }]}
            >
              {likeCount}
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View comments"
          onPress={() => router.push(`/post/${post.id}`)}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
        >
          <Icon name="chatbubble-outline" size={20} color={theme.faint} />
          {post.comment_count > 0 ? (
            <Text style={[styles.actionCount, { color: theme.faint }]}>
              {post.comment_count}
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share post"
          onPress={() => {
            setCopied(false);
            setShareOpen(true);
          }}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
        >
          <Icon name="share-outline" size={20} color={theme.faint} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? "Unsave post" : "Save post"}
          onPress={toggleSave}
          disabled={saveBusy}
          style={({ pressed }) => [
            styles.actionBtn,
            pressed && { opacity: 0.6 },
            saveBusy && { opacity: 0.6 },
          ]}
        >
          <FillBookmark
            size={20}
            filled={saved}
            activeColor={theme.like}
            inactiveColor={theme.faint}
          />
        </Pressable>
      </View>

      {/* Share menu */}
      <Modal visible={shareOpen} transparent animationType="fade" onRequestClose={() => setShareOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setShareOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Pressable
              accessibilityRole="button"
              onPress={copyLink}
              style={({ pressed }) => [styles.sheetRow, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.sheetIcon, { backgroundColor: theme.surface2 }]}>
                <Icon name="link-outline" size={16} color={theme.ink} />
              </View>
              <Text style={[styles.sheetLabel, { color: theme.ink }]}>
                {copied ? "Copied!" : "Copy link"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={shareWhatsApp}
              style={({ pressed }) => [styles.sheetRow, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.sheetIcon, { backgroundColor: theme.surface2 }]}>
                <Icon name="logo-whatsapp" size={16} color={theme.ink} />
              </View>
              <Text style={[styles.sheetLabel, { color: theme.ink }]}>
                Share on WhatsApp
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setChatPickerOpen(true)}
              style={({ pressed }) => [styles.sheetRow, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.sheetIcon, { backgroundColor: theme.surface2 }]}>
                <Icon name="send-outline" size={16} color={theme.ink} />
              </View>
              <Text style={[styles.sheetLabel, { color: theme.ink }]}>Share to chat</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShareOpen(false)}
              style={[styles.cancelBtn, { borderColor: theme.line }]}
            >
              <Text style={[styles.cancelText, { color: theme.ink }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Share-to-chat picker */}
      <Modal
        visible={chatPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setChatPickerOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setChatPickerOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.pickerTitle, { color: theme.ink }]}>
              Share to chat
            </Text>
            {conversations.length === 0 ? (
              <Text style={[styles.pickerEmpty, { color: theme.muted }]}>
                No conversations yet. Start one from someone&apos;s profile first.
              </Text>
            ) : (
              conversations.slice(0, 10).map((conv) => {
                const name =
                  conv.type === "group"
                    ? (conv.title ?? "Group chat")
                    : (conv.otherUser?.full_name ||
                        conv.otherUser?.username ||
                        "Direct message");
                return (
                  <Pressable
                    key={conv.id}
                    accessibilityRole="button"
                    disabled={sharing}
                    onPress={() => void shareToChat(conv.id)}
                    style={({ pressed }) => [
                      styles.sheetRow,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Avatar
                      url={conv.type === "group" ? null : conv.otherUser?.avatar_url}
                      name={name}
                      size={32}
                      radius={10}
                    />
                    <Text
                      style={[styles.sheetLabel, { color: theme.ink }]}
                      numberOfLines={1}
                    >
                      {name}
                    </Text>
                  </Pressable>
                );
              })
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => setChatPickerOpen(false)}
              style={[styles.cancelBtn, { borderColor: theme.line }]}
            >
              <Text style={[styles.cancelText, { color: theme.ink }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export const PostCard = memo(PostCardInner);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    padding: spacing.lg,
    ...shadows.card,
  },
  authorRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 14,
    fontWeight: "700",
  },
  username: {
    fontSize: 12,
    marginTop: 1,
  },
  collabLine: {
    fontSize: 12,
    marginTop: 1,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
  },
  pill: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  menuButton: {
    padding: spacing.xs,
  },
  menu: {
    borderRadius: radius.md,
    borderWidth: 1,
    minWidth: 160,
    padding: spacing.xs,
    position: "absolute",
    right: 0,
    top: 32,
    zIndex: 10,
  },
  menuItem: {
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: "600",
  },
  notice: {
    fontSize: 11,
    marginTop: spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    marginTop: spacing.md,
  },
  content: {
    fontSize: 14,
    lineHeight: 24,
    marginTop: 6,
  },
  imageWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -spacing.lg,
    marginTop: spacing.md,
  },
  image: {
    width: "100%",
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: spacing.md,
  },
  chip: {
    borderRadius: radius.full,
    borderWidth: 1,
    fontSize: 12,
    fontWeight: "500",
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  projectCard: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.md,
    padding: spacing.md,
  },
  projectLeft: {
    flex: 1,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  projectTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
  },
  projectLink: {
    fontSize: 12,
    fontWeight: "600",
  },
  actionsRow: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 20,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  actionBtn: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  actionCount: {
    fontSize: 13,
    fontWeight: "700",
  },
  sheetBackdrop: {
    backgroundColor: "rgba(0,0,0,0.6)",
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.sm,
    paddingBottom: spacing.xl,
  },
  sheetRow: {
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  sheetIcon: {
    alignItems: "center",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  sheetLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
  },
  pickerEmpty: {
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
  },
  cancelBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    marginTop: spacing.sm,
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
