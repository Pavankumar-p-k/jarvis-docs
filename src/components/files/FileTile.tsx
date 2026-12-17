// Grid tile for one file: thumbnail when the source can make one cheaply,
// a type icon otherwise. Tapping opens the in-app preview.

import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { formatSize } from "@/lib/files/format";
import type { FileEntry, SectionKey } from "@/lib/files/types";

const SECTION_ICONS: Record<SectionKey, React.ComponentProps<typeof Icon>["name"]> = {
  images: "image-outline",
  videos: "videocam-outline",
  docs: "document-text-outline",
  audio: "musical-notes-outline",
  code: "code-slash-outline",
  archives: "archive-outline",
  downloads: "download-outline",
  other: "document-outline",
};

export const FileTile = memo(function FileTile({
  entry,
  theme,
  selected,
  selectionMode,
  onPress,
  onLongPress,
}: {
  entry: FileEntry;
  theme: any;
  selected?: boolean;
  selectionMode?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const showThumb =
    entry.section === "images" || entry.section === "videos";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.name}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: theme.surface,
          borderColor: selected ? theme.accent : theme.line,
          borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
        },
        pressed && { opacity: 0.75 },
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: theme.surface2 }]}>
        {showThumb ? (
          <Image
            source={{ uri: entry.uri }}
            style={styles.thumbImage}
            contentFit="cover"
            transition={120}
            // Never fetch over the network — local URIs only.
            cachePolicy="memory-disk"
          />
        ) : (
          <Icon name={SECTION_ICONS[entry.section]} size={26} color={theme.muted} />
        )}
        {entry.section === "videos" ? (
          <View style={styles.playBadge}>
            <Icon name="play" size={10} color="#fff" />
          </View>
        ) : null}
        {selectionMode ? (
          <View
            style={[
              styles.check,
              { borderColor: selected ? theme.accent : theme.lineStrong, backgroundColor: selected ? theme.accent : "transparent" },
            ]}
          >
            {selected ? <Icon name="checkmark" size={12} color={theme.paper} /> : null}
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={[styles.name, { color: theme.ink }]}>
        {entry.name}
      </Text>
      <Text numberOfLines={1} style={[styles.meta, { color: theme.faint }]}>
        {entry.size > 0 ? formatSize(entry.size) : entry.section.toUpperCase()}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.md,
    // Fixed 3-up basis; no grow, so a lone tile in the last row doesn't
    // stretch across the whole grid.
    flexBasis: "31%",
    flexGrow: 0,
    flexShrink: 1,
    marginBottom: spacing.md,
    overflow: "hidden",
    padding: spacing.sm,
  },
  thumb: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 84,
    justifyContent: "center",
    marginBottom: spacing.sm,
    overflow: "hidden",
    width: "100%",
  },
  thumbImage: {
    height: "100%",
    width: "100%",
  },
  playBadge: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: radius.full,
    bottom: 6,
    height: 20,
    justifyContent: "center",
    position: "absolute",
    right: 6,
    width: 20,
  },
  check: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    left: 6,
    position: "absolute",
    top: 6,
    width: 20,
  },
  name: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  meta: {
    fontSize: 11,
    marginTop: 2,
  },
});
