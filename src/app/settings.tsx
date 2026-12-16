import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { font, radius, spacing } from "@/lib/theme";
import { useAuth, type ThemeChoice } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { unregisterDevicePushToken } from "@/lib/push";
import {
  getChatHeadsEnabled,
  isBubbleSupported,
  openSystemBubbleSettings,
  setChatHeadsEnabled,
} from "@/lib/chatheads";
import type { SocialProfile } from "@/shared/types";

type Privacy = "everyone" | "followers";

export default function SettingsScreen() {
  const { user, theme, themeChoice, setThemeChoice } = useAuth();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [privacy, setPrivacy] = useState<Privacy>("everyone");
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyMessage, setPrivacyMessage] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityMessage, setSecurityMessage] = useState<string | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [chatHeads, setChatHeads] = useState(false);
  const bubblesSupported = isBubbleSupported();

  useEffect(() => {
    void getChatHeadsEnabled().then(setChatHeads).catch(() => undefined);
  }, []);

  const toggleChatHeads = useCallback(async () => {
    const next = !chatHeads;
    setChatHeads(next);
    await setChatHeadsEnabled(next);
    if (next) {
      await openSystemBubbleSettings();
    }
  }, [chatHeads]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase
      .from("profiles")
      .select("role, message_privacy")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (!active || !data) return;
        const row = data as unknown as Pick<SocialProfile, "role" | "message_privacy">;
        setProfile(row as SocialProfile);
        setPrivacy(row.message_privacy === "followers" ? "followers" : "everyone");
      });
    return () => {
      active = false;
    };
  }, [user]);

  const changePrivacy = useCallback(
    async (next: Privacy) => {
      if (!user || privacyBusy) return;
      setPrivacyBusy(true);
      const { error } = await supabase
        .from("profiles")
        .update({ message_privacy: next })
        .eq("id", user.id);
      if (error) {
        setPrivacyMessage(error.message);
      } else {
        setPrivacy(next);
        setPrivacyMessage(
          next === "followers"
            ? "Only people attached with you can start new chats."
            : "Anyone can start a chat with you."
        );
      }
      setPrivacyBusy(false);
    },
    [user, privacyBusy]
  );

  const updatePassword = useCallback(async () => {
    setSecurityMessage(null);
    if (!newPassword || newPassword.length < 8) {
      setSecurityMessage("Password should be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityMessage("Passwords do not match.");
      return;
    }
    setSessionBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setSecurityMessage(error.message);
    } else {
      setSecurityMessage("Password updated.");
      setNewPassword("");
      setConfirmPassword("");
    }
    setSessionBusy(false);
  }, [newPassword, confirmPassword]);

  const signOutAll = useCallback(async () => {
    setSessionBusy(true);
    if (user) await unregisterDevicePushToken(user.id);
    await supabase.auth.signOut({ scope: "global" });
    setSessionBusy(false);
  }, [user]);

  const signOut = useCallback(async () => {
    setSessionBusy(true);
    if (user) await unregisterDevicePushToken(user.id);
    await supabase.auth.signOut();
    setSessionBusy(false);
  }, [user]);

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.paper }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: theme.ink }]}>Settings</Text>

      {/* Account */}
      <View style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <Text style={[styles.cardTitle, { color: theme.ink }]}>Account</Text>
        <Text style={[styles.cardText, { color: theme.muted }]}>{user.email}</Text>
        <Text style={[styles.cardSub, { color: theme.faint }]}>
          Role: {profile?.role === "admin" ? "Admin / Mentor" : "Student"}
        </Text>
      </View>

      {/* Saved */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open saved items"
        onPress={() => router.push("/bookmarks")}
        style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}
      >
        <View style={styles.savedRow}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.ink }]}>Saved</Text>
            <Text style={[styles.cardSub, { color: theme.muted }]}>
              Your saved tools, posts, and resources.
            </Text>
          </View>
          <Text style={[styles.openLink, { color: theme.ink }]}>Open →</Text>
        </View>
      </Pressable>

      {/* Floating chat heads */}
      <View style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <View style={styles.savedRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.ink }]}>Floating chat heads</Text>
            <Text style={[styles.cardSub, { color: theme.muted }]}>
              {bubblesSupported
                ? "Show new messages in floating bubbles, even in other apps."
                : "Requires Android 11 or newer."}
            </Text>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: chatHeads }}
            accessibilityLabel="Floating chat heads"
            disabled={!bubblesSupported}
            onPress={() => void toggleChatHeads()}
            style={[
              styles.switch,
              {
                backgroundColor: chatHeads ? theme.accent : theme.line,
                opacity: bubblesSupported ? 1 : 0.4,
              },
            ]}
          >
            <View
              style={[
                styles.knob,
                {
                  backgroundColor: theme.paper,
                  alignSelf: chatHeads ? "flex-end" : "flex-start",
                },
              ]}
            />
          </Pressable>
        </View>
        {chatHeads && bubblesSupported ? (
          <Pressable accessibilityRole="button" onPress={() => void openSystemBubbleSettings()}>
            <Text style={[styles.openLink, { color: theme.ink }]}>System bubble settings →</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Message privacy */}
      <View style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <Text style={[styles.cardTitle, { color: theme.ink }]}>Who can message you</Text>
        <Text style={[styles.cardSub, { color: theme.muted }]}>
          Attaches-only means strangers must attach with you before starting a chat. Ongoing
          chats always keep working.
        </Text>
        <View style={[styles.segmented, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {(
            [
              { key: "everyone", label: "Everyone" },
              { key: "followers", label: "Attaches" },
            ] as const
          ).map((opt) => {
            const active = privacy === opt.key;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="tab"
                disabled={privacyBusy}
                onPress={() => void changePrivacy(opt.key)}
                style={[styles.segButton, active && { backgroundColor: theme.ink }]}
              >
                <Text style={[styles.segText, { color: active ? theme.paper : theme.muted }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {privacyMessage ? (
          <Text style={[styles.cardSub, { color: theme.muted }]}>{privacyMessage}</Text>
        ) : null}
      </View>

      {/* Appearance */}
      <View style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <Text style={[styles.cardTitle, { color: theme.ink }]}>Appearance</Text>
        <View style={[styles.segmented, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {(
            [
              { key: "light", label: "Light" },
              { key: "dark", label: "Dark" },
              { key: "system", label: "System" },
            ] as const
          ).map((opt) => {
            const active = themeChoice === opt.key;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="tab"
                onPress={() => setThemeChoice(opt.key as ThemeChoice)}
                style={[styles.segButton, active && { backgroundColor: theme.ink }]}
              >
                <Text style={[styles.segText, { color: active ? theme.paper : theme.muted }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Change password */}
      <View style={[styles.card, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <Text style={[styles.cardTitle, { color: theme.ink }]}>Change password</Text>
        <Text style={[styles.label, { color: theme.muted }]}>New password</Text>
        <TextInput
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="••••••••"
          placeholderTextColor={theme.faint}
          style={[styles.input, { backgroundColor: theme.surface, color: theme.ink, borderColor: theme.line }]}
        />
        <Text style={[styles.label, { color: theme.muted }]}>Confirm new password</Text>
        <TextInput
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="••••••••"
          placeholderTextColor={theme.faint}
          style={[styles.input, { backgroundColor: theme.surface, color: theme.ink, borderColor: theme.line }]}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => void updatePassword()}
          disabled={sessionBusy}
          style={[styles.primaryBtn, { backgroundColor: theme.accent, opacity: sessionBusy ? 0.6 : 1 }]}
        >
          {sessionBusy ? (
            <ActivityIndicator size="small" color={theme.paper} />
          ) : (
            <Text style={[styles.primaryText, { color: theme.paper }]}>Update Password</Text>
          )}
        </Pressable>
        {securityMessage ? (
          <Text style={[styles.cardSub, { color: theme.muted }]}>{securityMessage}</Text>
        ) : null}
      </View>

      {/* Sessions */}
      <View style={styles.sessions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void signOutAll()}
          disabled={sessionBusy}
          style={[styles.ghostBtn, { borderColor: theme.line }]}
        >
          <Text style={[styles.ghostText, { color: theme.ink }]}>Sign out all devices</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          disabled={sessionBusy}
          style={styles.signOutRow}
        >
          <Icon name="log-out-outline" size={16} color={theme.danger} />
          <Text style={[styles.signOutText, { color: theme.danger }]}>Sign out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    fontWeight: "normal",
    letterSpacing: -0.3,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  cardText: {
    fontSize: 14,
  },
  cardSub: {
    fontSize: 12,
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  input: {
    borderRadius: radius.sm,
    borderWidth: 1,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  segmented: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    marginTop: spacing.sm,
    padding: 4,
  },
  segButton: {
    borderRadius: radius.full,
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  segText: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  primaryBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    marginTop: spacing.sm,
    paddingVertical: 12,
  },
  primaryText: {
    fontSize: 14,
    fontWeight: "700",
  },
  sessions: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  ghostBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    paddingVertical: 12,
  },
  ghostText: {
    fontSize: 14,
    fontWeight: "600",
  },
  savedRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  openLink: {
    fontSize: 12,
    fontWeight: "600",
  },
  switch: {
    borderRadius: 9999,
    height: 28,
    justifyContent: "center",
    paddingHorizontal: 3,
    width: 50,
  },
  knob: {
    borderRadius: 9999,
    height: 22,
    width: 22,
  },
  signOutRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    paddingVertical: spacing.sm,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
