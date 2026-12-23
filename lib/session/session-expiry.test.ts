import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isSessionDialogOpen,
  openSessionDialog,
  sessionAbandoned,
  sessionRestored,
  subscribeSessionDialog,
  waitForSignIn,
} from "@/lib/session/session-expiry";

afterEach(() => {
  sessionAbandoned(new Error("cleanup"));
});

describe("session dialog state", () => {
  it("opens once for many waiting requests and releases them all on sign-in", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSessionDialog(listener);
    const waits = [waitForSignIn(), waitForSignIn(), waitForSignIn()];
    expect(isSessionDialogOpen()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    sessionRestored();

    await expect(Promise.all(waits)).resolves.toEqual([undefined, undefined, undefined]);
    expect(isSessionDialogOpen()).toBe(false);
    unsubscribe();
  });

  it("fails waiting requests when the user gives up", async () => {
    const reason = new Error("signed out");
    const wait = waitForSignIn();
    sessionAbandoned(reason);
    await expect(wait).rejects.toBe(reason);
    expect(isSessionDialogOpen()).toBe(false);
  });

  it("can open without a waiting request", () => {
    openSessionDialog();
    expect(isSessionDialogOpen()).toBe(true);
  });
});
