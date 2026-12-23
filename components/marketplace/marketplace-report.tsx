"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ErrorBlock } from "@/components/layout/page-states";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { getAdminMarketplaceReport, getOwnerMarketplaceReport } from "@/lib/api/marketplace-activity";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatPaise } from "@/lib/format";
import { adminCountHref, ownerCountHref } from "@/lib/marketplace/activity";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import type { AdminMarketplaceReport, OwnerMarketplaceReport } from "@/types/marketplace-activity";

type OwnerCountField = keyof Omit<OwnerMarketplaceReport, "generatedAt" | "money">;

const OWNER_COUNTS: { field: OwnerCountField; label: string; detail: string }[] = [
  { field: "totalProducts", label: "Products", detail: "Every product in this gym." },
  { field: "activeListings", label: "Active listings", detail: "Published products." },
  { field: "outOfStockProducts", label: "Out of stock", detail: "Nothing left to reserve." },
  { field: "pendingReservations", label: "Pending reservations", detail: "Reserved, awaiting payment, under review, mismatch, or reconciliation." },
  { field: "proofsAwaitingVerification", label: "Proofs to verify", detail: "Under review, mismatch, or reconciliation." },
  { field: "readyForPickup", label: "Ready for pickup", detail: "At the counter." },
  { field: "completedPickups", label: "Completed pickups", detail: "Picked up, including older fulfilled rows." },
  { field: "cancellationRequests", label: "Cancellation requests", detail: "Open requests only." },
  { field: "refundsPending", label: "Refunds pending", detail: "Open refunds only." },
  { field: "productRequests", label: "Product requests", detail: "Every request, not only open ones." },
  { field: "complaintTickets", label: "Complaints", detail: "Submitted, investigating, or escalated." },
];

const ADMIN_COUNTS: { field: keyof AdminMarketplaceReport; label: string; detail: string }[] = [
  { field: "marketplaceEnabledGyms", label: "Enabled gyms", detail: "Marketplace activity is allowed." },
  { field: "marketplaceSubscribers", label: "Subscribers", detail: "The add-on is active, including a plan that already includes it." },
  { field: "activeProducts", label: "Active products", detail: "Published products." },
  { field: "suspendedProducts", label: "Suspended products", detail: "Suspended products." },
  { field: "totalReservations", label: "Reservations", detail: "Every reservation." },
  { field: "pendingVerifications", label: "Pending verifications", detail: "Under review, mismatch, or reconciliation." },
  { field: "confirmedReservations", label: "Confirmed", detail: "Payment verified, including older paid rows." },
  { field: "completedPickups", label: "Completed pickups", detail: "Picked up, including older fulfilled rows." },
  { field: "cancelledReservations", label: "Cancelled", detail: "Cancelled reservations." },
  { field: "pendingComplaints", label: "Pending complaints", detail: "Submitted, investigating, or escalated." },
  { field: "productRequests", label: "Product requests", detail: "Every product request." },
];

const OWNER_GROUPS = [
  { title: "Catalog", fields: ["totalProducts", "activeListings", "outOfStockProducts"] },
  { title: "Reservations", fields: ["pendingReservations", "proofsAwaitingVerification", "readyForPickup", "completedPickups"] },
  { title: "Support", fields: ["cancellationRequests", "refundsPending", "productRequests", "complaintTickets"] },
] as const;

const ADMIN_GROUPS = [
  { title: "Gyms", fields: ["marketplaceEnabledGyms", "marketplaceSubscribers"] },
  { title: "Catalog", fields: ["activeProducts", "suspendedProducts"] },
  { title: "Reservations", fields: ["totalReservations", "pendingVerifications", "confirmedReservations", "completedPickups", "cancelledReservations"] },
  { title: "Support", fields: ["pendingComplaints", "productRequests"] },
] as const;

export function OwnerMarketplaceReportView() {
  const report = useQuery({ queryKey: queryKeys.ownerMarketplaceReport, queryFn: getOwnerMarketplaceReport });
  if (report.isPending) {
    return <ReportPlaceholders groups={OWNER_GROUPS.length} money />;
  }
  if (report.isError) {
    return <ErrorBlock message={getErrorMessage(report.error)} onRetry={() => void report.refetch()} />;
  }
  if (!report.data) {
    return null;
  }
  const money = report.data.money;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportCard label="Advance verified" value={formatPaise(money.advanceVerifiedPaise)} detail="Deposits already checked." />
        <ReportCard label="Balance collected" value={formatPaise(money.balanceCollectedPaise)} detail="Recorded at the counter." />
        <ReportCard label="Outstanding balance" value={formatPaise(money.outstandingBalancePaise)} detail="Still due, not picked up." />
        <ReportCard label="Product sale value" value={formatPaise(money.saleValuePaise)} detail="Product total, not advance plus balance." />
      </div>
      {OWNER_GROUPS.map((group) => (
        <ReportGroup key={group.title} title={group.title}>
          {group.fields.map((field) => {
            const item = OWNER_COUNTS.find((count) => count.field === field);
            if (!item) {
              return null;
            }
            return (
              <ReportCard
                key={item.field}
                href={ownerCountHref(item.field)}
                label={item.label}
                value={formatCount(report.data[item.field])}
                detail={item.detail}
              />
            );
          })}
        </ReportGroup>
      ))}
      <p className="text-sm text-muted-foreground">Generated {formatMarketplaceTime(report.data.generatedAt)}. An unpaid reservation is not included in the money cards.</p>
    </div>
  );
}

export function AdminMarketplaceReportView() {
  const report = useQuery({ queryKey: queryKeys.adminMarketplaceReport, queryFn: getAdminMarketplaceReport });
  if (report.isPending) {
    return <ReportPlaceholders groups={ADMIN_GROUPS.length} />;
  }
  if (report.isError) {
    return <ErrorBlock message={getErrorMessage(report.error)} onRetry={() => void report.refetch()} />;
  }
  if (!report.data) {
    return null;
  }
  return (
    <div className="flex flex-col gap-6">
      {ADMIN_GROUPS.map((group) => (
        <ReportGroup key={group.title} title={group.title}>
          {group.fields.map((field) => {
            const item = ADMIN_COUNTS.find((count) => count.field === field);
            if (!item) {
              return null;
            }
            return (
              <ReportCard
                key={item.field}
                href={adminCountHref(item.field)}
                label={item.label}
                value={formatCount(report.data[item.field])}
                detail={item.detail}
              />
            );
          })}
        </ReportGroup>
      ))}
    </div>
  );
}

function ReportGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </section>
  );
}

function ReportCard({ href, label, value, detail }: { href?: string | null; label: string; value: string; detail: string }) {
  const card = (
    <div className="h-full rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      {href ? <p className="mt-2 text-xs font-medium text-primary-strong">Open</p> : null}
    </div>
  );
  if (!href) {
    return card;
  }
  return (
    <Link href={href} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {card}
    </Link>
  );
}

function ReportPlaceholders({ groups, money = false }: { groups: number; money?: boolean }) {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      {money ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {["advance", "balance", "outstanding", "sales"].map((key) => (
            <Skeleton key={key} className="h-[5.5rem] rounded-xl" />
          ))}
        </div>
      ) : null}
      {Array.from({ length: groups }, (_, index) => (
        <div key={index} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {["one", "two", "three"].map((key) => (
            <Skeleton key={key} className="h-[5.5rem] rounded-xl" />
          ))}
        </div>
      ))}
    </div>
  );
}
