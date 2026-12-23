const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;

/** Whitespace alone is not a saved name or contact. The backend rejects those values. */
export function hasOwnerProfileValue(value: string | null | undefined): boolean {
  return typeof value === "string" && value.length > 0 && NOT_ONLY_WHITESPACE.test(value);
}

/**
 * The profile is created only when both owner name and contact are saved.
 * A missing or half-filled profile stays editable so it can be finished.
 * Email comes from the account and is never part of this check.
 */
export function ownerProfileIsCreated(
  profile: { displayName: string; contact: string } | null | undefined,
): boolean {
  if (!profile) {
    return false;
  }
  return hasOwnerProfileValue(profile.displayName) && hasOwnerProfileValue(profile.contact);
}
