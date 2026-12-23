"use client";

import { MenuIcon } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export function Header({
  name,
  onOpenNav,
  onLogout,
}: {
  name: string | null;
  onOpenNav: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="flex h-14 items-center gap-3 border-b border-border px-4 md:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open navigation"
        onClick={onOpenNav}
      >
        <MenuIcon />
      </Button>
      <p className="min-w-0 flex-1 truncate text-sm font-medium">{name}</p>
      <ThemeToggle />
      <Button type="button" variant="outline" onClick={onLogout}>
        Log out
      </Button>
    </header>
  );
}
