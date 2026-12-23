import { Suspense } from "react";
import { UsersView } from "@/features/users";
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
