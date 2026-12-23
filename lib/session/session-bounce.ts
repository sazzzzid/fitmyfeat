/**
 * Set by the browser for 10 seconds after it confirmed a session through GET /auth/me.
 * It holds no secret. If the server still sees no session cookie (the API cookie is not shared
 * with the web host), the dashboard layout renders instead of redirecting to sign-in again.
 */
export const SESSION_BOUNCE_COOKIE = "fitmyfeat.session-bounce";
export const SESSION_BOUNCE_SECONDS = 10;

/** Request header set by proxy.ts with the path and query of a page request. */
export const REQUEST_PATH_HEADER = "x-fitmyfeat-path";
