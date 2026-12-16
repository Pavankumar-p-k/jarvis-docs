import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { useRealtimeInsert } from "@/hooks/useRealtime";
import type { NotificationWithActor } from "@/shared/types";

const CACHE_PREFIX = "notifications:";
const RELOAD_THROTTLE_MS = 2000;

export function useNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<NotificationWithActor[]>([]);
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
      try {
        const { data, error: err } = await supabase
          .from("notifications")
          .select("*, profiles!notifications_actor_id_fkey(id, username, full_name, avatar_url)")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(50);
        if (err) {
          setError(err.message);
        } else {
          const list = (data as unknown as NotificationWithActor[]) ?? [];
          setNotifications(list);
          setError(null);
          // Instagram-style cache: instant list on next open, no network wait.
          void AsyncStorage.setItem(CACHE_PREFIX + userId, JSON.stringify(list)).catch(
            () => undefined
          );
        }
      } catch (e: any) {
        setError(e?.message ?? "Could not load notifications.");
      }
      setLoading(false);
    },
    [userId]
  );

  // Instant cached list first, then background refresh.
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
          const cached = JSON.parse(raw) as NotificationWithActor[];
          if (Array.isArray(cached) && cached.length > 0) {
            setNotifications(cached);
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
    topic: userId ? `notifications-${userId}` : null,
    table: "notifications",
    filter: userId ? `user_id=eq.${userId}` : undefined,
    onInsert: () => {
      void load({ background: true });
    },
  });

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    setNotifications((current) => {
      const next = current.map((item) => ({ ...item, is_read: true }));
      void AsyncStorage.setItem(CACHE_PREFIX + userId, JSON.stringify(next)).catch(
        () => undefined
      );
      return next;
    });
  }, [userId]);

  const markOneRead = useCallback(
    async (notificationId: string) => {
      setNotifications((current) => {
        if (!current.some((item) => item.id === notificationId && !item.is_read)) {
          return current;
        }
        const next = current.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item
        );
        if (userId) {
          void AsyncStorage.setItem(CACHE_PREFIX + userId, JSON.stringify(next)).catch(
            () => undefined
          );
        }
        return next;
      });
      try {
        await supabase.from("notifications").update({ is_read: true }).eq("id", notificationId);
      } catch {
        // Local state already cleared; server sync is best-effort.
      }
    },
    [userId]
  );

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  return { notifications, unreadCount, loading, error, reload: load, markAllRead, markOneRead };
}
