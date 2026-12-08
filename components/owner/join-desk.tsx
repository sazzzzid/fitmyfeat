"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { MembersGate } from "@/components/owner/members-gate";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { JoinCodePanel } from "@/components/owner/join-code-panel";
import { JoinRequests } from "@/components/owner/join-requests";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getJoinCode } from "@/lib/api/gym-join";
import { queryKeys } from "@/lib/api/query-keys";
import { joinQueryRetry, parseJoinStatus } from "@/lib/gym-join";
import type { JoinRequestStatus } from "@/types/gym-join";

/** Reads `?status=` and `?cursor=`, so it must render inside a Suspense boundary. */
export function JoinDesk() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const user = useCurrentUser();
  const { can } = usePermissions();
  const status = parseJoinStatus(searchParams.get("status"));

  function setStatus(next: JoinRequestStatus) {
    const params = new URLSearchParams(searchParams);
    if (next === "pending") {
      params.delete("status");
    } else {
      params.set("status", next);
    }
    params.delete("cursor");
    const value = params.toString();
    router.replace(value.length === 0 ? pathname : `${pathname}?${value}`, { scroll: false });
  }

  if (!user.data) {
    return null;
  }
  const capabilities = memberCapabilities(user.data);
  if (!capabilities.view) {
    return <ForbiddenBlock />;
  }

  return (
    <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)} blocked="Join requests are available after your gym is approved.">
      <JoinActive>
        <div className="space-y-10">
          <JoinCodePanel canManage={capabilities.manage} />
          <JoinRequests status={status} onStatus={setStatus} canCreate={capabilities.create} canManage={capabilities.manage} />
        </div>
      </JoinActive>
    </MembersGate>
  );
}

function JoinActive({ children }: { children: React.ReactNode }) {
  const code = useQuery({ queryKey: queryKeys.joinCode, queryFn: getJoinCode, retry: joinQueryRetry });
  if (code.isPending) {
    return <LoadingBlock />;
  }
  if (code.isError && isMemberGymBlocked(code.error)) {
    return <MemberGymBlocked message="Member management requires an active gym" />;
  }
  return children;
}
