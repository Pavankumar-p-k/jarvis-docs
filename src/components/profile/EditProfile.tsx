import { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { uploadImageToBucket } from "@/lib/upload";
import type { SocialProfile } from "@/shared/types";

export function EditProfile({
  profile,
  onSaved,
  onCancel,
}: {
  profile: SocialProfile;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pickAvatar = useCallback(async () => {
    if (!user || uploadingAvatar) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 20 * 1024 * 1024) {
      setError("Image must be under 20MB.");
      return;
    }
    setUploadingAvatar(true);
    setError(null);
    try {
      const publicUrl = await uploadImageToBucket(
        "avatars",
        user.id,
        asset.uri,
        asset.mimeType
      );
      // Persist immediately so the avatar is saved even if the user
      // doesn't press Save afterwards.
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", user.id);
      if (updateError) {
        setAvatarUrl(publicUrl);
        setMessage("Avatar uploaded but failed to save. Press Save.");
      } else {
        setAvatarUrl(publicUrl);
        setMessage("Profile photo updated.");
      }
    } catch (e: any) {
      setError(`Avatar upload failed: ${e?.message ?? "unknown"}`);
    }
    setUploadingAvatar(false);
  }, [user, uploadingAvatar]);

  const save = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    setSuccess(false);

    const usernameClean = username.trim().toLowerCase();
    if (usernameClean.length < 3 || usernameClean.length > 24 || !/^[a-z0-9_]+$/.test(usernameClean)) {
      setError("Username must be 3-24 characters (lowercase letters, numbers, underscores).");
      setSaving(false);
      return;
    }

    const { error: err } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || null,
        username: usernameClean,
        bio: bio.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id);

    if (err) {
      setError(err.message);
    } else {
      setSuccess(true);
      setTimeout(() => onSaved(), 600);
    }
    setSaving(false);
  }, [saving, fullName, username, bio, profile.id, onSaved]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: theme.paper }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onCancel} style={styles.headerBtn}>
            <Icon name="close-outline" size={22} color={theme.ink} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.ink }]}>Edit Profile</Text>
          <Pressable
            onPress={save}
            disabled={saving}
            style={styles.headerBtn}
          >
            {saving ? (
              <ActivityIndicator size="small" color={theme.ink} />
            ) : (
              <Text style={[styles.saveText, { color: theme.accent }]}>Save</Text>
            )}
          </Pressable>
        </View>

        {error ? (
          <View style={[styles.banner, { backgroundColor: theme.dangerSoft }]}>
            <Icon name="alert-circle-outline" size={16} color={theme.danger} />
            <Text style={[styles.bannerText, { color: theme.danger }]}>{error}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={[styles.banner, { backgroundColor: theme.surface2 }]}>
            <Icon name="checkmark-circle-outline" size={16} color={theme.success} />
            <Text style={[styles.bannerText, { color: theme.success }]}>Profile saved</Text>
          </View>
        ) : null}

        {message && !error ? (
          <Text style={[styles.note, { color: theme.muted }]}>{message}</Text>
        ) : null}

        {/* Photo */}
        <Section title="Photo" theme={theme}>
          <View style={styles.avatarRow}>
            <Avatar url={avatarUrl || null} name={fullName || username} size={64} />
            <Pressable
              onPress={pickAvatar}
              disabled={uploadingAvatar}
              style={({ pressed }) => [
                styles.photoBtn,
                { borderColor: theme.line },
                pressed && { opacity: 0.7 },
              ]}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color={theme.muted} />
              ) : (
                <Text style={[styles.photoBtnText, { color: theme.ink }]}>
                  {avatarUrl ? "Change photo" : "Add photo"}
                </Text>
              )}
            </Pressable>
          </View>
        </Section>

        {/* Profile */}
        <Section title="Profile" theme={theme}>
          <Field theme={theme} label="Full name" value={fullName} onChange={setFullName} placeholder="Your name" />
          <Field theme={theme} label="Username" value={username} onChange={setUsername} placeholder="username" autoCapitalize="none" />
          <Text style={[styles.hint, { color: theme.faint }]}>
            Your profile: /u/{username.trim().toLowerCase() || "username"}
          </Text>
          <Field theme={theme} label="Bio" value={bio} onChange={setBio} placeholder="Tell us about yourself" multiline />
        </Section>

        <View style={{ height: 60 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children, theme }: { title: string; children: React.ReactNode; theme: any }) {
  return (
    <View style={sectionStyles.section}>
      <Text style={[sectionStyles.title, { color: theme.faint }]}>{title}</Text>
      {children}
    </View>
  );
}

function Field({
  theme,
  label,
  value,
  onChange,
  placeholder,
  multiline,
  autoCapitalize,
}: {
  theme: any;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  multiline?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={fieldStyles.container}>
      <Text style={[fieldStyles.label, { color: theme.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.faint}
        style={[
          fieldStyles.input,
          { backgroundColor: theme.surface2, color: theme.ink },
          multiline && fieldStyles.multiline,
        ]}
        multiline={multiline}
        autoCapitalize={autoCapitalize ?? "sentences"}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  headerBtn: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    minWidth: 44,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "700",
  },
  banner: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: "600",
  },
  note: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  avatarRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
  },
  photoBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  photoBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  hint: {
    fontSize: 12,
    marginBottom: spacing.md,
    marginTop: -spacing.sm,
  },
});

const sectionStyles = StyleSheet.create({
  section: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
});

const fieldStyles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderRadius: radius.sm,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
});
