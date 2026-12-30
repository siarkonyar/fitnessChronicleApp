/** What getGoogleCredential throws when the user closes Google's prompt. */
export const SIGN_IN_CANCELLED = "SIGN_IN_CANCELLED";

export class SignInCancelledError extends Error {
  readonly code = SIGN_IN_CANCELLED;

  constructor() {
    super("The user cancelled the sign-in");
    this.name = "SignInCancelledError";
  }
}

/**
 * Apple's code for a closed prompt, then Google's on iOS and on Android.
 * Neither is a Firebase error, and a Firebase "cancelled" is a real failure.
 */
const CANCELLATION_CODES = [SIGN_IN_CANCELLED, "1001", "-5", "12501"];
const APPLE_CANCELLATION = /AuthorizationError error 1001\b/;

/** Whether a sign-in ended because the user closed the prompt. */
export function isSignInCancellation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return (
    CANCELLATION_CODES.includes(String(code)) ||
    APPLE_CANCELLATION.test(String(message))
  );
}
