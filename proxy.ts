import { NextResponse, type NextRequest } from "next/server";
import { REQUEST_PATH_HEADER } from "@/lib/session/session-bounce";
import { gymSubdomain, siteApexDomains } from "@/lib/gym-host";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/") {
    const subdomain = gymSubdomain(request.headers.get("host"), siteApexDomains());
    if (subdomain) {
      return NextResponse.rewrite(new URL(`/sites/${subdomain}`, request.url));
    }
  }
  // The dashboard layout sends a signed-out visitor to sign-in with this as `next`.
  const headers = new Headers(request.headers);
  headers.set(REQUEST_PATH_HEADER, `${pathname}${search}`);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/", "/admin/:path*", "/owner/:path*"],
};
