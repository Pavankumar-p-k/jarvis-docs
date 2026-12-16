import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";

export type ShareKind = "post" | "resource" | "project";

export interface ShareTarget {
  kind: ShareKind;
  id: string;
}

/** Shares travel as plain messages so realtime + notifications keep working. */
export function buildShareContent(target: ShareTarget): string {
  return `@@share:${target.kind}:${target.id}`;
}

export function parseShareContent(content: string): ShareTarget | null {
  const match = /^@@share:(post|resource|project):([0-9a-f-]{36})$/i.exec(content.trim());
  if (!match) {
    return null;
  }
  return { kind: match[1].toLowerCase() as ShareKind, id: match[2] };
}

export function friendlyDirectMessageError(err: { message?: string | null } | null | undefined): string {
  const message = String(err?.message ?? "");
  if (message.includes("FOLLOWERS_ONLY")) {
    return "This user only accepts messages from attaches. Attach to start a chat.";
  }
  if (message.includes("Cannot message yourself")) {
    return "You cannot message yourself.";
  }
  if (/network|fetch failed|failed to fetch/i.test(message)) {
    return "Network error. Check your connection and try again.";
  }
  return "Could not open the conversation. Try again.";
}

/** Opens (or creates) a 1:1 chat, throwing a user-friendly error on refusal. */
export async function startDirectConversation(
  supabase: SupabaseClient<Database>,
  otherUserId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("get_or_create_direct_conversation", {
    other_user: otherUserId,
  });
  if (error || !data) {
    throw new Error(friendlyDirectMessageError(error));
  }
  return data as string;
}
