import { useCallback } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PostCard } from "@/components/social/PostCard";
import { MobileButton } from "@/components/MobileButton";
import { TabHeader } from "@/components/ui/TabHeader";
import { Avatar } from "@/components/ui/Avatar";
import { FeedLoadingSkeleton } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { useFeed } from "@/hooks/useFeed";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { PostWithAuthor } from "@/shared/types";

export default function HomeScreen() {
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const { posts, loading, refreshing, loadingMore, hasMore, error, refresh, loadMore } =
    useFeed();

  const renderItem = useCallback(
    ({ item, index }: { item: PostWithAuthor; index: number }) => (
      <Animated.View entering={FadeInDown.duration(350).delay(Math.min(index, 5) * 70)}>
        <PostCard post={item} />
      </Animated.View>
    ),
    []
  );

  const keyExtractor = useCallback((item: PostWithAuthor) => item.id, []);

  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <TabHeader />
        <FeedLoadingSkeleton count={4} />
      </View>
    );
  }

  if (error && posts.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <TabHeader />
        <ErrorState onRetry={refresh} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <TabHeader />
      <FlatList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        ListHeaderComponent={
          <Animated.View entering={FadeInDown.duration(350)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create a post"
              onPress={() => router.push("/create-post")}
              style={[
                styles.composer,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <Avatar url={null} name={user?.email ?? "U"} size={40} />
              <Text style={[styles.composerText, { color: theme.faint }]} numberOfLines={1}>
                Share what you&apos;re building...
              </Text>
              <View style={[styles.composerBtn, { backgroundColor: theme.accent }]}>
                <Text style={[styles.composerBtnText, { color: theme.paper }]}>Create</Text>
              </View>
            </Pressable>
          </Animated.View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={<Icon name="document-text-outline" size={48} color={theme.faint} />}
            title="No posts yet"
            description="When people share updates, they'll show up here."
            action={
              <MobileButton label="Create Post" onPress={() => router.push("/create-post")} />
            }
          />
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={theme.muted} />
            </View>
          ) : hasMore ? (
            <View style={styles.footerLoader} />
          ) : posts.length > 0 ? (
            <View style={styles.footerEnd}>
              <Text style={[styles.footerEndText, { color: theme.faint }]}>You're all caught up</Text>
            </View>
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.muted}
            colors={[theme.muted]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  listContent: {
    paddingTop: spacing.md,
  },
  composer: {
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.xs,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
  },
  composerText: {
    flex: 1,
    fontSize: 14,
  },
  composerBtn: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  composerBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  footerLoader: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  footerEnd: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
  },
  footerEndText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
