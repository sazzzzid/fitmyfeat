import { describe, expect, it } from "vitest";
import { logoImageUrl } from "@/lib/gym-identity";
import { MEMBER_IMAGE_INVALID, keepMemberImage, memberCreateForm, memberImageProblem, memberImageUrl, memberUpdateForm } from "@/features/members/components/members/member-image";

function file(type: string, size = 4): File {
  return new File([new Uint8Array(size)], "member.png", { type });
}

describe("memberImageProblem", () => {
  it("accepts a small png, jpeg, webp, or gif", () => {
    expect(memberImageProblem(file("image/png"))).toBeNull();
    expect(memberImageProblem(file("image/jpeg"))).toBeNull();
    expect(memberImageProblem(file("image/webp"))).toBeNull();
    expect(memberImageProblem(file("image/gif"))).toBeNull();
  });

  it("rejects a missing, empty, oversized, or non-image file", () => {
    expect(memberImageProblem(null)).toBe(MEMBER_IMAGE_INVALID);
    expect(memberImageProblem(file("image/png", 0))).toBe(MEMBER_IMAGE_INVALID);
    expect(memberImageProblem(file("image/png", 2_000_001))).toBe(MEMBER_IMAGE_INVALID);
    expect(memberImageProblem(file("text/plain"))).toBe(MEMBER_IMAGE_INVALID);
  });
});

describe("memberImageUrl", () => {
  const id = "3f2b8c1e-5d4a-4e7b-9c0d-1a2b3c4d5e6f";
  const path = `/members/${id}/image?v=0123456789ab`;

  it("joins the API origin, without its trailing slash, to the private versioned path", () => {
    expect(memberImageUrl(path, "http://localhost:3000/")).toBe(`http://localhost:3000${path}`);
    expect(memberImageUrl(path, "https://api.example.test")).toBe(`https://api.example.test${path}`);
  });

  it("returns null for the old public uploads path", () => {
    expect(memberImageUrl("/uploads/member-images/member.png", "http://localhost:3000")).toBeNull();
  });

  it("returns null for a wrong id shape or version", () => {
    expect(memberImageUrl("/members/42/image?v=0123456789ab", "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`/members/${id.toUpperCase()}/image?v=0123456789ab`, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`/members/${id}/image?v=0123456789a`, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`/members/${id}/image`, "http://localhost:3000")).toBeNull();
  });

  it("returns null for an extra query string or a path trick", () => {
    expect(memberImageUrl(`${path}&x=1`, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`/members/../${id}/image?v=0123456789ab`, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`/members/${id}/../image?v=0123456789ab`, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(`https://evil.test${path}`, "http://localhost:3000")).toBeNull();
  });

  it("leaves gym logos on the public uploads path", () => {
    expect(logoImageUrl("/uploads/gym-logos/gym-1.png", "http://localhost:3000/")).toBe(
      "http://localhost:3000/uploads/gym-logos/gym-1.png",
    );
    expect(logoImageUrl(path, "http://localhost:3000")).toBeNull();
  });

  it("returns null without an API origin, and when the member has no photo", () => {
    expect(memberImageUrl(path, "")).toBeNull();
    expect(memberImageUrl(null, "http://localhost:3000")).toBeNull();
    expect(memberImageUrl(undefined, "http://localhost:3000")).toBeNull();
  });
});

describe("keepMemberImage", () => {
  it("keeps the filename, type, and bytes in a separate file", async () => {
    const source = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], "45671.jpg", { type: "image/jpeg" });
    const copy = await keepMemberImage(source);
    expect(copy).not.toBe(source);
    expect(copy?.name).toBe("45671.jpg");
    expect(copy?.type).toBe("image/jpeg");
    expect(new Uint8Array(await copy!.arrayBuffer())).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]));
  });

  it("returns null for an empty file", async () => {
    expect(await keepMemberImage(file("image/jpeg", 0))).toBeNull();
  });
});

describe("member forms", () => {
  const image = file("image/png");

  it("sends create fields as multipart and tags as one JSON field", () => {
    const form = memberCreateForm(
      { fullName: "Asha Rao", contact: "555-0100", gender: "female", notes: null, tags: ["Morning"], allowDuplicateContact: true },
      image,
    );
    expect(form.get("fullName")).toBe("Asha Rao");
    expect(form.get("contact")).toBe("555-0100");
    expect(form.get("gender")).toBe("female");
    expect(form.has("notes")).toBe(false);
    expect(form.get("tags")).toBe('["Morning"]');
    expect(form.get("allowDuplicateContact")).toBe("true");
    expect(form.get("image")).toBe(image);
    expect(form.has("memberCode")).toBe(false);
    expect(form.has("createdAt")).toBe(false);
    expect(form.has("joiningDate")).toBe(false);
    expect(form.has("joinedAt")).toBe(false);
  });

  it("omits tags and the duplicate flag when they are not set", () => {
    const form = memberCreateForm({ fullName: "Asha Rao", contact: "555-0100", gender: "male", notes: "mornings" }, image);
    expect(form.has("tags")).toBe(false);
    expect(form.has("allowDuplicateContact")).toBe(false);
    expect(form.has("memberCode")).toBe(false);
    expect(form.get("gender")).toBe("male");
    expect(form.get("notes")).toBe("mornings");
  });

  it("sends an image-only update and leaves a cleared note out of the form", () => {
    const onlyImage = memberUpdateForm({}, image);
    expect([...onlyImage.keys()]).toEqual(["image"]);
    expect(onlyImage.has("memberCode")).toBe(false);
    expect(onlyImage.has("gender")).toBe(false);
    expect(onlyImage.has("createdAt")).toBe(false);

    const cleared = memberUpdateForm({ fullName: "Bea", notes: null, tags: [], gender: "other" }, image);
    expect(cleared.get("fullName")).toBe("Bea");
    expect(cleared.has("notes")).toBe(false);
    expect(cleared.get("tags")).toBe("[]");
    expect(cleared.get("gender")).toBe("other");
    expect(cleared.has("joiningDate")).toBe(false);
    expect(cleared.has("joinedAt")).toBe(false);
  });
});
