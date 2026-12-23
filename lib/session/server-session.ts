import type { CurrentUser } from "@/lib/session/types";

export type ServerUser = CurrentUser | "signed-out" | null;

/**
 * "render-unverified": the server saw no session, but the browser confirmed one seconds ago
 * (SESSION_BOUNCE_COOKIE). The dashboard renders and the browser's GET /auth/me decides, so the
 * two checks cannot send the user back and forth.
 */
export function serverSessionAction(user: ServerUser, bounced: boolean): "redirect" | "render" | "render-unverified" {
  if (user !== "signed-out") {
    return "render";
  }
  return bounced ? "render-unverified" : "redirect";
}

/** Maps a `GET /auth/me` status. A 200 body must be a user object. */
export function mapMeResponse(status: number, body: unknown): ServerUser {
  if (status === 401) {
    return "signed-out";
  }
  if (status !== 200 || !isCurrentUser(body)) {
    return null;
  }
  return body;
}

function isCurrentUser(body: unknown): body is CurrentUser {
  if (!body || typeof body !== "object") {
    return false;
  }
  const record = body as { id?: unknown; email?: unknown; role?: unknown; permissions?: unknown };
  return (
    typeof record.id === "string" &&
    typeof record.email === "string" &&
    typeof record.role === "string" &&
    Array.isArray(record.permissions)
  );
}

/** Reads the session cookie on the server. Does not send an Authorization header. */
export async function getServerUser(): Promise<ServerUser> {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    return null;
  }
  try {
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    const cookie = jar.toString();
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/me`, {
      headers: cookie.length > 0 ? { cookie } : {},
      cache: "no-store",
    });
    const body: unknown = await response.json().catch(() => null);
    return mapMeResponse(response.status, body);
  } catch {
    return null;
  }
}
