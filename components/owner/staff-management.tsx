"use client";

import Link from "next/link";
import { useState } from "react";
import { StaffDayAttendance, TrainerAssignment } from "@/components/owner/staff-operations";
import { StaffProfilePanel } from "@/components/owner/staff-profile-panel";
import { StaffRosters } from "@/components/owner/staff-rosters";
import { ROUTES } from "@/constants/routes";

export function StaffManagement() {
  const [selectedId, setSelectedId] = useState("");

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Activity stays on the <Link href={ROUTES.ownerAuditLog} className="underline-offset-4 hover:underline">audit log</Link>.
        A title does not grant permissions, and a later template edit does not change someone already saved.
        A manager is the Manager template, whatever their title is.
      </p>
      <StaffRosters selectedId={selectedId} onSelect={setSelectedId} />
      {selectedId ? <StaffProfilePanel key={selectedId} staffId={selectedId} /> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <StaffDayAttendance />
        <TrainerAssignment />
      </div>
    </div>
  );
}
