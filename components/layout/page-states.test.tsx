import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApiError } from "@/lib/api/client";
import { QueryResult } from "@/components/layout/page-states";

function renderResult(props: { isLoading: boolean; isError: boolean; error: unknown }) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <QueryResult {...props} onRetry={() => retry()}>
        <p>Loaded</p>
      </QueryResult>
    </QueryClientProvider>,
  );
}

const retry = vi.fn();

describe("QueryResult", () => {
  it("shows the skeleton while loading and hides the child", () => {
    renderResult({ isLoading: true, isError: false, error: null });
    expect(screen.queryByText("Loaded")).toBeNull();
    expect(document.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("shows the forbidden state for a 403", () => {
    renderResult({ isLoading: false, isError: true, error: new ApiError(403, "Forbidden") });
    expect(screen.getByText("You do not have access.")).toBeTruthy();
    expect(screen.queryByText("Loaded")).toBeNull();
  });

  it("shows the request id as the reference", () => {
    renderResult({ isLoading: false, isError: true, error: new ApiError(500, "The list failed.", { requestId: "req-42" }) });
    expect(screen.getByText("Reference: req-42")).toBeTruthy();
  });

  it("shows the API message and retries", () => {
    retry.mockReset();
    renderResult({ isLoading: false, isError: true, error: new ApiError(500, "The list failed.") });
    expect(screen.getByText("The list failed.")).toBeTruthy();
    screen.getByRole("button", { name: "Try again" }).click();
    expect(retry).toHaveBeenCalledOnce();
  });
});
