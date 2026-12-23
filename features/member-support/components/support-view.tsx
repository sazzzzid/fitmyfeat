"use client";

import { SupportAnnouncements, SupportFeedbackList, TrainerNotes } from "@/features/member-support/components/support-boards";
import { SupportTickets } from "@/features/member-support/components/support-tickets";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

export function SupportView() {
  const user = useCurrentUser();
  if (!user.data) return null;
  const capabilities = memberCapabilities(user.data, PERMISSIONS.MEMBER_SUPPORT);

  return (
    <div className="space-y-6">
      <SupportTickets canView={capabilities.view} canCreate={capabilities.create} canManage={capabilities.manage} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SupportFeedbackList canView={capabilities.view} canCreate={capabilities.create} canManage={capabilities.manage} />
        <TrainerNotes canView={capabilities.view} canManage={capabilities.manage} />
      </div>
      <SupportAnnouncements canView={capabilities.view} canCreate={capabilities.create} canManage={capabilities.manage} />
    </div>
  );
}
