"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { WorkoutSelect } from "@/components/owner/exercise-library";
import { dietTemplateBody, MEAL_LABEL, type DietItemDraft } from "@/components/owner/workout-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { createDietTemplate, getDietTemplate, getDietTemplates, replaceDietTemplate } from "@/lib/api/workouts";
import { DIET_MEALS, type DietTemplate } from "@/types/workout";

const blankItem = (): DietItemDraft => ({ meal: "breakfast", name: "", portion: "" });

export function DietTemplates({ canManage }: { canManage: boolean }) {
  const [selectedId, setSelectedId] = useState("");
  const templates = useQuery({ queryKey: queryKeys.dietTemplates, queryFn: getDietTemplates, retry: false });
  const detail = useQuery({
    queryKey: queryKeys.dietTemplate(selectedId),
    queryFn: () => getDietTemplate(selectedId),
    enabled: selectedId.length > 0,
    retry: false,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Diet templates">
        <QueryResult isLoading={templates.isLoading} isError={templates.isError} error={templates.error} onRetry={() => void templates.refetch()}>
          {(templates.data?.templates.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No diet templates.</p>
          ) : (
            <ul className="text-sm">
              {templates.data?.templates.map((template) => (
                <li key={template.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                  <button type="button" className="w-full text-left" onClick={() => setSelectedId(template.id)}>
                    <span className="font-medium">{template.name}</span>
                    <span className="mt-0.5 block text-muted-foreground">{template.itemCount} meals</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
      </DashboardCard>
      <QueryResult isLoading={detail.isLoading} isError={detail.isError} error={detail.error} onRetry={() => void detail.refetch()}>
        {canManage ? (
          <DietEditor key={detail.data?.id ?? "new"} template={detail.data ?? null} />
        ) : detail.data ? (
          <DietRead template={detail.data} />
        ) : (
          <p className="text-sm text-muted-foreground">Choose a template.</p>
        )}
      </QueryResult>
    </div>
  );
}

function DietRead({ template }: { template: DietTemplate }) {
  return (
    <DashboardCard title={template.name}>
      <p className="text-sm text-muted-foreground">{template.notes ?? "No notes."}</p>
      <ul className="text-sm">
        {template.items.map((item, index) => (
          <li key={`${item.meal}:${item.name}:${index}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">{MEAL_LABEL[item.meal]} · {item.name} · {item.portion}</li>
        ))}
      </ul>
    </DashboardCard>
  );
}

function DietEditor({ template }: { template: DietTemplate | null }) {
  const client = useQueryClient();
  const [name, setName] = useState(template?.name ?? "");
  const [notes, setNotes] = useState(template?.notes ?? "");
  const [items, setItems] = useState<DietItemDraft[]>(template?.items.map((item) => ({ ...item })) ?? [blankItem()]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = dietTemplateBody({ name, notes, items });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = template ? await replaceDietTemplate(template.id, body) : await createDietTemplate(body);
      void client.invalidateQueries({ queryKey: queryKeys.dietTemplates });
      void client.invalidateQueries({ queryKey: queryKeys.dietTemplate(saved.id) });
      toast.add({ title: template ? "Diet replaced" : "Diet added", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title={template ? "Replace diet" : "New diet"}>
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Name" value={name} maxLength={80} onChange={setName} />
        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} />
        </div>
        {items.map((item, index) => (
          <div key={index} className="space-y-3 rounded-lg border border-border p-3">
            <div className="space-y-2">
              <Label>Meal</Label>
              <WorkoutSelect value={item.meal} onChange={(meal) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, meal } : row))}>
                {DIET_MEALS.map((meal) => (
                  <option key={meal} value={meal}>{MEAL_LABEL[meal]}</option>
                ))}
              </WorkoutSelect>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Food" value={item.name} maxLength={80} onChange={(name) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, name } : row))} />
              <Field label="Portion" value={item.portion} maxLength={40} onChange={(portion) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, portion } : row))} />
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setItems((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setItems((current) => current.length >= 40 ? current : [...current, blankItem()])}>Add meal</Button>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>{template ? "Replace diet" : "Add diet"}</Button>
      </form>
    </DashboardCard>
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
