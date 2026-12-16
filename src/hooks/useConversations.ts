import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { useRealtimeInsert } from "@/hooks/useRealtime";
import type { Conversation } from "@/shared/types";

const CACHE_PREFIX = "conversations:";
const READ_KEY_PREFIX = "read:";
const RELOAD_THROTTLE_MS = 2000;

/** Local read receipt (server last_read_at has no UPDATE policy — Insta behavior locally). */
export async function markConversationReadLocal(userId: string, conversationId: string, at?: string) {
  try {
    const key = READ_KEY_PREFIX + userId;
    const raw = await AsyncStorage.getItem(key);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
    map[conversationId] = at ?? new Date().toISOString();
    await AsyncStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Non-fatal.
  }
}

async function loadLocalReadMap(userId: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(READ_KEY_PREFIX + userId);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    return typeof map === "object" && map !== null ? map : {};
  } catch {
    return {};
  }
}

export interface ConversationMemberWithProfile {
  user_id: string;
  last_read_at: string | null;
  profiles: {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
}

export interface ConversationRow extends Conversation {
  members: ConversationMemberWithProfile[];
  otherUser: {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
  lastMessage: { content: string; created_at: string; sender_id: string } | null;
  hasUnread: boolean;
}

export function useConversations(userId: string | null) {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastLoadRef = useRef(0);

  const load = useCallback(
    async (options?: { background?: boolean }) => {
      if (!userId) {
        setLoading(false);
        return;
      }
      // Throttle: realtime bursts must not refetch repeatedly (network waste).
      const now = Date.now();
      if (now - lastLoadRef.current < RELOAD_THROTTLE_MS) return;
      lastLoadRef.current = now;

      if (!options?.background) setLoading(true);

    // Conversations for this user (mirrors web MessagesClient).
    const { data: convs, error: convError } = await supabase
      .from("conversations")
      .select("*, conversation_members!inner(user_id)")
      .eq("conversation_members.user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (convError) {
      setError(convError.message);
      setLoading(false);
      return;
    }
    const convList = (convs ?? []) as unknown as Conversation[];
    if (convList.length === 0) {
      setConversations([]);
      setError(null);
      setLoading(false);
      return;
    }
    const ids = convList.map((c) => c.id);

    // Members + profiles in a separate query (mirrors web) so names/avatars
    // always resolve even if the embedded join comes back null.
    const { data: memberRows, error: memberError } = await supabase
      .from("conversation_members")
      .select("conversation_id, user_id, last_read_at, profiles(id, username, full_name, avatar_url)")
      .in("conversation_id", ids);
    if (memberError) {
      setError(memberError.message);
      setLoading(false);
      return;
    }
    const members = (memberRows ?? []) as unknown as (ConversationMemberWithProfile & {
      conversation_id: string;
    })[];

    // Latest message per conversation for previews.
    const { data: msgRows } = await supabase
      .from("messages")
      .select("conversation_id, content, created_at, sender_id")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false });
    const latestByConv = new Map<string, { content: string; created_at: string; sender_id: string }>();
    for (const m of (msgRows ?? []) as {
      conversation_id: string;
      content: string;
      created_at: string;
      sender_id: string;
    }[]) {
      if (!latestByConv.has(m.conversation_id)) {
        latestByConv.set(m.conversation_id, {
          content: m.content,
          created_at: m.created_at,
          sender_id: m.sender_id,
        });
      }
    }

    const localRead = await loadLocalReadMap(userId);
    const rows: ConversationRow[] = convList.map((conv) => {
      const convMembers = members.filter((m) => m.conversation_id === conv.id);
      const others = convMembers.filter((m) => m.user_id !== userId);
      const other = others[0]?.profiles
        ? {
            id: others[0].user_id,
            username: others[0].profiles.username,
            full_name: others[0].profiles.full_name,
            avatar_url: others[0].profiles.avatar_url,
          }
        : null;
      const lastMessage = latestByConv.get(conv.id) ?? null;
      const myMembership = convMembers.find((m) => m.user_id === userId);
      const serverReadAt = myMembership?.last_read_at ?? null;
      const localReadAt = localRead[conv.id] ?? null;
      const readAt =
        serverReadAt && localReadAt
          ? (serverReadAt > localReadAt ? serverReadAt : localReadAt)
          : (serverReadAt ?? localReadAt);
      return {
        ...conv,
        members: convMembers,
        otherUser: other,
        lastMessage,
        hasUnread:
          !!lastMessage &&
          lastMessage.sender_id !== userId &&
          (!readAt || lastMessage.created_at > readAt),
      };
    });

    setConversations(rows);
    setError(null);
    setLoading(false);
    // Instagram-style cache: instant list on next open, no network wait.
    void AsyncStorage.setItem(CACHE_PREFIX + userId, JSON.stringify(rows)).catch(
      () => undefined
    );
  }, [userId]);

  // Instant cached list first, then background refresh (no load spinners
  // on every open, minimal network use).
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    let active = true;
    void AsyncStorage.getItem(CACHE_PREFIX + userId)
      .then((raw) => {
        if (!active || !raw) return;
        try {
          const cached = JSON.parse(raw) as ConversationRow[];
          if (Array.isArray(cached) && cached.length > 0) {
            setConversations(cached);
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
  }, [userId, load]);

  useRealtimeInsert({
    topic: userId ? `messages-list-${userId}` : null,
    table: "messages",
    onInsert: () => {
      void load({ background: true });
    },
  });

  const unreadCount = conversations.filter((c) => c.hasUnread).length;

  return { conversations, unreadCount, loading, error, reload: load };
}
