import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  FlatList,
  StyleSheet,
  Keyboard,
} from "react-native";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { TabHeader } from "@/components/ui/TabHeader";
import { CategoryDropdown } from "@/components/explore/CategoryDropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { PostCardSkeleton } from "@/components/ui/LoadingState";
import {
  useExploreBrowse,
  useExploreSearch,
  type ExploreTab,
  type PostResult,
} from "@/hooks/useExplore";
import { font, radius, shadows, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { ToolWithStats } from "@/shared/types";
import { FREE_TYPE_LABELS, TOOL_CATEGORIES } from "@/shared/constants";

const TABS: { key: ExploreTab; label: string; icon: React.ComponentProps<typeof Icon>["name"] }[] = [
  { key: "posts", label: "Posts", icon: "document-text-outline" },
  { key: "tools", label: "Tools", icon: "hammer-outline" },
];

const TAB_CATEGORIES: Record<ExploreTab, string[]> = {
  posts: [],
  tools: [...TOOL_CATEGORIES],
};

const TAB_PLACEHOLDERS: Record<ExploreTab, string> = {
  posts: "Search posts by keyword...",
  tools: "Search tools by name or category...",
};

function browseEmptyText(tab: ExploreTab, category: string): string {
  const inCategory = category === "All" ? null : category;
  switch (tab) {
    case "tools":
      return `No tools in ${inCategory ?? "the catalog"} yet.`;
    case "posts":
      return "No posts yet.";
  }
}

const TAB_EMPTY_SEARCH: Record<ExploreTab, (q: string) => string> = {
  tools: (q) => `No tools match "${q}".`,
  posts: (q) => `No posts match "${q}".`,
};

const DROPDOWN_LABELS: Record<ExploreTab, string> = {
  tools: "Category",
  posts: "Category",
};

export function ExploreClient() {
  const { user, theme } = useAuth();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ExploreTab>("posts");
  const [category, setCategory] = useState("All");
  const inputRef = useRef<TextInput>(null);

  const isSearchMode = debouncedQuery.length >= 2;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const categories = TAB_CATEGORIES[activeTab];

  const browse = useExploreBrowse(
    isSearchMode ? "tools" : activeTab,
    isSearchMode ? "All" : category
  );
  const search = useExploreSearch(isSearchMode ? debouncedQuery : "");

  function switchTab(tab: ExploreTab) {
    setActiveTab(tab);
    setCategory("All");
    Keyboard.dismiss();
  }

  function clearSearch() {
    setQuery("");
    setDebouncedQuery("");
    inputRef.current?.focus();
  }

  const currentLoading = isSearchMode ? search.loading : browse.loading;
  const currentError = isSearchMode ? search.error : browse.error;

  const tabCounts: Record<ExploreTab, number> = {
    tools: isSearchMode ? search.tools.length : browse.tools.length,
    posts: isSearchMode ? search.posts.length : browse.posts.length,
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <TabHeader />
      <Animated.View entering={FadeInDown.duration(350)} style={styles.pageHead}>
        <Text style={[styles.pageTitle, { color: theme.ink }]}>Explore</Text>
        <Text style={[styles.pageSub, { color: theme.muted }]}>
          Browse by category or search for anything across the community.
        </Text>
      </Animated.View>

      {/* Search input */}
      <View
        style={[
          styles.searchContainer,
          { backgroundColor: theme.surface2, borderBottomColor: theme.line },
        ]}
      >
        <Icon name="search-outline" size={16} color={theme.faint} style={{ marginRight: spacing.sm }} />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder={TAB_PLACEHOLDERS[activeTab]}
          placeholderTextColor={theme.faint}
          style={[styles.searchInput, { color: theme.ink }]}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Search the community"
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={clearSearch}
            style={styles.clearButton}
          >
            <Text style={{ color: theme.muted, fontSize: 16 }}>x</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { borderBottomColor: theme.line }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => switchTab(tab.key)}
                style={({ pressed }) => [
                  styles.tab,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.line,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Icon
                  name={tab.icon}
                  size={16}
                  color={active ? theme.paper : theme.muted}
                />
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: active ? theme.paper : theme.muted,
                    },
                  ]}
                >
                  {tab.label}
                  {isSearchMode ? ` (${tabCounts[tab.key]})` : ""}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Category dropdown (browse mode only) — mirrors web */}
      {!isSearchMode && categories.length > 0 ? (
        <View style={styles.dropdownWrap}>
          <CategoryDropdown
            label={DROPDOWN_LABELS[activeTab]}
            categories={categories}
            value={category}
            onChange={setCategory}
          />
        </View>
      ) : null}

      {/* Content */}
      {currentError && !currentLoading ? (
        <ErrorState
          message={currentError}
          onRetry={isSearchMode ? undefined : browse.refresh}
        />
      ) : currentLoading ? (
        <View style={styles.loadingContainer}>
          {Array.from({ length: 6 }).map((_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </View>
      ) : isSearchMode ? (
        <SearchResults
          activeTab={activeTab}
          query={debouncedQuery}
          tools={search.tools}
          posts={search.posts}
          theme={theme}
        />
      ) : (
        <BrowseResults
          activeTab={activeTab}
          tools={browse.tools}
          posts={browse.posts}
          category={category}
          theme={theme}
        />
      )}
    </View>
  );
}

function SearchResults({
  activeTab,
  query,
  tools,
  posts,
  theme,
}: {
  activeTab: ExploreTab;
  query: string;
  tools: ToolWithStats[];
  posts: PostResult[];
  theme: any;
}) {
  const totalResults = tools.length + posts.length;

  if (totalResults === 0) {
    return (
      <EmptyState
        icon={<Icon name="search-outline" size={48} color={theme.faint} />}
        title="No results"
        description={TAB_EMPTY_SEARCH[activeTab](query)}
      />
    );
  }

  const isPostGrid = activeTab === "posts";
  const data = (activeTab === "tools" ? tools : posts) as any[];
  return (
    <FlatList
      key={isPostGrid ? "grid" : "list"}
      numColumns={isPostGrid ? 2 : 1}
      columnWrapperStyle={isPostGrid ? styles.postGridRow : undefined}
      data={data}
      keyExtractor={(item: any) => item.id}
      renderItem={({ item }: { item: any }) =>
        activeTab === "tools" ? (
          <ToolRow tool={item} theme={theme} />
        ) : (
          <PostTile post={item} theme={theme} />
        )
      }
      contentContainerStyle={{ paddingBottom: 40 }}
      ListFooterComponent={
        <View style={styles.resultCountFooter}>
          <Text style={[styles.resultCount, { color: theme.faint }]}>
            {totalResults} result{totalResults !== 1 ? "s" : ""} across all categories
          </Text>
        </View>
      }
    />
  );
}

function BrowseResults({
  activeTab,
  tools,
  posts,
  category,
  theme,
}: {
  activeTab: ExploreTab;
  tools: ToolWithStats[];
  posts: PostResult[];
  category: string;
  theme: any;
}) {
  const data = (activeTab === "tools" ? tools : posts) as any[];

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<Icon name="document-text-outline" size={48} color={theme.faint} />}
        title="Nothing here yet"
        description={browseEmptyText(activeTab, category)}
      />
    );
  }

  const isPostGrid = activeTab === "posts";
  return (
    <FlatList
      key={isPostGrid ? "grid" : "list"}
      numColumns={isPostGrid ? 2 : 1}
      columnWrapperStyle={isPostGrid ? styles.postGridRow : undefined}
      data={data}
      keyExtractor={(item: any) => item.id}
      renderItem={({ item }: { item: any }) =>
        activeTab === "tools" ? (
          <ToolRow tool={item} theme={theme} />
        ) : (
          <PostTile post={item} theme={theme} />
        )
      }
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}

function ToolRow({ tool, theme }: { tool: ToolWithStats; theme: any }) {
  return (
    <View
      style={[
        styles.resultCard,
        { backgroundColor: theme.surface, borderColor: theme.line },
      ]}
    >
      <View style={styles.cardTopRow}>
        <Text style={[styles.resultOverline, { color: theme.faint }]}>
          {tool.category}
        </Text>
        <View style={[styles.accentPill, { backgroundColor: theme.accentSoft }]}>
          <Text style={[styles.accentPillText, { color: theme.ink }]}>
            {FREE_TYPE_LABELS[tool.free_type]}
          </Text>
        </View>
      </View>
      <Text style={[styles.resultTitle, { color: theme.ink }]} numberOfLines={1}>
        {tool.name}
      </Text>
      <Text style={[styles.resultDescription, { color: theme.muted }]} numberOfLines={2}>
        {tool.short_description}
      </Text>
      <View style={[styles.cardFooter, { borderTopColor: theme.line }]}>
          <Icon name="star-outline" size={14} color={theme.ink} />
        <Text style={[styles.resultRating, { color: theme.ink }]}>
          {tool.avg_rating.toFixed(1)}
        </Text>
        <Text style={[styles.resultMetaText, { color: theme.faint }]}>
          ({tool.review_count})
        </Text>
      </View>
    </View>
  );
}

function PostTile({ post, theme }: { post: PostResult; theme: any }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: post.id } } as any)}
      style={({ pressed }) => [
        styles.postTile,
        { backgroundColor: theme.surface2, borderColor: theme.line },
        pressed && { opacity: 0.85 },
      ]}
    >
      {post.image_url ? (
        <Image source={{ uri: post.image_url }} style={styles.postTileImage} />
      ) : (
        <View style={styles.postTileFallback}>
          <Text style={[styles.tileOverline, { color: theme.faint }]} numberOfLines={1}>
            {(post.post_type || "").replace(/_/g, " ")}
          </Text>
          <Text style={[styles.postTileTitle, { color: theme.ink }]} numberOfLines={3}>
            {post.title || post.content}
          </Text>
        </View>
      )}
      {post.is_pinned ? (
        <View style={styles.pinnedBadge}>
            <Icon name="pin-outline" size={12} color="#fff" />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHead: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  pageTitle: {
    fontFamily: font.display,
    fontSize: 28,
    fontWeight: "normal",
    letterSpacing: -0.3,
  },
  pageSub: {
    fontSize: 14,
    marginTop: 4,
  },
  searchContainer: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    minHeight: 40,
    paddingVertical: spacing.xs,
  },
  clearButton: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  tabsContainer: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabsScroll: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  tab: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
  },
  dropdownWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  cardTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  accentPill: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  accentPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  cardFooter: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
  },
  postGridRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  postTile: {
    aspectRatio: 1,
    borderRadius: radius.sm,
    borderWidth: 1,
    flex: 1,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
  postTileImage: {
    height: "100%",
    width: "100%",
  },
  postTileFallback: {
    height: "100%",
    justifyContent: "center",
    padding: spacing.sm,
    width: "100%",
  },
  tileOverline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  postTileTitle: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 16,
    marginTop: 4,
  },
  pinnedBadge: {
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: radius.full,
    left: 6,
    padding: 4,
    position: "absolute",
    top: 6,
  },
  loadingContainer: {
    paddingTop: spacing.sm,
  },
  resultCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    ...shadows.card,
  },
  resultOverline: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  resultDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
  resultRating: {
    fontSize: 13,
    fontWeight: "700",
  },
  resultMetaText: {
    fontSize: 12,
  },
  resultCountFooter: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: "500",
  },
});
