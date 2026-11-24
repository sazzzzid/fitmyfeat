"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AUTOMATION_DETAIL, templateOptionLabel, triggerLabel } from "@/components/communications/labels";
import { FinanceSection } from "@/components/finance/finance-section";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { QueryResult } from "@/components/layout/page-states";
import { automationChanges, toDraft, type AutomationDraft } from "@/components/owner/automation-changes";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/client";
import { getAutomations, getMessageTemplates, runReminders, updateAutomations } from "@/lib/api/communications";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount } from "@/lib/format";
import type { AutomationTrigger, MessageTemplate, RunRemindersResult } from "@/types/communication";

export function AutomationsSection() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<AutomationDraft[] | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmRun, setConfirmRun] = useState(false);
  const automations = useQuery({ queryKey: queryKeys.gymAutomations, queryFn: getAutomations });
  const templates = useQuery({ queryKey: queryKeys.messageTemplates, queryFn: getMessageTemplates });
  const rows = draft ?? automations.data?.automations.map(toDraft) ?? null;
  const save = useMutation({
    mutationFn: updateAutomations,
    onSuccess: async () => {
      setDraft(null);
      setSaveError(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymAutomations });
    },
  });
  const run = useMutation({
    mutationFn: runReminders,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymMessages });
    },
  });

  function updateRow(trigger: AutomationTrigger, patch: Partial<AutomationDraft>) {
    if (!rows) {
      return;
    }
    setSaveError(null);
    setDraft(rows.map((row) => (row.trigger === trigger ? { ...row, ...patch } : row)));
  }

  function onSave() {
    if (!automations.data || !rows) {
      return;
    }
    const result = automationChanges(automations.data.automations, rows);
    if (!result.ok) {
      setSaveError(result.message);
      return;
    }
    if (!result.body) {
      setSaveError("No changes to save.");
      return;
    }
    setSaveError(null);
    save.mutate(result.body);
  }

  return (
    <>
      <FinanceSection
        title="Automations"
        description="Each trigger uses one active template. Its channel is the channel stored when reminders run."
      >
        <QueryResult
          isLoading={automations.isLoading}
          isError={automations.isError}
          error={automations.error}
          onRetry={() => void automations.refetch()}
        >
          {rows ? (
            <div className="space-y-4">
              {saveError || save.isError ? (
                <p className="text-sm text-destructive" role="alert">{saveError ?? getErrorMessage(save.error)}</p>
              ) : null}
              {templates.isError ? (
                <div className="space-y-2" role="alert">
                  <p className="text-sm text-muted-foreground">{getErrorMessage(templates.error)}</p>
                  <Button type="button" variant="outline" onClick={() => void templates.refetch()}>Try again</Button>
                </div>
              ) : null}
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {rows.map((row) => (
                  <li key={row.trigger} className="space-y-4 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{triggerLabel(row.trigger)}</p>
                        <p className="text-sm text-muted-foreground">{AUTOMATION_DETAIL[row.trigger]}</p>
                      </div>
                      <Label htmlFor={`automation-${row.trigger}`} className="font-normal">
                        <Switch
                          id={`automation-${row.trigger}`}
                          checked={row.enabled}
                          onCheckedChange={(checked) => updateRow(row.trigger, { enabled: checked === true })}
                        />
                        On
                      </Label>
                    </div>
                    <ChoiceSelect
                      id={`automation-template-${row.trigger}`}
                      label="Template"
                      value={row.templateId}
                      items={templateItems(templates.data?.templates ?? [], row.templateId)}
                      placeholder="Choose an active template"
                      onChange={(templateId) => updateRow(row.trigger, { templateId })}
                    />
                  </li>
                ))}
              </ul>
              <Button type="button" disabled={save.isPending} onClick={onSave}>
                {save.isPending ? "Saving" : "Save automations"}
              </Button>
            </div>
          ) : null}
        </QueryResult>
      </FinanceSection>
      <FinanceSection
        title="Run reminders"
        description="This is the only time reminders are stored. Nothing runs on a schedule. A run saves at most 100 messages and uses the automations already saved. The same member and trigger are not stored again on the same UTC day. A message stored from the form above does not use that limit."
      >
        <Button type="button" onClick={() => setConfirmRun(true)}>
          Run reminders
        </Button>
        <RunRemindersDialog
          open={confirmRun}
          result={run.data ?? null}
          pending={run.isPending}
          error={run.isError ? getErrorMessage(run.error) : null}
          onOpenChange={(open) => {
            if (!open) {
              run.reset();
              setConfirmRun(false);
            }
          }}
          onRun={() => run.mutate()}
        />
      </FinanceSection>
    </>
  );
}

function templateItems(templates: readonly MessageTemplate[] | undefined, selectedId: string) {
  const known = templates ?? [];
  const active = known.filter((template) => template.isActive);
  const selected = known.find((template) => template.id === selectedId);
  const items = active.map((template) => ({ value: template.id, label: templateOptionLabel(template) }));
  if (selected && !selected.isActive) {
    return [{ value: selected.id, label: templateOptionLabel(selected) }, ...items];
  }
  if (selectedId.length > 0 && !items.some((item) => item.value === selectedId)) {
    return [{ value: selectedId, label: "Saved template" }, ...items];
  }
  return items;
}

function RunRemindersDialog({
  open,
  result,
  pending,
  error,
  onOpenChange,
  onRun,
}: {
  open: boolean;
  result: RunRemindersResult | null;
  pending: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onRun: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Run reminders</AlertDialogTitle>
          <AlertDialogDescription>
            {result
              ? `Saved ${formatCount(result.stored)} ${result.stored === 1 ? "message" : "messages"}. ${formatCount(result.remaining)} due ${result.remaining === 1 ? "member is" : "members are"} left for the next run.`
              : "Saves due reminders now. At most 100 messages are stored."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{result ? "Close" : "Cancel"}</AlertDialogCancel>
          {result ? null : (
            <Button type="button" disabled={pending} onClick={onRun}>
              {pending ? "Saving" : "Run reminders"}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
