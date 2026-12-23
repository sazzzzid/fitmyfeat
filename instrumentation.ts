import { cookieSiteProblem } from "@/lib/session/cookie-site";
import { siteApexDomains } from "@/lib/gym-host";

/** Runs once when the server starts. */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  const problem = cookieSiteProblem(process.env.NEXT_PUBLIC_API_URL, siteApexDomains());
  if (problem) {
    console.error(`Startup check: ${problem}`);
  }
}
