"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { completeGymSetup } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

export function SubmitGymDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const complete = useMutation({
    mutationFn: completeGymSetup,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.gym, saved);
      toast.add({ title: "Gym submitted for approval", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          complete.reset();
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Submit gym for approval?</AlertDialogTitle>
          <AlertDialogDescription>
            After submission, the gym will become pending and its details can no longer be edited.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {complete.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(complete.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={complete.isPending}>Cancel</AlertDialogCancel>
          <Button type="button" disabled={complete.isPending} onClick={() => complete.mutate()}>
            {complete.isPending ? "Submitting" : "Submit gym"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
