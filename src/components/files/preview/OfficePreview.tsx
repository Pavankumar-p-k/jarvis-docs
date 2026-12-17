// In-app document preview for Office / Markdown / CSV files.
//
// Renders anyview (bundled offline by scripts/build-office-viewer.mjs) inside
// a WebView. The file bytes are read on-device and handed to the page as
// base64 — nothing is fetched, no CDN, no server conversion. If the file
// cannot be read (or is too large to inline), we fall back to the honest
// UnsupportedPreview with a Share action.

import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { File, Paths } from "expo-file-system";
// SAF content:// URIs can't be read by expo-file-system's File on this SDK
// (it can't bind their descriptors); expo-content-uri copies them into app
// storage via ContentResolver first — nothing leaves the device.
import ExpoContentUri from "expo-content-uri";
import { useAuth } from "@/providers/AuthProvider";
import { spacing } from "@/lib/theme";
import { UnsupportedPreview } from "./UnsupportedPreview";
import type { SectionKey } from "@/lib/files/types";
import viewerBundle from "@/assets/office-viewer.json";

// Base64 of the file is inlined into the page, so keep a sane ceiling.
// (30 MB of bytes -> ~40 MB of base64 in the WebView.)
const MAX_PREVIEW_BYTES = 30 * 1024 * 1024;

type Phase = "reading" | "ready" | "failed";

/** Reads a local file to base64, copying content:// URIs into cache first. */
async function readBase64(uri: string): Promise<string> {
  if (!uri.startsWith("content://")) {
    return new File(uri).base64();
  }
  const { filePath } = await ExpoContentUri.copyToAppStorage(uri, {
    subdir: "office-preview",
  });
  const tmp = new File(
    filePath.startsWith("file://") ? filePath : `file://${filePath}`
  );
  try {
    return await tmp.base64();
  } finally {
    try {
      tmp.delete();
    } catch {
      // Best-effort cleanup of the temp copy.
    }
  }
}

function buildHtml(payload: {
  b64: string;
  name: string;
  type: string;
  theme: string;
}): string {
  // Escape "<" so a file name like `x</script>.docx` can never break out of
  // the inline script. JSON.stringify already handles quotes/backslashes.
  const json = JSON.stringify(payload).replace(/</g, "\\u003c");
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>${viewerBundle.css}</style>
<style>html,body,#root{height:100%;margin:0;background:#fff}</style>
</head>
<body>
<div id="root"></div>
<script>
window.__officeFatal = function (msg) {
  try {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "office-error", message: String(msg) }));
  } catch (e) {}
};
window.addEventListener("error", function (e) { __officeFatal(e.message); });
window.addEventListener("unhandledrejection", function (e) { __officeFatal(e.reason && e.reason.message || e.reason); });
</script>
<script>${viewerBundle.js}</script>
<script>
try { window.__officeRender(${json}); }
catch (e) { __officeFatal(e && e.message || e); }
</script>
</body>
</html>`;
}

export function OfficePreview({
  uri,
  name,
  mime,
  size,
  section,
}: {
  uri: string;
  name: string;
  mime: string | null;
  size: number;
  section: SectionKey;
}) {
  const { theme, isDark } = useAuth();
  const [phase, setPhase] = useState<Phase>("reading");
  const [b64, setB64] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (size > MAX_PREVIEW_BYTES) {
          throw new Error("TOO_LARGE");
        }
        const data = await readBase64(uri);
        if (cancelled) return;
        setB64(data);
        setPhase("ready");
      } catch (err) {
        if (cancelled) return;
        setReason(err instanceof Error && err.message === "TOO_LARGE"
          ? "This file is too large to render in-app."
          : `read error: ${err instanceof Error ? err.message : String(err)}`);
        setPhase("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uri, size, name]);

  const html = useMemo(
    () =>
      b64
        ? buildHtml({
            b64,
            name,
            type: mime || "application/octet-stream",
            theme: isDark ? "dark" : "light",
          })
        : null,
    [b64, name, mime, isDark]
  );

  if (phase === "failed") {
    return (
      <UnsupportedPreview
        name={name}
        section={section}
        uri={uri}
        mime={mime}
        theme={theme}
        note={`${reason ?? "Preview unavailable."} You can still share the file.`}
      />
    );
  }

  if (!html) {
    return (
      <View style={[styles.center, { backgroundColor: theme.paper }]}>
        <ActivityIndicator color={theme.muted} />
        <Text style={[styles.reading, { color: theme.muted }]}>Opening…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      <WebView
        source={{ html }}
        originWhitelist={["about:blank"]}
        javaScriptEnabled
        domStorageEnabled
        textZoom={100}
        setSupportMultipleWindows={false}
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg.type === "office-error") {
              setReason(String(msg.message || "The document could not be rendered."));
              setPhase("failed");
            }
          } catch {
            // Non-JSON messages from the page are ignored.
          }
        }}
        style={[styles.webview, { backgroundColor: theme.paper }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
  center: { alignItems: "center", flex: 1, gap: spacing.sm, justifyContent: "center" },
  reading: { fontSize: 13 },
});
