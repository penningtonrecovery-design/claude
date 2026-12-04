// Sign-in wording shared by the login form, kept here so it can be tested.

// When someone signs up with an email that already has an account, Supabase
// answers as if it worked (so strangers can't probe which emails are
// registered) but sends no email. The returned user has no identities.
export function isExistingAccountSignup(user: { identities?: unknown[] | null } | null | undefined): boolean {
  return Boolean(user && Array.isArray(user.identities) && user.identities.length === 0);
}

export const EXISTING_ACCOUNT_MESSAGE =
  "You already have an account with that email. Sign in below, or use “Email me a link” or “Forgot password?” if you don't know your password.";

export function friendlyAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  if (/invalid login credentials/i.test(message)) {
    return "That email and password don't match. If you usually sign in with an emailed link, use “Email me a link”, or choose “Forgot password?”.";
  }
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. Check your inbox for the link.";
  // Supabase's built-in email service only sends a few emails an hour.
  if (/email rate limit/i.test(message)) {
    return "We've sent too many emails in the last hour. Please wait up to an hour, then try again. If you asked for more than one email, only the newest link works.";
  }
  const wait = /after (\d+) seconds?/i.exec(message);
  if (wait) return `Please wait ${wait[1]} seconds before asking for another email.`;
  if (/rate limit|too many/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  if (/already registered/i.test(message)) return "There's already an account with that email. Try signing in.";
  if (/password/i.test(message)) return message;
  return "Something went wrong. Please try again.";
}
