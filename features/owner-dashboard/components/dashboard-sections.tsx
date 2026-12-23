import { CollectionSnapshot } from "@/features/owner-dashboard/components/dashboard-collection";
import { ExpiringSoon } from "@/features/owner-dashboard/components/dashboard-expiring";
import { RecentActivity } from "@/features/owner-dashboard/components/dashboard-activity";
import { MemberStatusCards } from "@/features/members";
import { MembershipActivity, MembershipOverview } from "@/features/owner-dashboard/components/dashboard-membership";

/** Gym health first, a single money figure last. Detailed finance lives on the Finance page. */
export function DashboardSections({ canViewMembers, canViewFinance }: { canViewMembers: boolean; canViewFinance: boolean }) {
  return (
    <div className="space-y-8">
      {canViewMembers ? (
        <>
          <MemberStatusCards />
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
