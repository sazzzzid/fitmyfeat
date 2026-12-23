import { formatMarketplaceTime } from "@/features/marketplace/shared";
import type { MarketplaceComplaint } from "@/features/marketplace/support/types/marketplace-support";

export function ComplaintClocks({ complaint }: { complaint: MarketplaceComplaint }) {
  return (
    <div className="space-y-1 text-sm">
      <p>Grievance reference {complaint.ticketNumber}</p>
      {complaint.acknowledgementDueAt ? <p>Acknowledgement due {formatMarketplaceTime(complaint.acknowledgementDueAt)}</p> : null}
      {complaint.resolutionDueAt ? <p>Resolution due {formatMarketplaceTime(complaint.resolutionDueAt)}</p> : null}
      {complaint.acknowledgementOverdue ? <p>Acknowledgement is overdue</p> : null}
      {complaint.resolutionOverdue ? <p>Resolution is overdue</p> : null}
      {complaint.acknowledgedAt ? <p>Acknowledged {formatMarketplaceTime(complaint.acknowledgedAt)}</p> : null}
    </div>
  );
}
