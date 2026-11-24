import { PendingGymsTable } from "@/components/admin/pending-gyms-table";
import { PageHeader } from "@/components/layout/page-header";

export default function PendingGymsPage() {
  return (
    <>
      <PageHeader title="Pending gyms" description="Gyms waiting for approval." />
      <PendingGymsTable />
    </>
  );
}
