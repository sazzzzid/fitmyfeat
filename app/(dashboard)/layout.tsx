import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LoadingBlock } from "@/components/layout/page-states";
import { ROUTES } from "@/constants/routes";
import { getServerUser } from "@/lib/auth/server-session";

async function DashboardSession({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  if (user === "signed-out") {
    redirect(ROUTES.login);
  }
  return <DashboardShell initialUser={user}>{children}</DashboardShell>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <LoadingBlock />
        </div>
      }
    >
      <DashboardSession>{children}</DashboardSession>
    </Suspense>
  );
}
