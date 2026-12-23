import { describe, expect, it } from "vitest";
import { ROUTES } from "@/constants/routes";
import {
  AUTH_COPY,
  isReadMethod,
  isSignInRequest,
  offersNewResetLink,
  resetToken,
  safeNextPath,
  shouldHoldForSignIn,
  shouldLeaveDisabledStaff,
  signInFormMessage,
  signInPath,
  unauthorizedQueryAction,
} from "@/lib/session/flow";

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

describe("reset link", () => {
  it("treats a missing token as invalid and keeps a present token intact", () => {
    expect(resetToken(null)).toBeNull();
    expect(resetToken("")).toBeNull();
    expect(resetToken(" spaced ")).toBe(" spaced ");
  });

  it("offers a new link only for an invalid reset", () => {
    expect(offersNewResetLink(AUTH_COPY.resetInvalid)).toBe(true);
    expect(offersNewResetLink("Password is not accepted")).toBe(false);
  });
});

describe("request kinds", () => {
  it("recognizes the sign-in request", () => {
    expect(isSignInRequest("/auth/sign-in")).toBe(true);
    expect(isSignInRequest("https://api.example/auth/sign-in?x=1")).toBe(true);
    expect(isSignInRequest("/auth/me")).toBe(false);
    expect(isSignInRequest(undefined)).toBe(false);
  });

  it("treats GET, HEAD, OPTIONS, and a missing method as reads", () => {
    expect(isReadMethod(undefined)).toBe(true);
    expect(isReadMethod("GET")).toBe(true);
    expect(isReadMethod("head")).toBe(true);
    expect(isReadMethod("options")).toBe(true);
    expect(isReadMethod("post")).toBe(false);
    expect(isReadMethod("DELETE")).toBe(false);
  });
});

describe("shouldHoldForSignIn", () => {
  const change = { statusCode: 401, method: "post", url: "/members", pathname: "/owner/members", retried: false };

  it("holds a change that got a 401 on a protected page", () => {
    expect(shouldHoldForSignIn(change)).toBe(true);
    expect(shouldHoldForSignIn({ ...change, method: "patch" })).toBe(true);
    expect(shouldHoldForSignIn({ ...change, method: "delete" })).toBe(true);
  });

  it("does not hold reads, other statuses, or a request that was already resent", () => {
    expect(shouldHoldForSignIn({ ...change, method: "get" })).toBe(false);
    expect(shouldHoldForSignIn({ ...change, statusCode: 403 })).toBe(false);
    expect(shouldHoldForSignIn({ ...change, retried: true })).toBe(false);
  });

  it("does not hold sign-in, sign-out, or anything on a public page", () => {
    expect(shouldHoldForSignIn({ ...change, url: "/auth/sign-in" })).toBe(false);
    expect(shouldHoldForSignIn({ ...change, url: "/auth/sign-out" })).toBe(false);
    expect(shouldHoldForSignIn({ ...change, pathname: ROUTES.login })).toBe(false);
    expect(shouldHoldForSignIn({ ...change, pathname: "/sites/mygym" })).toBe(false);
  });
});

describe("unauthorizedQueryAction", () => {
  const query = { statusCode: 401, pathname: "/owner/members", hadData: false, dialogOpen: false, leavingDisabledStaff: false };

  it("goes to sign-in when a protected page has nothing loaded", () => {
    expect(unauthorizedQueryAction(query)).toBe("redirect");
  });

  it("opens the dialog when the page already shows data or the dialog is open", () => {
    expect(unauthorizedQueryAction({ ...query, hadData: true })).toBe("dialog");
    expect(unauthorizedQueryAction({ ...query, dialogOpen: true })).toBe("dialog");
  });

  it("does nothing for other statuses, public pages, and a disabled staff exit", () => {
    expect(unauthorizedQueryAction({ ...query, statusCode: 403 })).toBe("none");
    expect(unauthorizedQueryAction({ ...query, pathname: ROUTES.login })).toBe("none");
    expect(unauthorizedQueryAction({ ...query, pathname: ROUTES.resetPassword })).toBe("none");
    expect(unauthorizedQueryAction({ ...query, leavingDisabledStaff: true })).toBe("none");
  });
});

describe("safeNextPath", () => {
  it("keeps a same-origin path with its query and hash", () => {
    expect(safeNextPath("/owner/members?status=active#top")).toBe("/owner/members?status=active#top");
    expect(safeNextPath("/admin/users/42")).toBe("/admin/users/42");
  });

  it("ignores anything that could leave the site", () => {
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("//evil.com/owner")).toBeNull();
    expect(safeNextPath("/\\evil.com")).toBeNull();
    expect(safeNextPath("https://evil.com/owner")).toBeNull();
    expect(safeNextPath("javascript:alert(1)")).toBeNull();
    expect(safeNextPath("owner")).toBeNull();
    expect(safeNextPath("/\tevil.com")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath("")).toBeNull();
  });

  it("ignores the home page and the public auth pages", () => {
    expect(safeNextPath("/")).toBeNull();
    expect(safeNextPath(ROUTES.login)).toBeNull();
    expect(safeNextPath(`${ROUTES.resetPassword}?token=x`)).toBeNull();
  });
});

describe("signInPath", () => {
  it("adds a safe next path and drops an unsafe one", () => {
    expect(signInPath("/owner/members?status=active")).toBe("/sign-in?next=%2Fowner%2Fmembers%3Fstatus%3Dactive");
    expect(signInPath("//evil.com")).toBe(ROUTES.login);
    expect(signInPath(null)).toBe(ROUTES.login);
  });
});

describe("shouldLeaveDisabledStaff", () => {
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
