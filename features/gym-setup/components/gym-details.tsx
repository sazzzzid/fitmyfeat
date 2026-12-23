"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { GymEditDialog } from "@/features/gym-setup/components/gym-edit-dialog";
import { isMapsUrl, missingGymFields, submitApprovalAction } from "@/features/gym-setup/schemas/gym-form-schema";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { SubmitGymDialog } from "@/features/gym-setup/components/submit-gym-dialog";
import { Button } from "@/components/ui/button";
import { GYM_STATUS, type GymStatus } from "@/constants/permissions";
import { cn } from "@/lib/utils";
import type { Gym } from "@/features/gym-setup/types/gym";

const LABEL: Record<GymStatus, string> = {
  setup_in_progress: "Setup in progress",
  pending: "Pending",
  active: "Active",
};

const TONE: Record<GymStatus, StatusTone> = {
  setup_in_progress: "warning",
  pending: "info",
  active: "success",
};

const NOTICE: Record<GymStatus, string> = {
  setup_in_progress: "Complete your gym information, then submit it for approval.",
  pending: "Your gym has been submitted and is waiting for Super Admin approval. Details are locked until then.",
  active: "Gym details are locked after approval.",
};

function Field({
  label,
  value,
  className,
  link = false,
}: {
  label: string;
  value: string | null;
  className?: string;
  link?: boolean;
}) {
  const filled = value !== null && value.length > 0;
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("break-words text-sm", !filled && "text-muted-foreground")}>
        {!filled ? (
          "Not set"
        ) : link && isMapsUrl(value) ? (
          <a href={value} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
            Open map
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

/** Details can change only while setup is in progress. The backend locks them from `pending` on. */
export function GymDetails({ gym }: { gym: Gym }) {
  const [editOpen, setEditOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const editable = gym.status === GYM_STATUS.SETUP_IN_PROGRESS;
  const missing = missingGymFields(gym);
  const approval = submitApprovalAction(gym.status, missing.length);
  const code = gym.gymCode;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <LogoTile name={gym.gymName} logoValue={gym.logoValue} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-lg font-semibold">{gym.gymName ?? "Unnamed gym"}</p>
          <p className="text-sm">
            <StatusText label={LABEL[gym.status]} tone={TONE[gym.status]} />
          </p>
        </div>
        {editable ? (
          <Button type="button" variant="outline" className="h-9" onClick={() => setEditOpen(true)}>
            Edit gym
          </Button>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Gym code</p>
          <p
            className={
              code.length > 0
                ? "mt-1 text-xl font-semibold tabular-nums text-primary-strong"
                : "mt-1 text-sm text-muted-foreground"
            }
          >
            {code.length > 0 ? code : "Not set"}
          </p>
        </div>
        {approval.shown ? (
          <div className="flex flex-col items-start gap-2">
            <Button type="button" className="h-9" disabled={!approval.enabled} onClick={() => setSubmitOpen(true)}>
              Submit for approval
            </Button>
            {approval.enabled ? null : (
              <p className="text-xs text-muted-foreground">Add {missing.join(", ").toLowerCase()} to submit.</p>
            )}
          </div>
        ) : null}
      </div>
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Field label="Address" value={gym.address} className="sm:col-span-2" />
        <Field label="Contact" value={gym.contact} />
        <Field label="Opening hours" value={gym.timing} />
        <Field label="Contact email" value={gym.contactEmail} />
        <Field label="Map link" value={gym.mapsUrl} link />
        <Field label="Description" value={gym.description} className="whitespace-pre-line sm:col-span-2" />
      </dl>
      <p className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {NOTICE[gym.status]}
      </p>
      {editable ? <GymEditDialog open={editOpen} gym={gym} onOpenChange={setEditOpen} /> : null}
      {approval.shown ? <SubmitGymDialog open={submitOpen} onOpenChange={setSubmitOpen} /> : null}
    </div>
  );
}
