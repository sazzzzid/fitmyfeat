"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CreateRoleDialog } from "@/components/admin/create-role-dialog";
import { PermissionsTable } from "@/components/admin/permissions-table";
import { RolesTable } from "@/components/admin/roles-table";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { getRoles } from "@/lib/api/roles";
import { queryKeys } from "@/lib/api/query-keys";

export default function AdminRolesPage() {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const roles = useQuery({ queryKey: queryKeys.roles, queryFn: getRoles });
  const selected =
    roles.data?.roles.find((role) => role.name === selectedName) ?? roles.data?.roles[0] ?? null;

  return (
    <>
      <PageHeader
        title="Roles"
        description="Create roles and turn permissions on or off."
        actions={<CreateRoleDialog onCreated={setSelectedName} />}
      />
      <QueryResult
        isLoading={roles.isLoading}
        isError={roles.isError}
        error={roles.error}
        onRetry={() => void roles.refetch()}
      >
        {roles.data && roles.data.roles.length === 0 ? (
          <EmptyBlock title="No roles found." />
        ) : roles.data ? (
          <div className="space-y-8">
            <RolesTable
              roles={roles.data.roles}
              selected={selected?.name ?? null}
              onSelect={setSelectedName}
            />
            {selected ? <PermissionsTable role={selected} /> : null}
          </div>
        ) : null}
      </QueryResult>
    </>
  );
}
