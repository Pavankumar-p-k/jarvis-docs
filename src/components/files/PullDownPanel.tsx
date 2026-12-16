// Google-Files-style pull-down panel: drag the search row down to reveal
// the storage summary, drag up to collapse. Tap toggles too.
// Purely local — the storage figures come from expo-file-system.

import { useEffect } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Paths } from "expo-file-system";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { formatSize } from "@/lib/files/format";

const SEARCH_H = 48;
const PANEL_MAX = 132;
const SNAP = 44;

type Props = {
  theme: any;
  query: string;
  onQuery: (q: string) => void;
  totalFiles: number;
  expanded: boolean;
  onExpandedChange: (v: boolean) => void;
  onAddFolder: () => void;
};

export function PullDownPanel({
  theme,
  query,
  onQuery,
  totalFiles,
  expanded,
  onExpandedChange,
  onAddFolder,
}: Props) {
  const height = useSharedValue(expanded ? PANEL_MAX : SEARCH_H);

  useEffect(() => {
    height.value = withTiming(expanded ? PANEL_MAX : SEARCH_H, { duration: 220 });
  }, [expanded, height]);

  const dragStart = useSharedValue(SEARCH_H);
  const dragging = useSharedValue(false);

  const setExpanded = (v: boolean) => {
    if (v !== expanded) onExpandedChange(v);
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .onBegin(() => {
      dragging.value = true;
      dragStart.value = height.value;
    })
    .onUpdate((e) => {
      const next = Math.min(PANEL_MAX, Math.max(SEARCH_H, dragStart.value + e.translationY));
      height.value = next;
    })
    .onEnd(() => {
      dragging.value = false;
      const shouldExpand = height.value > SNAP + SEARCH_H / 2;
      height.value = withTiming(shouldExpand ? PANEL_MAX : SEARCH_H, { duration: 200 });
      runOnJS(setExpanded)(shouldExpand);
    })
    .onFinalize(() => {
      dragging.value = false;
    });

  const panelStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: "hidden",
  }));

  const toggle = () => setExpanded(!expanded);

  // Local device storage only (no network, no analytics).
  const total = Paths.totalDiskSpace ?? 0;
  const free = Paths.availableDiskSpace ?? 0;
  const used = Math.max(0, total - free);
  const ratio = total > 0 ? Math.min(1, used / total) : 0;

  return (
    <Animated.View style={[styles.panel, panelStyle]}>
      <GestureDetector gesture={pan}>
        <View style={[styles.searchRow, { backgroundColor: theme.surface2 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a folder to Files"
            onPress={onAddFolder}
            style={styles.iconBtn}
            hitSlop={8}
          >
            <Icon name="folder-open-outline" size={20} color={theme.muted} />
          </Pressable>
          <TextInput
            value={query}
            onChangeText={onQuery}
            placeholder="Search files"
            placeholderTextColor={theme.faint}
            style={[styles.input, { color: theme.ink }]}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel="Search files"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => onQuery("")}
              style={styles.iconBtn}
              hitSlop={8}
            >
              <Icon name="close-circle" size={18} color={theme.faint} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={expanded ? "Collapse storage summary" : "Expand storage summary"}
              onPress={toggle}
              style={styles.iconBtn}
              hitSlop={8}
            >
              <Icon
                name={expanded ? "chevron-up" : "chevron-down"}
                size={18}
                color={theme.faint}
              />
            </Pressable>
          )}
        </View>
      </GestureDetector>

      {/* Revealed by pulling the search row down. */}
      <View style={styles.body}>
        <View style={styles.storageHead}>
          <Text style={[styles.storageLabel, { color: theme.muted }]}>
            {`${formatSize(used)} used of ${formatSize(total)}`}
          </Text>
          <Text style={[styles.storageCount, { color: theme.faint }]}>
            {`${totalFiles} file${totalFiles === 1 ? "" : "s"}`}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <View
            style={[
              styles.fill,
              { backgroundColor: ratio > 0.9 ? theme.danger : theme.accent, width: `${ratio * 100}%` },
            ]}
          />
        </View>
        <Text style={[styles.hint, { color: theme.faint }]}>
          All files stay on this device — Files works offline.
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  searchRow: {
    alignItems: "center",
    borderRadius: radius.full,
    flexDirection: "row",
    height: SEARCH_H,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    height: 36,
    width: 36,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingHorizontal: spacing.sm,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  storageHead: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  storageLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  storageCount: {
    fontSize: 12,
  },
  track: {
    borderRadius: radius.full,
    height: 8,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
  fill: {
    borderRadius: radius.full,
    height: "100%",
  },
  hint: {
    fontSize: 11,
    marginTop: spacing.sm,
    textAlign: "center",
  },
});
