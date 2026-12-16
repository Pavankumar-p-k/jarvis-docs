import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "@/components/ui/Avatar";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import type { SocialProfile } from "@/shared/types";

export default function FollowersScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const { theme } = useAuth();
  const insets = useSafeAreaInsets();
  const following = mode === "following";
  const [rows, setRows] = useState<SocialProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: err } = following
      ? await supabase
          .from("follows")
          .select("following_id, profiles!follows_following_id_fkey(id, username, full_name, avatar_url)")
          .eq("follower_id", id)
      : await supabase
          .from("follows")
          .select("follower_id, profiles!follows_follower_id_fkey(id, username, full_name, avatar_url)")
          .eq("following_id", id);
    if (err) {
      setError(err.message);
    } else {
      const list = ((data ?? []) as unknown as { profiles: SocialProfile | null }[])
        .map((row) => row.profiles)
        .filter((p): p is SocialProfile => Boolean(p?.id));
      setRows(list);
      setError(null);
    }
    setLoading(false);
  }, [id, following]);

  useEffect(() => {
    void load();
  }, [load]);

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
      <Text style={[styles.title, { color: theme.ink }]}>
        {following ? "Following" : "Followers"}
      </Text>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        ListEmptyComponent={
          <EmptyState
            icon={<Icon name="people-outline" size={48} color={theme.faint} />}
            title={following ? "Not following anyone yet" : "No followers yet"}
            description={
              following
                ? "Accounts they attach with will show up here."
                : "Accounts attached with them will show up here."
            }
          />
        }
        renderItem={({ item }: { item: SocialProfile }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/u/${item.id}`)}
            style={styles.row}
          >
            <Avatar url={item.avatar_url} name={item.full_name ?? item.username} size={44} />
            <View style={styles.body}>
              <Text style={[styles.name, { color: theme.ink }]} numberOfLines={1}>
                {item.full_name || "Student"}
              </Text>
              {item.username ? (
                <Text style={[styles.sub, { color: theme.faint }]} numberOfLines={1}>
                  @{item.username}
                </Text>
              ) : null}
            </View>
            <Icon name="chevron-forward-outline" size={16} color={theme.faint} />
          </Pressable>
        )}
      />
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
    marginBottom: spacing.md,
  },
  row: {
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  body: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
  },
  sub: {
    fontSize: 13,
    marginTop: 1,
  },
});
