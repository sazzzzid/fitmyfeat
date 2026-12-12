import { isMapsUrl } from "@/components/owner/gym-form-schema";

/** Owner text on a public gym site is rendered as plain text. These guard the few attributes it fills. */

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** The backend stores `#rrggbb`. Anything else is dropped so it cannot reach a style value. */
export function safeHexColor(value: string | null | undefined): string | undefined {
  return typeof value === "string" && HEX_COLOR.test(value) ? value : undefined;
}

/** Only an absolute `https://` link is rendered. Other schemes, including `javascript:`, are dropped. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  return typeof value === "string" && isMapsUrl(value) ? value : null;
}

/** Owner links open in a new tab, without the opener, a referrer, or an endorsement for search. */
export const EXTERNAL_LINK_REL = "noopener noreferrer nofollow";
