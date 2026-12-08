"use client";

import {
  Activity,
  Bell,
  Box,
  Boxes,
  Building2,
  Calendar,
  CalendarCheck,
  ChartColumn,
  ChevronDown,
  CircleCheck,
  CircleUser,
  ClipboardList,
  CreditCard,
  Gauge,
  Gem,
  Globe,
  Headset,
  IdCard,
  LayoutGrid,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Package,
  PackageCheck,
  QrCode,
  RefreshCcw,
  Rocket,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { ROUTES } from "@/constants/routes";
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
  subtitle,
}: {
  gymName: string | null;
  logoValue: string | null;
  hasGym: boolean;
  platform: boolean;
  subtitle?: string | null;
}) {
  if (platform) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PLATFORM_LOGO} alt="" width={40} height={22} className="h-auto w-full object-contain" />
        </span>
        <div className="min-w-0 space-y-0.5 text-left">
          <p className="truncate text-sm font-semibold">FitMyFeat</p>
          <p className="truncate text-xs text-muted-foreground">{subtitle ?? "Super Admin Console"}</p>
        </div>
      </div>
    );
  }
  if (!hasGym) {
    return <LogoTile name={null} logoValue={null} className="size-9 rounded-lg text-xs" />;
  }
  const name = gymName?.trim() ? gymName.trim() : "Unnamed gym";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <LogoTile name={gymName} logoValue={logoValue} className="size-10 rounded-xl text-xs" />
      <div className="min-w-0 space-y-0.5 text-left">
        <p className="truncate text-sm font-semibold">{name}</p>
        {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
    </div>
  );
}

const OWNER_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutGrid,
  Members: Users,
  Join: QrCode,
  "Membership Plans": Package,
  "Membership Management": IdCard,
  Attendance: CalendarCheck,
  "Staff & Trainers": UserRound,
  "Leads & CRM": UserPlus,
  "Website Management": Globe,
  Marketing: Megaphone,
  Communications: Mail,
  "Reports & Analytics": ChartColumn,
  "Feedback & Support": MessageCircle,
  Finance: Wallet,
  Subscription: CreditCard,
  "Audit Log": ScrollText,
  "Gym Settings": Settings,
  Profile: CircleUser,
  Marketplace: Store,
};

const ADMIN_ICONS: Record<string, LucideIcon> = {
  Overview: LayoutGrid,
  Operations: Gauge,
  Organizations: Building2,
  "SaaS Onboarding": Rocket,
  "Users & Owners": Users,
  "SaaS Plans": Gem,
  "Feature Management": SlidersHorizontal,
  Subscriptions: Calendar,
  Finance: Wallet,
  Communications: Mail,
  "Domains & Websites": Globe,
  "Support Center": Headset,
  "Roles & Permissions": Shield,
  "Role Templates": ClipboardList,
  "Platform Settings": Settings,
  "Audit & Security": ShieldCheck,
  "Technical Monitoring": Activity,
  Marketplace: Store,
};

const MARKETPLACE_CHILD_ICONS: Record<string, LucideIcon> = {
  [ROUTES.ownerMarketplace]: LayoutGrid,
  [ROUTES.ownerMarketplaceProducts]: Box,
  [ROUTES.ownerMarketplaceInventory]: Boxes,
  [ROUTES.ownerMarketplaceReservations]: ShoppingBag,
  [ROUTES.ownerMarketplacePayments]: CircleCheck,
  [ROUTES.ownerMarketplacePickups]: PackageCheck,
  [ROUTES.ownerMarketplaceRequests]: MessageSquareText,
  [ROUTES.ownerMarketplaceCancellations]: RefreshCcw,
  [ROUTES.ownerMarketplaceComplaints]: Headset,
  [ROUTES.ownerMarketplaceSeller]: Wallet,
  [ROUTES.ownerMarketplaceReport]: ChartColumn,
  [ROUTES.ownerMarketplaceNotifications]: Bell,
  [ROUTES.ownerMarketplaceAudit]: ScrollText,
  [ROUTES.ownerMarketplaceAddon]: Settings,
};

function navIcon(label: string): LucideIcon | undefined {
  return OWNER_ICONS[label] ?? ADMIN_ICONS[label];
}

const linkClass =
  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground";
const childLinkClass =
  "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground";
const activeClass =
  "bg-sidebar-primary/10 font-medium text-foreground before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-sidebar-primary";

function NavLink({
  href,
  label,
  active,
  icon,
  nested = false,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  icon?: LucideIcon;
  nested?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = icon;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(nested ? childLinkClass : linkClass, active && activeClass)}
    >
      {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
      <span className="min-w-0 truncate">{label}</span>
    </Link>
  );
}

function NavGroup({
  item,
  activeHref,
  onNavigate,
}: {
  item: NavItem;
  activeHref: string | null;
  onNavigate?: () => void;
}) {
  const children = item.children ?? [];
  const childActive = children.some((child) => child.href === activeHref);
  const [open, setOpen] = useState(childActive);
  const wasActive = useRef(childActive);

  useEffect(() => {
    if (childActive && !wasActive.current) {
      setOpen(true);
    }
    wasActive.current = childActive;
  }, [childActive]);

  const panelId = `nav-${item.href.replaceAll("/", "-")}`;

  return (
    <li className={cn("rounded-lg", open && childActive && "ring-1 ring-sidebar-primary/40")}>
      <button
        type="button"
        className={cn(linkClass, "w-full", childActive && "font-medium text-foreground")}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <Store className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-150", open && "rotate-180")} aria-hidden />
      </button>
      {open ? (
        <ul id={panelId} className="ml-5 space-y-0.5 border-l border-border py-1 pr-1 pl-2">
          {children.map((child) => (
            <li key={child.href}>
              <NavLink
                href={child.href}
                label={child.label}
                active={child.href === activeHref}
                icon={MARKETPLACE_CHILD_ICONS[child.href]}
                nested
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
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

  const activeHref = activeNavHref(pathname, items);

  return (
    <div className="space-y-4">
      {groupBySection(items).map((group, index) => (
        <div key={`${group.section ?? "none"}-${index}`} className={cn(index > 0 && "border-t border-border pt-4")}>
          {group.section ? (
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{group.section}</p>
          ) : null}
          <ul className="space-y-0.5">
            {group.items.map((item) =>
              item.children && item.children.length > 0 ? (
                <NavGroup key={item.href} item={item} activeHref={activeHref} onNavigate={onNavigate} />
              ) : (
                <li key={item.href}>
                  <NavLink
                    href={item.href}
                    label={item.label}
                    active={item.href === activeHref}
                    icon={navIcon(item.label)}
                    onNavigate={onNavigate}
                  />
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}

function groupBySection(items: readonly NavItem[]): { section?: string; items: NavItem[] }[] {
  const groups: { section?: string; items: NavItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && last.section === item.section) {
      last.items.push(item);
    } else {
      groups.push({ section: item.section, items: [item] });
    }
  }
  return groups;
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
  subtitle,
}: {
  navigation: NavGroups;
  gymName: string | null;
  logoValue: string | null;
  hasGym: boolean;
  platform: boolean;
  subtitle?: string | null;
}) {
  return (
    <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="border-b border-border px-4 py-4">
        <SidebarBrand gymName={gymName} logoValue={logoValue} hasGym={hasGym} platform={platform} subtitle={subtitle} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav navigation={navigation} />
      </div>
    </aside>
  );
}
