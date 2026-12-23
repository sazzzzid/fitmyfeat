import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FinanceActivity } from "@/components/finance/dashboard-model";
import { FinanceDues } from "@/components/owner/finance-dues";
import { FinanceTransactionSheet } from "@/components/owner/finance-transaction-sheet";
import type { OutstandingMember } from "@/types/finance";

const { push, getOutstanding } = vi.hoisted(() => ({ push: vi.fn(), getOutstanding: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock("@/lib/api/finance", async (importOriginal: () => Promise<typeof import("@/lib/api/finance")>) => ({
  ...(await importOriginal()),
  getOutstanding: (...args: unknown[]) => getOutstanding(...args),
}));

function due(memberId: string, fullName: string, membershipStatus: OutstandingMember["membershipStatus"]): OutstandingMember {
  return { memberId, fullName, unpaidAmount: 500, productName: "Monthly", dueOn: "2026-12-01", membershipStatus };
}

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

function income(memberId: string, title: string): FinanceActivity {
  return {
    id: `income:p-${memberId}`,
    paymentId: `p-${memberId}`,
    kind: "income",
    paidOn: "2026-12-01",
    createdAt: "2026-12-01T00:00:00.000Z",
    title,
    detail: "Monthly",
    method: "upi",
    amount: 500,
    memberId,
    listPrice: 500,
    notes: null,
    category: null,
  };
}

beforeEach(() => {
  push.mockReset();
  getOutstanding.mockReset();
});

describe("View member opens the member profile by id", () => {
  it("opens the right profile for an active member, a member who left, and two members with the same name", async () => {
    getOutstanding.mockResolvedValue({
      total: 2000,
      members: [
        due("m-active", "Asha Rao", "active"),
        due("m-left", "Ravi Kumar", "expired"),
        due("m-same-1", "Priya Shah", "active"),
        due("m-same-2", "Priya Shah", "frozen"),
      ],
      nextCursor: null,
    });
    wrap(<FinanceDues />);

    const rows = await screen.findAllByRole("row");
    const body = rows.slice(1);
    expect(body).toHaveLength(4);
    // Matched by name and status, not position, so the test does not depend on the sort.
    const expected: Record<string, string> = {
      "Asha Rao|Active": "m-active",
      "Ravi Kumar|Expired": "m-left",
      "Priya Shah|Active": "m-same-1",
      "Priya Shah|Frozen": "m-same-2",
    };
    for (const row of body) {
      const cells = within(row).getAllByRole("cell");
      const key = `${cells[0]?.textContent}|${cells[3]?.textContent}`;
      fireEvent.click(within(row).getByRole("button", { name: "View member" }));
      expect(push).toHaveBeenLastCalledWith(`/owner/members/${expected[key]}`);
    }
    expect(push).toHaveBeenCalledTimes(4);
    expect(push.mock.calls.some(([href]) => String(href).includes("?q="))).toBe(false);
  });

  it("opens the profile from the transaction details panel", () => {
    wrap(<FinanceTransactionSheet activity={income("m-same-2", "Priya Shah")} onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "View member" }));
    expect(push).toHaveBeenCalledWith("/owner/members/m-same-2");
  });

  it("hides View member for an expense, which has no member", () => {
    const expense: FinanceActivity = {
      ...income("x", "Rent"),
      id: "expense:e-1",
      paymentId: null,
      kind: "expense",
      memberId: null,
      method: null,
      listPrice: null,
      category: "Rent",
    };
    wrap(<FinanceTransactionSheet activity={expense} onOpenChange={() => undefined} />);
    expect(screen.queryByRole("button", { name: "View member" })).toBeNull();
  });
});
