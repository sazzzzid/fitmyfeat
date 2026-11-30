"use client";

import { useQuery } from "@tanstack/react-query";
import { MemberAppAccounts, MemberAppMessages } from "@/components/owner/member-app-people";
import { MemberAppAnnouncements, MemberAppNotifications } from "@/components/owner/member-app-posts";
import { MemberAppSettingsForm } from "@/components/owner/member-app-settings";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getMemberApp } from "@/lib/api/member-app";
import { queryKeys } from "@/lib/api/query-keys";

export function OwnerMemberApp() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.MANAGE_GYM_SETUP) : false;
  const settings = useQuery({ queryKey: queryKeys.memberApp, queryFn: getMemberApp, enabled: allowed, retry: false });

  if (!user.data) {
    return null;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }

  return (
    <QueryResult isLoading={settings.isLoading} isError={settings.isError} error={settings.error} onRetry={() => void settings.refetch()}>
      {settings.data ? (
        <div className="space-y-6">
          <MemberAppSettingsForm key={JSON.stringify(settings.data)} settings={settings.data} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <MemberAppAnnouncements />
            <MemberAppNotifications />
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <MemberAppAccounts />
            <MemberAppMessages />
          </div>
        </div>
      ) : null}
    </QueryResult>
  );
}
