"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { modulesInCatalogOrder, planModuleBody } from "@/components/admin/module-matrix";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getModules, setPlanModule, updateModule } from "@/lib/api/modules";
import { queryKeys } from "@/lib/api/query-keys";
import type { PlanModuleGrant } from "@/types/module";

const ROLLOUTS = [
  { value: "general", label: "General" },
  { value: "beta", label: "Beta" },
] as const;

export function ModuleMatrix() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_PLANS);
  const queryClient = useQueryClient();
  const catalog = useQuery({ queryKey: queryKeys.modules, queryFn: getModules, enabled: allowed });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.modules });
  }

  async function run(key: string, action: () => Promise<unknown>) {
    setPending(key);
    setMessage(null);
    try {
      await action();
      await refresh();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  const modules = modulesInCatalogOrder(catalog.data?.modules ?? []);
  const plans = modules[0]?.plans ?? [];

  return (
    <>
      <PageHeader
        title="Modules"
        description="Choose which modules each existing plan includes. An empty usage limit is unlimited and is separate from the plan's staff, member, branch, and storage limits."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed && catalog.isPending ? <LoadingBlock /> : null}
      {allowed && catalog.isError && isStatus(catalog.error, 403) ? <ForbiddenBlock /> : null}
      {allowed && catalog.isError && !isStatus(catalog.error, 403) ? (
        <ErrorBlock message={getErrorMessage(catalog.error)} onRetry={() => void catalog.refetch()} />
      ) : null}
      {message ? <p className="mb-4 text-sm text-destructive" role="alert">{message}</p> : null}
      {allowed && catalog.data && modules.length === 0 ? <EmptyBlock title="No modules." /> : null}
      {allowed && modules.length > 0 ? (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Module</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Rollout</TableHead>
                {plans.map((plan) => (
                  <TableHead key={plan.code}>{plan.code}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {modules.map((module) => (
                <TableRow key={module.code}>
                  <TableCell>
                    <p className="font-medium">{module.name}</p>
                    <p className="text-xs text-muted-foreground">{module.code}</p>
                  </TableCell>
                  <TableCell>
                    <Label className="font-normal">
                      <Switch
                        checked={module.isActive}
                        disabled={pending !== null}
                        aria-label={`Active for ${module.name}`}
                        onCheckedChange={(checked) => {
                          void run(`${module.code}:active`, () => updateModule(module.code, { isActive: checked === true }));
                        }}
                      />
                    </Label>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={module.rollout}
                      items={ROLLOUTS}
                      disabled={pending !== null}
                      onValueChange={(value) => {
                        if (value === "general" || value === "beta") {
                          void run(`${module.code}:rollout`, () => updateModule(module.code, { rollout: value }));
                        }
                      }}
                    >
                      <SelectTrigger className="h-9 w-32" aria-label={`Rollout for ${module.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLLOUTS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  {plans.map((column) => {
                    const grant = module.plans.find((plan) => plan.code === column.code) ?? {
                      code: column.code,
                      enabled: false,
                      usageLimit: null,
                    };
                    return (
                      <TableCell key={column.code}>
                        <PlanCell
                          key={`${grant.code}:${grant.enabled}:${grant.usageLimit ?? "unlimited"}`}
                          moduleName={module.name}
                          grant={grant}
                          disabled={pending !== null}
                          onInvalid={setMessage}
                          onSave={(body) => run(`${module.code}:${column.code}`, () => setPlanModule(module.code, column.code, body))}
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </>
  );
}

function PlanCell({
  moduleName,
  grant,
  disabled,
  onInvalid,
  onSave,
}: {
  moduleName: string;
  grant: PlanModuleGrant;
  disabled: boolean;
  onInvalid: (message: string) => void;
  onSave: (body: { enabled: boolean; usageLimit?: number }) => Promise<void>;
}) {
  const [limit, setLimit] = useState(grant.usageLimit === null ? "" : String(grant.usageLimit));

  function save(enabled: boolean, text: string) {
    const body = planModuleBody(enabled, text);
    if ("error" in body) {
      onInvalid(body.error);
      return;
    }
    void onSave(body);
  }

  return (
    <div className="flex items-center gap-2">
      <Checkbox
        checked={grant.enabled}
        disabled={disabled}
        aria-label={`${moduleName} on ${grant.code}`}
        onCheckedChange={(checked) => {
          save(checked === true, limit);
        }}
      />
      {grant.enabled ? (
        <Input
          value={limit}
          disabled={disabled}
          inputMode="numeric"
          placeholder="Unlimited"
          aria-label={`Usage limit for ${moduleName} on ${grant.code}`}
          className="h-9 w-24"
          onChange={(event) => setLimit(event.target.value)}
          onBlur={() => {
            const current = grant.usageLimit === null ? "" : String(grant.usageLimit);
            if (limit.trim() !== current) {
              save(true, limit);
            }
          }}
        />
      ) : null}
    </div>
  );
}
