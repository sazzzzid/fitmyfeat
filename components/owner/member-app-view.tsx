"use client";

import { useQuery } from "@tanstack/react-query";
import { MemberAppAccounts, MemberAppMessages } from "@/components/owner/member-app-people";
import { MemberAppAnnouncements, MemberAppNotifications } from "@/components/owner/member-app-posts";
import { MemberAppSettingsForm } from "@/components/owner/member-app-settings";
import { ActiveGymSetupGate } from "@/components/owner/active-gym-setup-gate";
import { QueryResult } from "@/components/layout/page-states";
import { getMemberApp } from "@/lib/api/member-app";
import { queryKeys } from "@/lib/api/query-keys";

export function OwnerMemberApp() {
  return (
    <ActiveGymSetupGate>
      <MemberAppBody />
    </ActiveGymSetupGate>
  );
}

function MemberAppBody() {
  const settings = useQuery({ queryKey: queryKeys.memberApp, queryFn: getMemberApp, retry: false });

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
