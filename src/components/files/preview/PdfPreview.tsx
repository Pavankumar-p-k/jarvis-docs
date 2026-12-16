// PDF preview with react-native-pdf (pdfium, compiled into the app — renders
// local file:// and content:// URIs with no network access).

import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Pdf from "react-native-pdf";
import { radius } from "@/lib/theme";

export function PdfPreview({ uri, theme }: { uri: string; theme: any }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <View style={[styles.fallback, { backgroundColor: theme.paper }]}>
        <Text style={[styles.fallbackText, { color: theme.muted }]}>
          This PDF could not be opened. It may be damaged or password-protected.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pdf
        source={{ uri, cache: true }}
        style={styles.pdf}
        enablePaging={false}
        minScale={0.5}
        maxScale={5}
        fitPolicy={0}
        renderActivityIndicator={(progress) => (
          <View style={styles.progress}>
            <ActivityIndicator size="large" />
            <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
              <View
                style={[
                  styles.fill,
                  { backgroundColor: theme.accent, width: `${Math.round(progress * 100)}%` },
                ]}
              />
            </View>
          </View>
        )}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pdf: { backgroundColor: "#ffffff", flex: 1, width: "100%" },
  fallback: { alignItems: "center", flex: 1, justifyContent: "center", padding: 24 },
  fallbackText: { fontSize: 14, maxWidth: 300, textAlign: "center" },
  progress: { alignItems: "center", gap: 12 },
  track: { borderRadius: radius.full, height: 6, overflow: "hidden", width: 160 },
  fill: { borderRadius: radius.full, height: "100%" },
});
