import { useRef } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { font, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { useConversations } from "@/hooks/useConversations";
import { useNotifications } from "@/hooks/useNotifications";

// Global app bar mirroring web SiteHeader: brand left, notifications right.
export function TabHeader() {
  const { user, theme, isDark } = useAuth();
  const insets = useSafeAreaInsets();
  const { unreadCount: unreadChats } = useConversations(user?.id ?? null);
  const { unreadCount: unreadNotifs } = useNotifications(user?.id ?? null);
  const hasUnread = unreadChats + unreadNotifs > 0;

  // Two taps within 400ms on the branding open Files (same hidden gesture
  // as Google Files' menu entry). A single tap does nothing.
  const lastTapRef = useRef(0);
  const handleBrandTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 400) {
      lastTapRef.current = 0;
      router.push("/files");
    } else {
      lastTapRef.current = now;
    }
  };
  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: insets.top + spacing.sm,
          borderBottomColor: theme.line,
          backgroundColor: "transparent",
        },
      ]}
    >
      <BlurView
        intensity={isDark ? 60 : 80}
        tint={isDark ? "dark" : "light"}
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.72)" },
        ]}
      />
      {/* Hidden entry: double-tap the ShowAt branding to open Files. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="ShowAt branding. Double tap to open Files."
        onPress={handleBrandTap}
        style={styles.brand}
      >
        <Image
          source={require("../../../assets/images/showat-logo.png")}
          accessibilityLabel="ShowAt logo"
          style={styles.logo}
        />
        <Text style={[styles.name, { color: theme.ink }]}>ShowAt</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notifications"
        onPress={() => router.push("/notifications")}
        style={styles.bell}
      >
        <Icon name="notifications-outline" size={22} color={theme.ink} />
        {hasUnread ? (
          <View style={[styles.dot, { backgroundColor: theme.danger }]} />
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  brand: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  logo: {
    borderRadius: 8,
    height: 32,
    width: 32,
  },
  name: {
    fontFamily: font.display,
    fontSize: 20,
    fontWeight: "normal",
    letterSpacing: -0.3,
  },
  bell: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    position: "relative",
  },
  dot: {
    borderRadius: 5,
    height: 10,
    position: "absolute",
    right: 8,
    top: 6,
    width: 10,
  },
});
