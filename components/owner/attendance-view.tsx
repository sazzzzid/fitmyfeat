"use client";

import { useState } from "react";
import { AttendanceDesk } from "@/components/owner/attendance-desk";
import { AttendanceReports } from "@/components/owner/attendance-reports";
import { hasAnyMemberCapability, memberCapabilities } from "@/lib/session/member-capabilities";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

export function AttendanceView() {
  const user = useCurrentUser();
  const [visitId, setVisitId] = useState("");

  if (!user.data) {
    return null;
  }
  const capabilities = memberCapabilities(user.data, PERMISSIONS.ATTENDANCE);
  if (!hasAnyMemberCapability(capabilities)) {
    return <ForbiddenBlock />;
  }

  return (
    <div className="space-y-8">
      {capabilities.create || capabilities.manage || capabilities.view ? (
        <AttendanceDesk capabilities={capabilities} visitId={visitId} onVisitId={setVisitId} />
      ) : null}
      {capabilities.view ? (
        <AttendanceReports
          canManage={capabilities.manage}
          onCorrect={(id) => {
            setVisitId(id);
          }}
        />
      ) : null}
    </div>
  );
}
