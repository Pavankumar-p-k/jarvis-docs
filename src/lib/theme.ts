// Mobile theme — mirrors the web design tokens (globals.css) so both apps
// share the same visual identity. Dark mode support wired via useColorScheme.
export const palette = {
  light: {
    paper: "#ffffff",
    ink: "#0a0a0a",
    muted: "#52525b",
    faint: "#a1a1aa",
    line: "#e4e4e7",
    lineStrong: "#c9c9cf",
    surface: "#fafafa",
    surface2: "#f4f4f5",
    accent: "#0a0a0a",
    accentSoft: "#f4f4f5",
    danger: "#dc2626",
    dangerSoft: "#fef2f2",
    success: "#16a34a",
    like: "#9333ea",
  },
  dark: {
    paper: "#0a0a0a",
    ink: "#fafafa",
    muted: "#a1a1aa",
    faint: "#52525b",
    line: "#2e2e33",
    lineStrong: "#3d3d3d",
    surface: "#18181b",
    surface2: "#27272a",
    accent: "#fafafa",
    accentSoft: "#27272a",
    danger: "#ef4444",
    dangerSoft: "#450a0a",
    success: "#22c55e",
    like: "#c084fc",
  },
} as const;

export type Theme = { [K in keyof typeof palette.light]: string };

export function getTheme(colorScheme: string | null | undefined): Theme {
  return colorScheme === "dark" ? palette.dark : palette.light;
}

export const font = {
  display: "Syne_800ExtraBold",
  displayBold: "Syne_700Bold",
  sans: "SpaceGrotesk_400Regular",
  sansMedium: "SpaceGrotesk_500Medium",
  sansBold: "SpaceGrotesk_700Bold",
} as const;

export const shadows = {
  card: {
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 9999 } as const;

export const type = {
  title: { fontSize: 28, fontWeight: "900" as const, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 20, fontWeight: "800" as const },
  body: { fontSize: 15, fontWeight: "400" as const },
  small: { fontSize: 13, fontWeight: "400" as const },
  overline: { fontSize: 11, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 0.6 },
};
