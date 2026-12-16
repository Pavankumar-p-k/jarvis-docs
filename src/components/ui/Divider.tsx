import { View, StyleSheet } from "react-native";
import { spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export function Divider({ style }: { style?: object }) {
  const { theme } = useAuth();
  return (
    <View
      accessibilityRole="none"
      style={[styles.divider, { backgroundColor: theme.line }, style]}
    />
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.lg,
  },
});
