"use client";

import { useState } from "react";
import { ClassCatalog, ClassCreateForm } from "@/components/owner/class-catalog";
import { ClassDay } from "@/components/owner/class-day";
import { ClassReportCard } from "@/components/owner/class-report";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { useCurrentUser } from "@/hooks/use-auth";

export function ClassesView() {
  const user = useCurrentUser();
  const [selectedId, setSelectedId] = useState("");
  if (!user.data) {
    return null;
  }
  const capabilities = memberCapabilities(user.data);
  if (!capabilities.view && !capabilities.create) {
    return <ForbiddenBlock />;
  }

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-sm text-muted-foreground">
        The gym books a member into a session. A full class puts the next booking on the waiting list. Cancelling does not approve the next person, and no message is sent.
      </p>
      {capabilities.view ? (
        <ClassCatalog canCreate={capabilities.create} canManage={capabilities.manage} selectedId={selectedId} onSelect={setSelectedId} />
      ) : null}
      {capabilities.create && !capabilities.view ? <ClassCreateForm /> : null}
      {capabilities.view ? <ClassDay canCreate={capabilities.create} canManage={capabilities.manage} /> : null}
      {capabilities.view ? <ClassReportCard /> : null}
    </div>
  );
}
