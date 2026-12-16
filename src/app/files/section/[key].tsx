// One category of files: grid with sort options and long-press multi-select
// (share / delete), mirroring Google Files' section screens.

import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { Icon } from "@/components/ui/Icon";
import { FileTile } from "@/components/files/FileTile";
import { MobileButton } from "@/components/MobileButton";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { useFilesIndex } from "@/lib/files/useFilesIndex";
import { sectionLabel, SECTIONS } from "@/lib/files/sections";
import { formatSize } from "@/lib/files/format";
import type { FileEntry, SectionKey } from "@/lib/files/types";

type SortKey = "newest" | "oldest" | "name" | "size";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "name", label: "Name" },
  { key: "size", label: "Size" },
];

function sortEntries(entries: FileEntry[], sort: SortKey): FileEntry[] {
  const list = [...entries];
  switch (sort) {
    case "oldest":
      return list.sort((a, b) => (a.modifiedAt ?? 0) - (b.modifiedAt ?? 0));
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    case "size":
      return list.sort((a, b) => b.size - a.size);
    default:
      return list.sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0));
  }
}

export default function SectionScreen() {
  const { theme } = useAuth();
  const { key } = useLocalSearchParams<{ key: string }>();
  const section = (key as SectionKey) ?? "other";
  const { entries, rescan, scanning } = useFilesIndex();

  const [sort, setSort] = useState<SortKey>("newest");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const sectionEntries = useMemo(
    () => sortEntries(entries.filter((e) => e.section === section), sort),
    [entries, section, sort]
  );

  const selectionMode = selected.size > 0;
  const selectionSize = useMemo(
    () => sectionEntries.filter((e) => selected.has(e.id)).reduce((sum, e) => sum + e.size, 0),
    [sectionEntries, selected]
  );

  const openFile = useCallback((entry: FileEntry) => {
    router.push({
      pathname: "/files/preview",
      params: {
        uri: entry.uri,
        name: entry.name,
        mime: entry.mime ?? "",
        size: String(entry.size),
        section: entry.section,
        modifiedAt: String(entry.modifiedAt ?? 0),
      },
    } as any);
  }, []);

  const toggle = useCallback((entry: FileEntry) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(entry.id)) next.delete(entry.id);
      else next.add(entry.id);
      return next;
    });
  }, []);

  const shareSelected = useCallback(async () => {
    const targets = sectionEntries.filter((e) => selected.has(e.id));
    if (targets.length === 0) return;
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) return;
      // One at a time: expo-sharing hands a single file to the Sharesheet.
      for (const target of targets.slice(0, 10)) {
        await Sharing.shareAsync(target.uri, { dialogTitle: target.name, mimeType: target.mime ?? undefined });
      }
    } catch {
      // User dismissed the sheet — nothing to do.
    }
  }, [sectionEntries, selected]);

  const deleteSelected = useCallback(async () => {
    const targets = sectionEntries.filter((e) => selected.has(e.id));
    if (targets.length === 0) return;
    try {
      if (targets[0].source === "saf") {
        const SafScan = await import("expo-saf-scan");
        await SafScan.deleteAsync(targets.map((t) => t.uri));
      } else {
        const { Asset } = await import("expo-media-library");
        await Asset.delete(targets.map((t) => new Asset(t.id)));
      }
      setSelected(new Set());
      await rescan();
    } catch {
      // Some providers refuse deletion — rescan leaves the list truthful.
      await rescan();
    }
  }, [sectionEntries, rescan]);

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      {/* Sort + count row */}
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sorts}>
          {SORTS.map((option) => {
            const active = sort === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSort(option.key)}
                style={[
                  styles.sortChip,
                  { backgroundColor: active ? theme.ink : theme.surface, borderColor: theme.line },
                ]}
              >
                <Text style={{ color: active ? theme.paper : theme.muted, fontSize: 12, fontWeight: "600" }}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel="Rescan" onPress={() => void rescan()} hitSlop={8}>
          <Icon name="refresh" size={18} color={scanning ? theme.faint : theme.muted} />
        </Pressable>
      </View>

      {sectionEntries.length === 0 ? (
        <View style={styles.empty}>
          <Icon name={SECTIONS.find((s) => s.key === section)?.icon as any} size={48} color={theme.faint} />
          <Text style={[styles.emptyTitle, { color: theme.ink }]}>No {sectionLabel(section).toLowerCase()}</Text>
          <Text style={[styles.emptyBody, { color: theme.muted }]}>
            {scanning ? "Scanning this device…" : "Nothing in this category yet."}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.count, { color: theme.faint }]}>
            {`${sectionEntries.length} item${sectionEntries.length === 1 ? "" : "s"}`}
          </Text>
          <View style={styles.grid}>
            {sectionEntries.map((entry) => (
              <FileTile
                key={entry.id}
                entry={entry}
                theme={theme}
                selectionMode={selectionMode}
                selected={selected.has(entry.id)}
                onPress={() => (selectionMode ? toggle(entry) : openFile(entry))}
                onLongPress={() => toggle(entry)}
              />
            ))}
          </View>
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      {/* Multi-select action bar */}
      {selectionMode ? (
        <View style={[styles.actionBar, { backgroundColor: theme.surface, borderTopColor: theme.line }]}>
          <View style={styles.actionInfo}>
            <Text style={[styles.actionCount, { color: theme.ink }]}>{`${selected.size} selected`}</Text>
            <Text style={[styles.actionSize, { color: theme.faint }]}>{formatSize(selectionSize)}</Text>
          </View>
          <MobileButton label="Share" variant="ghost" onPress={() => void shareSelected()} />
          <MobileButton label="Delete" variant="ghost" onPress={() => void deleteSelected()} />
          <Pressable accessibilityRole="button" accessibilityLabel="Clear selection" onPress={() => setSelected(new Set())} hitSlop={8}>
            <Icon name="close" size={20} color={theme.muted} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toolbar: {
    alignItems: "center",
    gap: spacing.md,
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  sorts: { gap: spacing.sm, flex: 1 },
  sortChip: {
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  count: { fontSize: 12, fontWeight: "600", marginBottom: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  empty: { alignItems: "center", flex: 1, gap: spacing.sm, justifyContent: "center", padding: spacing.xl },
  emptyTitle: { fontSize: 16, fontWeight: "700", marginTop: spacing.sm },
  emptyBody: { fontSize: 13, textAlign: "center" },
  actionBar: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  actionInfo: { flex: 1 },
  actionCount: { fontSize: 14, fontWeight: "700" },
  actionSize: { fontSize: 11, marginTop: 2 },
});
