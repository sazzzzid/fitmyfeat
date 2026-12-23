import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FinanceOverview } from "@/features/gym-finance/components/finance-overview";
import type { GymIncome, GymReport } from "@/features/gym-finance/types/finance";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const range = { from: "2026-11-01", to: "2026-11-30" };
const income = [
  { id: "p-1", paidOn: "2026-11-02", method: "cash", amountReceived: 1000 },
] as unknown as GymIncome[];

function renderOverview(report: GymReport) {
  render(
    <FinanceOverview
      range={range}
      report={report}
      prior={undefined}
      reportLoading={false}
      reportError={null}
      onRetryReport={() => {}}
      income={income}
      expenses={[]}
      listsLoading={false}
      listsError={null}
      onRetryLists={() => {}}
      outstanding={undefined}
      outstandingFailed={false}
      recent={[]}
      recentLoading={false}
      recentError={null}
      onRetryRecent={() => {}}
      onViewAll={() => {}}
      onOpen={() => {}}
    />,
  );
  return screen.getByRole("heading", { name: "Payment methods" }).closest("section") as HTMLElement;
}

const base: GymReport = { income: 3000, expense: 900, net: 2100, outstanding: 0 };

describe("payment methods", () => {
  it("shows income, expense and net per method, with an Unspecified row, from byMethod", () => {
    const section = renderOverview({
      ...base,
      byMethod: {
        cash: { income: 1000, expense: 200, net: 800 },
        upi: { income: 1500, expense: 0, net: 1500 },
        card: { income: 500, expense: 300, net: 200 },
        unspecified: { income: 0, expense: 400, net: -400 },
      },
    });
    const cells = (label: string) =>
      within(within(section).getByRole("rowheader", { name: label }).closest("tr") as HTMLElement)
        .getAllByRole("cell")
        .map((cell) => cell.textContent?.replace(/\s/g, " "));

    expect(within(section).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "Method",
      "Income",
      "Expense",
      "Net",
    ]);
    expect(cells("Cash")).toEqual([expect.stringContaining("1,000"), expect.stringContaining("200"), expect.stringContaining("800")]);
    expect(cells("UPI")[0]).toContain("1,500");
    expect(cells("Card")[1]).toContain("300");
    expect(cells("Unspecified")[1]).toContain("400");
    expect(cells("Unspecified")[2]).toMatch(/-.*400/);
    expect(within(section).queryByText("Collected")).toBeNull();
  });

  it("falls back to the collection shares when byMethod is missing", () => {
    const section = renderOverview(base);
    expect(within(section).queryByRole("table")).toBeNull();
    expect(within(section).getByText("Collected")).toBeTruthy();
    expect(within(section).getByText("100%")).toBeTruthy();
  });
});
