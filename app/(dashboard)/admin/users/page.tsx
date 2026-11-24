import { UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/layout/page-header";

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader title="Users" description="Every account and its role." />
      <UsersTable />
    </>
  );
}
