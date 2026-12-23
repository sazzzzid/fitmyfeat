import { describe, expect, it } from "vitest";
import { isStoredContact, memberContactText, memberExportCsv, memberMatchesSearch } from "@/features/members/lib/member-contact";

describe("memberContactText", () => {
  it("shows a missing contact as a hyphen and keeps a real number", () => {
    expect(memberContactText(null)).toBe("-");
    expect(memberContactText(undefined)).toBe("-");
    expect(memberContactText("")).toBe("-");
    expect(memberContactText("9876543210")).toBe("9876543210");
  });
});

describe("isStoredContact", () => {
  it("rejects the display mark, a blank, and whitespace", () => {
    expect(isStoredContact("-")).toBe(false);
    expect(isStoredContact("")).toBe(false);
    expect(isStoredContact("   ")).toBe(false);
    expect(isStoredContact("9876543210")).toBe(true);
  });
});

describe("memberMatchesSearch", () => {
  const member = { fullName: "Asha Rao", contact: null as string | null };

  it("finds a member with no phone number by name", () => {
    expect(memberMatchesSearch(member, "asha")).toBe(true);
    expect(memberMatchesSearch(member, "  RAO ")).toBe(true);
  });

  it("does not match a phone search or the display mark when contact is null", () => {
    expect(memberMatchesSearch(member, "9876")).toBe(false);
    expect(memberMatchesSearch(member, "-")).toBe(false);
  });

  it("still matches a stored phone number", () => {
    expect(memberMatchesSearch({ fullName: "Dev Shah", contact: "555-0100" }, "555")).toBe(true);
  });
});

describe("memberExportCsv", () => {
  it("writes a hyphen only in an empty contact cell", () => {
    const csv = 'id,fullName,contact,gender\n1,"Rao, Asha",,female\n2,Dev,555,male\n';
    expect(memberExportCsv(csv)).toBe('id,fullName,contact,gender\n1,"Rao, Asha",-,female\n2,Dev,555,male');
  });
});
