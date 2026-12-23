import { describe, expect, it } from "vitest";
import { MEMBER_FILTERS } from "@/features/members/types/member";
import { filterMembers, memberListQuery, membersQueryStatus, parseMemberFilter } from "@/features/members/lib/member-filter";

describe("parseMemberFilter", () => {
  it("round-trips each known status", () => {
    for (const status of MEMBER_FILTERS) {
      expect(parseMemberFilter(status)).toBe(status);
      expect(membersQueryStatus(status)).toBe(status);
    }
  });

  it("falls back to the current list for unknown values", () => {
    expect(parseMemberFilter(null)).toBe("current");
    expect(parseMemberFilter("")).toBe("current");
    expect(parseMemberFilter("all")).toBe("current");
    expect(parseMemberFilter("cancelled")).toBe("current");
  });

  it("does not send a status for the current list", () => {
    expect(membersQueryStatus("current")).toBeUndefined();
  });
});

describe("memberListQuery", () => {
  it("omits both params for the current list and a blank search", () => {
    expect(memberListQuery("current", "")).toBe("");
    expect(memberListQuery("current", "   ")).toBe("");
  });

  it("keeps a trimmed search without a status", () => {
    expect(memberListQuery("current", " Asha ")).toBe("?q=Asha");
  });

  it("keeps status and search together", () => {
    expect(memberListQuery("expiring", "555")).toBe("?status=expiring&q=555");
  });

  it("quotes a search that contains reserved characters", () => {
    const params = new URLSearchParams(memberListQuery("left", "Rao, Asha").slice(1));
    expect(params.get("status")).toBe("left");
    expect(params.get("q")).toBe("Rao, Asha");
  });
});

const members = [
  { fullName: "Asha Rao", contact: "555-0100" },
  { fullName: "Dev Shah", contact: "asha@gym.test" },
];

describe("filterMembers", () => {
  it("returns the same rows for an empty or whitespace query", () => {
    expect(filterMembers(members, "")).toBe(members);
    expect(filterMembers(members, "   ")).toBe(members);
  });

  it("matches a name or a contact without caring about case", () => {
    expect(filterMembers(members, "ASHA")).toEqual([members[0], members[1]]);
    expect(filterMembers(members, "555")).toEqual([members[0]]);
  });

  it("finds a member with no phone number by name and not by a phone search", () => {
    const missing = { fullName: "Asha Rao", contact: null };
    const dev = { fullName: "Dev Shah", contact: "asha@gym.test" };
    expect(filterMembers([missing, dev], "rao")).toEqual([missing]);
    expect(filterMembers([missing], "555")).toEqual([]);
    expect(filterMembers([missing], "-")).toEqual([]);
  });

  it("ignores surrounding spaces and returns nothing on a miss", () => {
    expect(filterMembers(members, "  dev  ")).toEqual([members[1]]);
    expect(filterMembers(members, "nobody")).toEqual([]);
  });
});
