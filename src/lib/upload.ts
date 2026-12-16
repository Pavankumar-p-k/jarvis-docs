import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "@/lib/supabase";

// Pure-JS base64 -> Uint8Array (no atob dependency, Hermes-safe).
const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s]/g, "");
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  const len = clean.length;
  const outLen = Math.floor((len * 3) / 4) - padding;
  const out = new Uint8Array(outLen);
  const lookup = new Uint8Array(256);
  for (let i = 0; i < BASE64_CHARS.length; i++) lookup[BASE64_CHARS.charCodeAt(i)] = i;
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const a = lookup[clean.charCodeAt(i)] ?? 0;
    const b = lookup[clean.charCodeAt(i + 1)] ?? 0;
    const c = lookup[clean.charCodeAt(i + 2)] ?? 0;
    const d = lookup[clean.charCodeAt(i + 3)] ?? 0;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    if (p < outLen) out[p++] = (triple >> 16) & 0xff;
    if (p < outLen) out[p++] = (triple >> 8) & 0xff;
    if (p < outLen) out[p++] = triple & 0xff;
  }
  return out;
}

export function extensionForMime(mime: string | undefined): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

/**
 * Uploads a local image (content:// or file:// URI from expo-image-picker)
 * to a Supabase storage bucket. Returns the public URL.
 * FileSystem handles content:// URIs; fetch().blob() does not do so
 * reliably in React Native.
 */
export async function uploadImageToBucket(
  bucket: string,
  userId: string,
  assetUri: string,
  mimeType?: string | null
): Promise<string> {
  const contentType = mimeType ?? "image/jpeg";
  const filePath = `${userId}/${Date.now()}.${extensionForMime(mimeType ?? undefined)}`;
  const base64 = await FileSystem.readAsStringAsync(assetUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (!base64) throw new Error("Could not read image data.");
  const bytes = base64ToBytes(base64);
  const { error } = await supabase.storage.from(bucket).upload(filePath, bytes, {
    cacheControl: "3600",
    upsert: true,
    contentType,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
