import { Image, StyleSheet, View } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { BlurView } from "expo-blur";
import { useAuth } from "@/providers/AuthProvider";
import { useProfile } from "@/hooks/useProfile";
import { useConversations } from "@/hooks/useConversations";
import { Icon } from "@/components/ui/Icon";
import { HomeIcon, MessagesIcon, PlusCircleIcon, SearchIcon } from "@/components/ui/FillIcons";

function TabPill({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  void 0;
  const { theme } = useAuth();
  if (!focused) return <>{children}</>;
  return (
    <View
      style={{
        backgroundColor: theme.surface2,
        borderRadius: 9999,
        paddingHorizontal: 14,
        paddingVertical: 4,
      }}
    >
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const { user, theme, isDark } = useAuth();
  const { profile } = useProfile(user?.id ?? null);
  const { unreadCount: unreadChats } = useConversations(user?.id ?? null);

  if (!user) {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.ink,
        tabBarInactiveTintColor: theme.ink,
        tabBarStyle: {
          backgroundColor: "transparent",
          borderTopColor: theme.line,
          position: "absolute",
        },
        tabBarBackground: () => (
          <BlurView
            intensity={isDark ? 60 : 80}
            tint={isDark ? "dark" : "light"}
            style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.72)" }]}
          />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <TabPill focused={focused}>
              <HomeIcon size={size} color={color as string} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size, focused }) => (
            <TabPill focused={focused}>
              <SearchIcon size={size} color={color as string} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Create",
          tabBarIcon: ({ color, size }) => <PlusCircleIcon size={size + 4} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Messages",
          tabBarBadge: unreadChats > 0 ? unreadChats : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.danger, color: "#ffffff", fontSize: 10 },
          tabBarIcon: ({ color, size, focused }) => (
            <TabPill focused={focused}>
              <MessagesIcon size={size} color={color as string} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }) =>
            profile?.avatar_url ? (
              <View
                style={{
                  borderColor: focused ? (color as string) : "transparent",
                  borderRadius: size / 2,
                  borderWidth: 1.5,
                  overflow: "hidden",
                }}
              >
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{ width: size, height: size, borderRadius: size / 2 }}
                />
              </View>
            ) : (
              <Icon name="person-circle-outline" size={size} color={color as string} />
            ),
        }}
      />
    </Tabs>
  );
}
