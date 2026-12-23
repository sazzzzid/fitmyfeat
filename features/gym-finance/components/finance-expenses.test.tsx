import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FinanceExpenses } from "@/features/gym-finance/components/finance-expenses";
import type { Expense } from "@/features/gym-finance/types/finance";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const expenses: Expense[] = [
  { id: "e-1", category: "Rent", amount: 5000, paidOn: "2026-11-02", method: "upi", notes: null, createdAt: "2026-11-02T05:00:00.000Z" },
  { id: "e-2", category: "Utilities", amount: 800, paidOn: "2026-11-03", method: null, notes: null, createdAt: "2026-11-03T05:00:00.000Z" },
  // Cached before the field existed.
  { id: "e-3", category: "Repairs", amount: 300, paidOn: "2026-11-04", notes: null, createdAt: "2026-11-04T05:00:00.000Z" },
];

describe("expenses table", () => {
  it("shows the method, with a dash when there is none", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <FinanceExpenses
          range={{ from: "2026-11-01", to: "2026-11-30" }}
          expenses={expenses}
          loading={false}
          error={null}
          onRetry={() => {}}
        />
      </QueryClientProvider>,
    );
    const table = screen.getByRole("table");
    const headers = within(table).getAllByRole("columnheader").map((cell) => cell.textContent);
    const methodIndex = headers.indexOf("Method");
    expect(methodIndex).toBeGreaterThan(-1);
    const methodFor = (category: string) =>
      within(within(table).getByText(category).closest("tr") as HTMLElement).getAllByRole("cell")[methodIndex]?.textContent;

    expect(methodFor("Rent")).toBe("UPI");
    expect(methodFor("Utilities")).toBe("—");
    expect(methodFor("Repairs")).toBe("—");
  });
});
