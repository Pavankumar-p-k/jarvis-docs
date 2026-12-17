// Stub for `shiki`, which anyview imports lazily for code/Markdown syntax
// highlighting. We deliberately do not ship shiki (it is ~4 MB of grammars):
// anyview wraps every `import("shiki")` in try/catch and falls back to its
// own plain renderer, and the app already highlights code with highlight.js.
// Rejecting here keeps the bundle fully offline and small.

export function createHighlighter() {
  return Promise.reject(new Error("shiki is intentionally not bundled"));
}
