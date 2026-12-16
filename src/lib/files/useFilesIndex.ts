// React hook over the offline file index: opens instantly from cache,
// rescans MediaStore + granted SAF folders on demand.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildIndex,
  loadCachedIndex,
  loadTrees,
  saveIndex,
  saveTrees,
} from "./indexer";
import { getMediaPermission, requestMediaPermission } from "./permissions";
import type { FileEntry, FileIndex } from "./types";
import { EMPTY_INDEX } from "./types";

export type FilesState = {
  index: FileIndex;
  /** A scan is running right now. */
  scanning: boolean;
  /** True when cache was shown first and a rescan is still in flight. */
  stale: boolean;
  /** Media library permission is denied (SAF folders still work). */
  mediaDenied: boolean;
  error: string | null;
};

export function useFilesIndex() {
  const [state, setState] = useState<FilesState>({
    index: EMPTY_INDEX,
    scanning: true,
    stale: false,
    mediaDenied: false,
    error: null,
  });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const scan = useCallback(async (trees: string[]) => {
    setState((s) => ({ ...s, scanning: true, error: null }));
    try {
      const index = await buildIndex(trees);
      if (!mountedRef.current) return;
      await saveIndex(index);
      if (!mountedRef.current) return;
      setState((s) => ({
        ...s,
        index,
        scanning: false,
        stale: false,
        mediaDenied: false,
        error: null,
      }));
    } catch (e: any) {
      if (!mountedRef.current) return;
      setState((s) => ({
        ...s,
        scanning: false,
        stale: false,
        error: e?.message ?? "Could not scan files.",
      }));
    }
  }, []);

  /** First paint: cached index if present, then a background rescan. */
  const refresh = useCallback(async () => {
    const [cached, trees, perm] = await Promise.all([
      loadCachedIndex(),
      loadTrees(),
      getMediaPermission(),
    ]);
    if (!mountedRef.current) return;

    const index = cached ?? EMPTY_INDEX;
    setState((s) => ({
      ...s,
      index,
      // No cache means the first scan is the only path — show it as scanning.
      scanning: !cached,
      stale: Boolean(cached),
      mediaDenied: !perm.media,
      error: null,
    }));

    // Only scan when we can actually see something.
    if (perm.media || trees.length > 0) {
      await scan(trees);
    } else if (mountedRef.current) {
      setState((s) => ({ ...s, scanning: false, stale: false, mediaDenied: true }));
    }
  }, [scan]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Re-request media permission, then rescan. */
  const grantAndScan = useCallback(async () => {
    const perm = await requestMediaPermission();
    if (!mountedRef.current) return;
    const trees = await loadTrees();
    if (perm.media) {
      await scan(trees);
    } else if (mountedRef.current) {
      setState((s) => ({ ...s, mediaDenied: true, scanning: false }));
    }
  }, [scan]);

  /** Ask Android for another folder, persist the grant, rescan. */
  const addFolder = useCallback(
    async (pick: () => Promise<string | null>) => {
      const tree = await pick();
      if (!tree) return false;
      const trees = await loadTrees();
      if (!trees.includes(tree)) {
        const next = [...trees, tree];
        await saveTrees(next);
        await scan(next);
      } else {
        await scan(trees);
      }
      return true;
    },
    [scan]
  );

  const rescan = useCallback(async () => {
    const trees = await loadTrees();
    await scan(trees);
  }, [scan]);

  /** Remove a granted folder from the index. */
  const removeFolder = useCallback(
    async (tree: string) => {
      const trees = (await loadTrees()).filter((t) => t !== tree);
      await saveTrees(trees);
      await scan(trees);
    },
    [scan]
  );

  const entries = state.index.entries;

  return {
    ...state,
    entries,
    refresh,
    rescan,
    grantAndScan,
    addFolder,
    removeFolder,
  };
}

/** Entries of one section, newest first. */
export function entriesIn(entries: FileEntry[], section: FileEntry["section"]): FileEntry[] {
  return entries.filter((e) => e.section === section);
}

/** Recent files (already sorted newest-first by the indexer). */
export function recentEntries(entries: FileEntry[], limit = 60): FileEntry[] {
  return entries.slice(0, limit);
}
