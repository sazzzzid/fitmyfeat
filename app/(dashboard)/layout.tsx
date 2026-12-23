import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LoadingBlock } from "@/components/layout/page-states";
import { signInPath } from "@/lib/session/flow";
import { REQUEST_PATH_HEADER, SESSION_BOUNCE_COOKIE } from "@/lib/session/session-bounce";
import { getServerUser, serverSessionAction } from "@/lib/session/server-session";

async function DashboardSession({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  const bounced = (await cookies()).has(SESSION_BOUNCE_COOKIE);
  const action = serverSessionAction(user, bounced);
  if (action === "redirect") {
    redirect(signInPath((await headers()).get(REQUEST_PATH_HEADER)));
  }
  if (action === "render-unverified") {
    // The browser has a session the server cannot see. Usually COOKIE_DOMAIN does not cover
    // the web host. See the README deploy section.
    console.warn("Dashboard session: the API cookie did not reach the web server; the browser check decides.");
  }
  return <DashboardShell initialUser={action === "render" && user !== "signed-out" ? user : null}>{children}</DashboardShell>;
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
