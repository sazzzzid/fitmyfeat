import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FinanceDues } from "@/components/owner/finance-dues";
import { ApiError } from "@/lib/api/client";
import type { OutstandingMember, OutstandingResponse } from "@/types/finance";

const { getOutstanding, get } = vi.hoisted(() => ({ getOutstanding: vi.fn(), get: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
/**
 * The HTTP client is mocked, not the finance module, so the real `getOutstanding` and the real page walk
 * run. Each request is handed to `getOutstanding(q, cursor, signal)` below with the params it sent.
 */
vi.mock("@/lib/api/client", async (importOriginal: () => Promise<typeof import("@/lib/api/client")>) => ({
  ...(await importOriginal()),
  apiClient: { get: (...args: unknown[]) => get(...args) },
}));

const sentParams: Record<string, unknown>[] = [];

beforeEach(() => {
  sentParams.length = 0;
  get.mockReset().mockImplementation(async (url: string, config: { params: Record<string, unknown>; signal?: AbortSignal }) => {
    if (url !== "/gym-finance/outstanding") {
      throw new Error(`unexpected url ${url}`);
    }
    sentParams.push(config.params);
    const q = typeof config.params.q === "string" ? config.params.q : "";
    const cursor = typeof config.params.cursor === "string" ? config.params.cursor : undefined;
    return { data: await getOutstanding(q, cursor, config.signal) };
  });
});

/**
 * 250 dues in server order: largest unpaid first. "aaron" sits on page 2, "Zoe" on page 1,
 * and "Bob" has no due date, so a name sort reads aaron first and Bob last.
 */
const DUES: OutstandingMember[] = Array.from({ length: 250 }, (_, index) => {
  const fullName = index === 5 ? "Zoe" : index === 180 ? "aaron" : index === 30 ? "Bob" : `Member ${String(index).padStart(3, "0")}`;
  return {
    memberId: `m-${index}`,
    fullName,
    unpaidAmount: 100_000 - index,
    productName: "Monthly",
    dueOn: index === 30 ? null : "2026-12-01",
    membershipStatus: index === 30 ? "none" : "active",
  };
});

const PAGES: Record<string, { rows: OutstandingMember[]; next: string | null }> = {
  "": { rows: DUES.slice(0, 100), next: "c2" },
  c2: { rows: DUES.slice(100, 200), next: "c3" },
  c3: { rows: DUES.slice(200), next: null },
};

function page(cursor = ""): OutstandingResponse {
  const found = PAGES[cursor];
  if (!found) {
    throw new Error(`unexpected cursor ${cursor}`);
  }
  return { total: 1_000_000, members: found.rows, nextCursor: found.next };
}

function renderDues() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FinanceDues />
    </QueryClientProvider>,
  );
}

/** base-ui selects an option on the pointer sequence, not on a lone click. */
async function chooseSort(name: string) {
  fireEvent.click(await screen.findByRole("combobox", { name: "Sort" }));
  const option = await screen.findByRole("option", { name });
  fireEvent.pointerDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

function names(): string[] {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent ?? "");
}

beforeEach(() => {
  getOutstanding.mockReset();
});

describe("pending dues sort", () => {
  it("keeps the server order and Load more for the default sort", async () => {
    getOutstanding.mockImplementation((_query: string, cursor?: string) => Promise.resolve(page(cursor)));
    renderDues();

    await waitFor(() => expect(names()).toHaveLength(100));
    expect(names()[0]).toBe("Member 000");
    expect(names()[5]).toBe("Zoe");
    expect(screen.getByRole("button", { name: /Load more/ })).toBeTruthy();
  });

  it("loads all 3 pages before a name sort and shows the right first and last rows", async () => {
    getOutstanding.mockImplementation((_query: string, cursor?: string) => Promise.resolve(page(cursor)));
    renderDues();
    await waitFor(() => expect(names()).toHaveLength(100));

    await chooseSort("Name");

    await waitFor(() => expect(names()).toHaveLength(250));
    const sorted = names();
    expect(sorted[0]).toBe("aaron");
    expect(sorted.at(-2)).toBe("Zoe");
    expect(sorted.at(-1)).toBe("Bob");
    const cursors = sentParams.map((params) => params.cursor ?? "");
    expect(cursors).toEqual(expect.arrayContaining(["c2", "c3"]));
    // Only `limit` and `cursor` go out: no `sort`, and no blank `q`.
    expect(sentParams.every((params) => Object.keys(params).every((key) => key === "limit" || key === "cursor"))).toBe(true);
    expect(screen.queryByRole("button", { name: /Load more/ })).toBeNull();
  });

  it("shows an error with Retry and keeps the previous order when page 2 fails", async () => {
    let failSecond = true;
    getOutstanding.mockImplementation((_query: string, cursor?: string) => {
      if (cursor === "c2" && failSecond) {
        failSecond = false;
        return Promise.reject(new ApiError(500, "Server error"));
      }
      return Promise.resolve(page(cursor));
    });
    renderDues();
    await waitFor(() => expect(names()).toHaveLength(100));

    await chooseSort("Name");

    expect(await screen.findByText(/Could not load every due to sort/)).toBeTruthy();
    expect(names()).toHaveLength(100);
    expect(names()[0]).toBe("Member 000");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(names()).toHaveLength(250));
    expect(names()[0]).toBe("aaron");
  });

  it("disables the sort while loading and never shows a partly sorted list", async () => {
    let release: () => void = () => undefined;
    getOutstanding.mockImplementation((_query: string, cursor?: string) => {
      if (cursor === "c3") {
        return new Promise<OutstandingResponse>((resolve) => {
          release = () => resolve(page("c3"));
        });
      }
      return Promise.resolve(page(cursor));
    });
    renderDues();
    await waitFor(() => expect(names()).toHaveLength(100));

    await chooseSort("Name");

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.queryAllByRole("row")).toHaveLength(0);
    const trigger = screen.getByRole("combobox", { name: "Sort" });
    expect(trigger.hasAttribute("disabled") || trigger.getAttribute("aria-disabled") === "true" || trigger.hasAttribute("data-disabled")).toBe(true);

    release();
    await waitFor(() => expect(names()).toHaveLength(250));
  });

  it("cancels the load when the search changes and never mixes rows from two searches", async () => {
    const signals: AbortSignal[] = [];
    getOutstanding.mockImplementation((query: string, cursor?: string, signal?: AbortSignal) => {
      if (query === "zo") {
        return Promise.resolve({ total: 1, members: [DUES[5]], nextCursor: null });
      }
      if (cursor === "c2" && signal) {
        signals.push(signal);
        // Page 2 of the first search never arrives on its own. It ends only when aborted.
        return new Promise<OutstandingResponse>((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        });
      }
      return Promise.resolve(page(cursor));
    });
    renderDues();
    await waitFor(() => expect(names()).toHaveLength(100));

    await chooseSort("Name");
    await waitFor(() => expect(signals).toHaveLength(1));

    fireEvent.change(screen.getByRole("textbox", { name: "Search member" }), { target: { value: "zo" } });

    await waitFor(() => expect(signals[0]?.aborted).toBe(true));
    await waitFor(() => expect(names()).toEqual(["Zoe"]));
  });
});
