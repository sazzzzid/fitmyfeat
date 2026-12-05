import { apiClient } from "@/lib/api/client";
import { setAccessToken } from "@/lib/auth/token";
import type { CurrentUser, RegisterResponse } from "@/types/auth";

export async function register(email: string, password: string): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>("/auth/register", {
    email,
    password,
  });
  return response.data;
}

/** Stores the returned access token and keeps the HttpOnly session cookie. */
export async function signIn(email: string, password: string): Promise<void> {
  const response = await apiClient.post<{ accessToken?: unknown }>("/auth/sign-in", { email, password });
  const token = response.data?.accessToken;
  if (typeof token === "string" && token.length > 0) {
    setAccessToken(token);
  }
}

export async function forgotPassword(email: string): Promise<string> {
  const response = await apiClient.post<{ message?: unknown }>("/auth/forgot-password", { email });
  const message = response.data?.message;
  return typeof message === "string" && message.length > 0
    ? message
    : "If an account exists for that Email_Address, a reset link was sent";
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await apiClient.post("/auth/reset-password", { token, password });
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await apiClient.get<CurrentUser>("/auth/me");
  return response.data;
}

/** Clears the HttpOnly session cookie. A 204 response has an empty body. */
export async function signOut(): Promise<void> {
  await apiClient.post("/auth/sign-out");
}
