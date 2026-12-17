// Entry for the offline Office preview bundle (scripts/build-office-viewer.mjs).
// This file is bundled with esbuild into a self-contained script that runs inside
// the app's WebView — it is NEVER imported by Metro/React Native code.
//
// Offline by construction: no CDN, no remote fonts, no network fetches. The file
// bytes reach the page as base64 in window.__DOC__ (injected by OfficePreview).

import { DocViewer } from "anyview";
import { createRoot } from "react-dom/client";

/**
 * Called by the boot script once the bundle has evaluated.
 * @param {{b64: string, name: string, type: string, theme: string}} payload
 */
window.__officeRender = function officeRender(payload) {
  // base64 -> Uint8Array -> ArrayBuffer (anyview's 'buffer' source).
  const bin = atob(payload.b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const report = (kind, message) => {
    try {
      window.ReactNativeWebView &&
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ type: kind, message: message })
        );
    } catch {
      // No bridge (plain browser) — errors stay in the page console.
    }
  };

  createRoot(document.getElementById("root")).render(
    <DocViewer
      source={{
        kind: "buffer",
        buffer: bytes.buffer,
        name: payload.name,
        type: payload.type,
      }}
      theme={payload.theme === "dark" ? "dark" : "light"}
      showToolbar
      showSidebar={false}
      onError={(err) => report("office-error", String((err && err.message) || err))}
      onDocumentLoad={() => report("office-loaded", "")}
    />
  );
};
