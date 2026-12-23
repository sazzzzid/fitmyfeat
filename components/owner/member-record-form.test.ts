import { describe, expect, it } from "vitest";
import { documentFileError, importBody, noteBody } from "@/components/owner/member-record-form";

describe("member records", () => {
  it("accepts an internal note of 1 to 1000 characters", () => {
    expect(noteBody("Called")).toBe("Called");
    expect(noteBody("")).toEqual({ error: "Member values are not valid" });
    expect(noteBody("n".repeat(1001))).toEqual({ error: "Member values are not valid" });
  });

  it("rejects a document that is not a pdf or image within 2 MB", () => {
    expect(documentFileError({ type: "image/gif", size: 10 })).toBe("Member document must be a file");
    expect(documentFileError({ type: "application/pdf", size: 2_000_001 })).toBe("Member document must be a file");
    expect(documentFileError({ type: "image/png", size: 20 })).toBeNull();
  });

  it("imports 1 to 100 rows and omits the duplicate flag unless asked", () => {
    expect(importBody([{ fullName: "Asha", contact: "555", gender: "female", notes: "", tag: "Morning" }], false)).toEqual({
      members: [{ fullName: "Asha", contact: "555", gender: "female", tags: ["Morning"] }],
    });
    expect(importBody([{ fullName: "", contact: "", gender: "", notes: "", tag: "" }], true)).toEqual({
      error: "Member values are not valid",
    });
    expect(importBody([{ fullName: "Asha", contact: "555", gender: "male", notes: "", tag: "" }], true)).toEqual({
      members: [{ fullName: "Asha", contact: "555", gender: "male" }],
      allowDuplicateContact: true,
    });
    expect(importBody([{ fullName: "Asha", contact: "555", gender: "", notes: "", tag: "" }], false)).toEqual({
      error: "Member values are not valid",
    });
    expect(
      importBody(
        [
          { fullName: "Asha", contact: "555", gender: "other", notes: "", tag: "" },
          { fullName: "Bea", contact: "556", gender: "Female", notes: "", tag: "" },
        ],
        false,
      ),
    ).toEqual({ error: "Member values are not valid" });
    expect(importBody([{ fullName: "Asha", contact: "555", gender: "M", notes: "", tag: "" }], false)).toEqual({
      error: "Member values are not valid",
    });
  });

  it("cleans an import row the same way as add", () => {
    expect(
      importBody([{ fullName: "  Rahul   Sharma ", contact: " 98765 43210 ", gender: "male", notes: "  ", tag: " VIP " }], false),
    ).toEqual({ members: [{ fullName: "Rahul Sharma", contact: "98765 43210", gender: "male", tags: ["VIP"] }] });
    expect(importBody([{ fullName: "   ", contact: "555", gender: "male", notes: "", tag: "" }], false)).toEqual({
      error: "Member values are not valid",
    });
  });
});

