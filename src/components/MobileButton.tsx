import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import { radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

type Variant = "primary" | "ghost";

// Minimal button primitive mirroring the web `.btn .btn-primary/.btn-ghost`.
export function MobileButton({
  label,
  onPress,
  variant = "primary",
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { theme } = useAuth();
  const isPrimary = variant === "primary";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary
          ? { backgroundColor: theme.accent }
          : { backgroundColor: "transparent", borderWidth: 1, borderColor: theme.line },
        disabled && { opacity: 0.5 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      <Text style={[styles.label, { color: isPrimary ? theme.paper : theme.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: radius.full,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
  },
});
