"use client";

import { useState } from "react";
import { LeadDetailPanel } from "@/features/leads/components/lead-detail";
import { CreateLead, LeadList } from "@/features/leads/components/lead-list";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

export function LeadsView() {
  const user = useCurrentUser();
  const [selectedId, setSelectedId] = useState("");
  if (!user.data) {
    return null;
  }
  const capabilities = memberCapabilities(user.data, PERMISSIONS.LEADS);
  if (!capabilities.view && !capabilities.create) {
    return <ForbiddenBlock />;
  }

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-sm text-muted-foreground">
        A new lead starts as New. Converting a lead does not create a member. Follow-ups stay on this screen.
      </p>
      {capabilities.view ? <LeadList canCreate={capabilities.create} onSelect={setSelectedId} /> : null}
      {capabilities.create && !capabilities.view ? <CreateLead /> : null}
      {capabilities.view && selectedId ? <LeadDetailPanel key={selectedId} leadId={selectedId} canManage={capabilities.manage} /> : null}
    </div>
  );
}
