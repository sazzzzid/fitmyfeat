import { NextResponse, type NextRequest } from "next/server";
import { gymSubdomain } from "@/lib/gym-host";

const APEX_DOMAINS = [process.env.SITE_APEX_DOMAIN ?? "fitmyfeat.com", "localhost"];

export function proxy(request: NextRequest) {
  const subdomain = gymSubdomain(request.headers.get("host"), APEX_DOMAINS);
  if (!subdomain || request.nextUrl.pathname !== "/") {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(`/sites/${subdomain}`, request.url));
}

export const config = {
  matcher: "/",
};
