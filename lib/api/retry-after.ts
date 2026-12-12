/**
 * Seconds to wait from a `Retry-After` value, either delta-seconds or an HTTP date.
 * Null when the header is missing or not valid.
 */
export function parseRetryAfter(value: string | null | undefined, now = Date.now()): number | null {
  const text = value?.trim() ?? "";
  if (text.length === 0) {
    return null;
  }
  if (/^\d+$/.test(text)) {
    return Number(text);
  }
  // An HTTP date always names the month. This keeps values such as "-5" from parsing as a year.
  const at = /[a-z]/i.test(text) ? Date.parse(text) : Number.NaN;
  if (Number.isNaN(at)) {
    return null;
  }
  return Math.max(0, Math.ceil((at - now) / 1000));
}
