import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserRoleDialog } from "@/features/users/components/user-role-dialog";
import { ApiError } from "@/lib/api/client";
import { sessionKeys } from "@/lib/session/session.keys";
import { userKeys } from "@/features/users/api/users.keys";

const { getRoles, updateUserRole, getCurrentUser } = vi.hoisted(() => ({
  getRoles: vi.fn(),
  updateUserRole: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock("@/features/access-control/api/roles.fetchers", () => ({ getRoles: () => getRoles() }));
vi.mock("@/features/users/api/users.fetchers", () => ({ updateUserRole: (body: unknown) => updateUserRole(body) }));
vi.mock("@/features/auth/api/auth.fetchers", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/session/session.fetchers", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

const ROLE_NAMES = ["Super_Admin", "Support_Admin", "Gym_Owner", "Gym_Staff"];

function renderDialog(user: { email: string; role: string }, signedInAs = "support@fitmyfeat.test") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(sessionKeys.currentUser, { id: "me", email: signedInAs, role: "Support_Admin", permissions: [] });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <UserRoleDialog user={user} open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  return { invalidate, onOpenChange };
}

/** base-ui selects an option on the pointer sequence, not on a lone click. */
async function chooseRole(name: string) {
  fireEvent.click(await screen.findByRole("combobox", { name: "Role" }));
  const option = await screen.findByRole("option", { name });
  fireEvent.pointerDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

beforeEach(() => {
  getRoles.mockReset().mockResolvedValue({ roles: ROLE_NAMES.map((name) => ({ name, permissions: {} })) });
  updateUserRole.mockReset();
  getCurrentUser.mockReset();
});

describe("UserRoleDialog", () => {
  it("never offers Gym_Staff, which only staff creation assigns", async () => {
    renderDialog({ email: "owner@gym.test", role: "Gym_Owner" });
    fireEvent.click(await screen.findByRole("combobox", { name: "Role" }));
    await screen.findByRole("option", { name: "Super_Admin" });
    expect(screen.queryByRole("option", { name: "Gym_Staff" })).toBeNull();
  });

  it("shows the API refusal and keeps the dialog open", async () => {
    updateUserRole.mockRejectedValue(new ApiError(403, "Role is above your rank"));
    const { onOpenChange } = renderDialog({ email: "owner@gym.test", role: "Gym_Owner" });
    await chooseRole("Super_Admin");
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    expect(await screen.findByText("Role is above your rank")).toBeTruthy();
    expect(updateUserRole).toHaveBeenCalledWith({ email: "owner@gym.test", roleName: "Super_Admin" });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("refreshes the signed-in account when it changes its own role", async () => {
    updateUserRole.mockResolvedValue({ email: "support@fitmyfeat.test", role: "Gym_Owner" });
    getCurrentUser.mockResolvedValue({ id: "me", email: "support@fitmyfeat.test", role: "Gym_Owner", permissions: [] });
    const { invalidate, onOpenChange } = renderDialog({ email: "support@fitmyfeat.test", role: "Support_Admin" });
    await chooseRole("Gym_Owner");
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: userKeys.users });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: sessionKeys.currentUser });
  });

  it("keeps Save disabled until a different role is chosen", async () => {
    renderDialog({ email: "owner@gym.test", role: "Gym_Owner" });
    await screen.findByRole("combobox", { name: "Role" });
    expect(screen.getByRole("button", { name: "Save role" }).hasAttribute("disabled")).toBe(true);
  });
});
