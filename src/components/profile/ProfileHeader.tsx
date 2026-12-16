import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { shadows, spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { SocialProfile } from "@/shared/types";

export function ProfileHeader({
  profile,
  isOwn,
  isFollowing,
  isToggling,
  followError,
  messageError,
  messaging,
  onToggleFollow,
  onEditProfile,
  onMessage,
  followers,
  following,
  postCount,
  onFollowersPress,
  onFollowingPress,
}: {
  profile: SocialProfile;
  isOwn: boolean;
  isFollowing: boolean;
  isToggling: boolean;
  followError: string | null;
  messageError?: string | null;
  messaging?: boolean;
  onToggleFollow: () => void;
  onEditProfile: () => void;
  onMessage: () => void;
  followers: number;
  following: number;
  postCount: number;
  onFollowersPress?: () => void;
  onFollowingPress?: () => void;
}) {
  const { theme } = useAuth();

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      {/* Settings gear — own profile, like web mobile */}
      {isOwn ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => router.push("/settings")}
          style={styles.gear}
        >
          <Icon name="settings-outline" size={20} color={theme.muted} />
        </Pressable>
      ) : null}
      {/* Identity */}
      <View style={styles.identityRow}>
        <Avatar
          url={profile.avatar_url}
          name={profile.full_name ?? profile.username}
          size={80}
          radius={16}
        />
        <View style={styles.identityInfo}>
          <Text style={[styles.name, { color: theme.ink }]} numberOfLines={1}>
            {profile.full_name || "Student"}
          </Text>
          <Text style={[styles.username, { color: theme.faint }]}>
            @{profile.username ?? "unset"}
          </Text>
          {profile.branch || profile.year || profile.college ? (
            <Text style={[styles.detail, { color: theme.muted }]} numberOfLines={1}>
              {[profile.branch, profile.year, profile.college].filter(Boolean).join(" \u00B7 ")}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Bio */}
      {profile.bio ? <Text style={[styles.bio, { color: theme.muted }]}>{profile.bio}</Text> : null}

      {/* Actions — plain text buttons like web (no icons) */}
      <View style={styles.actions}>
        {isOwn ? (
          <Pressable
            onPress={onEditProfile}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: theme.accent },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.paper }]}>Edit Profile</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              onPress={onToggleFollow}
              disabled={isToggling}
              style={({ pressed }) => [
                isFollowing ? styles.ghostBtn : styles.primaryBtn,
                isFollowing
                  ? { backgroundColor: theme.surface, borderColor: theme.line }
                  : { backgroundColor: theme.accent },
                (pressed || isToggling) && { opacity: 0.7 },
              ]}
            >
              <Text
                style={[
                  isFollowing ? styles.ghostBtnText : styles.primaryBtnText,
                  { color: isFollowing ? theme.ink : theme.paper },
                ]}
              >
                {isFollowing ? "Attached" : "Attach"}
              </Text>
            </Pressable>
            <Pressable
              onPress={onMessage}
              disabled={messaging}
              style={({ pressed }) => [
                styles.ghostBtn,
                { backgroundColor: theme.surface, borderColor: theme.line },
                (pressed || messaging) && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.ghostBtnText, { color: theme.ink }]}>
                {messaging ? "Opening..." : "Message"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
      {followError ? <Text style={[styles.errorText, { color: theme.danger }]}>{followError}</Text> : null}
      {messageError ? <Text style={[styles.errorText, { color: theme.danger }]}>{messageError}</Text> : null}

      {/* Stats */}
      <View style={[styles.statsRow, { borderTopColor: theme.line }]}>
        <StatBlock value={postCount} label="Posts" />
        <StatBlock value={followers} label="Followers" onPress={onFollowersPress} />
        <StatBlock value={following} label="Following" onPress={onFollowingPress} />
      </View>
    </View>
  );
}

function StatBlock({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  const { theme } = useAuth();
  const body = (
    <View style={styles.statBlock}>
      <Text style={[styles.statValue, { color: theme.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.faint }]}>{label}</Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.statBlock}>
      <Text style={[styles.statValue, { color: theme.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.faint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    position: "relative",
    ...shadows.card,
  },
  gear: {
    alignItems: "center",
    borderRadius: 20,
    height: 36,
    justifyContent: "center",
    position: "absolute",
    right: 8,
    top: 8,
    width: 36,
    zIndex: 1,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },
  identityInfo: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  username: {
    fontSize: 14,
    marginTop: 1,
  },
  detail: {
    fontSize: 14,
    marginTop: 4,
  },
  bio: {
    fontSize: 14,
    lineHeight: 24,
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  primaryBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  ghostBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  ghostBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 12,
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
  },
  statBlock: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginTop: 2,
  },
});
