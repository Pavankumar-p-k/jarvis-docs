// Code / text preview: reads the local file, highlights it with the bundled
// highlight.js, and renders the resulting self-contained HTML in a WebView.
// Nothing is fetched — no CDN, no remote fonts.

import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { File, FileMode } from "expo-file-system";
import { useAuth } from "@/providers/AuthProvider";
import { highlightToHtml, textToHtml } from "@/lib/files/highlight";

/** Files bigger than this open as plain text without highlighting. */
const MAX_HIGHLIGHT_BYTES = 512 * 1024;

export function TextPreview({ uri, name, isCode }: { uri: string; name: string; isCode: boolean }) {
  const { isDark } = useAuth();
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const file = new File(uri);
        // Only the head of huge files is highlighted — keeps the WebView fast.
        const source = file.size > MAX_HIGHLIGHT_BYTES ? await readHead(file, MAX_HIGHLIGHT_BYTES) : await file.text();
        if (cancelled) return;
        setHtml(
          isCode
            ? highlightToHtml(source, name, isDark)
            : textToHtml(source, isDark)
        );
      } catch {
        if (!cancelled) {
          setHtml(
            textToHtml(
              "This file could not be read. It may have been moved or the folder access may have been revoked.",
              isDark
            )
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uri, name, isCode, isDark]);

  if (html === null) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <WebView
      source={{ html }}
      originWhitelist={["about:blank"]}
      style={styles.webview}
      backgroundColor={isDark ? "#0a0a0a" : "#ffffff"}
      showsVerticalScrollIndicator
      // Local HTML only — no navigation, no network.
      setSupportMultipleWindows={false}
      javaScriptEnabled={false}
      domStorageEnabled={false}
      thirdPartyCookiesEnabled={false}
      cacheEnabled={false}
    />
  );
}

async function readHead(file: File, maxBytes: number): Promise<string> {
  const handle = file.open(FileMode.ReadOnly);
  try {
    const bytes = handle.readBytes(maxBytes);
    // Trim to the last complete line so the preview doesn't end mid-word.
    const text = new TextDecoder().decode(bytes);
    const lastNewline = text.lastIndexOf("\n");
    return lastNewline > 0 ? text.slice(0, lastNewline) : text;
  } finally {
    handle.close();
  }
}

const styles = StyleSheet.create({
  loading: { alignItems: "center", flex: 1, justifyContent: "center" },
  webview: { flex: 1 },
});
