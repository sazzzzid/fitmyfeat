"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { JoinQrImage, downloadJoinQr, printJoinQr } from "@/components/owner/join-qr-image";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { getMyGym } from "@/lib/api/gyms";
import { getJoinCode, rotateJoinCode } from "@/lib/api/gym-join";
import { queryKeys } from "@/lib/api/query-keys";
import { joinQueryRetry } from "@/lib/gym-join";

export function JoinCodePanel({ canManage }: { canManage: boolean }) {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [retired, setRetired] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const code = useQuery({
    queryKey: queryKeys.joinCode,
    queryFn: getJoinCode,
    retry: joinQueryRetry,
  });
  const gym = useQuery({
    queryKey: queryKeys.gym,
    queryFn: getMyGym,
    enabled: can(PERMISSIONS.MANAGE_GYM_SETUP),
  });
  const gymName = gym.data?.gymName?.trim() ? gym.data.gymName.trim() : null;

  if (code.isPending) {
    return <LoadingBlock />;
  }
  if (code.isError && isMemberGymBlocked(code.error)) {
    return <MemberGymBlocked message="Member management requires an active gym" />;
  }
  if (code.isError) {
    return <ErrorBlock message={getErrorMessage(code.error)} onRetry={() => void code.refetch()} />;
  }
  if (!code.data) {
    return null;
  }

  return (
    <section className="rounded-xl border border-border bg-card px-6 py-5">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <JoinQrImage payload={code.data.payload} canvasRef={canvasRef} />
        <div className="min-w-0 space-y-3">
          {gymName ? <p className="text-lg font-semibold">{gymName}</p> : null}
          <p className="max-w-md text-sm text-muted-foreground">
            A scan asks to join. It does not create a member. The person is added only after this request is approved, and approval does not assign a plan.
          </p>
          {retired ? <p className="text-sm">The previous code is no longer valid.</p> : null}
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9"
              onClick={() => {
                if (canvasRef.current) {
                  printJoinQr(canvasRef.current, gymName);
                }
              }}
            >
              Print
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-9"
              onClick={() => {
                if (canvasRef.current) {
                  downloadJoinQr(canvasRef.current);
                }
              }}
            >
              Download
            </Button>
            {canManage ? (
              <Button type="button" variant="outline" className="h-9" onClick={() => setConfirming(true)}>
                Rotate code
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rotate the join code</DialogTitle>
            <DialogDescription>The code on this screen is replaced. A QR that was already printed will no longer work.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)} disabled={rotating}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={rotating}
              onClick={() => {
                setRotating(true);
                setMessage(null);
                void rotateJoinCode()
                  .then(async (next) => {
                    queryClient.setQueryData(queryKeys.joinCode, next);
                    setRetired(true);
                    setConfirming(false);
                    toast.add({ title: "Join code rotated", type: "success" });
                    await queryClient.invalidateQueries({ queryKey: queryKeys.joinCode });
                  })
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setRotating(false));
              }}
            >
              {rotating ? "Rotating" : "Rotate code"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
