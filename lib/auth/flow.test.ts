import { describe, expect, it } from "vitest";
import { ROUTES } from "@/constants/routes";
import {
  AUTH_COPY,
  isSignInRequest,
  offersNewResetLink,
  passwordLengthMessage,
  resetPasswordClientMessage,
  resetToken,
  shouldLeaveDisabledStaff,
  shouldRedirectToSignIn,
  signInFormMessage,
} from "@/lib/auth/flow";

describe("signInFormMessage", () => {
  it("keeps the API message on one line", () => {
    expect(signInFormMessage("Sign-in input is invalid")).toBe("Sign-in input is invalid");
    expect(signInFormMessage("Email_Address and password do not match a User_Account")).toBe(
      "Email_Address and password do not match a User_Account",
    );
  });

  it("explains that a disabled staff account needs an owner", () => {
    expect(signInFormMessage(AUTH_COPY.staffDisabled)).toBe(AUTH_COPY.staffDisabledLine);
  });
});

describe("reset password client checks", () => {
  it("accepts a password of 1 to 128 characters without trimming", () => {
    expect(passwordLengthMessage(" ")).toBeNull();
    expect(passwordLengthMessage("a")).toBeNull();
    expect(passwordLengthMessage("a".repeat(128))).toBeNull();
    expect(passwordLengthMessage(`  ${"a".repeat(10)}  `)).toBeNull();
  });

  it("rejects an empty password and one longer than 128 characters", () => {
    expect(passwordLengthMessage("")).toBe(AUTH_COPY.passwordNotAccepted);
    expect(passwordLengthMessage("a".repeat(129))).toBe(AUTH_COPY.passwordNotAccepted);
  });

  it("does not call the API when the confirmation differs", () => {
    expect(resetPasswordClientMessage("secret", "Secret")).toBe(AUTH_COPY.passwordMismatch);
    expect(resetPasswordClientMessage("secret", "secret ")).toBe(AUTH_COPY.passwordMismatch);
  });

  it("rejects length only after the confirmation matches", () => {
    expect(resetPasswordClientMessage("", "")).toBe(AUTH_COPY.passwordNotAccepted);
    expect(resetPasswordClientMessage("ok", "ok")).toBeNull();
  });

  it("treats a missing token as invalid and keeps a present token intact", () => {
    expect(resetToken(null)).toBeNull();
    expect(resetToken("")).toBeNull();
    expect(resetToken(" spaced ")).toBe(" spaced ");
  });

  it("offers a new link only for an invalid reset", () => {
    expect(offersNewResetLink(AUTH_COPY.resetInvalid)).toBe(true);
    expect(offersNewResetLink(AUTH_COPY.passwordNotAccepted)).toBe(false);
  });
});

describe("session redirects", () => {
  it("recognizes the sign-in request", () => {
    expect(isSignInRequest("/auth/sign-in")).toBe(true);
    expect(isSignInRequest("https://api.example/auth/sign-in?x=1")).toBe(true);
    expect(isSignInRequest("/auth/me")).toBe(false);
    expect(isSignInRequest(undefined)).toBe(false);
  });

  it("sends an expired session to sign-in and leaves the auth screens alone", () => {
    expect(shouldRedirectToSignIn({ statusCode: 401, url: "/auth/me", pathname: "/owner" })).toBe(true);
    expect(shouldRedirectToSignIn({ statusCode: 401, url: "/auth/sign-in", pathname: ROUTES.login })).toBe(false);
    expect(shouldRedirectToSignIn({ statusCode: 401, url: "/auth/me", pathname: ROUTES.forgotPassword })).toBe(false);
    expect(shouldRedirectToSignIn({ statusCode: 401, url: "/auth/me", pathname: ROUTES.resetPassword })).toBe(false);
    expect(shouldRedirectToSignIn({ statusCode: 400, url: "/auth/me", pathname: "/owner" })).toBe(false);
  });

  it("leaves the portal when a signed-in staff account is disabled", () => {
    expect(shouldLeaveDisabledStaff({ statusCode: 403, message: AUTH_COPY.staffDisabled, url: "/gyms/me" })).toBe(
      true,
    );
    expect(
      shouldLeaveDisabledStaff({ statusCode: 403, message: AUTH_COPY.staffDisabled, url: "/auth/sign-in" }),
    ).toBe(false);
    expect(shouldLeaveDisabledStaff({ statusCode: 403, message: "Other", url: "/gyms/me" })).toBe(false);
  });
});
