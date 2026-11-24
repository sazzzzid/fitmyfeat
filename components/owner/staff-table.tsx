"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { staffTitleLabel } from "@/components/owner/staff-form-schema";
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
import { queryKeys } from "@/lib/api/query-keys";
import { disableStaff, enableStaff, getStaff } from "@/lib/api/staff";
import type { StaffMember } from "@/types/staff";

function flagWord(on: boolean): string {
  return on ? "On" : "Off";
}

export function StaffTable({ onEdit }: { onEdit: (staff: StaffMember) => void }) {
  const staff = useQuery({ queryKey: queryKeys.staff, queryFn: getStaff });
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
                <TableHead>Email</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>View</TableHead>
                <TableHead>Create</TableHead>
                <TableHead>Manage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.data.staff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.fullName}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>{staffTitleLabel(member.title)}</TableCell>
                  <TableCell>{member.template}</TableCell>
                  <TableCell>{flagWord(member.view)}</TableCell>
                  <TableCell>{flagWord(member.create)}</TableCell>
                  <TableCell>{flagWord(member.manage)}</TableCell>
                  <TableCell>
                    <StatusText
                      label={member.disabled ? "Disabled" : "Active"}
                      tone={member.disabled ? "muted" : "success"}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button type="button" variant="outline" className="h-8" onClick={() => onEdit(member)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" className="h-8" onClick={() => setStatusChange(member)}>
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
  const queryClient = useQueryClient();
  const enabling = staff?.disabled === true;
  const change = useMutation({
    mutationFn: (member: StaffMember) => (member.disabled ? enableStaff(member.id) : disableStaff(member.id)),
    onSuccess: async (_saved, member) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.staff });
      await queryClient.invalidateQueries({ queryKey: queryKeys.auditLog });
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
