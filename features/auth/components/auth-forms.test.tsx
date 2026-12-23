import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "@/features/auth/components/register-form";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { ApiError } from "@/lib/api/client";
import { AUTH_COPY } from "@/lib/session/flow";
import { PASSWORD_RULE_MESSAGE } from "@/lib/password-rules";
import { SESSION_BOUNCE_COOKIE } from "@/lib/session/session-bounce";

const { auth, router, search } = vi.hoisted(() => ({
  auth: {
    signIn: vi.fn(),
    getCurrentUser: vi.fn(),
    register: vi.fn(),
    resetPassword: vi.fn(),
    forgotPassword: vi.fn(),
    signOut: vi.fn(),
  },
  router: { replace: vi.fn(), push: vi.fn() },
  search: { value: "" },
}));

vi.mock("@/features/auth/api/auth.fetchers", () => auth);
vi.mock("@/lib/session/session.fetchers", () => ({ getCurrentUser: auth.getCurrentUser }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search.value),
}));

function renderForm(form: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{form}</QueryClientProvider>);
}

function type(label: string, value: string) {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

beforeEach(() => {
  Object.values(auth).forEach((mock) => mock.mockReset());
  router.replace.mockReset();
  router.push.mockReset();
  search.value = "";
  document.cookie = `${SESSION_BOUNCE_COOKIE}=; Max-Age=0; Path=/`;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SignInForm", () => {
  it("goes to the safe next path after sign-in and marks the session for the server check", async () => {
    search.value = "next=%2Fowner%2Fmembers%3Fstatus%3Dactive";
    auth.signIn.mockResolvedValue(undefined);
    auth.getCurrentUser.mockResolvedValue({ id: "u1", email: "o@gym.test", role: "Gym_Owner", permissions: [] });
    renderForm(<SignInForm />);

    type("Email", "o@gym.test");
    type("Password", "short");
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/members?status=active"));
    expect(auth.signIn).toHaveBeenCalledWith("o@gym.test", "short");
    expect(document.cookie).toContain(`${SESSION_BOUNCE_COOKIE}=1`);
  });

  it("ignores an unsafe next path and uses the home page", async () => {
    search.value = "next=%2F%2Fevil.com";
    auth.signIn.mockResolvedValue(undefined);
    auth.getCurrentUser.mockResolvedValue({ id: "u1", email: "a@x.test", role: "Super_Admin", permissions: [] });
    renderForm(<SignInForm />);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/admin"));
  });

  it("explains a disabled staff account", async () => {
    auth.signIn.mockRejectedValue(new ApiError(403, AUTH_COPY.staffDisabled));
    renderForm(<SignInForm />);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText(AUTH_COPY.staffDisabledLine)).toBeTruthy();
  });

  it("shows the backend message for wrong credentials without hinting at a lockout", async () => {
    auth.signIn.mockRejectedValue(new ApiError(401, "Email_Address and password do not match a User_Account"));
    renderForm(<SignInForm />);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Email_Address and password do not match a User_Account");
  });

  it("disables submit for Retry-After seconds after a 429 and counts down", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    auth.signIn.mockRejectedValue(new ApiError(429, "Rate limit exceeded", { retryAfterSeconds: 3 }));
    renderForm(<SignInForm />);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    const button = await screen.findByRole("button", { name: "Try again in 3s" });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText(AUTH_COPY.tooManyAttempts)).toBeTruthy();
    expect(auth.signIn).toHaveBeenCalledTimes(1);

    // The countdown interval is installed in an effect. Flush that effect before
    // moving the clock, otherwise the jump happens while no timer exists.
    await act(async () => {});
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    const ready = screen.getByRole("button", { name: "Sign In" });
    expect(ready.hasAttribute("disabled")).toBe(false);
    expect(auth.signIn).toHaveBeenCalledTimes(1);
  });
});

describe("RegisterForm", () => {
  it("rejects a 9-character password on the client with the shared message", async () => {
    renderForm(<RegisterForm />);
    type("Email", "owner@gym.test");
    type("Password", "a".repeat(9));
    type("Confirm password", "a".repeat(9));
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText(PASSWORD_RULE_MESSAGE)).toBeTruthy();
    expect(screen.getByLabelText("Password").getAttribute("aria-invalid")).toBe("true");
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("rejects a confirmation that differs", async () => {
    renderForm(<RegisterForm />);
    type("Password", "a".repeat(10));
    type("Confirm password", "b".repeat(10));
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText(AUTH_COPY.passwordMismatch)).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("registers with a valid password and goes to sign-in", async () => {
    auth.register.mockResolvedValue({ email: "owner@gym.test", role: "Gym_Owner" });
    renderForm(<RegisterForm />);
    type("Email", "owner@gym.test");
    type("Password", "long enough");
    type("Confirm password", "long enough");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sign-in"));
    expect(auth.register).toHaveBeenCalledWith("owner@gym.test", "long enough");
  });

  it("shows the backend message when the API rejects the password", async () => {
    auth.register.mockRejectedValue(new ApiError(400, "Password is not accepted"));
    renderForm(<RegisterForm />);
    type("Password", "long enough");
    type("Confirm password", "long enough");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Password is not accepted")).toBeTruthy();
  });
});

describe("ResetPasswordForm", () => {
  it("shows the invalid state and calls nothing without a token", () => {
    renderForm(<ResetPasswordForm />);
    expect(screen.getByText(AUTH_COPY.resetInvalid)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reset password" })).toBeNull();
  });

  it("checks the shared rule before sending", async () => {
    search.value = "token=abc";
    renderForm(<ResetPasswordForm />);
    type("New password", "short");
    type("Confirm password", "short");
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText(PASSWORD_RULE_MESSAGE)).toBeTruthy();
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it("resets and returns to sign-in with the notice", async () => {
    search.value = "token=abc";
    auth.resetPassword.mockResolvedValue(undefined);
    renderForm(<ResetPasswordForm />);
    type("New password", "a new password");
    type("Confirm password", "a new password");
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/sign-in?reset=1"));
    expect(auth.resetPassword).toHaveBeenCalledWith("abc", "a new password");
  });

  it("offers a new link when the token is no longer valid", async () => {
    search.value = "token=old";
    auth.resetPassword.mockRejectedValue(new ApiError(400, AUTH_COPY.resetInvalid));
    renderForm(<ResetPasswordForm />);
    type("New password", "a new password");
    type("Confirm password", "a new password");
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByRole("link", { name: "Forgot Password?" })).toBeTruthy();
  });

  it("disables submit after a 429", async () => {
    search.value = "token=abc";
    auth.resetPassword.mockRejectedValue(new ApiError(429, "Rate limit exceeded"));
    renderForm(<ResetPasswordForm />);
    type("New password", "a new password");
    type("Confirm password", "a new password");
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    const button = await screen.findByRole("button", { name: /Try again in \d+s/ });
    expect(button.hasAttribute("disabled")).toBe(true);
  });
});
