import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { uploadImageToBucket } from "@/lib/upload";
import { POST_TYPE_LABELS } from "@/shared/social-utils";
import type { PostType } from "@/shared/types";

const TYPE_OPTIONS: { value: PostType; label: string }[] = [
  { value: "normal", label: "Post" },
  { value: "learning_update", label: "Learning Update" },
];

export default function CreatePostScreen() {
  const { user, theme } = useAuth();
  const insets = useSafeAreaInsets();
  const { edit: editId } = useLocalSearchParams<{ edit?: string }>();
  const [postType, setPostType] = useState<PostType>("normal");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(!!editId);

  const needsTitle = postType !== "normal";

  // Edit mode: load the author's own post (mirrors web ?edit=).
  useEffect(() => {
    if (!editId || !user || typeof editId !== "string") {
      setLoadingEdit(false);
      return;
    }
    let active = true;
    void (async () => {
      const { data, error: err } = await supabase
        .from("posts")
        .select("id, author_id, post_type, title, content, image_url, tags")
        .eq("id", editId)
        .eq("author_id", user.id)
        .single();
      if (!active) return;
      if (err || !data) {
        setError("Could not load this post for editing.");
      } else {
        const row = data as unknown as {
          post_type: PostType;
          title: string | null;
          content: string;
          image_url: string | null;
          tags: string[];
        };
        setPostType(row.post_type);
        setTitle(row.title ?? "");
        setContent(row.content);
        setImageUrl(row.image_url ?? "");
        setTagsInput((row.tags ?? []).join(", "));
      }
      setLoadingEdit(false);
    })();
    return () => {
      active = false;
    };
  }, [editId, user]);

  const pickImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    // Bucket `community-media` enforces max 5MB server-side (cannot be
    // raised from the app), so reject larger files here with a clear error.
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setError("Image must be under 5MB (storage limit). Try a smaller photo.");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const publicUrl = await uploadImageToBucket(
        "community-media",
        user!.id,
        asset.uri,
        asset.mimeType
      );
      setImageUrl(publicUrl);
    } catch (e: any) {
      setError(`Upload failed: ${e?.message ?? "unknown"}`);
    }
    setUploading(false);
  }, [user]);

  const submit = useCallback(async () => {
    if (!user || submitting) return;
    setError(null);

    if (!content.trim()) {
      setError("Write something first.");
      return;
    }
    if (content.trim().length > 3000) {
      setError("Post should be under 3000 characters.");
      return;
    }
    if (needsTitle && !title.trim()) {
      setError("Title is required for this post type.");
      return;
    }
    if (title.trim().length > 120) {
      setError("Title should be under 120 characters.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().replace(/^#/, "").toLowerCase())
      .filter(Boolean);
    if (tags.length > 8) {
      setError("Up to 8 tags allowed.");
      return;
    }

    setSubmitting(true);

    if (typeof editId === "string" && editId) {
      const { error: updateError } = await supabase
        .from("posts")
        .update({
          post_type: postType,
          title: needsTitle ? title.trim() : null,
          content: content.trim(),
          image_url: imageUrl || null,
          tags,
        })
        .eq("id", editId)
        .eq("author_id", user.id);
      if (updateError) {
        setError(updateError.message);
        setSubmitting(false);
        return;
      }
    } else {
      const { error: insertError } = await supabase.from("posts").insert({
        author_id: user.id,
        post_type: postType,
        title: needsTitle ? title.trim() : null,
        content: content.trim(),
        image_url: imageUrl || null,
        tags,
      });
      if (insertError) {
        setError(insertError.message);
        setSubmitting(false);
        return;
      }
    }

    setSuccess(true);
    setTimeout(() => {
      router.back();
    }, 800);
  }, [user, submitting, content, title, postType, imageUrl, tagsInput, needsTitle, editId]);

  if (loadingEdit) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper, justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={theme.muted} />
      </View>
    );
  }

  if (success) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper, justifyContent: "center", alignItems: "center" }]}>
        <Icon name="checkmark-circle-outline" size={56} color={theme.success} />
        <Text style={[styles.successText, { color: theme.ink }]}>
          {typeof editId === "string" && editId ? "Post updated" : "Post published"}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: theme.paper }]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.line, paddingTop: insets.top }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Icon name="close-outline" size={22} color={theme.ink} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.ink }]}>
          {typeof editId === "string" && editId ? "Edit Post" : "Create Post"}
        </Text>
        <Pressable
          onPress={submit}
          disabled={submitting || uploading}
          style={styles.headerBtn}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={theme.ink} />
          ) : (
            <Text style={[styles.publishText, { color: theme.accent }]}>Publish</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={[styles.banner, { backgroundColor: theme.dangerSoft }]}>
            <Icon name="alert-circle-outline" size={16} color={theme.danger} />
            <Text style={[styles.bannerText, { color: theme.danger }]}>{error}</Text>
          </View>
        ) : null}

        {/* Post type */}
        <Text style={[styles.label, { color: theme.muted }]}>Post type</Text>
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((opt) => {
            const active = postType === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setPostType(opt.value)}
                style={({ pressed }) => [
                  styles.typeChip,
                  {
                    backgroundColor: active ? theme.accent : theme.surface2,
                    borderColor: active ? theme.accent : theme.line,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={{ color: active ? theme.paper : theme.muted, fontSize: 12, fontWeight: "600" }}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Title (conditional) */}
        {needsTitle ? (
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.muted }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Give it a short title"
              placeholderTextColor={theme.faint}
              style={[styles.input, { backgroundColor: theme.surface2, color: theme.ink }]}
              maxLength={120}
            />
          </View>
        ) : null}

        {/* Content */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.muted }]}>Content</Text>
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Share what you're learning or building..."
            placeholderTextColor={theme.faint}
            style={[styles.input, styles.textarea, { backgroundColor: theme.surface2, color: theme.ink }]}
            multiline
            textAlignVertical="top"
            maxLength={3000}
          />
          <Text style={[styles.charCount, { color: theme.faint }]}>{content.length}/3000</Text>
        </View>

        {/* Image */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.muted }]}>Image (optional)</Text>
          {imageUrl ? (
            <View style={styles.imagePreview}>
              <Image source={{ uri: imageUrl }} style={styles.previewImage} resizeMode="cover" />
              <Pressable
                onPress={() => setImageUrl("")}
                style={styles.removeImageBtn}
              >
                <Icon name="close-circle" size={24} color="#ffffff" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={pickImage}
              disabled={uploading}
              style={({ pressed }) => [
                styles.imagePicker,
                { borderColor: theme.line, backgroundColor: theme.surface2 },
                pressed && { opacity: 0.7 },
              ]}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={theme.muted} />
              ) : (
                <>
                  <Icon name="image-outline" size={24} color={theme.faint} />
                  <Text style={{ color: theme.muted, fontSize: 13, fontWeight: "500" }}>
                    Pick from gallery
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>

        {/* Tags */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.muted }]}>Tags (comma separated)</Text>
          <TextInput
            value={tagsInput}
            onChangeText={setTagsInput}
            placeholder="python, learning, ai"
            placeholderTextColor={theme.faint}
            style={[styles.input, { backgroundColor: theme.surface2, color: theme.ink }]}
            autoCapitalize="none"
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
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
  publishText: {
    fontSize: 16,
    fontWeight: "700",
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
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
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  typeRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  typeChip: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  field: {
    marginBottom: spacing.lg,
  },
  input: {
    borderRadius: radius.sm,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  textarea: {
    minHeight: 120,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  charCount: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "right",
  },
  imagePreview: {
    borderRadius: radius.md,
    height: 200,
    overflow: "hidden",
  },
  previewImage: {
    height: 200,
    width: "100%",
  },
  removeImageBtn: {
    position: "absolute",
    right: 8,
    top: 8,
  },
  imagePicker: {
    alignItems: "center",
    borderRadius: radius.md,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: spacing.sm,
    justifyContent: "center",
    paddingVertical: 32,
  },
  successText: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: spacing.md,
  },
});
