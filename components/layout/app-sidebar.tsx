"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import type { NavGroups } from "@/lib/auth/navigation";
import type { NavItem } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const SHARK_LOGO = "/shark-logo.png";

export function SidebarBrand({
  gymName,
  logoValue,
  hasGym,
  platform,
}: {
  gymName: string | null;
  logoValue: string | null;
  hasGym: boolean;
  platform: boolean;
}) {
  if (platform) {
    return (
      <img src={SHARK_LOGO} alt="FitMyFeat" className="h-16 w-auto max-w-full object-contain object-left" />
    );
  }
  if (!hasGym) {
    return <LogoTile name={null} logoValue={null} className="size-9 rounded-lg text-xs" />;
  }
  const name = gymName?.trim() ? gymName.trim() : "Unnamed gym";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <LogoTile name={gymName} logoValue={logoValue} className="size-9 rounded-lg text-xs" />
      <p className="min-w-0 truncate text-sm font-semibold">{name}</p>
    </div>
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === ROUTES.ownerProfile) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return pathname === href;
}

function NavLinks({
  items,
  onNavigate,
}: {
  items: readonly NavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "relative flex rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-sidebar-primary",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SidebarNav({
  navigation,
  onNavigate,
}: {
  navigation: NavGroups;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main" className="space-y-4">
      <NavLinks items={navigation.owner} onNavigate={onNavigate} />
      {navigation.owner.length > 0 && navigation.admin.length > 0 ? <Separator /> : null}
      <NavLinks items={navigation.admin} onNavigate={onNavigate} />
    </nav>
  );
}

export function AppSidebar({
  navigation,
  gymName,
  logoValue,
  hasGym,
  platform,
}: {
  navigation: NavGroups;
  gymName: string | null;
  logoValue: string | null;
  hasGym: boolean;
  platform: boolean;
}) {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-border bg-surface md:flex md:flex-col">
      <div className="px-4 py-4">
        <SidebarBrand gymName={gymName} logoValue={logoValue} hasGym={hasGym} platform={platform} />
      </div>
      <div className="px-3 pb-6">
        <SidebarNav navigation={navigation} />
      </div>
    </aside>
  );
}
