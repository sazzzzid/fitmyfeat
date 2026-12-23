import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FinanceDues } from "@/features/gym-finance/components/finance-dues";

const { getOutstanding } = vi.hoisted(() => ({ getOutstanding: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/features/gym-finance/api/gym-finance.fetchers", async (importOriginal: () => Promise<typeof import("@/features/gym-finance/api/gym-finance.fetchers")>) => ({
  ...(await importOriginal()),
  getOutstanding: (...args: unknown[]) => getOutstanding(...args),
}));

describe("pending dues dates", () => {
  it("shows Due since from dueOn and Plan ends from membershipEndsOn, with a dash when missing", async () => {
    getOutstanding.mockResolvedValue({
      total: 1500,
      members: [
        { memberId: "m-1", fullName: "Asha Rao", unpaidAmount: 1000, productName: "Monthly", dueOn: "2026-11-05", membershipEndsOn: "2027-01-22", membershipStatus: "active" },
        { memberId: "m-2", fullName: "Ravi Kumar", unpaidAmount: 500, productName: null, dueOn: "2026-10-01", membershipEndsOn: null, membershipStatus: "none" },
        // Cached before the field existed.
        { memberId: "m-3", fullName: "Old Row", unpaidAmount: 100, productName: null, dueOn: "2026-09-01", membershipStatus: "none" },
      ],
      nextCursor: null,
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <FinanceDues />
      </QueryClientProvider>,
    );

    const headers = (await screen.findAllByRole("columnheader")).map((cell) => cell.textContent);
    expect(headers).toEqual(expect.arrayContaining(["Due since", "Plan ends"]));
    const dueIndex = headers.indexOf("Due since");
    const endsIndex = headers.indexOf("Plan ends");
    const cellsFor = (name: string) => within(screen.getByText(name).closest("tr") as HTMLElement).getAllByRole("cell");

    expect(cellsFor("Asha Rao")[dueIndex]?.textContent).not.toBe("—");
    expect(cellsFor("Asha Rao")[endsIndex]?.textContent).toMatch(/2027/);
    expect(cellsFor("Ravi Kumar")[endsIndex]?.textContent).toBe("—");
    expect(cellsFor("Old Row")[endsIndex]?.textContent).toBe("—");
  });
});
