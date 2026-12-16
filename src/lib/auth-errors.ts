/**
 * Friendly user-facing messages for Supabase Auth errors.
 *
 * Never surface raw backend errors to users. Supabase error shapes vary
 * ({ code, message, status }), so matching is done on code first and then
 * on case-insensitive message substrings as a fallback.
 */

export interface AuthErrorLike {
  code?: string | null;
  message?: string | null;
  status?: number | null;
}

function normalized(err: AuthErrorLike | null | undefined): { code: string; message: string; status: number | null } {
  return {
    code: String(err?.code ?? "").toLowerCase(),
    message: String(err?.message ?? "").toLowerCase(),
    status: typeof err?.status === "number" ? err.status : null,
  };
}

function isRateLimit(code: string, message: string, status: number | null): boolean {
  return (
    code.includes("rate_limit") ||
    code.includes("over_email_send_rate_limit") ||
    code.includes("too_many") ||
    status === 429 ||
    message.includes("rate limit") ||
    message.includes("too many") ||
    message.includes("email sending is temporarily") ||
    message.includes("try again in about an hour")
  );
}

function isEmailNotConfirmed(code: string, message: string): boolean {
  return (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed") ||
    message.includes("email_not_confirmed") ||
    message.includes("not verified") ||
    (message.includes("confirm") && message.includes("email"))
  );
}

function isInvalidCredentials(code: string, message: string): boolean {
  return (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials") ||
    message.includes("invalid_credentials") ||
    message.includes("incorrect email or password")
  );
}

/** Login: never reveal whether the email exists. Invalid credentials stay generic. */
export function friendlyLoginError(err: AuthErrorLike | null | undefined): string {
  const { code, message, status } = normalized(err);

  if (isEmailNotConfirmed(code, message)) {
    return "Your email isn't confirmed yet. Open the confirmation link we sent you, then try again.";
  }
  if (isRateLimit(code, message, status)) {
    return "Too many attempts right now. Please wait a bit and try again.";
  }
  if (isInvalidCredentials(code, message)) {
    return "Incorrect email or password. Please try again.";
  }
  if (message.includes("network") || message.includes("fetch failed") || message.includes("failed to fetch")) {
    return "Network error. Check your connection and try again.";
  }
  return "Incorrect email or password. Please try again.";
}

/** Password-reset request: always return the generic message on success (no enumeration). */
export const GENERIC_RESET_REQUEST_SUCCESS =
  "The reset link has been sent if an account exists for this email. Check your inbox and spam folder.";

export const INVALID_RESET_LINK_MESSAGE =
  "This password reset link is invalid or has expired. Request a new one.";

export function friendlyResetRequestError(err: AuthErrorLike | null | undefined): string {
  const { code, message, status } = normalized(err);

  if (isRateLimit(code, message, status)) {
    return "Email sending is temporarily limited. Please wait a bit, then request a new reset link.";
  }
  if (message.includes("network") || message.includes("fetch failed") || message.includes("failed to fetch")) {
    return "Network error. Check your connection and try again.";
  }
  // Never reveal whether the email exists — fall back to the generic success text.
  if (!code && !message) {
    return GENERIC_RESET_REQUEST_SUCCESS;
  }
  return GENERIC_RESET_REQUEST_SUCCESS;
}

/** Password update from a recovery session. */
export function friendlyResetUpdateError(err: AuthErrorLike | null | undefined): string {
  const { code, message, status } = normalized(err);

  if (isRateLimit(code, message, status)) {
    return "Too many attempts right now. Please wait a bit and try again.";
  }
  if (
    message.includes("expired") ||
    message.includes("invalid") ||
    message.includes("session") ||
    message.includes("token") ||
    message.includes("recovery") ||
    code.includes("expired") ||
    code.includes("invalid") ||
    status === 401 ||
    status === 403
  ) {
    return INVALID_RESET_LINK_MESSAGE;
  }
  if (message.includes("password") && (message.includes("short") || message.includes("6") || message.includes("length"))) {
    return "Password must be at least 6 characters.";
  }
  if (message.includes("network") || message.includes("fetch failed") || message.includes("failed to fetch")) {
    return "Network error. Check your connection and try again.";
  }
  return "Could not update your password. Request a new reset link and try again.";
}

/** Resend confirmation: friendly mapping, keeps raw Supabase text hidden. */
export function friendlyResendConfirmationError(err: AuthErrorLike | null | undefined): string {
  const { code, message, status } = normalized(err);

  if (isRateLimit(code, message, status)) {
    return "Too many confirmation emails right now — the email quota is full. Try again in about an hour.";
  }
  if (message.includes("network") || message.includes("fetch failed") || message.includes("failed to fetch")) {
    return "Network error. Check your connection and try again.";
  }
  return "Could not resend the confirmation email. Please try again.";
}

export function isValidEmail(value: string): boolean {
  const normalizedEmail = value.trim();
  if (normalizedEmail.length === 0 || normalizedEmail.length > 254) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
}

/** Project password rule (matches existing register form): at least 6 characters. */
export const MIN_PASSWORD_LENGTH = 6;

export function passwordValidationError(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}
