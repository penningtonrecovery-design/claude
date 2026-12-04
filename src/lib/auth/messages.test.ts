import { describe, expect, it } from "vitest";
import { EXISTING_ACCOUNT_MESSAGE, friendlyAuthError, isExistingAccountSignup } from "./messages";

describe("isExistingAccountSignup", () => {
  it("spots a sign-up for an email that already has an account", () => {
    expect(isExistingAccountSignup({ identities: [] })).toBe(true);
  });
  it("treats a real new sign-up normally", () => {
    expect(isExistingAccountSignup({ identities: [{ provider: "email" }] })).toBe(false);
    expect(isExistingAccountSignup({})).toBe(false);
    expect(isExistingAccountSignup(null)).toBe(false);
  });
  it("tells him to sign in instead", () => {
    expect(EXISTING_ACCOUNT_MESSAGE).toMatch(/already have an account/);
  });
});

describe("friendlyAuthError", () => {
  const err = (m: string) => new Error(m);
  it("explains Supabase's hourly email limit", () => {
    expect(friendlyAuthError(err("email rate limit exceeded"))).toMatch(/up to an hour/);
  });
  it("gives the exact wait for the short per-email cooldown", () => {
    expect(friendlyAuthError(err("For security purposes, you can only request this after 49 seconds."))).toBe(
      "Please wait 49 seconds before asking for another email.",
    );
  });
  it("points to the emailed link when a password doesn't match", () => {
    expect(friendlyAuthError(err("Invalid login credentials"))).toMatch(/Email me a link/);
  });
  it("keeps a generic fallback", () => {
    expect(friendlyAuthError(err("boom"))).toBe("Something went wrong. Please try again.");
  });
});
