import { type ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import { spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const { theme } = useAuth();
  return (
    <View style={styles.container}>
      {icon}
      <Text style={[styles.title, { color: theme.ink }]}>{title}</Text>
      <Text style={[styles.description, { color: theme.muted }]}>{description}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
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
  },
  action: {
    marginTop: spacing.lg,
  },
});
