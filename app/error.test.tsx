import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AppError from "@/app/error";

describe("AppError", () => {
  it("shows the reference when the error has a digest", () => {
    render(<AppError error={Object.assign(new Error("boom"), { digest: "abc123" })} reset={() => undefined} />);
    expect(screen.getByText("This page could not be shown.")).toBeTruthy();
    expect(screen.getByText("Reference: abc123")).toBeTruthy();
  });

  it("omits the reference when there is no digest", () => {
    render(<AppError error={new Error("boom")} reset={() => undefined} />);
    expect(screen.getByText("This page could not be shown.")).toBeTruthy();
    expect(screen.queryByText(/Reference:/)).toBeNull();
  });
});
