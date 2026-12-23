import axios, { type AxiosError, type AxiosResponseHeaders, type RawAxiosResponseHeaders } from "axios";
import { isReadMethod, shouldHoldForSignIn, shouldLeaveDisabledStaff } from "@/lib/session/flow";
import { parseRetryAfter } from "@/lib/api/retry-after";
import { leaveDisabledStaff } from "@/lib/session/session";
import { waitForSignIn } from "@/lib/session/session-expiry";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Set on the one resend after the user signs in again. */
    sessionRetry?: boolean;
  }
}

export class ApiError extends Error {
  readonly statusCode: number;
  /** `X-Request-Id` from the response. Null until the API sends and exposes it. */
  readonly requestId: string | null;
  /** Seconds from `Retry-After`. Null when the header is missing or not exposed. */
  readonly retryAfterSeconds: number | null;

  constructor(
    statusCode: number,
    message: string,
    details: { requestId?: string | null; retryAfterSeconds?: number | null } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.requestId = details.requestId ?? null;
    this.retryAfterSeconds = details.retryAfterSeconds ?? null;
  }
}

/** Sent on every change so the API can reject cross-site form posts (BE-P1-04). */
export const CSRF_HEADER = "X-Requested-With";
export const CSRF_HEADER_VALUE = "fitmyfeat";

/**
 * Off until the API lists the header in its CORS `allowedHeaders`. Turning it on earlier makes
 * the browser preflight fail for every change.
 */
function sendsCsrfHeader(): boolean {
  return process.env.NEXT_PUBLIC_SEND_CSRF_HEADER === "true";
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

function headerValue(headers: RawAxiosResponseHeaders | AxiosResponseHeaders | undefined, name: string): string | null {
  const value: unknown = headers?.[name];
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function toApiError(error: AxiosError): Promise<ApiError> {
  if (!error.response) {
    return new ApiError(0, "Unable to reach the server.");
  }
  const { status, headers, data } = error.response;
  const message = messageFromBody(await errorBody(data)) ?? "Something went wrong.";
  return new ApiError(status, message, {
    requestId: headerValue(headers, "x-request-id"),
    retryAfterSeconds: status === 429 ? parseRetryAfter(headerValue(headers, "retry-after")) : null,
  });
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong.";
}

/** "Reference: <request id>" for support, when the API sent one. */
export function errorReference(error: unknown): string | undefined {
  return error instanceof ApiError && error.requestId ? `Reference: ${error.requestId}` : undefined;
}

export function isStatus(error: unknown, statusCode: number): boolean {
  return error instanceof ApiError && error.statusCode === statusCode;
}

/**
 * The session is the HttpOnly cookie, sent with `withCredentials`. No token is read or stored
 * in the browser, and no Authorization header is sent.
 */
export const apiClient = axios.create({ withCredentials: true });

apiClient.interceptors.request.use((config) => {
  config.baseURL = baseUrl();
  if (sendsCsrfHeader() && !isReadMethod(config.method)) {
    config.headers.set(CSRF_HEADER, CSRF_HEADER_VALUE);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const apiError = await toApiError(error);
    const config = error.config;
    if (typeof window !== "undefined") {
      if (shouldLeaveDisabledStaff({ statusCode: apiError.statusCode, message: apiError.message, url: config?.url })) {
        leaveDisabledStaff();
      }
      // A 401 on a query is handled by the query cache (lib/session/unauthorized.ts).
      if (
        config &&
        shouldHoldForSignIn({
          statusCode: apiError.statusCode,
          method: config.method,
          url: config.url,
          pathname: window.location.pathname,
          retried: config.sessionRetry === true,
        })
      ) {
        try {
          await waitForSignIn();
        } catch {
          return Promise.reject(apiError);
        }
        return apiClient.request({ ...config, sessionRetry: true });
      }
    }
    return Promise.reject(apiError);
  },
);

/** Public gym pages and their forms. Sends no cookie and has no session handling. */
export const publicApiClient = axios.create({ withCredentials: false });

publicApiClient.interceptors.request.use((config) => {
  config.baseURL = baseUrl();
  return config;
});

publicApiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => Promise.reject(await toApiError(error)),
);
