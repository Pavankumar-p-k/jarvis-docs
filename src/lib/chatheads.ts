import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as IntentLauncher from "expo-intent-launcher";

const FLAG_KEY = "showat-chat-heads-enabled";

/** Android 11 (API 30)+ conversation bubbles. */
export function isBubbleSupported(): boolean {
  return Platform.OS === "android" && typeof Platform.Version === "number" && Platform.Version >= 30;
}

export async function getChatHeadsEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(FLAG_KEY)) === "1";
  } catch {
    return false;
  }
}

export async function setChatHeadsEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(FLAG_KEY, enabled ? "1" : "0");
  } catch {
    // Non-fatal.
  }
}

/** Opens the app's system notification settings (where bubbles are allowed). */
export async function openSystemBubbleSettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  const pkg =
    Constants.expoConfig?.android?.package ?? "com.showat.app";
  try {
    await IntentLauncher.startActivityAsync("android.settings.APP_NOTIFICATION_SETTINGS", {
      extra: { "android.provider.extra.APP_PACKAGE": pkg },
    });
  } catch {
    // Settings unavailable — nothing to do.
  }
}
