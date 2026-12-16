import { useEffect } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ensurePushPermission } from "@/lib/push";
import { TabHeader } from "@/components/ui/TabHeader";
import { ScreenContainer } from "@/components/MobileCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Icon } from "@/components/ui/Icon";
import { font, radius, shadows, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { useConversations, type ConversationRow } from "@/hooks/useConversations";
import { timeAgo } from "@/shared/social-utils";
import { parseShareContent } from "@/shared/messaging";

function displayName(row: ConversationRow): string {
  if (row.type === "group") return row.title ?? "Group chat";
  return (
    row.otherUser?.full_name || row.otherUser?.username || "Direct message"
  );
}

function previewText(row: ConversationRow): string {
  const content = row.lastMessage?.content ?? "";
  const share = parseShareContent(content);
  if (share) return `Shared a ${share.kind}`;
  return content;
}

function ConversationAvatar({ row }: { row: ConversationRow }) {
  const { theme } = useAuth();
  const uri = row.type === "group" ? null : row.otherUser?.avatar_url;
  const initial = (displayName(row).trim().charAt(0) || "?").toUpperCase();
  if (uri) {
    return <Image source={{ uri }} style={styles.avatar} />;
  }
  return (
    <View style={[styles.avatarFallback, { backgroundColor: theme.surface2 }]}>
      <Text style={[styles.avatarInitial, { color: theme.muted }]}>{initial}</Text>
    </View>
  );
}

export default function MessagesScreen() {
  // Appropriate moment for the permission dialog (never on first launch).
  useEffect(() => {
    void ensurePushPermission();
  }, []);
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const { conversations, loading, error, reload } = useConversations(user?.id ?? null);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.paper }}>
        <TabHeader />
        <ScreenContainer>
          <Text style={[styles.title, { color: theme.ink }]}>Messages</Text>
          <LoadingState />
        </ScreenContainer>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.paper }}>
        <TabHeader />
        <ScreenContainer>
          <Text style={[styles.title, { color: theme.ink }]}>Messages</Text>
          <ErrorState message={error} onRetry={reload} />
        </ScreenContainer>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <TabHeader />
      <ScreenContainer>
        <Text style={[styles.title, { color: theme.ink }]}>Messages</Text>
        <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={reload} tintColor={theme.muted} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="chatbubble-outline" size={40} color={theme.faint} />
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              No conversations yet. Visit someone&apos;s profile and tap Message to start chatting.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/chat/${item.id}`)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: theme.surface,
                borderColor: theme.line,
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <ConversationAvatar row={item} />
            <View style={styles.rowBody}>
              <View style={styles.rowTop}>
                <Text
                  style={[styles.rowName, { color: theme.ink }]}
                  numberOfLines={1}
                >
                  {displayName(item)}
                </Text>
                {item.lastMessage ? (
                  <Text style={[styles.rowTime, { color: theme.faint }]}>
                    {timeAgo(item.lastMessage.created_at)}
                  </Text>
                ) : null}
              </View>
              <View style={styles.rowBottom}>
                <Text
                  style={[
                    styles.rowPreview,
                    { color: item.hasUnread ? theme.ink : theme.muted },
                    item.hasUnread && { fontWeight: "700" },
                  ]}
                  numberOfLines={1}
                >
                  {previewText(item) || "Say hello to start the conversation."}
                </Text>
                {item.hasUnread ? (
                  <View style={[styles.dot, { backgroundColor: theme.accent }]} />
                ) : null}
              </View>
            </View>
          </Pressable>
        )}
        />
        </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: font.display,
    fontSize: 28,
    fontWeight: "normal",
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  row: {
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    ...shadows.card,
  },
  avatar: {
    borderRadius: 22,
    height: 44,
    width: 44,
  },
  avatarFallback: {
    alignItems: "center",
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: "700",
  },
  rowBody: {
    flex: 1,
  },
  rowTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rowName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
  },
  rowTime: {
    fontSize: 12,
  },
  rowBottom: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: 2,
  },
  rowPreview: {
    flex: 1,
    fontSize: 13,
  },
  dot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  empty: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
