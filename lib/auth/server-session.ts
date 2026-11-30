import type { CurrentUser } from "@/types/auth";

export type ServerUser = CurrentUser | "signed-out" | null;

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
