export interface UserAccount {
  email: string;
  role: string;
}

export interface UsersResponse {
  users: UserAccount[];
  nextCursor?: string | null;
}

export interface AssignRoleRequest {
  email: string;
  roleName: string;
}

export interface AssignRoleResponse {
  email: string;
  role: string;
}
