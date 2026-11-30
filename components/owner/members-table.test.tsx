import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MembersTable } from "@/components/owner/members-table";
import type { Member } from "@/types/member";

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

vi.mock("@/lib/api/members", async (importOriginal: () => Promise<typeof import("@/lib/api/members")>) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getMembers: (...args: unknown[]) => getMembers(...args),
    collectMemberPages: (...args: unknown[]) => collectMemberPages(...args),
  };
});

const member: Member = {
  id: "member-1",
  fullName: "Asha Rao",
  contact: "9000000000",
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
  it("shows the first page and requests the next cursor", async () => {
    nav.cursor = "";
    getMembers.mockReset();
    collectMemberPages.mockReset();
    replace.mockReset();
    getMembers.mockResolvedValue({ members: [member], nextCursor: "page-2" });

    const view = renderTable();
    expect(await screen.findByText("Asha Rao")).toBeTruthy();
    expect(collectMemberPages).not.toHaveBeenCalled();
    expect(getMembers).toHaveBeenCalledWith(undefined, "", { accountStatus: undefined, tag: "" }, "");

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(replace).toHaveBeenCalledWith("/owner/members?cursor=page-2", { scroll: false });

    nav.cursor = "page-2";
    getMembers.mockClear();
    view.rerender(
      <MembersTable
        filter="current"
        query=""
        account="all"
        tag=""
        capabilities={{ view: true, create: false, manage: false }}
        onEdit={() => undefined}
      />,
    );
    await screen.findByText("Asha Rao");
    expect(getMembers).toHaveBeenCalledWith(undefined, "", { accountStatus: undefined, tag: "" }, "page-2");
  });
});
