import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

// Card primitive mirroring the web `.card` (surface, 1px line border, rounded).
export function MobileCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useAuth();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }, style]}>{children}</View>
  );
}

export function Overline({ text }: { text: string }) {
  const { theme } = useAuth();
  return <Text style={[styles.overline, { color: theme.faint }]}>{text}</Text>;
}

export function ScreenContainer({ children }: { children: React.ReactNode }) {
  const { theme } = useAuth();
  return <View style={[styles.container, { backgroundColor: theme.paper }]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
