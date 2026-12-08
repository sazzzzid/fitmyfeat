import axios, { type AxiosError } from "axios";
import { ROUTES } from "@/constants/routes";
import { shouldLeaveDisabledStaff, shouldRedirectToSignIn } from "@/lib/auth/flow";
import { clearSession, leaveDisabledStaff } from "@/lib/auth/session";
import { getAccessToken } from "@/lib/auth/token";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Omit `Authorization`. Used by the public join submit. */
    skipAuth?: boolean;
  }
}

export class ApiError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

function baseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_API_URL is not set");
  }
  return url;
}

async function errorBody(body: unknown): Promise<unknown> {
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    try {
      return JSON.parse(await body.text()) as unknown;
    } catch {
      return null;
    }
  }
  return body;
}

function messageFromBody(body: unknown): string | null {
  if (!body || typeof body !== "object" || !("message" in body)) {
    return null;
  }
  const message = (body as { message: unknown }).message;
  return typeof message === "string" && message.length > 0 ? message : null;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong.";
}

export function isStatus(error: unknown, statusCode: number): boolean {
  return error instanceof ApiError && error.statusCode === statusCode;
}

export const apiClient = axios.create({
  // Sends the HttpOnly session cookie. Equivalent to fetch credentials: "include".
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = baseUrl();
  // A public join submit must not send the signed-in token. The gym comes from the code.
  if (config.skipAuth === true) {
    config.headers.delete("Authorization");
    return config;
  }
  const token = getAccessToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!error.response) {
      return Promise.reject(new ApiError(0, "Unable to reach the server."));
    }
    const statusCode = error.response.status;
    const message = messageFromBody(await errorBody(error.response.data)) ?? "Something went wrong.";
    const url = error.config?.url;
    if (typeof window !== "undefined") {
      if (shouldRedirectToSignIn({ statusCode, url, pathname: window.location.pathname })) {
        clearSession();
        window.location.assign(ROUTES.login);
      }
      if (shouldLeaveDisabledStaff({ statusCode, message, url })) {
        leaveDisabledStaff();
      }
    }
    return Promise.reject(new ApiError(statusCode, message));
  },
);
