// Fallback for formats without an in-app renderer yet (legacy .doc/.ppt/.xls,
// .pptx, and anything else). Honest state + local Share / Open-with via the
// Android Sharesheet — never a network dead end.

import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Sharing from "expo-sharing";
import { Icon } from "@/components/ui/Icon";
import { MobileButton } from "@/components/MobileButton";
import { radius, spacing, font } from "@/lib/theme";
import { sectionLabel } from "@/lib/files/sections";
import type { SectionKey } from "@/lib/files/types";

const PREVIEWABLE_NOTE: Partial<Record<SectionKey, string>> = {
  archives: "Archive previews are coming soon — you can still share the file.",
};

export function UnsupportedPreview({
  name,
  section,
  uri,
  mime,
  theme,
  note,
}: {
  name: string;
  section: SectionKey;
  uri: string;
  mime: string | null;
  theme: any;
  /** Optional specific explanation (e.g. "file too large to render in-app"). */
  note?: string;
}) {
  const share = async () => {
    try {
      if (!(await Sharing.isAvailableAsync())) return;
      await Sharing.shareAsync(uri, { dialogTitle: name, mimeType: mime ?? undefined });
    } catch {
      // Dismissed — nothing to do.
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.surface2 }]}>
        <Icon name="document-attach-outline" size={48} color={theme.muted} />
      </View>

      <Text style={[styles.name, { color: theme.ink }]} numberOfLines={3}>
        {name}
      </Text>
      <Text style={[styles.type, { color: theme.faint }]}>
        {sectionLabel(section)} · in-app preview not available yet
      </Text>

      <Text style={[styles.body, { color: theme.muted }]}>
        {note ?? PREVIEWABLE_NOTE[section] ??
          "This format needs a renderer we haven't shipped yet. The file stays on your device — send it to another app to view it."}
      </Text>

      <View style={styles.actions}>
        <MobileButton label="Share" onPress={() => void share()} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Why is preview unavailable?"
        hitSlop={8}
        style={styles.why}
      >
        <Icon name="information-circle-outline" size={16} color={theme.faint} />
        <Text style={[styles.whyText, { color: theme.faint }]}>
          Previewing runs entirely on this device — no uploads, no servers.
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", flex: 1, justifyContent: "center", padding: spacing.xl },
  iconWrap: {
    alignItems: "center",
    borderRadius: radius.xl,
    height: 104,
    justifyContent: "center",
    marginBottom: spacing.lg,
    width: 104,
  },
  name: {
    fontFamily: font.display,
    fontSize: 20,
    fontWeight: "normal",
    maxWidth: "100%",
    textAlign: "center",
  },
  type: { fontSize: 12, fontWeight: "600", marginTop: 6 },
  body: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.lg,
    maxWidth: 320,
    textAlign: "center",
  },
  actions: { marginTop: spacing.xl, width: 220 },
  why: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    marginTop: spacing.xl,
    maxWidth: 320,
  },
  whyText: { flex: 1, fontSize: 11, lineHeight: 15 },
});
