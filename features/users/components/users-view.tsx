"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { OwnerList } from "@/features/users/components/owner-list";
import { UsersTable } from "@/features/users/components/users-table";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export type UsersTab = "all" | "owners";

export function parseUsersTab(value: string | null): UsersTab {
  return value === "owners" ? "owners" : "all";
}

const TABS: { id: UsersTab; label: string; href: string }[] = [
  { id: "all", label: "All accounts", href: ROUTES.adminUsers },
  { id: "owners", label: "Gym owners", href: `${ROUTES.adminUsers}?view=owners` },
];

/** Reads `?view=`, so it must render inside a Suspense boundary. */
export function UsersView() {
  const tab = parseUsersTab(useSearchParams().get("view"));

  return (
    <div className="space-y-6">
      <nav aria-label="Account lists" className="flex gap-1 border-b border-border">
        {TABS.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={tab === item.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
              tab === item.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {tab === "owners" ? <OwnerList /> : <UsersTable />}
    </div>
  );
}
