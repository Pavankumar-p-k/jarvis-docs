import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, View, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getTheme, type Theme } from "@/lib/theme";

export type ThemeChoice = "light" | "dark" | "system";
const THEME_CHOICE_KEY = "showat-theme-choice";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  theme: Theme;
  isDark: boolean;
  themeChoice: ThemeChoice;
  setThemeChoice: (choice: ThemeChoice) => void;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
  theme: getTheme("light"),
  isDark: false,
  themeChoice: "system",
  setThemeChoice: () => undefined,
});

// Restores the persisted session on launch and keeps auth + theme in one
// context so screens can consume both without extra providers.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [themeChoice, setThemeChoiceState] = useState<ThemeChoice>("system");
  const colorScheme = useColorScheme();

  useEffect(() => {
    void AsyncStorage.getItem(THEME_CHOICE_KEY)
      .then((saved) => {
        if (saved === "light" || saved === "dark" || saved === "system") {
          setThemeChoiceState(saved);
        }
      })
      .catch(() => undefined);
  }, []);

  const setThemeChoice = (choice: ThemeChoice) => {
    setThemeChoiceState(choice);
    void AsyncStorage.setItem(THEME_CHOICE_KEY, choice).catch(() => undefined);
  };

  useEffect(() => {
    // getSession reads the AsyncStorage-persisted session (survives restarts)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  const resolvedScheme = themeChoice === "system" ? colorScheme : themeChoice;
  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    loading,
    theme: getTheme(resolvedScheme),
    isDark: resolvedScheme === "dark",
    themeChoice,
    setThemeChoice,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
