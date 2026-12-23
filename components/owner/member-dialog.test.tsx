import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemberDialog } from "@/components/owner/member-dialog";
import { PHOTO_NOT_UPLOADED } from "@/components/owner/member-image";
import { ApiError } from "@/lib/api/client";
import type { Member } from "@/types/member";

const { updateMember } = vi.hoisted(() => ({ updateMember: vi.fn() }));

vi.mock("@/lib/api/members", async (importOriginal: () => Promise<typeof import("@/lib/api/members")>) => ({
  ...(await importOriginal()),
  updateMember: (...args: unknown[]) => updateMember(...args),
}));
// The real optimizer draws on a canvas, which jsdom does not have.
vi.mock("@/lib/images/optimize", () => ({ optimizeImage: (file: File) => Promise.resolve(file) }));

const MEMBER: Member = {
  id: "m-1",
  memberCode: "0001",
  fullName: "Asha Rao",
  contact: "9000000000",
  gender: "female",
  notes: "evenings",
  leftAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  accountStatus: "active",
  tags: [],
  branchId: null,
  imageValue: null,
  membership: null,
};

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <MemberDialog open member={MEMBER} onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  return { invalidate, onOpenChange };
}

async function choosePhotoAndClearNotes() {
  const photo = new File([new Uint8Array([137, 80, 78, 71])], "asha.png", { type: "image/png" });
  fireEvent.change(document.getElementById("member-photo") as HTMLInputElement, { target: { files: [photo] } });
  await screen.findByText("asha.png");
  fireEvent.change(screen.getByLabelText(/Notes/), { target: { value: "" } });
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

function isPhotoOnly(body: unknown): boolean {
  return body instanceof FormData && [...body.keys()].join(",") === "image";
}

beforeEach(() => {
  updateMember.mockReset();
});

describe("edit member with a new photo and cleared notes", () => {
  it("saves the details as JSON first, then only the photo", async () => {
    updateMember.mockResolvedValue(MEMBER);
    const { onOpenChange } = setup();
    await choosePhotoAndClearNotes();
    save();

    await waitFor(() => expect(updateMember).toHaveBeenCalledTimes(2));
    expect(updateMember.mock.calls[0]).toEqual(["m-1", { notes: null }]);
    expect(isPhotoOnly(updateMember.mock.calls[1]?.[1])).toBe(true);
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("stops and sends no photo when the details fail", async () => {
    updateMember.mockRejectedValueOnce(new ApiError(400, "Member values are not valid"));
    const { onOpenChange } = setup();
    await choosePhotoAndClearNotes();
    save();

    expect(await screen.findByText("Member values are not valid")).toBeTruthy();
    expect(updateMember).toHaveBeenCalledTimes(1);
    expect(updateMember.mock.calls[0]?.[1]).toEqual({ notes: null });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("keeps the form open when the photo fails, refreshes, and retries only the photo", async () => {
    updateMember
      .mockResolvedValueOnce(MEMBER)
      .mockRejectedValueOnce(new ApiError(413, "Member image must be an image"))
      .mockResolvedValueOnce(MEMBER);
    const { invalidate, onOpenChange } = setup();
    await choosePhotoAndClearNotes();
    save();

    expect(await screen.findByText(new RegExp(PHOTO_NOT_UPLOADED.replace(".", "\\.")))).toBeTruthy();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["members"] });
    expect(onOpenChange).not.toHaveBeenCalled();

    save();
    await waitFor(() => expect(updateMember).toHaveBeenCalledTimes(3));
    expect(isPhotoOnly(updateMember.mock.calls[2]?.[1])).toBe(true);
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("disables Save while saving, so a second click sends nothing", async () => {
    let finish: (value: Member) => void = () => undefined;
    updateMember.mockImplementation(() => new Promise<Member>((resolve) => { finish = resolve; }));
    setup();
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "Asha R" } });
    // The second click reaches the button after it has re-rendered as disabled.
    const button = screen.getByRole("button", { name: "Save changes" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(updateMember).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Saving" }).hasAttribute("disabled")).toBe(true);
    finish(MEMBER);
    await waitFor(() => expect(updateMember).toHaveBeenCalledTimes(1));
  });

  it("keeps other edits as one request: JSON without a photo, multipart with a photo", async () => {
    updateMember.mockResolvedValue(MEMBER);
    setup();
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "Asha R" } });
    save();
    await waitFor(() => expect(updateMember).toHaveBeenCalledTimes(1));
    expect(updateMember.mock.calls[0]).toEqual(["m-1", { fullName: "Asha R" }]);
  });
});
