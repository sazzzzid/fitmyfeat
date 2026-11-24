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
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { activateGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";
import type { PendingGym } from "@/types/gym";

export function ActivateGymDialog({
  gym,
  open,
  onOpenChange,
}: {
  gym: PendingGym | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const activate = useMutation({
    mutationFn: activateGym,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pendingGyms });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.add({ title: "Gym activated", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Activate this gym?</AlertDialogTitle>
          <AlertDialogDescription>
            {gym?.gymName ? `${gym.gymName} will be marked active.` : "This will mark the gym as active."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {gym ? (
          <div className="flex items-center gap-3">
            <LogoTile name={gym.gymName} logoValue={gym.logoValue} />
            <p className="text-sm">{gym.gymName ?? "Unnamed gym"}</p>
          </div>
        ) : null}
        {activate.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(activate.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={activate.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!gym || activate.isPending}
            onClick={() => {
              if (gym) {
                activate.mutate(gym.id);
              }
            }}
          >
            {activate.isPending ? "Activating" : "Activate gym"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
