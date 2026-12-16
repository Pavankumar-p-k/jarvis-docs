// Files — an offline, Google-Files-style browser for this device.
// Entry: double-tap the ShowAt branding in the app bar.
// Everything here reads local storage only; no network calls.

import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Icon } from "@/components/ui/Icon";
import { MobileButton } from "@/components/MobileButton";
import { FileTile } from "@/components/files/FileTile";
import { PullDownPanel } from "@/components/files/PullDownPanel";
import { radius, spacing, font } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { useFilesIndex } from "@/lib/files/useFilesIndex";
import { SECTIONS, sectionLabel } from "@/lib/files/sections";
import { groupLabel } from "@/lib/files/format";
import { openAppSettings } from "@/lib/files/permissions";
import type { FileEntry, SectionKey } from "@/lib/files/types";

export default function FilesScreen() {
  const { theme } = useAuth();
  const {
    entries,
    scanning,
    mediaDenied,
    error,
    rescan,
    grantAndScan,
    addFolder,
  } = useFilesIndex();

  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<SectionKey, number>();
    for (const e of entries) map.set(e.section, (map.get(e.section) ?? 0) + 1);
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) => e.name.toLowerCase().includes(q) || (e.path ?? "").toLowerCase().includes(q)
    );
  }, [entries, query]);

  // Recent list grouped by day, like Google Files.
  const groups = useMemo(() => {
    const out: { label: string; items: FileEntry[] }[] = [];
    let current: { label: string; items: FileEntry[] } | null = null;
    for (const entry of filtered.slice(0, 90)) {
      const label = entry.modifiedAt ? groupLabel(entry.modifiedAt) : "Earlier";
      if (!current || current.label !== label) {
        current = { label, items: [] };
        out.push(current);
      }
      current.items.push(entry);
    }
    return out;
  }, [filtered]);

  const openSection = useCallback((key: SectionKey) => {
    router.push({ pathname: "/files/section/[key]", params: { key } } as any);
  }, []);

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

  const pickFolder = useCallback(() => {
    void addFolder(async () => {
      const SafScan = await import("expo-saf-scan");
      if (!SafScan.isAvailable) return null;
      // Open the picker at the shared storage root so the user can reach
      // Download/ and Documents/ (Android blocks picking those directly).
      return SafScan.pickFolderAsync({
        initialUri: SafScan.externalStorageDocumentUri("Download"),
      });
    });
  }, [addFolder]);

  // ---- states -------------------------------------------------------
  if (mediaDenied && entries.length === 0 && !scanning) {
    return (
      <View style={[styles.state, { backgroundColor: theme.paper }]}>
        <Icon name="folder-open-outline" size={56} color={theme.faint} />
        <Text style={[styles.stateTitle, { color: theme.ink }]}>See your files</Text>
        <Text style={[styles.stateBody, { color: theme.muted }]}>
          Files reads this device{" "}
          <Text style={{ fontWeight: "700" }}>offline</Text>. Grant photo and
          file access to list images, videos, docs and more — nothing is ever
          uploaded.
        </Text>
        <MobileButton label="Allow access" onPress={() => void grantAndScan()} />
        <Pressable onPress={() => void openAppSettings()} hitSlop={8}>
          <Text style={[styles.stateLink, { color: theme.muted }]}>Open settings</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <PullDownPanel
        theme={theme}
        query={query}
        onQuery={setQuery}
        totalFiles={entries.length}
        expanded={expanded}
        onExpandedChange={setExpanded}
        onAddFolder={pickFolder}
      />

      {error ? (
        <View style={[styles.errorBar, { backgroundColor: theme.dangerSoft }]}>
          <Icon name="alert-circle-outline" size={16} color={theme.danger} />
          <Text style={[styles.errorText, { color: theme.danger }]} numberOfLines={2}>
            {error}
          </Text>
          <Pressable onPress={() => void rescan()} hitSlop={8}>
            <Text style={[styles.errorRetry, { color: theme.danger }]}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={scanning}
            onRefresh={() => void rescan()}
            tintColor={theme.muted}
            colors={[theme.accent]}
          />
        }
      >
        {/* Section chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {SECTIONS.map((section) => {
            const count = counts.get(section.key) ?? 0;
            return (
              <Pressable
                key={section.key}
                accessibilityRole="button"
                accessibilityLabel={`${section.label}, ${count} files`}
                onPress={() => openSection(section.key)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.line,
                  },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Icon name={section.icon as any} size={16} color={theme.ink} />
                <Text style={[styles.chipLabel, { color: theme.ink }]} numberOfLines={1}>
                  {section.label}
                </Text>
                <Text style={[styles.chipCount, { color: theme.faint }]}>{count}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Recent, grouped by day */}
        {groups.length === 0 ? (
          <View style={styles.empty}>
            <Icon
              name={query ? "search-outline" : "file-tray-outline"}
              size={48}
              color={theme.faint}
            />
            <Text style={[styles.emptyTitle, { color: theme.ink }]}>
              {query ? "No matches" : scanning ? "Scanning this device…" : "No files yet"}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.muted }]}>
              {query
                ? `Nothing named "${query.trim()}".`
                : "Pull down to rescan, or add a folder with the folder icon above."}
            </Text>
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.label} style={styles.group}>
              <Text style={[styles.groupLabel, { color: theme.faint }]}>{group.label}</Text>
              <View style={styles.grid}>
                {group.items.map((entry) => (
                  <FileTile
                    key={entry.id}
                    entry={entry}
                    theme={theme}
                    onPress={() => openFile(entry)}
                  />
                ))}
              </View>
            </View>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  chips: { gap: spacing.sm, paddingBottom: spacing.md, paddingRight: spacing.lg },
  chip: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  chipLabel: { fontSize: 13, fontWeight: "600" },
  chipCount: { fontSize: 12, fontWeight: "700" },
  group: { marginBottom: spacing.lg },
  groupLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  empty: { alignItems: "center", paddingTop: spacing.xxl * 2, gap: spacing.sm },
  emptyTitle: { fontSize: 16, fontWeight: "700", marginTop: spacing.sm },
  emptyBody: { fontSize: 13, textAlign: "center", maxWidth: 280, lineHeight: 19 },
  state: { alignItems: "center", flex: 1, gap: spacing.md, justifyContent: "center", padding: spacing.xl },
  stateTitle: { fontFamily: font.display, fontSize: 24, marginTop: spacing.sm },
  stateBody: { fontSize: 14, lineHeight: 21, maxWidth: 300, textAlign: "center" },
  stateLink: { fontSize: 13, fontWeight: "600", marginTop: spacing.xs },
  errorBar: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  errorText: { flex: 1, fontSize: 12 },
  errorRetry: { fontSize: 12, fontWeight: "700" },
});
