"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  STAGE_MEANING,
  gymStatusLabel,
  onboardingParams,
  pipelineFinished,
  stageLinks,
} from "@/components/admin/saas-onboarding-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { organizationPath, userPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getOnboarding, getOnboardingGym } from "@/lib/api/saas-onboarding";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDateTime } from "@/lib/format";
import type { OnboardingGym, OnboardingPipeline, OnboardingStage } from "@/types/saas-onboarding";

const FILTERS = [
  { value: "all", label: "Every gym" },
  { value: "incomplete", label: "Incomplete setup" },
  { value: "complete", label: "Finished every stage" },
];

export function SaasOnboardingView() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const params = onboardingParams(filter);
  const pipeline = useQuery({
    queryKey: queryKeys.saasOnboarding(filter),
    queryFn: () => getOnboarding("error" in params ? undefined : params.complete),
    enabled: !("error" in params),
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-64">
          <ChoiceSelect id="onboarding-filter" label="Pipeline" value={filter} items={FILTERS} onChange={setFilter} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void queryClient.invalidateQueries({ queryKey: ["saas-onboarding"] });
          }}
        >
          Reload
        </Button>
      </div>
      {pipeline.isPending ? <LoadingBlock /> : null}
      {pipeline.isError ? <ErrorBlock message={getErrorMessage(pipeline.error)} onRetry={() => void pipeline.refetch()} /> : null}
      {pipeline.data ? (
        <>
          <Summary summary={pipeline.data.summary} />
          <GymList pipeline={pipeline.data} selectedId={selectedId} onSelect={setSelectedId} />
          {selectedId ? <GymDetail gymId={selectedId} stages={pipeline.data.stages} /> : null}
          <UnassignedOwners owners={pipeline.data.unassignedOwners} />
        </>
      ) : null}
    </div>
  );
}

function Summary({ summary }: { summary: OnboardingPipeline["summary"] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Count label="In the pipeline" value={summary.total} detail="Non-archived gyms and owners with no gym" />
      <Count label="Incomplete" value={summary.incomplete} detail="Gyms that are not finished, plus owners with no gym" />
      <Count label="Finished" value={summary.active} detail="Gyms whose nine stages are all done" />
    </div>
  );
}

function Count({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-lg border border-border px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{formatCount(value)}</p>
      <p className="text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function GymList({
  pipeline,
  selectedId,
  onSelect,
}: {
  pipeline: OnboardingPipeline;
  selectedId: string | null;
  onSelect: (gymId: string) => void;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Gyms</h2>
      {pipeline.gyms.length === 0 ? <EmptyBlock title="No gyms in this view." /> : null}
      <ul className="space-y-2">
        {pipeline.gyms.map((gym) => (
          <li key={gym.gymId}>
            <button type="button" className={`w-full rounded-lg border px-4 py-3 text-left ${selectedId === gym.gymId ? "border-foreground" : "border-border"}`} onClick={() => onSelect(gym.gymId)}>
              <p className="text-sm font-medium">{gym.gymName ?? "Unnamed gym"}</p>
              <p className="text-sm text-muted-foreground">
                {gymStatusLabel(gym.status)} · {gym.ownerEmail} · {gym.planCode ?? "No plan"} · {gym.subdomain ?? "No subdomain"}
              </p>
              <p className="text-sm">{pipelineFinished(gym) ? "Finished" : `Next stage: ${gym.stage}`}</p>
              <StepTrack stages={pipeline.stages} steps={gym.steps} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GymDetail({ gymId, stages }: { gymId: string; stages: OnboardingStage[] }) {
  const gym = useQuery({ queryKey: queryKeys.saasOnboardingGym(gymId), queryFn: () => getOnboardingGym(gymId) });
  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <h2 className="text-sm font-medium">Gym onboarding</h2>
      {gym.isPending ? <LoadingBlock /> : null}
      {gym.isError ? <ErrorBlock message={getErrorMessage(gym.error)} onRetry={() => void gym.refetch()} /> : null}
      {gym.data ? <GymPanel gym={gym.data} stages={stages} /> : null}
    </section>
  );
}

function GymPanel({ gym, stages }: { gym: OnboardingGym; stages: OnboardingStage[] }) {
  const order = stages.length > 0 ? stages : gym.steps.map((step) => step.code);
  return (
    <div className="space-y-4">
      <p className="text-sm">
        <Link href={organizationPath(gym.gymId)} className="underline-offset-4 hover:underline">{gym.gymName ?? "Unnamed gym"}</Link>
        {" · "}{gymStatusLabel(gym.status)} · {gym.ownerEmail}
      </p>
      <p className="text-sm text-muted-foreground">
        Plan {gym.planCode ?? "none"} · subdomain {gym.subdomain ?? "none"} · {pipelineFinished(gym) ? "Every stage is done" : `The first open stage is ${gym.stage}`}
      </p>
      <ol className="space-y-3">
        {order.map((code) => {
          const step = gym.steps.find((item) => item.code === code);
          const links = stageLinks(code, gym.gymId);
          return (
            <li key={code} className="text-sm">
              <p className="font-medium">{code} · {step?.done ? "Done" : "Open"}</p>
              <p className="text-muted-foreground">{STAGE_MEANING[code]}</p>
              {code === "plan" && gym.planCode ? <p>Plan code {gym.planCode}</p> : null}
              {code === "subdomain" && gym.subdomain ? <p>Subdomain {gym.subdomain}</p> : null}
              {links.length > 0 ? (
                <p className="mt-1 flex flex-wrap gap-3">
                  {links.map((link) => (
                    <Link key={link.href + link.label} href={link.href} className="underline-offset-4 hover:underline">{link.label}</Link>
                  ))}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StepTrack({ stages, steps }: { stages: OnboardingStage[]; steps: OnboardingGym["steps"] }) {
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      {stages.map((code) => `${code} ${steps.find((step) => step.code === code)?.done ? "done" : "open"}`).join(" · ")}
    </p>
  );
}

function UnassignedOwners({ owners }: { owners: OnboardingPipeline["unassignedOwners"] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Registered, no gym</h2>
      <p className="max-w-xl text-sm text-muted-foreground">These owners have registered and have no gym. Their stage is organization.</p>
      {owners.length === 0 ? <EmptyBlock title="No owners without a gym." /> : null}
      <ul className="space-y-2">
        {owners.map((owner) => (
          <li key={owner.userId} className="text-sm">
            <Link href={userPath(owner.userId)} className="underline-offset-4 hover:underline">{owner.email}</Link>
            {" · "}{owner.stage} · {formatDateTime(owner.registeredAt)}
          </li>
        ))}
      </ul>
    </section>
  );
}
