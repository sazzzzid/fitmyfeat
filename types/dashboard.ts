export interface PlatformStats {
  userCount: number;
  setupInProgressCount: number;
  pendingCount: number;
  activeCount: number;
}

/** Counts of events inside an inclusive date range. Not derived from the snapshot above. */
export interface DashboardActivity {
  from: string;
  to: string;
  accountsCreated: number;
  gymsSubmitted: number;
  gymsActivated: number;
  subscriptionsStarted: number;
  subscriptionsExpired: number;
}
