"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { modulesInCatalogOrder, sourceLabel, usageLimitLabel } from "@/components/admin/module-matrix";
import { ErrorBlock, ForbiddenBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { clearOrganizationModule, getOrganizationModules, setOrganizationModule } from "@/lib/api/modules";
import { queryKeys } from "@/lib/api/query-keys";
import type { ModuleEffect } from "@/types/module";

const EFFECTS: { effect: ModuleEffect; label: string }[] = [
  { effect: "allow", label: "Allow" },
  { effect: "deny", label: "Deny" },
  { effect: "beta", label: "Beta" },
];

export function OrganizationModules({ organizationId, archived }: { organizationId: string; archived: boolean }) {
  const { can } = usePermissions();
  if (!can(PERMISSIONS.MANAGE_PLANS)) {
    return null;
  }
  return <OrganizationModuleList organizationId={organizationId} archived={archived} />;
}

function OrganizationModuleList({ organizationId, archived }: { organizationId: string; archived: boolean }) {
  const queryClient = useQueryClient();
  const access = useQuery({
    queryKey: queryKeys.organizationModules(organizationId),
    queryFn: () => getOrganizationModules(organizationId),
  });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const modules = modulesInCatalogOrder(access.data?.modules ?? []);

  async function run(key: string, action: () => Promise<unknown>) {
    setPending(key);
    setMessage(null);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: queryKeys.organizationModules(organizationId) });
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="mb-6 space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Modules</h2>
      {access.data?.plan ? (
        <p className="text-sm text-muted-foreground">
          Current plan: {access.data.plan.name} ({access.data.plan.code})
        </p>
      ) : access.data ? (
        <p className="text-sm text-muted-foreground">
          This gym has no active or trialing subscription, so plan checkboxes do not grant anything yet.
        </p>
      ) : null}
      {archived ? (
        <p className="text-sm text-muted-foreground">Allow, deny, beta, and clear are unavailable while the organization is archived.</p>
      ) : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {access.isError && isStatus(access.error, 403) ? <ForbiddenBlock /> : null}
      {access.isError && !isStatus(access.error, 403) ? (
        <ErrorBlock message={getErrorMessage(access.error)} onRetry={() => void access.refetch()} />
      ) : null}
      {modules.length > 0 ? (
        <ul>
          {modules.map((module) => (
            <li key={module.code} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{module.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {module.granted ? "Granted" : "Not granted"} · {sourceLabel(module.source)} · {usageLimitLabel(module.usageLimit)}
                  </p>
                </div>
                {archived ? null : (
                  <div className="flex flex-wrap gap-2">
                    {EFFECTS.map((action) => (
                      <Button
                        key={action.effect}
                        type="button"
                        variant="outline"
                        disabled={pending !== null}
                        onClick={() => {
                          void run(`${module.code}:${action.effect}`, () =>
                            setOrganizationModule(organizationId, module.code, action.effect),
                          );
                        }}
                      >
                        {action.label}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending !== null || module.exception === null}
                      onClick={() => {
                        void run(`${module.code}:clear`, () => clearOrganizationModule(organizationId, module.code));
                      }}
                    >
                      Clear exception
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
