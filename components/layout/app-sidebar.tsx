"use client";

import {
  Activity,
  Boxes,
  Building2,
  Calendar,
  CalendarCheck,
  ChartColumn,
  CircleUser,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Gauge,
  Gem,
  Globe,
  Headset,
  IdCard,
  LayoutGrid,
  Mail,
  Megaphone,
  MessageCircle,
  Package,
  Rocket,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { activeNavHref, type NavGroups } from "@/lib/auth/navigation";
import type { NavItem } from "@/constants/navigation";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const PLATFORM_LOGO = "/fitmyfeat-logo.png";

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
      // eslint-disable-next-line @next/next/no-img-element
      <img src={PLATFORM_LOGO} alt="FitMyFeat" width={240} height={64} className="h-16 w-auto max-w-full object-contain object-left" />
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

const OWNER_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutGrid,
  Members: Users,
  "Membership Plans": Package,
  "Membership management": IdCard,
  Attendance: CalendarCheck,
  "Staff & Trainers": UserRound,
  "Workout & Diet": Dumbbell,
  Classes: Calendar,
  "Leads & CRM": UserPlus,
  "Website Management": Globe,
  "Member App": Smartphone,
  Marketing: Megaphone,
  Communications: Mail,
  "Reports & Analytics": ChartColumn,
  "Inventory & Equipment": Boxes,
  "Feedback & Support": MessageCircle,
  Finance: Wallet,
  Subscription: CreditCard,
  "Audit log": ScrollText,
  "Gym Settings": Settings,
  Profile: CircleUser,
};

const ADMIN_ICONS: Record<string, LucideIcon> = {
  Overview: LayoutGrid,
  Operations: Gauge,
  Organizations: Building2,
  "SaaS onboarding": Rocket,
  "Users & Owners": Users,
  "SaaS Plans": Gem,
  "Feature Management": SlidersHorizontal,
  Subscriptions: Calendar,
  Finance: Wallet,
  Communications: Mail,
  "Domains & Websites": Globe,
  "Support Center": Headset,
  "Roles & Permissions": Shield,
  "Role templates": ClipboardList,
  "Platform Settings": ShieldCheck,
  "Audit & security": ScrollText,
  "Technical Monitoring": Activity,
};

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

  const activeHref = activeNavHref(pathname, items);

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = item.href === activeHref;
        const Icon = OWNER_ICONS[item.label] ?? ADMIN_ICONS[item.label];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-sidebar-primary",
              )}
            >
              {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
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
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="px-4 py-4">
        <SidebarBrand gymName={gymName} logoValue={logoValue} hasGym={hasGym} platform={platform} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        <SidebarNav navigation={navigation} />
      </div>
    </aside>
  );
}
