// Permission handling for the Files feature. Everything is requested at
// runtime with a rationale — no permission is requested at startup.

import { Platform } from "react-native";
import * as MediaLibrary from "expo-media-library";
import * as IntentLauncher from "expo-intent-launcher";
import * as Application from "expo-application";

export type PermissionState = {
  /** Media library (photos/videos/audio) granted. */
  media: boolean;
  /** Safe to ask the user again, otherwise send them to Settings. */
  canAskAgain: boolean;
};

/** Checks (never prompts) media library access. */
export async function getMediaPermission(): Promise<PermissionState> {
  const res = await MediaLibrary.getPermissionsAsync();
  return { media: res.granted, canAskAgain: res.canAskAgain };
}

/** Prompts for media library access. */
export async function requestMediaPermission(): Promise<PermissionState> {
  const res = await MediaLibrary.requestPermissionsAsync();
  return { media: res.granted, canAskAgain: res.canAskAgain };
}

/** Opens this app's system settings page (for permanently denied permissions). */
export async function openAppSettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await IntentLauncher.startActivityAsync("android.settings.APPLICATION_DETAILS_SETTINGS", {
      data: `package:${Application.applicationId}`,
    });
  } catch {
    // Settings unavailable — nothing else we can do.
  }
}
