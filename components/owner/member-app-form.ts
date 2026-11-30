import type { MemberAppSettings } from "@/types/member-app";

export const APP_INVALID = "Member app values are not valid";

const COLOR = /^#[0-9a-f]{6}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function brandingPatch(
  current: Pick<MemberAppSettings, "appName" | "primaryColor" | "accentColor">,
  draft: { appName: string; primaryColor: string; accentColor: string },
): { appName?: string | null; primaryColor?: string | null; accentColor?: string | null } | { error: string } {
  const body: { appName?: string | null; primaryColor?: string | null; accentColor?: string | null } = {};
  const name = clearable(draft.appName, current.appName, 40);
  const primary = colorChange(draft.primaryColor, current.primaryColor);
  const accent = colorChange(draft.accentColor, current.accentColor);
  if (name === "invalid" || primary === "invalid" || accent === "invalid") {
    return { error: APP_INVALID };
  }
  if (name !== "same") body.appName = name;
  if (primary !== "same") body.primaryColor = primary;
  if (accent !== "same") body.accentColor = accent;
  return Object.keys(body).length > 0 ? body : { error: APP_INVALID };
}

export function contentPatch(
  current: MemberAppSettings["content"],
  draft: { welcomeTitle: string; welcomeBody: string; supportNote: string },
): { welcomeTitle?: string | null; welcomeBody?: string | null; supportNote?: string | null } | { error: string } {
  const body: { welcomeTitle?: string | null; welcomeBody?: string | null; supportNote?: string | null } = {};
  const title = clearable(draft.welcomeTitle, current.welcomeTitle ?? "", 80);
  const copy = clearable(draft.welcomeBody, current.welcomeBody ?? "", 500);
  const note = clearable(draft.supportNote, current.supportNote ?? "", 200);
  if (title === "invalid" || copy === "invalid" || note === "invalid") {
    return { error: APP_INVALID };
  }
  if (title !== "same") body.welcomeTitle = title;
  if (copy !== "same") body.welcomeBody = copy;
  if (note !== "same") body.supportNote = note;
  return Object.keys(body).length > 0 ? body : { error: APP_INVALID };
}

export function flagPatch<Key extends string>(
  current: Record<Key, boolean>,
  draft: Record<Key, boolean>,
): Partial<Record<Key, boolean>> | { error: string } {
  const body: Partial<Record<Key, boolean>> = {};
  for (const key of Object.keys(current) as Key[]) {
    if (draft[key] !== current[key]) {
      body[key] = draft[key];
    }
  }
  return Object.keys(body).length > 0 ? body : { error: APP_INVALID };
}

export function announcementBody(input: { title: string; body: string; published: boolean }): { title: string; body: string; published?: boolean } | { error: string } {
  if (!isText(input.title, 80) || !isText(input.body, 500)) {
    return { error: APP_INVALID };
  }
  return { title: input.title, body: input.body, ...(input.published ? { published: true } : {}) };
}

export function announcementPatch(
  current: { title: string; body: string; published: boolean },
  draft: { title: string; body: string; published: boolean },
): { title?: string; body?: string; published?: boolean } | { error: string } {
  const body: { title?: string; body?: string; published?: boolean } = {};
  if (draft.title !== current.title) {
    if (!isText(draft.title, 80)) return { error: APP_INVALID };
    body.title = draft.title;
  }
  if (draft.body !== current.body) {
    if (!isText(draft.body, 500)) return { error: APP_INVALID };
    body.body = draft.body;
  }
  if (draft.published !== current.published) {
    body.published = draft.published;
  }
  return Object.keys(body).length > 0 ? body : { error: APP_INVALID };
}

export function notificationBody(input: { title: string; body: string }): { title: string; body: string } | { error: string } {
  if (!isText(input.title, 80) || !isText(input.body, 200)) {
    return { error: APP_INVALID };
  }
  return input;
}

export function messageBody(input: { memberId: string; body: string }): { memberId: string; body: string } | { error: string } {
  if (!UUID.test(input.memberId) || !isText(input.body, 500)) {
    return { error: APP_INVALID };
  }
  return input;
}

function clearable(draft: string, current: string, max: number): string | null | "same" | "invalid" {
  if (draft === current) return "same";
  if (draft.length === 0) return null;
  return isText(draft, max) ? draft : "invalid";
}

function colorChange(draft: string, current: string): string | null | "same" | "invalid" {
  if (draft === current) return "same";
  if (draft.length === 0) return null;
  return COLOR.test(draft) ? draft.toLowerCase() : "invalid";
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /[^\s]/.test(value);
}
