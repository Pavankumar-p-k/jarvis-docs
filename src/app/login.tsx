import { Redirect } from "expo-router";
import { AuthScreen } from "@/components/AuthScreen";
import { useAuth } from "@/providers/AuthProvider";

export default function LoginPage() {
  const { user } = useAuth();

  if (user) {
    return <Redirect href="/(tabs)" />;
  }

  return <AuthScreen />;
}
