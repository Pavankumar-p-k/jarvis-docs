import { View, Text, Pressable, StyleSheet } from "react-native";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const { theme } = useAuth();
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>!</Text>
      <Text style={[styles.title, { color: theme.ink }]}>Something went wrong</Text>
      <Text style={[styles.description, { color: theme.muted }]}>
        {message || "We couldn't load the feed. Check your connection and try again."}
      </Text>
      {onRetry && (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            { backgroundColor: theme.accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.retryText, { color: theme.paper }]}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl * 2,
  },
  icon: {
    fontSize: 32,
    fontWeight: "800",
    color: "#dc2626",
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  retryButton: {
    borderRadius: radius.full,
    minHeight: 44,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  retryText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
