"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { WorkoutSelect } from "@/components/owner/exercise-library";
import { weekdayNames } from "@/components/owner/workout-templates";
import {
  assignmentWeekdays,
  feedbackBody,
  kilogramsFromGrams,
  progressBody,
  WEEKDAY_LABEL,
  WORKOUT_INVALID,
} from "@/components/owner/workout-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import {
  addFeedback,
  assignMemberDiet,
  assignMemberWorkout,
  clearMemberDiet,
  clearMemberWorkout,
  getDietTemplates,
  getFeedback,
  getMemberDiet,
  getMemberWorkout,
  getProgress,
  getWorkoutTemplates,
  recordProgress,
} from "@/lib/api/workouts";
import { formatDateTime, formatDay } from "@/lib/format";
import { utcToday } from "@/components/owner/attendance-form";

export function MemberCoaching({ canManage }: { canManage: boolean }) {
  const [memberId, setMemberId] = useState("");
  const [loadedId, setLoadedId] = useState("");

  return (
    <div className="space-y-6">
      <DashboardCard title="Member plan">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); setLoadedId(memberId.trim()); }}>
          <div className="min-w-56 flex-1 space-y-2">
            <Label>Member</Label>
            <Input value={memberId} autoComplete="off" onChange={(event) => setMemberId(event.target.value)} />
          </div>
          <Button type="submit" variant="outline" disabled={memberId.trim().length === 0}>Show</Button>
        </form>
      </DashboardCard>
      {loadedId ? <MemberPlan key={loadedId} memberId={loadedId} canManage={canManage} /> : null}
    </div>
  );
}

function MemberPlan({ memberId, canManage }: { memberId: string; canManage: boolean }) {
  const workout = useQuery({ queryKey: queryKeys.memberWorkout(memberId), queryFn: () => getMemberWorkout(memberId), retry: false });
  const diet = useQuery({ queryKey: queryKeys.memberDiet(memberId), queryFn: () => getMemberDiet(memberId), retry: false });
  const progress = useQuery({ queryKey: queryKeys.memberProgress(memberId), queryFn: () => getProgress(memberId), retry: false });
  const feedback = useQuery({ queryKey: queryKeys.memberFeedback(memberId), queryFn: () => getFeedback(memberId), retry: false });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Workout">
        <QueryResult isLoading={workout.isLoading} isError={workout.isError} error={workout.error} onRetry={() => void workout.refetch()}>
          {workout.data?.template ? (
            <p className="text-sm">{workout.data.template.name} · {weekdayNames(workout.data.weekdays)}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No workout assigned.</p>
          )}
        </QueryResult>
        {canManage ? <AssignWorkout memberId={memberId} /> : null}
      </DashboardCard>
      <DashboardCard title="Diet">
        <QueryResult isLoading={diet.isLoading} isError={diet.isError} error={diet.error} onRetry={() => void diet.refetch()}>
          <p className="text-sm">{diet.data?.template ? diet.data.template.name : "No diet assigned."}</p>
        </QueryResult>
        {canManage ? <AssignDiet memberId={memberId} /> : null}
      </DashboardCard>
      <DashboardCard title="Progress">
        <QueryResult isLoading={progress.isLoading} isError={progress.isError} error={progress.error} onRetry={() => void progress.refetch()}>
          {(progress.data?.progress.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No progress.</p>
          ) : (
            <ul className="text-sm">
              {progress.data?.progress.map((row) => (
                <li key={row.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">{formatDay(row.recordedOn)} · {kilogramsFromGrams(row.weightGrams)} kg{row.note ? ` · ${row.note}` : ""}</li>
              ))}
            </ul>
          )}
        </QueryResult>
        {canManage ? <ProgressForm memberId={memberId} /> : null}
      </DashboardCard>
      <DashboardCard title="Feedback">
        <QueryResult isLoading={feedback.isLoading} isError={feedback.isError} error={feedback.error} onRetry={() => void feedback.refetch()}>
          {(feedback.data?.feedback.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No feedback.</p>
          ) : (
            <ul className="text-sm">
              {feedback.data?.feedback.map((note) => (
                <li key={note.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                  <p className="font-medium">{note.authorName}</p>
                  <p>{note.body}</p>
                  <p className="text-muted-foreground">{formatDateTime(note.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
        {canManage ? <FeedbackForm memberId={memberId} /> : null}
      </DashboardCard>
    </div>
  );
}

function AssignWorkout({ memberId }: { memberId: string }) {
  const client = useQueryClient();
  const templates = useQuery({ queryKey: queryKeys.workoutTemplates, queryFn: getWorkoutTemplates, retry: false });
  const [templateId, setTemplateId] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const weekdays = assignmentWeekdays(days);
    if (!templateId || !Array.isArray(weekdays)) {
      setError(Array.isArray(weekdays) ? WORKOUT_INVALID : weekdays.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await assignMemberWorkout(memberId, { templateId, weekdays });
      void client.invalidateQueries({ queryKey: queryKeys.memberWorkout(memberId) });
      toast.add({ title: "Workout assigned", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void save(event)}>
      <div className="space-y-2">
        <Label>Template</Label>
        <WorkoutSelect value={templateId} onChange={setTemplateId}>
          <option value="">Choose</option>
          {templates.data?.templates.map((template) => (
            <option key={template.id} value={template.id}>{template.name}</option>
          ))}
        </WorkoutSelect>
      </div>
      <div className="flex flex-wrap gap-3">
        {WEEKDAY_LABEL.map((label, weekday) => (
          <Label key={label} className="flex items-center gap-2 font-normal">
            <Checkbox checked={days.includes(weekday)} onCheckedChange={(checked) => setDays((current) => checked === true ? [...current, weekday] : current.filter((day) => day !== weekday))} />
            {label}
          </Label>
        ))}
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>Assign workout</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => void clear()}>Remove</Button>
      </div>
    </form>
  );

  async function clear() {
    setPending(true);
    setError(null);
    try {
      await clearMemberWorkout(memberId);
      void client.invalidateQueries({ queryKey: queryKeys.memberWorkout(memberId) });
      toast.add({ title: "Workout removed", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }
}

function AssignDiet({ memberId }: { memberId: string }) {
  const client = useQueryClient();
  const templates = useQuery({ queryKey: queryKeys.dietTemplates, queryFn: getDietTemplates, retry: false });
  const [templateId, setTemplateId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!templateId) {
      setError(WORKOUT_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await assignMemberDiet(memberId, templateId);
      void client.invalidateQueries({ queryKey: queryKeys.memberDiet(memberId) });
      toast.add({ title: "Diet assigned", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void save(event)}>
      <div className="space-y-2">
        <Label>Template</Label>
        <WorkoutSelect value={templateId} onChange={setTemplateId}>
          <option value="">Choose</option>
          {templates.data?.templates.map((template) => (
            <option key={template.id} value={template.id}>{template.name}</option>
          ))}
        </WorkoutSelect>
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>Assign diet</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => void clear()}>Remove</Button>
      </div>
    </form>
  );

  async function clear() {
    setPending(true);
    setError(null);
    try {
      await clearMemberDiet(memberId);
      void client.invalidateQueries({ queryKey: queryKeys.memberDiet(memberId) });
      toast.add({ title: "Diet removed", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }
}

function ProgressForm({ memberId }: { memberId: string }) {
  const client = useQueryClient();
  const [recordedOn, setRecordedOn] = useState(utcToday);
  const [kilograms, setKilograms] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = progressBody({ recordedOn, kilograms, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await recordProgress(memberId, body);
      void client.invalidateQueries({ queryKey: queryKeys.memberProgress(memberId) });
      toast.add({ title: "Progress saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Date" type="date" value={recordedOn} onChange={setRecordedOn} />
        <Field label="Kilograms" value={kilograms} inputMode="decimal" onChange={setKilograms} />
        <Field label="Note" value={note} maxLength={200} onChange={setNote} />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>Save progress</Button>
    </form>
  );
}

function Field({
  label,
  value,
  maxLength,
  type = "text",
  inputMode,
  onChange,
}: {
  label: string;
  value: string;
  maxLength?: number;
  type?: string;
  inputMode?: "decimal";
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} maxLength={maxLength} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function FeedbackForm({ memberId }: { memberId: string }) {
  const client = useQueryClient();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = feedbackBody(body);
    if (typeof parsed !== "string") {
      setError(parsed.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await addFeedback(memberId, parsed);
      void client.invalidateQueries({ queryKey: queryKeys.memberFeedback(memberId) });
      setBody("");
      toast.add({ title: "Feedback saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <div className="space-y-2">
        <Label>Feedback</Label>
        <Textarea value={body} maxLength={1000} onChange={(event) => setBody(event.target.value)} />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>Add feedback</Button>
    </form>
  );
}
