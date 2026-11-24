import axios, { type AxiosError } from "axios";
import { ROUTES } from "@/constants/routes";
import { clearSession, leaveDisabledStaff } from "@/lib/auth/session";
import { getToken } from "@/lib/auth/token";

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
  baseURL: baseUrl(),
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!error.response) {
      return Promise.reject(new ApiError(0, "Unable to reach the server."));
    }
    const statusCode = error.response.status;
    const message = messageFromBody(error.response.data) ?? "Something went wrong.";
    if (statusCode === 401 && typeof window !== "undefined") {
      clearSession();
      if (window.location.pathname !== ROUTES.login) {
        window.location.assign(ROUTES.login);
      }
    }
    // Sign-in has no token, so a disabled login stays on the form. An open session does not.
    if (
      statusCode === 403 &&
      message === "Staff account is disabled" &&
      getToken() &&
      typeof window !== "undefined"
    ) {
      leaveDisabledStaff();
    }
    return Promise.reject(new ApiError(statusCode, message));
  },
);
