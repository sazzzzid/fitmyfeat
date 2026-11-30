"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { WorkoutSelect } from "@/components/owner/exercise-library";
import { CATEGORY_LABEL, WEEKDAY_LABEL, workoutTemplateBody, type WorkoutItemDraft } from "@/components/owner/workout-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { createWorkoutTemplate, getExercises, getWorkoutTemplate, getWorkoutTemplates, replaceWorkoutTemplate } from "@/lib/api/workouts";
import type { WorkoutTemplate } from "@/types/workout";

const blankItem = (): WorkoutItemDraft => ({ exerciseId: "", sets: "3", reps: "10", restSeconds: "" });

export function WorkoutTemplates({ canManage }: { canManage: boolean }) {
  const [selectedId, setSelectedId] = useState("");
  const templates = useQuery({ queryKey: queryKeys.workoutTemplates, queryFn: getWorkoutTemplates, retry: false });
  const detail = useQuery({
    queryKey: queryKeys.workoutTemplate(selectedId),
    queryFn: () => getWorkoutTemplate(selectedId),
    enabled: selectedId.length > 0,
    retry: false,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Workout templates">
        <QueryResult isLoading={templates.isLoading} isError={templates.isError} error={templates.error} onRetry={() => void templates.refetch()}>
          {(templates.data?.templates.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No workout templates.</p>
          ) : (
            <ul className="text-sm">
              {templates.data?.templates.map((template) => (
                <li key={template.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                  <button type="button" className="w-full text-left" onClick={() => setSelectedId(template.id)}>
                    <span className="font-medium">{template.name}</span>
                    <span className="mt-0.5 block text-muted-foreground">{template.exerciseCount} exercises</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
      </DashboardCard>
      <QueryResult isLoading={detail.isLoading} isError={detail.isError} error={detail.error} onRetry={() => void detail.refetch()}>
        {canManage ? (
          <WorkoutEditor key={detail.data?.id ?? "new"} template={detail.data ?? null} onCreated={() => setSelectedId("")} />
        ) : detail.data ? (
          <WorkoutRead template={detail.data} />
        ) : (
          <p className="text-sm text-muted-foreground">Choose a template.</p>
        )}
      </QueryResult>
    </div>
  );
}

function WorkoutRead({ template }: { template: WorkoutTemplate }) {
  return (
    <DashboardCard title={template.name}>
      <p className="text-sm text-muted-foreground">{template.notes ?? "No notes."}</p>
      <ol className="list-decimal pl-5 text-sm">
        {template.exercises.map((item) => (
          <li key={`${item.exerciseId}:${item.sets}:${item.reps}:${item.restSeconds}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {item.name} · {CATEGORY_LABEL[item.category]} · {item.sets} sets · {item.reps} reps · {item.restSeconds}s rest
          </li>
        ))}
      </ol>
    </DashboardCard>
  );
}

function WorkoutEditor({ template, onCreated }: { template: WorkoutTemplate | null; onCreated: () => void }) {
  const client = useQueryClient();
  const exercises = useQuery({ queryKey: queryKeys.exercises(""), queryFn: () => getExercises(), retry: false });
  const [name, setName] = useState(template?.name ?? "");
  const [notes, setNotes] = useState(template?.notes ?? "");
  const [items, setItems] = useState<WorkoutItemDraft[]>(
    template?.exercises.map((item) => ({
      exerciseId: item.exerciseId,
      sets: String(item.sets),
      reps: String(item.reps),
      restSeconds: item.restSeconds === 0 ? "" : String(item.restSeconds),
    })) ?? [blankItem()],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = workoutTemplateBody({ name, notes, items });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = template ? await replaceWorkoutTemplate(template.id, body) : await createWorkoutTemplate(body);
      void client.invalidateQueries({ queryKey: queryKeys.workoutTemplates });
      void client.invalidateQueries({ queryKey: queryKeys.workoutTemplate(saved.id) });
      toast.add({ title: template ? "Template replaced" : "Template added", type: "success" });
      if (!template) {
        onCreated();
      }
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title={template ? "Replace workout" : "New workout"}>
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Name" value={name} maxLength={80} onChange={setName} />
        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} />
        </div>
        {items.map((item, index) => (
          <div key={index} className="space-y-3 rounded-lg border border-border p-3">
            <div className="space-y-2">
              <Label>Exercise</Label>
              <WorkoutSelect value={item.exerciseId} onChange={(exerciseId) => updateItem(index, { exerciseId })}>
                <option value="">Choose</option>
                {exercises.data?.exercises.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                ))}
              </WorkoutSelect>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Sets" value={item.sets} inputMode="numeric" onChange={(sets) => updateItem(index, { sets })} />
              <Field label="Reps" value={item.reps} inputMode="numeric" onChange={(reps) => updateItem(index, { reps })} />
              <Field label="Rest seconds" value={item.restSeconds} inputMode="numeric" onChange={(restSeconds) => updateItem(index, { restSeconds })} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => move(index, -1)} disabled={index === 0}>Up</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => move(index, 1)} disabled={index === items.length - 1}>Down</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setItems((current) => current.length >= 40 ? current : [...current, blankItem()])}>Add exercise</Button>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>{template ? "Replace template" : "Add template"}</Button>
      </form>
    </DashboardCard>
  );

  function updateItem(index: number, patch: Partial<WorkoutItemDraft>) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function move(index: number, direction: -1 | 1) {
    setItems((current) => {
      const next = [...current];
      const target = index + direction;
      const moving = next[index];
      const displaced = next[target];
      if (!moving || !displaced) {
        return current;
      }
      next[index] = displaced;
      next[target] = moving;
      return next;
    });
  }
}

function Field({
  label,
  value,
  maxLength,
  inputMode,
  onChange,
}: {
  label: string;
  value: string;
  maxLength?: number;
  inputMode?: "numeric";
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

export function weekdayNames(days: readonly number[]): string {
  return days.map((day) => WEEKDAY_LABEL[day] ?? String(day)).join(", ");
}
