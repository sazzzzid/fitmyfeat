import { Suspense } from "react";
import { UsersView } from "@/components/admin/users-view";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingBlock } from "@/components/layout/page-states";

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader title="Users & Owners" description="Every account and its role, and the gym owners with their organizations." />
      <Suspense fallback={<LoadingBlock />}>
        <UsersView />
      </Suspense>
    </>
  );
}
