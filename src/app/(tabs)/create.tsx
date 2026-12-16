import { Pressable, StyleSheet, View, Text } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { spacing, radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function CreateScreen() {
  const { theme } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: theme.paper, paddingTop: insets.top }]}>
      <View style={[styles.header, { borderBottomColor: theme.line }]}>
        <Text style={[styles.headerTitle, { color: theme.ink }]}>Create</Text>
      </View>

      <View style={styles.content}>
        <Text style={[styles.subtitle, { color: theme.muted }]}>What would you like to share?</Text>

        <Pressable
          onPress={() => router.push("/create-post")}
          style={({ pressed }) => [
            styles.optionCard,
            { backgroundColor: theme.surface2, borderColor: theme.line },
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={[styles.optionIcon, { backgroundColor: theme.accent }]}>
            <Icon name="document-text-outline" size={22} color={theme.paper} />
          </View>
          <View style={styles.optionBody}>
            <Text style={[styles.optionTitle, { color: theme.ink }]}>Post</Text>
            <Text style={[styles.optionDesc, { color: theme.muted }]}>
              Share an update or something you learned
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={theme.faint} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  subtitle: {
    fontSize: 15,
    marginBottom: spacing.xl,
  },
  optionCard: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  optionIcon: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  optionBody: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  optionDesc: {
    fontSize: 13,
    marginTop: 2,
  },
});
