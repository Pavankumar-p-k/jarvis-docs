import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Avatar } from "@/components/ui/Avatar";
import { ChatDecorations } from "@/components/chat/ChatDecorations";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { markConversationReadLocal } from "@/hooks/useConversations";
import { setActiveConversationId } from "@/lib/push";
import { CHAT_THEMES, resolveChatTheme } from "@/shared/chat-themes";
import type { MessageWithSender } from "@/shared/types";
import { parseShareContent } from "@/shared/messaging";
import { timeAgo } from "@/shared/social-utils";

interface ThreadMember {
  user_id: string;
  profiles: {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
}

function senderName(msg: MessageWithSender, myId: string): string {
  if (msg.sender_id === myId) return "You";
  return msg.profiles?.full_name || msg.profiles?.username || "Them";
}

function messagePreview(content: string): string {
  const share = parseShareContent(content);
  if (share) return `[Shared ${share.kind}] Tap to view in the web app.`;
  return content;
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, theme, isDark } = useAuth();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<MessageWithSender[]>([]);
  const [members, setMembers] = useState<ThreadMember[]>([]);
  const [title, setTitle] = useState("Chat");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [themeId, setThemeId] = useState("default");
  const [themeSheetOpen, setThemeSheetOpen] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const listRef = useRef<FlatList>(null);
  const chatTheme = resolveChatTheme(themeId);

  // Tell the push layer which conversation is on screen: system pushes for
  // THIS thread are suppressed while foregrounded (Realtime already drew the
  // message), while pushes for other threads still surface as heads-up.
  useEffect(() => {
    setActiveConversationId(typeof id === "string" ? id : null);
    return () => setActiveConversationId(null);
  }, [id]);

  const saveTheme = useCallback(
    async (nextId: string) => {
      setThemeSheetOpen(false);
      if (!id || nextId === themeId) return;
      const { error } = await supabase
        .from("conversations")
        .update({ theme_id: nextId })
        .eq("id", id);
      if (!error) setThemeId(nextId);
    },
    [id, themeId]
  );

  const load = useCallback(
    async (options?: { background?: boolean }) => {
      if (!id || !user) {
        setLoading(false);
        return;
      }
      if (!options?.background) setLoading(true);
      const { data: conv, error: convError } = await supabase
        .from("conversations")
        .select("id, type, title, theme_id")
        .eq("id", id)
        .maybeSingle();
      if (convError || !conv) {
        setError("Could not load this conversation.");
        setLoading(false);
        return;
      }
      setThemeId((conv as unknown as { theme_id?: string | null }).theme_id ?? "default");
      const { data: memberRows } = await supabase
        .from("conversation_members")
        .select("user_id, profiles(id, username, full_name, avatar_url)")
        .eq("conversation_id", id);
      const memberList = ((memberRows ?? []) as unknown as ThreadMember[]).filter(
        (m) => m.profiles
      );
      setMembers(memberList);
      const other = memberList.find((m) => m.user_id !== user.id);
      setTitle(
        conv.type === "group"
          ? (conv.title ?? "Group chat")
          : (other?.profiles?.full_name || other?.profiles?.username || "Chat")
      );
      const { data: msgs, error: msgsError } = await supabase
        .from("messages")
        .select("*, profiles(id, username, full_name, avatar_url)")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true })
        .limit(200);
      if (msgsError) {
        setError(msgsError.message);
      } else {
        const list = (msgs ?? []) as unknown as MessageWithSender[];
        setMessages(list);
        setError(null);
        // Instagram-style cache: instant thread on next open.
        void AsyncStorage.setItem(`messages:${id}`, JSON.stringify(list)).catch(
          () => undefined
        );
      }
      // Best-effort read receipt (no UPDATE RLS policy server-side; ignore denial).
      void supabase
        .from("conversation_members")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", id)
        .eq("user_id", user.id);
      setLoading(false);
    },
    [id, user]
  );

  // Instagram-style: opening (or viewing) a thread clears its unread state.
  useEffect(() => {
    if (!id || !user) return;
    const latest = messages.length > 0 ? messages[messages.length - 1].created_at : undefined;
    void markConversationReadLocal(user.id, id, latest ?? new Date().toISOString());
  }, [id, user, messages.length]);

  // Instant cached thread first, then background refresh.
  useEffect(() => {
    if (!id || !user) {
      setLoading(false);
      return;
    }
    let active = true;
    void AsyncStorage.getItem(`messages:${id}`)
      .then((raw) => {
        if (!active || !raw) return;
        try {
          const cached = JSON.parse(raw) as MessageWithSender[];
          if (Array.isArray(cached) && cached.length > 0) {
            setMessages(cached);
            setLoading(false);
          }
        } catch {
          // Corrupt cache — fall through to network.
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) void load({ background: true });
      });
    return () => {
      active = false;
    };
  }, [id, user, load]);

  // Unique topic per mount: pushing the same chat twice must never share
  // a channel object (supabase-js throws on .on() after .subscribe() —
  // FATAL in release builds).
  const mountId = useRef(`${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`);
  useEffect(() => {
    if (!id) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`chat-${id}-${mountId.current}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
          (payload) => {
            const incoming = payload.new as MessageWithSender;
            setMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              const sender = members.find((m) => m.user_id === incoming.sender_id);
              return [
                ...prev,
                { ...incoming, profiles: sender?.profiles ?? incoming.profiles ?? null },
              ];
            });
          }
        )
        .subscribe();
    } catch {
      // Realtime unavailable — the list still works via manual refresh.
    }
    return () => {
      if (channel) {
        try {
          void supabase.removeChannel(channel);
        } catch {
          // Already gone — nothing to do.
        }
      }
    };
  }, [id, members]);

  const send = useCallback(async () => {
    const content = draft.trim();
    if (!content || !user || !id || sending) return;
    if (content.length > 4000) {
      setSendError("Message is too long (max 4000 characters).");
      return;
    }
    setSending(true);
    setSendError(null);
    const { data, error: insertError } = await supabase
      .from("messages")
      .insert({ conversation_id: id, sender_id: user.id, content })
      .select("*, profiles(id, username, full_name, avatar_url)")
      .single();
    if (insertError) {
      setSendError(insertError.message);
    } else if (data) {
      const row = data as unknown as MessageWithSender;
      setMessages((prev) => {
        if (prev.some((m) => m.id === row.id)) return prev;
        const next = [...prev, row];
        void AsyncStorage.setItem(`messages:${id}`, JSON.stringify(next)).catch(
          () => undefined
        );
        return next;
      });
      setDraft("");
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
    setSending(false);
  }, [draft, user, id, sending]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <LoadingState />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <ErrorState message={error} onRetry={load} />
      </View>
    );
  }

  const otherMember = members.find((m) => m.user_id !== user?.id);
  const otherProfile = otherMember?.profiles ?? null;
  const isGroup = members.length > 2;

  const themeBg = isDark ? chatTheme.colors.darkBg : chatTheme.colors.lightBg;
  const theirBg = isDark ? chatTheme.colors.theirBubbleDark : chatTheme.colors.theirBubbleLight;
  const theirText = isDark
    ? chatTheme.colors.theirBubbleTextDark
    : chatTheme.colors.theirBubbleTextLight;
  const themeAccent = isDark ? chatTheme.colors.accentDark : chatTheme.colors.accentLight;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={insets.top + 56}
      style={[styles.container, { backgroundColor: themeBg }]}
    >
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: themeBg },
          headerTintColor: theme.ink,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Conversation theme"
              onPress={() => setThemeSheetOpen(true)}
              style={{ paddingHorizontal: 12, paddingVertical: 6 }}
            >
              <Icon name="brush-outline" size={20} color={theme.ink} />
            </Pressable>
          ),
          headerTitle: () =>
            isGroup || !otherProfile ? (
              <Text style={[styles.navTitle, { color: theme.ink }]} numberOfLines={1}>
                {title}
              </Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${otherProfile.full_name || otherProfile.username || "profile"}`}
                onPress={() => router.push(`/u/${otherProfile.id}`)}
                style={styles.navProfile}
              >
                <Avatar
                  url={otherProfile.avatar_url}
                  name={otherProfile.full_name ?? otherProfile.username}
                  size={32}
                />
                <View style={styles.navText}>
                  <Text style={[styles.navTitle, { color: theme.ink }]} numberOfLines={1}>
                    {otherProfile.full_name || otherProfile.username || "Chat"}
                  </Text>
                  {otherProfile.username ? (
                    <Text style={[styles.navSub, { color: theme.faint }]} numberOfLines={1}>
                      @{otherProfile.username}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ),
        }}
      />
      <ChatDecorations theme={chatTheme} isDark={isDark} />
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: spacing.md, paddingTop: spacing.md },
        ]}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              No messages yet. Say hello to start the conversation in {title}.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const mine = item.sender_id === user?.id;
          return (
            <View style={[styles.bubbleRow, mine ? styles.mine : styles.theirs]}>
              <View
                style={[
                  styles.bubble,
                  mine
                    ? { backgroundColor: chatTheme.colors.myBubble }
                    : { backgroundColor: theirBg },
                ]}
              >
                {!mine ? (
                  <Text style={[styles.sender, { color: theirText, opacity: 0.75 }]}>
                    {senderName(item, user?.id ?? "")}
                  </Text>
                ) : null}
                <Text
                  style={[
                    styles.body,
                    { color: mine ? chatTheme.colors.myBubbleText : theirText },
                  ]}
                >
                  {messagePreview(item.content)}
                </Text>
                <Text
                  style={[
                    styles.time,
                    { color: mine ? chatTheme.colors.myBubbleText : theirText, opacity: 0.7 },
                  ]}
                >
                  {timeAgo(item.created_at)}
                </Text>
              </View>
            </View>
          );
        }}
      />
      {sendError ? (
        <View style={[styles.banner, { backgroundColor: theme.dangerSoft }]}>
          <Text style={[styles.bannerText, { color: theme.danger }]}>{sendError}</Text>
        </View>
      ) : null}
      <View
        style={[
          styles.composer,
          {
            borderTopColor: theme.line,
            backgroundColor: "transparent",
            paddingBottom: insets.bottom + spacing.sm,
          },
        ]}
      >
        <BlurView
          intensity={isDark ? 60 : 80}
          tint={isDark ? "dark" : "light"}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.72)" },
          ]}
        />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${title}...`}
          placeholderTextColor={theme.faint}
          style={[
            styles.input,
            {
              backgroundColor: theirBg,
              color: theirText,
              borderColor: inputFocused ? themeAccent : theme.line,
              borderWidth: 1,
            },
          ]}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          multiline
          maxLength={4000}
          editable={!sending}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          onPress={send}
          disabled={sending || !draft.trim()}
          style={({ pressed }) => [
            styles.sendBtn,
            { backgroundColor: chatTheme.colors.myBubble, opacity: !draft.trim() ? 0.4 : 1 },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Icon name="send-outline" size={18} color={chatTheme.colors.myBubbleText} />
        </Pressable>
      </View>

      {/* Theme picker */}
      <Modal
        visible={themeSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setThemeSheetOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setThemeSheetOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.sheetTitle, { color: theme.ink }]}>Chat theme</Text>
            {CHAT_THEMES.map((preset) => {
              const selected = preset.id === themeId;
              const previewBg = isDark ? preset.colors.darkBg : preset.colors.lightBg;
              const previewTheir = isDark
                ? preset.colors.theirBubbleDark
                : preset.colors.theirBubbleLight;
              return (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${preset.name} theme`}
                  onPress={() => void saveTheme(preset.id)}
                  style={[
                    styles.themeRow,
                    selected && { backgroundColor: theme.surface2 },
                  ]}
                >
                  <View style={[styles.swatch, { backgroundColor: preset.swatch }]} />
                  <View style={styles.themeInfo}>
                    <Text style={[styles.themeName, { color: theme.ink }]}>{preset.name}</Text>
                    <View style={[styles.themePreview, { backgroundColor: previewBg }]}>
                      <View style={[styles.previewBubble, { backgroundColor: previewTheir }]} />
                      <View style={[styles.previewBubble, { backgroundColor: preset.colors.myBubble }]} />
                    </View>
                  </View>
                  {selected ? (
                    <Icon name="checkmark-outline" size={16} color={theme.ink} />
                  ) : null}
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              onPress={() => setThemeSheetOpen(false)}
              style={[styles.cancelBtn, { borderColor: theme.line }]}
            >
              <Text style={[styles.cancelText, { color: theme.ink }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.lg,
  },
  bubbleRow: {
    flexDirection: "row",
    marginVertical: 4,
  },
  mine: {
    justifyContent: "flex-end",
  },
  theirs: {
    justifyContent: "flex-start",
  },
  bubble: {
    borderRadius: radius.md,
    maxWidth: "80%",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  sender: {
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  time: {
    fontSize: 10,
    marginTop: 4,
    textAlign: "right",
  },
  empty: {
    alignItems: "center",
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  banner: {
    borderRadius: radius.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: "600",
  },
  composer: {
    alignItems: "flex-end",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  input: {
    borderRadius: radius.full,
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  sendBtn: {
    alignItems: "center",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  sheetBackdrop: {
    backgroundColor: "rgba(0,0,0,0.6)",
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.sm,
    paddingBottom: spacing.xl,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
  },
  themeRow: {
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  swatch: {
    borderRadius: 11,
    height: 22,
    width: 22,
  },
  themeInfo: {
    flex: 1,
    gap: 4,
  },
  themeName: {
    fontSize: 14,
    fontWeight: "700",
  },
  themePreview: {
    borderRadius: 6,
    flexDirection: "row",
    gap: 4,
    padding: 4,
  },
  previewBubble: {
    borderRadius: 5,
    height: 12,
    width: 28,
  },
  cancelBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    marginTop: spacing.sm,
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
  navProfile: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  navText: {
    justifyContent: "center",
  },
  navTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  navSub: {
    fontSize: 12,
  },
});
