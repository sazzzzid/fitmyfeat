"use client";

import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types/role";

export function RolesTable({
  roles,
  selected,
  onSelect,
}: {
  roles: Role[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Role</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {roles.map((role) => (
          <TableRow key={role.name} className={cn(selected === role.name && "bg-accent")}>
            <TableCell>{role.name}</TableCell>
            <TableCell className="text-right">
              <Button type="button" variant="outline" onClick={() => onSelect(role.name)}>
                Permissions
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
