"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { CATEGORY_LABEL, exerciseCreate, exercisePatch, mediaFileError } from "@/components/owner/workout-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { createExercise, downloadExerciseMedia, getExercises, updateExercise, uploadExerciseMedia } from "@/lib/api/workouts";
import { EXERCISE_CATEGORIES, type Exercise, type ExerciseCategory } from "@/types/workout";

export function ExerciseLibrary({ canManage }: { canManage: boolean }) {
  const [category, setCategory] = useState<"" | ExerciseCategory>("");
  const [selected, setSelected] = useState<Exercise | null>(null);
  const exercises = useQuery({
    queryKey: queryKeys.exercises(category),
    queryFn: () => getExercises(category || undefined),
    retry: false,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Exercises">
        <div className="max-w-xs space-y-2">
          <Label>Category</Label>
          <WorkoutSelect value={category} onChange={(value) => setCategory(value as "" | ExerciseCategory)}>
            <option value="">All</option>
            {EXERCISE_CATEGORIES.map((item) => (
              <option key={item} value={item}>{CATEGORY_LABEL[item]}</option>
            ))}
          </WorkoutSelect>
        </div>
        <QueryResult isLoading={exercises.isLoading} isError={exercises.isError} error={exercises.error} onRetry={() => void exercises.refetch()}>
          {(exercises.data?.exercises.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No exercises.</p>
          ) : (
            <ul className="text-sm">
              {exercises.data?.exercises.map((exercise) => (
                <li key={exercise.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                  <button type="button" className="w-full text-left" onClick={() => setSelected(exercise)}>
                    <span className="font-medium">{exercise.name}</span>
                    <span className="mt-0.5 block text-muted-foreground">{CATEGORY_LABEL[exercise.category]}{exercise.hasMedia ? " · Media" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
      </DashboardCard>
      {canManage ? <ExerciseForm key={selected?.id ?? "new"} selected={selected} onClear={() => setSelected(null)} /> : selected ? <ExerciseDetail exercise={selected} /> : null}
    </div>
  );
}

function ExerciseDetail({ exercise }: { exercise: Exercise }) {
  return (
    <DashboardCard title={exercise.name}>
      <p className="text-sm text-muted-foreground">{CATEGORY_LABEL[exercise.category]}</p>
      <p className="text-sm">{exercise.instructions ?? "No instructions."}</p>
      {exercise.hasMedia ? <MediaDownload id={exercise.id} fileName={exercise.mediaFileName ?? "exercise"} /> : null}
    </DashboardCard>
  );
}

function ExerciseForm({ selected, onClear }: { selected: Exercise | null; onClear: () => void }) {
  const client = useQueryClient();
  const [current, setCurrent] = useState(selected);
  const [name, setName] = useState(selected?.name ?? "");
  const [category, setCategory] = useState<string>(selected?.category ?? "chest");
  const [instructions, setInstructions] = useState(selected?.instructions ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = current
      ? exercisePatch(current, { name, category, instructions })
      : exerciseCreate({ name, category, instructions });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = current ? await updateExercise(current.id, body) : await createExercise(body);
      setCurrent(saved);
      void client.invalidateQueries({ queryKey: ["exercises"] });
      toast.add({ title: current ? "Exercise updated" : "Exercise added", type: "success" });
      setName(saved.name);
      setCategory(saved.category);
      setInstructions(saved.instructions ?? "");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title={current ? "Edit exercise" : "New exercise"} action={current ? <Button type="button" variant="outline" size="sm" onClick={() => { setCurrent(null); setName(""); setCategory("chest"); setInstructions(""); onClear(); }}>New</Button> : null}>
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={name} maxLength={80} onChange={setName} />
          <div className="space-y-2">
            <Label>Category</Label>
            <WorkoutSelect value={category} onChange={setCategory}>
              {EXERCISE_CATEGORIES.map((item) => (
                <option key={item} value={item}>{CATEGORY_LABEL[item]}</option>
              ))}
            </WorkoutSelect>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Instructions</Label>
            <Textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={2000} />
          </div>
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>{current ? "Save exercise" : "Add exercise"}</Button>
      </form>
      {current ? <MediaUpload exercise={current} onSaved={setCurrent} /> : null}
      {current?.hasMedia ? <MediaDownload id={current.id} fileName={current.mediaFileName ?? "exercise"} /> : null}
    </DashboardCard>
  );
}

function MediaUpload({ exercise, onSaved }: { exercise: Exercise; onSaved: (exercise: Exercise) => void }) {
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) {
      return;
    }
    const invalid = mediaFileError(file);
    if (invalid) {
      setError(invalid);
      return;
    }
    setPending(true);
    setError(null);
    try {
      onSaved(await uploadExerciseMedia(exercise.id, file));
      void client.invalidateQueries({ queryKey: ["exercises"] });
      toast.add({ title: "Media saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>Media</Label>
      <Input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" disabled={pending} onChange={(event) => void upload(event.target.files?.[0])} />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : <p className="text-xs text-muted-foreground">PNG, JPEG, WEBP, MP4, or WEBM, up to 2 MB. Replacing overwrites the previous file.</p>}
    </div>
  );
}

export function WorkoutSelect({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength?: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function MediaDownload({ id, fileName }: { id: string; fileName: string }) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setError(null);
          void downloadExerciseMedia(id, fileName).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }}
      >
        Download media
      </Button>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
