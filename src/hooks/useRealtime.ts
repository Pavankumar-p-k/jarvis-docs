import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

type Listener = () => void;

interface RegistryEntry {
  channel: ReturnType<typeof supabase.channel>;
  listeners: Set<Listener>;
}

const registry = new Map<string, RegistryEntry>();

/**
 * Shared realtime INSERT subscription with refcounting.
 *
 * Multiple components (tab headers, badges, lists) subscribe to the same
 * topics. supabase-js throws if `.on()` is called on an already-subscribed
 * channel object — which is FATAL in release builds — so all subscribers
 * share exactly one channel per topic.
 */
export function useRealtimeInsert(options: {
  topic: string | null;
  table: "messages" | "notifications";
  filter?: string;
  onInsert: () => void;
}) {
  const { topic, table, filter, onInsert } = options;
  const saved = useRef(onInsert);
  saved.current = onInsert;

  useEffect(() => {
    if (!topic) return;
    let entry = registry.get(topic);
    if (!entry) {
      try {
        const channel = supabase
          .channel(topic)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table,
              ...(filter ? { filter } : {}),
            },
            () => {
              registry.get(topic)?.listeners.forEach((fn) => {
                try {
                  fn();
                } catch {
                  // One bad listener must not break the others.
                }
              });
            }
          )
          .subscribe();
        entry = { channel, listeners: new Set() };
        registry.set(topic, entry);
      } catch {
        return;
      }
    }
    const current = entry;
    const fn: Listener = () => saved.current();
    current.listeners.add(fn);
    return () => {
      const e = registry.get(topic);
      if (!e) return;
      e.listeners.delete(fn);
      if (e.listeners.size === 0) {
        registry.delete(topic);
        try {
          void supabase.removeChannel(e.channel);
        } catch {
          // Already gone — nothing to do.
        }
      }
    };
  }, [topic, table, filter]);
}
