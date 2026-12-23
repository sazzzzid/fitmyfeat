"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { auditDetailText } from "@/features/access-control";
import { chosenGym, SupportGymSelect, useSupportGyms } from "@/features/platform-support/components/support-gym-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { organizationPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { platformSupportKeys } from "@/features/platform-support/api/platform-support.keys";
import { saveOnboarding } from "@/features/platform-support/api/support.fetchers";
import { formatDateTime } from "@/lib/format";
import { useSupportHistory, useSupportOnboarding } from "@/features/platform-support/api/platform-support.hooks";

export function SupportOrganization() {
  const gyms = useSupportGyms();
  const [gymId, setGymId] = useState("");
  const selectedGym = chosenGym(gyms, gymId);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
        <h2 className="text-base font-semibold">Organization history</h2>
        <p className="text-sm text-muted-foreground">The newest 20 audit rows. The full history stays on the organization screen.</p>
        <div className="max-w-sm">
          <SupportGymSelect id="history-gym" label="Gym" value={selectedGym} items={gyms} onChange={setGymId} />
        </div>
        {selectedGym !== "none" ? <History gymId={selectedGym} /> : null}
      </section>
      <Onboarding gymId={selectedGym} />
    </div>
  );
}

function History({ gymId }: { gymId: string }) {
  const history = useSupportHistory(gymId);
  return (
    <div className="space-y-3">
      <Link href={organizationPath(gymId)} className="text-sm underline-offset-4 hover:underline">Open organization</Link>
      {history.isPending ? <LoadingBlock /> : null}
      {history.isError ? <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} /> : null}
      {history.data && history.data.entries.length === 0 ? <EmptyBlock title="No history." /> : null}
      <ul className="text-sm">
        {history.data?.entries.map((entry) => {
          const detail = auditDetailText(entry.detail);
          return (
            <li key={entry.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              {entry.action} · {entry.actorEmail} · {formatDateTime(entry.createdAt)}
              {detail ? ` · ${detail}` : ""}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Onboarding({ gymId }: { gymId: string }) {
  const queryClient = useQueryClient();
  const steps = useSupportOnboarding(gymId, gymId !== "none");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Onboarding</h2>
      <p className="text-sm text-muted-foreground">Saving a step does not change the gym status.</p>
      {gymId !== "none" && steps.isPending ? <LoadingBlock /> : null}
      {steps.isError ? <ErrorBlock message={getErrorMessage(steps.error)} onRetry={() => void steps.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <ul className="text-sm">
        {steps.data?.steps.map((step) => (
          <li key={step.step} className="flex flex-wrap items-center gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
            <span className="w-32">{step.step}</span>
            <span>{step.status}</span>
            <span className="text-muted-foreground">{step.updatedAt ? formatDateTime(step.updatedAt) : "Not saved"}</span>
            <Button
              type="button"
              variant="outline"
              disabled={pending !== null}
              onClick={() => {
                const next = step.status === "done" ? "pending" : "done";
                setPending(step.step);
                setMessage(null);
                void saveOnboarding(gymId, { step: step.step, status: next })
                  .then(() => queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportOnboarding(gymId) }))
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(null));
              }}
            >
              Mark {step.status === "done" ? "pending" : "done"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
