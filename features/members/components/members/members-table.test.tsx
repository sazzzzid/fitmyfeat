import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MembersTable } from "@/features/members/components/members/members-table";
import type { Member } from "@/features/members/types/member";

const { getMembers, collectMemberPages, replace, nav } = vi.hoisted(() => ({
  getMembers: vi.fn(),
  collectMemberPages: vi.fn(),
  replace: vi.fn(),
  nav: { cursor: "" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/owner/members",
  useSearchParams: () => new URLSearchParams(nav.cursor.length > 0 ? `cursor=${nav.cursor}` : ""),
}));

vi.mock("@/features/members/api/members.fetchers", async (importOriginal: () => Promise<typeof import("@/features/members/api/members.fetchers")>) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getMembers: (...args: unknown[]) => getMembers(...args),
    collectMemberPages: (...args: unknown[]) => collectMemberPages(...args),
  };
});

const member: Member = {
  id: "member-1",
  memberCode: "0001",
  fullName: "Asha Rao",
  contact: "9000000000",
  gender: "female",
  notes: null,
  leftAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  accountStatus: "active",
  tags: [],
  branchId: null,
  imageValue: null,
  membership: null,
};

function renderTable() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return render(
    <MembersTable
      filter="current"
      query=""
      account="all"
      tag=""
      capabilities={{ view: true, create: false, manage: false }}
      onEdit={() => undefined}
    />,
    { wrapper: Wrapper },
  );
}

describe("MembersTable pages", () => {
  it("shows the first page and appends the next page", async () => {
    nav.cursor = "";
    getMembers.mockReset();
    collectMemberPages.mockReset();
    replace.mockReset();
    getMembers.mockResolvedValue({ members: [member], nextCursor: "page-2" });

    renderTable();
    expect(await screen.findByText("Asha Rao")).toBeTruthy();
    expect(screen.queryByText("1 member")).toBeNull();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByRole("button", { name: "First" })).toBeNull();
    expect(collectMemberPages).not.toHaveBeenCalled();
    expect(getMembers).toHaveBeenCalledWith(undefined, "", { accountStatus: undefined, tag: "" }, "");

    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    await waitFor(() => {
      expect(getMembers).toHaveBeenCalledWith(undefined, "", { accountStatus: undefined, tag: "" }, "page-2");
    });
    expect(replace).not.toHaveBeenCalled();
  });
});
