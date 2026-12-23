"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api/client";
import { readAdminNotification, readOwnerNotification } from "@/features/marketplace/activity/api/activity.fetchers";
import { activityKeys } from "@/features/marketplace/activity/api/activity.keys";
import { notificationDestination, notificationKindLabel } from "@/features/marketplace/activity/lib/activity";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import type { MarketplaceNotification } from "@/features/marketplace/activity/types/marketplace-activity";
import { useMarketplaceNotifications } from "@/features/marketplace/activity/api/activity.hooks";

export function MarketplaceNotifications({ scope }: { scope: "owner" | "admin" }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const notifications = useMarketplaceNotifications(scope);

  async function open(notification: MarketplaceNotification) {
    setPendingId(notification.id);
    setMessage(null);
    try {
      const read = notification.readAt
        ? notification
        : await (scope === "owner" ? readOwnerNotification(notification.id) : readAdminNotification(notification.id));
      await queryClient.invalidateQueries({
        queryKey: scope === "owner" ? activityKeys.ownerNotifications : activityKeys.adminNotifications,
      });
      const href = notificationDestination({
        audience: read.audience,
        entityType: read.entityType,
        entityId: read.entityId,
      });
      if (href) {
        router.push(href);
      }
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPendingId(null);
    }
  }

  if (notifications.isPending) {
    return <LoadingBlock />;
  }
  if (notifications.isError) {
    return <ErrorBlock message={getErrorMessage(notifications.error)} onRetry={() => void notifications.refetch()} />;
  }
  if (!notifications.data || notifications.data.notifications.length === 0) {
    return <EmptyBlock title="No notifications." />;
  }
  return (
    <div className="space-y-3">
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Notice</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Open</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {notifications.data.notifications.map((notification) => (
            <TableRow key={notification.id}>
              <TableCell className="whitespace-nowrap">{formatMarketplaceTime(notification.createdAt)}</TableCell>
              <TableCell>{notificationKindLabel(notification.kind)}</TableCell>
              <TableCell className="whitespace-normal">
                {notification.title}
                {notification.kind === "subscription_expiring" ? (
                  <p className="mt-1 text-xs text-muted-foreground">This is not a message to the member.</p>
                ) : null}
              </TableCell>
              <TableCell className={notification.readAt ? undefined : "font-medium"}>{notification.readAt ? "Read" : "Unread"}</TableCell>
              <TableCell className="text-right">
                <Button type="button" variant="outline" size="sm" disabled={pendingId === notification.id} onClick={() => void open(notification)}>
                  {pendingId === notification.id ? "Saving" : "Open"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
