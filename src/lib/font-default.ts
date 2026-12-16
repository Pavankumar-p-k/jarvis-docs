import { StyleSheet, Text, TextInput } from "react-native";
import { font } from "@/lib/theme";

/**
 * App-wide default fonts: every Text/TextInput without an explicit
 * fontFamily renders in Space Grotesk (the app's own font), never the
 * phone's system font. Weight maps to the matching static file so the
 * OS never synthesizes faux-bold (the old "glow" look).
 *
 * Elements that already set a fontFamily (Syne display titles, Ionicons)
 * are left untouched.
 */
function weightToFamily(weight: unknown): string {
  if (weight === "700" || weight === "800" || weight === "900" || weight === "bold") {
    return font.sansBold;
  }
  if (weight === "500" || weight === "600") {
    return font.sansMedium;
  }
  return font.sans;
}

function patchRender(Component: any) {
  const original = Component.render;
  if (typeof original !== "function" || (original as any).__showatPatched) {
    return;
  }
  function render(this: unknown, props: Record<string, unknown>, ref: unknown) {
    const flat = StyleSheet.flatten((props.style as never) ?? {}) as Record<string, unknown>;
    if (!flat.fontFamily) {
      return original.call(this, {
        ...props,
        style: [props.style, { fontFamily: weightToFamily(flat.fontWeight), fontWeight: "normal" }],
      }, ref);
    }
    return original.call(this, props, ref);
  }
  (render as any).__showatPatched = true;
  Component.render = render;
}

export function applyDefaultFonts() {
  try {
    patchRender(Text as never);
    patchRender(TextInput as never);
  } catch {
    // If RN internals change, fall back to per-style fonts silently.
  }
}
