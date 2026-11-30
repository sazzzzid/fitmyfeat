import { CollectionSnapshot } from "@/components/owner/dashboard-collection";
import { ExpiringSoon } from "@/components/owner/dashboard-expiring";
import { RecentActivity } from "@/components/owner/dashboard-activity";
import { DashboardKpis } from "@/components/owner/dashboard-kpis";
import { MembershipActivity, MembershipOverview } from "@/components/owner/dashboard-membership";

/** Gym health first, a single money figure last. Detailed finance lives on the Finance page. */
export function DashboardSections({ canViewMembers, canViewFinance }: { canViewMembers: boolean; canViewFinance: boolean }) {
  return (
    <div className="space-y-8">
      {canViewMembers ? (
        <>
          <DashboardKpis />
          <div className="grid gap-6 lg:grid-cols-2">
            <MembershipOverview />
            <MembershipActivity />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <ExpiringSoon />
            <RecentActivity />
          </div>
        </>
      ) : null}
      {canViewFinance ? <CollectionSnapshot /> : null}
    </div>
  );
}
