import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, RefreshControl, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileContent } from "@/components/profile/ProfileContent";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { useAuth } from "@/providers/AuthProvider";
import { useProfile, useFollow, useFollowCounts } from "@/hooks/useProfile";
import { spacing } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import { friendlyDirectMessageError } from "@/shared/messaging";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const { profile, loading, error, reload } = useProfile(id ?? null);
  const isOwn = user?.id === profile?.id;
  const { isFollowing, isToggling, error: followError, toggle } = useFollow(
    !isOwn && profile ? profile.id : null
  );
  const { followers, following, reload: reloadCounts } = useFollowCounts(profile?.id ?? null);
  const [messaging, setMessaging] = useState(false);
  const [postCount, setPostCount] = useState(0);

  const handleCounts = useCallback((posts: number) => {
    setPostCount(posts);
  }, []);

  const handleToggleFollow = useCallback(async () => {
    await toggle();
    reloadCounts();
  }, [toggle, reloadCounts]);

  const handleRefresh = useCallback(() => {
    reload();
    reloadCounts();
  }, [reload, reloadCounts]);

  const [messageError, setMessageError] = useState<string | null>(null);

  const handleMessage = useCallback(async () => {
    if (!user || !profile || messaging) return;
    setMessaging(true);
    setMessageError(null);
    const { data: conversationId, error: err } = await supabase.rpc(
      "get_or_create_direct_conversation",
      { other_user: profile.id }
    );
    setMessaging(false);
    if (!err && conversationId) {
      router.push(`/chat/${conversationId as string}`);
    } else {
      setMessageError(friendlyDirectMessageError(err));
    }
  }, [user, profile, messaging]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <ErrorState onRetry={reload} />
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
        <RefreshControl refreshing={loading} onRefresh={handleRefresh} tintColor={theme.muted} />
      }
      showsVerticalScrollIndicator={false}
    >
      <ProfileHeader
        profile={profile}
        isOwn={isOwn}
        isFollowing={isFollowing}
        isToggling={isToggling}
        followError={followError}
        messageError={messageError}
        messaging={messaging}
        onToggleFollow={handleToggleFollow}
        onEditProfile={() => {}}
        onMessage={handleMessage}
        followers={followers}
        following={following}
        postCount={postCount}
        onFollowersPress={() => router.push({ pathname: "/followers/[id]", params: { id: profile.id } })}
        onFollowingPress={() => router.push({ pathname: "/followers/[id]", params: { id: profile.id, mode: "following" } })}
      />

      <View style={styles.contentSection}>
        <ProfileContent
          profileId={profile.id}
          isOwn={isOwn}
          theme={theme}
          onCounts={handleCounts}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  contentSection: {
    marginTop: spacing.xl,
  },
});
