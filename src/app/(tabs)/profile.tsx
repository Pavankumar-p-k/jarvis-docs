import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, RefreshControl, View, Text } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileContent } from "@/components/profile/ProfileContent";
import { EditProfile } from "@/components/profile/EditProfile";
import { TabHeader } from "@/components/ui/TabHeader";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { useAuth } from "@/providers/AuthProvider";
import { useProfile, useFollowCounts } from "@/hooks/useProfile";
import { spacing } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import { unregisterDevicePushToken } from "@/lib/push";

export default function ProfileScreen() {
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const { profile, loading, error, reload } = useProfile(user?.id ?? null);
  const { followers, following, reload: reloadCounts } = useFollowCounts(user?.id ?? null);
  const [editing, setEditing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [postCount, setPostCount] = useState(0);

  const handleCounts = useCallback((posts: number) => {
    setPostCount(posts);
  }, []);

  const handleSaved = useCallback(() => {
    setEditing(false);
    reload();
    reloadCounts();
  }, [reload, reloadCounts]);

  async function signOut() {
    setSigningOut(true);
    if (user) await unregisterDevicePushToken(user.id);
    await supabase.auth.signOut();
    setSigningOut(false);
  }

  if (editing && profile) {
    return (
      <EditProfile
        profile={profile}
        onSaved={handleSaved}
        onCancel={() => setEditing(false)}
      />
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper, paddingTop: insets.top }]}>
        <LoadingState />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper, paddingTop: insets.top }]}>
        <ErrorState onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <TabHeader />
      <ScrollView
        style={{ backgroundColor: theme.paper }}
        contentContainerStyle={[
          styles.content,
          { paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => { reload(); reloadCounts(); }} tintColor={theme.muted} />
        }
        showsVerticalScrollIndicator={false}
      >
      <ProfileHeader
        profile={profile}
        isOwn
        isFollowing={false}
        isToggling={false}
        followError={null}
        onToggleFollow={() => {}}
        onEditProfile={() => setEditing(true)}
        onMessage={() => {}}
        followers={followers}
        following={following}
        postCount={postCount}
        onFollowersPress={() => router.push({ pathname: "/followers/[id]", params: { id: profile.id } })}
        onFollowingPress={() => router.push({ pathname: "/followers/[id]", params: { id: profile.id, mode: "following" } })}
      />

      <View style={styles.contentSection}>
        <ProfileContent profileId={profile.id} isOwn theme={theme} onCounts={handleCounts} />
      </View>

      {/* Sign out */}
      <SignOutButton onPress={signOut} signingOut={signingOut} theme={theme} />
      </ScrollView>
    </View>
  );
}

function SignOutButton({
  onPress,
  signingOut,
  theme,
}: {
  onPress: () => void;
  signingOut: boolean;
  theme: any;
}) {
  return (
    <View style={signOutStyles.container}>
      <SignOutInner onPress={onPress} signingOut={signingOut} theme={theme} />
    </View>
  );
}

function SignOutInner({
  onPress,
  signingOut,
  theme,
}: {
  onPress: () => void;
  signingOut: boolean;
  theme: any;
}) {
  return (
    <Text
      onPress={onPress}
      style={[signOutStyles.text, { color: theme.danger }]}
    >
      {signingOut ? "Signing out..." : "Sign out"}
    </Text>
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

const signOutStyles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginTop: spacing.xxl * 2,
    paddingVertical: spacing.lg,
  },
  text: {
    fontSize: 15,
    fontWeight: "600",
  },
});
