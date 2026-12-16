/**
 * Shared conversation theme definitions (Web + Mobile).
 *
 * Phase 1: six flat preset themes. The shape is intentionally extensible
 * for Phase 2 custom themes (background image/color, bubble colors,
 * accent, overlay) — see CustomThemeData. Custom values must always be
 * validated against this schema; never execute arbitrary theme code.
 */

export type ChatThemeId =
  | "default"
  | "mist"
  | "sage"
  | "ocean"
  | "rosewood"
  | "lavender";

export interface ChatThemeColors {
  /** Chat background. */
  lightBg: string;
  darkBg: string;
  /** Current user's bubbles. */
  myBubble: string;
  myBubbleText: string;
  /** Other participant's bubbles. */
  theirBubbleLight: string;
  theirBubbleDark: string;
  theirBubbleTextLight: string;
  theirBubbleTextDark: string;
  /** Links, highlights, unread dots. */
  accentLight: string;
  accentDark: string;
}

export type ChatDecorKind = "hearts" | "petals" | "bubbles" | "sparkles";

export interface ChatDecor {
  kind: ChatDecorKind;
  /** Shape color on light / dark backgrounds. */
  color: string;
  darkColor: string;
  /** Shape count. */
  count: number;
}

export interface ChatTheme {
  id: ChatThemeId;
  name: string;
  swatch: string;
  colors: ChatThemeColors;
  /** Animated floating decorations (Insta-style). Absent = plain theme. */
  decor?: ChatDecor;
}

/** Future Phase 2 custom theme payload (validated data, never code). */
export interface CustomThemeData {
  backgroundImage?: string | null;
  backgroundColorLight?: string | null;
  backgroundColorDark?: string | null;
  myBubble?: string | null;
  myBubbleText?: string | null;
  theirBubbleLight?: string | null;
  theirBubbleDark?: string | null;
  accentLight?: string | null;
  accentDark?: string | null;
  overlayOpacity?: number | null;
}

export const DEFAULT_CHAT_THEME: ChatThemeId = "default";

export const CHAT_THEMES: ChatTheme[] = [
  {
    id: "default",
    name: "Default",
    swatch: "#0a0a0b",
    colors: {
      lightBg: "#ffffff",
      darkBg: "#000000",
      myBubble: "#0a0a0b",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#f4f4f5",
      theirBubbleDark: "#27272a",
      theirBubbleTextLight: "#0a0a0b",
      theirBubbleTextDark: "#fafafa",
      accentLight: "#0a0a0b",
      accentDark: "#fafafa",
    },
  },
  {
    id: "mist",
    name: "Mist",
    swatch: "#64748b",
    colors: {
      lightBg: "#f4f6f8",
      darkBg: "#101418",
      myBubble: "#475569",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#e2e8f0",
      theirBubbleDark: "#1e293b",
      theirBubbleTextLight: "#0f172a",
      theirBubbleTextDark: "#f1f5f9",
      accentLight: "#64748b",
      accentDark: "#94a3b8",
    },
  },
  {
    id: "sage",
    name: "Sage",
    swatch: "#65a30d",
    decor: { kind: "petals", color: "#86b86a", darkColor: "#3d5a37", count: 12 },
    colors: {
      lightBg: "#f1f5ef",
      darkBg: "#111714",
      myBubble: "#4d7c0f",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#dfe9d8",
      theirBubbleDark: "#1c2617",
      theirBubbleTextLight: "#1a2e05",
      theirBubbleTextDark: "#ecfccb",
      accentLight: "#65a30d",
      accentDark: "#a3c48a",
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    swatch: "#0284c7",
    decor: { kind: "bubbles", color: "#9cc8e4", darkColor: "#274b63", count: 12 },
    colors: {
      lightBg: "#eef5fa",
      darkBg: "#0c1620",
      myBubble: "#0369a1",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#dcebf5",
      theirBubbleDark: "#16293a",
      theirBubbleTextLight: "#0c2f44",
      theirBubbleTextDark: "#e0f2fe",
      accentLight: "#0284c7",
      accentDark: "#7dd3fc",
    },
  },
  {
    id: "rosewood",
    name: "Rosewood",
    swatch: "#be123c",
    decor: { kind: "hearts", color: "#e7a3b3", darkColor: "#6e2b3a", count: 12 },
    colors: {
      lightBg: "#faf1f2",
      darkBg: "#1a1214",
      myBubble: "#9f1239",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#f3dde1",
      theirBubbleDark: "#2c1a1e",
      theirBubbleTextLight: "#4c0519",
      theirBubbleTextDark: "#ffe4e6",
      accentLight: "#be123c",
      accentDark: "#fda4af",
    },
  },
  {
    id: "lavender",
    name: "Lavender",
    swatch: "#7c3aed",
    decor: { kind: "sparkles", color: "#c9b8f0", darkColor: "#4a3f6e", count: 14 },
    colors: {
      lightBg: "#f4f2fa",
      darkBg: "#14121c",
      myBubble: "#6d28d9",
      myBubbleText: "#ffffff",
      theirBubbleLight: "#e4def4",
      theirBubbleDark: "#211d33",
      theirBubbleTextLight: "#2e1065",
      theirBubbleTextDark: "#ede9fe",
      accentLight: "#7c3aed",
      accentDark: "#c4b5fd",
    },
  },
];

const THEME_MAP: Record<ChatThemeId, ChatTheme> = {
  default: CHAT_THEMES[0],
  mist: CHAT_THEMES[1],
  sage: CHAT_THEMES[2],
  ocean: CHAT_THEMES[3],
  rosewood: CHAT_THEMES[4],
  lavender: CHAT_THEMES[5],
};

export function isValidChatThemeId(value: unknown): value is ChatThemeId {
  return (
    value === "default" ||
    value === "mist" ||
    value === "sage" ||
    value === "ocean" ||
    value === "rosewood" ||
    value === "lavender"
  );
}

/** Unknown/missing ids always fall back to Default (existing chats unaffected). */
export function resolveChatTheme(value: unknown): ChatTheme {
  if (isValidChatThemeId(value)) {
    return THEME_MAP[value];
  }
  return THEME_MAP.default;
}
