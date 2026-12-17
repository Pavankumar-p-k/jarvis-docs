import { useEffect } from "react";
import { AppState, AppStateStatus, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";

const TOKEN_KEY = "showat-push-token";
const PERMISSION_ASKED_KEY = "showat-push-permission-asked";
const USER_KEY = "showat-push-user";

/** Dedicated Android channel for chat messages (matches FCM + config plugin). */
export const CHANNEL_ID = "showat_messages";
/** Channel used before the dedicated messages channel existed. */
const LEGACY_CHANNEL_ID = "showat-messages";

export interface PushData {
  type?: string;
  message_id?: string;
  conversation_id?: string;
  sender_id?: string;
}

const CHAT_TYPES = new Set(["chat_message", "message"]);

function isChatPush(data: PushData | null | undefined): boolean {
  return !!data && CHAT_TYPES.has(data.type ?? "") && !!data.conversation_id;
}

// ---------------------------------------------------------------------------
// Foreground suppression state.
// Supabase Realtime already renders a message inside the open conversation,
// so the system notification for THAT conversation is suppressed while the
// app is foregrounded. Messages for any other conversation still surface.
// ---------------------------------------------------------------------------
let activeConversationId: string | null = null;
let appState: AppStateStatus = AppState.currentState;

AppState.addEventListener("change", (next) => {
  appState = next;
});

/** Chat screen reports the conversation it is currently rendering. */
export function setActiveConversationId(id: string | null): void {
  activeConversationId = id;
}

/**
 * Foreground pushes: heads-up system notification for conversations the user
 * is NOT currently reading; silent for the open conversation (no duplicates).
 */
export function configureForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = (notification.request.content.data ?? {}) as PushData;
      const duplicate =
        appState === "active" &&
        isChatPush(data) &&
        data.conversation_id === activeConversationId;
      if (duplicate) {
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}

export async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.deleteNotificationChannelAsync(LEGACY_CHANNEL_ID).catch(
      () => undefined
    );
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Messages",
      importance: Notifications.AndroidImportance.HIGH,
      // No `sound` key: expo-notifications resolves it as a raw resource named
      // "default" (which never exists) and logs a console error. An Android
      // channel with no explicit sound already plays the system default.
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#9333ea",
      // PRIVATE = follow the user's own lock-screen visibility setting.
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  } catch {
    // Channels unsupported here — pushes still arrive on the default channel.
  }
}

async function permissionStatus(): Promise<"granted" | "denied" | "undetermined"> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted" ? "granted" : status === "denied" ? "denied" : "undetermined";
  } catch {
    return "undetermined";
  }
}

/**
 * Ask for display permission (first launch / first Messages visit).
 * Returns true when pushes may be displayed.
 */
export async function ensurePushPermission(): Promise<boolean> {
  if (!Device.isDevice) return false;
  const current = await permissionStatus();
  if (current === "granted") return true;
  if (current === "denied") return false;
  try {
    await AsyncStorage.setItem(PERMISSION_ASKED_KEY, "1");
  } catch {
    // Non-fatal.
  }
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

export async function wasPermissionAsked(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(PERMISSION_ASKED_KEY)) === "1";
  } catch {
    return false;
  }
}

async function upsertToken(userId: string, token: string): Promise<void> {
  await supabase.from("push_device_tokens").upsert(
    {
      user_id: userId,
      token,
      platform: Platform.OS,
      app_version: Constants.expoConfig?.version ?? null,
      is_active: true,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "user_id,token" }
  );
}

/**
 * Register this device's FCM token for the user (multi-device safe:
 * one row per user+token, reactivated on login). No-ops gracefully
 * until Firebase is configured (google-services.json).
 */
export async function registerDevicePushToken(userId: string): Promise<string | null> {
  if (!Device.isDevice) return null;
  await ensureAndroidChannel();
  try {
    await AsyncStorage.setItem(USER_KEY, userId);
  } catch {
    // Non-fatal.
  }
  let token: string;
  try {
    const result = await Notifications.getDevicePushTokenAsync();
    token = result.data;
  } catch {
    // Firebase not configured yet — skip silently, retry next launch.
    return null;
  }
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Non-fatal.
  }
  const { error } = await supabase.from("push_device_tokens").upsert(
    {
      user_id: userId,
      token,
      platform: Platform.OS,
      app_version: Constants.expoConfig?.version ?? null,
      is_active: true,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "user_id,token" }
  );
  if (error) return null;
  return token;
}

/**
 * React to FCM rolling the registration token so pushes never go to a dead
 * token. Call once while signed in; returns a subscription to remove.
 */
export function watchPushTokenRefresh() {
  try {
    return Notifications.addPushTokenListener(async (result) => {
      const token = result?.data;
      if (!token) return;
      let userId: string | null = null;
      try {
        userId = await AsyncStorage.getItem(USER_KEY);
      } catch {
        return;
      }
      if (!userId) return;
      try {
        await AsyncStorage.setItem(TOKEN_KEY, token);
      } catch {
        // Non-fatal.
      }
      await upsertToken(userId, token);
    });
  } catch {
    return { remove: () => undefined };
  }
}

/** Deactivate this device's token on logout so pushes stop (no stale tokens). */
export async function unregisterDevicePushToken(userId: string): Promise<void> {
  let token: string | null = null;
  try {
    token = await AsyncStorage.getItem(TOKEN_KEY);
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  } catch {
    // Non-fatal.
  }
  if (!token) return;
  try {
    await supabase
      .from("push_device_tokens")
      .update({ is_active: false })
      .eq("user_id", userId)
      .eq("token", token);
  } catch {
    // Non-fatal — server cleanup also deactivates dead tokens.
  }
}

export function navigateFromPushData(data: PushData | null | undefined) {
  if (!data) return;
  if (isChatPush(data) && data.conversation_id) {
    router.replace(`/chat/${data.conversation_id}`);
    return;
  }
  router.replace("/notifications");
}

/** Wire tap handling incl. cold-start taps. Call once inside navigation. */
export function usePushNavigation() {
  useEffect(() => {
    const handle = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const data = (response.notification.request.content.data ?? {}) as PushData;
      // Small delay so the navigator is mounted (cold start).
      setTimeout(() => navigateFromPushData(data), 600);
    };
    let sub: { remove: () => void } | null = null;
    try {
      sub = Notifications.addNotificationResponseReceivedListener(handle);
      void Notifications.getLastNotificationResponseAsync()
        .then((last) => {
          if (last) handle(last);
        })
        .catch(() => undefined);
    } catch {
      // Notifications unsupported here.
    }
    return () => {
      try {
        sub?.remove();
      } catch {
        // Already removed.
      }
    };
  }, []);
}
