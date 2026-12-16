import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { MobileButton } from "@/components/MobileButton";
import { MobileCard, Overline } from "@/components/MobileCard";
import { supabase } from "@/lib/supabase";
import { spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

// Temporary foundation-proof auth screen. Intentionally unstyled beyond the
// basic primitives — will be replaced by the real auth flow in a later phase.
export function AuthScreen() {
  const { theme } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
        : await supabase.auth.signUp({ email: normalizedEmail, password });

    if (error) {
      const isUnconfirmed = error.code === "email_not_confirmed" || /confirm|not verified/i.test(error.message);
      setMessage(
        isUnconfirmed
          ? "Email not confirmed yet — check your inbox for the confirmation link."
          : error.message,
      );
    } else if (mode === "signup") {
      // Success is surfaced via onAuthStateChange: with confirmation enabled the
      // session stays null and the message tells the user what to do; with
      // confirmation disabled the session fires and the tabs render.
      setMessage("Account created. Check your email for a confirmation link if required.");
    }

    setBusy(false);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "android" ? "height" : "padding"} style={styles.flex}>
      <View style={[styles.container, { backgroundColor: theme.paper }]}>
        <Text style={[styles.title, { color: theme.ink }]}>ShowAt</Text>
        <Text style={[styles.subtitle, { color: theme.muted }]}>Foundation auth proof — sign in to continue.</Text>

        <MobileCard style={{ marginTop: spacing.xl }}>
          <Overline text={mode === "login" ? "Login" : "Sign up"} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            style={[styles.input, { borderColor: theme.line, color: theme.ink, backgroundColor: theme.surface2 }]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={theme.faint}
            secureTextEntry
            style={[styles.input, { borderColor: theme.line, color: theme.ink, backgroundColor: theme.surface2 }]}
          />
          <MobileButton label={mode === "login" ? "Login" : "Sign up"} onPress={submit} disabled={busy} />
          {message ? <Text style={[styles.message, { color: theme.muted }]}>{message}</Text> : null}
          <Text
            style={[styles.toggle, { color: theme.ink }]}
            onPress={() => {
              setMode(mode === "login" ? "signup" : "login");
              setMessage(null);
            }}
          >
            {mode === "login" ? "No account? Sign up" : "Have an account? Login"}
          </Text>
          {mode === "login" ? (
            <Text
              style={[styles.toggle, { color: theme.muted }]}
              onPress={() => router.push("/forgot-password")}
            >
              Forgot password?
            </Text>
          ) : null}
        </MobileCard>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
  },
  title: { fontSize: 32, fontWeight: "900" },
  subtitle: { marginTop: 4, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: spacing.md,
    fontSize: 15,
  },
  message: { marginTop: spacing.md, fontSize: 13, lineHeight: 18 },
  toggle: { marginTop: spacing.lg, textAlign: "center", fontSize: 13, fontWeight: "700" },
});
