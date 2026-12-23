"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useState } from "react";
import { SessionExpiredDialog } from "@/components/auth/session-expired-dialog";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { documentBrand, PLATFORM_ICON, PLATFORM_NAME } from "@/components/layout/tab-brand";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS, ROLES } from "@/constants/permissions";
import { useLogout } from "@/hooks/use-auth";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { isStatus } from "@/lib/api/client";
import { logoImageUrl } from "@/lib/gym-identity";
import { getMyGym } from "@/lib/api/gyms";
import { getOwnerProfile } from "@/lib/api/owner-profile";
import { queryKeys } from "@/lib/api/query-keys";
import { canReadGymForNav, navigationFor, resolveGymNavStatus } from "@/lib/session/navigation";
import { isStaffDisabled, leaveDisabledStaff } from "@/lib/session/session";
import { appVersion, shortVersion } from "@/lib/health";
import type { CurrentUser } from "@/lib/session/types";

function headerOwnerName(displayName: string | undefined): string | null {
  const name = displayName?.trim() ?? "";
  return name.length > 0 ? name : null;
}

export function DashboardShell({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: CurrentUser | null;
}) {
  const logout = useLogout();
  const user = useCurrentUser(initialUser);
  const [navOpen, setNavOpen] = useState(false);
  // With an account on screen, a 401 opens the session dialog instead (lib/session/unauthorized.ts).
  const signedOut = !user.data && user.isError && isStatus(user.error, 401);
  const disabled = user.data ? isStaffDisabled(user.data) : false;
  const canReadGym = user.data ? canReadGymForNav(user.data) : false;
  const canReadOwner =
    user.data !== undefined &&
    user.data.staff === undefined &&
    user.data.permissions.includes(PERMISSIONS.MANAGE_OWNER_PROFILE);
  const gym = useQuery({
    queryKey: queryKeys.gym,
    queryFn: getMyGym,
    enabled: canReadGym,
  });
  const owner = useQuery({
    queryKey: queryKeys.ownerProfile,
    queryFn: getOwnerProfile,
    enabled: canReadOwner,
  });
  const navigation = user.data
    ? navigationFor({
        permissions: user.data.permissions,
        role: user.data.role,
        staff: user.data.staff ?? null,
        gymStatus: resolveGymNavStatus(canReadGym, {
          isLoading: gym.isLoading,
          isError: gym.isError,
          status: gym.data?.status ?? null,
        }),
      })
    : null;

  const platform = user.data?.role === ROLES.SUPER_ADMIN;
  const brandSubtitle = user.data?.role === ROLES.GYM_OWNER ? "Gym Owner Admin" : null;

  useLayoutEffect(() => {
    const brand = user.data
      ? documentBrand({
          role: user.data.role,
          gymSettled: !canReadGym || !gym.isLoading,
          gymName: gym.data?.gymName ?? null,
          logoUrl: logoImageUrl(gym.data?.logoValue ?? null),
        })
      : null;
    document.title = brand?.title ?? PLATFORM_NAME;
    const icon = brand?.icon ?? PLATFORM_ICON;
    const links = document.head.querySelectorAll<HTMLLinkElement>("link[rel='icon'], link[rel='shortcut icon']");
    if (links.length === 0) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = icon;
      document.head.appendChild(link);
      return;
    }
    links.forEach((link) => {
      link.href = icon;
    });
  }, [user.data, canReadGym, gym.isLoading, gym.data]);

  useEffect(() => {
    if (disabled) {
      leaveDisabledStaff();
    }
  }, [disabled]);

  if (user.isPending || disabled || signedOut) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <LoadingBlock />
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-1">
      {navigation ? (
        <AppSidebar
          navigation={navigation}
          gymName={gym.data?.gymName ?? null}
          logoValue={gym.data?.logoValue ?? null}
          hasGym={gym.data != null}
          platform={platform}
          subtitle={brandSubtitle}
        />
      ) : (
        <div className="hidden w-64 border-r border-border md:block" />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          name={headerOwnerName(owner.data?.displayName)}
          onOpenNav={() => setNavOpen(true)}
          onLogout={logout}
        />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8 md:py-8">
          {user.isLoading ? <LoadingBlock /> : null}
          {user.isError && !user.data ? (
            <ErrorBlock message="Unable to load your account." onRetry={() => void user.refetch()} />
          ) : null}
          {user.data && navigation ? (
            <>
              <MobileSidebar
                open={navOpen}
                onOpenChange={setNavOpen}
                navigation={navigation}
                gymName={gym.data?.gymName ?? null}
                logoValue={gym.data?.logoValue ?? null}
                hasGym={gym.data != null}
                platform={platform}
                subtitle={brandSubtitle}
              />
              {children}
              {navigation.admin.length > 0 ? (
                <footer className="pt-10 text-xs text-muted-foreground">Version {shortVersion(appVersion())}</footer>
              ) : null}
            </>
          ) : null}
        </main>
        <SessionExpiredDialog user={user.data} />
      </div>
    </div>
  );
}
