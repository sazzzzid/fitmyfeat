import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { AssignMembershipDialog } from "@/features/members/components/memberships/assign-membership-dialog";
import type { Member } from "@/features/members/types/member";

const { assignMembership } = vi.hoisted(() => ({
  assignMembership: vi.fn(),
}));

// Partial: the members hooks module also holds the other membership actions.
vi.mock("@/features/members/api/memberships.fetchers", async (importOriginal: () => Promise<typeof import("@/features/members/api/memberships.fetchers")>) => ({
  ...(await importOriginal()),
  assignMembership: (...args: unknown[]) => assignMembership(...args),
  switchMembership: vi.fn(),
}));

vi.mock("@/features/members/api/membership-products.fetchers", () => ({
  getMembershipProducts: () =>
    Promise.resolve({
      products: [
        {
          id: "product-1",
          name: "Monthly",
          price: 1000,
          durationDays: 30,
          planInterval: "monthly",
          benefits: [],
          rules: null,
          isActive: true,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    }),
}));

const member: Member = {
  id: "member-1",
  memberCode: "0001",
  fullName: "Asha Rao",
  contact: "9000000000",
  gender: null,
  notes: null,
  leftAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  accountStatus: "active",
  tags: [],
  branchId: null,
  imageValue: null,
  membership: null,
};

function DialogHarness({ startOpen }: { startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open assign
      </button>
      <AssignMembershipDialog mode="assign" member={member} open={open} onOpenChange={setOpen} />
    </>
  );
}

describe("AssignMembershipDialog", () => {
  it("stays closed until opened and blocks submit until the sale is complete", async () => {
    assignMembership.mockReset();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    render(<DialogHarness startOpen={false} />, { wrapper: Wrapper });
    expect(screen.queryByRole("button", { name: "Assign membership" })).toBeNull();

    screen.getByRole("button", { name: "Open assign" }).click();
    const submit = await screen.findByRole("button", { name: "Assign membership" });
    expect(submit.hasAttribute("disabled")).toBe(true);
    submit.click();
    expect(assignMembership).not.toHaveBeenCalled();
  });
});
