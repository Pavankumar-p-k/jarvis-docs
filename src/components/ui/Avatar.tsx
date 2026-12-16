import { View, Text, Image, StyleSheet } from "react-native";
import { radius } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { getInitials } from "@/shared/utils";

export function Avatar({
  url,
  name,
  size = 40,
  radius,
}: {
  url?: string | null;
  name?: string | null;
  size?: number;
  /** Border radius override (web post avatars use rounded squares). */
  radius?: number;
}) {
  const { theme } = useAuth();
  const initials = getInitials(name);
  const borderRadius = radius ?? size / 2;

  if (url) {
    return (
      <Image
        source={{ uri: url }}
        accessibilityLabel={name ? `${name}'s avatar` : "Avatar"}
        style={[styles.image, { width: size, height: size, borderRadius }]}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: theme.surface2,
        },
      ]}
    >
      <Text style={[styles.initials, { color: theme.muted, fontSize: size * 0.36 }]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: "#e4e4e7",
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontWeight: "600",
  },
});
