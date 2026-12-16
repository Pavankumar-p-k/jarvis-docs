import { Stack } from "expo-router";
import { useAuth } from "@/providers/AuthProvider";

export default function FilesLayout() {
  const { isDark } = useAuth();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: isDark ? "#0a0a0a" : "#ffffff" },
        headerTintColor: isDark ? "#fafafa" : "#0a0a0a",
        contentStyle: { backgroundColor: isDark ? "#0a0a0a" : "#ffffff" },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Files" }} />
      <Stack.Screen name="section/[key]" options={{ title: "Files" }} />
      <Stack.Screen
        name="preview"
        options={{ title: "", headerBackTitle: "Back", headerTransparent: true }}
      />
    </Stack>
  );
}
