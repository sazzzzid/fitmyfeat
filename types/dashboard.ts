export interface OperationsPlanCount {
  code: string;
  gymCount: number;
}

export interface OperationsActivity {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  gymId: string | null;
  createdAt: string;
}

export interface OperationsError {
  occurredAt: string;
  statusCode: number;
  method: string;
  path: string;
}

/** Platform usage from GET /dashboard/operations. Amounts are not part of this body. */
export interface OperationsDashboard {
  totalGyms: number;
  activeGyms: number;
  inactiveGyms: number;
  suspendedGyms: number;
  archivedGyms: number;
  newRegistrations: number;
  totalMembers: number;
  totalGymOwners: number;
  totalStaffUsers: number;
  subscriptionDistribution: {
    none: number;
    plans: OperationsPlanCount[];
  };
  featureUsage: {
    members: number;
    staff: number;
    memberships: number;
    expenses: number;
    messages: number;
    subscriptions: number;
  };
  storageUsage: { bytes: number; fileCount: number };
  apiUsage: {
    scope: "process";
    startedAt: string;
    totalRequests: number;
    successCount: number;
    clientErrorCount: number;
    serverErrorCount: number;
  };
  systemHealth: { api: string; database: string };
  errorMonitoring: { recent: OperationsError[] };
  recentActivities: OperationsActivity[];
}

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
