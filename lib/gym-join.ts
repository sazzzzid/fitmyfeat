import { ApiError, getErrorMessage, isStatus } from "@/lib/api/client";
import type { JoinRequestStatus } from "@/types/gym-join";

export const JOIN_PREFIX = "fitmyfeat:join:";
export const NOT_A_JOIN_CODE = "This is not a gym join code";
export const JOIN_VALUES_INVALID = "Member values are not valid";
export const JOIN_IMAGE_INVALID = "Member image must be an image";
export const JOIN_SENT = "Request sent. The gym will approve it.";
export const TRY_LATER = "Try again later";
export const JOIN_LIST_LIMIT = 50;

const NOT_ONLY_SPACE = /[^ \t\r\n]/;
const USED_BY = "Contact is already used by ";

/** The scanned text must use the join prefix. An attendance code (`ffq_`) does not. */
export function readJoinPayload(text: string): { joinCode: string } | { error: string } {
  const value = text.trim();
  if (!value.startsWith(JOIN_PREFIX)) {
    return { error: NOT_A_JOIN_CODE };
  }
  const joinCode = value.slice(JOIN_PREFIX.length);
  if (joinCode.length === 0) {
    return { error: NOT_A_JOIN_CODE };
  }
  return { joinCode };
}

export function joinNameError(fullName: string): string | null {
  if (fullName.length < 1 || fullName.length > 100 || !NOT_ONLY_SPACE.test(fullName)) {
    return JOIN_VALUES_INVALID;
  }
  return null;
}

/** Length is checked after end whitespace only. Spaces inside the contact stay. */
export function joinContactError(contact: string): string | null {
  const ends = contact.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
  if (ends.length < 1 || ends.length > 254) {
    return JOIN_VALUES_INVALID;
  }
  return null;
}

/** Pending omits `status`. A blank cursor is omitted. `limit` is 50. */
export function joinListParams(status: JoinRequestStatus, cursor?: string): Record<string, string | number> {
  const params: Record<string, string | number> = { limit: JOIN_LIST_LIMIT };
  if (status !== "pending") {
    params.status = status;
  }
  const next = cursor?.trim();
  if (next) {
    params.cursor = next;
  }
  return params;
}

export function parseJoinStatus(value: string | null): JoinRequestStatus {
  if (value === "approved" || value === "rejected") {
    return value;
  }
  return "pending";
}

/** An empty reason is omitted. Whitespace-only or over 500 characters is not sent. */
export function rejectJoinBody(reason: string): { reason?: string } | { error: string } {
  if (reason.length === 0) {
    return {};
  }
  const ends = reason.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
  if (ends.length === 0 || reason.length > 500) {
    return { error: JOIN_VALUES_INVALID };
  }
  return { reason };
}

export function joinSubmitForm(input: {
  joinCode: string;
  fullName: string;
  contact: string;
  image: File;
}): FormData {
  const form = new FormData();
  form.append("joinCode", input.joinCode);
  form.append("fullName", input.fullName);
  form.append("contact", input.contact);
  form.append("image", input.image);
  return form;
}

export function contactUsedBy(message: string): string | null {
  if (!message.startsWith(USED_BY)) {
    return null;
  }
  const name = message.slice(USED_BY.length).trim();
  return name.length > 0 ? name : null;
}

/** A 429 is shown as a wait message and is not retried by the caller. */
export function joinSubmitMessage(error: unknown): string {
  if (isStatus(error, 429)) {
    return TRY_LATER;
  }
  return getErrorMessage(error);
}

export function imageBytesMatch(type: string, bytes: Uint8Array): boolean {
  if (type === "image/png") {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (type === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === "image/gif") {
    return bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
  }
  if (type === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

export function unexpectedJoinResponse(): ApiError {
  return new ApiError(0, "The server returned an unexpected response.");
}

export function joinQueryRetry(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiError &&
    (error.statusCode === 400 ||
      error.statusCode === 401 ||
      error.statusCode === 403 ||
      error.statusCode === 404 ||
      error.statusCode === 409 ||
      error.statusCode === 429)
  ) {
    return false;
  }
  return failureCount < 2;
}
