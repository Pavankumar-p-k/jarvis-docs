import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { GENERIC_RESET_REQUEST_SUCCESS, isValidEmail } from "@/shared/auth-errors";

export default function ForgotPasswordScreen() {
  const { theme } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const submit = useCallback(async () => {
    if (busy) return;
    if (!isValidEmail(email.trim())) {
      setMessage("Enter a valid email address.");
      setIsSuccess(false);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setBusy(false);
    if (error) {
      setMessage(error.message);
      setIsSuccess(false);
    } else {
      // Generic message either way (no account enumeration), mirrors web.
      setMessage(GENERIC_RESET_REQUEST_SUCCESS);
      setIsSuccess(true);
    }
  }, [busy, email]);

  return (
    <View style={[styles.container, { backgroundColor: theme.paper, paddingBottom: insets.bottom }]}>
      <Text style={[styles.title, { color: theme.ink }]}>Reset password</Text>
      <Text style={[styles.sub, { color: theme.muted }]}>
        Enter your account email and we&apos;ll send you a reset link.
      </Text>

      {message ? (
        <View style={[styles.banner, { backgroundColor: isSuccess ? theme.surface2 : theme.dangerSoft }]}>
          <Icon
            name={isSuccess ? "checkmark-circle-outline" : "alert-circle-outline"}
            size={16}
            color={isSuccess ? theme.success : theme.danger}
          />
          <Text style={[styles.bannerText, { color: isSuccess ? theme.success : theme.danger }]}>
            {message}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.label, { color: theme.muted }]}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        placeholderTextColor={theme.faint}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        style={[styles.input, { backgroundColor: theme.surface2, color: theme.ink }]}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => void submit()}
        disabled={busy}
        style={[styles.submitBtn, { backgroundColor: theme.accent, opacity: busy ? 0.6 : 1 }]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={theme.paper} />
        ) : (
          <Text style={[styles.submitText, { color: theme.paper }]}>Send reset link</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.3,
    marginTop: spacing.lg,
  },
  sub: {
    fontSize: 14,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  banner: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    borderRadius: radius.sm,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  submitBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    marginTop: spacing.xl,
    paddingVertical: 14,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
