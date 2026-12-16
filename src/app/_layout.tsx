import { useEffect } from "react";
import { applyDefaultFonts } from "@/lib/font-default";

applyDefaultFonts();
import * as SplashScreen from "expo-splash-screen";
import { useFonts, Syne_700Bold, Syne_800ExtraBold } from "@expo-google-fonts/syne";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack, router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { Icon } from "@/components/ui/Icon";
import {
  configureForegroundHandler,
  ensureAndroidChannel,
  ensurePushPermission,
  registerDevicePushToken,
  usePushNavigation,
  watchPushTokenRefresh,
} from "@/lib/push";

function HeaderBell() {
  const { theme } = useAuth();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Notifications"
      onPress={() => router.push("/notifications")}
      style={{ paddingHorizontal: 12, paddingVertical: 6 }}
    >
      <Icon name="notifications-outline" size={20} color={theme.ink} />
    </Pressable>
  );
}

function PushBootstrap() {
  const { user } = useAuth();
  usePushNavigation();

  useEffect(() => {
    configureForegroundHandler();
    void ensureAndroidChannel();
    // Permission is requested on app startup (Android 13+ needs an explicit
    // user grant before any chat push can be displayed). Slightly delayed so
    // first paint is never blocked by the system dialog.
    const timer = setTimeout(() => void ensurePushPermission(), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    let sub: { remove: () => void } | null = null;
    void (async () => {
      // Channel must exist before the token is fetched (Android 13+).
      await ensurePushPermission();
      await registerDevicePushToken(user.id);
      // FCM may roll the token at any time — keep Supabase in sync.
      sub = watchPushTokenRefresh();
    })();
    return () => sub?.remove();
  }, [user?.id]);

  return null;
}

function RootNav() {
  const { isDark } = useAuth();

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <PushBootstrap />
      <Stack
        screenOptions={{
          headerShown: true,
          headerRight: () => <HeaderBell />,
          headerTintColor: isDark ? "#fafafa" : "#0a0a0a",
          headerStyle: { backgroundColor: isDark ? "#0a0a0a" : "#ffffff" },
          contentStyle: { backgroundColor: isDark ? "#0a0a0a" : "#ffffff" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerTitle: "Notifications" }} />
        <Stack.Screen name="settings" options={{ headerTitle: "Settings" }} />
        <Stack.Screen
          name="u/[id]"
          options={{ headerTitle: "Profile", headerBackTitle: "Back" }}
        />
          <Stack.Screen
            name="bookmarks"
            options={{ headerTitle: "Saved", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="forgot-password"
            options={{ headerTitle: "Reset Password", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="followers/[id]"
            options={{ headerTitle: "People", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="chat/[id]"
            options={{ headerTitle: "Chat", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="post/[id]"
            options={{ headerTitle: "Post", headerBackTitle: "Back" }}
          />
          <Stack.Screen name="files" options={{ headerShown: false }} />
          <Stack.Screen
            name="create-post"
            options={{ headerShown: false, presentation: "modal" }}
          />
        </Stack>
      </ThemeProvider>
  );
}

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <RootNav />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
