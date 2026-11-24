import { PageHeader } from "@/components/layout/page-header";
import { OwnerDashboard } from "@/components/owner/owner-dashboard";

export default function OwnerDashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="A quick overview of what's happening in your gym." />
      <OwnerDashboard />
    </>
  );
}
