// Preview dispatcher: routes a local file to the right in-app previewer.
// Everything renders on-device; no file ever leaves the phone.

import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/providers/AuthProvider";
import { Icon } from "@/components/ui/Icon";
import { spacing } from "@/lib/theme";
import { ImageViewer } from "@/components/files/preview/ImageViewer";
import { VideoPreview } from "@/components/files/preview/VideoPreview";
import { AudioPreview } from "@/components/files/preview/AudioPreview";
import { PdfPreview } from "@/components/files/preview/PdfPreview";
import { TextPreview } from "@/components/files/preview/TextPreview";
import { OfficePreview } from "@/components/files/preview/OfficePreview";
import { UnsupportedPreview } from "@/components/files/preview/UnsupportedPreview";
import { extensionOf } from "@/lib/files/sections";
import type { SectionKey } from "@/lib/files/types";

type Params = {
  uri: string;
  name: string;
  mime: string;
  size: string;
  section: string;
  modifiedAt: string;
};

/** Formats rendered as highlighted source in the WebView. */
const CODE_EXTS = new Set([
  "js", "jsx", "mjs", "cjs", "ts", "tsx", "json", "py", "java", "kt", "kts",
  "c", "h", "cpp", "hpp", "cc", "cs", "go", "rs", "rb", "php", "swift",
  "lua", "sh", "bash", "zsh", "sql", "html", "htm", "css", "scss", "yml",
  "yaml", "xml", "svg", "ipynb", "dart", "pl", "r", "toml", "ini", "cfg",
]);

/** Formats rendered as plain text. */
const TEXT_EXTS = new Set(["txt", "md", "markdown", "log", "csv", "tsv", "rtf", "env"]);

/** Formats rendered by the bundled anyview viewer (fully offline). */
const DOC_EXTS = new Set(["docx", "xlsx", "pptx", "csv", "md", "markdown"]);

/** Formats the WebView can display as a document. */
const HTML_EXTS = new Set(["html", "htm"]);

type Kind = "image" | "video" | "audio" | "pdf" | "code" | "text" | "doc" | "unsupported";

/**
 * Router params are URL-decoded when read back, which corrupts Android SAF
 * URIs: the canonical grant-matching form percent-encodes ':' and '/' inside
 * the tree/document segments (tree/primary%3ADownload%2FShowAtTest), but the
 * decoded round-trip yields raw slashes that split into extra path segments
 * and no longer match the persisted URI grant ("Permission Denial ... requires
 * ACTION_OPEN_DOCUMENT"). Re-encode those two segments; URIs that arrive
 * already canonical (or that aren't tree URIs) pass through untouched.
 */
function canonicalizeSafUri(raw: string): string {
  if (!raw.startsWith("content://")) return raw;
  const m = raw.match(/^content:\/\/([^/]+)\/tree\/([\s\S]*?)\/document\/([\s\S]*)$/);
  if (!m) return raw;
  const [, authority, treeId, docId] = m;
  // Canonical form never leaves the volume separator (':') raw.
  if (!treeId.includes(":") && !docId.includes(":")) return raw;
  return `content://${authority}/tree/${encodeURIComponent(treeId)}/document/${encodeURIComponent(docId)}`;
}

function kindFor(name: string, mime: string, section: SectionKey): Kind {
  const ext = extensionOf(name);
  const lowerMime = mime.toLowerCase();

  if (section === "images") return "image";
  if (section === "videos") return "video";
  if (section === "audio") return "audio";

  if (lowerMime === "application/pdf" || ext === "pdf") return "pdf";
  // Before CODE/TEXT sets: .md and .csv render as documents, not raw text.
  if (DOC_EXTS.has(ext)) return "doc";
  if (CODE_EXTS.has(ext)) return "code";
  if (TEXT_EXTS.has(ext)) return "text";
  if (HTML_EXTS.has(ext)) return "code"; // highlighted as markup
  if (lowerMime.startsWith("text/")) return "text";

  // Legacy Office (.doc/.ppt/.xls) and everything else wait for their renderer.
  return "unsupported";
}

export default function PreviewScreen() {
  const { theme } = useAuth();
  const params = useLocalSearchParams<Params>();

  const uri = canonicalizeSafUri(String(params.uri ?? ""));
  const name = String(params.name ?? "File");
  const mime = String(params.mime ?? "");
  const section = (String(params.section ?? "other") as SectionKey) ?? "other";

  const kind = useMemo(() => kindFor(name, mime, section), [name, mime, section]);

  if (!uri) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.paper }]}>
        <Icon name="alert-circle-outline" size={40} color={theme.faint} />
        <Text style={[styles.missingText, { color: theme.muted }]}>File not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.paper }]}>
      {kind === "image" ? (
        <ImageViewer uri={uri} theme={theme} />
      ) : kind === "video" ? (
        <VideoPreview uri={uri} />
      ) : kind === "audio" ? (
        <AudioPreview uri={uri} name={name} theme={theme} />
      ) : kind === "pdf" ? (
        <PdfPreview uri={uri} theme={theme} />
      ) : kind === "doc" ? (
        <OfficePreview
          uri={uri}
          name={name}
          mime={mime || null}
          size={Number(params.size ?? 0) || 0}
          section={section}
        />
      ) : kind === "code" || kind === "text" ? (
        <TextPreview uri={uri} name={name} isCode={kind === "code"} />
      ) : (
        <UnsupportedPreview name={name} section={section} uri={uri} mime={mime || null} theme={theme} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  missing: { alignItems: "center", flex: 1, gap: spacing.sm, justifyContent: "center" },
  missingText: { fontSize: 14 },
});
