export interface OwnerMarketplaceMoney {
  advanceVerifiedPaise: number;
  balanceCollectedPaise: number;
  outstandingBalancePaise: number;
  saleValuePaise: number;
}

export interface OwnerMarketplaceReport {
  totalProducts: number;
  activeListings: number;
  outOfStockProducts: number;
  pendingReservations: number;
  proofsAwaitingVerification: number;
  readyForPickup: number;
  completedPickups: number;
  cancellationRequests: number;
  refundsPending: number;
  productRequests: number;
  complaintTickets: number;
  generatedAt: string;
  money: OwnerMarketplaceMoney;
}

export interface AdminMarketplaceReport {
  marketplaceEnabledGyms: number;
  marketplaceSubscribers: number;
  activeProducts: number;
  suspendedProducts: number;
  totalReservations: number;
  pendingVerifications: number;
  confirmedReservations: number;
  completedPickups: number;
  cancelledReservations: number;
  pendingComplaints: number;
  productRequests: number;
}

export interface MarketplaceAuditEvent {
  actorId: string;
  gymId: string | null;
  entityType: string;
  entityId: string | null;
  action: string;
  oldValue: unknown;
  newValue: unknown;
  reason: string;
  timestamp: string;
}

export interface MarketplaceNotification {
  id: string;
  gymId: string | null;
  audience: string;
  kind: string;
  entityType: string;
  entityId: string | null;
  title: string;
  readAt: string | null;
  createdAt: string;
}
