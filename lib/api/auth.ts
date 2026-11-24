import { apiClient } from "@/lib/api/client";
import type { CurrentUser, RegisterResponse, SignInResponse } from "@/types/auth";

export async function register(email: string, password: string): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>("/auth/register", {
    email,
    password,
  });
  return response.data;
}

export async function signIn(email: string, password: string): Promise<SignInResponse> {
  const response = await apiClient.post<SignInResponse>("/auth/sign-in", {
    email,
    password,
  });
  return response.data;
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await apiClient.get<CurrentUser>("/auth/me");
  return response.data;
}

/** Clears the HttpOnly session cookie. The JSON token is dropped by the caller. */
export async function signOut(): Promise<void> {
  await apiClient.post("/auth/sign-out");
}
