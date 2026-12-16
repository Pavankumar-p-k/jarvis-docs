import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Avatar } from "@/components/ui/Avatar";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Icon } from "@/components/ui/Icon";
import { font, radius, shadows, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { useNotifications } from "@/hooks/useNotifications";
import type { NotificationWithActor } from "@/shared/types";
import { timeAgo } from "@/shared/social-utils";

function notificationText(notification: NotificationWithActor): {
  text: string;
  target: (() => void) | null;
} {
  const actorName =
    notification.profiles?.full_name || notification.profiles?.username || "Someone";
  switch (notification.type) {
    case "follow":
      return {
        text: `${actorName} is now attached to you.`,
        target: notification.profiles?.id
          ? () => router.push(`/u/${notification.profiles?.id}`)
          : null,
      };
    case "like":
      return {
        text: `${actorName} liked your post.`,
        target: notification.entity_id
          ? () => router.push(`/post/${notification.entity_id}`)
          : null,
      };
    case "comment":
      return {
        text: `${actorName} commented: "${notification.body ?? ""}"`,
        target: notification.entity_id
          ? () => router.push(`/post/${notification.entity_id}`)
          : null,
      };
    case "message":
      return {
        text: `New message from ${actorName}.`,
        target: notification.entity_id
          ? () => router.push(`/chat/${notification.entity_id}`)
          : () => router.push("/messages"),
      };
    case "group_invite":
      return {
        text: `${actorName} added you to a group.`,
        target: () => router.push("/messages"),
      };
    default:
      return { text: "New notification.", target: null };
  }
}

export default function NotificationsScreen() {
  const { user, theme } = useAuth();
  const { notifications, unreadCount, loading, error, reload, markAllRead, markOneRead } =
    useNotifications(user?.id ?? null);

  if (loading && notifications.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.ink }]}>Notifications</Text>
        {unreadCount > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mark all read"
            onPress={() => void markAllRead()}
            style={[styles.markBtn, { borderColor: theme.line }]}
          >
            <Text style={[styles.markText, { color: theme.ink }]}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <Icon name="notifications-outline" size={32} color={theme.faint} />
            <Text style={[styles.emptyTitle, { color: theme.ink }]}>
              No notifications yet.
            </Text>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              Attach, like, and comment activity shows up here.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const { text, target } = notificationText(item);
          const unread = !item.is_read;
          const open = () => {
            // Instagram-style: opening clears it (RLS allows owners to update).
            if (unread) void markOneRead(item.id);
            target?.();
          };
          return (
            <Pressable
              accessibilityRole="button"
              disabled={!target}
              onPress={open}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.line,
                  borderLeftColor: unread ? theme.ink : theme.line,
                  borderLeftWidth: unread ? 4 : 1,
                },
              ]}
            >
              <Avatar
                url={item.profiles?.avatar_url}
                name={item.profiles?.full_name ?? item.profiles?.username}
                size={36}
              />
              <View style={styles.body}>
                <Text
                  style={[
                    styles.message,
                    { color: unread ? theme.ink : theme.muted },
                    unread && { fontWeight: "700" },
                  ]}
                >
                  {text}
                </Text>
                <Text style={[styles.time, { color: theme.faint }]}>
                  {timeAgo(item.created_at)}
                </Text>
              </View>
              {unread ? (
                <View style={[styles.dot, { backgroundColor: theme.ink }]} />
              ) : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  title: {
    fontFamily: font.display,
    fontSize: 24,
    fontWeight: "normal",
    letterSpacing: -0.3,
  },
  markBtn: {
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  markText: {
    fontSize: 13,
    fontWeight: "600",
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  card: {
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    ...shadows.card,
  },
  body: {
    flex: 1,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  time: {
    fontSize: 11,
    marginTop: 2,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  emptyCard: {
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.xl,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
});
