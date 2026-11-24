"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { changedFlags, type TemplateFlags } from "@/components/admin/template-changes";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getRoleTemplates, updateRoleTemplate } from "@/lib/api/staff";
import type { RoleTemplate, UpdateTemplateRequest } from "@/types/staff";

export function RoleTemplatesTable() {
  const templates = useQuery({ queryKey: queryKeys.roleTemplates, queryFn: getRoleTemplates });

  return (
    <QueryResult
      isLoading={templates.isLoading}
      isError={templates.isError}
      error={templates.error}
      onRetry={() => void templates.refetch()}
    >
      {templates.data && templates.data.templates.length === 0 ? (
        <EmptyBlock title="No role templates found." />
      ) : templates.data ? (
        <div className="max-w-xl space-y-4">
          {templates.data.templates.map((template) => (
            <TemplateEditor
              key={`${template.name}:${String(template.view)}:${String(template.create)}:${String(template.manage)}`}
              template={template}
            />
          ))}
        </div>
      ) : null}
    </QueryResult>
  );
}

function TemplateEditor({ template }: { template: RoleTemplate }) {
  const queryClient = useQueryClient();
  const [flags, setFlags] = useState<TemplateFlags>({
    view: template.view,
    create: template.create,
    manage: template.manage,
  });
  const changes = changedFlags(template, flags);
  const save = useMutation({
    mutationFn: (body: UpdateTemplateRequest) => updateRoleTemplate(template.name, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roleTemplates });
      await queryClient.invalidateQueries({ queryKey: queryKeys.auditLog });
      toast.add({ title: "Template updated.", type: "success" });
    },
  });

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">{template.name}</h2>
      <div className="flex flex-wrap gap-6">
        <FlagSwitch
          id={`${template.name}-view`}
          label="View"
          checked={flags.view}
          disabled={save.isPending}
          onCheckedChange={(view) => setFlags((current) => ({ ...current, view }))}
        />
        <FlagSwitch
          id={`${template.name}-create`}
          label="Create"
          checked={flags.create}
          disabled={save.isPending}
          onCheckedChange={(create) => setFlags((current) => ({ ...current, create }))}
        />
        <FlagSwitch
          id={`${template.name}-manage`}
          label="Manage"
          checked={flags.manage}
          disabled={save.isPending}
          onCheckedChange={(manage) => setFlags((current) => ({ ...current, manage }))}
        />
      </div>
      {save.isError ? (
        <p className="text-sm text-destructive" role="alert">{getErrorMessage(save.error)}</p>
      ) : null}
      <Button
        type="button"
        className="h-9"
        disabled={Object.keys(changes).length === 0 || save.isPending}
        onClick={() => save.mutate(changes)}
      >
        {save.isPending ? "Saving" : "Save"}
      </Button>
    </section>
  );
}

function FlagSwitch({
  id,
  label,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Label htmlFor={id} className="font-normal">
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      {label}
    </Label>
  );
}
