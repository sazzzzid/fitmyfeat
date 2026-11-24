import { apiClient } from "@/lib/api/client";
import { collectPages, pageParams } from "@/lib/api/pages";
import type { AssignRoleRequest, AssignRoleResponse, UsersResponse } from "@/types/user";

/** `q` matches email and is omitted when blank. */
export async function getUsers(query?: string): Promise<UsersResponse> {
  const q = query?.trim();
  const users = await collectPages(async (cursor) => {
    const response = await apiClient.get<UsersResponse>("/users", {
      params: pageParams({ q }, cursor),
    });
    return { items: response.data.users, nextCursor: response.data.nextCursor };
  });
  return { users };
}

export async function updateUserRole(body: AssignRoleRequest): Promise<AssignRoleResponse> {
  const response = await apiClient.put<AssignRoleResponse>("/users/role", body);
  return response.data;
}
