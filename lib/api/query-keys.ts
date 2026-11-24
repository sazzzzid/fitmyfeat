import type { AuditScope } from "@/types/audit-log";
import type { MemberListFilter } from "@/components/owner/member-filter";
import type { SubscriptionStatus } from "@/constants/permissions";
import type { ChargeStatus } from "@/types/finance";

export const queryKeys = {
  currentUser: ["current-user"] as const,
  ownerProfile: ["owner-profile"] as const,
  gym: ["gym", "me"] as const,
  dashboard: ["dashboard"] as const,
  dashboardActivity: (from: string, to: string) => ["dashboard", "activity", from, to] as const,
  /** Prefix of every user query. */
  users: ["users"] as const,
  usersList: (query = "") => ["users", query.trim()] as const,
  roles: ["roles"] as const,
  pendingGyms: ["gyms", "pending"] as const,
  /** Available plans. Also the prefix of `plansAll`, so invalidating it refreshes both lists. */
  plans: ["plans"] as const,
  plansAll: ["plans", "all"] as const,
  /** Prefix of every subscription query. */
  subscriptions: ["subscriptions"] as const,
  subscriptionsMe: ["subscriptions", "me"] as const,
  subscriptionsList: (status: SubscriptionStatus | "all", query = "") => ["subscriptions", "list", status, query.trim()] as const,
  /** Prefix of every member list. Invalidating this refreshes every filter. */
  members: ["members"] as const,
  membersList: (filter: MemberListFilter, query = "") => ["members", filter, query.trim()] as const,
  membershipProducts: ["membership-products"] as const,
  roleTemplates: ["role-templates"] as const,
  staff: ["staff"] as const,
  /** Prefix of both audit lists. Invalidating this refreshes platform and gym. */
  auditLog: ["audit-log"] as const,
  auditLogList: (scope: AuditScope, from = "", to = "") => ["audit-log", scope, from, to] as const,
  /** Prefix of every platform finance query. */
  platformFinance: ["platform-finance"] as const,
  platformPayments: (status: ChargeStatus | "all", from: string, to: string, gymId: string) =>
    ["platform-finance", "payments", status, from, to, gymId] as const,
  platformSettlements: ["platform-finance", "settlements"] as const,
  platformReport: (from: string, to: string) => ["platform-finance", "report", from, to] as const,
  /** Prefix of every gym finance query. */
  gymFinance: ["gym-finance"] as const,
  gymIncome: ["gym-finance", "income"] as const,
  gymIncomeRange: (from: string, to: string) => ["gym-finance", "income", from, to] as const,
  gymExpenses: ["gym-finance", "expenses"] as const,
  gymExpensesRange: (from: string, to: string) => ["gym-finance", "expenses", from, to] as const,
  gymOutstanding: ["gym-finance", "outstanding"] as const,
  gymOutstandingQuery: (query = "") => ["gym-finance", "outstanding", query.trim()] as const,
  gymLedger: (from: string, to: string) => ["gym-finance", "ledger", from, to] as const,
  gymReport: (from: string, to: string) => ["gym-finance", "report", from, to] as const,
  gymInvoice: (id: string) => ["gym-finance", "invoice", id] as const,
  gymReceipt: (id: string) => ["gym-finance", "receipt", id] as const,
  messageTemplates: ["message-templates"] as const,
  /** Prefix of every analytics range. */
  communicationAnalytics: (from: string, to: string) => ["communications", "analytics", from, to] as const,
  /** Prefix of every gym message range. */
  gymMessages: ["gym-communications", "messages"] as const,
  gymMessagesRange: (from: string, to: string) => ["gym-communications", "messages", from, to] as const,
  gymAutomations: ["gym-communications", "automations"] as const,
};
