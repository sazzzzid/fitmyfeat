import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import {
  JOIN_IMAGE_INVALID,
  JOIN_VALUES_INVALID,
  NOT_A_JOIN_CODE,
  TRY_LATER,
  contactUsedBy,
  imageBytesMatch,
  joinContactError,
  joinListParams,
  joinNameError,
  joinSubmitForm,
  joinSubmitMessage,
  parseJoinStatus,
  readJoinPayload,
  rejectJoinBody,
} from "@/lib/gym-join";

describe("readJoinPayload", () => {
  it("reads the code after the join prefix", () => {
    expect(readJoinPayload("fitmyfeat:join:ffj_abc")).toEqual({ joinCode: "ffj_abc" });
    expect(readJoinPayload("  fitmyfeat:join:ffj_abc\n")).toEqual({ joinCode: "ffj_abc" });
  });

  it("rejects a missing prefix, an empty code, and an attendance code", () => {
    expect(readJoinPayload("ffj_abc")).toEqual({ error: NOT_A_JOIN_CODE });
    expect(readJoinPayload("ffq_attendance")).toEqual({ error: NOT_A_JOIN_CODE });
    expect(readJoinPayload("fitmyfeat:join:")).toEqual({ error: NOT_A_JOIN_CODE });
    expect(readJoinPayload("https://fitmyfeat.com/join")).toEqual({ error: NOT_A_JOIN_CODE });
  });
});

describe("join fields", () => {
  it("rejects a blank name and a name that is only spaces", () => {
    expect(joinNameError("")).toBe(JOIN_VALUES_INVALID);
    expect(joinNameError("   ")).toBe(JOIN_VALUES_INVALID);
    expect(joinNameError("Asha Rao")).toBeNull();
  });

  it("keeps spaces inside a contact and only trims the ends for length", () => {
    expect(joinContactError("555 0100")).toBeNull();
    expect(joinContactError("  555 0100  ")).toBeNull();
    expect(joinContactError("   ")).toBe(JOIN_VALUES_INVALID);
    expect(joinContactError("")).toBe(JOIN_VALUES_INVALID);
  });

  it("sends the contact unchanged and does not send a gym id", () => {
    const image = new File([Uint8Array.from([1])], "photo.png", { type: "image/png" });
    const form = joinSubmitForm({
      joinCode: "ffj_abc",
      fullName: "Asha Rao",
      contact: "555 0100",
      image,
    });
    expect(form.get("joinCode")).toBe("ffj_abc");
    expect(form.get("fullName")).toBe("Asha Rao");
    expect(form.get("contact")).toBe("555 0100");
    expect(form.get("image")).toBe(image);
    expect(form.get("gymId")).toBeNull();
  });
});

describe("join list and reject", () => {
  it("omits status for pending and omits a blank cursor", () => {
    expect(joinListParams("pending")).toEqual({ limit: 50 });
    expect(joinListParams("pending", "  ")).toEqual({ limit: 50 });
    expect(joinListParams("approved", "cursor-1")).toEqual({ limit: 50, status: "approved", cursor: "cursor-1" });
    expect(parseJoinStatus("nope")).toBe("pending");
    expect(parseJoinStatus("rejected")).toBe("rejected");
  });

  it("omits an empty reason and refuses whitespace or a long reason", () => {
    expect(rejectJoinBody("")).toEqual({});
    expect(rejectJoinBody("Not a fit")).toEqual({ reason: "Not a fit" });
    expect(rejectJoinBody("   ")).toEqual({ error: JOIN_VALUES_INVALID });
    expect(rejectJoinBody("a".repeat(501))).toEqual({ error: JOIN_VALUES_INVALID });
  });
});

describe("join submit errors and image bytes", () => {
  it("names the member who already uses the contact", () => {
    expect(contactUsedBy("Contact is already used by Asha Rao")).toBe("Asha Rao");
    expect(contactUsedBy("Join request is already decided")).toBeNull();
  });

  it("turns a rate limit into a wait message", () => {
    expect(joinSubmitMessage(new ApiError(429, "Too many join requests"))).toBe(TRY_LATER);
    expect(joinSubmitMessage(new ApiError(404, "Gym join code was not found"))).toBe("Gym join code was not found");
  });

  it("accepts png, jpeg, gif, and webp signatures", () => {
    expect(imageBytesMatch("image/png", Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBe(true);
    expect(imageBytesMatch("image/jpeg", Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]))).toBe(true);
    expect(imageBytesMatch("image/gif", Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBe(true);
    const webp = new Uint8Array(12);
    webp.set([0x52, 0x49, 0x46, 0x46], 0);
    webp.set([0x57, 0x45, 0x42, 0x50], 8);
    expect(imageBytesMatch("image/webp", webp)).toBe(true);
    expect(imageBytesMatch("image/png", Uint8Array.from([0xff, 0xd8, 0xff]))).toBe(false);
    expect(JOIN_IMAGE_INVALID).toBe("Member image must be an image");
  });
});
