"use client";

import { useState } from "react";
import { staffTitleLabel } from "@/features/staff/schemas/staff-form-schema";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import type { StaffMember } from "@/features/staff/types/staff";
import { useStaff, useToggleStaff } from "@/features/staff/api/staff.hooks";

function accessLine(member: StaffMember): string {
  const flags = [member.view ? "View" : null, member.create ? "Create" : null, member.manage ? "Manage" : null].filter(
    (flag) => flag !== null,
  );
  return `${member.template} · ${flags.length > 0 ? flags.join(", ") : "No access"}`;
}

export function StaffTable({ onEdit }: { onEdit: (staff: StaffMember) => void }) {
  const staff = useStaff();
  const [statusChange, setStatusChange] = useState<StaffMember | null>(null);

  return (
    <QueryResult
      isLoading={staff.isLoading}
      isError={staff.isError}
      error={staff.error}
      onRetry={() => void staff.refetch()}
    >
      {staff.data && staff.data.staff.length === 0 ? (
        <EmptyBlock
          title="No staff yet."
          description="Add someone who can sign in, then give them the password."
        />
      ) : staff.data ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Access</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.data.staff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="py-3 whitespace-normal">
                    <span className="block font-medium">{member.fullName}</span>
                    <span className="mt-0.5 block text-muted-foreground">{member.email}</span>
                  </TableCell>
                  <TableCell className="py-3">{staffTitleLabel(member.title)}</TableCell>
                  <TableCell className="py-3 whitespace-normal text-muted-foreground">{accessLine(member)}</TableCell>
                  <TableCell className="py-3">
                    <StatusText
                      label={member.disabled ? "Disabled" : "Active"}
                      tone={member.disabled ? "muted" : "success"}
                    />
                  </TableCell>
                  <TableCell className="py-3 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => onEdit(member)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setStatusChange(member)}>
                        {member.disabled ? "Enable" : "Disable"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <StaffStatusDialog
            staff={statusChange}
            open={statusChange !== null}
            onOpenChange={(open) => {
              if (!open) {
                setStatusChange(null);
              }
            }}
          />
        </>
      ) : null}
    </QueryResult>
  );
}

function StaffStatusDialog({
  staff,
  open,
  onOpenChange,
}: {
  staff: StaffMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const enabling = staff?.disabled === true;
  const change = useToggleStaff({
    onSuccess: (member) => {
      toast.add({ title: member.disabled ? "Staff enabled." : "Staff disabled.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          change.reset();
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {enabling ? `Enable ${staff?.fullName ?? "this person"}?` : `Disable ${staff?.fullName ?? "this person"}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {enabling
              ? "They can sign in again. This uses a staff seat."
              : "They cannot sign in. This does not delete them, and they stop using a staff seat."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {change.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(change.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={change.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!staff || change.isPending}
            onClick={() => {
              if (staff) {
                change.mutate(staff);
              }
            }}
          >
            {change.isPending ? "Saving" : enabling ? "Enable" : "Disable"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
