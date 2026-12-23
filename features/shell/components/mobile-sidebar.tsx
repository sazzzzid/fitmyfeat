"use client";

import type { NavGroups } from "@/lib/session/navigation";
import { SidebarBrand, SidebarNav } from "@/features/shell/components/app-sidebar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export function MobileSidebar({
  open,
  onOpenChange,
  navigation,
  gymName,
  logoValue,
  hasGym,
  platform,
  subtitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navigation: NavGroups;
  gymName: string | null;
  logoValue: string | null;
  hasGym: boolean;
  platform: boolean;
  subtitle?: string | null;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 bg-surface p-0">
        <SheetHeader className="border-b border-border px-4 py-4">
          <SheetTitle className="font-normal">
            <SidebarBrand gymName={gymName} logoValue={logoValue} hasGym={hasGym} platform={platform} subtitle={subtitle} />
          </SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav navigation={navigation} onNavigate={() => onOpenChange(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
